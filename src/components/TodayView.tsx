import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Flame,
  HeartPulse,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import {
  ALL_CARDS,
  ALL_CHAPTERS,
  LESSONS,
  MOOD_PRESCRIPTIONS,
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
  getTasksForDate,
  rankedChapters,
  stageTargetTotalScore,
  targetTotalScore,
  todayIso,
} from '../data/curriculum';
import { DailyFocusChainResult, fetchDailyFocus } from '../services/aiService';
import { MoodLevel, SubjectKey, WorkbenchState } from '../types/workbench';
import { DailyFocusFlowchart } from './DailyFocusFlowchart';

interface TodayViewProps {
  state: WorkbenchState;
  onToggleTask: (dateStr: string, taskId: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onLogPomo: (dateStr: string, minutes: number) => void;
  onSetMood?: (dateStr: string, mood: MoodLevel) => void;
  onNavigate: (tab: string) => void;
  onReviewMistake?: (mistakeId: string, mastered: boolean) => void;
}

const DAILY_FOCUS_CACHE_KEY = 'gk750_daily_focus_cache_v1';

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  onToggleTask,
  onOpenLesson,
  onLogPomo,
  onSetMood,
  onNavigate,
  onReviewMistake,
}) => {
  const today = todayIso();
  const [selectedDate, setSelectedDate] = useState(
    today < SPRINT_START ? SPRINT_START : today > SPRINT_END ? SPRINT_END : today
  );
  const leftDays = Math.max(0, diffDays(today, SPRINT_END));
  const elapsedDays = clamp(diffDays(SPRINT_START, today), 0, SPRINT_TOTAL_DAYS);
  const selectedDayMeta = getSprintDayMeta(selectedDate);
  const curMood: MoodLevel = state.moodByDate?.[selectedDate] || 'steady';
  const moodInfo = MOOD_PRESCRIPTIONS[curMood];

  const nowScore = actualTotalScore(state);
  const baseScore = baseTotalScore(state);
  const stageTgtScore = stageTargetTotalScore(state);
  const tgtScore = targetTotalScore(state);
  const estScore = estTotalScore(state);
  const pct = clamp(((estScore - baseScore) / Math.max(1, tgtScore - baseScore)) * 100, 0, 100);

  const tasks = getTasksForDate(selectedDate, state);
  const doneIds = state.done[selectedDate] || [];
  const doneCount = tasks.filter((t) => doneIds.includes(t.id)).length;

  const dueCardsCount = ALL_CARDS.filter((_, i) => {
    const st = state.cardState[String(i)];
    return !st || st.due <= today;
  }).length;

  const dueWrongsCount = state.wrongs.filter((w) => !w.mastered && w.nextReviewAt <= today).length;

  const topWeak = rankedChapters(state).filter((x) => x.mastery < 1).slice(0, 6);
  const nextLesson = LESSONS.find((l) => !state.lessons[l.id]) || LESSONS[0];
  const nextChain = SUBJECTS[nextLesson.chain];

  const [dailyFocus, setDailyFocus] = useState<DailyFocusChainResult | null>(null);
  const [focusLoading, setFocusLoading] = useState(false);
  const [focusError, setFocusError] = useState<string | null>(null);
  const [completedFocusIds, setCompletedFocusIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(`gk750_daily_focus_done_${today}`);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const focusReqSeqRef = useRef(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const loadedFingerprintRef = useRef<string | null>(null);

  const wrongsFingerprint = useMemo(
    () =>
      `${today}::${state.wrongs
        .map((w) => `${w.id}:${w.mastered ? 1 : 0}:${w.nextReviewAt}:${w.reviewCount}`)
        .join('|')}`,
    [today, state.wrongs]
  );

  const generateDailyFocus = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh && loadedFingerprintRef.current === wrongsFingerprint) {
        return;
      }
      const reqId = ++focusReqSeqRef.current;
      if (!forceRefresh) {
        try {
          const cachedRaw = window.localStorage.getItem(DAILY_FOCUS_CACHE_KEY);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as {
              fingerprint?: string;
              result?: DailyFocusChainResult;
            };
            if (
              cached.fingerprint === wrongsFingerprint &&
              cached.result &&
              Array.isArray(cached.result.nodes) &&
              cached.result.nodes.length >= 3
            ) {
              loadedFingerprintRef.current = wrongsFingerprint;
              setDailyFocus(cached.result);
              setFocusError(null);
              return;
            }
          }
        } catch {
          // ignore malformed local cache
        }
      }

      setFocusLoading(true);
      setFocusError(null);

      try {
        const curState = stateRef.current;
        // Sort wrongs so unmastered + overdue/earliest nextReviewAt items are prioritized
        const prioritizedWrongs = [...curState.wrongs]
          .sort((a, b) => {
            if (a.mastered !== b.mastered) return a.mastered ? 1 : -1;
            if (a.nextReviewAt !== b.nextReviewAt) {
              return a.nextReviewAt < b.nextReviewAt ? -1 : 1;
            }
            return b.reviewCount - a.reviewCount;
          })
          .slice(0, 45)
          .map((w) => ({
            id: w.id,
            subj: w.subj,
            chapId: w.chapId,
            lessonId: w.lessonId,
            source: w.source,
            trap: w.trap,
            nextReviewAt: w.nextReviewAt,
            mastered: w.mastered,
            reviewCount: w.reviewCount,
            q: w.q.slice(0, 180),
          }));

        const lessonCatalog = LESSONS.map((l) => ({
          id: l.id,
          no: l.no,
          chain: l.chain,
          title: l.title,
          links: l.links.map((lk) => lk.id),
        }));

        const weakChapters = rankedChapters(curState)
          .filter((x) => x.mastery < 1)
          .slice(0, 10)
          .map((x) => ({
            chapId: x.chapter.id,
            subj: x.chapter.subj,
            name: x.chapter.name.replace(/^[^·]*·\s*/, ''),
            masteryPct: Math.round(x.mastery * 100),
            weight: x.chapter.w,
          }));

        const result = await fetchDailyFocus({
          today,
          wrongs: prioritizedWrongs,
          lessonCatalog,
          weakChapters,
        });

        if (reqId !== focusReqSeqRef.current) return;
        loadedFingerprintRef.current = wrongsFingerprint;
        setDailyFocus(result);
        try {
          window.localStorage.setItem(
            DAILY_FOCUS_CACHE_KEY,
            JSON.stringify({ fingerprint: wrongsFingerprint, result })
          );
        } catch {
          // ignore storage quota errors
        }
      } catch (err) {
        if (reqId !== focusReqSeqRef.current) return;
        setFocusError(err instanceof Error ? err.message : '调用 Gemini 生成今日突破链失败');
      } finally {
        if (reqId === focusReqSeqRef.current) {
          setFocusLoading(false);
        }
      }
    },
    [today, wrongsFingerprint]
  );

  useEffect(() => {
    void generateDailyFocus(false);
  }, [generateDailyFocus]);

  const handleToggleFocusNode = (nodeId: string) => {
    setCompletedFocusIds((prev) => {
      const next = prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId];
      try {
        window.localStorage.setItem(`gk750_daily_focus_done_${today}`, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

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

  const ringRadius = 52;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - pct / 100);

  return (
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

      {/* Emotion & Energy Rhythm Adaptive Bar */}
      <div className={`rounded-xl border p-4 shadow-xs space-y-3 ${moodInfo.cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <HeartPulse className="h-4 w-4 text-rose-600 shrink-0" />
            <span className="font-bold text-slate-900">
              第 {selectedDayMeta.dayNumber}/25 天 · {selectedDayMeta.wave.moodForecast}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                selectedDayMeta.isRecoveryDay
                  ? 'border-emerald-300 bg-emerald-100/80 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {selectedDayMeta.isRecoveryDay ? '4+1 情绪缓冲日（自动减负 35%）' : `认知负荷 ${selectedDayMeta.wave.loadPct}% · 推进日`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(MOOD_PRESCRIPTIONS) as MoodLevel[]).map((mKey) => {
              const m = MOOD_PRESCRIPTIONS[mKey];
              const active = curMood === mKey;
              return (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => onSetMood?.(selectedDate, mKey)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer touch-manipulation ${
                    active
                      ? m.badgeCls
                      : 'border-slate-200 bg-white/90 text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {m.short}
                </button>
              );
            })}
          </div>
        </div>
        <div className="rounded-lg border border-white/80 bg-white/80 px-3 py-2 text-xs text-slate-700 leading-relaxed flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>
            <b className="text-slate-900">情绪节律处方：</b>
            {moodInfo.prescription}
          </span>
          <span className="shrink-0 font-mono-num text-[11px] font-semibold text-blue-700">
            {moodInfo.taskTip}
          </span>
        </div>
      </div>

      {/* Gemini Daily Focus Interactive Knowledge Chain Flowchart */}
      <DailyFocusFlowchart
        today={today}
        data={dailyFocus}
        loading={focusLoading}
        error={focusError}
        wrongs={state.wrongs}
        completedNodeIds={completedFocusIds}
        onToggleNodeComplete={handleToggleFocusNode}
        onRegenerate={() => void generateDailyFocus(true)}
        onOpenLesson={onOpenLesson}
        onNavigate={onNavigate}
        onReviewMistake={onReviewMistake}
      />

      {/* Main 2-col Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">今日作战任务链</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedDayMeta.isRecoveryDay || curMood === 'tired' || curMood === 'anxious'
                  ? '已依据今日情绪/恢复日自动降载，保留核心稳心块与傍晚有氧修复'
                  : '已按 90 分钟超昼夜节律 + 四川教材节次排班，含傍晚运动与 22:30 睡眠保护'}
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
                        <span className={`text-sm font-semibold ${isDone ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                          {t.name}
                        </span>
                        <span className="ml-auto font-mono-num text-xs text-slate-500">
                          {t.time}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {t.act} · {t.desc}
                      </p>
                      {t.tbHint && (
                        <p className="mt-1 text-[11px] text-slate-500">{t.tbHint}</p>
                      )}
                      {t.lessonId && (
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={() => onOpenLesson(t.lessonId!)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>直达第 {t.lessonNo} 讲精讲 + 内部脉络解剖 + AI 批改</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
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
              <span className="font-bold">下一节主讲推荐</span>
              <span className="font-mono-num font-semibold">第 {nextLesson.no} 讲 · {nextChain.name}</span>
            </div>
            <h3 className="mt-2 text-base font-bold text-slate-900">{nextLesson.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{nextLesson.sub}</p>
            <button
              type="button"
              onClick={() => onOpenLesson(nextLesson.id)}
              className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <span>开始精讲（约 {nextLesson.mins} 分钟）</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-amber-600" /> 最高性价比提分靶点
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
              {topWeak.map((item, idx) => (
                <div
                  key={item.chapter.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-amber-700">
                        0{idx + 1}
                      </span>
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {item.chapter.name.replace(/^[^·]*·\s*/, '')}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {SUBJECTS[item.chapter.subj].name} · 真题权 {item.chapter.w} · 掌握{' '}
                      {Math.round(item.mastery * 100)}%
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-num text-xs font-bold text-cyan-700">
                    {item.idx.toFixed(1)}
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
                <div className="mt-0.5 text-[11px] text-slate-500">含 AI 靶向出题</div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cards')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs hover:border-blue-400 hover:bg-white cursor-pointer"
              >
                <div className="font-bold text-slate-900">记忆卡 & 错题</div>
                <div className="mt-0.5 text-[11px] text-slate-500">全 {ALL_CHAPTERS.length} 章 100% 覆盖</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
