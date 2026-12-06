import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  GitBranch,
  Layers,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { LESSON_MAP, SUBJECTS, SUBJECT_INK, SUBJECT_ORDER } from '../data/curriculum';
import { getGeneMotherStructure } from '../data/motherStructureRegistry';
import {
  DEDUCTION_PHRASE_LIBRARY,
  QUESTION_GENES,
  clusterItemsToGenes,
} from '../data/questionGenes';
import {
  GeneClusterMethod,
  RubricLossLogEntry,
  SixAxisSliderValues,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import {
  DEFAULT_SIX_AXIS_SLIDERS,
  SIX_AXIS_CONTROLS,
  synthesizeVerifiedVariant,
} from '../utils/motherVariantEngine';
import { SciText } from '../utils/sciText';
import { SUBJECT_RUBRIC_PRESETS } from '../utils/rubricGrader';
import { ExaminerGraderPanel } from './ExaminerGraderPanel';

interface GeneWorkbenchViewProps {
  state: WorkbenchState;
  initialGeneId?: string | null;
  onOpenLesson?: (lessonId: string) => void;
  onOpenRealDrill?: (subj?: SubjectKey) => void;
  onRecordRubricLoss?: (entries: RubricLossLogEntry[]) => void;
}

type WorkbenchSubTab = 'genes' | 'grader' | 'deductions';

const CLUSTER_METHOD_LABEL: Record<GeneClusterMethod, string> = {
  manual_seed: '人工种子',
  rule_match: '规则匹配',
  vector_cluster: '向量聚类',
};

export const GeneWorkbenchView: React.FC<GeneWorkbenchViewProps> = ({
  state,
  initialGeneId,
  onOpenLesson,
  onOpenRealDrill,
  onRecordRubricLoss,
}) => {
  const [subTab, setSubTab] = useState<WorkbenchSubTab>('genes');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(SUBJECT_RUBRIC_PRESETS[0].id);
  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGeneId, setSelectedGeneId] = useState<string>(
    initialGeneId || QUESTION_GENES[0].id
  );
  const [sliders, setSliders] = useState<SixAxisSliderValues>(DEFAULT_SIX_AXIS_SLIDERS);
  const [pickedOptionLetter, setPickedOptionLetter] = useState<string | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [showDiscardedLog, setShowDiscardedLog] = useState(false);

  const activePreset = useMemo(
    () =>
      SUBJECT_RUBRIC_PRESETS.find((p) => p.id === selectedPresetId) ||
      SUBJECT_RUBRIC_PRESETS[0],
    [selectedPresetId]
  );

  useEffect(() => {
    if (initialGeneId && QUESTION_GENES.some((g) => g.id === initialGeneId)) {
      setSelectedGeneId(initialGeneId);
      setSliders(DEFAULT_SIX_AXIS_SLIDERS);
      setPickedOptionLetter(null);
      setShowSolution(false);
      setSubTab('genes');
    }
  }, [initialGeneId]);

  const clustersByGene = useMemo(() => clusterItemsToGenes(state), [state]);

  const subjectCounts = useMemo(() => {
    const counts: Record<'all' | SubjectKey, number> = {
      all: QUESTION_GENES.length,
      phy: 0,
      chem: 0,
      bio: 0,
      math: 0,
      chinese: 0,
      english: 0,
    };
    QUESTION_GENES.forEach((g) => {
      counts[g.subj] += 1;
    });
    return counts;
  }, []);

  const filteredGenes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return QUESTION_GENES.filter((g) => {
      if (subjFilter !== 'all' && g.subj !== subjFilter) return false;
      if (!q) return true;
      const ms = getGeneMotherStructure(g);
      return (
        g.code.toLowerCase().includes(q) ||
        g.title.toLowerCase().includes(q) ||
        g.corePattern.toLowerCase().includes(q) ||
        ms.coreModel.toLowerCase().includes(q) ||
        g.triggerKeywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [subjFilter, searchQuery]);

  const activeGene = useMemo(() => {
    const found = filteredGenes.find((g) => g.id === selectedGeneId);
    return found || filteredGenes[0] || QUESTION_GENES[0];
  }, [filteredGenes, selectedGeneId]);

  const motherStructure = useMemo(
    () => getGeneMotherStructure(activeGene),
    [activeGene]
  );

  const activeCluster = clustersByGene[activeGene.id];

  const activeVariant = useMemo(
    () => synthesizeVerifiedVariant(activeGene, sliders),
    [activeGene, sliders]
  );

  // Batch hard-validation audit across representative 6-axis permutations (acceptance gate >= 95%)
  const batchValidationAudit = useMemo(() => {
    const probes: SixAxisSliderValues[] = [
      DEFAULT_SIX_AXIS_SLIDERS,
      { ...DEFAULT_SIX_AXIS_SLIDERS, numericPerturb: 1 },
      { ...DEFAULT_SIX_AXIS_SLIDERS, numericPerturb: -1 },
      { ...DEFAULT_SIX_AXIS_SLIDERS, conditionToggle: 1 },
      { ...DEFAULT_SIX_AXIS_SLIDERS, questionFlip: 1 },
      { ...DEFAULT_SIX_AXIS_SLIDERS, contextSwap: 1 },
      { ...DEFAULT_SIX_AXIS_SLIDERS, distractorIntensity: 3 },
      { ...DEFAULT_SIX_AXIS_SLIDERS, multiSolutionLevel: 1 },
      {
        numericPerturb: 1,
        conditionToggle: 1,
        questionFlip: 1,
        contextSwap: 1,
        distractorIntensity: 3,
        multiSolutionLevel: 1,
      },
      {
        numericPerturb: 2,
        conditionToggle: 1,
        questionFlip: 0,
        contextSwap: 1,
        distractorIntensity: 2,
        multiSolutionLevel: 1,
      },
    ];
    let passed = 0;
    let rejectedDrafts = 0;
    probes.forEach((p) => {
      const res = synthesizeVerifiedVariant(activeGene, p);
      rejectedDrafts += res.validation.discardedCandidates.length;
      if (res.validation.checks.every((c) => !c.applicable || c.passed)) {
        passed += 1;
      }
    });
    const passRatePct = Math.round((passed / probes.length) * 100);
    return { total: probes.length, passed, passRatePct, rejectedDrafts };
  }, [activeGene]);

  const filteredDeductions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DEDUCTION_PHRASE_LIBRARY.filter((d) => {
      if (subjFilter !== 'all' && d.subj !== subjFilter) return false;
      if (!q) return true;
      return (
        d.category.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.studentFlawedPhrase.toLowerCase().includes(q) ||
        d.examinerStandardPhrase.toLowerCase().includes(q) ||
        d.gradingRule.toLowerCase().includes(q)
      );
    });
  }, [subjFilter, searchQuery]);

  const totalClusterMetrics = useMemo(() => {
    let total = 0;
    let seed = 0;
    let rule = 0;
    let vector = 0;
    Object.values(clustersByGene).forEach((c) => {
      total += c.clusteredItems.length;
      seed += c.seedCount;
      rule += c.ruleCount;
      vector += c.vectorCount;
    });
    return { total, seed, rule, vector };
  }, [clustersByGene]);

  const handleSelectGene = (gid: string) => {
    setSelectedGeneId(gid);
    setSliders(DEFAULT_SIX_AXIS_SLIDERS);
    setPickedOptionLetter(null);
    setShowSolution(false);
  };

  const updateSlider = (key: keyof SixAxisSliderValues, val: number) => {
    setSliders((prev) => ({ ...prev, [key]: val }));
    setPickedOptionLetter(null);
  };

  const applyOneClickSixAxis = () => {
    setSliders({
      numericPerturb: 1,
      conditionToggle: 1,
      questionFlip: 1,
      contextSwap: 1,
      distractorIntensity: 3,
      multiSolutionLevel: 1,
    });
    setPickedOptionLetter(null);
  };

  const resetToMotherBase = () => {
    setSliders(DEFAULT_SIX_AXIS_SLIDERS);
    setPickedOptionLetter(null);
    setShowSolution(false);
  };

  const relatedLesson = activeGene.lessonId
    ? LESSON_MAP[activeGene.lessonId]
    : undefined;

  const pickedOptionObj = activeVariant.distractorOptions.find(
    (o) => o.letter === pickedOptionLetter
  );

  return (
    <div className="space-y-4">
      {/* Header Control Strip */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="text-base font-bold text-[#26231F]">
                题根母题结构（36 母题 × 六轴滑块变式）与科学硬校验引擎
              </h2>
            </div>
            <p className="text-xs text-[#5C564E] mt-1 font-mono-num">
              三阶聚拢全库 {totalClusterMetrics.total} 题（人工种子 {totalClusterMetrics.seed} · 规则匹配 {totalClusterMetrics.rule} · 向量聚类补齐 {totalClusterMetrics.vector}） · 一题顶十题
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#F8F6F1] p-1 rounded-lg border border-[#E2DDD4]">
            <button
              type="button"
              onClick={() => setSubTab('genes')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === 'genes'
                  ? 'bg-[#26231F] text-white'
                  : 'text-[#5C564E] hover:text-[#26231F]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              母题卡与六轴滑块变式
            </button>
            <button
              type="button"
              onClick={() => setSubTab('grader')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === 'grader'
                  ? 'bg-[#26231F] text-white'
                  : 'text-[#5C564E] hover:text-[#26231F]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              采分点气泡阅卷台
            </button>
            <button
              type="button"
              onClick={() => setSubTab('deductions')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === 'deductions'
                  ? 'bg-[#26231F] text-white'
                  : 'text-[#5C564E] hover:text-[#26231F]'
              }`}
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              常见扣分话术库（{DEDUCTION_PHRASE_LIBRARY.length} 条）
            </button>
          </div>
        </div>

        {/* Subject Filter & Search */}
        {subTab !== 'grader' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2DDD4]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSubjFilter('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer font-mono-num whitespace-nowrap shrink-0 ${
                  subjFilter === 'all'
                    ? 'bg-[#26231F] text-white border-[#26231F]'
                    : 'bg-[#F8F6F1] text-[#5C564E] border-[#E2DDD4] hover:text-[#26231F]'
                }`}
              >
                全科 ({subjectCounts.all})
              </button>
              {SUBJECT_ORDER.map((s) => {
                const active = subjFilter === s;
                const ink = SUBJECT_INK[s];
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubjFilter(s)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer font-mono-num whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-white border-transparent'
                        : 'bg-[#FFFFFF] text-[#5C564E] border-[#E2DDD4] hover:text-[#26231F]'
                    }`}
                    style={active ? { backgroundColor: ink } : undefined}
                  >
                    {SUBJECTS[s].name} ({subjectCounts[s]})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#7C756A] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜核心模型/基因号（如 动量守恒、分离比）"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-[#E2DDD4] bg-[#FDFBF7] text-[#26231F] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      {subTab === 'genes' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Rail: 36-Gene Catalog */}
          <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[#F8F6F1] border-b border-[#E2DDD4] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#26231F]">
                母题题根目录（{filteredGenes.length} 项）
              </span>
              <span className="text-[11px] text-[#5C564E]">点击切换母题卡</span>
            </div>
            <div className="max-h-[820px] overflow-y-auto divide-y divide-[#EDE8DF]">
              {filteredGenes.map((g) => {
                const isSelected = g.id === activeGene.id;
                const ink = SUBJECT_INK[g.subj];
                const cluster = clustersByGene[g.id];
                const ms = getGeneMotherStructure(g);
                const clusteredLen = cluster?.clusteredItems.length || 0;
                const mastery = cluster?.masteryRatePct;
                const falseCnt = cluster?.falseMasteryCount || 0;

                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleSelectGene(g.id)}
                    className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#F4EFE6]' : 'bg-[#FFFFFF] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: ink }}
                        />
                        <span className="text-[11px] font-bold font-mono-num text-[#26231F]">
                          {g.code}
                        </span>
                        <span className="text-[11px] text-[#5C564E]">
                          {SUBJECTS[g.subj].name}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5C564E] font-mono-num">
                        {g.scoreStake}分 · 聚{clusteredLen}题
                      </span>
                    </div>

                    <div className="mt-1 text-xs font-semibold text-[#26231F] leading-snug">
                      {g.title}
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-[#1D4ED8] truncate">
                      核心模型：<SciText text={ms.coreModel} />
                    </div>

                    {(mastery !== null || falseCnt > 0) && (
                      <div className="mt-1 flex items-center gap-2 text-[11px] font-mono-num">
                        {mastery !== null && (
                          <span
                            className={
                              mastery >= 75
                                ? 'text-emerald-700 font-medium'
                                : mastery >= 45
                                  ? 'text-amber-700 font-medium'
                                  : 'text-rose-700 font-medium'
                            }
                          >
                            已练 {cluster.attemptedCount} 题 · 真实掌控 {mastery}%
                          </span>
                        )}
                        {falseCnt > 0 && (
                          <span className="text-rose-700 font-semibold">
                            · 虚假掌握 {falseCnt} 处
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
              {filteredGenes.length === 0 && (
                <div className="p-6 text-center text-xs text-[#7C756A]">
                  没有匹配到母题基因，请清空搜索词或切换学科。
                </div>
              )}
            </div>
          </div>

          {/* Right Stage: 1 Mother Question Card + 6 Variant Sliders + Hard Validators + Clustered Exams */}
          <div className="lg:col-span-8 space-y-4">
            {/* 一张母题卡：母题结构 5 维拆解 */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C564E] font-mono-num">
                    <span
                      className="px-1.5 py-0.5 rounded font-bold text-white text-[11px]"
                      style={{ backgroundColor: SUBJECT_INK[activeGene.subj] }}
                    >
                      {activeGene.code}
                    </span>
                    <span className="font-semibold text-[#26231F]">
                      {SUBJECTS[activeGene.subj].name}
                    </span>
                    <span>· {activeGene.examFreqLabel}</span>
                    <span>· 卷面分值 {activeGene.scoreStake} 分</span>
                  </div>
                  <h3 className="text-base font-bold text-[#26231F] mt-1.5">
                    母题卡：{activeGene.title}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {relatedLesson && onOpenLesson && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(relatedLesson.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2DDD4] bg-[#F8F6F1] text-xs font-medium text-[#26231F] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      精学讲义：{relatedLesson.title}
                    </button>
                  )}
                  {onOpenRealDrill && (
                    <button
                      type="button"
                      onClick={() => onOpenRealDrill(activeGene.subj)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2DDD4] bg-[#FFFFFF] text-xs font-medium text-[#5C564E] hover:text-[#26231F] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      去真题演练（{SUBJECTS[activeGene.subj].name}）
                    </button>
                  )}
                </div>
              </div>

              {/* Core Model Anchor Banner */}
              <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-[#1E3A8A]">
                  <Sparkles className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span className="font-bold">
                    核心模型：{motherStructure.coreModel}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#1D4ED8] font-mono-num">
                  设问类型：{motherStructure.questionType}
                </span>
              </div>

              {/* 5-Dimension Mother Structure Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#26231F]">
                    1 · 情境设定
                  </div>
                  <p className="text-[#5C564E] leading-relaxed">
                    <SciText text={motherStructure.context} />
                  </p>
                </div>

                <div className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#26231F]">
                    2 · 已知与未知结构
                  </div>
                  <div className="text-[11px] text-[#26231F] leading-relaxed">
                    <span className="font-semibold text-emerald-800">已知：</span>
                    <SciText text={motherStructure.knowns.join(' · ')} />
                  </div>
                  <div className="text-[11px] text-[#26231F] leading-relaxed">
                    <span className="font-semibold text-[#1D4ED8]">未知：</span>
                    <SciText text={motherStructure.unknowns.join(' · ')} />
                  </div>
                </div>

                <div className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1D4ED8]">
                    <Compass className="w-3.5 h-3.5" />
                    <span>3 · 跨变式不变识别口诀</span>
                  </div>
                  <p className="text-[#26231F] leading-relaxed">
                    <SciText text={activeGene.corePattern} />
                  </p>
                </div>

                <div className="rounded-lg border border-rose-200 bg-rose-50/40 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-800">
                    <AlertOctagon className="w-3.5 h-3.5" />
                    <span>4 · 命题陷阱位（易错雷区）</span>
                  </div>
                  <ul className="space-y-0.5 text-[11px] text-[#26231F] leading-relaxed">
                    {motherStructure.trapSlots.map((trap, i) => (
                      <li key={i} className="flex gap-1.5">
                        <span className="font-mono-num text-rose-700 font-bold shrink-0">
                          {i + 1}.
                        </span>
                        <span>
                          <SciText text={trap} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* 六个变式滑块（一题顶十题） + 实时生成变式题 */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2DDD4]">
                <div>
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#1D4ED8]" />
                    <h4 className="text-sm font-bold text-[#26231F]">
                      六个变式滑块（一题顶十题实时合成台）
                    </h4>
                  </div>
                  <p className="text-[11px] text-[#5C564E] mt-0.5">
                    拖动六轴自由组合变式；每道产出必须过 5 项硬科学校验，不合格候选直接丢弃。
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetToMotherBase}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2DDD4] bg-[#F8F6F1] text-xs font-medium text-[#26231F] hover:border-[#26231F] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    复位母题原型
                  </button>
                  <button
                    type="button"
                    onClick={applyOneClickSixAxis}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#26231F] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    一键六轴联动变形
                  </button>
                </div>
              </div>

              {/* 6 Explicit Labeled Sliders with Numeric Readout & Units */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {SIX_AXIS_CONTROLS.map((ctrl) => {
                  const val = sliders[ctrl.key];
                  const sliderId = `slider-${ctrl.key}`;
                  return (
                    <div
                      key={ctrl.key}
                      className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={sliderId}
                          className="text-xs font-bold text-[#26231F] cursor-pointer"
                        >
                          <span className="font-mono-num text-[#1D4ED8] mr-1">
                            {ctrl.axisCode}
                          </span>
                          {ctrl.label}
                        </label>
                        <span className="text-xs font-bold font-mono-num text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] px-1.5 py-0.5 rounded">
                          {ctrl.unitLabel(val, activeGene)}
                        </span>
                      </div>
                      <input
                        id={sliderId}
                        type="range"
                        min={ctrl.min}
                        max={ctrl.max}
                        step={ctrl.step}
                        value={val}
                        onChange={(e) =>
                          updateSlider(ctrl.key, Number(e.target.value))
                        }
                        className="w-full accent-[#1D4ED8] cursor-pointer"
                      />
                      <div className="text-[11px] text-[#5C564E] leading-snug">
                        {ctrl.stageDesc(val, activeGene)}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Fallback Banner if unsafe mutation was automatically rejected */}
              {activeVariant.validation.fallbackApplied &&
                activeVariant.validation.fallbackNote && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>{activeVariant.validation.fallbackNote}</span>
                  </div>
                )}

              {/* Synthesized Variant Display Card */}
              <div className="rounded-lg border border-[#D8D1C5] bg-[#F8F6F1] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2DDD4]">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded border border-[#1D4ED8] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-bold text-[#1E3A8A]">
                        <Sparkles className="w-3 h-3 text-[#1D4ED8]" />
                        <SciText text={activeVariant.coreModelTag} />
                      </span>
                      <span className="text-[11px] font-mono-num text-[#5C564E]">
                        当前组合：{activeVariant.axisSummaryLabel}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSolution((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2DDD4] bg-white text-xs font-medium text-[#26231F] hover:border-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {showSolution ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        收起标答与推导
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        查看标答与跨轴推导
                      </>
                    )}
                  </button>
                </div>

                {/* Variant Question Stem */}
                <div className="text-xs sm:text-[13px] text-[#26231F] leading-relaxed whitespace-pre-wrap font-medium">
                  <SciText text={activeVariant.stem} />
                </div>

                {/* Multi-Solution Triggered Branches */}
                {activeVariant.multiSolutionBranches.length > 0 && (
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-3 space-y-1.5">
                    <div className="text-[11px] font-bold text-indigo-900">
                      轴 6 已触发多解 / 分类讨论分支（缺任一分支均扣步骤分）：
                    </div>
                    {activeVariant.multiSolutionBranches.map((br, idx) => (
                      <div
                        key={idx}
                        className="text-xs text-[#26231F] leading-relaxed flex gap-1.5"
                      >
                        <span className="font-mono-num font-bold text-indigo-700 shrink-0">
                          {idx + 1}.
                        </span>
                        <span>
                          <SciText text={br} />
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Synthesized Distractor Options (Axis 5) */}
                {activeVariant.distractorOptions.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-semibold text-[#5C564E]">
                      干扰项演练（已按「陷阱位」生成 {activeVariant.distractorOptions.length} 项试炼，点击核对是否掉坑）：
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeVariant.distractorOptions.map((opt) => {
                        const isPicked = pickedOptionLetter === opt.letter;
                        let cardCls =
                          'border-[#E2DDD4] bg-white text-[#26231F] hover:border-[#1D4ED8]';
                        if (pickedOptionLetter) {
                          if (opt.isCorrect) {
                            cardCls =
                              'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                          } else if (isPicked) {
                            cardCls =
                              'border-rose-400 bg-rose-50 text-rose-900';
                          } else {
                            cardCls =
                              'border-[#E2DDD4] bg-[#FDFBF7] text-[#7C756A]';
                          }
                        }
                        return (
                          <button
                            key={opt.letter}
                            type="button"
                            onClick={() => setPickedOptionLetter(opt.letter)}
                            className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer flex items-start gap-2 ${cardCls}`}
                          >
                            <span className="font-mono-num font-bold shrink-0">
                              {opt.letter}.
                            </span>
                            <span className="leading-snug">
                              <SciText text={opt.text} />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {pickedOptionObj && (
                      <div
                        className={`rounded-lg border px-3 py-2 text-xs leading-relaxed flex items-start gap-2 ${
                          pickedOptionObj.isCorrect
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-rose-300 bg-rose-50 text-rose-900'
                        }`}
                      >
                        {pickedOptionObj.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-bold">
                            {pickedOptionObj.isCorrect
                              ? `命中正解（${pickedOptionObj.letter}）· 模型骨架清晰`
                              : `掉入陷阱位（${pickedOptionObj.letter}${pickedOptionObj.trapSlotTag ? ` · ${pickedOptionObj.trapSlotTag}` : ''}）`}
                          </div>
                          <div className="mt-0.5 text-[#26231F]">
                            <SciText text={pickedOptionObj.trapExplanation} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {showSolution && (
                  <div className="mt-2 pt-2.5 border-t border-[#E2DDD4] space-y-2 bg-white/90 rounded-md p-3">
                    <div className="text-xs font-semibold text-emerald-800">
                      参考结论：<SciText text={activeVariant.answer} />
                    </div>
                    <div className="text-[11px] text-[#1D4ED8] font-medium">
                      不变核心：<SciText text={activeVariant.invariantNote} />
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-[#5C564E]">
                        分步推导逻辑：
                      </div>
                      {activeVariant.solutionSteps.map((st, idx) => (
                        <div
                          key={idx}
                          className="text-xs text-[#26231F] leading-relaxed flex gap-1.5"
                        >
                          <span className="font-mono-num text-[#5C564E] shrink-0">
                            {idx + 1}.
                          </span>
                          <span>
                            <SciText text={st} />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Hard Validation Gate Panel (5 Hard Scientific Rules + Discarded Log) */}
                <div className="pt-2.5 border-t border-[#E2DDD4] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#26231F]">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>
                        硬校验门槛（不合格直接丢）：当前变式已通过全部适用物理/化/数/生硬校验
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 font-mono-num text-[11px] font-bold whitespace-nowrap ${
                          batchValidationAudit.passRatePct >= 95
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-rose-300 bg-rose-50 text-rose-800'
                        }`}
                      >
                        抽检合格率 {batchValidationAudit.passRatePct}% ({batchValidationAudit.passed}/{batchValidationAudit.total}) · 准入闸门 ≥95% · 已拦截废稿 {batchValidationAudit.rejectedDrafts} 条
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowDiscardedLog((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer font-mono-num whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {showDiscardedLog
                        ? '收起已丢弃废稿日志'
                        : `查看已拦截丢弃样本 (${activeVariant.validation.discardedCandidates.length})`}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {activeVariant.validation.checks.map((chk) => (
                      <div
                        key={chk.ruleId}
                        className={`rounded-md border px-2.5 py-2 text-[11px] space-y-0.5 ${
                          !chk.applicable
                            ? 'border-[#E2DDD4] bg-white/70 text-[#7C756A]'
                            : chk.passed
                              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                              : 'border-rose-300 bg-rose-50 text-rose-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 font-bold">
                          <span>{chk.ruleLabel}</span>
                          <span className="font-mono-num text-[10px]">
                            {!chk.applicable
                              ? '不适用'
                              : chk.passed
                                ? '✓ 合格'
                                : '✕ 丢弃'}
                          </span>
                        </div>
                        <div className="text-[10px] leading-snug opacity-90">
                          <SciText text={chk.detail} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {showDiscardedLog &&
                    activeVariant.validation.discardedCandidates.length > 0 && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3 space-y-1.5">
                        <div className="text-[11px] font-bold text-rose-900">
                          合成引擎实时拦截丢弃的不合格变式草案（绝不放行进题库）：
                        </div>
                        {activeVariant.validation.discardedCandidates.map((dc) => (
                          <div
                            key={dc.id}
                            className="rounded border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] space-y-0.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1 font-semibold text-rose-800">
                              <span>
                                已丢弃：<SciText text={dc.title} />
                              </span>
                              <span className="font-mono-num text-[10px]">
                                触犯：{dc.ruleLabel}
                              </span>
                            </div>
                            <div className="text-[#5C564E]">
                              丢弃判定：<SciText text={dc.reason} />（{dc.mutationNote}）
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            </div>

            {/* Embedded Examiner Grader & Diff Panel */}
            <ExaminerGraderPanel
              rubricKey={`${activeGene.id}-${activeVariant.axisSummaryLabel}`}
              subj={activeGene.subj}
              steps={activeVariant.rubricSteps}
              sampleFlawedAnswer={activeVariant.sampleFlawedAnswer}
              sampleStandardAnswer={activeVariant.sampleStandardAnswer}
              rubricLossLogs={state.rubricLossLogs}
              onRecordRubricLoss={onRecordRubricLoss}
            />

            {/* Clustered Real & Municipal Exam Mapping */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-[#26231F]">
                    真题归母题聚拢列表 · 均标注「考的是同一个模型」（共{' '}
                    {activeCluster?.clusteredItems.length || 0} 题）
                  </h4>
                  <p className="text-[11px] text-[#5C564E] mt-0.5 font-mono-num">
                    来源：高考真题 {activeCluster?.realCount || 0} · 四川特训{' '}
                    {activeCluster?.drillCount || 0} · 地市模考{' '}
                    {activeCluster?.municipalCount || 0} ｜ 聚拢路径：人工种子{' '}
                    {activeCluster?.seedCount || 0} · 规则匹配{' '}
                    {activeCluster?.ruleCount || 0} · 向量聚类补齐{' '}
                    {activeCluster?.vectorCount || 0}
                  </p>
                </div>
                {onOpenRealDrill && (
                  <button
                    type="button"
                    onClick={() => onOpenRealDrill(activeGene.subj)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2DDD4] bg-[#F8F6F1] text-xs font-medium text-[#26231F] hover:border-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    在真题演练中刷同源题
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {activeCluster && activeCluster.clusteredItems.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {activeCluster.clusteredItems.slice(0, 10).map((ref) => (
                    <div
                      key={`${ref.source}-${ref.id}`}
                      className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-2.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                        <span className="font-semibold text-[#26231F] truncate">
                          {ref.sourceLabel} · {ref.no}
                        </span>
                        <span
                          className={`shrink-0 ${
                            !ref.attempted
                              ? 'text-[#7C756A]'
                              : ref.isFalseMastery
                                ? 'text-rose-700 font-semibold'
                                : ref.ok
                                  ? 'text-emerald-700 font-semibold'
                                  : 'text-amber-700 font-semibold'
                          }`}
                        >
                          {!ref.attempted
                            ? ref.type === 'open'
                              ? '解答题待练'
                              : '选择题待练'
                            : ref.isFalseMastery
                              ? '疑似假会'
                              : ref.ok
                                ? '真会通过'
                                : '已暴露待改错'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                        <span className="font-bold text-[#1D4ED8] truncate">
                          考的是同一个模型：{ref.coreModel || motherStructure.coreModel}
                        </span>
                        <span className="font-mono-num text-[#5C564E] shrink-0">
                          {CLUSTER_METHOD_LABEL[ref.clusterMethod]} {ref.similarityPct}%
                        </span>
                      </div>

                      <p className="text-[11px] text-[#5C564E] line-clamp-2 leading-relaxed">
                        <SciText text={ref.stem} />
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[#7C756A] py-3">
                  当前筛选项下暂无已注入的真题引用，可直接利用上方母题与六轴滑块完成变形训练。
                </div>
              )}
            </div>
          </div>
        </div>
      ) : subTab === 'grader' ? (
        /* Standalone Subject Rubric & Tri-Color Bubble Grader Sandbox */
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#26231F]">
                  分学科标答拆解与三色采分气泡阅卷沙盒
                </h3>
                <p className="text-xs text-[#5C564E] mt-0.5">
                  切换物理/化学/生物/语文典型大题示范，或点击下方「拆解自定义标答」输入任意题目标答与学生手写/OCR作答。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {SUBJECT_RUBRIC_PRESETS.map((preset) => {
                  const active = preset.id === activePreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedPresetId(preset.id)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#26231F] text-white border-[#26231F]'
                          : 'bg-[#F8F6F1] text-[#26231F] border-[#E2DDD4] hover:border-[#9E978D]'
                      }`}
                    >
                      {SUBJECTS[preset.subj].name}示范
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3 space-y-1.5 text-xs">
              <div className="font-semibold text-[#1D4ED8]">{activePreset.label}</div>
              <p className="text-[#26231F] leading-relaxed">
                <span className="font-semibold">示例题干：</span>
                <SciText text={activePreset.questionStem} />
              </p>
            </div>
          </div>

          <ExaminerGraderPanel
            rubricKey={`sandbox-${activePreset.id}`}
            subj={activePreset.subj}
            steps={activePreset.steps}
            sampleSkippedAnswer={activePreset.sampleSkippedAnswer}
            sampleFlawedAnswer={activePreset.sampleFlawedAnswer}
            sampleStandardAnswer={activePreset.sampleStandardAnswer}
            initialStudentAnswer={activePreset.sampleSkippedAnswer}
            rubricLossLogs={state.rubricLossLogs}
            onRecordRubricLoss={onRecordRubricLoss}
          />
        </div>
      ) : (
        /* Deduction Phrase Library Tab */
        <div className="space-y-3">
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-rose-700" />
              <span className="text-xs font-bold text-[#26231F]">
                常见扣分话术对照库（重点攻坚：物理大题原始方程、化工流程微观答因、生物实验设计对照）
              </span>
            </div>
            <span className="text-[11px] text-[#5C564E] font-mono-num">
              共展示 {filteredDeductions.length} 条阅卷硬规
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredDeductions.map((entry) => {
              const ink = SUBJECT_INK[entry.subj];
              return (
                <div
                  key={entry.id}
                  className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                        <span
                          className="w-2 h-2 rounded-xs"
                          style={{ backgroundColor: ink }}
                        />
                        <span style={{ color: ink }}>
                          {SUBJECTS[entry.subj].name}
                        </span>
                        <span className="text-[#5C564E]">· {entry.category}</span>
                      </div>
                      <h4 className="text-sm font-bold text-[#26231F] mt-1">
                        {entry.title}
                      </h4>
                    </div>
                    <span className="text-xs font-bold text-rose-700 font-mono-num shrink-0 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                      {entry.typicalLoss}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-2.5">
                      <div className="text-[11px] font-semibold text-rose-800 mb-1">
                        考生踩坑低分表达（阅卷必扣）
                      </div>
                      <p className="text-[#26231F] leading-relaxed">
                        <SciText text={entry.studentFlawedPhrase} />
                      </p>
                    </div>

                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-800 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>阅卷满分标准话术</span>
                      </div>
                      <p className="text-[#26231F] leading-relaxed">
                        <SciText text={entry.examinerStandardPhrase} />
                      </p>
                    </div>

                    <div className="rounded-lg border border-[#E2DDD4] bg-[#F8F6F1] p-2.5 text-[11px] text-[#5C564E] leading-relaxed">
                      <span className="font-semibold text-[#26231F]">判分红线：</span>
                      <SciText text={entry.gradingRule} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
