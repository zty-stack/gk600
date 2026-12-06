import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Flag,
  Play,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_BG, SUBJECT_INK } from '../data/curriculum';
import {
  FullSimItemGrade,
  FullSimPaper,
  FullSimPresetId,
  FullSimulationRecord,
  PaperStrategyId,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import {
  FULL_SIM_PRESETS,
  buildFullSimulationPaper,
  gradeFullSimulationPaper,
} from '../utils/fullExamEngine';
import { buildExamStrategyPlan } from '../utils/examStrategyEngine';
import { SciText } from '../utils/sciText';

interface FullExamSimViewProps {
  state: WorkbenchState;
  initialPresetId?: FullSimPresetId | null;
  onFinishSimulation: (
    record: FullSimulationRecord,
    mistakePayloads: {
      subj: SubjectKey;
      chapId?: string;
      lessonId?: string;
      source: string;
      q: string;
      myChoice?: string;
      correctChoice: string;
      why: string;
      trap: string;
    }[]
  ) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenImmunity: () => void;
  onOpenTimeMachine?: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const FullExamSimView: React.FC<FullExamSimViewProps> = ({
  state,
  initialPresetId,
  onFinishSimulation,
  onOpenLesson,
  onOpenImmunity,
  onOpenTimeMachine,
}) => {
  const [phase, setPhase] = useState<'lobby' | 'exam' | 'report'>('lobby');
  const [selectedPreset, setSelectedPreset] = useState<FullSimPresetId>(
    initialPresetId || 'phy-sc2026'
  );
  const [clockSpeed, setClockSpeed] = useState<1 | 10>(1);
  const [stressTestMode, setStressTestMode] = useState(true);
  const [stuckDrillEnabled, setStuckDrillEnabled] = useState(true);

  useEffect(() => {
    if (initialPresetId && phase === 'lobby') {
      setSelectedPreset(initialPresetId);
    }
  }, [initialPresetId, phase]);

  // Active exam state
  const [paper, setPaper] = useState<FullSimPaper | null>(null);
  const [curIdx, setCurIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [objectiveAnswers, setObjectiveAnswers] = useState<Record<string, number | number[]>>({});
  const [openDrafts, setOpenDrafts] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [timeByQ, setTimeByQ] = useState<Record<string, number>>({});
  const [switchesByQ, setSwitchesByQ] = useState<Record<string, number>>({});
  const [showMaterial, setShowMaterial] = useState(true);
  const [omrFilterPending, setOmrFilterPending] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  // Mid-exam stuck-question drill state
  const [stuckDrillOpen, setStuckDrillOpen] = useState(false);
  const [stuckDrillSec, setStuckDrillSec] = useState(15);
  const [stuckDrillFeedback, setStuckDrillFeedback] = useState<string | null>(null);
  const [stuckDrillsTriggered, setStuckDrillsTriggered] = useState(0);
  const [stuckDrillsPassed, setStuckDrillsPassed] = useState(0);
  const [stuckDrillAutoFiredQs, setStuckDrillAutoFiredQs] = useState<Record<string, boolean>>({});

  // Report state
  const [reportData, setReportData] = useState<{
    itemGrades: FullSimItemGrade[];
    record: FullSimulationRecord;
    mistakeCount: number;
  } | null>(null);
  const [reportFilter, setReportFilter] = useState<'wrong_only' | 'all'>('wrong_only');

  const activeQuestion = paper?.questions[curIdx] || null;

  const submitExamPaper = () => {
    if (!paper) return;
    const elapsedMin = Math.max(
      1,
      Math.round((paper.totalMinutes * 60 - remainingSec) / 60)
    );
    const graded = gradeFullSimulationPaper(
      paper,
      objectiveAnswers,
      openDrafts,
      timeByQ,
      switchesByQ,
      elapsedMin,
      state,
      { triggered: stuckDrillsTriggered, passed: stuckDrillsPassed }
    );
    onFinishSimulation(graded.record, graded.mistakePayloads);
    setReportData({
      itemGrades: graded.itemGrades,
      record: graded.record,
      mistakeCount: graded.mistakePayloads.length,
    });
    setReportFilter(graded.mistakePayloads.length > 0 ? 'wrong_only' : 'all');
    setConfirmSubmitOpen(false);
    setStuckDrillOpen(false);
    setPhase('report');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Exam timer tick (tracks remaining countdown + per-question seconds)
  useEffect(() => {
    if (phase !== 'exam' || !paper) return;
    const activeQId = paper.questions[curIdx]?.id;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        const next = prev - clockSpeed;
        if (next <= 0) {
          return 0;
        }
        return next;
      });
      if (activeQId) {
        setTimeByQ((prev) => ({
          ...prev,
          [activeQId]: (prev[activeQId] || 0) + clockSpeed,
        }));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, paper, curIdx, clockSpeed]);

  // Auto submit when countdown hits 0
  useEffect(() => {
    if (phase === 'exam' && paper && remainingSec === 0) {
      submitExamPaper();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSec, phase]);

  const startSimulation = () => {
    const built = buildFullSimulationPaper(selectedPreset, state);
    setPaper(built);
    setCurIdx(0);
    setRemainingSec(built.totalMinutes * 60);
    setObjectiveAnswers({});
    setOpenDrafts({});
    setFlaggedIds({});
    setTimeByQ({});
    setSwitchesByQ({});
    setConfirmSubmitOpen(false);
    setOmrFilterPending(false);
    setStuckDrillOpen(false);
    setStuckDrillFeedback(null);
    setStuckDrillsTriggered(0);
    setStuckDrillsPassed(0);
    setStuckDrillAutoFiredQs({});
    setPhase('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const triggerStuckQuestionDrill = () => {
    if (!activeQuestion) return;
    setStuckDrillSec(15);
    setStuckDrillFeedback(null);
    setStuckDrillsTriggered((c) => c + 1);
    setStuckDrillAutoFiredQs((prev) => ({ ...prev, [activeQuestion.id]: true }));
    setStuckDrillOpen(true);
  };

  const handleStuckDrillChoice = (choice: 'grind' | 'protocol' | 'blind_skip') => {
    if (!paper || !activeQuestion) return;
    if (choice === 'grind') {
      setStuckDrillFeedback(
        '【心态塌方警报】继续死磕将再烧掉 4 分钟并引发后面 2 道中档稳分题来不及审题！考场遇到卡壳超过止损线，必须“呼吸归零 + 写下框架/保底项 + 标 △ 撤退”。请重选正确脱敏动作。'
      );
      return;
    }
    if (choice === 'blind_skip') {
      setStuckDrillFeedback(
        '【回防漏题风险】不标 △ 直接跳过极易在最后 5 分钟忘掉回补，且主观题留白比写上原始公式少拿 2–4 分过程分！请执行标准止损协议。'
      );
      return;
    }
    // protocol passed
    setStuckDrillsPassed((p) => p + 1);
    setFlaggedIds((prev) => ({ ...prev, [activeQuestion.id]: true }));
    if (activeQuestion.type === 'open') {
      setOpenDrafts((prev) => {
        const cur = (prev[activeQuestion.id] || '').trim();
        if (cur.length > 0) return prev;
        const cue = activeQuestion.rubricKeywords?.[0] || '基本定律与已知边界条件';
        return {
          ...prev,
          [activeQuestion.id]: `（已按止损协议先写出核心切入式/采分关键词：${cue}，标△后待余时回补）`,
        };
      });
    } else if (!isQuestionAnswered(activeQuestion.id, activeQuestion.type)) {
      setObjectiveAnswers((prev) => ({
        ...prev,
        [activeQuestion.id]: activeQuestion.type === 'multi' ? [0] : 1,
      }));
    }
    setStuckDrillOpen(false);
    setStuckDrillFeedback(null);
    if (curIdx < paper.questions.length - 1) {
      setCurIdx(curIdx + 1);
    }
  };

  const toggleObjectiveOption = (qId: string, qType: 'single' | 'multi', optIdx: number) => {
    setObjectiveAnswers((prev) => {
      const existing = prev[qId];
      if (qType === 'single') {
        if (typeof existing === 'number' && existing !== optIdx) {
          setSwitchesByQ((sw) => ({ ...sw, [qId]: (sw[qId] || 0) + 1 }));
        }
        return { ...prev, [qId]: optIdx };
      } else {
        const arr = Array.isArray(existing) ? [...existing] : [];
        const has = arr.includes(optIdx);
        if (arr.length > 0) {
          setSwitchesByQ((sw) => ({ ...sw, [qId]: (sw[qId] || 0) + 1 }));
        }
        const next = has ? arr.filter((x) => x !== optIdx) : [...arr, optIdx].sort((a, b) => a - b);
        return { ...prev, [qId]: next };
      }
    });
  };

  const isQuestionAnswered = (qId: string, qType: 'single' | 'multi' | 'open') => {
    if (qType === 'open') return Boolean((openDrafts[qId] || '').trim().length >= 2);
    const val = objectiveAnswers[qId];
    if (qType === 'single') return typeof val === 'number';
    return Array.isArray(val) && val.length > 0;
  };

  const answeredCount = useMemo(() => {
    if (!paper) return 0;
    return paper.questions.filter((q) => isQuestionAnswered(q.id, q.type)).length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper, objectiveAnswers, openDrafts]);

  const flaggedCount = useMemo(
    () => Object.values(flaggedIds).filter(Boolean).length,
    [flaggedIds]
  );

  const elapsedExamMin = paper
    ? Math.floor((paper.totalMinutes * 60 - remainingSec) / 60)
    : 0;

  const activeQuestionTime = activeQuestion ? timeByQ[activeQuestion.id] || 0 : 0;

  // Auto-trigger Mid-Exam Stuck-Question Drill once when stalling on a question
  useEffect(() => {
    if (
      phase !== 'exam' ||
      !stuckDrillEnabled ||
      !stressTestMode ||
      stuckDrillOpen ||
      !activeQuestion ||
      stuckDrillsTriggered >= 2 ||
      stuckDrillAutoFiredQs[activeQuestion.id]
    ) {
      return;
    }
    if (activeQuestionTime >= 45) {
      triggerStuckQuestionDrill();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, activeQuestionTime, stuckDrillEnabled, stressTestMode, stuckDrillOpen, activeQuestion?.id]);

  // 15-second decision timer inside stuck-question drill
  useEffect(() => {
    if (!stuckDrillOpen) return;
    const t = window.setInterval(() => {
      setStuckDrillSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [stuckDrillOpen]);

  const activeStressWarning = useMemo(() => {
    if (!stressTestMode || !paper) return null;
    if (remainingSec > 0 && remainingSec <= 8 * 60) {
      return '涂卡红线预警（最后 8 分钟）：请立即停止新攻大题！逐行核对右侧机读答题卡有无串行/漏涂。';
    }
    if (activeQuestionTime >= 90) {
      return `单题滞留预警（已耗 ${activeQuestionTime} 秒）：触发考场止损策略——先点「△ 存疑」跳过，把时间让给后面稳分题！`;
    }
    const nearCheckpoint = paper.checkpointMinutes.find(
      (cp) => Math.abs(elapsedExamMin - cp) <= 2 && elapsedExamMin >= cp
    );
    if (nearCheckpoint) {
      return `已抵达第 ${nearCheckpoint} 分钟节点检查线：核对当前模块是否已按计划推进，切勿与单题死磕。`;
    }
    return null;
  }, [stressTestMode, paper, remainingSec, activeQuestionTime, elapsedExamMin]);

  const simHistory = state.simulationHistory || [];

  return (
    <div className="space-y-6">
      {/* ================================================================ */}
      {/* PHASE 1: SIMULATION LOBBY                                        */}
      {/* ================================================================ */}
      {phase === 'lobby' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-semibold text-blue-700">
                  从「平时练习」到「全真仿真考场脱敏」
                </div>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  完整套卷 · 真实计时 · 标准机读答题卡 · 自动批改与错因归集
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  还原考场真实压力曲线（限时倒计时、答题卡填涂、节点止损提示），交卷即刻自动阅卷并归集失分根因。
                </p>
              </div>
              <button
                type="button"
                onClick={startSimulation}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <Play className="h-4 w-4" />
                <span>发卷开始全真仿真</span>
              </button>
            </div>

            {/* 8 Presets Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {FULL_SIM_PRESETS.map((p) => {
                const active = selectedPreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPreset(p.id)}
                    className={`rounded-xl border p-4 text-left transition-colors cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'border-blue-600 bg-blue-50/70'
                        : 'border-slate-200 bg-[#F8F6F1]/60 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                        <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-bold text-slate-800">
                          {p.totalMinutes} 分钟
                        </span>
                        <span className="font-bold text-blue-800">满分 {p.targetFullScore}</span>
                      </div>
                      <div className="mt-2 text-xs font-bold text-slate-900 leading-snug">
                        {p.title}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                        {p.subtitle}
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px] font-mono-num text-slate-500">
                      <span>{p.targetItemCount} 题组卷</span>
                      <span>节点 {p.checkpointMinutes.join('/')}m</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Simulation Settings Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900">应激脱敏计时倍速</div>
                  <div className="text-[11px] text-slate-500">
                    10× 加压模式快速模拟时间流逝与紧迫感脱敏
                  </div>
                </div>
                <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setClockSpeed(1)}
                    className={`rounded px-2.5 py-1 font-mono-num font-bold cursor-pointer ${
                      clockSpeed === 1 ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    1× 真实
                  </button>
                  <button
                    type="button"
                    onClick={() => setClockSpeed(10)}
                    className={`rounded px-2.5 py-1 font-mono-num font-bold cursor-pointer ${
                      clockSpeed === 10 ? 'bg-amber-700 text-white' : 'text-slate-600'
                    }`}
                  >
                    10× 加压
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900">考场应急止损提示</div>
                  <div className="text-[11px] text-slate-500">
                    单题超 90 秒 / 检查节点 / 8 分钟涂卡红线预警
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStressTestMode((v) => !v)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-bold cursor-pointer shrink-0 ${
                    stressTestMode
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-slate-300 bg-white text-slate-600'
                  }`}
                >
                  {stressTestMode ? '已开启护航' : '纯净考场'}
                </button>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 text-amber-700" />
                    <span>中途「卡题」压力脱敏演练</span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    滞留自动或手动触发 15s 断片止损决策训练
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStuckDrillEnabled((v) => !v)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-bold cursor-pointer shrink-0 ${
                    stuckDrillEnabled
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-slate-300 bg-white text-slate-600'
                  }`}
                >
                  {stuckDrillEnabled ? '演练开启' : '已关闭'}
                </button>
              </div>
            </div>
          </div>

          {/* Simulation History Archive */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ClipboardCheck className="h-4 w-4 text-blue-700" />
                <span>历次全真仿真模考记录与得分率走势</span>
              </h3>
              <span className="font-mono-num text-xs text-slate-500">
                累计仿真 {simHistory.length} 场
              </span>
            </div>

            {simHistory.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
                尚未进行全真仿真模考。点击上方「发卷开始全真仿真」，完成答卷后此处将沉淀每次映射 750 总分与卷面得分率走势。
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8F6F1] text-[11px] font-bold text-slate-600">
                      <th className="py-2 px-3">日期</th>
                      <th className="py-2 px-3">仿真套卷</th>
                      <th className="py-2 px-2.5 text-right">折算科分</th>
                      <th className="py-2 px-2.5 text-right">映射总分</th>
                      <th className="py-2 px-2.5 text-right">卷面得分率</th>
                      <th className="py-2 px-2.5 text-right">总分进退</th>
                      <th className="py-2 px-2.5 text-right">错题同步</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-num">
                    {simHistory.map((rec) => {
                      const accPct =
                        rec.accuracyPct ??
                        Math.round((rec.rawEarnedPoints / Math.max(1, rec.rawTotalPoints)) * 100);
                      const delta = rec.scoreDeltaVsPrev ?? 0;
                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 text-slate-500">{rec.date}</td>
                          <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                            {rec.title}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-slate-900">
                            {rec.scaledSubjectScore}/{rec.scaledSubjectFull}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-blue-800">
                            {rec.projectedTotal750}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-slate-900">
                            {accPct}%
                          </td>
                          <td
                            className={`py-2.5 px-2.5 text-right font-bold ${
                              delta >= 0 ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {delta >= 0 ? `+${delta}` : delta} 分
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-amber-800">
                            {rec.wrongQuestionCount} 题
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* PHASE 2: ACTIVE EXAM DESK + STANDARD OMR ANSWER SHEET            */}
      {/* ================================================================ */}
      {phase === 'exam' && paper && activeQuestion && (
        <div className="space-y-4">
          {/* Sticky Exam Bar */}
          <div className="sticky top-14 z-10 rounded-xl border border-slate-300 bg-white p-3.5 sm:px-5 shadow-sm space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">{paper.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-slate-500">
                  <span>
                    已作答 <b className="text-slate-900">{answeredCount}</b>/{paper.questions.length}
                  </span>
                  <span>·</span>
                  <span>存疑 {flaggedCount}</span>
                  <span>·</span>
                  <span>检查节点：{paper.checkpointMinutes.join('m / ')}m</span>
                  {clockSpeed > 1 && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900">
                      {clockSpeed}× 脱敏加压中
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={triggerStuckQuestionDrill}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                >
                  <Zap className="h-3.5 w-3.5 text-amber-700" />
                  <span>触发中途卡题演练</span>
                </button>

                <div
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono-num text-sm font-bold ${
                    remainingSec <= 8 * 60
                      ? 'border-red-300 bg-red-50 text-red-800'
                      : remainingSec <= 20 * 60
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-[#F8F6F1] text-slate-900'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  <span>{formatCountdown(remainingSec)}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <FileCheck2 className="h-3.5 w-3.5" />
                  <span>交卷并自动批改</span>
                </button>
              </div>
            </div>

            {/* Inline Early-Submit Confirmation Strip (No window.confirm) */}
            {confirmSubmitOpen && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-amber-950">
                  确认交卷？当前已完成 {answeredCount}/{paper.questions.length} 题，未答题目将计 0 分并自动同步至错题与因果免疫树。
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmSubmitOpen(false)}
                    className="rounded border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    返回检查答题卡
                  </button>
                  <button
                    type="button"
                    onClick={submitExamPaper}
                    className="rounded bg-red-700 px-3.5 py-1 font-bold text-white hover:bg-red-800 cursor-pointer"
                  >
                    确认立即交卷
                  </button>
                </div>
              </div>
            )}

            {/* Stress Desensitization Live Alert */}
            {activeStressWarning && (
              <div className="rounded-lg border border-red-200 bg-red-50/80 px-3.5 py-2 flex items-center gap-2 text-xs text-red-950 font-medium">
                <ShieldAlert className="h-4 w-4 text-red-700 shrink-0" />
                <span>{activeStressWarning}</span>
              </div>
            )}

            {/* Mid-Exam Stuck-Question Desensitization Drill Modal/Panel */}
            {stuckDrillOpen && activeQuestion && (
              <div className="rounded-xl border-2 border-amber-400 bg-[#FFFDF7] p-4 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                    <Zap className="h-4 w-4 text-amber-700 shrink-0" />
                    <span>
                      考场突发「卡题」压力脱敏演练 · {activeQuestion.noLabel}（已耗时{' '}
                      {activeQuestionTime}s）
                    </span>
                  </div>
                  <div className="font-mono-num rounded bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                    决策倒计时 {stuckDrillSec}s
                  </div>
                </div>

                <div className="text-xs text-slate-700 leading-relaxed">
                  <b>高压情景：</b>
                  思路突然卡死/关键转换算不顺，身后还有{' '}
                  <b className="font-mono-num text-slate-900">
                    {Math.max(0, paper.questions.length - curIdx - 1)}
                  </b>{' '}
                  道待答题目！请先深呼吸 3 秒稳住心率，并在 15 秒内做出正确止损决策：
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => handleStuckDrillChoice('grind')}
                    className="rounded-lg border border-slate-200 bg-white p-3 text-left hover:border-red-300 cursor-pointer space-y-1"
                  >
                    <div className="font-bold text-slate-900">A. 继续死磕 4 分钟</div>
                    <div className="text-[11px] text-slate-600">
                      这题好像练过原题，赌一口气一定能算出来。
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStuckDrillChoice('protocol')}
                    className="rounded-lg border border-emerald-300 bg-emerald-50/70 p-3 text-left hover:bg-emerald-100/70 cursor-pointer space-y-1"
                  >
                    <div className="font-bold text-emerald-950">
                      B. 留框架/保底项 + 标 △ 撤退
                    </div>
                    <div className="text-[11px] text-emerald-900">
                      {activeQuestion.type === 'open'
                        ? '写下原始定理与已知式保过程分，立刻标 △ 跳下一题！'
                        : '排除绝对错项后选保底项，立刻标 △ 转入下一题！'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStuckDrillChoice('blind_skip')}
                    className="rounded-lg border border-slate-200 bg-white p-3 text-left hover:border-amber-300 cursor-pointer space-y-1"
                  >
                    <div className="font-bold text-slate-900">C. 空白直接翻页</div>
                    <div className="text-[11px] text-slate-600">
                      什么都不写、也不标 △，留待最后再说。
                    </div>
                  </button>
                </div>

                {stuckDrillFeedback && (
                  <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900">
                    {stuckDrillFeedback}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Main Split Desk: Question Pane (Left) + Standard OMR Answer Card (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: Active Question */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                    {activeQuestion.noLabel}
                  </span>
                  <span
                    className="rounded px-2 py-0.5 text-xs font-bold"
                    style={{
                      backgroundColor: SUBJECT_BG[activeQuestion.subj],
                      color: SUBJECT_INK[activeQuestion.subj],
                    }}
                  >
                    {SUBJECTS[activeQuestion.subj].name}
                  </span>
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {activeQuestion.type === 'single'
                      ? '单选题'
                      : activeQuestion.type === 'multi'
                        ? '多选题（漏选按比例给分）'
                        : '主观大题'}
                  </span>
                  <span className="font-mono-num text-xs font-bold text-blue-800">
                    {activeQuestion.points} 分
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-[11px] text-slate-500">
                    本题已用 {activeQuestionTime}s
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFlaggedIds((prev) => ({
                        ...prev,
                        [activeQuestion.id]: !prev[activeQuestion.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      flaggedIds[activeQuestion.id]
                        ? 'border-amber-400 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>{flaggedIds[activeQuestion.id] ? '已标 △ 待查' : '标 △ 存疑'}</span>
                  </button>
                </div>
              </div>

              <div className="text-[11px] text-slate-500">试卷出处：{activeQuestion.sourceLabel}</div>

              {/* Optional Reading Material */}
              {activeQuestion.materialText && (
                <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      {activeQuestion.materialTitle || '题干背景材料'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMaterial((v) => !v)}
                      className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      {showMaterial ? '收起材料' : '展开材料'}
                    </button>
                  </div>
                  {showMaterial && (
                    <div className="text-xs text-slate-700 leading-relaxed max-h-48 overflow-y-auto whitespace-pre-line">
                      <SciText text={activeQuestion.materialText} />
                    </div>
                  )}
                </div>
              )}

              {/* Question Stem */}
              <div className="text-sm text-slate-900 leading-relaxed font-medium">
                <SciText text={activeQuestion.stem} />
              </div>

              {/* Objective Options or Open Answer Area */}
              {activeQuestion.type !== 'open' && activeQuestion.opts ? (
                <div className="space-y-2.5">
                  {activeQuestion.opts.map((opt, oi) => {
                    const currentVal = objectiveAnswers[activeQuestion.id];
                    const selected =
                      activeQuestion.type === 'single'
                        ? currentVal === oi
                        : Array.isArray(currentVal) && currentVal.includes(oi);
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() =>
                          toggleObjectiveOption(
                            activeQuestion.id,
                            activeQuestion.type === 'multi' ? 'multi' : 'single',
                            oi
                          )
                        }
                        className={`w-full rounded-xl border px-4 py-3 text-left text-xs sm:text-sm flex items-start gap-3 transition-colors cursor-pointer ${
                          selected
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-[#FDFBF7] text-slate-800 hover:border-blue-400 hover:bg-white'
                        }`}
                      >
                        <span
                          className={`font-mono-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold ${
                            selected
                              ? 'bg-white text-slate-900'
                              : 'border border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          {LETTERS[oi]}
                        </span>
                        <span className="leading-relaxed">
                          <SciText text={opt} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">主观题答题区（支持公式简记与分点作答）</span>
                    <span className="font-mono-num text-[11px] text-slate-500">
                      按 {activeQuestion.rubricKeywords?.length || 0} 个采分点自动判卷
                    </span>
                  </div>
                  <textarea
                    rows={7}
                    value={openDrafts[activeQuestion.id] || ''}
                    onChange={(e) =>
                      setOpenDrafts((prev) => ({
                        ...prev,
                        [activeQuestion.id]: e.target.value,
                      }))
                    }
                    placeholder="请在此书写规范推导步骤、方程表达式或关键采分术语（如：(1)由牛顿第二定律得……；(2)故……）"
                    className="w-full rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none leading-relaxed"
                  />
                </div>
              )}

              {/* Bottom Question Switch Controls */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={curIdx === 0}
                  onClick={() => setCurIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>上一题</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFlaggedIds((prev) => ({ ...prev, [activeQuestion.id]: true }));
                    if (curIdx < paper.questions.length - 1) setCurIdx(curIdx + 1);
                  }}
                  className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  止损标△并跳下一题
                </button>

                <button
                  type="button"
                  disabled={curIdx >= paper.questions.length - 1}
                  onClick={() =>
                    setCurIdx((i) => Math.min(paper.questions.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <span>下一题</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* RIGHT: Standard Bi-Directional OMR Answer Card */}
            <div className="lg:col-span-5 rounded-xl border border-slate-300 bg-[#FDFBF7] p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">标准机读填涂答题卡</h3>
                  <div className="text-[11px] font-mono-num text-slate-500">
                    支持在题干作答或直接在卡面点击填涂字母
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOmrFilterPending((v) => !v)}
                  className={`rounded border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                    omrFilterPending
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {omrFilterPending ? '显示全部题号' : '仅看未填/△'}
                </button>
              </div>

              {/* Objective OMR Bubbles */}
              <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                {paper.questions
                  .map((q, idx) => ({ q, idx }))
                  .filter(({ q }) => {
                    if (!omrFilterPending) return true;
                    return !isQuestionAnswered(q.id, q.type) || flaggedIds[q.id];
                  })
                  .map(({ q, idx }) => {
                    const isCur = idx === curIdx;
                    const isFlag = flaggedIds[q.id];
                    const isDone = isQuestionAnswered(q.id, q.type);
                    const val = objectiveAnswers[q.id];

                    return (
                      <div
                        key={q.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                          isCur
                            ? 'border-blue-600 bg-blue-50/70'
                            : isFlag
                              ? 'border-amber-300 bg-amber-50/50'
                              : isDone
                                ? 'border-slate-200 bg-white'
                                : 'border-slate-200 bg-slate-50/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setCurIdx(idx)}
                          className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
                        >
                          <span className="font-mono-num font-bold text-slate-900 w-7">
                            {String(q.paperOrder).padStart(2, '0')}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {SUBJECTS[q.subj].short}
                          </span>
                          {isFlag && (
                            <span className="font-mono-num text-[10px] font-bold text-amber-800">
                              △
                            </span>
                          )}
                        </button>

                        {q.type !== 'open' && q.opts ? (
                          <div className="flex items-center gap-1 shrink-0">
                            {q.opts.slice(0, 4).map((_, oi) => {
                              const picked =
                                q.type === 'single'
                                  ? val === oi
                                  : Array.isArray(val) && val.includes(oi);
                              return (
                                <button
                                  key={oi}
                                  type="button"
                                  onClick={() => {
                                    setCurIdx(idx);
                                    toggleObjectiveOption(
                                      q.id,
                                      q.type === 'multi' ? 'multi' : 'single',
                                      oi
                                    );
                                  }}
                                  className={`h-6 w-7 rounded font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                                    picked
                                      ? 'bg-slate-900 text-white'
                                      : 'border border-slate-300 bg-white text-slate-700 hover:border-blue-500'
                                  }`}
                                >
                                  {LETTERS[oi]}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCurIdx(idx)}
                            className={`rounded px-2.5 py-1 text-[11px] font-mono-num font-semibold cursor-pointer ${
                              isDone
                                ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                                : 'bg-white border border-slate-300 text-slate-500'
                            }`}
                          >
                            {isDone
                              ? `大题已答 (${(openDrafts[q.id] || '').trim().length}字)`
                              : '大题未作答'}
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>

              <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[11px] font-mono-num text-slate-600">
                <span>完成率 {Math.round((answeredCount / paper.questions.length) * 100)}%</span>
                <span>总分 {paper.totalScore} 分</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* PHASE 3: AUTO-GRADED REPORT & PROVINCIAL RANK CALIBRATION        */}
      {/* ================================================================ */}
      {phase === 'report' && reportData && paper && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                  <ClipboardCheck className="h-4 w-4" />
                  <span>仿真阅卷完毕 · 已归集错题至错因免疫树</span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-slate-900">{reportData.record.title}</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  实际用时 {reportData.record.elapsedMinutes} 分钟 · 系统已将 {reportData.mistakeCount} 道失分题自动归入「错题本」与「错因免疫因果树」
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {onOpenTimeMachine && (
                  <button
                    type="button"
                    onClick={onOpenTimeMachine}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-900 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                  >
                    <Clock className="h-3.5 w-3.5 text-blue-700" />
                    <span>去 18 学习时间机器回放</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenImmunity}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                  <span>排查本次错因免疫树</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('lobby')}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  返回仿真大厅
                </button>
              </div>
            </div>

            {/* 6 Scorecard Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 font-mono-num">
              <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4">
                <div className="text-[11px] font-sans text-slate-500">原始卷面得分</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">
                  {reportData.record.rawEarnedPoints}
                  <span className="text-xs font-normal text-slate-500">
                    /{reportData.record.rawTotalPoints}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4">
                <div className="text-[11px] font-sans text-slate-500">标准折算学科分</div>
                <div className="mt-1 text-2xl font-bold text-blue-800">
                  {reportData.record.scaledSubjectScore}
                  <span className="text-xs font-normal text-slate-500">
                    /{reportData.record.scaledSubjectFull}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4">
                <div className="text-[11px] font-sans text-slate-500">映射高考总分</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">
                  {reportData.record.projectedTotal750}
                  <span className="text-xs font-normal text-slate-500">/750</span>
                </div>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                <div className="text-[11px] font-sans text-blue-900 font-semibold">
                  卷面综合得分率
                </div>
                <div className="mt-1 text-2xl font-bold text-blue-950">
                  {reportData.record.accuracyPct ??
                    Math.round(
                      (reportData.record.rawEarnedPoints /
                        Math.max(1, reportData.record.rawTotalPoints)) *
                        100
                    )}
                  %
                </div>
                <div className="text-[11px] text-blue-800">客观+主观实得比例</div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="text-[11px] font-sans text-emerald-900 font-semibold">
                  总分较上次进退
                </div>
                <div className="mt-1 text-2xl font-bold text-emerald-900">
                  {(reportData.record.scoreDeltaVsPrev ?? 0) >= 0
                    ? `+${reportData.record.scoreDeltaVsPrev ?? 0}`
                    : reportData.record.scoreDeltaVsPrev}
                  分
                </div>
                <div className="text-[11px] text-emerald-800">
                  距 750 目标差 {Math.max(0, 750 - reportData.record.projectedTotal750)} 分
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="text-[11px] font-sans text-amber-900 font-semibold">
                  卡题止损脱敏率
                </div>
                <div className="mt-1 text-2xl font-bold text-amber-950">
                  {reportData.record.stuckDrillsTriggered
                    ? `${reportData.record.stuckDrillsPassed || 0}/${reportData.record.stuckDrillsTriggered}`
                    : '未触发'}
                </div>
                <div className="text-[11px] text-amber-800">
                  {reportData.record.stuckDrillsTriggered
                    ? '中途断片止损达标数'
                    : '考中可随时按需触发'}
                </div>
              </div>
            </div>

            {/* Plan vs Actual Comparison against 09 Battle Sheet */}
            {(() => {
              const presetToStrategy: Record<FullSimPresetId, PaperStrategyId> = {
                'phy-sc2026': 'phy',
                'chem-sc2026': 'chem',
                'bio-sc2026': 'bio',
                'math-sc2025': 'math',
                'lizong-2025': 'lizong150',
                'cd-y1-mix': 'lizong150',
                'chinese-2025': 'chinese',
                'english-2025': 'english',
              };
              const strategyPlan = buildExamStrategyPlan(
                presetToStrategy[paper.presetId] || 'phy',
                state
              );
              const objGrades = reportData.itemGrades.filter((g) => {
                const q = paper.questions.find((qq) => qq.id === g.questionId);
                return q && q.type !== 'open';
              });
              const openGrades = reportData.itemGrades.filter((g) => {
                const q = paper.questions.find((qq) => qq.id === g.questionId);
                return q && q.type === 'open';
              });
              const objActualMins = Math.max(
                1,
                Math.round(objGrades.reduce((s, g) => s + g.timeSpentSec, 0) / 60)
              );
              const openActualMins = Math.max(
                1,
                Math.round(openGrades.reduce((s, g) => s + g.timeSpentSec, 0) / 60)
              );
              const objPlannedMins = strategyPlan.battleSheet.timeByCategory
                .filter((b) => /选择|客观|听力|阅读/.test(b.category))
                .reduce((s, b) => s + b.minutes, 0) || Math.round(strategyPlan.totalMinutes * 0.4);
              const openPlannedMins = Math.max(10, strategyPlan.totalMinutes - objPlannedMins);

              return (
                <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      与 09 考场作战表「计划 vs 实际」复盘对比
                    </span>
                    <span className="font-mono-num text-[11px] text-slate-500">
                      止损红线系数 ×{(strategyPlan.stopLossMultiplier ?? 1.5).toFixed(1)}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse font-mono-num text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 font-sans">
                          <th className="py-1.5 pr-3">维度</th>
                          <th className="py-1.5 px-3">09 作战表计划</th>
                          <th className="py-1.5 px-3">本次仿真实际</th>
                          <th className="py-1.5 pl-3">偏差判定</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="py-1.5 pr-3 font-sans font-semibold text-slate-800">总用时</td>
                          <td className="py-1.5 px-3">{paper.totalMinutes} 分钟</td>
                          <td className="py-1.5 px-3">{reportData.record.elapsedMinutes} 分钟</td>
                          <td className="py-1.5 pl-3 font-sans">
                            {reportData.record.elapsedMinutes <= paper.totalMinutes
                              ? '节奏可控（未超时）'
                              : '超预算，需提速止损'}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 pr-3 font-sans font-semibold text-slate-800">客观选择段</td>
                          <td className="py-1.5 px-3">{objPlannedMins} 分钟</td>
                          <td className="py-1.5 px-3">{objActualMins} 分钟</td>
                          <td className="py-1.5 pl-3 font-sans">
                            {objActualMins > objPlannedMins ? '前段偏慢，挤压大题时间' : '稳健推进'}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 pr-3 font-sans font-semibold text-slate-800">主观大题段</td>
                          <td className="py-1.5 px-3">{openPlannedMins} 分钟</td>
                          <td className="py-1.5 px-3">{openActualMins} 分钟</td>
                          <td className="py-1.5 pl-3 font-sans">
                            {openGrades.some((g) => g.timeSpentSec >= 90)
                              ? '存在单题超时黑洞'
                              : '耗时均衡'}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1.5 pr-3 font-sans font-semibold text-slate-800">折算学科分</td>
                          <td className="py-1.5 px-3">{strategyPlan.simulatedScore} 分</td>
                          <td className="py-1.5 px-3 text-blue-800 font-bold">
                            {reportData.record.scaledSubjectScore} 分
                          </td>
                          <td className="py-1.5 pl-3 font-sans">
                            {reportData.record.scaledSubjectScore >= strategyPlan.simulatedScore
                              ? '达到作战目标'
                              : `差 ${strategyPlan.simulatedScore - reportData.record.scaledSubjectScore} 分`}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Item-by-Item Diagnostic Review */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">逐题阅卷详情与失分解析</h3>
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setReportFilter('wrong_only')}
                  className={`rounded px-3 py-1 font-semibold cursor-pointer ${
                    reportFilter === 'wrong_only' ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  仅看失分/扣分项
                </button>
                <button
                  type="button"
                  onClick={() => setReportFilter('all')}
                  className={`rounded px-3 py-1 font-semibold cursor-pointer ${
                    reportFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  查看全卷 ({reportData.itemGrades.length})
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {reportData.itemGrades
                .filter((g) => (reportFilter === 'wrong_only' ? g.status !== 'full' : true))
                .map((g) => {
                  const qObj = paper.questions.find((q) => q.id === g.questionId);
                  return (
                    <div
                      key={g.questionId}
                      className={`rounded-xl border p-4 space-y-2.5 text-xs ${
                        g.status === 'full'
                          ? 'border-emerald-200 bg-emerald-50/30'
                          : g.status === 'partial'
                            ? 'border-amber-200 bg-amber-50/40'
                            : 'border-red-200 bg-red-50/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num font-bold text-slate-900">{g.noLabel}</span>
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: SUBJECT_BG[g.subj],
                              color: SUBJECT_INK[g.subj],
                            }}
                          >
                            {SUBJECTS[g.subj].short}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              g.status === 'full'
                                ? 'bg-emerald-100 text-emerald-900'
                                : g.status === 'partial'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-red-100 text-red-900'
                            }`}
                          >
                            {g.status === 'full'
                              ? '满分'
                              : g.status === 'partial'
                                ? '部分得分'
                                : '未得分'}
                          </span>
                        </div>

                        <div className="font-mono-num text-[11px] text-slate-600 flex items-center gap-3">
                          <span>
                            得分 <b className="text-slate-900">{g.earnedPoints}</b>/{g.maxPoints}
                          </span>
                          <span className={g.timeSpentSec >= 90 ? 'font-bold text-red-700' : ''}>
                            耗时 {g.timeSpentSec}s{g.timeSpentSec >= 90 ? '（超时黑洞）' : ''}
                          </span>
                          {g.answerSwitches > 0 && (
                            <span className="text-amber-800">改选 {g.answerSwitches} 次</span>
                          )}
                        </div>
                      </div>

                      {qObj && (
                        <div className="text-slate-900 font-medium leading-relaxed">
                          <SciText text={qObj.stem} />
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                        <div className="rounded border border-slate-200 bg-white p-2.5">
                          <span className="font-bold text-slate-600">你的作答：</span>
                          <span className="text-slate-900">
                            <SciText text={g.userResponseText} />
                          </span>
                        </div>
                        <div className="rounded border border-emerald-200 bg-white p-2.5">
                          <span className="font-bold text-emerald-800">标准参考：</span>
                          <span className="text-slate-900">
                            <SciText text={g.expectedAnswerText} />
                          </span>
                        </div>
                      </div>

                      {(g.matchedKeywords.length > 0 || g.missingKeywords.length > 0) && (
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {g.matchedKeywords.map((k) => (
                            <span
                              key={`m-${k}`}
                              className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-900"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <SciText text={k} />
                            </span>
                          ))}
                          {g.missingKeywords.map((k) => (
                            <span
                              key={`miss-${k}`}
                              className="rounded border border-red-200 bg-red-50 px-2 py-0.5 text-red-800"
                            >
                              漏：{k}
                            </span>
                          ))}
                        </div>
                      )}

                      {qObj && (
                        <div className="rounded border border-slate-200 bg-[#F8F6F1] p-2.5 text-[11px] text-slate-700 leading-relaxed flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <b className="text-slate-900">解析：</b>
                            <SciText text={qObj.why} />
                          </span>
                          {qObj.lessonId && (
                            <button
                              type="button"
                              onClick={() => onOpenLesson(qObj.lessonId!)}
                              className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer shrink-0"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>回看对应讲义</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
