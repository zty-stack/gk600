import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Crosshair,
  Eye,
  Layers,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { LESSON_MAP, SUBJECT_INK } from '../data/curriculum';
import {
  CognitiveMasteryClass,
  KcMemoryDimensions,
  PseudoCriterionId,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { computeDigitalTwinSnapshot } from '../utils/digitalTwinEngine';
import {
  MASTERY_CLASS_META,
  PSEUDO_CRITERION_META,
  QuestionTwinCornerBadge,
} from '../utils/questionTelemetry';
import { SciText } from '../utils/sciText';

interface DigitalTwinPanelProps {
  state: WorkbenchState;
  subjFilter?: 'all' | SubjectKey;
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
  onOpenLesson?: (lessonId: string) => void;
  onOpenPractice?: (lessonId: string) => void;
  onResolveAlert?: (alertId: string) => void;
}

type QuadFilter = 'all' | CognitiveMasteryClass;
type CriterionFilter = 'all' | PseudoCriterionId;
type KcVerdictType = KcMemoryDimensions['verdict'];
type VerdictFilter = 'all' | KcVerdictType;

const VERDICT_META: Record<
  KcVerdictType,
  { badgeCls: string; barCls: string }
> = {
  true_mastery: {
    badgeCls: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    barCls: 'bg-emerald-600',
  },
  pseudo_mastery: {
    badgeCls: 'border-red-300 bg-red-50 text-red-800',
    barCls: 'bg-red-500',
  },
  lucky_guess: {
    badgeCls: 'border-rose-400 bg-rose-50 text-rose-900',
    barCls: 'bg-rose-600',
  },
  transfer_failure: {
    badgeCls: 'border-rose-400 bg-rose-100/80 text-rose-950',
    barCls: 'bg-rose-700',
  },
  untested: {
    badgeCls: 'border-slate-200 bg-slate-50 text-slate-600',
    barCls: 'bg-slate-400',
  },
};

export const DigitalTwinPanel: React.FC<DigitalTwinPanelProps> = ({
  state,
  subjFilter = 'all',
  onSetPointMastery,
  onOpenLesson,
  onOpenPractice,
  onResolveAlert,
}) => {
  const snapshot = useMemo(() => computeDigitalTwinSnapshot(state), [state]);
  const [quadFilter, setQuadFilter] = useState<QuadFilter>('all');
  const [criterionFilter, setCriterionFilter] = useState<CriterionFilter>('all');
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>('all');
  const [showVolatilityBand, setShowVolatilityBand] = useState(true);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(7);
  const [showObservedCandidates, setShowObservedCandidates] = useState(false);

  const filteredVulnerabilities = useMemo(() => {
    return snapshot.vulnerabilities.filter((v) => {
      if (subjFilter !== 'all' && v.subj !== subjFilter) return false;
      if (
        criterionFilter !== 'all' &&
        !v.triggeredCriteria.includes(criterionFilter)
      ) {
        return false;
      }
      return true;
    });
  }, [snapshot.vulnerabilities, subjFilter, criterionFilter]);

  const filteredKcDimensions = useMemo(() => {
    const order: Record<KcVerdictType, number> = {
      transfer_failure: 0,
      lucky_guess: 1,
      pseudo_mastery: 2,
      true_mastery: 3,
      untested: 4,
    };
    return snapshot.kcDimensionsList
      .filter((k) => {
        if (subjFilter !== 'all' && k.subj !== subjFilter) return false;
        if (verdictFilter !== 'all' && k.verdict !== verdictFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (order[a.verdict] !== order[b.verdict]) {
          return order[a.verdict] - order[b.verdict];
        }
        return a.stability - b.stability;
      });
  }, [snapshot.kcDimensionsList, subjFilter, verdictFilter]);

  const filteredEvaluated = useMemo(() => {
    return snapshot.evaluatedItems.filter((it) => {
      if (subjFilter !== 'all' && it.subj !== subjFilter) return false;
      if (quadFilter !== 'all' && it.masteryClass !== quadFilter) return false;
      return true;
    });
  }, [snapshot.evaluatedItems, subjFilter, quadFilter]);

  const filteredCounts = useMemo(() => {
    const base = { true_mastery: 0, pseudo_mastery: 0, lucky_guess: 0, unmastered: 0 };
    snapshot.evaluatedItems.forEach((it) => {
      if (subjFilter !== 'all' && it.subj !== subjFilter) return;
      base[it.masteryClass] += 1;
    });
    return base;
  }, [snapshot.evaluatedItems, subjFilter]);

  // SVG 7-Day Forecast Interval Geometry
  const W = 680;
  const H = 228;
  const L = 48;
  const R = 26;
  const T = 20;
  const B = 32;

  const allVals = snapshot.forecast7Days.flatMap((d) => [
    d.uncorrectedBandLow,
    d.uncorrectedBandHigh,
    d.correctedBandLow,
    d.correctedBandHigh,
  ]);
  const rawMin = allVals.length ? Math.min(...allVals) : 420;
  const rawMax = allVals.length ? Math.max(...allVals) : 520;
  const minY = Math.floor((rawMin - 6) / 10) * 10;
  const maxY = Math.ceil((rawMax + 8) / 10) * 10;

  const px = (idx: number) => L + (idx / 7) * (W - L - R);
  const py = (val: number) =>
    T + (1 - (val - minY) / Math.max(20, maxY - minY)) * (H - T - B);

  const corrPts = snapshot.forecast7Days
    .map((d) => `${px(d.dayOffset).toFixed(1)},${py(d.correctedScore).toFixed(1)}`)
    .join(' ');
  const uncorrPts = snapshot.forecast7Days
    .map((d) => `${px(d.dayOffset).toFixed(1)},${py(d.uncorrectedScore).toFixed(1)}`)
    .join(' ');

  const uncorrBandPolygonPts = [
    ...snapshot.forecast7Days.map(
      (d) => `${px(d.dayOffset).toFixed(1)},${py(d.uncorrectedBandHigh).toFixed(1)}`
    ),
    ...snapshot.forecast7Days
      .slice()
      .reverse()
      .map((d) => `${px(d.dayOffset).toFixed(1)},${py(d.uncorrectedBandLow).toFixed(1)}`),
  ].join(' ');

  const corrBandPolygonPts = [
    ...snapshot.forecast7Days.map(
      (d) => `${px(d.dayOffset).toFixed(1)},${py(d.correctedBandHigh).toFixed(1)}`
    ),
    ...snapshot.forecast7Days
      .slice()
      .reverse()
      .map((d) => `${px(d.dayOffset).toFixed(1)},${py(d.correctedBandLow).toFixed(1)}`),
  ].join(' ');

  const yTicks = [
    minY,
    Math.round((minY + (maxY - minY) * 0.33) / 5) * 5,
    Math.round((minY + (maxY - minY) * 0.66) / 5) * 5,
    maxY,
  ];

  const activeDay =
    snapshot.forecast7Days[selectedDayIdx] ||
    snapshot.forecast7Days[snapshot.forecast7Days.length - 1];

  const totalFilteredCount =
    filteredCounts.true_mastery +
    filteredCounts.pseudo_mastery +
    filteredCounts.lucky_guess +
    filteredCounts.unmastered;

  const criterionCounts = useMemo(() => {
    const map: Record<PseudoCriterionId, number> = {
      rush_plus_variant_fail: 0,
      orig_right_variant_wrong: 0,
      oral_30s_unclear: 0,
      spaced_retrieval_fail: 0,
      context_transfer_collapse: 0,
    };
    snapshot.vulnerabilities
      .filter((v) => subjFilter === 'all' || v.subj === subjFilter)
      .forEach((v) => {
        v.triggeredCriteria.forEach((cid) => {
          map[cid] += 1;
        });
      });
    return map;
  }, [snapshot.vulnerabilities, subjFilter]);

  return (
    <div className="space-y-6">
      {/* 4-Metric Digital Twin Hero Strip (Score Intervals, not single point) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">当下真实得分预测区间</span>
            <Activity className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-slate-900">
              {snapshot.effectiveBandNow[0]}–{snapshot.effectiveBandNow[1]}
            </span>
            <span className="text-xs font-semibold text-slate-600">分</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed font-mono-num">
            表面虚分区间 {snapshot.surfaceBandNow[0]}–{snapshot.surfaceBandNow[1]} · 稳固度{' '}
            {snapshot.behaviorProfile.totalAssessedCount > 0
              ? `${snapshot.trueStabilityPct}%`
              : '待采集'}
          </p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-rose-800">
            <span className="font-semibold">红色假会警报与脆弱敞口</span>
            <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-rose-700">
              -{snapshot.volatileScoreRisk.toFixed(1)}
            </span>
            <span className="text-xs font-medium text-rose-900">分考场易失守敞口</span>
          </div>
          <p className="text-[11px] text-rose-800/90 leading-relaxed font-mono-num">
            {snapshot.isColdStartObservedOnly
              ? `前 ${snapshot.coldStartThreshold} 题仅观察 (${snapshot.totalAssessedCount}/${snapshot.coldStartThreshold})`
              : `警报 ${filteredVulnerabilities.length} 项 · 漏洞关闭率 ${snapshot.closureRatePct}%`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">答题行为遥测画像</span>
            <Clock className="h-3.5 w-3.5 text-cyan-700" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-slate-900">
              {snapshot.behaviorProfile.telemetryCount > 0
                ? `${snapshot.behaviorProfile.avgTimeSec}s`
                : '0 题'}
            </span>
            <span className="font-mono-num text-xs text-slate-500">
              均题时 · 停顿 {snapshot.behaviorProfile.avgPauses} 处 · 改选 {snapshot.behaviorProfile.totalSwitches} 次
            </span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed truncate font-mono-num" title={snapshot.behaviorProfile.switchVerdict}>
            求助 {snapshot.behaviorProfile.helpRatePct}% · 看解析 {snapshot.behaviorProfile.explainViewPct}% · 草稿 {snapshot.behaviorProfile.scratchpadRatePct}% · {snapshot.behaviorProfile.switchVerdict}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">7 天纠偏后预测分数区间</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-emerald-700">
              {snapshot.forecastDay7CorrectedBand[0]}–{snapshot.forecastDay7CorrectedBand[1]}
            </span>
            <span className="text-xs font-medium text-slate-600">
              分（净差 +{snapshot.netDelta7Day.toFixed(1)}）
            </span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed font-mono-num">
            放任假会区间 {snapshot.forecastDay7UncorrectedBand[0]}–{snapshot.forecastDay7UncorrectedBand[1]} 分 · 波动 ±{snapshot.examSwingAmplitude}
          </p>
        </div>
      </div>

      {/* 7-Day Dual-Trajectory Interval Forecast Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              未来 7 天分数区间预测（排雷纠偏区间 vs 放任假会退化区间）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              点击任意预测日查看分数区间上下限；绿色阴影为补漏后稳固得分区间，琥珀阴影为未消除假会/蒙对的考场波动区间
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowVolatilityBand((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              showVolatilityBand
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{showVolatilityBand ? '隐藏区间波动带' : '显示区间波动带'}</span>
          </button>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
            {yTicks.map((v, i) => (
              <g key={`${v}-${i}`}>
                <line x1={L} y1={py(v)} x2={W - R} y2={py(v)} stroke="#e2e8f0" />
                <text x={10} y={py(v) + 4} fill="#64748b" fontSize="10" className="font-mono-num">
                  {v}
                </text>
              </g>
            ))}

            {showVolatilityBand && (
              <>
                <polygon
                  points={uncorrBandPolygonPts}
                  fill="#f59e0b"
                  fillOpacity="0.14"
                />
                <polygon
                  points={corrBandPolygonPts}
                  fill="#059669"
                  fillOpacity="0.14"
                />
              </>
            )}

            <polyline
              points={uncorrPts}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <polyline
              points={corrPts}
              fill="none"
              stroke="#059669"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />

            {snapshot.forecast7Days.map((pt) => {
              const isSelected = pt.dayOffset === selectedDayIdx;
              const xPos = px(pt.dayOffset);
              const yCorr = py(pt.correctedScore);
              const yUncorr = py(pt.uncorrectedScore);
              return (
                <g
                  key={pt.dayOffset}
                  onClick={() => setSelectedDayIdx(pt.dayOffset)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <line
                      x1={xPos}
                      y1={T}
                      x2={xPos}
                      y2={H - B}
                      stroke="#2563eb"
                      strokeDasharray="3 3"
                      strokeOpacity="0.6"
                    />
                  )}
                  <circle
                    cx={xPos}
                    cy={yUncorr}
                    r={isSelected ? 4.5 : 3}
                    fill="#ffffff"
                    stroke="#64748b"
                    strokeWidth="1.8"
                  />
                  <circle
                    cx={xPos}
                    cy={yCorr}
                    r={isSelected ? 5.5 : 4}
                    fill="#ffffff"
                    stroke="#059669"
                    strokeWidth="2.4"
                  />
                  <text
                    x={xPos}
                    y={yCorr - 9}
                    textAnchor="middle"
                    fill="#065f46"
                    fontSize="9.5"
                    fontWeight="700"
                    className="font-mono-num"
                  >
                    {pt.correctedBandLow}–{pt.correctedBandHigh}
                  </text>
                  <text
                    x={xPos}
                    y={H - 10}
                    textAnchor="middle"
                    fill={isSelected ? '#1d4ed8' : pt.isRecoveryDay ? '#059669' : '#64748b'}
                    fontSize="10"
                    fontWeight={isSelected ? '700' : '500'}
                    className="font-mono-num"
                  >
                    {pt.dateLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="mt-2 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                <span className="h-0.5 w-4 bg-emerald-600 inline-block" /> 纠偏后预测区间：
                <span className="font-mono-num">
                  {activeDay.correctedBandLow}–{activeDay.correctedBandHigh} 分
                </span>
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-400 inline-block" /> 放任假会区间：
                <span className="font-mono-num">
                  {activeDay.uncorrectedBandLow}–{activeDay.uncorrectedBandHigh} 分
                </span>
              </span>
            </div>
            <div className="text-xs font-medium text-blue-800">
              {activeDay.dateLabel}（{activeDay.dateIso}）：{activeDay.driverNote}
            </div>
          </div>
        </div>
      </div>

      {/* Red Pseudo-Mastery Alert List */}
      <div className="rounded-xl border border-rose-300 bg-rose-50/40 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-rose-950 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-600" />
              红色「假会警报」清单（{filteredVulnerabilities.length} 项高危警报）
            </h3>
            <p className="text-xs text-rose-800/80 mt-0.5">
              按 5 项硬判据揪出伪掌握：原题对变式错 · 30秒口述不清 · 间隔提取失败 · 换情境就崩 · 用时极短+变式失守蒙对
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs">
            <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
              漏洞关闭率 {snapshot.closureRatePct}%（已消警 {snapshot.resolvedAlertsCount} 项）
            </span>
            <span className="font-bold text-rose-700">
              总潜在失分风险 {filteredVulnerabilities.reduce((a, b) => a + b.scoreAtRisk, 0).toFixed(1)} 分
            </span>
          </div>
        </div>

        {snapshot.isColdStartObservedOnly && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-950 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                冷启动期「待观察」策略生效中（当前累计已评估 {snapshot.totalAssessedCount}/{snapshot.coldStartThreshold} 题 · 前 {snapshot.coldStartThreshold} 题只静默观察，不拉红色假会警报）
              </span>
              {snapshot.observedVulnerabilities.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowObservedCandidates((v) => !v)}
                  className="rounded border border-blue-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-50 cursor-pointer whitespace-nowrap"
                >
                  {showObservedCandidates
                    ? '隐藏待观察候选'
                    : `静默观察候选 (${snapshot.observedVulnerabilities.length})`}
                </button>
              )}
            </div>
            {showObservedCandidates && snapshot.observedVulnerabilities.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                {snapshot.observedVulnerabilities.slice(0, 6).map((ov) => (
                  <div
                    key={ov.id}
                    className="rounded border border-blue-200 bg-white px-3 py-2 text-[11px] text-slate-700"
                  >
                    <span className="font-bold text-slate-900">{ov.subjName}·{ov.chapName}</span> · {ov.kindLabel}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Criterion filter tabs */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setCriterionFilter('all')}
            className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              criterionFilter === 'all'
                ? 'border-rose-700 bg-rose-700 text-white'
                : 'border-rose-200 bg-white text-rose-800 hover:bg-rose-50'
            }`}
          >
            全部警报 ({snapshot.vulnerabilities.filter((v) => subjFilter === 'all' || v.subj === subjFilter).length})
          </button>
          {(Object.keys(PSEUDO_CRITERION_META) as PseudoCriterionId[]).map((cid) => {
            const meta = PSEUDO_CRITERION_META[cid];
            const cnt = criterionCounts[cid];
            return (
              <button
                key={cid}
                type="button"
                onClick={() => setCriterionFilter(cid)}
                className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap shrink-0 font-mono-num ${
                  criterionFilter === cid
                    ? 'border-rose-700 bg-rose-700 text-white'
                    : 'border-rose-200 bg-white text-rose-800 hover:bg-rose-50'
                }`}
              >
                {meta.short} ({cnt})
              </button>
            );
          })}
        </div>

        {filteredVulnerabilities.length === 0 ? (
          <div className="rounded-lg border border-dashed border-rose-200 bg-white/80 p-5 text-xs text-slate-600 space-y-1.5">
            <div className="font-bold text-rose-900">
              {snapshot.isColdStartObservedOnly
                ? `冷启动安全观察中（已记录 ${snapshot.totalAssessedCount}/${snapshot.coldStartThreshold} 题），暂不发出红色误报`
                : '当前筛选下暂无「假会 / 蒙对 / 迁移失败」警报'}
            </div>
            <p className="leading-relaxed">
              系统交叉监测随堂自测、30 秒合书口述、跨天 FSRS/错题回炉与新情境题表现：达到校准阈值后，一旦触发「用时极短蒙对」「原题对变式错」「30s口述卡壳」「间隔后忘回」或「换情境崩溃」，这里会立即拉响红色警报。
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredVulnerabilities.slice(0, 15).map((v) => {
              const lesson = v.lessonId ? LESSON_MAP[v.lessonId] : undefined;
              const ink = SUBJECT_INK[v.subj];
              const dims = v.dimensions;
              return (
                <div
                  key={v.id}
                  className={`rounded-xl border p-4 space-y-2.5 ${
                    v.severity === 'critical'
                      ? 'border-rose-400 bg-white shadow-xs'
                      : 'border-rose-200 bg-white/95'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-rose-400 bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white whitespace-nowrap shrink-0">
                        {v.severity === 'critical' ? '红色急警' : '假会警报'}
                      </span>
                      <span className="font-bold" style={{ color: ink }}>
                        {v.subjName}
                      </span>
                      {v.kcId && (
                        <span className="font-mono-num text-[11px] font-semibold text-blue-700">
                          {v.kcId}
                        </span>
                      )}
                      <span className="font-semibold text-slate-900">{v.chapName}</span>
                      <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-bold text-rose-900">
                        {v.kindLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono-num text-[11px]">
                      <span className="font-bold text-rose-700">风险 -{v.scoreAtRisk} 分</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">修补约 {v.patchCostMins} min</span>
                    </div>
                  </div>

                  {v.criteriaLabels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {v.criteriaLabels.map((lbl, idx) => (
                        <span
                          key={idx}
                          className="rounded border border-rose-200 bg-rose-50/70 px-2 py-0.5 font-semibold text-rose-800"
                        >
                          判据：{lbl}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-xs font-medium text-slate-800 leading-relaxed">
                    <SciText text={v.pointText} />
                  </p>

                  {dims && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                      <div>
                        <div className="flex justify-between text-slate-600">
                          <span>存储强度</span>
                          <span className="font-mono-num font-bold text-slate-900">{dims.storageStrength}</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                          <div className="h-full bg-blue-600" style={{ width: `${dims.storageStrength}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-slate-600">
                          <span>提取强度</span>
                          <span className="font-mono-num font-bold text-slate-900">{dims.retrievalStrength}</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                          <div className="h-full bg-cyan-600" style={{ width: `${dims.retrievalStrength}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-slate-600">
                          <span>迁移强度</span>
                          <span className={`font-mono-num font-bold ${dims.transferStrength < 55 ? 'text-rose-700' : 'text-slate-900'}`}>
                            {dims.transferStrength}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full ${dims.transferStrength < 55 ? 'bg-rose-600' : 'bg-indigo-600'}`}
                            style={{ width: `${dims.transferStrength}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-slate-600">
                          <span>稳定性</span>
                          <span className={`font-mono-num font-bold ${dims.stability < 60 ? 'text-rose-700' : 'text-slate-900'}`}>
                            {dims.stability}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full ${dims.stability < 60 ? 'bg-amber-600' : 'bg-emerald-600'}`}
                            style={{ width: `${dims.stability}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
                      <span className="font-semibold text-slate-500">假象信号：</span>
                      <span className="text-slate-800 font-medium">{v.illusionSignal}</span>
                    </div>
                    <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2">
                      <span className="font-semibold text-rose-800">失守实证：</span>
                      <span className="text-rose-950 font-medium">{v.collapseSignal}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      {onSetPointMastery && v.pointMastery === 2 && (
                        <button
                          type="button"
                          onClick={() => onSetPointMastery(v.chapId, v.ptIdx, 1)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer"
                        >
                          <ArrowDownRight className="h-3.5 w-3.5" />
                          <span>降级为「模糊」重算今日 ROI</span>
                        </button>
                      )}
                      {v.pointMastery < 2 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          已纳入薄弱队列（当前：{v.pointMastery === 1 ? '模糊' : '未掌握'}）
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {lesson && onOpenLesson && (
                        <button
                          type="button"
                          onClick={() => onOpenLesson(lesson.id)}
                          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>回第 {lesson.no} 讲重推 + 30s口述</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                      {onOpenPractice && (
                        <button
                          type="button"
                          onClick={() => onOpenPractice(v.lessonId || '')}
                          className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                        >
                          <Crosshair className="h-3.5 w-3.5" />
                          <span>重刷变式/迁移题</span>
                        </button>
                      )}
                      {onResolveAlert && (
                        <button
                          type="button"
                          onClick={() => onResolveAlert(v.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>变式已通过 · 消警</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Per-KC 4D Memory & Transfer Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-600" />
              KC 四维学情状态（存储强度 / 提取强度 / 迁移强度 / 稳定性）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              每个知识点单独存储四维分值，精准区分「真会 / 假会 / 蒙对 / 换情境迁移失败」
            </p>
          </div>
          <div className="flex flex-wrap gap-1 text-xs">
            {(
              [
                { id: 'all', label: '全部状态' },
                { id: 'transfer_failure', label: '迁移失败' },
                { id: 'lucky_guess', label: '蒙对' },
                { id: 'pseudo_mastery', label: '假会' },
                { id: 'true_mastery', label: '真会' },
              ] as { id: VerdictFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setVerdictFilter(tab.id)}
                className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  verdictFilter === tab.id
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">KC 节点与教材页</th>
                <th className="py-2 pr-3">判定结论</th>
                <th className="py-2 pr-3">存储强度</th>
                <th className="py-2 pr-3">提取强度</th>
                <th className="py-2 pr-3">迁移强度</th>
                <th className="py-2 pr-3">稳定性</th>
                <th className="py-2">触发判据 / 复练</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredKcDimensions.slice(0, 18).map((row) => {
                const vMeta = VERDICT_META[row.verdict];
                return (
                  <tr key={row.kcId} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold" style={{ color: SUBJECT_INK[row.subj] }}>
                          {row.subjName}
                        </span>
                        <span className="font-mono-num text-[11px] font-semibold text-blue-700">
                          {row.kcId}
                        </span>
                      </div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        <SciText text={row.title} />
                      </div>
                      <div className="text-[11px] text-slate-500">{row.textbookPages}</div>
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${vMeta.badgeCls}`}>
                        {row.verdictLabel}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num font-bold text-slate-900">
                      {row.storageStrength}
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num font-bold text-cyan-800">
                      {row.retrievalStrength}
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num font-bold">
                      <span className={row.transferStrength < 55 ? 'text-rose-700' : 'text-indigo-800'}>
                        {row.transferStrength}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num font-bold">
                      <span className={row.stability < 60 ? 'text-rose-700' : 'text-emerald-700'}>
                        {row.stability}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {row.triggeredCriteria.length > 0 ? (
                            row.triggeredCriteria.map((cid) => (
                              <span
                                key={cid}
                                className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800"
                              >
                                {PSEUDO_CRITERION_META[cid].short}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-slate-400">四维无警报</span>
                          )}
                        </div>
                        {row.lessonId && onOpenLesson && (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(row.lessonId!)}
                            className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                          >
                            回第{row.lessonNo}讲 →
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom 2-Col: 4-Class Quadrant Breakdown + Behavioral Trap Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                真会 / 假会 / 蒙对 / 未掌握 · 题目行为明细
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                每题自动附加孪生角标（如「这题你蒙对了」「假会警报」「迁移失守」）与用时停顿记录
              </p>
            </div>
            <div className="flex flex-wrap gap-1 text-xs">
              {(
                [
                  { id: 'all', label: `全部 (${totalFilteredCount})` },
                  { id: 'true_mastery', label: `真会 (${filteredCounts.true_mastery})` },
                  { id: 'pseudo_mastery', label: `假会 (${filteredCounts.pseudo_mastery})` },
                  { id: 'lucky_guess', label: `蒙对 (${filteredCounts.lucky_guess})` },
                  { id: 'unmastered', label: `未掌握 (${filteredCounts.unmastered})` },
                ] as { id: QuadFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQuadFilter(tab.id)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer font-mono-num ${
                    quadFilter === tab.id
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEvaluated.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              当前筛选条件下暂无已评估题目记录。
            </div>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {filteredEvaluated.slice(0, 40).map((it) => {
                const meta = MASTERY_CLASS_META[it.masteryClass];
                return (
                  <div
                    key={it.key}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <QuestionTwinCornerBadge resolvedEvent={it} />
                        <span className="font-bold" style={{ color: SUBJECT_INK[it.subj] }}>
                          {it.subjName}
                        </span>
                        {it.kcId && (
                          <span className="font-mono-num text-[11px] font-semibold text-blue-700">
                            {it.kcId}
                          </span>
                        )}
                        <span className="font-semibold text-slate-900 truncate">
                          {it.label}
                        </span>
                        {it.difficultyLabel && (
                          <span className="text-[11px] text-slate-500">
                            · {it.difficultyLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-2">
                        <span>{it.reasonText}</span>
                        {it.trap && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-rose-700 font-medium">错因：{it.trap}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 font-mono-num text-[11px] shrink-0">
                      {it.hasTelemetry ? (
                        <span className="text-slate-600">
                          {it.timeSec}s · 停顿{it.pauseCount || 0} · 改选{it.answerSwitches}
                          {it.helpRequested ? ' · 求助' : ''}
                          {it.viewedExplanation ? ' · 看解析' : ''}
                          {it.hasScratchpad ? ' · 草稿' : ''}
                        </span>
                      ) : (
                        <span className="text-slate-400">历史记录</span>
                      )}
                      <span className={`font-bold ${meta.textCls}`}>
                        稳固 {it.stabilityScore}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4 text-rose-600" /> 高频错因根因统计
            </h3>
            <span className="font-mono-num text-xs text-slate-500">
              Top {snapshot.behaviorProfile.topTraps.length}
            </span>
          </div>

          {snapshot.behaviorProfile.topTraps.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-xs text-slate-500">
              暂无错因样本。作答出错或记录主观大题错因后，系统会自动汇总“概念混淆 / 推导跳步 / 审题失误”等真实诱因。
            </div>
          ) : (
            <div className="space-y-3">
              {snapshot.behaviorProfile.topTraps.map((row) => (
                <div
                  key={row.trap}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{row.trap}</span>
                    <span className="font-mono-num font-bold text-rose-700">
                      {row.count} 次 ({row.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-rose-500"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{row.advice}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
