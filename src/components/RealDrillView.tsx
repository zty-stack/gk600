import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  Filter,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import {
  ALL_CHAPTERS,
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
import { RealExamItem, RealExamPaper, SichuanDrillItem, SubjectKey, WorkbenchState } from '../types/workbench';
import {
  BigQuestionTemplateResult,
  GeneratedDrillQuestion,
  OpenGradeResult,
  generateBigQuestionTemplate,
  generateMeceDrill,
  gradeOpenAnswer,
} from '../services/aiService';

interface RealDrillViewProps {
  state: WorkbenchState;
  initialMode?: 'sichuan' | 'real' | 'municipal' | 'ai';
  initialYear?: string;
  highlightLessonId?: string | null;
  onClearHighlightLesson?: () => void;
  onInjectExamTemplates?: (
    papers: Record<string, RealExamPaper>,
    meta: { generatedAt: string; totalInjected: number; coveredYears: number[] },
    strategy?: 'merge' | 'replace'
  ) => void;
  onAnswerDrill: (item: SichuanDrillItem, pickedIdx: number) => void;
  onAnswerRealMcq: (item: RealExamItem, year: number, picked: number | number[]) => void;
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
}) => {
  const effectiveRealExams = useMemo(
    () => mergeRealExamsWithInjected(REAL_EXAMS, state.injectedExams),
    [state.injectedExams]
  );

  const availableYears = useMemo(
    () => Object.keys(effectiveRealExams).sort((a, b) => Number(b) - Number(a)),
    [effectiveRealExams]
  );

  const coverageAudit = useMemo(
    () => auditExamCoverageMatrix(effectiveRealExams),
    [effectiveRealExams]
  );

  const [mode, setMode] = useState<'sichuan' | 'real' | 'municipal' | 'ai'>(initialMode || 'real');
  const [trackFilter, setTrackFilter] = useState<'all' | 'sichuan' | 'gaokao1'>('all');
  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'single' | 'multi' | 'open'>('all');
  const [year, setYear] = useState<string>(initialYear || availableYears[0] || '2025');
  const [visibleLimit, setVisibleLimit] = useState<number>(60);
  const [blindMode, setBlindMode] = useState<boolean>(true);
  const [crossYearLessonOnly, setCrossYearLessonOnly] = useState<boolean>(false);
  const [openMaterials, setOpenMaterials] = useState<Record<string, boolean>>({});
  const [multiDraft, setMultiDraft] = useState<Record<string, number[]>>({});

  // Municipal Mocks filters & state
  const [cityFilter, setCityFilter] = useState<'all' | SichuanCity>('all');
  const [roundFilter, setRoundFilter] = useState<'all' | MockRound>('all');
  const [selectedPaperId, setSelectedPaperId] = useState<'all' | string>('all');
  const [municipalAnswers, setMunicipalAnswers] = useState<Record<string, number | number[]>>({});
  const [municipalMultiDraft, setMunicipalMultiDraft] = useState<Record<string, number[]>>({});
  const [municipalOpenRefVisible, setMunicipalOpenRefVisible] = useState<Record<string, boolean>>({});

  // AI Big Question Analysis Template state
  const [bigTemplateLoading, setBigTemplateLoading] = useState<Record<string, boolean>>({});
  const [bigTemplateResults, setBigTemplateResults] = useState<Record<string, BigQuestionTemplateResult>>({});
  const [bigTemplateErrors, setBigTemplateErrors] = useState<Record<string, string>>({});
  const [bigTemplateOpen, setBigTemplateOpen] = useState<Record<string, boolean>>({});
  const [bigTemplateThoughts, setBigTemplateThoughts] = useState<Record<string, string>>({});
  const [bigTemplateSynced, setBigTemplateSynced] = useState<Record<string, boolean>>({});
  const [copiedTemplateId, setCopiedTemplateId] = useState<string | null>(null);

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

  // Open question AI rubric grader state
  const [openDrafts, setOpenDrafts] = useState<Record<string, string>>({});
  const [openResults, setOpenResults] = useState<Record<string, OpenGradeResult>>({});
  const [openLoading, setOpenLoading] = useState<Record<string, boolean>>({});
  const [openErrors, setOpenErrors] = useState<Record<string, string>>({});
  const [openRefVisible, setOpenRefVisible] = useState<Record<string, boolean>>({});

  // AI MECE drill generator state
  const [aiSubj, setAiSubj] = useState<SubjectKey>('math');
  const [aiChapId, setAiChapId] = useState('ma3');
  const [aiFocus, setAiFocus] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiQuestions, setAiQuestions] = useState<GeneratedDrillQuestion[]>([]);
  const [aiAnswers, setAiAnswers] = useState<Record<number, number>>({});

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

  const handleGenerateBigQuestionTemplate = async (
    item: RealExamItem | MunicipalMockItem,
    city?: string,
    round?: string
  ) => {
    setBigTemplateLoading((prev) => ({ ...prev, [item.id]: true }));
    setBigTemplateErrors((prev) => ({ ...prev, [item.id]: '' }));
    setBigTemplateOpen((prev) => ({ ...prev, [item.id]: true }));

    try {
      const studentThought = bigTemplateThoughts[item.id] || openDrafts[item.id] || '';
      const result = await generateBigQuestionTemplate({
        subjectName: SUBJECTS[item.subj].name,
        questionStem: item.q,
        knowledgeTags: item.knowledgeTags || [item.lesson || '综合大题'],
        city: (item as MunicipalMockItem).city || city || '名校模考',
        round: (item as MunicipalMockItem).round || round || '诊断统考',
        referenceAnswer: `${item.a ? String(item.a) + '\n' : ''}${item.why || ''}`,
        studentThoughts: studentThought,
      });
      setBigTemplateResults((prev) => ({ ...prev, [item.id]: result }));
    } catch (err) {
      setBigTemplateErrors((prev) => ({
        ...prev,
        [item.id]: err instanceof Error ? err.message : '大题解析模版生成失败',
      }));
    } finally {
      setBigTemplateLoading((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const handleSyncThoughtToMistakes = (
    item: RealExamItem | MunicipalMockItem,
    tpl: BigQuestionTemplateResult,
    city?: string,
    round?: string
  ) => {
    const studentThought = (bigTemplateThoughts[item.id] || openDrafts[item.id] || '').trim();
    const cityStr = (item as MunicipalMockItem).city || city || '四川名校';
    const roundStr = (item as MunicipalMockItem).round || round || '诊断模考';
    const sourceName = `${cityStr}·${roundStr}·第${item.no}题（大题规范采分模版）`;

    const formattedScoring = tpl.scoringSteps
      .map((s, idx) => `[采分步 ${idx + 1}] ${s.stepName} (${s.scoreWeight})\n${s.content}`)
      .join('\n\n');

    onLogOpenMistake({
      subj: item.subj,
      source: sourceName,
      q: item.q,
      correctChoice: `【${tpl.templateTitle}】\n\n【题眼定位与动笔动作】\n${tpl.firstAction}\n\n【官方参考答案】\n${item.a ? String(item.a) : item.why || '详见解析'}`,
      why: `【核心考点原理与适用前提】\n${tpl.coreTheorems.join('\n')}\n\n【分步采分规范表】\n${formattedScoring}\n\n【高频失分陷阱】\n${tpl.pitfalls.join('；')}\n\n【考场杀招迁移口诀】\n${tpl.methodTransfer}\n\n【原题解析】\n${item.why || ''}`,
      trap: tpl.suggestedTrap || '推导跳步',
    });

    setBigTemplateSynced((prev) => ({ ...prev, [item.id]: true }));
  };

  const handleCopyTemplateText = (item: RealExamItem | MunicipalMockItem, tpl: BigQuestionTemplateResult) => {
    const text = `${tpl.templateTitle}\n\n` +
      `【题眼定位与动笔动作】\n${tpl.firstAction}\n\n` +
      `【核心原理与适用前提】\n${tpl.coreTheorems.join('\n')}\n\n` +
      `【高考分步采分规范】\n` +
      tpl.scoringSteps.map((s, i) => `${i + 1}. ${s.stepName} (${s.scoreWeight})\n   ${s.content}`).join('\n') +
      `\n\n【高频失分陷阱】\n${tpl.pitfalls.join('\n')}\n\n` +
      `【考场杀招迁移口诀】\n${tpl.methodTransfer}`;

    navigator.clipboard?.writeText(text);
    setCopiedTemplateId(item.id);
    setTimeout(() => setCopiedTemplateId(null), 2500);
  };

  const handleAnswerMunicipalMcq = (item: MunicipalMockItem, picked: number | number[]) => {
    setMunicipalAnswers((prev) => ({ ...prev, [item.id]: picked }));
    onAnswerRealMcq(item, item.mockYear, picked);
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

  const aiChaptersForSubj = useMemo(
    () => ALL_CHAPTERS.filter((c) => c.subj === aiSubj),
    [aiSubj]
  );

  const handleSubjChangeForAi = (sk: SubjectKey) => {
    setAiSubj(sk);
    const first = ALL_CHAPTERS.find((c) => c.subj === sk);
    if (first) setAiChapId(first.id);
  };

  const handleGradeOpen = async (item: RealExamItem, paper: typeof activePaper) => {
    const draft = (openDrafts[item.id] || '').trim();
    if (!draft) return;
    setOpenLoading((p) => ({ ...p, [item.id]: true }));
    setOpenErrors((p) => ({ ...p, [item.id]: '' }));
    try {
      const matObj = item.mat && paper ? paper.materials[item.mat] : undefined;
      const matText = matObj ? `\n【${matObj.title}】\n${matObj.text}` : '';
      const result = await gradeOpenAnswer({
        subjectName: SUBJECTS[item.subj].name,
        questionStem: `${item.q}${matText}`,
        referenceAnswer: `${item.a ? String(item.a) + '\n' : ''}解析：${item.why}`,
        studentAnswer: draft,
      });
      setOpenResults((p) => ({ ...p, [item.id]: result }));
      if (result.estimatedScore < result.maxScore * 0.7 && result.suggestedTrap) {
        onLogOpenMistake({
          subj: item.subj,
          source: `${paper?.year || year}真题第${item.no}题（AI主观批改）`,
          q: item.q,
          correctChoice: item.a ? String(item.a) : item.why || '',
          why: `未命中得分点：${result.missingKeywords.join('、') || item.why}`,
          trap: result.suggestedTrap,
        });
      }
    } catch (err) {
      setOpenErrors((p) => ({
        ...p,
        [item.id]: err instanceof Error ? err.message : '批改失败',
      }));
    } finally {
      setOpenLoading((p) => ({ ...p, [item.id]: false }));
    }
  };

  const handleGenerateAiDrill = async () => {
    const chap = ALL_CHAPTERS.find((c) => c.id === aiChapId) || aiChaptersForSubj[0];
    if (!chap) return;
    setAiLoading(true);
    setAiError(null);
    setAiQuestions([]);
    setAiAnswers({});
    try {
      const topTraps = Object.entries(state.trapStat)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([k, v]) => `${k}(${v}次)`)
        .join('、');
      const res = await generateMeceDrill({
        subjectName: SUBJECTS[aiSubj].name,
        chapterName: chap.name,
        textbook: chap.book,
        weakTraps: topTraps,
        focusTopic: aiFocus,
      });
      setAiQuestions(res.questions || []);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : '生成失败');
    } finally {
      setAiLoading(false);
    }
  };

  const handlePickAiDrill = (qi: number, oi: number, q: GeneratedDrillQuestion) => {
    if (aiAnswers[qi] !== undefined) return;
    setAiAnswers((p) => ({ ...p, [qi]: oi }));
    if (oi !== q.a) {
      const chap = ALL_CHAPTERS.find((c) => c.id === aiChapId);
      onLogOpenMistake({
        subj: aiSubj,
        source: `AI靶向特训 · ${chap?.name.replace(/^[^·]*·\s*/, '') || aiSubj}`,
        q: q.q,
        correctChoice: q.opts[q.a] || '',
        why: `${q.why}（避坑：${q.pitfall}）`,
        trap: q.traps?.[oi] || '概念混淆',
      });
    }
  };

  const renderBigQuestionTemplateSection = (
    item: RealExamItem | MunicipalMockItem,
    cityStr?: string,
    roundStr?: string
  ) => {
    const loading = !!bigTemplateLoading[item.id];
    const tpl = bigTemplateResults[item.id];
    const err = bigTemplateErrors[item.id];
    const open = !!bigTemplateOpen[item.id];
    const synced = !!bigTemplateSynced[item.id];
    const isCopied = copiedTemplateId === item.id;

    return (
      <div className="rounded-xl border border-indigo-200/90 bg-indigo-50/30 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span className="text-xs font-bold text-indigo-950">
              AI 考场大题解析与分步踩分模版（对标高考采分细则）
            </span>
            {tpl && (
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
                已生成模版
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!tpl && !loading && (
              <button
                type="button"
                onClick={() => handleGenerateBigQuestionTemplate(item, cityStr, roundStr)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>生成大题解析模版</span>
              </button>
            )}
            {loading && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>AI 正在研判考点并拆解踩分模版…</span>
              </span>
            )}
            {tpl && (
              <button
                type="button"
                onClick={() => setBigTemplateOpen((prev) => ({ ...prev, [item.id]: !open }))}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
              >
                {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                <span>{open ? '收起模版' : '展开查看模版'}</span>
              </button>
            )}
          </div>
        </div>

        {err && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            {err}
          </div>
        )}

        {tpl && open && (
          <div className="space-y-3.5 pt-1">
            {/* Template Header & Actions */}
            <div className="rounded-lg border border-indigo-200 bg-white p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-2">
                <h4 className="text-xs sm:text-sm font-bold text-indigo-950 flex items-center gap-1.5">
                  <BookmarkCheck className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>{tpl.templateTitle}</span>
                </h4>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyTemplateText(item, tpl)}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {isCopied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    <span>{isCopied ? '已复制' : '复制模版'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenerateBigQuestionTemplate(item, cityStr, roundStr)}
                    title="重新生成"
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>重析</span>
                  </button>
                </div>
              </div>

              {/* First Action: 15 seconds */}
              <div className="rounded-md bg-amber-50/80 border border-amber-200/80 p-2.5 text-xs space-y-1">
                <div className="font-bold text-amber-900 flex items-center gap-1">
                  <span>⚡ 题眼突破与前 15 秒动笔动作：</span>
                </div>
                <p className="text-amber-950 leading-relaxed font-medium">{tpl.firstAction}</p>
              </div>

              {/* Core Theorems */}
              <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5 text-xs space-y-1.5">
                <div className="font-bold text-slate-800">📚 核心考点原理与适用前提核对：</div>
                <ul className="list-disc list-inside space-y-1 text-slate-700">
                  {tpl.coreTheorems.map((thm, ti) => (
                    <li key={ti}>{thm}</li>
                  ))}
                </ul>
              </div>

              {/* Scoring Steps */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-indigo-900">🎯 高考阅卷分步采分规范表：</div>
                <div className="grid grid-cols-1 gap-2">
                  {tpl.scoringSteps.map((step, si) => (
                    <div
                      key={si}
                      className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-indigo-900">
                        <span>{step.stepName}</span>
                        <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] text-indigo-800">
                          采分权重：{step.scoreWeight}
                        </span>
                      </div>
                      <p className="text-slate-800 leading-relaxed font-sans">{step.content}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pitfalls & Kill Move */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="rounded-md bg-red-50/80 border border-red-200/70 p-2.5 space-y-1">
                  <div className="font-bold text-red-900">⚠️ 高频失分陷阱：</div>
                  <ul className="list-disc list-inside space-y-0.5 text-red-950">
                    {tpl.pitfalls.map((pf, pfi) => (
                      <li key={pfi}>{pf}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-md bg-emerald-50/80 border border-emerald-200/70 p-2.5 space-y-1">
                  <div className="font-bold text-emerald-900">🚀 考场杀招迁移口诀：</div>
                  <p className="text-emerald-950 leading-relaxed font-medium">{tpl.methodTransfer}</p>
                  <div className="text-[11px] text-emerald-800 font-semibold pt-1">
                    对应归因：{tpl.suggestedTrap}
                  </div>
                </div>
              </div>
            </div>

            {/* Student Reflection & Pipeline Sync */}
            <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor={`thoughts-${item.id}`} className="font-bold text-slate-900">
                  ✍️ 我的现场推导草稿 / 解题思路反思笔记：
                </label>
                <span className="text-[11px] text-slate-500">
                  输入你的草稿要点，同步后将作为「我的作答」存入错题流水线
                </span>
              </div>
              <textarea
                id={`thoughts-${item.id}`}
                rows={3}
                value={bigTemplateThoughts[item.id] || openDrafts[item.id] || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setBigTemplateThoughts((prev) => ({ ...prev, [item.id]: val }));
                  setOpenDrafts((prev) => ({ ...prev, [item.id]: val }));
                }}
                placeholder="记录你的关键算式、卡壳的地方或漏掉的前提（例：忘记分类讨论 a>0 还是 a<=0；第一步切线斜率算错符号…）"
                className="w-full rounded-lg border border-slate-300 bg-slate-50/60 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSyncThoughtToMistakes(item, tpl, cityStr, roundStr)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>一键同步思路至错题回炉流水线</span>
                </button>

                {synced && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>已成功归入错题回炉流水线（艾宾浩斯复习已排期）</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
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
            <button
              type="button"
              onClick={() => setMode('ai')}
              className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                mode === 'ai' ? 'bg-cyan-700 text-white' : 'text-cyan-800 hover:bg-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI MECE 靶向出题</span>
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
            {mode !== 'ai' && (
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
            )}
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

        {mode !== 'ai' && (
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
        )}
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
            const sub = SUBJECTS[item.subj];
            const ink = SUBJECT_INK[item.subj];
            const showMeta = !blindMode || Boolean(ans);
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-slate-500">#{idx + 1}</span>
                    <span className="font-bold" style={{ color: ink }}>
                      {sub.name}
                    </span>
                    {showMeta ? (
                      <>
                        <span className="text-slate-600">· {item.tag}</span>
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                          {item.difficulty}
                        </span>
                      </>
                    ) : (
                      <span className="text-[11px] text-amber-700 font-medium">
                        · 盲做题（作答后揭晓考点标签）
                      </span>
                    )}
                  </div>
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

                <p className="text-sm font-medium leading-relaxed text-slate-900">{item.q}</p>

                <div className="grid grid-cols-1 gap-2">
                  {item.opts.map((opt, oi) => {
                    const letter = ['A', 'B', 'C', 'D'][oi];
                    const picked = ans?.picked === oi;
                    const correct = oi === item.a;
                    let cls = 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-white';
                    if (ans) {
                      if (correct) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                      else if (picked) cls = 'border-red-400 bg-red-50 text-red-900';
                      else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={Boolean(ans)}
                        onClick={() => onAnswerDrill(item, oi)}
                        className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs flex items-start gap-2.5 ${cls} ${
                          ans ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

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
                          {item.traps[ans.picked] ? `（错因：${item.traps[ans.picked]}）` : ''}
                        </span>
                      )}
                    </div>
                    <p className="leading-relaxed text-slate-700">{item.why}</p>
                    <p className="text-amber-800 font-medium">避坑提醒：{item.pitfall}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Mode 2: Verbatim Real Exams + Blind Solve + AI Open Grader */}
      {mode === 'real' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900">
                {highlightLessonId && crossYearLessonOnly && LESSON_MAP[highlightLessonId]
                  ? `跨年份专题真题（第 ${LESSON_MAP[highlightLessonId].no} 讲 · ${LESSON_MAP[highlightLessonId].title}）`
                  : year === 'all'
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
                  ? '已打通 2011–2026 四川自主命题/全国 III/全国甲/新课标 II+选考，以及 2017–2026 全国 I / 新高考 I 卷地区真题。支持盲做、错题回炉与主观大题 AI 逐项采分。'
                  : activePaper?.note}
              </p>
            )}
            <p className="text-xs font-semibold text-blue-700">
              当前共匹配 {filteredRealEntries.length} 题
              {filteredRealEntries.length > displayedRealEntries.length
                ? `（已渲染前 ${displayedRealEntries.length} 题）`
                : ''}
              （{blindMode ? '盲做中：作答后再显示关联讲次与解析' : '已开启讲次透视'}；主观大题可直接输入思路，由 AI 按采分点批改）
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

                {showSpoiler && item.knowledgeTags && item.knowledgeTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {item.knowledgeTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600"
                      >
                        考点：{tag}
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
                      <span>{matOpen ? `收起：${matObj.title}` : `展开阅读材料：${matObj.title}`}</span>
                    </button>
                    {matOpen && (
                      <div className="mt-2.5 max-h-[280px] overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-700 border-t border-slate-200 pt-2.5">
                        {matObj.text}
                      </div>
                    )}
                  </div>
                )}

                <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap text-slate-900">{item.q}</p>

                {/* Single / Multi choice */}
                {item.type !== 'open' && item.opts && (
                  <div className="space-y-2">
                    {item.opts.map((opt, oi) => {
                      const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                      const isMulti = item.type === 'multi';
                      const draftArr = multiDraft[item.id] || [];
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
                      } else if (isMulti && draftArr.includes(oi)) {
                        cls = 'border-blue-600 bg-blue-50 text-blue-900 font-semibold';
                      }

                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={answered}
                          onClick={() => {
                            if (isMulti) {
                              setMultiDraft((p) => {
                                const cur = p[item.id] || [];
                                const next = cur.includes(oi)
                                  ? cur.filter((x) => x !== oi)
                                  : [...cur, oi].sort();
                                return { ...p, [item.id]: next };
                              });
                            } else {
                              onAnswerRealMcq(item, paperYear, oi);
                            }
                          }}
                          className={`w-full rounded-lg border px-3.5 py-2 text-left text-xs flex items-start gap-2 ${cls} ${
                            answered ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}

                    {item.type === 'multi' && recorded === undefined && (
                      <button
                        type="button"
                        disabled={(multiDraft[item.id] || []).length === 0}
                        onClick={() => onAnswerRealMcq(item, paperYear, multiDraft[item.id] || [])}
                        className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                      >
                        提交多选答案
                      </button>
                    )}

                    {recorded !== undefined && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                        <div className="font-bold text-emerald-700">
                          参考答案：
                          {(Array.isArray(item.a) ? item.a : [item.a as number])
                            .map((i) => ['A', 'B', 'C', 'D'][i])
                            .join('')}
                        </div>
                        <p className="leading-relaxed text-slate-700">{item.why}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Open-ended Question + AI Rubric Grader */}
                {item.type === 'open' && (
                  <div className="space-y-3">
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
                        disabled={!!openLoading[item.id] || !(openDrafts[item.id] || '').trim()}
                        onClick={() => handleGradeOpen(item, paper)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-cyan-800 disabled:opacity-50 cursor-pointer"
                      >
                        {openLoading[item.id] ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>{openLoading[item.id] ? '正在按采分点批改…' : 'AI 按四川细则批改得分'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenRefVisible((p) => ({ ...p, [item.id]: !p[item.id] }))
                        }
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {openRefVisible[item.id] ? '隐藏官方参考答案' : '直接看官方参考答案'}
                      </button>
                    </div>

                    {openErrors[item.id] && (
                      <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                        {openErrors[item.id]}
                      </div>
                    )}

                    {openResults[item.id] && (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-blue-800">AI 阅卷逐项采分报告</span>
                          <span className="font-mono-num text-base font-bold text-cyan-700">
                            {openResults[item.id].estimatedScore} / {openResults[item.id].maxScore} 分
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {openResults[item.id].rubricBreakdown.map((rb, rbi) => (
                            <div key={rbi} className="flex items-start gap-2">
                              <span
                                className={`font-bold shrink-0 ${
                                  rb.hit ? 'text-emerald-700' : 'text-red-600'
                                }`}
                              >
                                {rb.hit ? '[命中]' : '[漏分]'}
                              </span>
                              <span className="text-slate-700">
                                <b>{rb.criterion}：</b>
                                {rb.feedback}
                              </span>
                            </div>
                          ))}
                        </div>
                        {openResults[item.id].missingKeywords?.length > 0 && (
                          <div className="text-amber-800 font-semibold">
                            漏写关键词：{openResults[item.id].missingKeywords.join('、')}
                          </div>
                        )}
                        <div className="rounded-lg border border-emerald-200 bg-white p-2.5 text-slate-800">
                          <div className="font-bold text-emerald-700 mb-1">规范高分改写：</div>
                          {openResults[item.id].polishedVersion}
                        </div>
                      </div>
                    )}

                    {openRefVisible[item.id] && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                        <div className="font-bold text-emerald-700">参考答案与解析：</div>
                        {item.a !== undefined && item.a !== '' && (
                          <p className="whitespace-pre-wrap text-slate-900">{String(item.a)}</p>
                        )}
                        {item.why && (
                          <p className="text-slate-600 border-t border-slate-200 pt-1.5 whitespace-pre-wrap">{item.why}</p>
                        )}
                      </div>
                    )}

                    {/* AI Big Question Template Section for Real Exams */}
                    {renderBigQuestionTemplateSection(
                      item,
                      item.paperLabel || `${paperYear}年高考真题`,
                      item.province || '全国新课标II卷/四川自主命题'
                    )}
                  </div>
                )}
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
              汇聚成都市（一诊/二诊）、绵阳市（一诊/二诊）、德阳市、南充市（适应性联考）、泸州市与宜宾市高三精选大题与压轴题。所有题目均支持按考点标签一键生成「AI 考场分步采分模版」，并支持将解题思路与失分反思同步至错题回炉流水线。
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

                  {showSpoiler && item.knowledgeTags && item.knowledgeTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {item.knowledgeTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-indigo-100 bg-indigo-50/70 px-2 py-0.5 font-medium text-indigo-800"
                        >
                          考点：{tag}
                        </span>
                      ))}
                      {item.gaokaoFit && (
                        <span className="text-[11px] text-slate-500 self-center">
                          （{item.gaokaoFit}）
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap text-slate-900">
                    {item.q}
                  </p>

                  {/* Single / Multi choice options */}
                  {item.type !== 'open' && item.opts && (
                    <div className="space-y-2">
                      {item.opts.map((opt, oi) => {
                        const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                        const isMulti = item.type === 'multi';
                        const draftArr = municipalMultiDraft[item.id] || [];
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
                        } else if (isMulti && draftArr.includes(oi)) {
                          cls = 'border-indigo-600 bg-indigo-50 text-indigo-900 font-semibold';
                        }

                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={answered}
                            onClick={() => {
                              if (isMulti) {
                                setMunicipalMultiDraft((p) => {
                                  const cur = p[item.id] || [];
                                  const next = cur.includes(oi)
                                    ? cur.filter((x) => x !== oi)
                                    : [...cur, oi].sort();
                                  return { ...p, [item.id]: next };
                                });
                              } else {
                                handleAnswerMunicipalMcq(item, oi);
                              }
                            }}
                            className={`w-full rounded-lg border px-3.5 py-2 text-left text-xs flex items-start gap-2 ${cls} ${
                              answered ? 'cursor-default' : 'cursor-pointer'
                            }`}
                          >
                            <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}

                      {item.type === 'multi' && recorded === undefined && (
                        <button
                          type="button"
                          disabled={(municipalMultiDraft[item.id] || []).length === 0}
                          onClick={() => handleAnswerMunicipalMcq(item, municipalMultiDraft[item.id] || [])}
                          className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                        >
                          提交多选答案
                        </button>
                      )}

                      {recorded !== undefined && (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                          <div className="font-bold text-emerald-700">
                            参考答案：
                            {(Array.isArray(item.a) ? item.a : [item.a as number])
                              .map((i) => ['A', 'B', 'C', 'D'][i])
                              .join('')}
                          </div>
                          <p className="leading-relaxed text-slate-700">{item.why}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* AI Big Question Template Section for Open/Subjective questions and high-yield items */}
                  {renderBigQuestionTemplateSection(item, item.city, item.round)}

                  {/* Official Reference toggle */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setMunicipalOpenRefVisible((p) => ({ ...p, [item.id]: !p[item.id] }))
                      }
                      className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {municipalOpenRefVisible[item.id] ? '▲ 收起官方参考答案' : '▼ 查看官方参考答案与原始解析'}
                    </button>
                    {municipalOpenRefVisible[item.id] && (
                      <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                        <div className="font-bold text-emerald-700">官方参考答案：</div>
                        <p className="whitespace-pre-wrap text-slate-900">{String(item.a)}</p>
                        {item.why && (
                          <p className="text-slate-600 border-t border-slate-200 pt-1.5">{item.why}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Mode 4: AI MECE Targeted Drill Generator */}
      {mode === 'ai' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Target className="h-4 w-4 text-cyan-700" /> AI MECE 靶向出题器（双步自检模式）
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                选定你要突击的四川教材章节与细分考点，AI 会开启深度推理自检答案后生成「易 · 中 · 难」3 道靶向诊断题，答错自动归入错题本
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="text-xs font-medium text-slate-600">
                选择科目
                <select
                  value={aiSubj}
                  onChange={(e) => handleSubjChangeForAi(e.target.value as SubjectKey)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  {SUBJECT_ORDER.map((sk) => (
                    <option key={sk} value={sk}>
                      {SUBJECTS[sk].name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-medium text-slate-600">
                选择章节（对齐教材版本）
                <select
                  value={aiChapId}
                  onChange={(e) => setAiChapId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  {aiChaptersForSubj.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-medium text-slate-600">
                指定细分子考点（可选）
                <input
                  type="text"
                  value={aiFocus}
                  onChange={(e) => setAiFocus(e.target.value)}
                  placeholder="例：外接球半径 / 电荷守恒 / PCR引物"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400"
                />
              </label>
            </div>

            <button
              type="button"
              disabled={aiLoading}
              onClick={handleGenerateAiDrill}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-700 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-800 disabled:opacity-50 cursor-pointer"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>{aiLoading ? 'AI 正在深度演算并自检 3 道题…' : '立即生成 3 道四川高价值靶向诊断题'}</span>
            </button>

            {aiError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {aiError}
              </div>
            )}
          </div>

          {aiQuestions.map((q, qi) => {
            const picked = aiAnswers[qi];
            const answered = picked !== undefined;
            return (
              <div
                key={qi}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
              >
                <div className="text-xs font-bold text-cyan-800">
                  第 {qi + 1} 题 · 梯度：{q.difficulty}
                </div>
                <p className="text-sm font-medium leading-relaxed text-slate-900">{q.q}</p>
                <div className="space-y-2">
                  {q.opts.map((opt, oi) => {
                    const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                    let cls = 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-white';
                    if (answered) {
                      if (oi === q.a) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                      else if (picked === oi) cls = 'border-red-400 bg-red-50 text-red-900';
                      else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={answered}
                        onClick={() => handlePickAiDrill(qi, oi, q)}
                        className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs flex items-start gap-2.5 ${cls} ${
                          answered ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                    <div className="font-bold">
                      {picked === q.a ? (
                        <span className="text-emerald-700">回答正确</span>
                      ) : (
                        <span className="text-red-600">
                          答错，已加入错题回炉（错因：{q.traps?.[picked] || '概念混淆'}）
                        </span>
                      )}
                    </div>
                    <p className="leading-relaxed text-slate-700">{q.why}</p>
                    <p className="text-amber-800 font-medium">点破陷阱：{q.pitfall}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
