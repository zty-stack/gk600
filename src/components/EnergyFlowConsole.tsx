import React, { useEffect, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  CheckCircle2,
  HeartPulse,
  Moon,
  Pause,
  Play,
  Shield,
  ShieldAlert,
  Wind,
} from 'lucide-react';
import { MOOD_PRESCRIPTIONS } from '../data/meta';
import {
  EnergyCheckIn,
  EnergyScheduleAdaptation,
  MoodLevel,
} from '../types/workbench';

interface EnergyFlowConsoleProps {
  dateStr: string;
  adaptation: EnergyScheduleAdaptation;
  flowStats: {
    protectedSessions: number;
    protectedMinutes: number;
    anxietyInterventions: number;
  };
  flowShieldActive: boolean;
  onUpdateCheckIn: (dateStr: string, patch: Partial<EnergyCheckIn>) => void;
  onToggleFlowShield: () => void;
  onCompleteAnxietyReset: () => void;
}

const BREATH_PHASES: { label: string; sec: number; cue: string }[] = [
  { label: '鼻腔深吸气 (4s)', sec: 4, cue: '感受腹部缓缓鼓起，肩颈放松下沉' },
  { label: '轻柔屏息 (7s)', sec: 7, cue: '保持安静，不去想试卷、排名与分值' },
  { label: '嘴唇缓慢呼气 (8s)', sec: 8, cue: '像吹凉热茶一样缓缓吐尽紧张感' },
];

export const EnergyFlowConsole: React.FC<EnergyFlowConsoleProps> = ({
  dateStr,
  adaptation,
  flowStats,
  flowShieldActive,
  onUpdateCheckIn,
  onToggleFlowShield,
  onCompleteAnxietyReset,
}) => {
  const { checkIn } = adaptation;

  // Interactive 4-7-8 Breathing Timer
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathPhaseIdx, setBreathPhaseIdx] = useState(0);
  const [breathPhaseLeft, setBreathPhaseLeft] = useState(BREATH_PHASES[0]?.sec ?? 4);
  const [breathCyclesDone, setBreathCyclesDone] = useState(0);
  const [calmChecks, setCalmChecks] = useState<boolean[]>([false, false, false]);

  useEffect(() => {
    if (!breathRunning) return;
    const id = window.setInterval(() => {
      setBreathPhaseLeft((prev) => {
        if (prev > 1) return prev - 1;
        // Move to next phase
        setBreathPhaseIdx((pi) => {
          const nextIdx = (pi + 1) % BREATH_PHASES.length;
          if (nextIdx === 0) {
            setBreathCyclesDone((c) => {
              const nextC = c + 1;
              if (nextC === 3) {
                onCompleteAnxietyReset();
                setBreathRunning(false);
              }
              return nextC;
            });
          }
          setBreathPhaseLeft(BREATH_PHASES[nextIdx]?.sec ?? 4);
          return nextIdx;
        });
        return 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathRunning, onCompleteAnxietyReset]);

  const applyQuickPreset = (
    preset: 'peak' | 'steady' | 'sleep_debt' | 'pre_exam_panic'
  ) => {
    if (preset === 'peak') {
      onUpdateCheckIn(dateStr, {
        sleepHours: 8.0,
        sleepQuality: 5,
        energyLevel: 5,
        anxietyScore: 2,
        mood: 'flow',
      });
    } else if (preset === 'steady') {
      onUpdateCheckIn(dateStr, {
        sleepHours: 7.5,
        sleepQuality: 4,
        energyLevel: 4,
        anxietyScore: 3,
        mood: 'steady',
      });
    } else if (preset === 'sleep_debt') {
      onUpdateCheckIn(dateStr, {
        sleepHours: 5.5,
        sleepQuality: 2,
        energyLevel: 2,
        anxietyScore: 5,
        mood: 'tired',
      });
    } else {
      onUpdateCheckIn(dateStr, {
        sleepHours: 6.0,
        sleepQuality: 2,
        energyLevel: 3,
        anxietyScore: 8,
        mood: 'anxious',
      });
    }
  };

  const regimeColor =
    adaptation.regime === 'peak_flow'
      ? 'border-emerald-200 bg-emerald-50/50 text-emerald-950'
      : adaptation.regime === 'anxiety_deescalate'
        ? 'border-rose-200 bg-rose-50/50 text-rose-950'
        : adaptation.regime === 'fatigue_repair'
          ? 'border-amber-200 bg-amber-50/50 text-amber-950'
          : 'border-blue-200 bg-blue-50/40 text-slate-900';

  const curBreath = BREATH_PHASES[breathPhaseIdx] ??
    BREATH_PHASES[0] ?? { label: '吸气', sec: 4, cue: '保持深慢均匀呼吸' };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <HeartPulse className="h-4 w-4 text-rose-600" />
            <span>从「死完成任务」到「生理精力与心流动态匹配」</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            冲刺期睡眠、脑力电量与考前焦虑是一级调控变量；拖动滑块实时重算今日难度上限、块长切分与稳心防线
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-500 mr-1">快捷生理场景推演：</span>
          {[
            { id: 'peak' as const, label: '睡足心流态' },
            { id: 'steady' as const, label: '常规平稳' },
            { id: 'sleep_debt' as const, label: '熬夜困倦(自动降难)' },
            { id: 'pre_exam_panic' as const, label: '考前焦虑(稳心干预)' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyQuickPreset(p.id)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 hover:border-blue-400 hover:bg-white cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Live Physiological Variables (Left) + Regime & Adaptive Action (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: 4 Physiological & Psychological Variable Controls */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Sleep Hours Slider */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <Moon className="h-3.5 w-3.5 text-indigo-700" />
                  <span>昨晚实际睡眠</span>
                </span>
                <span className="font-mono-num font-bold text-slate-900">
                  {checkIn.sleepHours.toFixed(1)} 小时
                </span>
              </div>
              <input
                type="range"
                min={4.5}
                max={9.5}
                step={0.5}
                value={checkIn.sleepHours}
                onChange={(e) =>
                  onUpdateCheckIn(dateStr, { sleepHours: Number(e.target.value) })
                }
                aria-label="昨晚实际睡眠小时数"
                className="w-full accent-slate-900 cursor-pointer"
              />
              <div className="flex justify-between font-mono-num text-[11px] text-slate-500">
                <span>4.5h 缺觉</span>
                <span>7.5h 标准线</span>
                <span>9.5h 充足</span>
              </div>
            </div>

            {/* Subjective Anxiety Slider */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-700" />
                  <span>考前焦虑紧绷度</span>
                </span>
                <span className="font-mono-num font-bold text-rose-800">
                  {checkIn.anxietyScore} / 10
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={checkIn.anxietyScore}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdateCheckIn(dateStr, {
                    anxietyScore: val,
                    mood: val >= 7 ? 'anxious' : checkIn.mood === 'anxious' ? 'steady' : checkIn.mood,
                  });
                }}
                aria-label="考前焦虑紧绷度"
                className="w-full accent-rose-700 cursor-pointer"
              />
              <div className="flex justify-between font-mono-num text-[11px] text-slate-500">
                <span>0 平静</span>
                <span>5 微紧张</span>
                <span>10 明显干扰</span>
              </div>
            </div>

            {/* Energy Level Selector */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <BatteryCharging className="h-3.5 w-3.5 text-emerald-700" />
                  <span>此刻脑力电量</span>
                </span>
                <span className="font-mono-num font-bold text-slate-900">
                  {checkIn.energyLevel} / 5
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {([1, 2, 3, 4, 5] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateCheckIn(dateStr, { energyLevel: lvl })}
                    className={`rounded py-1.5 font-mono-num text-xs font-bold border cursor-pointer transition-colors ${
                      checkIn.energyLevel === lvl
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Sleep Quality Selector */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <Activity className="h-3.5 w-3.5 text-blue-700" />
                  <span>睡眠深睡质量</span>
                </span>
                <span className="font-mono-num font-bold text-slate-900">
                  {checkIn.sleepQuality} / 5
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {([1, 2, 3, 4, 5] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateCheckIn(dateStr, { sleepQuality: lvl })}
                    className={`rounded py-1.5 font-mono-num text-xs font-bold border cursor-pointer transition-colors ${
                      checkIn.sleepQuality === lvl
                        ? 'border-blue-700 bg-blue-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mood 4-state selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs font-semibold text-slate-600">主观情绪基调：</span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(MOOD_PRESCRIPTIONS) as MoodLevel[]).map((mKey) => {
                const m = MOOD_PRESCRIPTIONS[mKey];
                const active = checkIn.mood === mKey;
                return (
                  <button
                    key={mKey}
                    type="button"
                    onClick={() => onUpdateCheckIn(dateStr, { mood: mKey })}
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? m.badgeCls
                        : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.short}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Real-time Cognitive Bandwidth & Dynamic Difficulty Scheduling Result */}
        <div className={`lg:col-span-6 rounded-xl border p-4 space-y-3.5 ${regimeColor}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold">{adaptation.regimeTitle}</span>
              {adaptation.isPreExamTwoWeekMode && (
                <span className="text-[11px] font-semibold text-indigo-900">
                  · 考前两周减量提频保底
                </span>
              )}
            </div>
            <div className="font-mono-num text-xs font-bold">
              精力档：{adaptation.energyTierLabel || '中'} · 紧张度：{adaptation.anxietyTierLabel || '中'}
            </div>
          </div>

          <p className="text-xs leading-relaxed opacity-90">{adaptation.regimeSummary}</p>

          {(adaptation.behaviorFatigueScore !== undefined ||
            (adaptation.behaviorSignals && adaptation.behaviorSignals.length > 0)) && (
            <div className="rounded-lg border border-black/10 bg-white/80 p-2.5 text-[11px] space-y-1">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span>作答节奏观察</span>
                <span className="font-mono-num">
                  {(adaptation.behaviorFatigueScore ?? 0) >= 55 ? '建议放缓降难' : '节律平稳'}
                </span>
              </div>
              {adaptation.behaviorSignals && adaptation.behaviorSignals.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {adaptation.behaviorSignals.map((sig, idx) => (
                    <span
                      key={idx}
                      className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-0.5 text-[11px] text-slate-700"
                    >
                      {sig}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-slate-500">当前做题停顿与改选节律平稳，无隐性疲劳异常。</div>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 rounded-lg border border-black/10 bg-white/80 p-3 text-center font-mono-num">
            <div>
              <div className="text-[11px] font-sans text-slate-500">难度上限</div>
              <div className="mt-0.5 text-xs font-bold text-slate-900">
                {adaptation.difficultyCeiling === 'hard_allowed'
                  ? '压轴放行'
                  : adaptation.difficultyCeiling === 'medium_steady'
                    ? '中档稳推'
                    : '基础稳心'}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-slate-500">建议单块节拍</div>
              <div className="mt-0.5 text-xs font-bold text-blue-800">
                {adaptation.recommendedBlockMins}m + 休 {adaptation.recommendedBreakMins}m
              </div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-slate-500">今日负荷档位</div>
              <div className="mt-0.5 text-xs font-bold text-slate-900">
                {adaptation.dailyLoadRatioPct >= 95 ? '常规满载' : adaptation.dailyLoadRatioPct >= 75 ? '适度稳推' : '减负保护'}
              </div>
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <div className="font-bold">{adaptation.interventionTitle}</div>
            <ul className="list-disc list-inside space-y-0.5 opacity-90">
              {adaptation.interventionSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Safeguards: Pre-Exam Anxiety Intervention + Flow Shield */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
        {/* Anxiety Breathing Pacer & De-catastrophizing */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Wind className="h-4 w-4 text-blue-700" />
              <span>考前焦虑干预 · 4-7-8 生理降噪呼吸器</span>
            </div>
            <span className="font-mono-num text-[11px] text-slate-500">
              已完成 {breathCyclesDone}/3 轮 · 历史累计干预 {flowStats.anxietyInterventions} 次
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5">
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-900">
                {breathRunning
                  ? `${curBreath.label} · 倒计时 ${breathPhaseLeft}s`
                  : '考前心跳加速或走神时，先用 60 秒深慢呼吸平稳专注'}
              </div>
              <p className="text-[11px] text-slate-600">{curBreath.cue}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (!breathRunning && breathCyclesDone >= 3) {
                    setBreathCyclesDone(0);
                    setBreathPhaseIdx(0);
                    setBreathPhaseLeft(BREATH_PHASES[0]?.sec ?? 4);
                  }
                  setBreathRunning((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                {breathRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{breathRunning ? '暂停呼吸' : '开始 4-7-8 降噪'}</span>
              </button>
              <button
                type="button"
                onClick={onCompleteAnxietyReset}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer whitespace-nowrap"
              >
                完成脱敏打卡
              </button>
            </div>
          </div>

          {/* 3-line Cognitive Reframing Checklist */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            {[
              '难易对我来说是绝对相对的：我卡壳时别人也在卡壳，守住会做的题就是赢。',
              '高分靠的是「把确定分零失误拿全」，跳过一道题不丢人，死磕才会崩盘。',
              '我的价值不受某次模拟分起伏定义，每一次错因定位都在让高考确定性上升。',
            ].map((txt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() =>
                  setCalmChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                }
                className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer flex items-start gap-2 ${
                  calmChecks[idx]
                    ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                }`}
              >
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                    calmChecks[idx] ? 'text-emerald-700' : 'text-slate-300'
                  }`}
                />
                <span>{txt}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Flow Shield Guard */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Shield className="h-4 w-4 text-emerald-700" />
                <span>心流保护盾 (Flow Shield)</span>
              </div>
              <span className="font-mono-num text-[11px] font-semibold text-emerald-800">
                {flowShieldActive ? '护盾开启中' : '未激活'}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              当精力充足处于「高专注窗口」时开启护盾：自动折叠次要报表、锁定单块无打扰专注节奏，并把受保护的深度心流分钟数计入档案。
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-3 flex items-center justify-between text-xs font-mono-num">
            <div>
              <div className="text-[11px] font-sans text-slate-500">已受保护专注时段</div>
              <div className="font-bold text-slate-900">
                {flowStats.protectedSessions} 次 · {flowStats.protectedMinutes} 分钟
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleFlowShield}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                flowShieldActive
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {flowShieldActive ? '结束本次心流保护' : '开启心流保护专注'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
