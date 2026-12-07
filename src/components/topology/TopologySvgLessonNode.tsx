import React from 'react';
import {
  SUBJECTS,
  SUBJECT_INK,
  type LessonConnections,
  type LessonMasteryInfo,
} from '../../data/curriculum';
import { DeepBranchNode, TertiaryFormulaNode } from '../../data/deepTopology';
import { Lesson } from '../../types/workbench';
import { SciSvgText, truncateSciLabel } from '../../utils/sciText';
import {
  DiagramInnerPaths,
  LESSON_TO_DIAGRAM_KIND,
} from '../SubjectDiagrams';
import {
  HoveredNodeInfo,
  LessonHeatInfo,
  SimLink,
  SimNode,
  TopologyDepth,
  summarizeConceptLine,
} from './topologyHelpers';

interface TopologySvgLessonNodeProps {
  node: SimNode;
  selectedEdgeId: string | null;
  selectedEdge: SimLink | null;
  selectedLessonId: string;
  activeNodes: Set<string>;
  edgeRelationByNode: Record<string, 'incoming' | 'outgoing' | 'cross' | 'edge-end'>;
  masteryMap: Record<string, LessonMasteryInfo>;
  lessonHeatMap: Record<string, LessonHeatInfo>;
  examRelevanceMap: Record<
    string,
    { relevancePct: number; realCount: number; drillCount: number; yearsLabel: string }
  >;
  connCache: Record<string, LessonConnections>;
  lessonBranchStatsMap: Record<string, { branchCount: number; atomTotal: number }>;
  lessonIntuitionMap: Record<string, string>;
  expandedLessonIds: Record<string, boolean>;
  doesLessonMatch: (l: Lesson) => boolean;
  isFilterActive: boolean;
  depth: TopologyDepth;
  pointerDownPosRef: React.MutableRefObject<{ x: number; y: number } | null>;
  shouldHandleTap: (fromPointerUp: boolean) => boolean;
  onFocusKnowledgeNode: (
    kind: 'lesson' | 'branch' | 'atom',
    opts: { lessonId: string; branch?: DeepBranchNode; atom?: TertiaryFormulaNode }
  ) => void;
  onToggleLessonExpand: (lessonId: string) => void;
  onSelectLessonOnly: (lessonId: string) => void;
  scheduleHoverPreview: (
    targetEl: SVGGElement,
    buildInfo: (relX: number, topY: number, bottomY: number) => HoveredNodeInfo
  ) => void;
  cancelHoverPreview: (id?: string) => void;
}

export const TopologySvgLessonNode: React.FC<TopologySvgLessonNodeProps> = React.memo(
  ({
    node,
    selectedEdgeId,
    selectedEdge,
    selectedLessonId,
    activeNodes,
    edgeRelationByNode,
    masteryMap,
    lessonHeatMap,
    examRelevanceMap,
    connCache,
    lessonBranchStatsMap,
    lessonIntuitionMap,
    expandedLessonIds,
    doesLessonMatch,
    isFilterActive,
    depth,
    pointerDownPosRef,
    shouldHandleTap,
    onFocusKnowledgeNode,
    onToggleLessonExpand,
    onSelectLessonOnly,
    scheduleHoverPreview,
    cancelHoverPreview,
  }) => {
    const les = node.lesson;
    const m = les ? masteryMap[les.id] : undefined;
    if (!les || !m) return null;
    const heat = lessonHeatMap[les.id];
    const isMasteredLesson = m.status === 'mastered';
    const relMetrics = examRelevanceMap[les.id] || {
      relevancePct: 50,
      realCount: 0,
      drillCount: 0,
      yearsLabel: '教材核心映射',
    };
    const isSelectedNode = !selectedEdgeId && les.id === selectedLessonId;
    const isEdgeEndpoint =
      selectedEdge &&
      (selectedEdge.sourceId === les.id || selectedEdge.targetId === les.id);
    const relKind = edgeRelationByNode[les.id];
    const isHighlightedNeighbor = activeNodes.has(les.id);

    const matches = doesLessonMatch(les);
    const dimmedByFilter = isFilterActive && !matches && !isHighlightedNeighbor;
    const dimmedByEdge = Boolean(selectedEdgeId) && !isEdgeEndpoint;

    const conns = connCache[les.id];
    const examCount = (conns?.allRealItems.length || 0) + (conns?.drills.length || 0);
    const atomTotal = lessonBranchStatsMap[les.id]?.atomTotal || 0;
    const isExpanded = depth >= 2 || !!expandedLessonIds[les.id];

    const borderStroke =
      isSelectedNode || isEdgeEndpoint
        ? '#1e3a8a'
        : relKind === 'cross'
          ? '#3b5998'
          : relKind === 'incoming'
            ? '#1e40af'
            : relKind === 'outgoing'
              ? '#059669'
              : heat && (heat.depthScore >= 0.04 || heat.isWeakHeat)
                ? heat.borderColor
                : m.stroke;

    const nodeFill =
      isSelectedNode || isEdgeEndpoint
        ? '#eff6ff'
        : heat && (heat.depthScore >= 0.04 || heat.isWeakHeat)
          ? heat.fillColor
          : m.fill;

    const shortTitle = truncateSciLabel(les.short || les.title, 12);
    const intuitionText = lessonIntuitionMap[les.id] || summarizeConceptLine(les.sub, 15);
    const diagKind = LESSON_TO_DIAGRAM_KIND[les.id] || 'default';

    return (
      <g
        data-node-id={node.id}
        className="sim-node-g cursor-pointer"
        opacity={dimmedByFilter ? 0.22 : dimmedByEdge ? 0.3 : 1}
        onPointerEnter={(e) => {
          if (!isMasteredLesson && (!heat || heat.practicedCount === 0)) return;
          scheduleHoverPreview(e.currentTarget, (relX, topY, bottomY) => ({
            id: node.id,
            kind: 'lesson',
            title: `第 ${les.no} 讲 · ${les.title}`,
            subjectName: SUBJECTS[les.chain].name,
            relevancePct: relMetrics.relevancePct,
            realCount: relMetrics.realCount,
            drillCount: relMetrics.drillCount,
            yearsLabel: relMetrics.yearsLabel,
            practicedCount: heat?.practicedCount || 0,
            correctCount: heat?.correctCount || 0,
            accuracyPct: heat?.accuracyPct ?? null,
            depthPct: heat?.depthPct || 0,
            heatLabel: isMasteredLesson ? '已掌握' : heat?.heatLabel || '推进中',
            isMastered: isMasteredLesson,
            x: relX,
            y: topY < 104 ? bottomY + 8 : topY - 8,
            placeBelow: topY < 104,
          }));
        }}
        onPointerLeave={() => cancelHoverPreview(node.id)}
        onPointerDown={(e) => {
          pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const start = pointerDownPosRef.current;
          if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) {
            e.stopPropagation();
            if (shouldHandleTap(true)) {
              onFocusKnowledgeNode('lesson', { lessonId: les.id });
            }
          }
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (shouldHandleTap(false)) {
            onFocusKnowledgeNode('lesson', { lessonId: les.id });
          }
        }}
      >
        <g
          className="sim-node-body"
          style={{ transformOrigin: `${node.w / 2}px ${node.h / 2}px` }}
        >
          {isMasteredLesson && (
            <rect
              className="sim-mastered-ring"
              x={-4}
              y={-4}
              width={node.w + 8}
              height={node.h + 8}
              rx={11}
              fill="none"
              stroke="#059669"
              strokeWidth={2}
            />
          )}
          {(isSelectedNode || isEdgeEndpoint) && (
            <rect
              x={-4}
              y={-4}
              width={node.w + 8}
              height={node.h + 8}
              rx={11}
              fill="none"
              stroke="#1e40af"
              strokeWidth={2.2}
              strokeOpacity={0.45}
            />
          )}
          <rect
            width={node.w}
            height={node.h}
            rx={8}
            fill={nodeFill}
            stroke={borderStroke}
            strokeWidth={isSelectedNode || isEdgeEndpoint || relKind ? 2.2 : 1.4}
          />
          {heat && heat.depthScore > 0.04 && (
            <rect
              x={4}
              y={node.h - 3.5}
              width={Math.max(10, (node.w - 8) * heat.depthScore)}
              height={2.5}
              rx={1.25}
              fill={heat.heatBarColor}
              opacity={0.85}
            />
          )}

          <rect
            x={6}
            y={7}
            width={34}
            height={44}
            rx={5}
            fill="#ffffff"
            stroke="#e2e8f0"
            strokeWidth={1}
          />
          <g transform="translate(9, 17)">
            <DiagramInnerPaths kind={diagKind} subject={les.chain} />
          </g>

          <circle cx={39} cy={9} r={6.5} fill={heat?.heatBarColor || m.stroke} />
          <text
            x={39}
            y={12.5}
            textAnchor="middle"
            fontSize="10"
            fontWeight="800"
            fill="#ffffff"
          >
            {m.symbol}
          </text>

          <text
            x={48}
            y={16}
            fontSize="10"
            fontWeight="700"
            fill={SUBJECT_INK[les.chain]}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            第{les.no}讲
          </text>
          {isMasteredLesson && (
            <text
              className="sim-hover-rel"
              x={node.w - 30}
              y={16}
              textAnchor="end"
              fontSize="10"
              fontWeight="700"
              fill="#047857"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              关联{relMetrics.relevancePct}%
            </text>
          )}
          {heat && heat.practicedCount > 0 ? (
            <text
              className={isMasteredLesson ? 'sim-default-stat' : undefined}
              x={node.w - 30}
              y={16}
              textAnchor="end"
              fontSize="10"
              fontWeight="700"
              fill={heat.isWeakHeat ? '#dc2626' : '#0369a1'}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              练{heat.correctCount}/{heat.practicedCount}
            </text>
          ) : examCount > 0 ? (
            <text
              className={isMasteredLesson ? 'sim-default-stat' : undefined}
              x={node.w - 30}
              y={16}
              textAnchor="end"
              fontSize="10"
              fontWeight="600"
              fill="#64748b"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              真×{examCount}
            </text>
          ) : null}
          <text
            x={48}
            y={32}
            fontSize="11.5"
            fontWeight={isSelectedNode ? '700' : '600'}
            fill="#0f172a"
          >
            <SciSvgText text={shortTitle} />
          </text>
          <text x={48} y={48} fontSize="10" fontWeight="500" fill="#475569">
            <SciSvgText text={truncateSciLabel(intuitionText, 14)} />
          </text>

          {depth === 1 && (
            <g
              onPointerUp={(e) => {
                e.stopPropagation();
                if (shouldHandleTap(true)) {
                  onSelectLessonOnly(les.id);
                  onToggleLessonExpand(les.id);
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (shouldHandleTap(false)) {
                  onSelectLessonOnly(les.id);
                  onToggleLessonExpand(les.id);
                }
              }}
              className="cursor-pointer"
            >
              <rect
                x={node.w - 25}
                y={11}
                width={20}
                height={36}
                rx={5}
                fill={isExpanded ? '#1e3a8a' : '#f1f5f9'}
                stroke={isExpanded ? '#1e3a8a' : '#cbd5e1'}
                strokeWidth={1}
              />
              <text
                x={node.w - 15}
                y={26}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill={isExpanded ? '#ffffff' : '#334155'}
              >
                {isExpanded ? '−' : '+'}
              </text>
              <text
                x={node.w - 15}
                y={40}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill={isExpanded ? '#dbeafe' : '#64748b'}
              >
                {atomTotal}
              </text>
            </g>
          )}
        </g>
      </g>
    );
  }
);
