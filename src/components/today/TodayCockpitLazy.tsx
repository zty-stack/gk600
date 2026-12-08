import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  Shield,
} from 'lucide-react';
import { ALL_CARDS } from '../../data/curriculum';
import {
  LESSON_SUMMARIES,
  LESSON_SUMMARY_MAP,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  getSprintDayMeta,
} from '../../data/meta';
import { EnergyCheckIn, SubjectKey, WorkbenchState } from '../../types/workbench';
import { getEnergyAdaptedDailyTasks } from '../../utils/energyScheduler';
import {
  RoiMicroQuizQuestion,
  RoiTargetItem,
  getTop5RoiTargets,
} from '../../utils/roiEngine';
import { useDigitalTwin } from '../../hooks/useDigitalTwin';
import { SciText } from '../../utils/sciText';
import { EnergyFlowConsole } from '../EnergyFlowConsole';
import { RoiEnginePanel } from '../RoiEnginePanel';

interface TodayCockpitLazyProps {
  state: WorkbenchState;
  today: string;
  selectedDate: string;
  scheduleMode: 'roi' | 'sequential';
  onChangeDate: (d: string) => void;
  onChangeScheduleMode: (m: 'roi' | 'sequential') => void;
  onToggleTask: (dateStr: string, taskId: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenTwin?: (subj?: SubjectKey) => void;
  onNavigate: (tab: string) => void;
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
}

export const TodayCockpitLazy: React.FC<TodayCockpitLazyProps> = ({
  state,
  today,
  selectedDate,
  scheduleMode,
  onChangeDate,
  onChangeScheduleMode,
  onToggleTask,
  onOpenLesson,
  onOpenTwin,
  onNavigate,
  onUpdateEnergyCheckIn,
  onLogFlowSession,
  onLogAnxietyIntervention,
  onSubmitRoiCalibration,
}) => {
  const [showEnergyConsole, setShowEnergyConsole] = useState(false);
  const [showRoiPanel, setShowRoiPanel] = useState(false);
  const [showTaskStream, setShowTaskStream] = useState(false);
  const [flowShieldActive, setFlowShieldActive] = useState(false);

  const dayMeta = getSprintDayMeta(selectedDate, state.sprint);
  const { adaptation, tasks } = useMemo(
    () => getEnergyAdaptedDailyTasks(selectedDate, state, scheduleMode),
    [selectedDate, state, scheduleMode]
  );

  const twinSnapshot = useDigitalTwin(state);
  const top5Roi = useMemo(() => getTop5RoiTargets(state), [state]);
  const topRoiPick = top5Roi[0];
  const topVuln = twinSnapshot.vulnerabilities[0];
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

  const flowStats = state.flowProtectionStats || {
    protectedSessions: 0,
    protectedMinutes: 0,
    anxietyInterventions: 0,
  };

  const handleToggleFlowShield = () => {
    if (!flowShieldActive) {
      setFlowShieldActive(true);
    } else {
      setFlowShieldActive(false);
      onLogFlowSession?.(adaptation.recommendedBlockMins);
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Energy & Twin Bar */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-700">
          <HeartPulse className="h-4 w-4 text-rose-600 shrink-0" />
          <span className="font-bold text-slate-900">
            {adaptation.regimeTitle.split(' · ')[0]}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono-num">精力档：{adaptation.energyTierLabel || '中'}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono-num">紧张度：{adaptation.anxietyTierLabel || '中'}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono-num text-emerald-800 font-semibold">
            {twinSnapshot.isColdStartObservedOnly
              ? `观察中（累计 ${twinSnapshot.totalAssessedCount}/${twinSnapshot.coldStartThreshold} 题后启用假会警报）`
              : `孪生预测区间 ${twinSnapshot.effectiveBandNow[0]}–${twinSnapshot.effectiveBandNow[1]} 分 · 警报 ${twinSnapshot.vulnerabilities.length} 项`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleFlowShield}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
              flowShieldActive
                ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            <Shield className="h-3.5 w-3.5 text-emerald-700" />
            <span>{flowShieldActive ? '专注护盾开启中' : '专注护盾'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowEnergyConsole((v) => !v)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:border-blue-300 cursor-pointer"
          >
            {showEnergyConsole ? '收起精力调节' : '调睡眠 / 精力 / 紧张'}
          </button>
          <button
            type="button"
            onClick={() => (onOpenTwin ? onOpenTwin() : onNavigate('diag:twin'))}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            孪生雷达
          </button>
        </div>
      </div>

      {showEnergyConsole && (
        <EnergyFlowConsole
          dateStr={selectedDate}
          adaptation={adaptation}
          flowStats={flowStats}
          flowShieldActive={flowShieldActive}
          onUpdateCheckIn={(d, p) => onUpdateEnergyCheckIn?.(d, p)}
          onToggleFlowShield={handleToggleFlowShield}
          onCompleteAnxietyReset={() => onLogAnxietyIntervention?.()}
        />
      )}

      {/* Collapsible ROI Top-5 Leaderboard (collapsed by default) */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-[#FDFBF7]">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900">
              提分性价比 Top 5 推荐
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {topRoiPick
                ? `头号推荐：${topRoiPick.subjName} · ${topRoiPick.questionTypeLabel}（预计 ${topRoiPick.costMins} 分钟 · ${topRoiPick.expectedGainTier || '中'}回报）`
                : '展开查看按考频与耗时动态排序的 Top 5 模块'}
            </p>
          </div>
          <button
            type="button"
            aria-expanded={showRoiPanel}
            onClick={() => setShowRoiPanel((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {showRoiPanel ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>{showRoiPanel ? '收起性价比榜' : '展开 Top 5 榜单'}</span>
          </button>
        </div>
        {showRoiPanel && (
          <div className="border-t border-slate-200">
            <RoiEnginePanel
              state={state}
              onOpenLesson={onOpenLesson}
              onSubmitRoiCalibration={onSubmitRoiCalibration}
              onOpenDiag={() => onNavigate('learn:diag')}
            />
          </div>
        )}
      </div>

      {/* Expandable Full Daily Task Stream */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              今日全科分段计划（第 {dayMeta.dayNumber}/{dayMeta.totalDays} 天 · 已完成 {doneCount}/{tasks.length}）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {topRoiPick
                ? `当前头号高回报模块：${topRoiPick.subjName} · ${topRoiPick.questionTypeLabel}（收益档 ${topRoiPick.expectedGainTier || '中'} · 约 ${topRoiPick.costMins}m）`
                : `待复习到期卡片 ${dueCardsCount} 张 · 已完成讲义 ${Object.keys(state.lessons).length}/${LESSON_SUMMARIES.length}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {topVuln && (
              <span className="text-xs text-rose-700 font-semibold hidden sm:inline">
                薄弱预警：{topVuln.subjName} · {topVuln.chapName}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowTaskStream((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              {showTaskStream ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              <span>{showTaskStream ? '收起明细队列' : '展开全部时段队列'}</span>
            </button>
          </div>
        </div>

        {showTaskStream && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeScheduleMode('roi')}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                    scheduleMode === 'roi' ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  高回报优先
                </button>
                <button
                  type="button"
                  onClick={() => onChangeScheduleMode('sequential')}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                    scheduleMode === 'sequential' ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  按章节顺序
                </button>
              </div>
              <input
                type="date"
                value={selectedDate}
                min={dayMeta.startDate}
                max={dayMeta.examDate}
                onChange={(e) => e.target.value && onChangeDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono-num text-xs text-slate-900"
              />
            </div>

            <div className="space-y-2">
              {tasks.map((t) => {
                const isDone = doneIds.includes(t.id);
                const sk = t.subj as SubjectKey;
                const subInk = t.subj === 'mix' ? '#475569' : SUBJECT_INK[sk];
                const subBg = t.subj === 'mix' ? '#f1f5f9' : SUBJECT_BG[sk];
                const subShort = t.subj === 'mix' ? '复盘' : SUBJECTS[sk].short;
                const les = t.lessonId ? LESSON_SUMMARY_MAP[t.lessonId] : undefined;

                return (
                  <div
                    key={t.id}
                    className={`rounded-lg border p-3.5 transition-colors ${
                      isDone
                        ? 'border-emerald-200 bg-emerald-50/40 opacity-80'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleTask(selectedDate, t.id)}
                        aria-label={`标记完成：${t.name}`}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border cursor-pointer ${
                          isDone
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white hover:border-blue-500'
                        }`}
                      >
                        {isDone && <Check className="h-3.5 w-3.5" />}
                      </button>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className="rounded px-1.5 py-0.5 text-[11px] font-bold"
                            style={{ backgroundColor: subBg, color: subInk }}
                          >
                            {subShort}
                          </span>
                          <span className={`font-semibold ${isDone ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                            <SciText text={les ? `第 ${les.no} 讲 · ${t.name}` : t.name} />
                          </span>
                          <span className="text-[11px] text-amber-800 font-medium">{t.adaptationTag}</span>
                          <span className="ml-auto font-mono-num text-slate-500">
                            {t.time} · {t.dur}m
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          <SciText text={`${t.act} · ${t.desc}`} />
                        </p>
                        {t.lessonId && (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(t.lessonId!)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>进入精讲</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TodayCockpitLazy;
