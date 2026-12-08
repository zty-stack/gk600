import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { DigitalTwinSnapshot } from '../../utils/digitalTwinEngine';

interface DigitalTwinForecastChartProps {
  snapshot: DigitalTwinSnapshot;
}

export const DigitalTwinForecastChart: React.FC<DigitalTwinForecastChartProps> = ({
  snapshot,
}) => {
  const [showVolatilityBand, setShowVolatilityBand] = useState(true);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(7);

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

  return (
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
              <text x={10} y={py(v) + 4} fill="#64748b" fontSize="11" className="font-mono-num">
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
                  fontSize="11"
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
                  fontSize="11"
                  fontWeight={isSelected ? '700' : '500'}
                  className="font-mono-num"
                >
                  {pt.dateLabel}
                </text>
              </g>
            );
          })}
        </svg>

        {activeDay && (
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
        )}
      </div>
    </div>
  );
};
