import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  BarChart3,
  CheckSquare,
  Clock,
  Compass,
  FastForward,
  FileCheck2,
  Flame,
  GitBranch,
  Layers,
  Pause,
  Play,
  Printer,
  RotateCcw,
  ShieldAlert,
  Square,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import {
  ExamStrategyPlan,
  FullSimPresetId,
  PaperStrategyId,
  WorkbenchState,
} from '../types/workbench';
import {
  PAPER_STRATEGY_META,
  buildExamStrategyPlan,
  getLatestSubjectBaseline,
} from '../utils/examStrategyEngine';
import { SciText } from '../utils/sciText';

interface ExamStrategyViewProps {
  state: WorkbenchState;
  onToggleChecklist: (paperId: string, ruleId: string) => void;
  onOpenImmunityTree: () => void;
  onOpenSimulator?: (presetId: FullSimPresetId) => void;
}

const PAPER_TABS: {
  id: PaperStrategyId;
  short: string;
  simPresetId: FullSimPresetId;
}[] = [
  { id: 'math', short: '数学 (120m)', simPresetId: 'math-sc2025' },
  { id: 'phy', short: '物理 (75m)', simPresetId: 'phy-sc2026' },
  { id: 'chem', short: '化学 (75m)', simPresetId: 'chem-sc2026' },
  { id: 'bio', short: '生物 (75m)', simPresetId: 'bio-sc2026' },
  { id: 'lizong150', short: '理综合卷 (150m)', simPresetId: 'lizong-2025' },
  { id: 'chinese', short: '语文 (150m)', simPresetId: 'chinese-2025' },
  { id: 'english', short: '英语 (120m)', simPresetId: 'english-2025' },
];

export const ExamStrategyView: React.FC<ExamStrategyViewProps> = ({
  state,
  onToggleChecklist,
  onOpenImmunityTree,
  onOpenSimulator,
}) => {
  const [paperId, setPaperId] = useState<PaperStrategyId>('lizong150');
  const baseline = useMemo(
    () => getLatestSubjectBaseline(paperId, state),
    [paperId, state]
  );
  const [simScore, setSimScore] = useState<number>(baseline);
  const [selectedSegIdx, setSelectedSegIdx] = useState<number>(0);
  const [curveMode, setCurveMode] = useState<'rate' | 'cumulative'>('rate');
  const [hoveredPtIdx, setHoveredPtIdx] = useState<number | null>(null);

  // Live exam pacing simulator (1x realtime or 60x rapid rehearsal)
  const [simRunning, setSimRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 60>(60);
  const [elapsedMinutesFloat, setElapsedMinutesFloat] = useState(0);
  const [printSheetOpen, setPrintSheetOpen] = useState(false);

  useEffect(() => {
    setSimScore(baseline);
    setSelectedSegIdx(0);
    setSimRunning(false);
    setElapsedMinutesFloat(0);
    setHoveredPtIdx(null);
  }, [paperId, baseline]);

  const plan: ExamStrategyPlan = useMemo(
    () => buildExamStrategyPlan(paperId, state, simScore),
    [paperId, state, simScore]
  );

  useEffect(() => {
    if (!simRunning) return;
    const stepMs = 500;
    const timer = window.setInterval(() => {
      setElapsedMinutesFloat((prev) => {
        const deltaMin = (stepMs / 60000) * simSpeed;
        const next = prev + deltaMin;
        if (next >= plan.totalMinutes) {
          setSimRunning(false);
          return plan.totalMinutes;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [simRunning, simSpeed, plan.totalMinutes]);

  const currentLiveSegIdx = useMemo(() => {
    if (elapsedMinutesFloat <= 0) return -1;
    const found = plan.segments.findIndex(
      (s) => elapsedMinutesFloat <= s.cumulativeEndMinute
    );
    return found === -1 ? plan.segments.length - 1 : found;
  }, [elapsedMinutesFloat, plan.segments]);

  const activeSeg =
    plan.segments[
      currentLiveSegIdx >= 0 && simRunning ? currentLiveSegIdx : selectedSegIdx
    ] || plan.segments[0];

  const doneChecklist = state.strategyChecklistDone?.[paperId] || [];

  const simMinDisplay = Math.floor(elapsedMinutesFloat);
  const simSecDisplay = Math.floor((elapsedMinutesFloat - simMinDisplay) * 60);

  const segmentTimeElapsedWithin = useMemo(() => {
    if (!activeSeg) return 0;
    const segStart = activeSeg.cumulativeEndMinute - activeSeg.allocatedMinutes;
    return Math.max(0, elapsedMinutesFloat - segStart);
  }, [activeSeg, elapsedMinutesFloat]);

  const isOverStopLoss =
    simRunning &&
    activeSeg &&
    segmentTimeElapsedWithin >= activeSeg.stopLossMinutes &&
    activeSeg.stopLossMinutes < activeSeg.allocatedMinutes;

  const activeTabMeta = PAPER_TABS.find((t) => t.id === paperId) || PAPER_TABS[0];

  // SVG Speed Curve Geometry
  const chartGeom = useMemo(() => {
    const pts = plan.speedProfile.points;
    const W = 560;
    const H = 210;
    const padL = 42;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxMin = Math.max(1, plan.totalMinutes);
    const maxY =
      curveMode === 'rate'
        ? Math.max(
            1.5,
            ...pts.map((p) => Math.max(p.baselineRate, p.personalRate))
          ) * 1.15
        : Math.max(10, plan.fullScore);

    const mapX = (minute: number) => padL + (minute / maxMin) * plotW;
    const mapY = (val: number) => padT + plotH - (val / maxY) * plotH;

    const nonStart = pts.filter((p) => p.minute > 0);
    const baseLinePath = (curveMode === 'rate' ? nonStart : pts)
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'} ${mapX(p.minute).toFixed(1)} ${mapY(
            curveMode === 'rate' ? p.baselineRate : p.cumulativeBaseline
          ).toFixed(1)}`
      )
      .join(' ');

    const personalLinePath = (curveMode === 'rate' ? nonStart : pts)
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'} ${mapX(p.minute).toFixed(1)} ${mapY(
            curveMode === 'rate' ? p.personalRate : p.cumulativePersonal
          ).toFixed(1)}`
      )
      .join(' ');

    const mappedPts = (curveMode === 'rate' ? nonStart : pts).map((p, i) => ({
      ...p,
      idx: i,
      x: mapX(p.minute),
      yBase: mapY(curveMode === 'rate' ? p.baselineRate : p.cumulativeBaseline),
      yPersonal: mapY(curveMode === 'rate' ? p.personalRate : p.cumulativePersonal),
    }));

    return { W, H, padL, padR, padT, padB, maxY, baseLinePath, personalLinePath, mappedPts };
  }, [plan.speedProfile.points, plan.totalMinutes, plan.fullScore, curveMode]);

  const inspectedPt =
    hoveredPtIdx !== null
      ? chartGeom.mappedPts[hoveredPtIdx] || null
      : chartGeom.mappedPts[chartGeom.mappedPts.length - 1] || null;

  return (
    <div className="space-y-5">
      {/* Header + Paper Switcher + Baseline Score Tuner */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              考场执行引擎 · 细到分钟的得分效率、黑洞诊断与单卷作战表
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              聚合全国二卷真题库题型耗时基线、个人每分钟得分曲线与「超时黑洞」，动态生成题序、止损线、检查优先级及涂卡时点。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenImmunityTree}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              <GitBranch className="h-3.5 w-3.5 text-blue-700" />
              <span>错因免疫因果树</span>
            </button>
            {onOpenSimulator && (
              <button
                type="button"
                onClick={() => onOpenSimulator(activeTabMeta.simPresetId)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                <span>进入本卷全真仿真 + 中途卡题脱敏</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {PAPER_TABS.map((t) => {
            const active = paperId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setPaperId(t.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-[#F8F6F1] text-slate-700 hover:bg-white'
                }`}
              >
                {t.short}
              </button>
            );
          })}
        </div>

        {/* Dynamic Baseline & Score Structure Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center rounded-xl border border-slate-200 bg-[#FDFBF7] p-4">
          <div className="lg:col-span-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                当前套卷目标分结构调节
              </span>
              <span className="font-mono-num font-bold text-blue-700 text-base">
                {plan.simulatedScore}{' '}
                <span className="text-xs font-normal text-slate-500">
                  / {plan.fullScore}（实测基准 {plan.currentBaselineScore} 分）
                </span>
              </span>
            </div>
            <input
              type="range"
              min={Math.round(plan.fullScore * 0.4)}
              max={plan.fullScore - 3}
              value={simScore}
              onChange={(e) => setSimScore(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="text-[11px] font-semibold text-slate-700">
              定位档位：{plan.targetBracketLabel}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-num">
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="text-[10px] font-sans text-slate-500">全国二卷时长</div>
              <div className="mt-0.5 text-lg font-bold text-slate-900">
                {plan.totalMinutes} <span className="text-xs font-normal">min</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="text-[10px] font-sans text-slate-500">个人均得效率</div>
              <div className="mt-0.5 text-lg font-bold text-blue-700">
                {plan.speedProfile.avgPersonalRate}{' '}
                <span className="text-xs font-normal">分/m</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="text-[10px] font-sans text-slate-500">止损预计抢回</div>
              <div className="mt-0.5 text-lg font-bold text-emerald-700">
                +{plan.predictedExecutionBonus}{' '}
                <span className="text-xs font-normal">分</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="text-[10px] font-sans text-slate-500">首个涂卡红线</div>
              <div className="mt-0.5 text-lg font-bold text-amber-700">
                {plan.battleSheet.cardFillMarks[0]?.minuteMark || '--'}
              </div>
            </div>
          </div>
        </div>

        {/* Personalized Telemetry & Error Immunity Alerts */}
        {plan.personalizedAlerts.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5 space-y-1.5 text-xs text-amber-950">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
              <span>基于你遥测习惯与高频复发错因生成的考场前置红警</span>
            </div>
            <ul className="space-y-1 pl-5 list-disc text-slate-800">
              {plan.personalizedAlerts.map((al, idx) => (
                <li key={idx}>
                  <SciText text={al} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* ================================================================ */}
      {/* ONE-SHEET BATTLE PLAN (单卷一页纸作战表)                          */}
      {/* ================================================================ */}
      <div className="rounded-xl border border-slate-300 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-2">
              <Compass className="h-4 w-4 text-blue-700" />
              <span>本卷一页纸考场作战总表：{plan.title}</span>
              <span className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-0.5 font-mono-num text-[11px] font-semibold text-slate-700">
                止损系数 ×{(plan.stopLossMultiplier ?? 1.5).toFixed(1)}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              一图统领五项考场硬决策：题型时间预算 ｜ 强弱定制题序 ｜ 超预算止损放弃线 ｜ 错因检查优先级 ｜ 机读涂卡时点
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPrintSheetOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5 text-slate-600" />
              <span>打印一页纸作战表</span>
            </button>
            {onOpenSimulator && (
              <button
                type="button"
                onClick={() => onOpenSimulator(activeTabMeta.simPresetId)}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-900 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" />
                <span>按此作战表开考脱敏</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 1. Time Budget by Category */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-900">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-blue-700" />
                <span>① 分题型时间预算</span>
              </span>
              <span className="font-mono-num text-[11px] text-slate-500">
                含复查 {plan.totalMinutes} 分钟
              </span>
            </div>
            <div className="space-y-1.5">
              {plan.battleSheet.timeByCategory.map((tb, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{tb.category}</span>
                      <span className="font-mono-num text-[10px] text-slate-500 font-normal truncate">
                        {tb.note}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{tb.questionRange}</div>
                  </div>
                  <div className="text-right font-mono-num shrink-0">
                    <div className="font-bold text-blue-800">{tb.minutes} min</div>
                    <div className="text-[10px] text-red-700">单题&gt;{tb.stopLossMin}m 止损</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Customized Question Order & Subject Strength + 5. Card Fill Marks */}
          <div className="lg:col-span-4 space-y-3">
            <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-blue-700" />
                <span>② 按你强弱定制题序建议</span>
              </div>
              <div className="rounded-lg border border-blue-200 bg-white p-2.5 text-xs font-bold text-blue-950 leading-relaxed">
                {plan.battleSheet.customOrder}
              </div>
              <p className="text-[11px] text-slate-700 leading-relaxed">
                {plan.battleSheet.orderRationale}
              </p>
              {/* Subject relative strengths strip */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {plan.battleSheet.subjectStrengthRanking
                  .filter((s) =>
                    paperId === 'lizong150'
                      ? s.subj === 'phy' || s.subj === 'chem' || s.subj === 'bio'
                      : true
                  )
                  .slice(0, 3)
                  .map((s) => (
                    <div
                      key={s.subj}
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-mono-num flex items-center justify-between"
                    >
                      <span className="font-sans font-bold text-slate-700">{s.label}</span>
                      <span
                        className={`font-bold ${
                          s.ratioPct >= 75
                            ? 'text-emerald-700'
                            : s.ratioPct >= 62
                              ? 'text-blue-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {s.ratioPct}%
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <FileCheck2 className="h-3.5 w-3.5 text-amber-700" />
                <span>⑤ 机读卡强制涂卡时点</span>
              </div>
              <div className="space-y-1.5">
                {plan.battleSheet.cardFillMarks.map((cm, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-amber-200 bg-white px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-900 px-2 py-0.5 font-mono-num text-[11px] font-bold text-white">
                        {cm.minuteMark}
                      </span>
                      <span className="font-bold text-slate-900">{cm.scope}</span>
                    </div>
                    <span className="text-[11px] text-slate-500">{cm.note}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Abandon Lines & 4. Prioritized Check Order by High-Freq Error Traps */}
          <div className="lg:col-span-4 space-y-3">
            <div className="rounded-xl border border-red-200 bg-red-50/30 p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <AlertOctagon className="h-3.5 w-3.5 text-red-600" />
                <span>③ 超预算止损放弃线</span>
              </div>
              <div className="space-y-1.5">
                {plan.battleSheet.abandonRules.map((ar, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-red-200 bg-white px-3 py-2 text-[11px] space-y-0.5"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{ar.target}</span>
                      <span className="font-mono-num text-red-700">
                        超预算 +{ar.budgetOverMin}m 止损
                      </span>
                    </div>
                    <div className="text-slate-600 leading-relaxed">{ar.action}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-emerald-700" />
                  <span>④ 检查优先级（按你的高频错因排序）</span>
                </span>
              </div>
              <div className="space-y-1.5">
                {plan.battleSheet.prioritizedChecks.map((pc) => (
                  <div
                    key={pc.rank}
                    className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11px] space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        P{pc.rank} · {pc.trap}
                      </span>
                      <span className="font-mono-num text-[10px] font-semibold text-emerald-800">
                        占比 {pc.sharePct}%（{pc.incidentCount} 频次）
                      </span>
                    </div>
                    <div className="text-slate-600 leading-relaxed">{pc.checkAction}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* BASELINE TABLE + PERSONAL SCORE-PER-MIN CURVE & TIMEOUT BLACK HOLES */}
      {/* ================================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* National II Baseline Statistics */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4 text-blue-700" />
              <span>全国二卷真题库题型耗时/分值基线</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              实时扫描本地真题库同类题样本，标定各题型合理均值分钟与产出率。
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8F6F1] text-[11px] font-bold text-slate-600">
                  <th className="py-2 px-2.5">题型</th>
                  <th className="py-2 px-2 text-right">库样本</th>
                  <th className="py-2 px-2 text-right">题数/分值</th>
                  <th className="py-2 px-2 text-right">均题耗时</th>
                  <th className="py-2 px-2 text-right">产出(分/m)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono-num">
                {plan.nationalBaselineStats.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-2.5 font-sans">
                      <div className="font-bold text-slate-900">{row.category}</div>
                      <div className="text-[10px] text-slate-500">{row.questionTypeLabel}</div>
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-600">
                      {row.bankSampleCount} 题
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-900">
                      {row.countInPaper}题 / {row.fullPoints}分
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-blue-800">
                      {row.avgMinPerQuestion} m
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold text-emerald-700">
                      {row.pointsPerMin}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Personal Speed Profile & Timeout Black Holes */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-blue-700" />
                <span>个人每分钟得分曲线 & 「超时黑洞」定位</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {plan.speedProfile.dataSourceLabel}
              </p>
            </div>
            <div className="inline-flex rounded-md border border-slate-200 bg-[#F8F6F1] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setCurveMode('rate')}
                className={`rounded px-2.5 py-1 cursor-pointer ${
                  curveMode === 'rate' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                每分钟得分率 (分/m)
              </button>
              <button
                type="button"
                onClick={() => setCurveMode('cumulative')}
                className={`rounded px-2.5 py-1 cursor-pointer ${
                  curveMode === 'cumulative' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                累计卷面得分曲线
              </button>
            </div>
          </div>

          {/* Interactive SVG Speed Profile Chart */}
          <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-3">
            <svg
              viewBox={`0 0 ${chartGeom.W} ${chartGeom.H}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="个人每分钟得分曲线对比全国二卷基线"
            >
              {/* Horizontal Gridlines */}
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const y =
                  chartGeom.padT +
                  (chartGeom.H - chartGeom.padT - chartGeom.padB) * (1 - frac);
                const val = (chartGeom.maxY * frac).toFixed(curveMode === 'rate' ? 1 : 0);
                return (
                  <g key={frac}>
                    <line
                      x1={chartGeom.padL}
                      y1={y}
                      x2={chartGeom.W - chartGeom.padR}
                      y2={y}
                      stroke="#E2DDD4"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={chartGeom.padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 text-[9px] font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Baseline dashed curve */}
              <path
                d={chartGeom.baseLinePath}
                fill="none"
                stroke="#94A3B8"
                strokeWidth="2"
                strokeDasharray="5 4"
              />

              {/* Personal solid curve */}
              <path
                d={chartGeom.personalLinePath}
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="2.5"
              />

              {/* Interactive vertices */}
              {chartGeom.mappedPts.map((pt) => {
                const isInspected = inspectedPt?.idx === pt.idx;
                return (
                  <g
                    key={pt.idx}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPtIdx(pt.idx)}
                    onClick={() => setHoveredPtIdx(pt.idx)}
                  >
                    {pt.isBlackHole && (
                      <circle
                        cx={pt.x}
                        cy={pt.yPersonal}
                        r={isInspected ? 10 : 8}
                        fill="rgba(220, 38, 38, 0.14)"
                        stroke="#DC2626"
                        strokeWidth="1.2"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.yBase}
                      r={3}
                      fill="#94A3B8"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.yPersonal}
                      r={isInspected ? 5.5 : 4}
                      fill={pt.isBlackHole ? '#DC2626' : '#1D4ED8'}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    <text
                      x={pt.x}
                      y={chartGeom.H - 12}
                      textAnchor="middle"
                      className="fill-slate-500 text-[9px] font-mono"
                    >
                      {pt.minute}m
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Legend & Selected Point Telemetry Strip */}
            <div className="mt-2 pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-3 text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-blue-700" />
                  个人实测/推演曲线
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-400" />
                  全国二卷达标基线（均 {plan.speedProfile.avgBaselineRate} 分/m）
                </span>
                <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                  <AlertOctagon className="h-3 w-3" />
                  红圈标点 = 超时黑洞
                </span>
              </div>
              {inspectedPt && (
                <div className="font-mono-num text-slate-800 font-semibold">
                  [{inspectedPt.minute}m · {inspectedPt.label}] 个人{' '}
                  <span className={inspectedPt.isBlackHole ? 'text-red-700' : 'text-blue-700'}>
                    {curveMode === 'rate'
                      ? `${inspectedPt.personalRate} 分/m`
                      : `${inspectedPt.cumulativePersonal} 分`}
                  </span>{' '}
                  vs 基线{' '}
                  {curveMode === 'rate'
                    ? `${inspectedPt.baselineRate} 分/m`
                    : `${inspectedPt.cumulativeBaseline} 分`}
                </div>
              )}
            </div>
          </div>

          {/* Timeout Black Holes List */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-red-800 flex items-center gap-1.5">
              <AlertOctagon className="h-3.5 w-3.5" />
              <span>已识别「超时黑洞」区间（高耗时低产出，须硬止损）</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {plan.speedProfile.blackHoles.map((bh) => (
                <div
                  key={bh.id}
                  className="rounded-lg border border-red-200 bg-red-50/40 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 truncate">{bh.title}</span>
                    <span className="font-mono-num text-[11px] font-bold text-red-700 shrink-0">
                      -{bh.lostPointsEstimate} 分风险
                    </span>
                  </div>
                  <div className="font-mono-num text-[11px] text-slate-600">
                    耗时 {bh.avgMinutesSpent}m（基线 {bh.baselineMinutes}m）· 效率{' '}
                    <b className="text-red-700">{bh.scorePerMin}</b> vs {bh.baselineScorePerMin} 分/m
                  </div>
                  <div className="text-[11px] text-slate-700 leading-relaxed">{bh.remedy}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Minute-Level Time Allocation Timeline + Pacing Simulator */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-blue-700" />
              <span>分题块分钟预算 & 60× 实时节拍演练器</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              点击任意时间块查看“聚焦守则 + 止损跳过红线”；可启动 60× 速演检查全卷节奏感。
            </p>
          </div>

          {/* Live Pacing Rehearsal Clock */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-1.5 text-xs">
            <Timer
              className={`h-3.5 w-3.5 ${
                isOverStopLoss ? 'text-red-600' : 'text-blue-700'
              }`}
            />
            <span className="font-mono-num font-bold text-slate-900">
              {String(simMinDisplay).padStart(2, '0')}:
              {String(simSecDisplay).padStart(2, '0')} / {plan.totalMinutes}:00
            </span>
            <button
              type="button"
              onClick={() => setSimRunning((r) => !r)}
              className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              {simRunning ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>暂停</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>开演</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSimSpeed((s) => (s === 60 ? 1 : 60))}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-mono-num font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="切换 60 倍速预演 (1秒=1分钟) 或 1:1 真实计时"
            >
              <FastForward className="h-3 w-3" />
              <span>{simSpeed}×</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSimRunning(false);
                setElapsedMinutesFloat(0);
              }}
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              aria-label="重置演练表"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Visual Horizontal Proportional Budget Bar */}
        <div className="space-y-1.5">
          <div className="flex h-10 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {plan.segments.map((seg, idx) => {
              const widthPct = (seg.allocatedMinutes / plan.totalMinutes) * 100;
              const isSelected =
                (currentLiveSegIdx >= 0 && simRunning
                  ? currentLiveSegIdx
                  : selectedSegIdx) === idx;
              const bgClass =
                seg.priorityLevel === 'must_secure'
                  ? isSelected
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-100 text-emerald-950 hover:bg-emerald-200'
                  : seg.priorityLevel === 'steady_gain'
                    ? isSelected
                      ? 'bg-blue-700 text-white'
                      : 'bg-blue-100 text-blue-950 hover:bg-blue-200'
                    : isSelected
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-100 text-amber-950 hover:bg-amber-200';
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => {
                    setSelectedSegIdx(idx);
                    if (!simRunning && elapsedMinutesFloat > 0) {
                      setElapsedMinutesFloat(
                        seg.cumulativeEndMinute - seg.allocatedMinutes
                      );
                    }
                  }}
                  style={{ width: `${widthPct}%` }}
                  className={`flex flex-col items-center justify-center border-r border-white/70 last:border-r-0 px-1 text-[10px] font-semibold transition-colors cursor-pointer overflow-hidden ${bgClass}`}
                  title={`${seg.label} (${seg.allocatedMinutes}分钟)`}
                >
                  <span className="truncate w-full text-center">
                    {seg.orderIdx}.{seg.allocatedMinutes}m
                  </span>
                  <span className="font-mono-num text-[9px] opacity-80 truncate">
                    →{seg.cumulativeEndMinute}分
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                必须全拿区
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" />
                稳中求准区
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
                限时割舍抢分区
              </span>
            </div>
            <span className="font-mono-num">
              点击上方任意区块切换详情 · 演练到达节点将自动高亮提醒
            </span>
          </div>
        </div>

        {/* Selected Segment Detail Panel */}
        {activeSeg && (
          <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-slate-900 px-2 py-0.5 font-mono-num text-xs font-bold text-white">
                  时段 {activeSeg.orderIdx}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {activeSeg.label}
                </span>
                <span className="text-xs text-slate-500">
                  ({activeSeg.questionRange})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs font-bold">
                <span className="text-blue-700">
                  预算 {activeSeg.allocatedMinutes} 分钟（至开考第{' '}
                  {activeSeg.cumulativeEndMinute} 分）
                </span>
                {activeSeg.fullPoints > 0 && (
                  <span className="text-emerald-700">
                    目标稳拿 {activeSeg.expectedTargetPoints}/{activeSeg.fullPoints}{' '}
                    分
                  </span>
                )}
              </div>
            </div>

            {isOverStopLoss && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-800 flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-red-600 shrink-0" />
                <span>
                  【止损警告】单题/本段已耗时超过 {activeSeg.stopLossMinutes}{' '}
                  分钟红线！立即画圈标△并切换下一板块！
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                <div className="font-bold text-emerald-800">核心执行动作</div>
                <SciText
                  as="p"
                  className="text-slate-700 leading-relaxed"
                  text={activeSeg.focusRule}
                />
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50/40 p-3 space-y-1">
                <div className="font-bold text-red-800">
                  止损放弃线（单题 ≥ {activeSeg.stopLossMinutes}m 触发）
                </div>
                <SciText
                  as="p"
                  className="text-slate-700 leading-relaxed"
                  text={activeSeg.abandonRule}
                />
              </div>
              <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 space-y-1">
                <div className="font-bold text-blue-900">本段收口校验</div>
                <SciText
                  as="p"
                  className="text-slate-700 leading-relaxed"
                  text={activeSeg.checkRule}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom 2-Column Strategy Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 space-y-5">
          {/* Check Cadence Milestones */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-emerald-700" />
              <span>全卷三大强制检查与涂卡节奏节点</span>
            </h3>
            <div className="space-y-2.5">
              {plan.checkCadence.map((cd, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 flex items-start gap-3 text-xs"
                >
                  <span className="shrink-0 rounded bg-slate-900 px-2 py-1 font-mono-num text-[11px] font-bold text-white">
                    {cd.minuteMark}
                  </span>
                  <div className="space-y-1">
                    <div className="font-bold text-slate-900">{cd.phaseLabel}</div>
                    {cd.actions.map((act, ai) => (
                      <p key={ai} className="text-slate-600 leading-relaxed">
                        {act}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hard Abandon Lines Detail */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <AlertOctagon className="h-4 w-4 text-red-600" />
              <span>舍卒保车换真实分数（硬止损细则）</span>
            </h3>
            <div className="space-y-2.5">
              {plan.abandonLines.map((ab, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{ab.questionTag}</span>
                    <span className="font-mono-num font-bold text-emerald-700">
                      果断跳过预计止损 +{ab.pointsSavedEstimate} 分
                    </span>
                  </div>
                  <div className="text-red-700 font-medium">
                    触发条件：{ab.triggerCondition}
                  </div>
                  <div className="text-slate-700 leading-relaxed">
                    保底换取：{ab.fallbackAction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          {/* Draft Paper Visual Grid + Interactive Execution Checklist */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                草稿分区 · 涂卡规范 · 执行铁律勾选 ({doneChecklist.length}/
                {plan.draftAndCardRules.length})
              </h3>
              <span className="text-[11px] font-mono-num text-slate-500">
                {PAPER_STRATEGY_META[paperId].title.split('（')[0]}
              </span>
            </div>

            {/* Visual 4-Quadrant Draft Partition Schematic */}
            <div className="rounded-lg border border-dashed border-slate-300 bg-[#FDFBF7] p-3">
              <div className="text-[11px] font-semibold text-slate-600 mb-2">
                标准化草稿纸对折 8 格分区示范（复查 5 秒锁定原式）
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono-num text-center">
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  1–4 选填区
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  5–8 选填区
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  大题①竖算栏
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  大题②竖算栏
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  9–11 多选验算
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  12–14 填空格
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  大题③④草稿
                </div>
                <div className="rounded border border-amber-200 bg-amber-50/70 py-2 px-1 font-bold text-amber-900">
                  △ 跳过待补区
                </div>
              </div>
            </div>

            {/* Interactive Rules Checklist */}
            <div className="space-y-2">
              {plan.draftAndCardRules.map((rule) => {
                const checked = doneChecklist.includes(rule.id);
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => onToggleChecklist(paperId, rule.id)}
                    className={`w-full text-left rounded-lg border p-3 flex items-start gap-2.5 text-xs transition-colors cursor-pointer ${
                      checked
                        ? 'border-emerald-300 bg-emerald-50/50'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 font-bold text-slate-900">
                        <span className="rounded border border-slate-200 bg-[#F8F6F1] px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {rule.category}
                        </span>
                        <span>{rule.ruleTitle}</span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{rule.detail}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Printable 1-Sheet Battle Plan Modal */}
      {printSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-w-3xl w-full rounded-xl border border-slate-300 bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
              <div className="text-sm font-bold text-slate-900">
                可打印单卷考前 10 分钟速览作战纸
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window.print === 'function') window.print();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>打印 / 导出 PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintSheetOpen(false)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
                  aria-label="关闭打印预览"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-baseline justify-between border-b border-slate-900 pb-2">
                <h3 className="text-base font-bold text-slate-900">{plan.title} · 一页纸作战表</h3>
                <span className="font-mono-num text-slate-600">
                  总时长 {plan.totalMinutes}m · 目标 {plan.simulatedScore}/{plan.fullScore} · 止损系数 ×{(plan.stopLossMultiplier ?? 1.5).toFixed(1)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-slate-200 p-3 space-y-1.5">
                  <div className="font-bold text-slate-900">1. 分钟切分预算与放弃红线</div>
                  {plan.battleSheet.timeByCategory.map((b, i) => (
                    <div key={i} className="flex justify-between font-mono-num border-b border-slate-100 pb-1 last:border-b-0">
                      <span>{b.category} ({b.questionRange})</span>
                      <span>{b.minutes}m · 止损 {b.stopLossMin}m</span>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-slate-200 p-3 space-y-1.5">
                  <div className="font-bold text-slate-900">2. 强弱定制题序 & 涂卡时点</div>
                  <div className="text-slate-800 font-semibold">{plan.battleSheet.customOrder}</div>
                  <div className="text-slate-600">{plan.battleSheet.orderRationale}</div>
                  {plan.segments.slice(0, 3).map((s) => (
                    <div key={s.id} className="text-slate-700">
                      <b>第{s.orderIdx}段：</b>{s.label}（{s.allocatedMinutes}m · 止损 {s.stopLossMinutes}m）
                    </div>
                  ))}
                  <div className="pt-1 border-t border-slate-100 font-mono-num text-blue-800">
                    涂卡节点：{plan.battleSheet.cardFillMarks.map((c) => `${c.minuteMark} ${c.scope}`).join(' ｜ ')}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                <div className="font-bold text-slate-900">3. 考后复查优先级 & 止损铁律</div>
                {plan.battleSheet.prioritizedChecks.slice(0, 4).map((cp) => (
                  <div key={cp.rank} className="text-slate-700">
                    #{cp.rank} <b>{cp.trap}</b>（占比 {cp.sharePct}%）— {cp.checkAction}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
