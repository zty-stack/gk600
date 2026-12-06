import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crosshair,
  Play,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_INK, SUBJECT_ORDER, todayIso } from '../data/curriculum';
import { SubjectKey, WorkbenchState } from '../types/workbench';
import {
  ClosedLoopCalibrationResult,
  RoiMicroQuizQuestion,
  RoiTargetItem,
  buildMicroQuizForRoiTarget,
  compareRoiVsSequential,
  computeAllPointRoi,
  computeClosedLoopCalibration,
  getTop5RoiTargets,
} from '../utils/roiEngine';
import { SciText } from '../utils/sciText';

interface RoiEnginePanelProps {
  state: WorkbenchState;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenPractice?: (lessonId: string) => void;
  onSubmitRoiCalibration?: (payload: {
    target: RoiTargetItem;
    quizTotal: number;
    quizCorrect: number;
    elapsedMins: number;
    missedItems?: { question: RoiMicroQuizQuestion; pickedIdx: number }[];
  }) => void;
  onOpenDiag?: () => void;
}

const BUDGET_OPTIONS = [60, 90, 120, 180] as const;

interface ActiveAttackSession {
  target: RoiTargetItem;
  phase: 'study' | 'quiz' | 'result';
  questions: RoiMicroQuizQuestion[];
  answers: Record<string, number>;
  elapsedMins: number;
  timerSec: number;
  calibrationResult?: ClosedLoopCalibrationResult;
}

export const RoiEnginePanel: React.FC<RoiEnginePanelProps> = ({
  state,
  onTogglePoint,
  onOpenLesson,
  onOpenPractice,
  onSubmitRoiCalibration,
  onOpenDiag,
}) => {
  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>('all');
  const [distinctChapters, setDistinctChapters] = useState<boolean>(true);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [showSimulator, setShowSimulator] = useState<boolean>(false);
  const [budgetMins, setBudgetMins] = useState<number>(90);
  const [showCompareDetails, setShowCompareDetails] = useState<boolean>(false);
  const [showMoreRanks, setShowMoreRanks] = useState<boolean>(false);
  const [attackSession, setAttackSession] = useState<ActiveAttackSession | null>(null);

  const activeSubj = subjFilter === 'all' ? undefined : subjFilter;

  const top5 = useMemo(
    () => getTop5RoiTargets(state, activeSubj, distinctChapters),
    [state, activeSubj, distinctChapters]
  );

  const allRanked = useMemo(
    () => computeAllPointRoi(state, activeSubj).filter((item) => item.masteryLevel < 2),
    [state, activeSubj]
  );

  const comparison = useMemo(
    () => compareRoiVsSequential(state, budgetMins, activeSubj),
    [state, budgetMins, activeSubj]
  );

  const extraRankItems = useMemo(() => {
    const topIds = new Set(top5.map((x) => x.id));
    return allRanked.filter((x) => !topIds.has(x.id)).slice(0, 10);
  }, [allRanked, top5]);

  const top5TotalGain = useMemo(
    () => Math.round(top5.reduce((acc, item) => acc + item.expectedGain, 0) * 10) / 10,
    [top5]
  );
  const top5TotalMins = useMemo(
    () => top5.reduce((acc, item) => acc + item.costMins, 0),
    [top5]
  );

  const maxCompareGain = Math.max(comparison.roiTotalGain, comparison.seqTotalGain, 1);
  const roiBarPct = Math.round((comparison.roiTotalGain / maxCompareGain) * 100);
  const seqBarPct = Math.round((comparison.seqTotalGain / maxCompareGain) * 100);

  // Live second counter during active study or quiz phase
  useEffect(() => {
    if (!attackSession || attackSession.phase === 'result') return;
    const id = window.setInterval(() => {
      setAttackSession((prev) =>
        prev && prev.phase !== 'result' ? { ...prev, timerSec: prev.timerSec + 1 } : prev
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [attackSession?.phase, attackSession?.target.id]);

  const handleStartAttack = (target: RoiTargetItem) => {
    const questions = buildMicroQuizForRoiTarget(target, state);
    setAttackSession({
      target,
      phase: 'study',
      questions,
      answers: {},
      elapsedMins: Math.min(35, Math.max(8, Math.round(target.costMins * 0.7))),
      timerSec: 0,
    });
  };

  const handlePickQuizOption = (qId: string, optIdx: number) => {
    setAttackSession((prev) => {
      if (!prev || prev.phase !== 'quiz') return prev;
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [qId]: optIdx,
        },
      };
    });
  };

  const handleSubmitMicroQuiz = () => {
    if (!attackSession) return;
    const { target, questions, answers, elapsedMins, timerSec } = attackSession;
    const safeTotal = Math.max(1, questions.length);
    let correctCount = 0;
    const missedItems: { question: RoiMicroQuizQuestion; pickedIdx: number }[] = [];

    questions.forEach((q) => {
      const pickedIdx = answers[q.id];
      if (pickedIdx === q.correctIdx) {
        correctCount += 1;
      } else if (typeof pickedIdx === 'number') {
        missedItems.push({ question: q, pickedIdx });
      }
    });

    const recordedMins = Math.max(elapsedMins, Math.round(timerSec / 60));
    const kcId = target.kcId || `KC-${target.subj.toUpperCase()}-${target.chapId}`;
    const calResult = computeClosedLoopCalibration({
      target,
      existing: state.roiCalibration?.[kcId],
      quizTotal: safeTotal,
      quizCorrect: correctCount,
      elapsedMins: recordedMins,
      today: todayIso(),
      emaAlpha: state.engineConfig?.roiEmaAlpha,
      mCap: state.engineConfig?.roiMCap,
    });

    onSubmitRoiCalibration?.({
      target,
      quizTotal: safeTotal,
      quizCorrect: correctCount,
      elapsedMins: recordedMins,
      missedItems,
    });

    setAttackSession((prev) =>
      prev
        ? {
            ...prev,
            phase: 'result',
            elapsedMins: recordedMins,
            calibrationResult: calResult,
          }
        : null
    );
  };

  const allQuizAnswered =
    attackSession !== null &&
    attackSession.questions.length > 0 &&
    attackSession.questions.every((q) => typeof attackSession.answers[q.id] === 'number');

  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* Header Strip */}
      <div className="border-b border-slate-200 bg-[#FDFBF7] px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                提分性价比榜
              </h2>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-xs font-mono-num text-slate-600">
                前 5 项预计总耗时 <b className="text-slate-900">{top5TotalMins} 分钟</b> · 预计{' '}
                <b className="text-emerald-700">+{top5TotalGain.toFixed(1)} 分</b>
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono-num">
              每分钟期望增分 = f × e × s × (1 − m) ÷ t · 按 KC 设边际上限 · 默认只露前 5 条
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowSimulator((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{showSimulator ? '收起公式与顺序对比' : '同时间模拟 · 公式拆解'}</span>
            </button>
            {onOpenDiag && (
              <button
                type="button"
                onClick={onOpenDiag}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>全科诊断矩阵</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setSubjFilter('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subjFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              全科最优
            </button>
            {SUBJECT_ORDER.map((sk) => {
              const active = subjFilter === sk;
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => setSubjFilter(sk)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {SUBJECTS[sk].name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setDistinctChapters((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              distinctChapters
                ? 'border-blue-300 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            {distinctChapters ? '跨 KC 均衡选点' : '纯公式绝对排行'}
          </button>
        </div>
      </div>

      {/* Collapsible Formula Architecture & Equal-Time Sequential Benchmark (Hidden by default to preserve focus) */}
      {showSimulator && (
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-600 pb-3 border-b border-slate-200/80">
            <div>
              <div className="font-semibold text-slate-900 mb-0.5">冷启动与先验机制</div>
              <p className="leading-relaxed">
                无个人作答记录的 KC 自动以「同龄错误率先验 + 四川 3+1+2 题型基线耗时」启动计算，避免冷启动空白。
              </p>
            </div>
            <div>
              <div className="font-semibold text-slate-900 mb-0.5">按 KC 边际递减与上限</div>
              <p className="leading-relaxed">
                把握度 m 超过 70% / 84% 触发边际折损，并叠加 KC 单位分钟增分上限与同 KC 饱和衰减，防止刷已会题。
              </p>
            </div>
            <div>
              <div className="font-semibold text-slate-900 mb-0.5">攻完小测闭环校准</div>
              <p className="leading-relaxed">
                点「开练」完成 2~3 题即时小测后，以贝叶斯后验更新 e、历史稳态中位数更新 t、同步更新把握度 m 并即时重排。
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-bold text-slate-900">同时间投入对照：</span>
              <span className="text-slate-600">
                同等 <b className="font-mono-num text-slate-900">{budgetMins} 分钟</b>：
                ROI 引擎比按教材章节顺序多抢{' '}
                <b className="font-mono-num text-emerald-700">
                  +{Math.max(0, comparison.extraGain).toFixed(1)} 分
                </b>
                {comparison.efficiencyLiftPct > 0 && (
                  <span className="font-mono-num text-emerald-700 font-semibold">
                    （效率 +{comparison.efficiencyLiftPct}%）
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-1">
              {BUDGET_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBudgetMins(m)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-mono-num font-semibold cursor-pointer ${
                    budgetMins === m
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m}m
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCompareDetails((v) => !v)}
                className="ml-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                <span>{showCompareDetails ? '收起明细' : '查看路线'}</span>
                {showCompareDetails ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-blue-800">
                  ROI 优先（{comparison.roiTargets.length} 项 · {comparison.roiTotalMins} 分钟）
                </span>
                <span className="font-mono-num font-bold text-blue-700">
                  +{comparison.roiTotalGain.toFixed(1)} 分
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-blue-600" style={{ width: `${roiBarPct}%` }} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-600">
                  顺序章节推进（{comparison.sequentialTargets.length} 项 · {comparison.seqTotalMins} 分钟）
                </span>
                <span className="font-mono-num font-bold text-slate-600">
                  +{comparison.seqTotalGain.toFixed(1)} 分
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-slate-400" style={{ width: `${seqBarPct}%` }} />
              </div>
            </div>
          </div>

          {showCompareDetails && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200/70">
              <div>
                <div className="font-semibold text-blue-800 mb-1">ROI 靶向序列</div>
                <ul className="space-y-1 text-slate-700">
                  {comparison.roiTargets.map((t, i) => (
                    <li key={t.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        <span className="font-mono-num font-bold text-blue-700 mr-1.5">
                          0{i + 1}
                        </span>
                        <span className="font-semibold" style={{ color: SUBJECT_INK[t.subj] }}>
                          {t.subjShort}
                        </span>{' '}
                        <SciText text={`${t.chapName} · ${t.questionTypeLabel}`} />
                      </span>
                      <span className="shrink-0 font-mono-num text-slate-600">
                        {t.costMins}m / +{t.expectedGain.toFixed(2)}分
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-slate-600 mb-1">顺序推进序列</div>
                <ul className="space-y-1 text-slate-500">
                  {comparison.sequentialTargets.map((t, i) => (
                    <li key={t.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        <span className="font-mono-num font-semibold mr-1.5">0{i + 1}</span>
                        <span>{t.subjShort}</span>{' '}
                        <SciText text={`${t.chapName} · ${t.questionTypeLabel}`} />
                      </span>
                      <span className="shrink-0 font-mono-num">
                        {t.costMins}m / +{t.expectedGain.toFixed(2)}分
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Closed-Loop Inline Attack & Instant Micro-Quiz Trainer */}
      {attackSession && (
        <div className="border-b border-slate-200 bg-[#F8F6F1] px-5 py-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                <span className="font-bold text-slate-900">闭环特训</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span
                  className="font-bold"
                  style={{ color: SUBJECT_INK[attackSession.target.subj] }}
                >
                  {attackSession.target.subjName}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono-num font-semibold text-blue-700">
                  {attackSession.target.kcId}
                </span>
                {attackSession.target.textbookPages && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono-num text-slate-500">
                      {attackSession.target.textbookPages}
                    </span>
                  </>
                )}
              </div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                <SciText
                  text={`${attackSession.target.chapName} · ${attackSession.target.questionTypeLabel}`}
                />
              </h3>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1.5 font-mono-num text-xs text-slate-600">
                <Clock className="h-3.5 w-3.5 text-slate-500" />
                <span>
                  {String(Math.floor(attackSession.timerSec / 60)).padStart(2, '0')}:
                  {String(attackSession.timerSec % 60).padStart(2, '0')}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setAttackSession(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>关闭</span>
              </button>
            </div>
          </div>

          {attackSession.phase === 'study' && (
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-500">核心攻克靶点</div>
                <p className="text-sm text-slate-800 leading-relaxed">
                  <SciText text={attackSession.target.pointText} />
                </p>
                <div className="pt-1 text-xs text-slate-500 font-mono-num">
                  当前估计：f={attackSession.target.examFreq.toFixed(2)} 次/卷 · e=
                  {Math.round(attackSession.target.errorRate * 100)}%（
                  {attackSession.target.errorBasis}） · 预计耗时 {attackSession.target.costMins} 分钟
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700">本次攻克投入时长：</span>
                  {[10, 15, 25, 35].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        setAttackSession((prev) =>
                          prev ? { ...prev, elapsedMins: mins } : null
                        )
                      }
                      className={`rounded-md px-2 py-1 font-mono-num font-semibold cursor-pointer ${
                        attackSession.elapsedMins === mins
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {mins} 分钟
                    </button>
                  ))}
                  <div className="inline-flex items-center border border-slate-200 rounded-md bg-white overflow-hidden font-mono-num">
                    <button
                      type="button"
                      onClick={() =>
                        setAttackSession((prev) =>
                          prev
                            ? { ...prev, elapsedMins: Math.max(3, prev.elapsedMins - 2) }
                            : null
                        )
                      }
                      className="px-2 py-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="px-2 py-1 font-bold text-slate-900">
                      {attackSession.elapsedMins}m
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttackSession((prev) =>
                          prev
                            ? { ...prev, elapsedMins: Math.min(90, prev.elapsedMins + 2) }
                            : null
                        )
                      }
                      className="px-2 py-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {attackSession.target.lessonId && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(attackSession.target.lessonId!)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-blue-700" />
                      <span>第 {attackSession.target.lessonNo} 讲精讲</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setAttackSession((prev) =>
                        prev ? { ...prev, phase: 'quiz' } : null
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>
                      攻克完成，立即小测（{attackSession.questions.length} 题）
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {attackSession.phase === 'quiz' && (
            <div className="space-y-3">
              {attackSession.questions.map((q, qi) => {
                const picked = attackSession.answers[q.id];
                return (
                  <div
                    key={q.id}
                    className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        小测第 {qi + 1}/{attackSession.questions.length} 题 · {q.sourceLabel}
                      </span>
                      <span className="font-mono-num">
                        {typeof picked === 'number'
                          ? `已选 ${String.fromCharCode(65 + picked)}`
                          : '待作答'}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-slate-900 leading-relaxed">
                      <SciText text={q.stem} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {q.opts.map((opt, oi) => {
                        const selected = picked === oi;
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => handlePickQuizOption(q.id, oi)}
                            className={`text-left rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${
                              selected
                                ? 'border-blue-600 bg-blue-50 text-blue-950 font-semibold'
                                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <span className="font-mono-num font-bold mr-1.5">
                              {String.fromCharCode(65 + oi)}.
                            </span>
                            <SciText text={opt} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-slate-600 font-mono-num">
                  本轮投入 {attackSession.elapsedMins} 分钟 · 提交后自动以贝叶斯/中位数回写 e、t、m 并重排榜单
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setAttackSession((prev) =>
                        prev ? { ...prev, phase: 'study' } : null
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    返回靶点说明
                  </button>
                  <button
                    type="button"
                    disabled={!allQuizAnswered}
                    onClick={handleSubmitMicroQuiz}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      allQuizAnswered
                        ? 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer'
                        : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    提交小测并闭环校准 ROI
                  </button>
                </div>
              </div>
            </div>
          )}

          {attackSession.phase === 'result' && attackSession.calibrationResult && (
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-slate-900">
                  闭环实测完成：小测正确率{' '}
                  <span className="font-mono-num text-blue-700">
                    {attackSession.calibrationResult.summary.quizAccuracyPct}%
                  </span>
                </div>
                <span className="text-xs font-mono-num text-slate-500">
                  已持久化至 {attackSession.target.kcId} · 下方排行榜已即时重排
                </span>
              </div>

              {/* 4-column Bayesian/Median Feedback Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-[#F8F6F1] p-3 text-xs border border-slate-200/80">
                <div>
                  <div className="text-[11px] text-slate-500">错误率 e（贝叶斯后验）</div>
                  <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                    {attackSession.calibrationResult.summary.prevErrPct}% →{' '}
                    <span className="text-blue-700">
                      {attackSession.calibrationResult.summary.nextErrPct}%
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">掌握耗时 t（稳态中位）</div>
                  <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                    {attackSession.calibrationResult.summary.prevTimeMins}m →{' '}
                    <span className="text-blue-700">
                      {attackSession.calibrationResult.summary.nextTimeMins}m
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">把握度 m</div>
                  <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                    {attackSession.calibrationResult.summary.prevConfidencePct}% →{' '}
                    <span className="text-emerald-700">
                      {attackSession.calibrationResult.summary.nextConfidencePct}%
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">每分钟期望增分</div>
                  <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                    +{attackSession.calibrationResult.summary.prevGainPerMin.toFixed(3)} →{' '}
                    <span className="text-slate-700">
                      +{attackSession.calibrationResult.summary.nextGainPerMin.toFixed(3)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Per-question explanation review */}
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {attackSession.questions.map((q, qi) => {
                  const picked = attackSession.answers[q.id];
                  const isOk = picked === q.correctIdx;
                  return (
                    <div key={q.id} className="py-2.5 space-y-1 text-xs">
                      <div className="flex items-start gap-2">
                        {isOk ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1 min-w-0">
                          <div className="font-medium text-slate-900">
                            Q{qi + 1}. <SciText text={q.stem} />
                          </div>
                          <div className="font-mono-num text-slate-600">
                            你的选择：{typeof picked === 'number' ? String.fromCharCode(65 + picked) : '未选'} ·
                            正确答案：<b className="text-emerald-700">{String.fromCharCode(65 + q.correctIdx)}</b>
                          </div>
                          <div className="text-slate-600">
                            解析：<SciText text={q.why} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {top5[0] && top5[0].id !== attackSession.target.id && (
                  <button
                    type="button"
                    onClick={() => handleStartAttack(top5[0])}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>开练新榜首：{top5[0].questionTypeLabel}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAttackSession(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>返回 Top 5 榜单</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Primary 5-Column Leaderboard Table ("知识点 | 预计+分 | 预计分钟 | 把握度 | 开练", Top 5 only by default) */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-semibold text-slate-500">
              <th className="py-2.5 pl-5 pr-3">知识点</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">预计+分</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">预计分钟</th>
              <th className="py-2.5 px-3 whitespace-nowrap">把握度</th>
              <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">开练</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {top5.map((item, idx) => {
              const isExpanded = expandedRowId === item.id;
              const isAttackingThis = attackSession?.target.id === item.id;
              return (
                <React.Fragment key={item.id}>
                  <tr
                    className={`transition-colors ${
                      isAttackingThis ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="py-3.5 pl-5 pr-3 align-top">
                      <div className="flex items-start gap-3">
                        <span className="font-mono-num text-sm font-bold text-slate-400 pt-0.5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
                            <span
                              className="font-bold"
                              style={{ color: SUBJECT_INK[item.subj] }}
                            >
                              {item.subjName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num text-slate-600">
                              {item.kcId}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[180px]">
                              <SciText text={item.chapName} />
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className={item.isColdStart ? 'text-amber-700' : 'text-blue-700'}>
                              {item.isColdStart
                                ? '冷启动同龄先验'
                                : item.calibrationCount > 0
                                ? `已校准 ${item.calibrationCount} 轮`
                                : '实测驱动'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              <SciText text={item.questionTypeLabel} />
                            </span>
                            {item.isPinnedFromTrend && (
                              <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 whitespace-nowrap">
                                趋势汇入
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedRowId((cur) => (cur === item.id ? null : item.id))
                              }
                              className="text-[11px] font-medium text-slate-400 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                            >
                              {isExpanded ? '收起参数' : '公式参数'}
                            </button>
                          </div>

                          <p className="text-[11px] text-slate-500 line-clamp-1 max-w-xl">
                            <SciText text={item.pointText} />
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-right align-top whitespace-nowrap">
                      <div className="font-mono-num text-sm font-bold text-emerald-700">
                        +{item.expectedGain.toFixed(2)} 分
                      </div>
                      <div className="font-mono-num text-[11px] text-slate-500 mt-0.5">
                        +{item.gainPerMin.toFixed(3)} 分/分
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-right align-top whitespace-nowrap">
                      <div className="font-mono-num text-sm font-semibold text-slate-900">
                        {item.costMins} 分钟
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {item.timeBasis.includes('冷启动') ? '题型基线' : item.timeBasis}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-sm font-semibold text-slate-900">
                          {item.confidencePct}%
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {item.masteryLabel}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-20 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            item.confidencePct >= 75
                              ? 'bg-emerald-600'
                              : item.confidencePct >= 45
                              ? 'bg-amber-500'
                              : 'bg-blue-600'
                          }`}
                          style={{ width: `${item.confidencePct}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-3.5 pl-3 pr-5 text-right align-top whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleStartAttack(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Play className="h-3 w-3" />
                        <span>开练</span>
                      </button>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-slate-50/70">
                      <td colSpan={5} className="px-5 py-3 text-xs border-t border-slate-100">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="font-mono-num text-slate-700 space-y-1">
                            <div>
                              公式拆解：f={item.examFreq.toFixed(2)}次/卷 × e={Math.round(item.errorRate * 100)}%
                              （同龄先验 {Math.round(item.peerPriorErr * 100)}%） × s={item.itemScore}分 × (1−m)=
                              {(1 - item.masteryRatio).toFixed(2)} ÷ t={item.costMins}m × 边际系数{' '}
                              {item.marginalFactor.toFixed(2)} ={' '}
                              <b className="text-blue-700">+{item.gainPerMin.toFixed(3)} 分/分</b>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              边际状态：{item.marginalStatus}（上限 {item.kcMarginalCapPerMin.toFixed(2)} 分/分） ·{' '}
                              {item.errorBasis}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {onTogglePoint && (
                              <button
                                type="button"
                                onClick={() => onTogglePoint(item.chapId, item.ptIdx)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-blue-400 cursor-pointer"
                              >
                                手动标记：{item.masteryLabel} → 切换
                              </button>
                            )}
                            {item.lessonId && (
                              <button
                                type="button"
                                onClick={() => onOpenLesson(item.lessonId!)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                              >
                                第 {item.lessonNo} 讲精讲
                              </button>
                            )}
                            {item.lessonId && onOpenPractice && (
                              <button
                                type="button"
                                onClick={() => onOpenPractice(item.lessonId!)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                对标真题库
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Expandable Rank 6–15 Queue (Collapsed by default; only Top 5 exposed initially) */}
      {extraRankItems.length > 0 && (
        <div className="border-t border-slate-200 bg-[#FDFBF7] px-5 py-2.5">
          <button
            type="button"
            onClick={() => setShowMoreRanks((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <span>
              展开更多高性价比备选（第 6–{5 + extraRankItems.length} 条，攻克前 5 条后自动补位）
            </span>
            {showMoreRanks ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showMoreRanks && (
            <div className="mt-2.5 overflow-x-auto border-t border-slate-200/80 pt-2">
              <table className="w-full text-left border-collapse min-w-[620px]">
                <tbody className="divide-y divide-slate-100 text-xs">
                  {extraRankItems.map((item, i) => (
                    <tr key={item.id} className="hover:bg-white/80">
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-num font-bold text-slate-400 w-5 shrink-0">
                            {String(i + 6).padStart(2, '0')}
                          </span>
                          <span
                            className="font-bold shrink-0"
                            style={{ color: SUBJECT_INK[item.subj] }}
                          >
                            {item.subjShort}
                          </span>
                          <div className="min-w-0 truncate max-w-md font-medium text-slate-800">
                            <SciText text={`${item.chapName} · ${item.questionTypeLabel}`} />
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num font-semibold text-emerald-700 whitespace-nowrap">
                        +{item.expectedGain.toFixed(2)} 分
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                        {item.costMins} 分钟
                      </td>
                      <td className="py-2 px-3 font-mono-num text-slate-600 whitespace-nowrap">
                        {item.confidencePct}%
                      </td>
                      <td className="py-2 pl-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleStartAttack(item)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-slate-900 cursor-pointer"
                        >
                          开练
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
