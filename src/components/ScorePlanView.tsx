import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, HeartPulse, Plus, ShieldCheck } from 'lucide-react';
import {
  ALL_CARDS,
  ALL_CHAPTERS,
  AUDIT_INFO,
  CROSS_LINKS,
  EMOTION_WAVE_25,
  LESSONS,
  PHASES,
  PLAYS,
  REAL_EXAMS,
  SICHUAN_DRILLS,
  SICHUAN_VERIFIED_SPECS,
  SPRINT_END,
  SPRINT_START,
  SUBJECTS,
  SUBJECT_INK,
  SUBJECT_ORDER,
  TIMETABLE,
  actualTotalScore,
  clamp,
  parseIsoDate,
  STAGE_TARGET_600,
  stageTargetTotalScore,
  targetTotalScore,
  todayIso,
} from '../data/curriculum';
import { DISTILLED_METHODOLOGIES } from '../data/eliteSchoolResources';
import { MockExamRecord, SubjectKey, WorkbenchState } from '../types/workbench';
import { computeDigitalTwinSnapshot } from '../utils/digitalTwinEngine';
import { SciText } from '../utils/sciText';

interface ScorePlanViewProps {
  state: WorkbenchState;
  onAddExam: (exam: MockExamRecord) => void;
  onOpenTwin?: (subj?: SubjectKey) => void;
}

const PLAY_INK_MAP: Record<string, string> = {
  '数学': '#1d4ed8',
  '物理': '#0e7490',
  '化学': '#c2410c',
  '生物': '#15803d',
  '语文': '#b45309',
  '英语': '#6d28d9',
};

export const ScorePlanView: React.FC<ScorePlanViewProps> = ({
  state,
  onAddExam,
  onOpenTwin,
}) => {
  const twin = useMemo(() => computeDigitalTwinSnapshot(state), [state]);
  const [name, setName] = useState('');
  const [date, setDate] = useState(todayIso());
  const [scores, setScores] = useState<Record<SubjectKey, number>>({ ...state.base });
  const [activeMethodId, setActiveMethodId] = useState<string>(DISTILLED_METHODOLOGIES[0].id);

  const nowTotal = actualTotalScore(state);
  const stageTotal = stageTargetTotalScore(state);
  const tgtTotal = targetTotalScore(state);

  const realCount = useMemo(
    () => Object.values(REAL_EXAMS).reduce((acc, p) => acc + p.items.length, 0),
    []
  );
  const quizCount = useMemo(
    () => LESSONS.reduce((acc, l) => acc + l.quiz.length, 0),
    []
  );

  const points: { x: string; y: number; label: string }[] = useMemo(
    () => [
      {
        x: SPRINT_START,
        y: SUBJECT_ORDER.reduce((a, k) => a + (Number(state.base[k]) || 0), 0),
        label: '基线',
      },
      ...state.exams.map((ex) => ({
        x: ex.date,
        y: SUBJECT_ORDER.reduce((a, k) => a + (Number(ex.scores[k]) || 0), 0),
        label: ex.name,
      })),
    ],
    [state.base, state.exams]
  );

  // SVG Chart geometry
  const W = 640;
  const H = 220;
  const L = 46;
  const R = 24;
  const T = 20;
  const B = 32;
  const x0 = parseIsoDate(SPRINT_START).getTime();
  const x1 = parseIsoDate(SPRINT_END).getTime();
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
              <h2 className="text-base font-bold text-slate-900">总计划 750 分（阶段 600 分）轨迹推演</h2>
              <p className="text-xs text-slate-500">
                当前实测 {nowTotal} 分 → 阶段计划 {stageTotal} 分（12/25 验收） → 总计划 {tgtTotal} 分（满分清零）
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="text-amber-700">虚线 · {stageTotal} 阶段线</span>
              <span className="text-blue-700">虚线 · {tgtTotal} 满分总计划</span>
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
                      fontSize="10"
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
              {[
                { d: '2026-11-30', lb: '11/30' },
                { d: '2026-12-08', lb: '12/08' },
                { d: '2026-12-18', lb: '12/18' },
                { d: '2026-12-25', lb: '12/25' },
              ].map((t) => (
                <text key={t.lb} x={px(t.d)} y={H - 10} textAnchor="middle" fill="#64748b" fontSize="10">
                  {t.lb}
                </text>
              ))}
            </svg>
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-slate-700">
              <b className="text-emerald-900">数字孪生 7 天区间预测：</b>
              排雷+ROI 预测区间{' '}
              <b className="font-mono-num text-emerald-800">
                {twin.forecastDay7CorrectedBand[0]}–{twin.forecastDay7CorrectedBand[1]} 分
              </b>{' '}
              vs 放任假会区间{' '}
              <b className="font-mono-num text-slate-700">
                {twin.forecastDay7UncorrectedBand[0]}–{twin.forecastDay7UncorrectedBand[1]} 分
              </b>
              （区间净优势 <b className="font-mono-num text-emerald-700">+{twin.netDelta7Day.toFixed(1)} 分</b> · 波动带 ±<span className="font-mono-num">{twin.examSwingAmplitude}</span> 分）
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {onOpenTwin && (
                <button
                  type="button"
                  onClick={() => onOpenTwin()}
                  className="font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  打开数字孪生双曲线与漏洞雷达 →
                </button>
              )}
            </div>
          </div>

          {/* 6 subject bars */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            {SUBJECT_ORDER.map((sk) => {
              const s = SUBJECTS[sk];
              const ink = SUBJECT_INK[sk];
              const latest = state.exams.length
                ? state.exams[state.exams.length - 1].scores[sk]
                : state.base[sk];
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
                    <span className="font-mono-num font-bold text-slate-900">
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
                placeholder="例：12月第1次全真周测"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-slate-900"
              />
            </label>
            <label className="font-medium text-slate-600">
              日期
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono-num text-slate-900"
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
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num font-bold text-slate-900"
                />
              </label>
            ))}
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>记录本次模考成绩（总分 {SUBJECT_ORDER.reduce((a, k) => a + (scores[k] || 0), 0)}）</span>
          </button>
        </form>
      </div>

      {/* Verified Sichuan Specs */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h3 className="text-base font-bold text-slate-900">
          四川新高考 3+1+2 物化生 · 教材版本与卷型核验表
        </h3>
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
                  <td className="py-2.5 pr-3 whitespace-nowrap font-mono-num">{row.mode}</td>
                  <td className="py-2.5 text-slate-600">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 25-Day Emotional Wave & Recovery Rhythm Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <HeartPulse className="h-4 w-4 text-rose-600" />
              25 天认知负荷与情绪波动节律图（4 天推进 + 1 天情绪缓冲）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              依据 Yerkes-Dodson 唤醒定律与 90 分钟超昼夜节律编排：第 5/10/15/20/25 天主动降载 35%，防止高原期皮质醇透支与考前失眠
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
              title={`第${pt.day}天 (${pt.dateLabel}) · ${pt.moodForecast} · ${pt.strategy}`}
              className="flex-1 flex flex-col items-center gap-1 min-w-[12px]"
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
              <span className={`font-mono-num text-[9px] ${pt.isRecovery ? 'font-bold text-emerald-700' : 'text-slate-400'}`}>
                {pt.day}
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3">
            <div className="font-bold text-sky-900">D1–D9 启动焦虑缓冲机制</div>
            <p className="mt-1 text-[11px] text-slate-700 leading-relaxed">
              只做教材例题与基础选填，严禁开局硬磕压轴题；D5 设为首次复盘留白日，用“小胜积淀”压低启动挫败感。
            </p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
            <div className="font-bold text-amber-900">D10–D19 高原倦怠防崩机制</div>
            <p className="mt-1 text-[11px] text-slate-700 leading-relaxed">
              遇到分数停滞是海马体整合期正常现象；D10/D15 强制减负 + 每天 17:30 有氧 45 分钟代谢压力激素，绝不靠压缩睡眠追进度。
            </p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
            <div className="font-bold text-emerald-900">D20–D25 考前稳态定心机制</div>
            <p className="mt-1 text-[11px] text-slate-700 leading-relaxed">
              主动降低晚间用脑强度，22:00 停止刷题、22:30 熄灯确保 7.5–8h 睡眠；用“定心卡+红标卡片”替代无效焦虑。
            </p>
          </div>
        </div>
      </div>

      {/* 5 Phases & Daily Timetable */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {PHASES.map((ph) => (
          <div key={ph.k} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-700">{ph.k}</span>
              <span className="font-mono-num text-slate-500">{ph.d}</span>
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

      {/* Timetable & Playbooks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-base font-bold text-slate-900">25 天科学健康作息表（约 8 小时高效输入 · 含午休有氧与睡眠保护）</h3>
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
                  <td className="py-2 pr-2 font-mono-num whitespace-nowrap font-semibold text-slate-900">{r[0]}</td>
                  <td className="py-2 pr-2 font-medium">{r[1]}</td>
                  <td className="py-2 pr-2 font-mono-num whitespace-nowrap font-bold text-cyan-700">{r[2]}</td>
                  <td className="py-2 text-slate-600">{r[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-base font-bold text-slate-900">六科考场得分铁律（已修正新课标 II 卷 73 分结构）</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PLAYS.map((pl) => (
              <div key={pl.s} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
                <div className="text-xs font-bold" style={{ color: PLAY_INK_MAP[pl.s] || '#1d4ed8' }}>
                  {pl.s}
                </div>
                <ul className="space-y-1 text-[11px] leading-relaxed text-slate-700">
                  {pl.items.map((it, i) => (
                    <li key={i}>• <SciText text={it} /></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transparent MECE Content Verification Audit */}
      <div className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-5 space-y-2.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-cyan-800">
          <ShieldCheck className="h-4 w-4" /> 全系统 MECE 完备性与内容核验记录
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" />
            <span>
              <b>{LESSONS.length} 讲讲义 + {quizCount} 道三阶自测题</b>：已完成 {AUDIT_INFO.count} 处原稿审校修订，修复 5 处讲义断链（phy8/10/13/14、bi3），并新增 {CROSS_LINKS.length} 条跨科深度同构桥与每讲知识基因链。
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" />
            <span>
              <b>{ALL_CHAPTERS.length} 章考纲 × {ALL_CARDS.length} 张记忆卡 100% 全覆盖</b>：已覆盖全部 600 分基础底座与 600→750 压轴进阶共 {ALL_CHAPTERS.length} 个考纲章节。
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" />
            <span>
              <b>真题库 + 对标特训双轨校验</b>：收录 {realCount} 道已核验历年真题原文，并新增 {SICHUAN_DRILLS.length} 道全科四川对标特训题，直接嵌入各讲底部即时练。
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" />
            <span>
              <b>全量离线本地闭环引擎</b>：98 讲底层脉络与跨科同构桥、四层原子知识拓扑、合书白纸自检、名市模考大题与艾宾浩斯错题流水线全部本地即时运行。
            </span>
          </li>
        </ul>
      </div>

      {/* Distilled High-Efficiency Methodologies: Extract Essence, Discard Dross */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-700" />
              高效备考方法论提纯库（取其精华 · 去其糟粕）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              剔除机械刷题、倍速被动看课与熬夜透支等低效糟粕，只保留可直接在 25 天冲刺中落地的思维习惯与提分动作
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
                <div className="font-bold text-slate-800">融入 25 天冲刺的具体执行步：</div>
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
  );
};
