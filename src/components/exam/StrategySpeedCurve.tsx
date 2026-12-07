import React, { useMemo, useState } from 'react';
import { Activity, AlertOctagon, BarChart3 } from 'lucide-react';
import { ExamStrategyPlan } from '../../types/workbench';

interface StrategySpeedCurveProps {
  plan: ExamStrategyPlan;
}

export const StrategySpeedCurve: React.FC<StrategySpeedCurveProps> = ({ plan }) => {
  const [curveMode, setCurveMode] = useState<'rate' | 'cumulative'>('rate');
  const [hoveredPtIdx, setHoveredPtIdx] = useState<number | null>(null);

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

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      maxY,
      baseLinePath,
      personalLinePath,
      mappedPts,
    };
  }, [plan.speedProfile.points, plan.totalMinutes, plan.fullScore, curveMode]);

  const inspectedPt =
    hoveredPtIdx !== null
      ? chartGeom.mappedPts[hoveredPtIdx] || null
      : chartGeom.mappedPts[chartGeom.mappedPts.length - 1] || null;

  return (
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
                    <div className="text-[11px] text-slate-500">
                      {row.questionTypeLabel}
                    </div>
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

        <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-3">
          <svg
            viewBox={`0 0 ${chartGeom.W} ${chartGeom.H}`}
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label="个人每分钟得分曲线对比全国二卷基线"
          >
            {[0.25, 0.5, 0.75, 1].map((frac) => {
              const y =
                chartGeom.padT +
                (chartGeom.H - chartGeom.padT - chartGeom.padB) * (1 - frac);
              const val = (chartGeom.maxY * frac).toFixed(
                curveMode === 'rate' ? 1 : 0
              );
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
                    className="fill-slate-400 text-[11px] font-mono"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            <path
              d={chartGeom.baseLinePath}
              fill="none"
              stroke="#94A3B8"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <path
              d={chartGeom.personalLinePath}
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2.5"
            />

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
                  <circle cx={pt.x} cy={pt.yBase} r={3} fill="#94A3B8" />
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
                    className="fill-slate-500 text-[11px] font-mono"
                  >
                    {pt.minute}m
                  </text>
                </g>
              );
            })}
          </svg>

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
                <span
                  className={
                    inspectedPt.isBlackHole ? 'text-red-700' : 'text-blue-700'
                  }
                >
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
                  <b className="text-red-700">{bh.scorePerMin}</b> vs{' '}
                  {bh.baselineScorePerMin} 分/m
                </div>
                <div className="text-[11px] text-slate-700 leading-relaxed">
                  {bh.remedy}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
