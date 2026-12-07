import React from 'react';
import {
  CHAINS,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  type LessonConnections,
  type LessonMasteryInfo,
} from '../../data/curriculum';
import { DeepBranchNode, TertiaryFormulaNode } from '../../data/deepTopology';
import { Lesson, SubjectKey, WorkbenchState } from '../../types/workbench';
import { SciSvgText, truncateSciLabel } from '../../utils/sciText';
import {
  ATOM_KIND_META,
  DiagramInnerPaths,
} from '../SubjectDiagrams';
import {
  HoveredNodeInfo,
  LessonHeatInfo,
  SimLink,
  SimNode,
  SubjectHeatInfo,
  TopologyDepth,
  TreeScope,
  mixHex,
  summarizeConceptLine,
} from './topologyHelpers';
import { TopologySvgEdges } from './TopologySvgEdges';
import { TopologySvgLessonNode } from './TopologySvgLessonNode';

interface TopologySvgLayersProps {
  graphData: { nodes: SimNode[]; links: SimLink[] };
  selectedEdgeId: string | null;
  selectedEdge: SimLink | null;
  highlightSets: {
    activeNodes: Set<string>;
    activeEdges: Set<string>;
    edgeRelationByNode: Record<string, 'incoming' | 'outgoing' | 'cross' | 'edge-end'>;
  };
  nodeDepthMap: Record<string, number>;
  weakNodeIds: Set<string>;
  selectedLessonId: string;
  selectedBranch: DeepBranchNode | null;
  selectedAtom: TertiaryFormulaNode | null;
  collapsedSubjects: Record<string, boolean>;
  expandedLessonIds: Record<string, boolean>;
  expandedBranchIds: Record<string, boolean>;
  subjectStats: Record<
    SubjectKey,
    { lessons: number; secondaryAtoms: number; tertiaryFormulas: number }
  >;
  subjectHeatMap: Record<SubjectKey, SubjectHeatInfo>;
  lessonHeatMap: Record<string, LessonHeatInfo>;
  masteryMap: Record<string, LessonMasteryInfo>;
  examRelevanceMap: Record<
    string,
    { relevancePct: number; realCount: number; drillCount: number; yearsLabel: string }
  >;
  connCache: Record<string, LessonConnections>;
  lessonBranchStatsMap: Record<string, { branchCount: number; atomTotal: number }>;
  lessonIntuitionMap: Record<string, string>;
  doesLessonMatch: (l: Lesson) => boolean;
  isFilterActive: boolean;
  scope: TreeScope;
  depth: TopologyDepth;
  pts: WorkbenchState['pts'];
  pointerDownPosRef: React.MutableRefObject<{ x: number; y: number } | null>;
  shouldHandleTap: (fromPointerUp: boolean) => boolean;
  onSelectEdge: (edge: SimLink) => void;
  onFocusKnowledgeNode: (
    kind: 'lesson' | 'branch' | 'atom',
    opts: { lessonId: string; branch?: DeepBranchNode; atom?: TertiaryFormulaNode }
  ) => void;
  onToggleSubjectCollapse: (sk: SubjectKey) => void;
  onToggleLessonExpand: (lessonId: string) => void;
  onSelectLessonOnly: (lessonId: string) => void;
  scheduleHoverPreview: (
    targetEl: SVGGElement,
    buildInfo: (relX: number, topY: number, bottomY: number) => HoveredNodeInfo
  ) => void;
  cancelHoverPreview: (id?: string) => void;
}

export const TopologySvgLayers: React.FC<TopologySvgLayersProps> = React.memo(
  ({
    graphData,
    selectedEdgeId,
    selectedEdge,
    highlightSets,
    nodeDepthMap,
    weakNodeIds,
    selectedLessonId,
    selectedBranch,
    selectedAtom,
    collapsedSubjects,
    expandedLessonIds,
    expandedBranchIds,
    subjectStats,
    subjectHeatMap,
    lessonHeatMap,
    masteryMap,
    examRelevanceMap,
    connCache,
    lessonBranchStatsMap,
    lessonIntuitionMap,
    doesLessonMatch,
    isFilterActive,
    scope,
    depth,
    pts,
    pointerDownPosRef,
    shouldHandleTap,
    onSelectEdge,
    onFocusKnowledgeNode,
    onToggleSubjectCollapse,
    onToggleLessonExpand,
    onSelectLessonOnly,
    scheduleHoverPreview,
    cancelHoverPreview,
  }) => {
    return (
      <>
        <TopologySvgEdges
          links={graphData.links}
          selectedEdgeId={selectedEdgeId}
          selectedLessonId={selectedLessonId}
          activeEdges={highlightSets.activeEdges}
          nodeDepthMap={nodeDepthMap}
          weakNodeIds={weakNodeIds}
          pointerDownPosRef={pointerDownPosRef}
          shouldHandleTap={shouldHandleTap}
          onSelectEdge={onSelectEdge}
        />

        {/* Nodes Layer */}
        <g className="sim-nodes">
          {graphData.nodes.map((node) => {
            if (node.kind === 'subject') {
              const sk = node.subjectKey;
              const ink = SUBJECT_INK[sk];
              const bg = SUBJECT_BG[sk];
              const isCollapsed = !!collapsedSubjects[sk];
              const st = subjectStats[sk];
              const sHeat = subjectHeatMap[sk];
              const hubFill =
                sHeat && sHeat.avgDepth > 0.05
                  ? mixHex(bg, '#d1fae5', Math.min(0.65, sHeat.avgDepth * 0.7))
                  : bg;
              return (
                <g
                  key={node.id}
                  data-node-id={node.id}
                  className="sim-node-g cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => {
                    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={(e) => {
                    const start = pointerDownPosRef.current;
                    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) {
                      e.stopPropagation();
                      if (shouldHandleTap(true) && scope === 'all') {
                        onToggleSubjectCollapse(sk);
                      }
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (shouldHandleTap(false) && scope === 'all') {
                      onToggleSubjectCollapse(sk);
                    }
                  }}
                >
                  <rect
                    width={node.w}
                    height={node.h}
                    rx={10}
                    fill={hubFill}
                    stroke={ink}
                    strokeWidth={2.2}
                  />
                  <circle cx={22} cy={node.h / 2} r={12} fill={ink} fillOpacity={0.14} />
                  <text
                    x={22}
                    y={node.h / 2 + 4}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="800"
                    fill={ink}
                  >
                    {SUBJECTS[sk].short}
                  </text>
                  <text x={42} y={19} fontSize="13" fontWeight="700" fill={ink}>
                    {node.label}
                  </text>
                  <text x={42} y={33} fontSize="10" fontWeight="600" fill="#1e293b">
                    {CHAINS.find((c) => c.id === sk)?.sub || ''}
                  </text>
                  <text x={42} y={46} fontSize="10" fontWeight="500" fill="#475569">
                    {st.lessons}讲 · 深度{sHeat?.depthPct ?? 0}%
                    {scope === 'all' ? (isCollapsed ? ' · 展开' : ' · 收起') : ''}
                  </text>
                </g>
              );
            }

            if (node.kind === 'branch' && node.branch) {
              const br = node.branch;
              const ink = SUBJECT_INK[br.subjectKey];
              const brHeat = lessonHeatMap[br.lessonId];
              const isExpanded = depth === 3 || !!expandedBranchIds[br.id];
              const isActiveBranch =
                selectedBranch?.id === br.id ||
                selectedAtom?.branchId === br.id ||
                br.lessonId === selectedLessonId;

              return (
                <g
                  key={node.id}
                  data-node-id={node.id}
                  className="sim-node-g cursor-pointer"
                  onPointerDown={(e) => {
                    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={(e) => {
                    const start = pointerDownPosRef.current;
                    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) {
                      e.stopPropagation();
                      if (shouldHandleTap(true)) {
                        onFocusKnowledgeNode('branch', { lessonId: br.lessonId, branch: br });
                      }
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (shouldHandleTap(false)) {
                      onFocusKnowledgeNode('branch', { lessonId: br.lessonId, branch: br });
                    }
                  }}
                >
                  <rect
                    width={node.w}
                    height={node.h}
                    rx={8}
                    fill={
                      isActiveBranch
                        ? '#f0f9ff'
                        : brHeat && brHeat.depthScore > 0.04
                        ? mixHex('#ffffff', brHeat.fillColor, 0.72)
                        : '#ffffff'
                    }
                    stroke={
                      isActiveBranch
                        ? '#1d4ed8'
                        : brHeat && brHeat.depthScore > 0.04
                        ? brHeat.borderColor
                        : ink
                    }
                    strokeWidth={isActiveBranch ? 1.9 : 1.25}
                    strokeOpacity={0.92}
                  />
                  <rect
                    x={6}
                    y={8}
                    width={32}
                    height={38}
                    rx={5}
                    fill={SUBJECT_BG[br.subjectKey]}
                    stroke={ink}
                    strokeWidth={0.8}
                  />
                  <g transform="translate(8, 15)">
                    <DiagramInnerPaths kind={br.visualPlaceholder.diagramKind} subject={br.subjectKey} />
                  </g>
                  <text x={44} y={17} fontSize="11" fontWeight="700" fill="#0f172a">
                    <SciSvgText text={truncateSciLabel(br.label, 12)} />
                  </text>
                  <text x={44} y={32} fontSize="10" fontWeight="500" fill="#334155">
                    <SciSvgText text={truncateSciLabel(br.visualPlaceholder.slotTag, 14)} />
                  </text>
                  <text
                    x={44}
                    y={46}
                    fontSize="10"
                    fontWeight="600"
                    fill="#1e40af"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {br.textbookRef.pages.slice(0, 8)} · {br.atoms.length}式
                  </text>
                  <circle
                    cx={node.w - 14}
                    cy={node.h / 2}
                    r={8.5}
                    fill={isExpanded ? '#1e3a8a' : '#e2e8f0'}
                  />
                  <text
                    x={node.w - 14}
                    y={node.h / 2 + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="800"
                    fill={isExpanded ? '#ffffff' : '#334155'}
                  >
                    {isExpanded ? '−' : '+'}
                  </text>
                </g>
              );
            }

            if (node.kind === 'atom' && node.atom) {
              const atom = node.atom;
              const ptStateVal =
                atom.chapId !== undefined && atom.ptIdx !== undefined
                  ? pts[`${atom.chapId}:${atom.ptIdx}`] || 0
                  : 0;
              const isMasteredAtom = ptStateVal === 2;
              const isSelAtom = selectedAtom?.id === atom.id;
              const atomHeat = lessonHeatMap[atom.lessonId];
              const atomStroke = isSelAtom
                ? '#1e3a8a'
                : ptStateVal === 2
                ? '#059669'
                : ptStateVal === 1
                ? '#d97706'
                : atomHeat && atomHeat.depthScore > 0.04
                ? atomHeat.borderColor
                : atom.atomKind === 'trap'
                ? '#dc2626'
                : atom.atomKind === 'formula'
                ? '#1e40af'
                : '#64748b';
              const atomFill = isSelAtom
                ? '#eff6ff'
                : ptStateVal === 2
                ? '#ecfdf5'
                : ptStateVal === 1
                ? '#fffbeb'
                : atomHeat && atomHeat.depthScore > 0.04
                ? mixHex('#ffffff', atomHeat.fillColor, 0.72)
                : '#ffffff';

              const atomRelPct = Math.min(
                98,
                Math.max(
                  24,
                  Math.round(
                    (atom.highFreqExams.linkedYears.length / 7) * 62 +
                      (atom.highFreqExams.frequencyTier.includes('核心') ||
                      atom.highFreqExams.frequencyTier.includes('高频')
                        ? 32
                        : 16)
                  )
                )
              );

              return (
                <g
                  key={node.id}
                  data-node-id={node.id}
                  className="sim-node-g cursor-pointer"
                  onPointerEnter={(e) => {
                    if (!isMasteredAtom && (!atomHeat || atomHeat.practicedCount === 0)) return;
                    scheduleHoverPreview(e.currentTarget, (relX, topY, bottomY) => ({
                      id: node.id,
                      kind: 'atom',
                      title: atom.label,
                      subjectName: SUBJECTS[atom.subjectKey].name,
                      relevancePct: atomRelPct,
                      realCount: atom.highFreqExams.linkedYears.length,
                      drillCount: atom.highFreqExams.examTags.length,
                      yearsLabel: atom.highFreqExams.frequencyTier,
                      practicedCount: atomHeat?.practicedCount || 0,
                      correctCount: atomHeat?.correctCount || 0,
                      accuracyPct: atomHeat?.accuracyPct ?? null,
                      depthPct: isMasteredAtom ? Math.max(85, atomHeat?.depthPct || 85) : atomHeat?.depthPct || 0,
                      heatLabel: isMasteredAtom ? '已掌握' : atomHeat?.heatLabel || '未实练',
                      isMastered: isMasteredAtom,
                      x: relX,
                      y: topY < 96 ? bottomY + 8 : topY - 8,
                      placeBelow: topY < 96,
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
                        onFocusKnowledgeNode('atom', { lessonId: atom.lessonId, atom });
                      }
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (shouldHandleTap(false)) {
                      onFocusKnowledgeNode('atom', { lessonId: atom.lessonId, atom });
                    }
                  }}
                >
                  <g
                    className="sim-node-body"
                    style={{ transformOrigin: `${node.w / 2}px ${node.h / 2}px` }}
                  >
                    {isMasteredAtom && (
                      <rect
                        className="sim-mastered-ring"
                        x={-3}
                        y={-3}
                        width={node.w + 6}
                        height={node.h + 6}
                        rx={8}
                        fill="none"
                        stroke="#059669"
                        strokeWidth={1.6}
                      />
                    )}
                    <rect
                      width={node.w}
                      height={node.h}
                      rx={6}
                      fill={atomFill}
                      stroke={atomStroke}
                      strokeWidth={isSelAtom ? 2.1 : 1.15}
                    />
                    <rect
                      x={5}
                      y={7}
                      width={28}
                      height={36}
                      rx={4}
                      fill="#f8fafc"
                      stroke="#cbd5e1"
                      strokeWidth={0.8}
                      strokeDasharray="2 1.5"
                    />
                    <g transform="translate(6, 13) scale(0.92)">
                      <DiagramInnerPaths
                        kind={atom.visualPlaceholder.diagramKind}
                        subject={atom.subjectKey}
                      />
                    </g>
                    <circle cx={31} cy={9} r={6} fill={atomStroke} />
                    <text
                      x={31}
                      y={12.5}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="800"
                      fill="#ffffff"
                    >
                      {ptStateVal === 2
                        ? '✓'
                        : ptStateVal === 1
                        ? '◐'
                        : ATOM_KIND_META[atom.atomKind]?.short || '·'}
                    </text>
                    <text x={40} y={16} fontSize="10.5" fontWeight="700" fill="#0f172a">
                      <SciSvgText text={truncateSciLabel(atom.label, 13)} />
                    </text>
                    <text
                      x={40}
                      y={30}
                      fontSize="10"
                      fontWeight="600"
                      fill="#1e40af"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      <SciSvgText text={truncateSciLabel(atom.visualPlaceholder.equationGlyph, 17)} />
                    </text>
                    <text x={40} y={43} fontSize="10" fontWeight="500" fill="#475569">
                      <SciSvgText text={`用：${summarizeConceptLine(atom.applicationRule, 14)}`} />
                    </text>
                  </g>
                </g>
              );
            }

            return (
              <TopologySvgLessonNode
                key={node.id}
                node={node}
                selectedEdgeId={selectedEdgeId}
                selectedEdge={selectedEdge}
                selectedLessonId={selectedLessonId}
                activeNodes={highlightSets.activeNodes}
                edgeRelationByNode={highlightSets.edgeRelationByNode}
                masteryMap={masteryMap}
                lessonHeatMap={lessonHeatMap}
                examRelevanceMap={examRelevanceMap}
                connCache={connCache}
                lessonBranchStatsMap={lessonBranchStatsMap}
                lessonIntuitionMap={lessonIntuitionMap}
                expandedLessonIds={expandedLessonIds}
                doesLessonMatch={doesLessonMatch}
                isFilterActive={isFilterActive}
                depth={depth}
                pointerDownPosRef={pointerDownPosRef}
                shouldHandleTap={shouldHandleTap}
                onFocusKnowledgeNode={onFocusKnowledgeNode}
                onToggleLessonExpand={onToggleLessonExpand}
                onSelectLessonOnly={onSelectLessonOnly}
                scheduleHoverPreview={scheduleHoverPreview}
                cancelHoverPreview={cancelHoverPreview}
              />
            );
          })}
        </g>
      </>
    );
  }
);
