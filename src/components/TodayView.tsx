import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import {
  LESSON_SUMMARIES,
  LESSON_SUMMARY_MAP,
  MOOD_PRESCRIPTIONS,
  SUBJECTS,
  actualTotalScore,
  addDays,
  baseTotalScore,
  clamp,
  diffDays,
  estTotalScore,
  getSprintDayMeta,
  getTasksForDate,
  stageTargetTotalScore,
  targetTotalScore,
} from '../data/meta';
import { EnergyCheckIn, MoodLevel, SubjectKey, WorkbenchState } from '../types/workbench';
import { getMainlineNextLesson, getMainlineSubjectProgress } from '../utils/mainline';
import type { RoiMicroQuizQuestion, RoiTargetItem } from '../utils/roiEngine';
import { SciText } from '../utils/sciText';
import { CalibrationPromptStrip } from './CalibrationFlow';

const TodayCockpitLazy = React.lazy(() =>
  import('./today/TodayCockpitLazy').then((m) => ({ default: m.TodayCockpitLazy }))
);

interface TodayViewProps {
  state: WorkbenchState;
  today: string;
  onToggleTask: (dateStr: string, taskId: string) => void;
  onLogPomo: (dateStr: string, minutes: number) => void;
  onOpenLesson: (lessonId: string | null) => void;
  onOpenSyllabus: (subj: SubjectKey) => void;
  onOpenTwin?: (subj?: SubjectKey) => void;
  onNavigate: (tab: string) => void;
  onSetMood?: (dateStr: string, mood: MoodLevel) => void;
  onUpdateEnergyCheckIn?: (dateStr: string, patch: Partial<EnergyCheckIn>) => void;
  onLogFlowSession?: (minutes: number) => void;
  onLogAnxietyIntervention?: () => void;
  onSubmitRoiCalibration?: (payload: {
    target: RoiTargetItem;
    quizTotal: number;
    quizCorrect: number;
    elapsedMins: number;
    missedItems?: { question: RoiMicroQuizQuestion; pickedIdx: number }[];
  }) => void;
  onOpenCalibration: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  today,
  onToggleTask,
  onLogPomo,
  onOpenLesson,
  onOpenTwin,
  onNavigate,
  onSetMood,
  onUpdateEnergyCheckIn,
  onLogFlowSession,
  onLogAnxietyIntervention,
  onSubmitRoiCalibration,
  onOpenCalibration,
}) => {
  const sprintStart = state.sprint?.startDate || today;
  const sprintExam = state.sprint?.examDate || '2026-06-07';

  const [selectedDate, setSelectedDate] = useState(
    today < sprintStart ? sprintStart : today > sprintExam ? sprintExam : today
  );
  const [scheduleMode, setScheduleMode] = useState<'roi' | 'sequential'>('roi');

  const dayMeta = getSprintDayMeta(selectedDate, state.sprint);
  const leftDays = Math.max(0, diffDays(today, sprintExam));

  const nowScore = actualTotalScore(state);
  const baseScore = baseTotalScore(state);
  const stageTgtScore = stageTargetTotalScore(state);
  const tgtScore = targetTotalScore(state);
  const estScore = Math.round(estTotalScore(state));

  const tasks = useMemo(
    () => getTasksForDate(selectedDate, state, scheduleMode),
    [selectedDate, state, scheduleMode]
  );

  const doneIds = useMemo(() => state.done[selectedDate] || [], [state.done, selectedDate]);
  const doneCount = tasks.filter((t) => doneIds.includes(t.id)).length;
  const nextPendingTask = useMemo(
    () => tasks.find((t) => !doneIds.includes(t.id)) || tasks[0],
    [tasks, doneIds]
  );

  const fallbackLesson = useMemo(() => {
    const id = nextPendingTask?.lessonId;
    if (id && LESSON_SUMMARY_MAP[id]) return LESSON_SUMMARY_MAP[id];
    return LESSON_SUMMARIES.find((l) => !state.lessons[l.id]) || LESSON_SUMMARIES[0];
  }, [nextPendingTask, state.lessons]);

  const mainlineNext = useMemo(
    () => getMainlineNextLesson(state, LESSON_SUMMARIES),
    [state]
  );
  const mainlineProgress = useMemo(
    () => getMainlineSubjectProgress(state, LESSON_SUMMARIES),
    [state]
  );
  const completedLessonsCount = useMemo(
    () => Object.values(state.lessons || {}).filter(Boolean).length,
    [state.lessons]
  );
  const mainlineIndex = Math.min(
    LESSON_SUMMARIES.length,
    completedLessonsCount + (mainlineNext && !state.lessons[mainlineNext.id] ? 1 : 0)
  );
  const estFinishDate = useMemo(() => {
    const remaining = Math.max(0, LESSON_SUMMARIES.length - completedLessonsCount);
    return addDays(today, Math.ceil(remaining / 3));
  }, [completedLessonsCount, today]);
  const mainlineSubjProg = mainlineNext ? mainlineProgress[mainlineNext.chain] : undefined;

  const dueWrongsCount = useMemo(
    () => state.wrongs.filter((w) => !w.mastered && w.nextReviewAt <= today).length,
    [state.wrongs, today]
  );
  const dueRecordedCards = useMemo(
    () => Object.values(state.cardState || {}).filter((cs) => cs.due <= today).length,
    [state.cardState, today]
  );

  // Single unified focus timer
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
  const curMood: MoodLevel = state.moodByDate?.[selectedDate] || 'steady';
  const progressPct = clamp(
    ((estScore - baseScore) / Math.max(1, tgtScore - baseScore)) * 100,
    0,
    100
  );

  const isCalibrated = Boolean(state.calibration?.calibrated);

  return (
    <div className="space-y-5">
      {!isCalibrated && (
        <CalibrationPromptStrip onOpen={onOpenCalibration} />
      )}

      {mainlineNext && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="text-sm font-bold text-slate-900 truncate">
              今日主线：第 {mainlineNext.no} 讲 · <SciText text={mainlineNext.title} />
              <span className="ml-1.5 font-mono-num text-xs font-semibold text-blue-700">
                （{mainlineIndex}/{LESSON_SUMMARIES.length}）
              </span>
            </div>
            <div className="text-xs text-slate-500 font-mono-num">
              预计 {estFinishDate} 完成全部讲义
              {mainlineSubjProg && (
                <>
                  {' '}· {SUBJECTS[mainlineNext.chain].name}进度 {mainlineSubjProg.completed}/{mainlineSubjProg.total}
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenLesson(mainlineNext.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            <span>开始这一讲</span>
          </button>
        </div>
      )}

      {/* Primary Hero Anchor */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900">今日唯一推进焦点</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            {isCalibrated ? (
              <>
                <span className="font-mono-num">
                  实测 <strong className="text-slate-900">{nowScore}</strong> 分
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono-num text-blue-700 font-semibold">
                  阶段 {stageTgtScore} / 总目标 {tgtScore} 分
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono-num text-slate-500">
                  清单推算 {estScore} 分（{Math.round(progressPct)}%）
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-2 text-slate-600">
                <span>完成开场校准后显示（约 1 分钟）</span>
                <button
                  type="button"
                  onClick={onOpenCalibration}
                  className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                >
                  去校准
                </button>
              </span>
            )}
          </div>
          <span className="font-mono-num text-slate-500">
            距目标日 D-{leftDays} · 第 {dayMeta.dayNumber}/{dayMeta.totalDays} 天 · 今日完成 {doneCount}/{tasks.length}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-blue-700">
                {nextPendingTask?.subj && nextPendingTask.subj !== 'mix'
                  ? `${SUBJECTS[nextPendingTask.subj].name} · ${nextPendingTask.time}`
                  : fallbackLesson
                  ? `${SUBJECTS[fallbackLesson.chain].name} · 第 ${fallbackLesson.no} 讲`
                  : '核心主线任务'}
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                <SciText
                  text={
                    nextPendingTask
                      ? nextPendingTask.name
                      : fallbackLesson
                      ? `第 ${fallbackLesson.no} 讲 · ${fallbackLesson.title}`
                      : '完成今日复习清单'
                  }
                />
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                <SciText
                  text={
                    nextPendingTask
                      ? `${nextPendingTask.act} · ${nextPendingTask.desc}`
                      : fallbackLesson?.sub || ''
                  }
                />
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const targetDur = nextPendingTask?.dur || 25;
                  setTimerPreset(clamp(targetDur, 15, 50));
                  setRunning(true);
                  const lessonId = nextPendingTask?.lessonId || fallbackLesson?.id || null;
                  if (nextPendingTask?.subj === 'mix') {
                    onNavigate('review:cards');
                  } else {
                    onOpenLesson(lessonId);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" />
                <span>
                  {nextPendingTask?.subj === 'mix'
                    ? `进入卡片与错题复习（待复习错题 ${dueWrongsCount}）`
                    : `立即开始这 1 步（${nextPendingTask?.dur || 25}m）`}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              {nextPendingTask && (
                <button
                  type="button"
                  onClick={() => onToggleTask(selectedDate, nextPendingTask.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  <span>标记本步已完成</span>
                </button>
              )}
            </div>
          </div>

          {/* Single Focus Timer & Mood Switcher */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-[#F8F6F1] p-4 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <Timer className="h-3.5 w-3.5 text-blue-700" />
                <span>专注计时</span>
              </span>
              <div className="flex items-center gap-1">
                {[25, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTimerPreset(m)}
                    className={`rounded px-2 py-0.5 text-xs font-mono-num cursor-pointer ${
                      pomoMins === m
                        ? 'bg-slate-900 text-white font-semibold'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="font-mono-num text-3xl font-bold tracking-wider text-slate-900">
                {mm}:{ss}
              </span>
              <span className="font-mono-num text-xs text-slate-500">
                今日 {todayPomoCount} 块 · 到期卡 {dueRecordedCards}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{running ? '暂停' : '开始专注'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTimerPreset(pomoMins)}
                aria-label="重置计时器"
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-1.5">
              {(Object.keys(MOOD_PRESCRIPTIONS) as MoodLevel[]).map((mKey) => (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => {
                    onSetMood?.(selectedDate, mKey);
                    onUpdateEnergyCheckIn?.(selectedDate, { mood: mKey });
                  }}
                  className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                    curMood === mKey
                      ? MOOD_PRESCRIPTIONS[mKey].badgeCls
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {MOOD_PRESCRIPTIONS[mKey].short}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Lazy-Loaded ROI Leaderboard, Digital Twin Radar, Energy Console & Daily Queue */}
      <Suspense
        fallback={
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            正在加载提分性价比榜与学情排班面板…
          </div>
        }
      >
        <TodayCockpitLazy
          state={state}
          today={today}
          selectedDate={selectedDate}
          scheduleMode={scheduleMode}
          onChangeDate={setSelectedDate}
          onChangeScheduleMode={setScheduleMode}
          onToggleTask={onToggleTask}
          onOpenLesson={onOpenLesson}
          onOpenTwin={onOpenTwin}
          onNavigate={onNavigate}
          onUpdateEnergyCheckIn={onUpdateEnergyCheckIn}
          onLogFlowSession={onLogFlowSession}
          onLogAnxietyIntervention={onLogAnxietyIntervention}
          onSubmitRoiCalibration={onSubmitRoiCalibration}
        />
      </Suspense>
    </div>
  );
};
