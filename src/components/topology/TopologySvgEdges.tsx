import React from 'react';
import { SimLink, mixHex } from './topologyHelpers';

interface TopologySvgEdgesProps {
  links: SimLink[];
  selectedEdgeId: string | null;
  selectedLessonId: string;
  activeEdges: Set<string>;
  nodeDepthMap: Record<string, number>;
  weakNodeIds: Set<string>;
  pointerDownPosRef: React.MutableRefObject<{ x: number; y: number } | null>;
  shouldHandleTap: (fromPointerUp: boolean) => boolean;
  onSelectEdge: (edge: SimLink) => void;
}

export const TopologySvgEdges: React.FC<TopologySvgEdgesProps> = React.memo(
  ({
    links,
    selectedEdgeId,
    selectedLessonId,
    activeEdges,
    nodeDepthMap,
    weakNodeIds,
    pointerDownPosRef,
    shouldHandleTap,
    onSelectEdge,
  }) => (
    <g className="sim-edges">
      {links.map((lk) => {
        const isSelectedEdge = selectedEdgeId === lk.id;
        const isIncident = activeEdges.has(lk.id);
        const hasActiveSelection = Boolean(selectedEdgeId || selectedLessonId);
        const srcDepth = nodeDepthMap[lk.sourceId] ?? 0;
        const tgtDepth = nodeDepthMap[lk.targetId] ?? 0;
        const avgDepth = (srcDepth + tgtDepth) / 2;
        const hasWeakEndpoint =
          weakNodeIds.has(lk.sourceId) || weakNodeIds.has(lk.targetId);

        const depStrength = lk.supportStrength ?? 0;
        const isDep = lk.kind === 'dep';

        const baseDepthStroke = isDep
          ? depStrength >= 0.88
            ? '#4338ca'
            : depStrength >= 0.72
              ? '#0284c7'
              : '#64748b'
          : lk.kind === 'cross'
            ? mixHex('#93a8c7', '#1e3a8a', Math.pow(avgDepth, 0.85))
            : lk.kind === 'causal'
              ? mixHex('#b6c6db', '#133682', Math.pow(avgDepth, 0.8))
              : mixHex('#cbd5e1', '#1e40af', Math.pow(avgDepth, 0.85));

        const depthAwareStroke =
          !isDep && hasWeakEndpoint && avgDepth > 0.05
            ? mixHex(baseDepthStroke, '#b91c1c', 0.42)
            : baseDepthStroke;

        const strokeColor = isSelectedEdge
          ? isDep
            ? '#4f46e5'
            : '#0284c7'
          : isIncident
            ? isDep
              ? '#4f46e5'
              : lk.kind === 'cross'
                ? '#2563eb'
                : '#0284c7'
            : depthAwareStroke;

        const baseKindWidth = lk.kind === 'sub' || lk.kind === 'hub' ? 1.0 : 1.15;
        const strokeWidth = isSelectedEdge
          ? 3.6
          : isIncident
            ? isDep
              ? Number((2.4 + depStrength * 2.0).toFixed(2))
              : lk.kind === 'sub'
                ? 2.25
                : 2.7
            : isDep
              ? Number((1.15 + depStrength * 2.05).toFixed(2))
              : Number((baseKindWidth + avgDepth * 1.18).toFixed(2));

        const passiveOpacity = isDep
          ? Number((0.34 + depStrength * 0.48).toFixed(2))
          : Number((0.22 + avgDepth * 0.6).toFixed(2));

        const strokeOpacity = isSelectedEdge
          ? 1
          : isIncident
            ? 0.96
            : selectedEdgeId
              ? 0.12
              : hasActiveSelection
                ? Math.min(passiveOpacity, 0.36)
                : passiveOpacity;

        const marker =
          lk.kind === 'hub' || lk.kind === 'sub'
            ? undefined
            : isSelectedEdge || isIncident
              ? isDep
                ? 'url(#sim-arrow-dep)'
                : 'url(#sim-arrow-glow)'
              : isDep
                ? depStrength >= 0.72
                  ? 'url(#sim-arrow-dep)'
                  : 'url(#sim-arrow-muted)'
                : avgDepth >= 0.55
                  ? lk.kind === 'cross'
                    ? 'url(#sim-arrow-amber)'
                    : 'url(#sim-arrow-blue)'
                  : links.length > 90
                    ? undefined
                    : 'url(#sim-arrow-muted)';

        return (
          <g key={lk.id}>
            <path
              data-edge-id={lk.id}
              className="sim-edge-vis pointer-events-none"
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeOpacity={strokeOpacity}
              strokeDasharray={
                lk.kind === 'cross'
                  ? '6 4'
                  : lk.kind === 'sub' && !isIncident
                    ? '3 3'
                    : isDep && depStrength < 0.72 && !isIncident
                      ? '5 3'
                      : undefined
              }
              markerEnd={marker}
            />
            {(isSelectedEdge || isIncident) && lk.kind !== 'hub' && (
              <>
                <path
                  data-edge-id={lk.id}
                  className="sim-edge-flow pointer-events-none"
                  fill="none"
                  stroke={isDep ? '#818cf8' : '#38bdf8'}
                  strokeWidth={isSelectedEdge ? 6.4 : 4.8}
                  strokeOpacity={0.18}
                  strokeLinecap="round"
                />
                <path
                  data-edge-id={lk.id}
                  className="sim-edge-flow pointer-events-none topology-stream-flow"
                  fill="none"
                  stroke={isDep ? '#6366f1' : '#0ea5e9'}
                  strokeWidth={isSelectedEdge ? 2.7 : 2.1}
                  strokeOpacity={0.92}
                  strokeLinecap="round"
                />
                <path
                  data-edge-id={lk.id}
                  className="sim-edge-flow pointer-events-none topology-stream-ripple"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth={isSelectedEdge ? 1.5 : 1.2}
                  strokeOpacity={0.94}
                  strokeLinecap="round"
                />
              </>
            )}
            <path
              data-edge-id={lk.id}
              className="sim-edge-hit cursor-pointer"
              fill="none"
              stroke="transparent"
              strokeWidth={22}
              onPointerDown={(e) => {
                pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                const start = pointerDownPosRef.current;
                if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) {
                  e.stopPropagation();
                  if (shouldHandleTap(true)) onSelectEdge(lk);
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (shouldHandleTap(false)) onSelectEdge(lk);
              }}
            />
            {(isSelectedEdge || (lk.kind !== 'hub' && lk.kind !== 'sub' && isIncident)) && (
              <text
                data-edge-id={lk.id}
                className="sim-edge-tag pointer-events-none select-none"
                textAnchor="middle"
                fontSize={isSelectedEdge ? '11' : '10'}
                fontWeight="700"
                fill={isDep ? '#3730a3' : lk.kind === 'cross' ? '#1e3a8a' : '#0369a1'}
                stroke="#ffffff"
                strokeWidth="3.5"
                paintOrder="stroke"
              >
                {isDep
                  ? `支撑 ${Math.round(depStrength * 100)}%`
                  : lk.kind === 'cross'
                    ? lk.crossLink?.concept || '跨科同构'
                    : lk.why.slice(0, 12) + (lk.why.length > 12 ? '…' : '')}
              </text>
            )}
          </g>
        );
      })}
    </g>
  )
);
