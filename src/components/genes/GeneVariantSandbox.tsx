import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { LESSON_MAP, SUBJECTS, SUBJECT_INK } from '../../data/curriculum';
import { getGeneMotherStructure } from '../../data/motherStructureRegistry';
import { GeneClusterSummary } from '../../data/questionGenes';
import {
  QuestionGene,
  RubricLossLogEntry,
  SixAxisSliderValues,
  SubjectKey,
} from '../../types/workbench';
import {
  DEFAULT_SIX_AXIS_SLIDERS,
  SIX_AXIS_CONTROLS,
  synthesizeVerifiedVariant,
} from '../../utils/motherVariantEngine';
import { SciText } from '../../utils/sciText';
import { ExaminerGraderPanel } from '../ExaminerGraderPanel';
import { GeneClusterRefSection } from './GeneClusterRefSection';

export interface MistakeLogPayload {
  subj: SubjectKey;
  chapId?: string;
  lessonId?: string;
  source: string;
  q: string;
  myChoice?: string;
  correctChoice: string;
  why: string;
  trap: string;
}

interface GeneVariantSandboxProps {
  activeGene: QuestionGene;
  activeCluster?: GeneClusterSummary;
  sliders: SixAxisSliderValues;
  pickedOptionLetter: string | null;
  showSolution: boolean;
  rubricLossLogs?: RubricLossLogEntry[];
  onUpdateSlider: (key: keyof SixAxisSliderValues, val: number) => void;
  onApplyOneClickSixAxis: () => void;
  onResetToMotherBase: () => void;
  onPickOption: (letter: string) => void;
  onToggleSolution: () => void;
  onOpenLesson?: (lessonId: string | null) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onOpenRealDrill?: (subj?: SubjectKey) => void;
  onLogMistake?: (payload: MistakeLogPayload) => void;
  onRecordRubricLoss?: (entries: RubricLossLogEntry[]) => void;
}

export const GeneVariantSandbox: React.FC<GeneVariantSandboxProps> = ({
  activeGene,
  activeCluster,
  sliders,
  pickedOptionLetter,
  showSolution,
  rubricLossLogs,
  onUpdateSlider,
  onApplyOneClickSixAxis,
  onResetToMotherBase,
  onPickOption,
  onToggleSolution,
  onOpenLesson,
  onOpenRealExam,
  onOpenRealDrill,
  onLogMistake,
  onRecordRubricLoss,
}) => {
  const [showDiscardedLog, setShowDiscardedLog] = useState(false);
  const [mistakeLoggedKey, setMistakeLoggedKey] = useState<string | null>(null);

  const motherStructure = useMemo(
    () => getGeneMotherStructure(activeGene),
    [activeGene]
  );

  const activeVariant = useMemo(
    () => synthesizeVerifiedVariant(activeGene, sliders),
    [activeGene, sliders]
  );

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

  const relatedLesson = activeGene.lessonId ? LESSON_MAP[activeGene.lessonId] : undefined;
  const pickedOptionObj = activeVariant.distractorOptions.find(
    (o) => o.letter === pickedOptionLetter
  );
  const correctOptionObj = activeVariant.distractorOptions.find((o) => o.isCorrect);

  const handleOpenRealAction = () => {
    if (onOpenRealExam) {
      onOpenRealExam('', activeGene.lessonId || '');
    } else if (onOpenRealDrill) {
      onOpenRealDrill(activeGene.subj);
    }
  };

  const handleLogVariantMistake = () => {
    if (!onLogMistake || !pickedOptionObj || pickedOptionObj.isCorrect) return;
    const key = `${activeGene.id}:${activeVariant.axisSummaryLabel}:${pickedOptionObj.letter}`;
    onLogMistake({
      subj: activeGene.subj,
      lessonId: activeGene.lessonId,
      source: `母题变式 · ${activeGene.code}`,
      q: activeVariant.stem,
      myChoice: `${pickedOptionObj.letter}. ${pickedOptionObj.text}`,
      correctChoice: correctOptionObj
        ? `${correctOptionObj.letter}. ${correctOptionObj.text}`
        : activeVariant.answer,
      why: pickedOptionObj.trapExplanation,
      trap: pickedOptionObj.trapSlotTag || '概念混淆',
    });
    setMistakeLoggedKey(key);
  };

  const currentMistakeKey = `${activeGene.id}:${activeVariant.axisSummaryLabel}:${pickedOptionLetter || ''}`;

  return (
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
            {(onOpenRealExam || onOpenRealDrill) && (
              <button
                type="button"
                onClick={handleOpenRealAction}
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
            <span className="font-bold">核心模型：{motherStructure.coreModel}</span>
          </div>
          <span className="text-[11px] font-semibold text-[#1D4ED8] font-mono-num">
            设问类型：{motherStructure.questionType}
          </span>
        </div>

        {/* 5-Dimension Mother Structure Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3 space-y-1.5">
            <div className="text-[11px] font-bold text-[#26231F]">1 · 情境设定</div>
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

      {/* 六个变式滑块 */}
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
              onClick={onResetToMotherBase}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2DDD4] bg-[#F8F6F1] text-xs font-medium text-[#26231F] hover:border-[#26231F] cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              复位母题原型
            </button>
            <button
              type="button"
              onClick={onApplyOneClickSixAxis}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#26231F] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5" />
              一键六轴联动变形
            </button>
          </div>
        </div>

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
                  onChange={(e) => onUpdateSlider(ctrl.key, Number(e.target.value))}
                  className="w-full accent-[#1D4ED8] cursor-pointer"
                />
                <div className="text-[11px] text-[#5C564E] leading-snug">
                  {ctrl.stageDesc(val, activeGene)}
                </div>
              </div>
            );
          })}
        </div>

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
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded border border-[#1D4ED8] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-bold text-[#1E3A8A]">
                <Sparkles className="w-3 h-3 text-[#1D4ED8]" />
                <SciText text={activeVariant.coreModelTag} />
              </span>
              <span className="text-[11px] font-mono-num text-[#5C564E]">
                当前组合：{activeVariant.axisSummaryLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleSolution}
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

          <div className="text-xs sm:text-[13px] text-[#26231F] leading-relaxed whitespace-pre-wrap font-medium">
            <SciText text={activeVariant.stem} />
          </div>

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

          {activeVariant.distractorOptions.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-semibold text-[#5C564E]">
                干扰项演练（已按「陷阱位」生成 {activeVariant.distractorOptions.length}{' '}
                项试炼，点击核对是否掉坑）：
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
                      cardCls = 'border-rose-400 bg-rose-50 text-rose-900';
                    } else {
                      cardCls = 'border-[#E2DDD4] bg-[#FDFBF7] text-[#7C756A]';
                    }
                  }
                  return (
                    <button
                      key={opt.letter}
                      type="button"
                      onClick={() => onPickOption(opt.letter)}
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
                  className={`rounded-lg border px-3 py-2 text-xs leading-relaxed flex flex-wrap items-start justify-between gap-2 ${
                    pickedOptionObj.isCorrect
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                  }`}
                >
                  <div className="flex items-start gap-2 flex-1 min-w-[200px]">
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
                  {!pickedOptionObj.isCorrect && onLogMistake && (
                    <button
                      type="button"
                      onClick={handleLogVariantMistake}
                      disabled={mistakeLoggedKey === currentMistakeKey}
                      className="rounded-md border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-900 hover:bg-rose-100 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {mistakeLoggedKey === currentMistakeKey
                        ? '已记入错题本 ✓'
                        : '记入错题本'}
                    </button>
                  )}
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

          {/* Hard Validation Gate Panel */}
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
                    <span className="font-mono-num text-[11px]">
                      {!chk.applicable ? '不适用' : chk.passed ? '✓ 合格' : '✕ 丢弃'}
                    </span>
                  </div>
                  <div className="text-[11px] leading-snug opacity-90">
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
                        <span className="font-mono-num text-[11px]">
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

      {/* Embedded Examiner Grader */}
      <ExaminerGraderPanel
        key={`${activeGene.id}-${activeVariant.axisSummaryLabel}`}
        rubricKey={`${activeGene.id}-${activeVariant.axisSummaryLabel}`}
        subj={activeGene.subj}
        steps={activeVariant.rubricSteps}
        sampleFlawedAnswer={activeVariant.sampleFlawedAnswer}
        sampleStandardAnswer={activeVariant.sampleStandardAnswer}
        rubricLossLogs={rubricLossLogs}
        onRecordRubricLoss={onRecordRubricLoss}
      />

      <GeneClusterRefSection
        activeCluster={activeCluster}
        coreModel={motherStructure.coreModel}
        subj={activeGene.subj}
        hasRealAction={Boolean(onOpenRealExam || onOpenRealDrill)}
        onOpenRealAction={handleOpenRealAction}
      />
    </div>
  );
};
