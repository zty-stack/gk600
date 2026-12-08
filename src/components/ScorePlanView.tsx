import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, ChevronUp, HeartPulse, Plus } from 'lucide-react';
import {
  EMOTION_WAVE_25,
  PHASES,
  SICHUAN_VERIFIED_SPECS,
  STAGE_TARGET_600,
  SUBJECTS,
  SUBJECT_INK,
  SUBJECT_ORDER,
  TIMETABLE,
  actualTotalScore,
  addDays,
  clamp,
  getSprintDayMeta,
  parseIsoDate,
  stageTargetTotalScore,
  targetTotalScore,
  todayIso,
} from '../data/meta';
import { DISTILLED_METHODOLOGIES } from '../data/eliteSchoolResources';
import { useDigitalTwin } from '../hooks/useDigitalTwin';
import { MockExamRecord, SubjectKey, WorkbenchState } from '../types/workbench';
import { SciText } from '../utils/sciText';

interface ScorePlanViewProps {
  state: WorkbenchState;
  onAddExam: (exam: MockExamRecord) => void;
  onOpenLesson?: (lessonId: string | null) => void;
  onOpenTwin?: (subj?: SubjectKey) => void;
  onOpenStrategy?: () => void;
  onOpenCalibration?: () => void;
}

function formatMd(iso: string): string {
  const [, mm, dd] = iso.split('-');
  return `${Number(mm)}/${Number(dd)}`;
}

export const ScorePlanView: React.FC<ScorePlanViewProps> = ({
  state,
  onAddExam,
  onOpenLesson,
  onOpenTwin,
  onOpenStrategy,
  onOpenCalibration,
}) => {
  const twin = useDigitalTwin(state);
  const sprintMeta = useMemo(() => getSprintDayMeta(todayIso(), state.sprint), [state.sprint]);
  const [name, setName] = useState('');
  const [date, setDate] = useState(todayIso());
  const [scores, setScores] = useState<Record<SubjectKey, number>>({ ...state.base });
  const [showPlanExtras, setShowPlanExtras] = useState(false);
  const [activeMethodId, setActiveMethodId] = useState<string>(
    DISTILLED_METHODOLOGIES[0]?.id || ''
  );

  const isCalibrated = Boolean(state.calibration?.calibrated);
  const nowTotal = actualTotalScore(state);
  const stageTotal = stageTargetTotalScore(state);
  const tgtTotal = targetTotalScore(state);

  const points: { x: string; y: number; label: string }[] = useMemo(
    () => [
      {
        x: sprintMeta.startDate,
        y: SUBJECT_ORDER.reduce((a, k) => a + (Number(state.base[k]) || 0), 0),
        label: '基线',
      },
      ...state.exams.map((ex) => ({
        x: ex.date,
        y: SUBJECT_ORDER.reduce((a, k) => a + (Number(ex.scores[k]) || 0), 0),
        label: ex.name,
      })),
    ],
    [sprintMeta.startDate, state.base, state.exams]
  );

  const chartTicks = useMemo(() => {
    const span = sprintMeta.totalDays;
    return [0, Math.round(span * 0.32), Math.round(span * 0.72), span].map((offset) => {
      const d = addDays(sprintMeta.startDate, offset);
      return { d, lb: formatMd(d) };
    });
  }, [sprintMeta.startDate, sprintMeta.totalDays]);

  // SVG Chart geometry
  const W = 640;
  const H = 220;
  const L = 46;
  const R = 24;
  const T = 20;
  const B = 32;
  const x0 = parseIsoDate(sprintMeta.startDate).getTime();
  const x1 = parseIsoDate(sprintMeta.examDate).getTime();
  const px = (d: string) =>
    L + ((clamp(parseIsoDate(d).getTime(), x0, x1) - x0) / Math.max(1, x1 - x0)) * (W - L - R);
  const py = (v: number) => T + (1 - (clamp(v, 400, 760) - 400) / (760 - 400)) * (H - T - B);

  const polylinePts = points.map((p) => `${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(' ');

  const handleSubmitExam = (e: React.FormEvent) => {
    e.preventDefault();
    onAddExam({
      id: `ex-${Date.now()}`,
      name: name.trim() || `模考 ${state.exams.length + 1}`,
      date,
      scores: { ...scores },
    });
    setName('');
  };

  return (
    <div className="space-y-6">
      {/* Score Trajectory & Mock Exam Logger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">总计划 {tgtTotal} 分（阶段 {stageTotal} 分）轨迹推演</h2>
              {isCalibrated ? (
                <p className="text-xs text-slate-500 tabular-nums">
                  当前实测 {nowTotal} 分 → 阶段计划 {stageTotal} 分（{formatMd(sprintMeta.examDate)} 验收） → 总计划 {tgtTotal} 分
                </p>
              ) : (
                <p className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-2">
                  <span>完成开场校准后显示（约 1 分钟）</span>
                  {onOpenCalibration && (
                    <button
                      type="button"
                      onClick={onOpenCalibration}
                      className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                    >
                      去校准
                    </button>
                  )}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="text-amber-700 tabular-nums">虚线 · {stageTotal} 阶段线</span>
              <span className="text-blue-700 tabular-nums">虚线 · {tgtTotal} 总目标</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
              {[420, 480, 540, 600, 680, 750].map((v) => {
                const isStage = v === 600;
                const isFull = v === 750;
                return (
                  <g key={v}>
                    <line
                      x1={L}
                      y1={py(v)}
                      x2={W - R}
                      y2={py(v)}
                      stroke={isFull ? '#1d4ed8' : isStage ? '#d97706' : '#e2e8f0'}
                      strokeDasharray={isFull || isStage ? '6 4' : undefined}
                    />
                    <text
                      x={10}
                      y={py(v) + 4}
                      fill={isFull ? '#1d4ed8' : isStage ? '#b45309' : '#64748b'}
                      fontSize="11"
                      fontWeight={isFull || isStage ? '700' : '500'}
                    >
                      {v}
                    </text>
                  </g>
                );
              })}
              <polyline
                points={polylinePts}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {points.map((p, idx) => (
                <g key={idx}>
                  <circle cx={px(p.x)} cy={py(p.y)} r="4.5" fill="#ffffff" stroke="#2563eb" strokeWidth="2.2" />
                  <text x={px(p.x)} y={py(p.y) - 9} textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700">
                    {p.y}
                  </text>
                </g>
              ))}
              {chartTicks.map((t, i) => (
                <text key={`${t.d}-${i}`} x={px(t.d)} y={H - 10} textAnchor="middle" fill="#64748b" fontSize="11">
                  {t.lb}
                </text>
              ))}
            </svg>
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-slate-700">
              <b className="text-emerald-900">数字孪生 7 天区间预测：</b>
              排雷+ROI 预测区间{' '}
              <b className="font-mono-num tabular-nums text-emerald-800">
                {twin.forecastDay7CorrectedBand[0]}–{twin.forecastDay7CorrectedBand[1]} 分
              </b>{' '}
              vs 放任假会区间{' '}
              <b className="font-mono-num tabular-nums text-slate-700">
                {twin.forecastDay7UncorrectedBand[0]}–{twin.forecastDay7UncorrectedBand[1]} 分
              </b>
              （区间净优势 <b className="font-mono-num tabular-nums text-emerald-700">+{twin.netDelta7Day.toFixed(1)} 分</b> · 波动带 ±<span className="font-mono-num tabular-nums">{twin.examSwingAmplitude}</span> 分）
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {onOpenTwin && (
                <button
                  type="button"
                  onClick={() => onOpenTwin()}
                  className="font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  打开数字孪生双曲线与漏洞雷达 →
                </button>
              )}
              {onOpenLesson && (
                <button
                  type="button"
                  onClick={() => onOpenLesson(null)}
                  className="font-semibold text-slate-700 hover:text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  回到知识图谱定位薄弱讲次 →
                </button>
              )}
            </div>
          </div>

          {/* 6 subject bars */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            {SUBJECT_ORDER.map((sk) => {
              const s = SUBJECTS[sk];
              const ink = SUBJECT_INK[sk];
              const latestExam = state.exams[state.exams.length - 1];
              const latest = latestExam ? latestExam.scores[sk] : state.base[sk];
              const stg = (state.stageTarget || STAGE_TARGET_600)[sk];
              const tgt = state.target[sk];
              const pct = clamp((latest / Math.max(1, tgt)) * 100, 0, 100);
              const stagePct = clamp((stg / Math.max(1, tgt)) * 100, 0, 100);
              return (
                <div key={sk} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold" style={{ color: ink }}>
                      {s.name}
                    </span>
                    <span className="font-mono-num tabular-nums font-bold text-slate-900">
                      {latest} / {stg} → {tgt}
                    </span>
                  </div>
                  <div className="relative mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full"
                      style={{ width: `${pct}%`, backgroundColor: ink }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-amber-600"
                      style={{ left: `${stagePct}%` }}
                      title={`阶段计划 ${stg} 分`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Log Mock Exam */}
        <form
          onSubmit={handleSubmitExam}
          className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
        >
          <div>
            <h3 className="text-base font-bold text-slate-900">录入周测 / 模考成绩</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              每周日按高考时间做一套完整卷，录入后自动更新上方提分曲线
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="font-medium text-slate-600">
              测试名称
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例：周测模考"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-slate-900"
              />
            </label>
            <label className="font-medium text-slate-600">
              日期
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono-num tabular-nums text-slate-900"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            {SUBJECT_ORDER.map((sk) => (
              <label key={sk} className="font-medium text-slate-600">
                {SUBJECTS[sk].name}
                <input
                  type="number"
                  min={0}
                  max={SUBJECTS[sk].full}
                  value={scores[sk]}
                  onChange={(e) =>
                    setScores((p) => ({
                      ...p,
                      [sk]: clamp(Number(e.target.value) || 0, 0, SUBJECTS[sk].full),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num tabular-nums font-bold text-slate-900"
                />
              </label>
            ))}
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="tabular-nums">记录本次模考成绩（总分 {SUBJECT_ORDER.reduce((a, k) => a + (scores[k] || 0), 0)}）</span>
          </button>
        </form>
      </div>

      {/* Verified Sichuan Specs + Exam Strategy Link */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">
            四川新高考 3+1+2 物化生 · 教材版本与卷型对照表
          </h3>
          {onOpenStrategy && (
            <button
              type="button"
              onClick={onOpenStrategy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <span>查看考场策略</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">科目</th>
                <th className="py-2 pr-3">试卷来源</th>
                <th className="py-2 pr-3">四川使用教材</th>
                <th className="py-2 pr-3">计分与时长</th>
                <th className="py-2">结构拆解</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {SICHUAN_VERIFIED_SPECS.map((row) => (
                <tr key={row.subj}>
                  <td className="py-2.5 pr-3 font-bold text-slate-900 whitespace-nowrap">{row.subj}</td>
                  <td className="py-2.5 pr-3">{row.paper}</td>
                  <td className="py-2.5 pr-3 font-semibold text-blue-700">{row.book}</td>
                  <td className="py-2.5 pr-3 whitespace-nowrap font-mono-num tabular-nums">{row.mode}</td>
                  <td className="py-2.5 text-slate-600">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collapsible Secondary Planning Details (Timetable / Wave / Phases / Methodologies) */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-[#FDFBF7]">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              作息表、冲刺节奏与备考方法论（按需展开）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              包含 {sprintMeta.totalDays} 天认知负荷节律图、阶段里程碑、每日健康作息表与高效方法论提纯库
            </p>
          </div>
          <button
            type="button"
            aria-expanded={showPlanExtras}
            onClick={() => setShowPlanExtras((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            {showPlanExtras ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>{showPlanExtras ? '收起进阶规划详情' : '展开作息表与方法论'}</span>
          </button>
        </div>

        {showPlanExtras && (
          <div className="border-t border-slate-200 p-5 space-y-6">
            {/* Emotional Wave & Recovery Rhythm Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <HeartPulse className="h-4 w-4 text-rose-600" />
                    {sprintMeta.totalDays} 天认知负荷与情绪波动节律图（4 天推进 + 1 天缓冲）
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    依据 Yerkes-Dodson 唤醒规律与 90 分钟专注节律编排：每 5 天主动降载 35%，防止高原期疲劳透支与考前失眠
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" /> 推进日负荷
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> 4+1 缓冲恢复日
                  </span>
                </div>
              </div>

              <div className="flex gap-1 items-end h-28 rounded-lg border border-slate-100 bg-slate-50/70 px-3 pt-4 pb-2 overflow-x-auto">
                {EMOTION_WAVE_25.map((pt) => (
                  <div
                    key={pt.day}
                    title={`第${pt.day}天 (${formatMd(addDays(sprintMeta.startDate, pt.day - 1))}) · ${pt.moodForecast} · ${pt.strategy}`}
                    className="flex-1 flex flex-col items-center gap-1 min-w-[14px]"
                  >
                    <div
                      className={`w-full rounded-t transition-all ${
                        pt.isRecovery
                          ? 'bg-emerald-500'
                          : pt.phaseIndex === 0
                          ? 'bg-sky-500'
                          : pt.phaseIndex === 1
                          ? 'bg-blue-600'
                          : 'bg-indigo-500'
                      }`}
                      style={{ height: `${Math.round(pt.loadPct * 0.78)}px` }}
                    />
                    <span className={`font-mono-num tabular-nums text-[11px] ${pt.isRecovery ? 'font-bold text-emerald-700' : 'text-slate-500'}`}>
                      {pt.day}
                    </span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3">
                  <div className="font-bold text-sky-900">前期启动焦虑缓冲机制</div>
                  <p className="mt-1 text-[11px] text-slate-700 leading-relaxed">
                    只做教材例题与基础选填，严禁开局硬磕压轴题；每 5 天设为复盘留白日，用稳定完成感压低启动挫败感。
                  </p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                  <div className="font-bold text-amber-900">中段高原倦怠防崩机制</div>
                  <p className="mt-1 text-[11px] text-slate-700 leading-relaxed">
                    遇到分数停滞是整合期正常现象；恢复日主动减负 + 每天 17:30 轻运动 45 分钟，绝不靠压缩睡眠追进度。
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                  <div className="font-bold text-emerald-900">考前稳态定心机制</div>
                  <p className="mt-1 text-[11px] text-slate-700 leading-relaxed">
                    主动降低晚间用脑强度，22:00 停止刷题、22:30 熄灯确保 7.5–8h 睡眠；用白纸自检与到期卡片替代无效焦虑。
                  </p>
                </div>
              </div>
            </div>

            {/* Phases */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {PHASES.map((ph) => (
                <div key={ph.k} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-700">{ph.k}</span>
                    <span className="font-mono-num tabular-nums text-slate-500">{ph.d}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900"><SciText text={ph.t} /></h4>
                  <SciText as="p" className="text-xs leading-relaxed text-slate-600" text={ph.goal} />
                  {ph.emotionNote && (
                    <div className="rounded-lg border border-rose-200/80 bg-rose-50/60 px-2.5 py-2 text-[11px] leading-relaxed text-rose-900">
                      <SciText text={ph.emotionNote} />
                    </div>
                  )}
                  <ul className="space-y-1.5 pt-1 text-xs text-slate-700">
                    {ph.items.map((it, i) => (
                      <li key={i}>• <SciText text={it} /></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Daily Timetable + Strategy Link Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">冲刺期健康作息表（含午休、轻运动与睡眠保护）</h3>
                {onOpenStrategy && (
                  <button
                    type="button"
                    onClick={onOpenStrategy}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    <span>查看六科考场策略与止损时间轴</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2">时段</th>
                    <th className="py-2 pr-2">任务</th>
                    <th className="py-2 pr-2">时长</th>
                    <th className="py-2">设计原理</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {TIMETABLE.map((r, i) => (
                    <tr key={i}>
                      <td className="py-2 pr-2 font-mono-num tabular-nums whitespace-nowrap font-semibold text-slate-900">{r[0]}</td>
                      <td className="py-2 pr-2 font-medium">{r[1]}</td>
                      <td className="py-2 pr-2 font-mono-num tabular-nums whitespace-nowrap font-bold text-cyan-700">{r[2]}</td>
                      <td className="py-2 text-slate-600">{r[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Distilled High-Efficiency Methodologies */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-indigo-700" />
                    高效备考方法论提纯库（取其精华 · 去其糟粕）
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    剔除机械刷题、倍速被动看课与熬夜透支等低效习惯，只保留可直接在冲刺阶段落地的思维习惯与提分动作
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {DISTILLED_METHODOLOGIES.map((method) => {
                  const active = method.id === activeMethodId;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setActiveMethodId(method.id)}
                      className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation transition-colors ${
                        active
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      {method.title}
                    </button>
                  );
                })}
              </div>

              {(() => {
                const activeMethod =
                  DISTILLED_METHODOLOGIES.find((m) => m.id === activeMethodId) ||
                  DISTILLED_METHODOLOGIES[0];
                if (!activeMethod) return null;
                return (
                  <div className="rounded-xl border border-indigo-100 bg-slate-50/70 p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{activeMethod.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          底层原则：{activeMethod.principleTag}
                        </div>
                      </div>
                      <span
                        className="rounded-md border px-2 py-0.5 text-[11px] font-bold bg-white"
                        style={{ borderColor: `${activeMethod.accentColor}44`, color: activeMethod.accentColor }}
                      >
                        {activeMethod.badge}
                      </span>
                    </div>

                    <SciText as="p" className="text-slate-700 leading-relaxed" text={activeMethod.coreMechanism} />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 space-y-1.5">
                        <div className="font-bold text-emerald-900">取其精华（保留并每日落地）</div>
                        <ul className="space-y-1 text-[11px] text-emerald-950 leading-relaxed">
                          {activeMethod.takeEssence.map((item, idx) => (
                            <li key={idx}>✓ <SciText text={item} /></li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3 space-y-1.5">
                        <div className="font-bold text-rose-900">去其糟粕（冲刺期必须剔除）</div>
                        <ul className="space-y-1 text-[11px] text-rose-950 leading-relaxed">
                          {activeMethod.discardDross.map((item, idx) => (
                            <li key={idx}>✕ <SciText text={item} /></li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="font-bold text-slate-800">融入冲刺周期的具体执行步：</div>
                      <ul className="space-y-1 text-slate-700">
                        {activeMethod.howToApplyIn25Days.map((step, idx) => (
                          <li key={idx}>• <SciText text={step} /></li>
                        ))}
                      </ul>
                    </div>

                    {Object.keys(activeMethod.subjectHighlights).length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                        {(Object.entries(activeMethod.subjectHighlights) as [SubjectKey, string][]).map(
                          ([sk, desc]) => (
                            <div key={sk} className="rounded-lg border border-slate-200 bg-white p-2.5">
                              <div className="font-bold text-[11px]" style={{ color: SUBJECT_INK[sk] }}>
                                {SUBJECTS[sk].name}
                              </div>
                              <SciText as="p" className="mt-1 text-[11px] text-slate-600 leading-relaxed" text={desc} />
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
