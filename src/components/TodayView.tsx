import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Atom,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Command,
  Crosshair,
  Flame,
  HeartPulse,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Timer,
  Trophy,
} from 'lucide-react';
import {
  ALL_CARDS,
  ALL_CHAPTERS,
  LESSON_MAP,
  LESSONS,
  SPRINT_END,
  SPRINT_START,
  SPRINT_TOTAL_DAYS,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  actualTotalScore,
  baseTotalScore,
  clamp,
  diffDays,
  estTotalScore,
  getSprintDayMeta,
  stageTargetTotalScore,
  targetTotalScore,
  todayIso,
} from '../data/curriculum';
import { EnergyCheckIn, MoodLevel, SubjectKey, WorkbenchState } from '../types/workbench';
import { computeDigitalTwinSnapshot } from '../utils/digitalTwinEngine';
import { getEnergyAdaptedDailyTasks } from '../utils/energyScheduler';
import {
  RoiMicroQuizQuestion,
  RoiTargetItem,
  getTop5RoiTargets,
} from '../utils/roiEngine';
import { SciText } from '../utils/sciText';
import { EnergyFlowConsole } from './EnergyFlowConsole';
import { RoiEnginePanel } from './RoiEnginePanel';

interface TodayViewProps {
  state: WorkbenchState;
  onToggleTask: (dateStr: string, taskId: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenPractice?: (lessonId: string) => void;
  onSubmitRoiCalibration?: (payload: {
    target: RoiTargetItem;
    quizTotal: number;
    quizCorrect: number;
    elapsedMins: number;
    missedItems?: { question: RoiMicroQuizQuestion; pickedIdx: number }[];
  }) => void;
  onOpenTwin?: (subj?: SubjectKey) => void;
  onLogPomo: (dateStr: string, minutes: number) => void;
  onSetMood?: (dateStr: string, mood: MoodLevel) => void;
  onUpdateEnergyCheckIn?: (dateStr: string, patch: Partial<EnergyCheckIn>) => void;
  onLogFlowSession?: (minutes: number) => void;
  onLogAnxietyIntervention?: () => void;
  onNavigate: (tab: string) => void;
  onOpenCapture?: () => void;
  onOpenCommandPalette?: () => void;
  onToggleAssignedTask?: (taskId: string) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  onToggleTask,
  onTogglePoint,
  onSetPointMastery,
  onOpenLesson,
  onOpenPractice,
  onSubmitRoiCalibration,
  onOpenTwin,
  onLogPomo,
  onSetMood,
  onUpdateEnergyCheckIn,
  onLogFlowSession,
  onLogAnxietyIntervention,
  onNavigate,
  onOpenCapture,
  onOpenCommandPalette,
  onToggleAssignedTask,
}) => {
  const today = todayIso();
  const [selectedDate, setSelectedDate] = useState(
    today < SPRINT_START ? SPRINT_START : today > SPRINT_END ? SPRINT_END : today
  );
  const [scheduleMode, setScheduleMode] = useState<'roi' | 'sequential'>('roi');
  const [showEnergyConsole, setShowEnergyConsole] = useState(false);
  const [flowShieldActive, setFlowShieldActive] = useState(false);

  const leftDays = Math.max(0, diffDays(today, SPRINT_END));
  const elapsedDays = clamp(diffDays(SPRINT_START, today), 0, SPRINT_TOTAL_DAYS);
  const selectedDayMeta = getSprintDayMeta(selectedDate);

  const nowScore = actualTotalScore(state);
  const baseScore = baseTotalScore(state);
  const stageTgtScore = stageTargetTotalScore(state);
  const tgtScore = targetTotalScore(state);
  const estScore = estTotalScore(state);
  const pct = clamp(((estScore - baseScore) / Math.max(1, tgtScore - baseScore)) * 100, 0, 100);

  const { adaptation, tasks } = useMemo(
    () => getEnergyAdaptedDailyTasks(selectedDate, state, scheduleMode),
    [selectedDate, state, scheduleMode]
  );
  const curMood = adaptation.checkIn.mood;
  const doneIds = state.done[selectedDate] || [];
  const doneCount = tasks.filter((t) => doneIds.includes(t.id)).length;

  const dueCardsCount = useMemo(
    () =>
      ALL_CARDS.filter((_, i) => {
        const st = state.cardState[String(i)];
        return !st || st.due <= today;
      }).length,
    [state.cardState, today]
  );

  const dueWrongsCount = useMemo(
    () => state.wrongs.filter((w) => !w.mastered && w.nextReviewAt <= today).length,
    [state.wrongs, today]
  );

  const top5Roi = useMemo(() => getTop5RoiTargets(state), [state]);
  const twinSnapshot = useMemo(() => computeDigitalTwinSnapshot(state), [state]);
  const topVuln = twinSnapshot.vulnerabilities[0];
  const topRoiLesson = useMemo(() => {
    const firstWithLesson = top5Roi.find((t) => t.lessonId && LESSON_MAP[t.lessonId]);
    if (firstWithLesson?.lessonId) return LESSON_MAP[firstWithLesson.lessonId];
    return LESSONS.find((l) => !state.lessons[l.id]) || LESSONS[0];
  }, [top5Roi, state.lessons]);
  const topRoiPick = top5Roi[0];
  const nextChain = SUBJECTS[topRoiLesson.chain];

  const [pomoMins, setPomoMins] = useState(state.settings.pomoMin || 25);
  const [secondsLeft, setSecondsLeft] = useState((state.settings.pomoMin || 25) * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onLogPomo(today, pomoMins);
          return pomoMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, pomoMins, today, onLogPomo]);

  const setTimerPreset = (m: number) => {
    setRunning(false);
    setPomoMins(m);
    setSecondsLeft(m * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const todayPomoCount = state.pomo[today] || 0;

  const [showFullCockpit, setShowFullCockpit] = useState(false);

  const ringRadius = 52;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - pct / 100);

  const nextPendingTask = useMemo(
    () => tasks.find((t) => !doneIds.includes(t.id)) || tasks[0],
    [tasks, doneIds]
  );
  const nextStepGain = topRoiPick?.expectedGain || 1.8;
  const gapToTarget = Math.max(0, tgtScore - nowScore);

  const handleEnergyUpdate = (d: string, patch: Partial<EnergyCheckIn>) => {
    if (onUpdateEnergyCheckIn) {
      onUpdateEnergyCheckIn(d, patch);
    } else if (patch.mood && onSetMood) {
      onSetMood(d, patch.mood);
    }
  };

  const handleToggleFlowShield = () => {
    if (!flowShieldActive) {
      setFlowShieldActive(true);
      setShowFullCockpit(false);
      setTimerPreset(adaptation.recommendedBlockMins);
      setRunning(true);
    } else {
      setFlowShieldActive(false);
      setRunning(false);
      onLogFlowSession?.(adaptation.recommendedBlockMins);
    }
  };

  const flowStats = state.flowProtectionStats || {
    protectedSessions: 0,
    protectedMinutes: 0,
    anxietyInterventions: 0,
  };

  return (
    <div className="space-y-5">
      {/* SUBTRACTION HERO: Single Dominant "Next Best Action" Anchor (Zero Decision Fatigue) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900">此刻唯一最优动作</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num">
              实测 <b className="text-slate-900">{nowScore} 分</b>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-emerald-800 font-semibold">
              区间 {twinSnapshot.effectiveBandNow[0]}–{twinSnapshot.effectiveBandNow[1]} 分
              （7日 {twinSnapshot.correctedGain7Day >= 0 ? '↗ +' : '↘ '}
              {twinSnapshot.correctedGain7Day.toFixed(1)}）
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-blue-700 font-semibold">
              阶段目标 {stageTgtScore} / 总目标 {tgtScore} 分
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-slate-500">
              还差 {gapToTarget} 分
            </span>
          </div>
          <span className="font-mono-num text-slate-500">
            距验收 D-{leftDays} · 今日已完成 {doneCount}/{tasks.length} 项
          </span>
        </div>

        {/* Live Physiological & Mental Energy Bar (First-Class Variable) */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-mono-num text-slate-700">
            <HeartPulse className="h-3.5 w-3.5 text-rose-600 shrink-0" />
            <span className="font-sans font-bold text-slate-900">
              {adaptation.regimeTitle.split(' · ')[0]}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>睡眠 {adaptation.checkIn.sleepHours.toFixed(1)}h</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>精力 {adaptation.checkIn.energyLevel}/5</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className={adaptation.checkIn.anxietyScore >= 7 ? 'font-bold text-rose-700' : ''}>
              焦虑 {adaptation.checkIn.anxietyScore}/10
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-bold text-blue-800">
              带宽 {adaptation.readinessScore}/100 ({adaptation.recommendedBlockMins}m 节拍)
            </span>
            {adaptation.isPreExamTwoWeekMode && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-emerald-800 whitespace-nowrap">
                  考前两周减量提频保底
                </span>
              </>
            )}
            {(adaptation.behaviorFatigueScore ?? 0) >= 40 && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-amber-900 whitespace-nowrap">
                  行为疲劳分 {adaptation.behaviorFatigueScore}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleFlowShield}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                flowShieldActive
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400'
              }`}
            >
              <Shield className="h-3 w-3 text-emerald-700" />
              <span>{flowShieldActive ? '心流护盾开启中' : '心流护盾'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEnergyConsole((v) => !v)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:border-blue-400 cursor-pointer"
            >
              {showEnergyConsole ? '收起精力舱' : '调精力/睡眠/焦虑干预'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="text-xs font-bold text-blue-700 font-mono-num">
              {nextPendingTask?.adaptationTag || 'ROI 头号靶点'} ·{' '}
              {topRoiPick
                ? `${topRoiPick.subjName} · +${topRoiPick.gainPerMin.toFixed(3)} 分/分 · 把握度 ${topRoiPick.confidencePct}%`
                : nextChain.name}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              <SciText
                text={
                  nextPendingTask
                    ? nextPendingTask.name
                    : `精讲第 ${topRoiLesson.no} 讲：${topRoiLesson.title}`
                }
              />
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              <SciText
                text={
                  nextPendingTask
                    ? `${nextPendingTask.act} · ${nextPendingTask.energyAdvice}`
                    : topRoiLesson.sub
                }
              />
            </p>
            <div className="text-xs font-mono-num text-emerald-800 font-semibold">
              投入 {nextPendingTask?.dur || adaptation.recommendedBlockMins} 分钟预计净增 +{nextStepGain.toFixed(1)} 分
              {dueCardsCount > 0 && `（另待提取 FSRS 卡片 ${dueCardsCount} 张）`}
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setTimerPreset(nextPendingTask?.dur ? Math.min(adaptation.recommendedBlockMins, nextPendingTask.dur) : adaptation.recommendedBlockMins);
                  setRunning(true);
                  const targetLesson = nextPendingTask?.lessonId || topRoiLesson.id;
                  if (nextPendingTask?.id.includes('anxiety-reset')) {
                    setShowEnergyConsole(true);
                  } else {
                    onOpenLesson(targetLesson);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                <span>
                  {nextPendingTask?.id.includes('anxiety-reset')
                    ? '先打开 4-7-8 降噪呼吸（3 分钟稳心）'
                    : `立即开始这 1 步（${adaptation.recommendedBlockMins}m 精力适配专注）`}
                </span>
              </button>

              {nextPendingTask && (
                <button
                  type="button"
                  onClick={() => onToggleTask(selectedDate, nextPendingTask.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  <span>本步已完成，换下一步</span>
                </button>
              )}
            </div>
          </div>

          {/* Right compact Timer & Quick Frictionless Jumps */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-[#F8F6F1] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <Timer className="h-3.5 w-3.5 text-blue-700" />
                <span>专注钟 {mm}:{ss}</span>
              </span>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {running ? '暂停计时' : '仅启动计时'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {onOpenCapture && (
                <button
                  type="button"
                  onClick={onOpenCapture}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-semibold text-slate-800 hover:border-blue-400 cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5 text-blue-700" />
                  <span>拍照/语音录题</span>
                </button>
              )}
              {onOpenCommandPalette && (
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-semibold text-slate-800 hover:border-blue-400 cursor-pointer"
                >
                  <Command className="h-3.5 w-3.5 text-slate-600" />
                  <span>⌘K 秒搜全库</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('strategy')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-semibold text-slate-800 hover:border-blue-400 cursor-pointer"
              >
                <Timer className="h-3.5 w-3.5 text-emerald-700" />
                <span>临场考场策略</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sim')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-2 font-semibold text-blue-900 hover:border-blue-500 cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5 text-blue-700" />
                <span>全真仿真模考</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('expression:trend')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-semibold text-slate-800 hover:border-blue-400 cursor-pointer"
              >
                <Flame className="h-3.5 w-3.5 text-amber-700" />
                <span>升格 & 押题榜</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('principles')}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-semibold text-slate-800 hover:border-blue-400 cursor-pointer"
              >
                <Atom className="h-3.5 w-3.5 text-blue-700" />
                <span>第一性原理跨科模型网 · 5 换 500</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cards:immunity')}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-semibold text-slate-800 hover:border-blue-400 cursor-pointer"
              >
                <Flame className="h-3.5 w-3.5 text-red-600" />
                <span>FSRS 卡片 ({dueCardsCount}) · 错因免疫树</span>
              </button>
            </div>
          </div>
        </div>

        {/* Teacher-Assigned Tasks Strip (from 16 Relationship Layer, respects teacherCanAssign permission) */}
        {(state.privacyConfig?.teacherCanAssign !== false) &&
          (state.assignedTasks || []).filter((t) => !t.completed).length > 0 && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/50 px-3.5 py-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-blue-950">
                  老师协同布置靶向任务（{(state.assignedTasks || []).filter((t) => !t.completed).length} 项待办）
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('review:network')}
                  className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  管理权限与协同 →
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                {(state.assignedTasks || [])
                  .filter((t) => !t.completed)
                  .slice(0, 3)
                  .map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-white px-3 py-1.5"
                    >
                      <div className="min-w-0 flex flex-wrap items-center gap-2">
                        <span
                          className="font-bold"
                          style={{ color: SUBJECT_INK[task.subj] }}
                        >
                          {SUBJECTS[task.subj].short}
                        </span>
                        <span className="font-semibold text-slate-900 truncate">
                          {task.title}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {task.assignedBy} · {task.dueLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {task.lessonId && (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(task.lessonId!)}
                            className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer whitespace-nowrap"
                          >
                            去完成
                          </button>
                        )}
                        {onToggleAssignedTask && (
                          <button
                            type="button"
                            onClick={() => onToggleAssignedTask(task.id)}
                            className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                          >
                            标已完成
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

        {/* Minimalist Collapse / Expand Bar for Secondary Dashboards */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            {showFullCockpit
              ? '已展开精力调度舱、ROI 五靶点、数字孪生雷达与今日全量任务流'
              : '已折叠其余次要报表以消除决策疲劳，专注完成上面这 1 步即可'}
          </span>
          <button
            type="button"
            onClick={() => setShowFullCockpit((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {showFullCockpit ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>折叠其余面板（保持极简聚焦）</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>展开完整全局面板（精力舱 / ROI 五靶点 / 任务流）</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Inline Expandable Energy, Sleep & Anxiety Intervention Console (available directly without full cockpit bloat) */}
      {(showEnergyConsole || showFullCockpit) && (
        <EnergyFlowConsole
          dateStr={selectedDate}
          adaptation={adaptation}
          flowStats={flowStats}
          flowShieldActive={flowShieldActive}
          onUpdateCheckIn={handleEnergyUpdate}
          onToggleFlowShield={handleToggleFlowShield}
          onCompleteAnxietyReset={() => onLogAnxietyIntervention?.()}
        />
      )}

      {/* Primary ROI Top-5 Leaderboard ("提分性价比榜", always visible with only Top 5 rows by default) */}
      <RoiEnginePanel
        state={state}
        onTogglePoint={onTogglePoint}
        onOpenLesson={onOpenLesson}
        onOpenPractice={onOpenPractice}
        onSubmitRoiCalibration={onSubmitRoiCalibration}
        onOpenDiag={() => onNavigate('diag')}
      />

      {showFullCockpit && (
        <div className="space-y-6">
          {/* Top Hero Grid */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col sm:flex-row items-center gap-6">
          <div className="relative h-32 w-32 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 124 124" className="h-32 w-32 -rotate-90">
              <circle cx="62" cy="62" r={ringRadius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
              <circle
                cx="62"
                cy="62"
                r={ringRadius}
                fill="none"
                stroke="#2563eb"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-num text-2xl font-bold text-slate-900">
                {Math.round(pct)}%
              </span>
              <span className="text-[11px] font-medium text-slate-500">清单推进度</span>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
            <div className="text-xs font-semibold text-slate-500">
              总计划 <b className="font-mono-num text-slate-800">{tgtScore} 分</b> · 阶段计划{' '}
              <b className="font-mono-num text-amber-700">{stageTgtScore} 分</b>（12/25 验收线）
            </div>
            <div className="flex items-baseline justify-center sm:justify-start gap-2">
              <span className="font-mono-num text-3xl font-bold text-slate-900">{nowScore}</span>
              <span className="font-mono-num text-base text-slate-500">
                / {stageTgtScore} 阶段 → {tgtScore} 满分
              </span>
            </div>
            <p className="text-xs text-slate-600">
              距阶段 {stageTgtScore} 差{' '}
              <b className="font-mono-num text-amber-700">{Math.max(0, stageTgtScore - nowScore)}</b> 分 ·
              距总计划 {tgtScore} 差{' '}
              <b className="font-mono-num text-red-600">{Math.max(0, tgtScore - nowScore)}</b> 分 ·
              清单折算已锁定 <b className="font-mono-num text-emerald-700">+{(estScore - baseScore).toFixed(1)}</b> 分
              （推算 {Math.round(estScore)} 分）
            </p>
            <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-3 text-xs text-slate-600">
              <span>
                今日到期记忆卡：<b className="font-mono-num text-slate-900">{dueCardsCount}</b> 张
              </span>
              <span>
                待回炉错题：<b className="font-mono-num text-amber-700">{dueWrongsCount}</b> 道
              </span>
              <span>
                已读讲义：<b className="font-mono-num text-cyan-700">{Object.keys(state.lessons).length}/{LESSONS.length}</b>
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">距离 25 天验收节点 (12/25)</div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="font-mono-num text-4xl font-bold text-amber-700">{leftDays}</span>
                <span className="text-sm font-medium text-slate-600">天</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                第 {selectedDayMeta.dayNumber} 天 · 已推进 {elapsedDays}/{SPRINT_TOTAL_DAYS} 日
              </p>
            </div>
            <div className="mt-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-amber-600"
                  style={{ width: `${clamp(((SPRINT_TOTAL_DAYS - leftDays) / SPRINT_TOTAL_DAYS) * 100, 4, 100)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] font-medium text-slate-600">
                当前阶段：{selectedDayMeta.phaseIdx === 0 ? '阶段一 · 稳态启动' : selectedDayMeta.phaseIdx === 1 ? '阶段二 · 高原缓冲' : '阶段三 · 收敛定心'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Timer className="h-3.5 w-3.5 text-blue-600" /> 专注计时器
              </span>
              <div className="flex gap-1">
                {[25, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTimerPreset(m)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-mono-num cursor-pointer ${
                      pomoMins === m ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
            <div className="my-2 font-mono-num text-3xl font-bold tracking-wider text-slate-900">
              {mm}:{ss}
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{running ? '暂停' : '开始'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTimerPreset(pomoMins)}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                  aria-label="重置计时"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
              <span className="text-[11px] font-mono-num text-slate-500">
                今日 {todayPomoCount} 块
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sprint Phase Info Strip (EnergyFlowConsole is already rendered above when cockpit is expanded) */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-900">
          冲刺第 {selectedDayMeta.dayNumber}/25 天 · {selectedDayMeta.wave.moodForecast}
        </span>
        <span className="font-mono-num text-slate-600">
          {selectedDayMeta.isRecoveryDay
            ? '4+1 情绪缓冲日（系统强制保留轻量节奏）'
            : `波段负荷 ${selectedDayMeta.wave.loadPct}% · 今日难度上限：${adaptation.difficultyLabel}`}
        </span>
      </div>

      {/* Digital Twin Summary Strip: Pseudo-Mastery Radar & 7-Day Interval Forecast */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 text-xs">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900">学情数字孪生 · 虚假掌握与四维排雷</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-slate-600">
              当下真实区间 <b className="text-slate-900">{twinSnapshot.effectiveBandNow[0]}–{twinSnapshot.effectiveBandNow[1]} 分</b>
              {' '}· 7日纠偏区间 <b className="text-emerald-700">{twinSnapshot.forecastDay7CorrectedBand[0]}–{twinSnapshot.forecastDay7CorrectedBand[1]} 分</b>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-rose-700 font-semibold">
              假会警报 {twinSnapshot.vulnerabilities.length} 项 · 蒙对 {twinSnapshot.classCounts.lucky_guess} 题
            </span>
          </div>
          <p className="text-slate-600 truncate">
            {topVuln ? (
              <>
                头号红色警报：<b className="text-rose-800">{topVuln.subjName}·{topVuln.chapName}</b>（{topVuln.kindLabel} · {topVuln.illusionSignal} → {topVuln.collapseSignal}）
              </>
            ) : (
              '在做讲义自测、30秒口述或真题时，系统按存储/提取/迁移/稳定性四维评估，标出“蒙对”题与红色“假会警报”。'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {topVuln && topVuln.pointMastery === 2 && onSetPointMastery && (
            <button
              type="button"
              onClick={() => onSetPointMastery(topVuln.chapId, topVuln.ptIdx, 1)}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              降级该点进 ROI
            </button>
          )}
          <button
            type="button"
            onClick={() => (onOpenTwin ? onOpenTwin() : onNavigate('diag'))}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <span>查看 7 天轨迹与漏洞雷达</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main 2-col Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">今日作战任务链</h2>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setScheduleMode('roi')}
                    className={`rounded-md px-2 py-0.5 font-semibold cursor-pointer transition-colors ${
                      scheduleMode === 'roi'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ROI 优先排班
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleMode('sequential')}
                    className={`rounded-md px-2 py-0.5 font-semibold cursor-pointer transition-colors ${
                      scheduleMode === 'sequential'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    按章节顺序
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {selectedDayMeta.isRecoveryDay || curMood === 'tired' || curMood === 'anxious'
                  ? '已依据今日情绪/恢复日自动降载，保留核心稳心块与傍晚有氧修复'
                  : scheduleMode === 'roi'
                  ? '已按 90 分钟超昼夜节律自动锁定各科单位时间提分 ROI 最高靶点'
                  : '当前为传统按章节序号推进模式，可随时切回 ROI 优先排班'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={selectedDate}
                min={SPRINT_START}
                max={SPRINT_END}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-mono-num text-slate-900"
              />
              <span className="text-xs font-mono-num font-bold text-emerald-700">
                {doneCount}/{tasks.length}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {tasks.map((t) => {
              const isDone = doneIds.includes(t.id);
              const sk = t.subj as SubjectKey;
              const subInk = t.subj === 'mix' ? '#475569' : SUBJECT_INK[sk];
              const subBg = t.subj === 'mix' ? '#f1f5f9' : SUBJECT_BG[sk];
              const subShort = t.subj === 'mix' ? '复盘' : SUBJECTS[sk].short;

              return (
                <div
                  key={t.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isDone
                      ? 'border-emerald-200 bg-emerald-50/40 opacity-80'
                      : 'border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleTask(selectedDate, t.id)}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                        isDone
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white hover:border-blue-500'
                      }`}
                      aria-label={`标记任务完成：${t.name}`}
                    >
                      {isDone && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded px-1.5 py-0.5 text-[11px] font-bold"
                          style={{ backgroundColor: subBg, color: subInk }}
                        >
                          {subShort}
                        </span>
                        <span className={`text-sm font-semibold ${isDone ? 'line-through text-slate-400' : t.isDeferred ? 'text-slate-500' : 'text-slate-900'}`}>
                          <SciText text={t.name} />
                        </span>
                        <span className="font-mono-num text-[11px] font-semibold text-amber-800">
                          {t.adaptationTag}
                        </span>
                        {t.roiMeta && !t.isDeferred && (
                          <span className="font-mono-num text-[11px] font-bold text-blue-700">
                            ROI {t.roiMeta.roi.toFixed(1)} 分/时
                          </span>
                        )}
                        <span className="ml-auto font-mono-num text-xs text-slate-500">
                          {t.time} ({t.dur}m)
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        <SciText text={`${t.act} · ${t.desc}`} />
                      </p>
                      <p className="mt-1 text-[11px] text-blue-800 font-medium">
                        精力调度说明：{t.energyAdvice}
                      </p>
                      {t.tbHint && (
                        <SciText as="p" className="mt-1 text-[11px] text-slate-500" text={t.tbHint} />
                      )}
                      {t.lessonId && (
                        <div className="mt-2 flex flex-wrap items-center gap-4">
                          <button
                            type="button"
                            onClick={() => onOpenLesson(t.lessonId!)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>直达第 {t.lessonNo} 讲精讲</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                          {onOpenPractice && (
                            <button
                              type="button"
                              onClick={() => onOpenPractice(t.lessonId!)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                            >
                              <Crosshair className="h-3.5 w-3.5" />
                              <span>刷对标真题</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs text-blue-700">
              <span className="font-bold">ROI 头号靶点主讲</span>
              <span className="font-mono-num font-semibold">第 {topRoiLesson.no} 讲 · {nextChain.name}</span>
            </div>
            <h3 className="mt-2 text-base font-bold text-slate-900">
              <SciText text={topRoiLesson.title} />
            </h3>
            {topRoiPick && (
              <div className="mt-1.5 text-xs font-medium text-emerald-700 font-mono-num">
                优先攻「{topRoiPick.questionTypeLabel}」· 提分效率 {topRoiPick.roi.toFixed(1)} 分/时
              </div>
            )}
            <SciText as="p" className="mt-1.5 text-xs leading-relaxed text-slate-600" text={topRoiLesson.sub} />
            <button
              type="button"
              onClick={() => onOpenLesson(topRoiLesson.id)}
              className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <span>开始精讲（约 {topRoiLesson.mins} 分钟）</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-amber-600" /> 今日前 5 靶点速览
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('diag')}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                全科排行
              </button>
            </div>
            <div className="space-y-2">
              {top5Roi.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-amber-700">
                        0{idx + 1}
                      </span>
                      <span className="truncate text-xs font-semibold text-slate-900">
                        <SciText text={item.questionTypeLabel} />
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 font-mono-num">
                      {item.subjName} · {item.costMins}分钟 · 错率 {Math.round(item.errorRate * 100)}%
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-num text-xs font-bold text-cyan-700">
                    {item.roi.toFixed(1)} 分/时
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">高频冲刺入口</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('real')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs hover:border-blue-400 hover:bg-white cursor-pointer"
              >
                <div className="font-bold text-slate-900">四川对标特训</div>
                <div className="mt-0.5 text-[11px] text-slate-500">高频考点专项变式</div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cards')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs hover:border-blue-400 hover:bg-white cursor-pointer"
              >
                <div className="font-bold text-slate-900">FSRS 记忆 & 错题</div>
                <div className="mt-0.5 text-[11px] text-slate-500">交错调度 · 易混对比 · 主动提取</div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('genes')}
                className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2.5 text-left text-xs hover:border-blue-500 hover:bg-blue-50 cursor-pointer"
              >
                <div className="font-bold text-blue-950">母题变式 · 阅卷采分</div>
                <div className="mt-0.5 text-[11px] text-blue-800">36 基因三轴变式 + Diff 扣分台</div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('solver')}
                className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-left text-xs hover:border-emerald-500 hover:bg-emerald-50 cursor-pointer"
              >
                <div className="font-bold text-emerald-950">可验证理综推理</div>
                <div className="mt-0.5 text-[11px] text-emerald-800">量纲/矩阵配平/遗传 + 原文溯源</div>
              </button>
            </div>
          </div>
        </div>
      </div>
        </div>
      )}
    </div>
  );
};
