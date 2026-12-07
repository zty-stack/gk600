import React, { useImperativeHandle, useState } from 'react';
import { HoveredNodeInfo } from './topologyHelpers';

export interface TopologyHoverCardHandle {
  show: (info: HoveredNodeInfo) => void;
  hide: (id?: string) => void;
}

export const TopologyHoverCard = React.memo(
  React.forwardRef<TopologyHoverCardHandle, { maxWidthRef: React.MutableRefObject<number> }>(
    ({ maxWidthRef }, ref) => {
      const [info, setInfo] = useState<HoveredNodeInfo | null>(null);

      useImperativeHandle(
        ref,
        () => ({
          show: (next) => setInfo(next),
          hide: (id) =>
            setInfo((prev) => {
              if (!prev) return null;
              if (id && prev.id !== id) return prev;
              return null;
            }),
        }),
        []
      );

      if (!info) return null;
      const maxWidth = maxWidthRef.current || 720;
      const clampedX = Math.round(Math.max(132, Math.min(maxWidth - 132, info.x)));
      const clampedY = Math.round(info.y);

      return (
        <div
          role="status"
          aria-live="polite"
          style={{
            left: 0,
            top: 0,
            willChange: 'transform',
            transform: info.placeBelow
              ? `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, 0)`
              : `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -100%)`,
          }}
          className="pointer-events-none absolute z-30 w-64 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-xs"
        >
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span
              className={`font-semibold ${
                info.isMastered
                  ? 'text-emerald-700'
                  : info.heatLabel === '错题高热'
                  ? 'text-red-700'
                  : 'text-sky-700'
              }`}
            >
              {info.heatLabel} · {info.subjectName}
            </span>
            <span className="font-mono-num font-bold text-blue-900">
              {info.isMastered ? `真题关联 ${info.relevancePct}%` : `掌握深度 ${info.depthPct}%`}
            </span>
          </div>
          <div className="mt-1 text-xs font-bold text-slate-900 truncate">{info.title}</div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${
                info.heatLabel === '错题高热'
                  ? 'bg-red-600'
                  : info.isMastered
                  ? 'bg-emerald-600'
                  : 'bg-blue-900'
              }`}
              style={{
                width: `${info.isMastered ? info.relevancePct : info.depthPct}%`,
              }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-600 font-mono-num truncate">
            {info.practicedCount > 0
              ? `实练对 ${info.correctCount}/${info.practicedCount} 题 (${info.accuracyPct}%) · 深度 ${info.depthPct}%`
              : info.kind === 'lesson'
              ? `真题 ${info.realCount} 道 · 特训 ${info.drillCount} 道 · ${info.yearsLabel}`
              : `${info.yearsLabel} · 关联 ${info.realCount} 个考年`}
          </div>
        </div>
      );
    }
  )
);
