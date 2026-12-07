import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  Filter,
  GitBranch,
  MapPin,
  Scale,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  LESSON_MAP,
  REAL_EXAMS,
  SICHUAN_DRILLS,
  SUBJECTS,
  SUBJECT_INK,
  SUBJECT_ORDER,
  TARGET_TEMPLATE_YEARS,
  auditExamCoverageMatrix,
  generateSichuanExamTemplates,
  mergeRealExamsWithInjected,
} from '../data/curriculum';
import {
  MUNICIPAL_MOCKS,
  MockRound,
  MunicipalMockItem,
  MunicipalMockPaper,
  SichuanCity,
} from '../data/municipalMocks';
import { findMatchedGeneWithMeta } from '../data/questionGenes';
import {
  QuestionTelemetryInput,
  RealExamItem,
  RealExamPaper,
  SichuanDrillItem,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { computeDigitalTwinSnapshot } from '../utils/digitalTwinEngine';
import {
  QuestionTwinCornerBadge,
  TelemetryConfirmBar,
  TelemetryObserverCard,
  TelemetryResultStrip,
  useQuestionTelemetryController,
} from '../utils/questionTelemetry';
import { SciText } from '../utils/sciText';
import { buildRubricForRealExamItem } from '../utils/rubricGrader';
import { ExaminerGraderPanel } from './ExaminerGraderPanel';
import { QuestionExplanationFigure, QuestionFigure } from './QuestionFigures';

interface RealDrillViewProps {
  state: WorkbenchState;
  initialMode?: 'sichuan' | 'real' | 'municipal';
  initialYear?: string;
  highlightLessonId?: string | null;
  onClearHighlightLesson?: () => void;
  onInjectExamTemplates?: (
    papers: Record<string, RealExamPaper>,
    meta: { generatedAt: string; totalInjected: number; coveredYears: number[] },
    strategy?: 'merge' | 'replace'
  ) => void;
  onAnswerDrill: (
    item: SichuanDrillItem,
    pickedIdx: number,
    telemetry?: QuestionTelemetryInput
  ) => void;
  onAnswerRealMcq: (
    item: RealExamItem,
    year: number,
    picked: number | number[],
    telemetry?: QuestionTelemetryInput
  ) => void;
  onLogOpenMistake: (payload: {
    subj: SubjectKey;
    chapId?: string;
    lessonId?: string;
    source: string;
    q: string;
    myChoice?: string;
    correctChoice: string;
    why: string;
    trap: string;
  }) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenGenes?: (geneId?: string) => void;
}

type DrillInquiryMode = 'direct' | 'guided';

const INQUIRY_MODE_STORAGE_KEY = 'gk600_drill_inquiry_mode_v1';

function readStoredInquiryMode(): DrillInquiryMode {
  try {
    const raw = window.localStorage.getItem(INQUIRY_MODE_STORAGE_KEY);
    return raw === 'guided' ? 'guided' : 'direct';
  } catch {
    return 'direct';
  }
}

function buildGuidedStepPrompts(subj: SubjectKey, qText: string): { step: string; prompt: string }[] {
  const subMatches = qText.match(/[（(][1-4][）)][^\n]+/g) || [];
  const baseSteps: Record<SubjectKey, { step: string; prompt: string }[]> = {
    phy: [
      { step: '第①问 · 建模受力', prompt: '先确定研究对象与各阶段运动性质（临界速度/加速度/磁场圆心在哪？）。' },
      { step: '第②问 · 原始方程', prompt: '逐条写出原始定律方程（牛二/动能定理/动量守恒/电磁感应），切忌直接写合并结果。' },
      { step: '第③问 · 边界与单位', prompt: '核查刹车时间、矢量正负号及最终物理量单位。' },
    ],
    chem: [
      { step: '第①问 · 核心反应与配平', prompt: '找准氧化剂/还原剂或沉淀/络合反应物，确认反应条件与配平。' },
      { step: '第②问 · 守恒与定量依据', prompt: '结合三大守恒、Ksp 或均摊权重列关系式，标出调 pH/温度控制理由。' },
      { step: '第③问 · 规范化学用语', prompt: '检查离子符号、可逆号、气体/沉淀箭头与实验操作关键词。' },
    ],
    bio: [
      { step: '第①问 · 实验/生理定位', prompt: '明确自变量、因变量或系谱显隐性/染色体位置。' },
      { step: '第②问 · 因果三段式', prompt: '按“处理方式 → 细胞/分子直接变化 → 宏观结果”组织语言，不跳步。' },
      { step: '第③问 · 教材核心术语', prompt: '确保出现关键专业名词（如负反馈、配子比例、对照原则）。' },
    ],
    math: [
      { step: '第①问 · 定义域与几何转化', prompt: '先标出定义域、空集或曲线定义/切点坐标，避免漏掉端点边界。' },
      { step: '第②问 · 核心代数变形', prompt: '求导判单调、联立韦达判 Δ>0，或按参数区间分类讨论。' },
      { step: '第③问 · 结论回代检验', prompt: '检验等号成立条件、增根舍去及最终集合/范围表达。' },
    ],
    chinese: [
      { step: '第①问 · 原文锚点定位', prompt: '先回到题干指定段落/诗句，划出意象词、核心概念或人物动作。' },
      { step: '第②问 · 手法与语境拆解', prompt: '点明具体修辞/表现手法/论证方法，并结合语境分析其作用。' },
      { step: '第③问 · 主旨情感落点', prompt: '分条标号作答，落到人物形象、情感基调或文章中心论点。' },
    ],
    english: [
      { step: '第①问 · 要点与语境锁定', prompt: '先列出题目要求的 2–3 个核心信息要点，或分析空格前后句法成分。' },
      { step: '第②问 · 句型升级与纠错', prompt: '优先使用非谓语、定语从句、无灵主语或地道衔接词组织句链。' },
      { step: '第③问 · 时态主谓核验', prompt: '检查人称、时态呼应、拼写与礼仪格式（称呼/落款）。' },
    ],
  };
  if (subMatches.length >= 2) {
    return subMatches.slice(0, 3).map((line, i) => ({
      step: `拆解第 ${i + 1} 问`,
      prompt: `${line.slice(0, 48)}${line.length > 48 ? '…' : ''} —— ${baseSteps[subj][Math.min(i, 2)].prompt}`,
    }));
  }
  return baseSteps[subj];
}

export const RealDrillView: React.FC<RealDrillViewProps> = ({
  state,
  initialMode,
  initialYear,
  highlightLessonId,
  onClearHighlightLesson,
  onInjectExamTemplates,
  onAnswerDrill,
  onAnswerRealMcq,
  onLogOpenMistake,
  onOpenLesson,
  onOpenGenes,
}) => {
  const effectiveRealExams = useMemo(
    () => mergeRealExamsWithInjected(REAL_EXAMS, state.injectedExams),
    [state.injectedExams]
  );
  const twinByQKey = useMemo(() => computeDigitalTwinSnapshot(state).byQKey, [state]);

  const availableYears = useMemo(
    () => Object.keys(effectiveRealExams).sort((a, b) => Number(b) - Number(a)),
    [effectiveRealExams]
  );

  const coverageAudit = useMemo(
    () => auditExamCoverageMatrix(effectiveRealExams),
    [effectiveRealExams]
  );

  const [mode, setMode] = useState<'sichuan' | 'real' | 'municipal'>(initialMode || 'real');
  const [trackFilter, setTrackFilter] = useState<'all' | 'sichuan' | 'gaokao1'>('all');
  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'single' | 'multi' | 'open'>('all');
  const [year, setYear] = useState<string>(initialYear || availableYears[0] || '2025');
  const [visibleLimit, setVisibleLimit] = useState<number>(24);
  const [blindMode, setBlindMode] = useState<boolean>(true);
  const [inquiryMode, setInquiryMode] = useState<DrillInquiryMode>(() => readStoredInquiryMode());
  const [crossYearLessonOnly, setCrossYearLessonOnly] = useState<boolean>(false);
  const [openMaterials, setOpenMaterials] = useState<Record<string, boolean>>({});
  const telemetryCtrl = useQuestionTelemetryController();

  const handleChangeInquiryMode = (next: DrillInquiryMode) => {
    setInquiryMode(next);
    try {
      window.localStorage.setItem(INQUIRY_MODE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  // Municipal Mocks filters & state
  const [cityFilter, setCityFilter] = useState<'all' | SichuanCity>('all');
  const [roundFilter, setRoundFilter] = useState<'all' | MockRound>('all');
  const [selectedPaperId, setSelectedPaperId] = useState<'all' | string>('all');
  const [municipalAnswers, setMunicipalAnswers] = useState<Record<string, number | number[]>>({});
  const [municipalOpenRefVisible, setMunicipalOpenRefVisible] = useState<Record<string, boolean>>({});

  // Template Script Engine & State Injection Panel state
  const [tplPanelOpen, setTplPanelOpen] = useState<boolean>(false);
  const [tplMode, setTplMode] = useState<'fill_gaps' | 'full_matrix'>('fill_gaps');
  const [tplYears, setTplYears] = useState<string[]>([...TARGET_TEMPLATE_YEARS]);
  const [tplSubjs, setTplSubjs] = useState<SubjectKey[]>([...SUBJECT_ORDER]);
  const [tplTypes, setTplTypes] = useState<('single' | 'multi' | 'open')[]>(['single', 'multi', 'open']);
  const [tplFeedback, setTplFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialYear && effectiveRealExams[initialYear]) {
      setYear(initialYear);
    }
  }, [initialYear, effectiveRealExams]);

  useEffect(() => {
    if (highlightLessonId) {
      setMode('real');
      setSubjFilter('all');
      setTypeFilter('all');
      setCrossYearLessonOnly(true);
    }
  }, [highlightLessonId]);

  // Open question draft & reference answer visibility state
  const [openDrafts, setOpenDrafts] = useState<Record<string, string>>({});
  const [openRefVisible, setOpenRefVisible] = useState<Record<string, boolean>>({});
  const [openGraderVisible, setOpenGraderVisible] = useState<Record<string, boolean>>({});

  const filteredDrills = useMemo(() => {
    return SICHUAN_DRILLS.filter((d) => {
      if (subjFilter !== 'all' && d.subj !== subjFilter) return false;
      if (highlightLessonId && crossYearLessonOnly && d.lessonId !== highlightLessonId) return false;
      return true;
    });
  }, [subjFilter, highlightLessonId, crossYearLessonOnly]);

  useEffect(() => {
    setVisibleLimit(60);
  }, [year, trackFilter, subjFilter, typeFilter, highlightLessonId, crossYearLessonOnly]);

  const activePaper = year === 'all' ? undefined : effectiveRealExams[year] || effectiveRealExams[availableYears[0]];

  const trackCounts = useMemo(() => {
    let sichuan = 0;
    let gaokao1 = 0;
    availableYears.forEach((yr) => {
      effectiveRealExams[yr]?.items.forEach((it) => {
        if (it.track === 'gaokao1') gaokao1 += 1;
        else sichuan += 1;
      });
    });
    return { sichuan, gaokao1, all: sichuan + gaokao1 };
  }, [availableYears, effectiveRealExams]);

  const filteredRealEntries = useMemo(() => {
    const matchesItem = (it: RealExamItem) => {
      if (trackFilter !== 'all' && (it.track || 'sichuan') !== trackFilter) return false;
      if (subjFilter !== 'all' && it.subj !== subjFilter) return false;
      if (typeFilter !== 'all' && it.type !== typeFilter) return false;
      return true;
    };
    if ((highlightLessonId && crossYearLessonOnly) || year === 'all') {
      const list: { paperYear: number; paper: RealExamPaper; item: RealExamItem }[] = [];
      availableYears.forEach((yr) => {
        const p = effectiveRealExams[yr];
        if (!p) return;
        p.items.forEach((it) => {
          if (highlightLessonId && crossYearLessonOnly && it.lesson !== highlightLessonId) return;
          if (matchesItem(it)) {
            list.push({ paperYear: p.year, paper: p, item: it });
          }
        });
      });
      return list;
    }
    if (!activePaper) return [];
    return activePaper.items
      .filter(matchesItem)
      .map((item) => ({ paperYear: activePaper.year, paper: activePaper, item }));
  }, [activePaper, availableYears, effectiveRealExams, trackFilter, subjFilter, typeFilter, year, highlightLessonId, crossYearLessonOnly]);

  const displayedRealEntries = useMemo(
    () => filteredRealEntries.slice(0, visibleLimit),
    [filteredRealEntries, visibleLimit]
  );

  const realStats = useMemo(() => {
    const mcqs = filteredRealEntries.filter((e) => e.item.type !== 'open');
    let done = 0;
    let right = 0;
    mcqs.forEach(({ item }) => {
      const rec = state.real[item.id];
      if (rec !== undefined) {
        done += 1;
        const correctArr = Array.isArray(item.a) ? item.a : [item.a as number];
        const pickedArr = Array.isArray(rec) ? rec : typeof rec === 'number' ? [rec] : [];
        const ok =
          correctArr.length === pickedArr.length &&
          correctArr.every((v) => pickedArr.includes(v));
        if (ok) right += 1;
      }
    });
    return {
      totalMcq: mcqs.length,
      done,
      right,
      acc: done > 0 ? Math.round((right / done) * 100) : 0,
    };
  }, [filteredRealEntries, state.real]);

  const totalRealBankCount = useMemo(
    () => availableYears.reduce((sum, y) => sum + (effectiveRealExams[y]?.items.length || 0), 0),
    [availableYears, effectiveRealExams]
  );

  const allMunicipalPapers = useMemo(() => Object.values(MUNICIPAL_MOCKS), []);
  const availableCities: SichuanCity[] = ['成都', '绵阳', '德阳', '南充', '泸州', '宜宾'];
  const availableRounds: MockRound[] = ['一诊', '二诊', '三诊', '适应性联考'];

  const filteredMunicipalPapers = useMemo(() => {
    return allMunicipalPapers.filter((p) => {
      if (cityFilter !== 'all' && p.city !== cityFilter) return false;
      if (roundFilter !== 'all' && p.round !== roundFilter) return false;
      return true;
    });
  }, [allMunicipalPapers, cityFilter, roundFilter]);

  const filteredMunicipalEntries = useMemo(() => {
    const list: { paper: MunicipalMockPaper; item: MunicipalMockItem }[] = [];
    const papersToSearch =
      selectedPaperId !== 'all'
        ? filteredMunicipalPapers.filter((p) => p.id === selectedPaperId)
        : filteredMunicipalPapers;

    papersToSearch.forEach((p) => {
      p.items.forEach((item) => {
        if (subjFilter !== 'all' && item.subj !== subjFilter) return false;
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        list.push({ paper: p, item });
      });
    });
    return list;
  }, [filteredMunicipalPapers, selectedPaperId, subjFilter, typeFilter]);

  const totalMunicipalCount = useMemo(
    () => allMunicipalPapers.reduce((sum, p) => sum + p.items.length, 0),
    [allMunicipalPapers]
  );

  const municipalBigQuestionCount = useMemo(
    () => allMunicipalPapers.reduce((sum, p) => sum + p.items.filter((it) => it.type === 'open').length, 0),
    [allMunicipalPapers]
  );

  const municipalStats = useMemo(() => {
    const mcqs = filteredMunicipalEntries.filter((e) => e.item.type !== 'open');
    let done = 0;
    let right = 0;
    mcqs.forEach(({ item }) => {
      const rec = state.real[item.id] ?? municipalAnswers[item.id];
      if (rec !== undefined) {
        done += 1;
        const correctArr = Array.isArray(item.a) ? item.a : [item.a as number];
        const pickedArr = Array.isArray(rec) ? rec : typeof rec === 'number' ? [rec] : [];
        const ok =
          correctArr.length === pickedArr.length &&
          correctArr.every((v) => pickedArr.includes(v));
        if (ok) right += 1;
      }
    });
    return {
      totalMcq: mcqs.length,
      done,
      right,
      acc: done > 0 ? Math.round((right / done) * 100) : 0,
    };
  }, [filteredMunicipalEntries, municipalAnswers, state.real]);

  const handleAnswerMunicipalMcq = (
    item: MunicipalMockItem,
    picked: number | number[],
    telemetryInput?: QuestionTelemetryInput
  ) => {
    setMunicipalAnswers((prev) => ({ ...prev, [item.id]: picked }));
    onAnswerRealMcq(item, item.mockYear, picked, telemetryInput);
  };

  const handleRunTemplateInjection = () => {
    if (!onInjectExamTemplates) return;
    const res = generateSichuanExamTemplates({
      years: tplYears,
      subjects: tplSubjs,
      types: tplTypes,
      mode: tplMode,
    });
    onInjectExamTemplates(
      res.papers,
      {
        generatedAt: res.generatedAt,
        totalInjected: res.generatedCount,
        coveredYears: res.coveredYears,
      },
      tplMode === 'fill_gaps' ? 'merge' : 'replace'
    );
    setTplFeedback(
      `脚本已生成并注入 ${res.generatedCount} 道模板题（覆盖 ${res.coveredYears.join('/')} 年、${res.coveredLessonsCount} 讲核心考点、${res.knowledgeTagsCount} 个考点标签）`
    );
  };

  const handleExportTemplateJson = () => {
    const res = generateSichuanExamTemplates({
      years: tplYears,
      subjects: tplSubjs,
      types: tplTypes,
      mode: tplMode,
    });
    const blob = new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sichuan-exams-2011-2026-${tplMode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Mode Switch + Blind Mode + Dynamic 2011-2026 Year Selector */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100 p-1 gap-1">
            <button
              type="button"
              onClick={() => setMode('real')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                mode === 'real' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2011–2026 真题盲做库 ({totalRealBankCount})
            </button>
            <button
              type="button"
              onClick={() => setMode('sichuan')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                mode === 'sichuan' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              四川对标专项特训 ({SICHUAN_DRILLS.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('municipal')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                mode === 'municipal' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>川内名市模考库 ({totalMunicipalCount})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === 'real' && onInjectExamTemplates && (
              <button
                type="button"
                onClick={() => setTplPanelOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tplPanelOpen
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5 text-blue-700" />
                <span>
                  模板脚本注入（{coverageAudit.missingSlots.length === 0 ? '0 缺失' : `${coverageAudit.missingSlots.length} 缺口`}）
                </span>
              </button>
            )}
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
                <span className="px-2 text-[11px] font-semibold text-slate-500 hidden sm:inline">
                  询问方式：
                </span>
                <button
                  type="button"
                  onClick={() => handleChangeInquiryMode('direct')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                    inquiryMode === 'direct'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  原卷直答（即点即判）
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeInquiryMode('guided')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                    inquiryMode === 'guided'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  遥测追问（把握度+分步支架）
                </button>
              </div>
              <button
                type="button"
                onClick={() => setBlindMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  blindMode
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                }`}
              >
                {blindMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{blindMode ? '盲做模式已开启（隐藏考点/难度提示）' : '切回盲做模式'}</span>
              </button>
          </div>
        </div>

        {mode === 'real' && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">卷区归属：</span>
                {([
                  {
                    k: 'all' as const,
                    label: `全部卷区 (${trackCounts.all})`,
                  },
                  {
                    k: 'sichuan' as const,
                    label: `四川历年真题 2011–2026 (${trackCounts.sichuan})`,
                  },
                  {
                    k: 'gaokao1' as const,
                    label: `近10年新高考I卷区 2017–2026 (${trackCounts.gaokao1})`,
                  },
                ]).map((t) => (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => {
                      setTrackFilter(t.k);
                      if (t.k === 'gaokao1' && year !== 'all' && Number(year) < 2017) {
                        setYear('2025');
                      }
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      trackFilter === t.k
                        ? t.k === 'gaokao1'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-blue-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {([
                  { k: 'all', label: '全题型' },
                  { k: 'open', label: '主观/解答' },
                  { k: 'single', label: '单选' },
                  { k: 'multi', label: '多选' },
                ] as const).map((t) => (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => setTypeFilter(t.k)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                      typeFilter === t.k
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100/80">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">年份卷别：</span>
              <button
                type="button"
                onClick={() => {
                  setYear('all');
                  setCrossYearLessonOnly(false);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  !crossYearLessonOnly && year === 'all'
                    ? 'bg-amber-50 text-amber-800 border border-amber-300'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
                }`}
              >
                全部年份 ({trackFilter === 'all' ? trackCounts.all : trackFilter === 'sichuan' ? trackCounts.sichuan : trackCounts.gaokao1})
              </button>
              {availableYears.map((y) => {
                const itemsForYear = effectiveRealExams[y]?.items || [];
                const cnt =
                  trackFilter === 'all'
                    ? itemsForYear.length
                    : itemsForYear.filter((it) => (it.track || 'sichuan') === trackFilter).length;
                if (cnt === 0) return null;
                const isActive = !crossYearLessonOnly && year === y;
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => {
                      setYear(y);
                      setCrossYearLessonOnly(false);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-mono-num font-bold cursor-pointer ${
                      isActive
                        ? 'bg-amber-50 text-amber-800 border border-amber-300'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
                    }`}
                  >
                    {y}年 <span className="text-[10px] font-normal opacity-75">({cnt})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mode === 'municipal' && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            {/* City Category Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-indigo-600" /> 川内名市：
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCityFilter('all');
                    setSelectedPaperId('all');
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    cityFilter === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                  }`}
                >
                  全部名市 ({totalMunicipalCount})
                </button>
                {availableCities.map((c) => {
                  const cnt = allMunicipalPapers
                    .filter((p) => p.city === c)
                    .reduce((sum, p) => sum + p.items.length, 0);
                  if (cnt === 0) return null;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setCityFilter(c);
                        setSelectedPaperId('all');
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        cityFilter === c
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                      }`}
                    >
                      {c}市 ({cnt})
                    </button>
                  );
                })}
              </div>

              {/* Question Type Filter */}
              <div className="flex flex-wrap items-center gap-1">
                {([
                  { k: 'all', label: '全题型' },
                  { k: 'open', label: '主观/大题' },
                  { k: 'single', label: '单选' },
                  { k: 'multi', label: '多选' },
                ] as const).map((t) => (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => setTypeFilter(t.k)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                      typeFilter === t.k
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Exam Cycle / Round Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100/80">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center gap-1">
                  <Filter className="h-3.5 w-3.5 text-indigo-600" /> 诊断轮次：
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRoundFilter('all');
                    setSelectedPaperId('all');
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    roundFilter === 'all'
                      ? 'bg-indigo-100 text-indigo-900 font-bold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  全部轮次
                </button>
                {availableRounds.map((r) => {
                  const cnt = allMunicipalPapers
                    .filter((p) => (cityFilter === 'all' || p.city === cityFilter) && p.round === r)
                    .reduce((sum, p) => sum + p.items.length, 0);
                  if (cnt === 0) return null;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setRoundFilter(r);
                        setSelectedPaperId('all');
                      }}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        roundFilter === r
                          ? 'bg-indigo-100 text-indigo-900 font-bold'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {r} ({cnt})
                    </button>
                  );
                })}
              </div>

              {/* Specific Paper Dropdown */}
              {filteredMunicipalPapers.length > 1 && (
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-500 text-[11px]">试卷切换：</span>
                  <select
                    value={selectedPaperId}
                    onChange={(e) => setSelectedPaperId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800"
                  >
                    <option value="all">全卷合并 ({filteredMunicipalEntries.length} 题)</option>
                    {filteredMunicipalPapers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.items.length} 题)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSubjFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  subjFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                全科
              </button>
              {SUBJECT_ORDER.map((sk) => (
                <button
                  key={sk}
                  type="button"
                  onClick={() => setSubjFilter(sk)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    subjFilter === sk ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {SUBJECTS[sk].name}
                </button>
              ))}
            </div>

            {highlightLessonId && LESSON_MAP[highlightLessonId] && (
              <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs text-blue-800">
                <span>
                  正在聚焦拓扑节点：<b>第 {LESSON_MAP[highlightLessonId].no} 讲</b>
                </span>
                <button
                  type="button"
                  onClick={() => setCrossYearLessonOnly((v) => !v)}
                  className="font-semibold underline cursor-pointer"
                >
                  {crossYearLessonOnly ? '仅看当前年份' : '看全部年份该讲真题'}
                </button>
                {onClearHighlightLesson && (
                  <button
                    type="button"
                    onClick={() => {
                      setCrossYearLessonOnly(false);
                      onClearHighlightLesson();
                    }}
                    className="text-blue-600 hover:text-blue-900 cursor-pointer"
                    aria-label="取消节点筛选"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
      </div>

      {/* Collapsible 2011-2026 Template Generator Script & State Injection Panel */}
      {mode === 'real' && tplPanelOpen && (
        <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <Database className="h-4 w-4 text-blue-700" />
                <span>2011–2026 四川高考 & 新高考 I 卷题库模板脚本引擎</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                自动扫描 2011–2026 全部 16 个年份、六科与三大题型缺口，生成对应考点标签与教材母题的标准化模板，直接注入本地应用状态并参与 D3 拓扑计算。
              </p>
            </div>
            <div className="font-mono-num text-xs text-right">
              <div className="font-bold text-emerald-700">
                状态已注入模板：{state.templateMeta?.totalInjected || 0} 题
              </div>
              <div className="text-[11px] text-slate-500">
                考点覆盖：{coverageAudit.coveredLessonCount}/{coverageAudit.totalLessons} 讲 ·{' '}
                {coverageAudit.coveredChapterCount}/{coverageAudit.totalChapters} 章
              </div>
            </div>
          </div>

          {/* Live 2011-2026 Matrix Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px] font-mono-num">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1.5 pr-3">年份</th>
                  {SUBJECT_ORDER.map((sk) => (
                    <th key={sk} className="py-1.5 px-2" style={{ color: SUBJECT_INK[sk] }}>
                      {SUBJECTS[sk].name} (单/多/主)
                    </th>
                  ))}
                  <th className="py-1.5 pl-2 text-right">合计</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coverageAudit.matrix.map((row) => (
                  <tr key={row.year}>
                    <td className="py-1.5 pr-3 font-bold text-slate-900">{row.year}</td>
                    {SUBJECT_ORDER.map((sk) => {
                      const c = row.bySubj[sk];
                      const hasGap = c.single === 0 || c.multi === 0 || c.open === 0;
                      return (
                        <td
                          key={sk}
                          className={`py-1.5 px-2 ${
                            hasGap ? 'text-red-600 font-bold' : 'text-slate-700'
                          }`}
                        >
                          {c.single}/{c.multi}/{c.open}
                        </td>
                      );
                    })}
                    <td className="py-1.5 pl-2 text-right font-bold text-blue-700">{row.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Generator Controls */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="font-bold text-slate-700">1. 选择目标年份 (2011–2026)</div>
              <div className="flex flex-wrap gap-1.5">
                {TARGET_TEMPLATE_YEARS.map((y) => {
                  const on = tplYears.includes(y);
                  return (
                    <button
                      key={y}
                      type="button"
                      onClick={() =>
                        setTplYears((prev) =>
                          prev.includes(y) ? prev.filter((x) => x !== y) : [...prev, y].sort()
                        )
                      }
                      className={`rounded border px-2 py-0.5 font-mono-num font-semibold cursor-pointer ${
                        on
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      {y}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="font-bold text-slate-700">2. 选择覆盖科目</div>
              <div className="flex flex-wrap gap-1.5">
                {SUBJECT_ORDER.map((sk) => {
                  const on = tplSubjs.includes(sk);
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() =>
                        setTplSubjs((prev) =>
                          prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]
                        )
                      }
                      className={`rounded border px-2 py-0.5 font-semibold cursor-pointer ${
                        on
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      {SUBJECTS[sk].name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="font-bold text-slate-700">3. 覆盖题型与生成策略</div>
              <div className="flex flex-wrap gap-1.5">
                {([
                  { k: 'single', label: '单选' },
                  { k: 'multi', label: '多选' },
                  { k: 'open', label: '主观/实验/大题' },
                ] as const).map((t) => {
                  const on = tplTypes.includes(t.k);
                  return (
                    <button
                      key={t.k}
                      type="button"
                      onClick={() =>
                        setTplTypes((prev) =>
                          prev.includes(t.k) ? prev.filter((x) => x !== t.k) : [...prev, t.k]
                        )
                      }
                      className={`rounded border px-2 py-0.5 font-semibold cursor-pointer ${
                        on
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setTplMode('fill_gaps')}
                  className={`flex-1 rounded border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                    tplMode === 'fill_gaps'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  仅补齐缺失空位
                </button>
                <button
                  type="button"
                  onClick={() => setTplMode('full_matrix')}
                  className={`flex-1 rounded border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                    tplMode === 'full_matrix'
                      ? 'border-amber-500 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  全矩阵增量生成
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={tplYears.length === 0 || tplSubjs.length === 0 || tplTypes.length === 0}
                onClick={handleRunTemplateInjection}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                <span>运行脚本生成并注入应用状态</span>
              </button>
              <button
                type="button"
                onClick={handleExportTemplateJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>导出模板 JSON</span>
              </button>
            </div>
            {tplFeedback && (
              <span className="text-xs font-semibold text-emerald-700">{tplFeedback}</span>
            )}
          </div>
        </div>
      )}

      {/* Mode 1: Sichuan High-Yield Calibrated Drills */}
      {mode === 'sichuan' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-slate-700">
            本区严格对标 <b className="text-slate-900">2025/2026 四川自主命题（教科版物理、人教版化生）与新课标 II 卷 19 题数学结构</b>。开启盲做模式后会在交卷前隐藏标签与关联讲次提示，答错自动进入「错题回炉」。
          </div>

          {filteredDrills.map((item, idx) => {
            const ans = state.drill[item.id];
            const qKey = `drill:${item.id}`;
            const draft = telemetryCtrl.getDraft(qKey);
            const tele = state.telemetry?.[qKey];
            const twinEv = twinByQKey[qKey];
            const sub = SUBJECTS[item.subj];
            const ink = SUBJECT_INK[item.subj];
            const showMeta = !blindMode || Boolean(ans);
            const drillGeneMeta = findMatchedGeneWithMeta({
              id: item.id,
              subj: item.subj,
              no: item.tag,
              q: item.q,
              why: item.why,
              a: String(item.a),
              knowledgeTags: [item.tag],
              lesson: item.lessonId,
              chapId: item.chapId,
            });
            return (
              <TelemetryObserverCard
                key={item.id}
                qKey={qKey}
                active={!ans}
                onVisibilityChange={telemetryCtrl.setCardVisible}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-slate-500">#{idx + 1}</span>
                    <span className="font-bold" style={{ color: ink }}>
                      {sub.name}
                    </span>
                    {showMeta ? (
                      <>
                        <span className="text-slate-600">· <SciText text={item.tag} /></span>
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                          {item.difficulty}
                        </span>
                        {drillGeneMeta && (
                          <button
                            type="button"
                            onClick={() => onOpenGenes?.(drillGeneMeta.gene.id)}
                            className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-800 hover:border-blue-500 cursor-pointer"
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>考的是同一个模型：{drillGeneMeta.coreModel}</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="text-[11px] text-amber-700 font-medium">
                        · 盲做题（作答后揭晓考点标签）
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {ans && (
                      <QuestionTwinCornerBadge telemetry={tele} resolvedEvent={twinEv} />
                    )}
                    {showMeta && item.lessonId && LESSON_MAP[item.lessonId] && (
                      <button
                        type="button"
                        onClick={() => onOpenLesson(item.lessonId!)}
                        className="font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        对应第 {LESSON_MAP[item.lessonId].no} 讲 →
                      </button>
                    )}
                  </div>
                </div>

                <SciText as="p" className="text-sm font-medium leading-relaxed text-slate-900" text={item.q} />
                <QuestionFigure
                  itemId={item.id}
                  subject={item.subj}
                  item={{
                    q: item.q,
                    subType: item.tag,
                    knowledgeTags: showMeta ? [item.tag] : undefined,
                    type: 'single',
                  }}
                />

                <div className="grid grid-cols-1 gap-2">
                  {item.opts.map((opt, oi) => {
                    const letter = ['A', 'B', 'C', 'D'][oi];
                    const picked = ans?.picked === oi;
                    const isPreselected = !ans && draft.pickedSingle === oi;
                    const correct = oi === item.a;
                    let cls = 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-white';
                    if (ans) {
                      if (correct) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                      else if (picked) cls = 'border-red-400 bg-red-50 text-red-900';
                      else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                    } else if (isPreselected) {
                      cls = 'border-blue-600 bg-blue-50 text-blue-950 font-semibold';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={Boolean(ans)}
                        onMouseEnter={() => telemetryCtrl.onHoverOption(qKey, oi, Boolean(ans))}
                        onClick={() =>
                          telemetryCtrl.handleSingleClick(
                            qKey,
                            oi,
                            (p, tInput) => onAnswerDrill(item, p, tInput),
                            undefined,
                            inquiryMode === 'direct'
                          )
                        }
                        className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs flex items-start gap-2.5 ${cls} ${
                          ans ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                        <SciText text={opt} />
                      </button>
                    );
                  })}
                </div>

                {!ans && inquiryMode === 'guided' && (
                  <TelemetryConfirmBar
                    qKey={qKey}
                    draft={draft}
                    elapsedSec={telemetryCtrl.getElapsedSec(qKey)}
                    helpHintText={item.pitfall}
                    explanationText={item.why}
                    onSelectConfidence={(c) => telemetryCtrl.setConfidence(qKey, c)}
                    onRequestHelp={(ht) => telemetryCtrl.markHelpRequested(qKey, ht)}
                    onViewExplanation={(open) => telemetryCtrl.markExplanationViewed(qKey, open)}
                    onAddScratchStroke={(st) => telemetryCtrl.appendScratchpadStroke(qKey, st)}
                    onClearScratchpad={() => telemetryCtrl.clearScratchpad(qKey)}
                    onChangeScratchNote={(note) => telemetryCtrl.setScratchpadNote(qKey, note)}
                    onSubmit={() =>
                      telemetryCtrl.submitSingle(qKey, (p, tInput) =>
                        onAnswerDrill(item, p, tInput)
                      )
                    }
                  />
                )}

                {ans && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5">
                      {ans.ok ? (
                        <span className="text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> 回答正确
                        </span>
                      ) : (
                        <span className="text-red-600 flex items-center gap-1">
                          <XCircle className="h-3.5 w-3.5" /> 已收入错题回炉
                          {item.traps[ans.picked] ? (
                            <>
                              （错因：<SciText text={item.traps[ans.picked]} />）
                            </>
                          ) : null}
                        </span>
                      )}
                    </div>
                    <SciText as="p" className="leading-relaxed text-slate-700" text={item.why} />
                    <p className="text-amber-800 font-medium">
                      避坑提醒：<SciText text={item.pitfall} />
                    </p>
                    <QuestionExplanationFigure
                      itemId={item.id}
                      subject={item.subj}
                      item={{
                        q: item.q,
                        subType: item.tag,
                        knowledgeTags: [item.tag],
                        type: 'single',
                      }}
                    />
                    <TelemetryResultStrip telemetry={tele} resolvedEvent={twinEv} />
                  </div>
                )}
              </TelemetryObserverCard>
            );
          })}
        </div>
      )}

      {/* Mode 2: Verbatim Real Exams + Blind Solve */}
      {mode === 'real' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900">
                {highlightLessonId && crossYearLessonOnly && LESSON_MAP[highlightLessonId] ? (
                  <>
                    跨年份专题真题（第 {LESSON_MAP[highlightLessonId].no} 讲 ·{' '}
                    <SciText text={LESSON_MAP[highlightLessonId].title} />）
                  </>
                ) : year === 'all'
                  ? trackFilter === 'gaokao1'
                    ? '2017–2026 近10年新高考 I 卷地区真题全库'
                    : trackFilter === 'sichuan'
                    ? '2011–2026 四川省历年高考真题全库（自主命题 → 全国 III → 全国甲 → 3+1+2）'
                    : '2011–2026 四川省 + 近10年新高考 I 卷区全量真题库'
                  : activePaper?.title}
              </div>
              <div className="font-mono-num text-xs font-semibold text-slate-700">
                客观题进度 {realStats.done}/{realStats.totalMcq} · 正确率{' '}
                <span className={realStats.acc >= 75 ? 'text-emerald-700' : 'text-amber-700'}>
                  {realStats.acc}%
                </span>
              </div>
            </div>
            {(!blindMode || !crossYearLessonOnly) && (
              <p className="text-xs text-slate-600">
                {year === 'all'
                  ? '已打通 2011–2026 四川自主命题/全国 III/全国甲/新课标 II+选考，以及 2017–2026 全国 I / 新高考 I 卷地区真题。支持盲做、错题回炉与主观大题参考答案对照。'
                  : activePaper?.note}
              </p>
            )}
            <p className="text-xs font-semibold text-blue-700">
              当前共匹配 {filteredRealEntries.length} 题
              {filteredRealEntries.length > displayedRealEntries.length
                ? `（已渲染前 ${displayedRealEntries.length} 题）`
                : ''}
              （{blindMode ? '盲做中：作答后再显示关联讲次与解析' : '已开启讲次透视'}；主观大题可记录作答草稿并对照参考答案）
            </p>
          </div>

          {displayedRealEntries.map(({ paperYear, paper, item }) => {
            const sub = SUBJECTS[item.subj];
            const ink = SUBJECT_INK[item.subj];
            const matObj = item.mat ? paper.materials[item.mat] : undefined;
            const matOpen = item.mat ? !!openMaterials[item.id] : false;
            const recorded = state.real[item.id];
            const answered = recorded !== undefined;
            const showSpoiler = !blindMode || answered;
            const realQKey = `real:${item.id}`;
            const realTele = state.telemetry?.[realQKey];
            const realTwinEv = twinByQKey[realQKey];
            const realGeneMeta = findMatchedGeneWithMeta(item);

            return (
              <div
                key={item.id}
                className={`rounded-xl border bg-white p-5 shadow-xs space-y-3 ${
                  highlightLessonId && item.lesson === highlightLessonId
                    ? 'border-blue-300'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold" style={{ color: ink }}>
                      {sub.name}
                    </span>
                    <span className="font-mono-num font-bold text-slate-900">
                      {paperYear}年 · 第 {item.no} 题
                    </span>
                    {(item.paperLabel || item.track === 'gaokao1') && (
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                          item.track === 'gaokao1'
                            ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                            : 'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {item.paperLabel || `${paperYear} 新高考I卷区`}
                      </span>
                    )}
                    <span className="text-slate-500">
                      · {item.type === 'open' ? '主观大题/填空' : item.type === 'multi' ? '多选' : '单选'}
                      {item.subType ? `（${item.subType}）` : ''}
                    </span>
                    {showSpoiler && item.isTemplate && (
                      <span className="rounded border border-cyan-200 bg-cyan-50 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-800">
                        模板补全
                      </span>
                    )}
                    {showSpoiler && item.difficulty && (
                      <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                        {item.difficulty}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {answered && item.type !== 'open' && (
                      <QuestionTwinCornerBadge telemetry={realTele} resolvedEvent={realTwinEv} />
                    )}
                    {showSpoiler && item.lesson && LESSON_MAP[item.lesson] ? (
                      <button
                        type="button"
                        onClick={() => onOpenLesson(item.lesson!)}
                        className="font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        关联第 {LESSON_MAP[item.lesson].no} 讲 →
                      </button>
                    ) : !showSpoiler ? (
                      <span className="text-[11px] font-medium text-amber-700">
                        盲做保密（答题后揭晓考点）
                      </span>
                    ) : null}
                  </div>
                </div>

                {showSpoiler && ((item.knowledgeTags && item.knowledgeTags.length > 0) || realGeneMeta) && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {realGeneMeta && (
                      <button
                        type="button"
                        onClick={() => onOpenGenes?.(realGeneMeta.gene.id)}
                        className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-bold text-blue-800 hover:border-blue-500 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>考的是同一个模型：{realGeneMeta.coreModel}</span>
                      </button>
                    )}
                    {item.knowledgeTags?.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600"
                      >
                        考点：<SciText text={tag} />
                      </span>
                    ))}
                  </div>
                )}

                {matObj && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <button
                      type="button"
                      onClick={() => setOpenMaterials((p) => ({ ...p, [item.id]: !p[item.id] }))}
                      className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
                    >
                      {matOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      <span>
                        {matOpen ? '收起：' : '展开阅读材料：'}
                        <SciText text={matObj.title} />
                      </span>
                    </button>
                    {matOpen && (
                      <div className="mt-2.5 max-h-[280px] overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-700 border-t border-slate-200 pt-2.5">
                        <SciText text={matObj.text} />
                      </div>
                    )}
                  </div>
                )}

                <SciText
                  as="p"
                  className="text-sm font-medium leading-relaxed whitespace-pre-wrap text-slate-900"
                  text={item.q}
                />
                <QuestionFigure
                  itemId={item.id}
                  subject={item.subj}
                  item={{
                    q: item.q,
                    subType: item.subType,
                    knowledgeTags: showSpoiler ? item.knowledgeTags : undefined,
                    type: item.type,
                  }}
                />

                {/* Single / Multi choice */}
                {item.type !== 'open' && item.opts && (() => {
                  const qKey = `real:${item.id}`;
                  const draft = telemetryCtrl.getDraft(qKey);
                  const tele = state.telemetry?.[qKey];
                  const isMulti = item.type === 'multi';
                  return (
                    <TelemetryObserverCard
                      qKey={qKey}
                      active={!answered}
                      onVisibilityChange={telemetryCtrl.setCardVisible}
                      className="space-y-2"
                    >
                      {item.opts.map((opt, oi) => {
                        const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                        const correctSet = Array.isArray(item.a) ? item.a : [item.a as number];
                        const pickedSet = Array.isArray(recorded)
                          ? recorded
                          : typeof recorded === 'number'
                          ? [recorded]
                          : [];

                        let cls = 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-white';
                        if (answered) {
                          if (correctSet.includes(oi)) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                          else if (pickedSet.includes(oi)) cls = 'border-red-400 bg-red-50 text-red-900';
                          else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                        } else if (
                          (isMulti && draft.pickedMulti.includes(oi)) ||
                          (!isMulti && draft.pickedSingle === oi)
                        ) {
                          cls = 'border-blue-600 bg-blue-50 text-blue-900 font-semibold';
                        }

                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={answered}
                            onMouseEnter={() => telemetryCtrl.onHoverOption(qKey, oi, answered)}
                            onClick={() => {
                              if (isMulti) {
                                telemetryCtrl.toggleMultiOption(qKey, oi);
                              } else {
                                telemetryCtrl.handleSingleClick(
                                  qKey,
                                  oi,
                                  (p, tInput) => onAnswerRealMcq(item, paperYear, p, tInput),
                                  undefined,
                                  inquiryMode === 'direct'
                                );
                              }
                            }}
                            className={`w-full rounded-lg border px-3.5 py-2 text-left text-xs flex items-start gap-2 ${cls} ${
                              answered ? 'cursor-default' : 'cursor-pointer'
                            }`}
                          >
                            <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                            <SciText text={opt} />
                          </button>
                        );
                      })}

                      {!answered && inquiryMode === 'direct' && isMulti && draft.pickedMulti.length > 0 && (
                        <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs">
                          <span className="text-slate-700">
                            已勾选多选：
                            <b className="font-mono-num text-blue-800 ml-1">
                              {draft.pickedMulti.map((i) => ['A', 'B', 'C', 'D'][i] || String(i + 1)).join('')}
                            </b>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              telemetryCtrl.submitMulti(qKey, (arr, tInput) =>
                                onAnswerRealMcq(item, paperYear, arr, tInput)
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>提交多选</span>
                          </button>
                        </div>
                      )}

                      {!answered && inquiryMode === 'guided' && (
                        <TelemetryConfirmBar
                          qKey={qKey}
                          draft={draft}
                          isMulti={isMulti}
                          elapsedSec={telemetryCtrl.getElapsedSec(qKey)}
                          helpHintText={
                            item.knowledgeTags && item.knowledgeTags.length > 0
                              ? `关联考点：${item.knowledgeTags.join(' · ')}`
                              : '先核对临界条件、正负号方向与守恒/平衡适用前提。'
                          }
                          explanationText={item.why}
                          onSelectConfidence={(c) => telemetryCtrl.setConfidence(qKey, c)}
                          onRequestHelp={(ht) => telemetryCtrl.markHelpRequested(qKey, ht)}
                          onViewExplanation={(open) => telemetryCtrl.markExplanationViewed(qKey, open)}
                          onAddScratchStroke={(st) => telemetryCtrl.appendScratchpadStroke(qKey, st)}
                          onClearScratchpad={() => telemetryCtrl.clearScratchpad(qKey)}
                          onChangeScratchNote={(note) => telemetryCtrl.setScratchpadNote(qKey, note)}
                          onSubmit={() => {
                            if (isMulti) {
                              telemetryCtrl.submitMulti(qKey, (arr, tInput) =>
                                onAnswerRealMcq(item, paperYear, arr, tInput)
                              );
                            } else {
                              telemetryCtrl.submitSingle(qKey, (p, tInput) =>
                                onAnswerRealMcq(item, paperYear, p, tInput)
                              );
                            }
                          }}
                        />
                      )}

                      {recorded !== undefined && (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                          <div className="font-bold text-emerald-700">
                            参考答案：
                            {(Array.isArray(item.a) ? item.a : [item.a as number])
                              .map((i) => ['A', 'B', 'C', 'D'][i])
                              .join('')}
                          </div>
                          <SciText as="p" className="leading-relaxed text-slate-700" text={item.why} />
                          <QuestionExplanationFigure
                            itemId={item.id}
                            subject={item.subj}
                            item={{
                              q: item.q,
                              subType: item.subType,
                              knowledgeTags: item.knowledgeTags,
                              type: item.type,
                            }}
                          />
                          <TelemetryResultStrip telemetry={tele} resolvedEvent={realTwinEv} />
                        </div>
                      )}
                    </TelemetryObserverCard>
                  );
                })()}

                {/* Open-ended Question Draft, Examiner Grader & Reference Answer */}
                {item.type === 'open' && (() => {
                  const openRubric = openGraderVisible[item.id]
                    ? buildRubricForRealExamItem(item)
                    : null;
                  const guidedSteps =
                    inquiryMode === 'guided' ? buildGuidedStepPrompts(item.subj, item.q) : [];
                  return (
                    <div className="space-y-3">
                      {inquiryMode === 'guided' && guidedSteps.length > 0 && (
                        <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3 space-y-1.5 text-xs">
                          <div className="font-bold text-blue-900">分步追问支架（引导思考，不剧透答案）：</div>
                          {guidedSteps.map((gs) => (
                            <div key={gs.step} className="flex items-start gap-2 text-slate-700">
                              <span className="shrink-0 font-semibold text-blue-700">{gs.step}：</span>
                              <span>{gs.prompt}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <textarea
                        rows={3}
                        value={openDrafts[item.id] || ''}
                        onChange={(e) => setOpenDrafts((p) => ({ ...p, [item.id]: e.target.value }))}
                        placeholder="输入你的完整思路、方程式/物理方程、生物因果长句或翻译/作文要点..."
                        className="w-full rounded-lg border border-slate-300 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenGraderVisible((p) => ({ ...p, [item.id]: !p[item.id] }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                            openGraderVisible[item.id]
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                          }`}
                        >
                          <Scale className="w-3.5 h-3.5" />
                          {openGraderVisible[item.id] ? '收起阅卷采分模拟' : '阅卷人采分模拟 & Diff'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenRefVisible((p) => ({ ...p, [item.id]: !p[item.id] }))
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          {openRefVisible[item.id] ? '隐藏官方参考答案' : '查看官方参考答案'}
                        </button>
                        {openRubric?.matchedGene && onOpenGenes && (
                          <button
                            type="button"
                            onClick={() => onOpenGenes(openRubric.matchedGene!.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                            <span>同源基因：{openRubric.matchedGene.code}</span>
                          </button>
                        )}
                        {(openDrafts[item.id] || '').trim() && (
                          <button
                            type="button"
                            onClick={() =>
                              onLogOpenMistake({
                                subj: item.subj,
                                chapId: item.chapId,
                                lessonId: item.lesson,
                                source: `${paper?.year || year}真题第${item.no}题（主观大题自检）`,
                                q: item.q,
                                myChoice: openDrafts[item.id],
                                correctChoice: item.a ? String(item.a) : item.why || '',
                                why: item.why || '对照参考答案自查步骤与采分关键词',
                                trap: '推导跳步',
                              })
                            }
                            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                          >
                            归入错题回炉
                          </button>
                        )}
                      </div>

                      {openGraderVisible[item.id] && openRubric && (
                        <ExaminerGraderPanel
                          rubricKey={`real-open-${item.id}`}
                          subj={item.subj}
                          steps={openRubric.steps}
                          sampleFlawedAnswer={openRubric.sampleFlawed}
                          sampleStandardAnswer={openRubric.sampleStandard}
                          initialStudentAnswer={openDrafts[item.id] || ''}
                          compact
                        />
                      )}

                      {openRefVisible[item.id] && (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                          <div className="font-bold text-emerald-700">参考答案与解析：</div>
                          {item.a !== undefined && item.a !== '' && (
                            <SciText as="p" className="whitespace-pre-wrap text-slate-900" text={String(item.a)} />
                          )}
                          {item.why && (
                            <SciText
                              as="p"
                              className="text-slate-600 border-t border-slate-200 pt-1.5 whitespace-pre-wrap"
                              text={item.why}
                            />
                          )}
                          <QuestionExplanationFigure
                            itemId={item.id}
                            subject={item.subj}
                            item={{
                              q: item.q,
                              subType: item.subType,
                              knowledgeTags: item.knowledgeTags,
                              type: item.type,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })}

          {filteredRealEntries.length > displayedRealEntries.length && (
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + 60)}
                className="rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-xs font-bold text-blue-800 hover:bg-blue-100 cursor-pointer"
              >
                加载更多真题（已展示 {displayedRealEntries.length} / {filteredRealEntries.length} 题，点击继续展示 60 题）
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredRealEntries.length)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                展开全部 ({filteredRealEntries.length} 题)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Mode 3: Municipal Mock Exams Bank (Chengdu, Mianyang, Deyang, Nanchong, Luzhou, Yibin) */}
      {mode === 'municipal' && (
        <div className="space-y-4">
          {/* Header Card */}
          <div className="rounded-xl border border-indigo-200 bg-white p-4 shadow-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-indigo-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  {cityFilter === 'all' ? '川内各名市' : `${cityFilter}市`}
                  {roundFilter === 'all' ? '全轮次诊断模考库' : `·${roundFilter}精选题库`}
                  {selectedPaperId !== 'all' && (
                    <span className="text-xs font-normal text-slate-500 ml-1.5">
                      ({MUNICIPAL_MOCKS[selectedPaperId]?.title})
                    </span>
                  )}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num font-semibold text-slate-700">
                <span className="text-indigo-700">
                  解答/大题：{filteredMunicipalEntries.filter((e) => e.item.type === 'open').length} 道
                </span>
                <span>
                  客观题进度：{municipalStats.done}/{municipalStats.totalMcq} · 正确率{' '}
                  <span className={municipalStats.acc >= 75 ? 'text-emerald-700' : 'text-amber-700'}>
                    {municipalStats.acc}%
                  </span>
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-600">
              汇聚成都市（一诊/二诊）、绵阳市（一诊/二诊）、德阳市、南充市（适应性联考）、泸州市与宜宾市高三精选大题与压轴题，支持盲做核对与官方参考解析自查。
            </p>
          </div>

          {filteredMunicipalEntries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              未找到匹配的试题，请尝试切换城市、轮次或题型筛选条件。
            </div>
          ) : (
            filteredMunicipalEntries.map(({ paper, item }, idx) => {
              const sub = SUBJECTS[item.subj];
              const ink = SUBJECT_INK[item.subj];
              const recorded = state.real[item.id] ?? municipalAnswers[item.id];
              const answered = recorded !== undefined;
              const showSpoiler = !blindMode || answered;
              const muniQKey = `municipal:${item.id}`;
              const muniTele = state.telemetry?.[muniQKey];
              const muniTwinEv = twinByQKey[muniQKey];
              const muniGeneMeta = findMatchedGeneWithMeta(item);

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold" style={{ color: ink }}>
                        {sub.name}
                      </span>
                      <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-900">
                        {item.city} · {item.round}
                      </span>
                      <span className="font-mono-num font-bold text-slate-900">
                        {item.no}
                      </span>
                      <span className="text-slate-500">
                        · {item.type === 'open' ? '主观大题/解答' : item.type === 'multi' ? '多选题' : '单选题'}
                      </span>
                      {showSpoiler && (
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                          {item.difficulty}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {answered && item.type !== 'open' && (
                        <QuestionTwinCornerBadge telemetry={muniTele} resolvedEvent={muniTwinEv} />
                      )}
                      {showSpoiler && item.lesson && LESSON_MAP[item.lesson] ? (
                        <button
                          type="button"
                          onClick={() => onOpenLesson(item.lesson!)}
                          className="font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          关联第 {LESSON_MAP[item.lesson].no} 讲 →
                        </button>
                      ) : !showSpoiler ? (
                        <span className="text-[11px] font-medium text-amber-700">
                          盲做保密（作答后揭晓考点）
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {showSpoiler && ((item.knowledgeTags && item.knowledgeTags.length > 0) || muniGeneMeta) && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {muniGeneMeta && (
                        <button
                          type="button"
                          onClick={() => onOpenGenes?.(muniGeneMeta.gene.id)}
                          className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-bold text-blue-800 hover:border-blue-500 cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>考的是同一个模型：{muniGeneMeta.coreModel}</span>
                        </button>
                      )}
                      {item.knowledgeTags?.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-indigo-100 bg-indigo-50/70 px-2 py-0.5 font-medium text-indigo-800"
                        >
                          考点：<SciText text={tag} />
                        </span>
                      ))}
                      {item.gaokaoFit && (
                        <span className="text-[11px] text-slate-500 self-center">
                          （<SciText text={item.gaokaoFit} />）
                        </span>
                      )}
                    </div>
                  )}

                  <SciText
                    as="p"
                    className="text-sm font-medium leading-relaxed whitespace-pre-wrap text-slate-900"
                    text={item.q}
                  />
                  <QuestionFigure
                    itemId={item.id}
                    subject={item.subj}
                    item={{
                      q: item.q,
                      subType: item.subType,
                      knowledgeTags: showSpoiler ? item.knowledgeTags : undefined,
                      type: item.type,
                    }}
                  />

                  {/* Single / Multi choice options */}
                  {item.type !== 'open' && item.opts && (() => {
                    const qKey = `municipal:${item.id}`;
                    const draft = telemetryCtrl.getDraft(qKey);
                    const tele = state.telemetry?.[qKey];
                    const isMulti = item.type === 'multi';
                    return (
                      <TelemetryObserverCard
                        qKey={qKey}
                        active={!answered}
                        onVisibilityChange={telemetryCtrl.setCardVisible}
                        className="space-y-2"
                      >
                        {item.opts.map((opt, oi) => {
                          const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                          const correctSet = Array.isArray(item.a) ? item.a : [item.a as number];
                          const pickedSet = Array.isArray(recorded)
                            ? recorded
                            : typeof recorded === 'number'
                            ? [recorded]
                            : [];

                          let cls = 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-white';
                          if (answered) {
                            if (correctSet.includes(oi)) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                            else if (pickedSet.includes(oi)) cls = 'border-red-400 bg-red-50 text-red-900';
                            else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                          } else if (
                            (isMulti && draft.pickedMulti.includes(oi)) ||
                            (!isMulti && draft.pickedSingle === oi)
                          ) {
                            cls = 'border-indigo-600 bg-indigo-50 text-indigo-900 font-semibold';
                          }

                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={answered}
                              onMouseEnter={() => telemetryCtrl.onHoverOption(qKey, oi, answered)}
                              onClick={() => {
                                if (isMulti) {
                                  telemetryCtrl.toggleMultiOption(qKey, oi);
                                } else {
                                  telemetryCtrl.handleSingleClick(
                                    qKey,
                                    oi,
                                    (p, tInput) => handleAnswerMunicipalMcq(item, p, tInput),
                                    undefined,
                                    inquiryMode === 'direct'
                                  );
                                }
                              }}
                              className={`w-full rounded-lg border px-3.5 py-2 text-left text-xs flex items-start gap-2 ${cls} ${
                                answered ? 'cursor-default' : 'cursor-pointer'
                              }`}
                            >
                              <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                              <SciText text={opt} />
                            </button>
                          );
                        })}

                        {!answered && inquiryMode === 'direct' && isMulti && draft.pickedMulti.length > 0 && (
                          <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs">
                            <span className="text-slate-700">
                              已勾选多选：
                              <b className="font-mono-num text-indigo-800 ml-1">
                                {draft.pickedMulti.map((i) => ['A', 'B', 'C', 'D'][i] || String(i + 1)).join('')}
                              </b>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                telemetryCtrl.submitMulti(qKey, (arr, tInput) =>
                                  handleAnswerMunicipalMcq(item, arr, tInput)
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>提交多选</span>
                            </button>
                          </div>
                        )}

                        {!answered && inquiryMode === 'guided' && (
                          <TelemetryConfirmBar
                            qKey={qKey}
                            draft={draft}
                            isMulti={isMulti}
                            elapsedSec={telemetryCtrl.getElapsedSec(qKey)}
                            helpHintText={
                              item.knowledgeTags && item.knowledgeTags.length > 0
                                ? `关联考点：${item.knowledgeTags.join(' · ')}`
                                : item.gaokaoFit || '先标出临界条件与单位量纲再核对选项。'
                            }
                            explanationText={item.why}
                            onSelectConfidence={(c) => telemetryCtrl.setConfidence(qKey, c)}
                            onRequestHelp={(ht) => telemetryCtrl.markHelpRequested(qKey, ht)}
                            onViewExplanation={(open) => telemetryCtrl.markExplanationViewed(qKey, open)}
                            onAddScratchStroke={(st) => telemetryCtrl.appendScratchpadStroke(qKey, st)}
                            onClearScratchpad={() => telemetryCtrl.clearScratchpad(qKey)}
                            onChangeScratchNote={(note) => telemetryCtrl.setScratchpadNote(qKey, note)}
                            onSubmit={() => {
                              if (isMulti) {
                                telemetryCtrl.submitMulti(qKey, (arr, tInput) =>
                                  handleAnswerMunicipalMcq(item, arr, tInput)
                                );
                              } else {
                                telemetryCtrl.submitSingle(qKey, (p, tInput) =>
                                  handleAnswerMunicipalMcq(item, p, tInput)
                                );
                              }
                            }}
                          />
                        )}

                        {recorded !== undefined && (
                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                            <div className="font-bold text-emerald-700">
                              参考答案：
                              {(Array.isArray(item.a) ? item.a : [item.a as number])
                                .map((i) => ['A', 'B', 'C', 'D'][i])
                                .join('')}
                            </div>
                            <SciText as="p" className="leading-relaxed text-slate-700" text={item.why} />
                            <QuestionExplanationFigure
                              itemId={item.id}
                              subject={item.subj}
                              item={{
                                q: item.q,
                                subType: item.subType,
                                knowledgeTags: item.knowledgeTags,
                                type: item.type,
                              }}
                            />
                            <TelemetryResultStrip telemetry={tele} resolvedEvent={muniTwinEv} />
                          </div>
                        )}
                      </TelemetryObserverCard>
                    );
                  })()}

                  {/* Official Reference & Examiner Grader for Municipal Mocks */}
                  <div className="pt-1 space-y-2.5">
                    {item.type === 'open' && inquiryMode === 'guided' && (
                      <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 space-y-1.5 text-xs">
                        <div className="font-bold text-indigo-950">分步追问支架（引导思考，不剧透答案）：</div>
                        {buildGuidedStepPrompts(item.subj, item.q).map((gs) => (
                          <div key={gs.step} className="flex items-start gap-2 text-slate-700">
                            <span className="shrink-0 font-semibold text-indigo-700">{gs.step}：</span>
                            <span>{gs.prompt}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {item.type === 'open' && (
                      <textarea
                        rows={2}
                        value={openDrafts[item.id] || ''}
                        onChange={(e) => setOpenDrafts((p) => ({ ...p, [item.id]: e.target.value }))}
                        placeholder="写下你的解答要点，再点击下方开启「阅卷人采分模拟 & Diff」核查失分点..."
                        className="w-full rounded-lg border border-slate-300 bg-slate-50/70 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                      />
                    )}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {item.type === 'open' && (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenGraderVisible((p) => ({ ...p, [item.id]: !p[item.id] }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                            openGraderVisible[item.id]
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                          }`}
                        >
                          <Scale className="w-3.5 h-3.5" />
                          {openGraderVisible[item.id] ? '收起阅卷采分模拟' : '阅卷人采分模拟 & Diff'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setMunicipalOpenRefVisible((p) => ({ ...p, [item.id]: !p[item.id] }))
                        }
                        className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {municipalOpenRefVisible[item.id] ? '▲ 收起官方参考答案' : '▼ 查看官方参考答案与原始解析'}
                      </button>
                    </div>
                    {item.type === 'open' && openGraderVisible[item.id] && (() => {
                      const munRubric = buildRubricForRealExamItem(item);
                      return (
                        <div className="space-y-2">
                          {munRubric.matchedGene && onOpenGenes && (
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => onOpenGenes(munRubric.matchedGene!.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                              >
                                <GitBranch className="w-3 h-3" />
                                <span>查看同源母题变式（{munRubric.matchedGene.code}）</span>
                              </button>
                            </div>
                          )}
                          <ExaminerGraderPanel
                            rubricKey={`mun-open-${item.id}`}
                            subj={item.subj}
                            steps={munRubric.steps}
                            sampleFlawedAnswer={munRubric.sampleFlawed}
                            sampleStandardAnswer={munRubric.sampleStandard}
                            initialStudentAnswer={openDrafts[item.id] || ''}
                            compact
                          />
                        </div>
                      );
                    })()}
                    {municipalOpenRefVisible[item.id] && (
                      <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                        <div className="font-bold text-emerald-700">官方参考答案：</div>
                        <p className="whitespace-pre-wrap text-slate-900">
                          {item.type === 'open' ? (
                            <SciText text={String(item.a)} />
                          ) : (
                            (Array.isArray(item.a) ? item.a : [item.a as number])
                              .map((i) => ['A', 'B', 'C', 'D'][i])
                              .join('')
                          )}
                        </p>
                        {item.why && (
                          <SciText
                            as="p"
                            className="text-slate-600 border-t border-slate-200 pt-1.5 whitespace-pre-wrap"
                            text={item.why}
                          />
                        )}
                        <QuestionExplanationFigure
                          itemId={item.id}
                          subject={item.subj}
                          item={{
                            q: item.q,
                            subType: item.subType,
                            knowledgeTags: item.knowledgeTags,
                            type: item.type,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
