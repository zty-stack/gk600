import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_INK, SUBJECT_ORDER, todayIso } from '../../data/meta';
import { SubjectKey, WorkbenchState } from '../../types/workbench';
import {
  RoiMicroQuizQuestion,
  RoiTargetItem,
  buildMicroQuizForRoiTarget,
  compareRoiVsSequential,
  computeAllPointRoi,
  computeClosedLoopCalibration,
  getTop5RoiTargets,
} from '../../utils/roiEngine';
import { SciText } from '../../utils/sciText';
import { ActiveAttackSession, RoiAttackSessionCard } from './roi/RoiAttackSessionCard';
import { RoiSimulatorPanel } from './roi/RoiSimulatorPanel';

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

const TIER_CLS: Record<'高' | '中' | '低', string> = {
  高: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  中: 'text-blue-700 bg-blue-50 border-blue-200',
  低: 'text-slate-600 bg-slate-50 border-slate-200',
};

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

  const top5TotalMins = useMemo(
    () => top5.reduce((acc, item) => acc + item.costMins, 0),
    [top5]
  );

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
                前 5 项预计总耗时 <b className="text-slate-900">{top5TotalMins} 分钟</b> · 优先攻克高回报档位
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

      {showSimulator && (
        <RoiSimulatorPanel
          budgetMins={budgetMins}
          onChangeBudgetMins={setBudgetMins}
          comparison={comparison}
        />
      )}

      {attackSession && (
        <RoiAttackSessionCard
          session={attackSession}
          nextTopTarget={top5[0]}
          allQuizAnswered={allQuizAnswered}
          onClose={() => setAttackSession(null)}
          onChangeElapsedMins={(mins) =>
            setAttackSession((prev) => (prev ? { ...prev, elapsedMins: mins } : null))
          }
          onSetPhase={(phase) =>
            setAttackSession((prev) => (prev ? { ...prev, phase } : null))
          }
          onPickOption={handlePickQuizOption}
          onSubmitQuiz={handleSubmitMicroQuiz}
          onStartNext={handleStartAttack}
          onOpenLesson={onOpenLesson}
        />
      )}

      {/* Primary 5-Column Leaderboard Table (Top 5 only by default) */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-semibold text-slate-500">
              <th className="py-2.5 pl-5 pr-3">知识点</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">预计提分档</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">预计分钟</th>
              <th className="py-2.5 px-3 whitespace-nowrap">把握度</th>
              <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">开练</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {top5.map((item, idx) => {
              const isExpanded = expandedRowId === item.id;
              const isAttackingThis = attackSession?.target.id === item.id;
              const tier = item.expectedGainTier || '中';
              const pctLabel = item.roiPercentileLabel || '前 50%';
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
                              <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 whitespace-nowrap">
                                趋势汇入
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedRowId((cur) => (cur === item.id ? null : item.id))
                              }
                              className="text-[11px] font-medium text-slate-500 hover:text-blue-700 cursor-pointer whitespace-nowrap"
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
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-xs font-bold ${TIER_CLS[tier]}`}
                      >
                        {tier}回报
                      </span>
                      <div className="font-mono-num text-[11px] text-slate-500 mt-1">
                        优先级 {pctLabel}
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
                              输入因子：考频 f={item.examFreq.toFixed(2)}次/卷 · 错误率 e={Math.round(item.errorRate * 100)}%
                              （同龄先验 {Math.round(item.peerPriorErr * 100)}%） · 单题权重 s={item.itemScore} · (1−m)=
                              {(1 - item.masteryRatio).toFixed(2)} · 耗时 t={item.costMins}m →{' '}
                              <b className="text-blue-700">
                                {tier}回报 · 排序 {pctLabel}
                              </b>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              边际状态：{item.marginalStatus} · {item.errorBasis}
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

      {/* Expandable Rank 6–15 Queue */}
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
                      <td className="py-2 px-3 text-right font-mono-num font-semibold text-slate-700 whitespace-nowrap">
                        {item.expectedGainTier || '中'}回报 · {item.roiPercentileLabel || '前 50%'}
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
