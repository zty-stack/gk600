import React, {
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import * as d3 from 'd3';
import {
  type LessonConnections,
  type LessonMasteryInfo,
} from '../../data/curriculum';
import { DeepBranchNode, TertiaryFormulaNode } from '../../data/deepTopology';
import { Lesson, SubjectKey, WorkbenchState } from '../../types/workbench';
import {
  TopologyHoverCard,
  type TopologyHoverCardHandle,
} from './TopologyHoverCard';
import { TopologySvgLayers } from './TopologySvgLayers';
import {
  HoveredNodeInfo,
  LessonHeatInfo,
  SimLink,
  SimNode,
  SubjectHeatInfo,
  TopologyDepth,
  TreeScope,
} from './topologyHelpers';
import {
  type CachedNode,
  type CachedPathEdge,
  type CachedTagEdge,
  type CachedVisEdge,
  type TopologyDomCacheRefs,
  getTopologyGraphBounds,
  paintTopologyTick,
  syncTopologyDomCache,
} from './topologyDomSync';
import {
  useTopologySimulation,
  useTopologyZoomAndResize,
} from './useTopologyCanvasEffects';
import {
  TopologyMobileActionStrip,
  TopologyStageOverlays,
  TopologyToolbar,
} from './TopologyCanvasControls';

export interface TopologyCanvasHandle {
  focusClusterInView: (primaryId: string, explicitChildIds?: string[]) => void;
  scheduleFocusOnLayout: (primaryId: string, explicitChildIds: string[]) => void;
  reheatClusterPhysics: () => void;
}

interface TopologyCanvasProps {
  graphData: { nodes: SimNode[]; links: SimLink[] };
  scope: TreeScope;
  depth: TopologyDepth;
  showDependencies: boolean;
  onToggleDependencies: () => void;
  selectedEdgeId: string | null;
  selectedEdge: SimLink | null;
  highlightSets: {
    activeNodes: Set<string>;
    activeEdges: Set<string>;
    edgeRelationByNode: Record<string, 'incoming' | 'outgoing' | 'cross' | 'edge-end'>;
  };
  nodeDepthMap: Record<string, number>;
  weakNodeIds: Set<string>;
  selectedLesson: Lesson;
  selectedBranch: DeepBranchNode | null;
  selectedAtom: TertiaryFormulaNode | null;
  selectedBranches: DeepBranchNode[];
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
  pts: WorkbenchState['pts'];
  drillSummary: { totalPracticed: number; totalCorrect: number; accuracyPct: number | null };
  onClearSelection: () => void;
  onSelectEdge: (edge: SimLink) => void;
  onFocusKnowledgeNode: (
    kind: 'lesson' | 'branch' | 'atom',
    opts: { lessonId: string; branch?: DeepBranchNode; atom?: TertiaryFormulaNode }
  ) => void;
  onToggleSubjectCollapse: (sk: SubjectKey) => void;
  onToggleLessonExpand: (lessonId: string) => void;
  onSelectLessonOnly: (lessonId: string) => void;
  onScrollToInspectorOnMobile: () => void;
}

export const TopologyCanvas = React.forwardRef<TopologyCanvasHandle, TopologyCanvasProps>(
  (
    {
      graphData,
      scope,
      depth,
      showDependencies,
      onToggleDependencies,
      selectedEdgeId,
      selectedEdge,
      highlightSets,
      nodeDepthMap,
      weakNodeIds,
      selectedLesson,
      selectedBranch,
      selectedAtom,
      selectedBranches,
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
      pts,
      drillSummary,
      onClearSelection,
      onSelectEdge,
      onFocusKnowledgeNode,
      onToggleSubjectCollapse,
      onToggleLessonExpand,
      onSelectLessonOnly,
      onScrollToInspectorOnMobile,
    },
    ref
  ) => {
    const [pinOnDrag, setPinOnDrag] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
      width: 720,
      height: 540,
    });

    const stageContainerRef = useRef<HTMLDivElement | null>(null);
    const gpuStageRef = useRef<HTMLDivElement | null>(null);
    const svgRef = useRef<SVGSVGElement | null>(null);
    const zoomLayerRef = useRef<SVGGElement | null>(null);
    const zoomBehaviorRef = useRef<d3.ZoomBehavior<HTMLDivElement, unknown> | null>(null);
    const simulationRef = useRef<d3.Simulation<SimNode, SimLink> | null>(null);
    const simNodesRef = useRef<SimNode[]>([]);
    const simLinksIndexMapRef = useRef<Map<string, { link: SimLink; idx: number }>>(new Map());
    const nodePosCacheRef = useRef<Map<string, { x: number; y: number; vx: number; vy: number }>>(
      new Map()
    );
    const lastLayoutSignatureRef = useRef<string>('');
    const pendingFocusClusterRef = useRef<{ primaryId: string; childIds: string[] } | null>(null);
    const focusedNodeIdRef = useRef<string | null>(selectedLesson.id);
    focusedNodeIdRef.current = selectedAtom?.id || selectedBranch?.id || selectedLesson.id;

    const pinOnDragRef = useRef(pinOnDrag);
    pinOnDragRef.current = pinOnDrag;
    const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
    const lastTapTsRef = useRef<number>(0);
    const isDraggingNodeRef = useRef(false);
    const isZoomGestureRef = useRef(false);
    const hoverRafRef = useRef<number | null>(null);
    const hoverCardRef = useRef<TopologyHoverCardHandle | null>(null);

    const containerSizeRef = useRef(containerSize);
    containerSizeRef.current = containerSize;
    const containerWidthRef = useRef(containerSize.width);
    containerWidthRef.current = containerSize.width;
    const isCompactViewport = containerSize.width < 640;

    const cachedVisEdgesRef = useRef<CachedVisEdge[]>([]);
    const cachedHitEdgesRef = useRef<CachedPathEdge[]>([]);
    const cachedFlowEdgesRef = useRef<CachedPathEdge[]>([]);
    const cachedTagEdgesRef = useRef<CachedTagEdge[]>([]);
    const cachedNodesRef = useRef<CachedNode[]>([]);

    const scopeRef = useRef<TreeScope>(scope);
    scopeRef.current = scope;
    const rafTickRef = useRef<number | null>(null);
    const zoomRafRef = useRef<number | null>(null);
    const zoomTransformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
    const committedTransformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
    const zoomPctSpanRef = useRef<HTMLSpanElement | null>(null);
    const lastMeasuredWidthRef = useRef<number>(0);

    const domRefsRef = useRef<TopologyDomCacheRefs>({
      zoomLayerRef,
      simNodesRef,
      simLinksIndexMapRef,
      nodePosCacheRef,
      cachedVisEdgesRef,
      cachedHitEdgesRef,
      cachedFlowEdgesRef,
      cachedTagEdgesRef,
      cachedNodesRef,
      scopeRef,
    });

    const cancelHoverPreview = useCallback((id?: string) => {
      if (hoverRafRef.current !== null) {
        window.cancelAnimationFrame(hoverRafRef.current);
        hoverRafRef.current = null;
      }
      hoverCardRef.current?.hide(id);
    }, []);

    const scheduleHoverPreview = useCallback(
      (
        targetEl: SVGGElement,
        buildInfo: (relX: number, topY: number, bottomY: number) => HoveredNodeInfo
      ) => {
        if (isDraggingNodeRef.current || isZoomGestureRef.current) return;
        if (hoverRafRef.current !== null) {
          window.cancelAnimationFrame(hoverRafRef.current);
        }
        hoverRafRef.current = window.requestAnimationFrame(() => {
          hoverRafRef.current = null;
          if (isDraggingNodeRef.current || isZoomGestureRef.current) return;
          const stageEl = stageContainerRef.current;
          if (!stageEl || !targetEl.isConnected) return;
          const stageRect = stageEl.getBoundingClientRect();
          const nodeRect = targetEl.getBoundingClientRect();
          const relX = nodeRect.left + nodeRect.width / 2 - stageRect.left;
          const topY = nodeRect.top - stageRect.top;
          const bottomY = nodeRect.bottom - stageRect.top;
          hoverCardRef.current?.show(buildInfo(relX, topY, bottomY));
        });
      },
      []
    );

    const shouldHandleTap = useCallback((fromPointerUp: boolean) => {
      const now = performance.now();
      if (fromPointerUp) {
        lastTapTsRef.current = now;
        return true;
      }
      return now - lastTapTsRef.current > 350;
    }, []);

    const syncDomCache = useCallback(() => {
      syncTopologyDomCache(domRefsRef.current);
    }, []);

    const paintTick = useCallback(() => {
      paintTopologyTick(domRefsRef.current);
    }, []);

    const schedulePaintTick = useCallback(() => {
      if (rafTickRef.current !== null) return;
      rafTickRef.current = window.requestAnimationFrame(() => {
        rafTickRef.current = null;
        paintTick();
      });
    }, [paintTick]);

    const fitToView = useCallback((animate = true) => {
      const stageEl = stageContainerRef.current;
      const zoom = zoomBehaviorRef.current;
      const nodes = simNodesRef.current;
      if (!stageEl || !zoom || nodes.length === 0) return;

      const rect = stageEl.getBoundingClientRect();
      const width = rect.width || containerSizeRef.current.width || 360;
      const height = rect.height || containerSizeRef.current.height || 420;

      const { minX, maxX, minY, maxY } = getTopologyGraphBounds(nodes);
      const panMargin = Math.max(260, Math.min(width, height) * 0.65);
      zoom
        .extent([
          [0, 0],
          [width, height],
        ])
        .translateExtent([
          [minX - panMargin, minY - panMargin],
          [maxX + panMargin, maxY + panMargin],
        ]);

      const padX = width < 640 ? 22 : 44;
      const padY = width < 640 ? 28 : 44;
      const spanW = Math.max(240, maxX - minX + padX * 2);
      const spanH = Math.max(240, maxY - minY + padY * 2);
      const scale = Math.max(
        0.16,
        Math.min(width < 640 ? 0.92 : 1.05, Math.min((width - 20) / spanW, (height - 20) / spanH))
      );
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      const tx = width / 2 - midX * scale;
      const ty = height / 2 - midY * scale;

      const targetTransform = d3.zoomIdentity.translate(tx, ty).scale(scale);
      const sel = d3.select(stageEl);
      if (animate) {
        sel.interrupt().transition().duration(230).ease(d3.easeCubicOut).call(zoom.transform, targetTransform);
      } else {
        sel.interrupt().call(zoom.transform, targetTransform);
      }
    }, []);

    const focusClusterInView = useCallback((primaryId: string, explicitChildIds: string[] = []) => {
      const stageEl = stageContainerRef.current;
      const zoom = zoomBehaviorRef.current;
      const allNodes = simNodesRef.current;
      if (!stageEl || !zoom || allNodes.length === 0) return;

      const primaryNode = allNodes.find((n) => n.id === primaryId);
      if (!primaryNode) return;

      const targetIds = new Set<string>([primaryId, ...explicitChildIds]);
      if (primaryNode.kind === 'lesson' && primaryNode.lesson) {
        allNodes.forEach((n) => {
          if ((n.kind === 'branch' || n.kind === 'atom') && n.lesson?.id === primaryNode.lesson!.id) {
            targetIds.add(n.id);
          }
        });
      } else if (primaryNode.kind === 'branch' && primaryNode.branch) {
        targetIds.add(primaryNode.branch.lessonId);
        allNodes.forEach((n) => {
          if (n.kind === 'atom' && n.branch?.id === primaryNode.branch!.id) {
            targetIds.add(n.id);
          }
        });
      } else if (primaryNode.kind === 'atom' && primaryNode.atom) {
        targetIds.add(primaryNode.atom.branchId);
        targetIds.add(primaryNode.atom.lessonId);
      }

      const clusterNodes = allNodes.filter((n) => targetIds.has(n.id));
      if (clusterNodes.length === 0) return;

      const rect = stageEl.getBoundingClientRect();
      const width = rect.width || containerSizeRef.current.width || 360;
      const height = rect.height || containerSizeRef.current.height || 420;

      const fullBounds = getTopologyGraphBounds(allNodes);
      const panMargin = Math.max(320, Math.min(width, height) * 0.75);
      zoom
        .extent([
          [0, 0],
          [width, height],
        ])
        .translateExtent([
          [fullBounds.minX - panMargin, fullBounds.minY - panMargin],
          [fullBounds.maxX + panMargin, fullBounds.maxY + panMargin],
        ]);

      const bounds = getTopologyGraphBounds(clusterNodes);
      const padX = width < 640 ? 48 : 86;
      const padY = width < 640 ? 52 : 84;
      const spanW = Math.max(280, bounds.maxX - bounds.minX + padX * 2);
      const spanH = Math.max(220, bounds.maxY - bounds.minY + padY * 2);

      const minScale = width < 640 ? 0.52 : 0.62;
      const maxScale = width < 640 ? 0.94 : 1.12;
      const scale = Math.max(
        minScale,
        Math.min(maxScale, Math.min((width - 24) / spanW, (height - 24) / spanH))
      );

      const midX = (bounds.minX + bounds.maxX) / 2;
      const midY = (bounds.minY + bounds.maxY) / 2;
      const tx = width / 2 - midX * scale;
      const ty = height / 2 - midY * scale;

      d3.select(stageEl)
        .interrupt()
        .transition()
        .duration(340)
        .ease(d3.easeCubicOut)
        .call(zoom.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        focusClusterInView: (primaryId, explicitChildIds = []) => {
          focusedNodeIdRef.current = primaryId;
          focusClusterInView(primaryId, explicitChildIds);
        },
        scheduleFocusOnLayout: (primaryId, explicitChildIds) => {
          focusedNodeIdRef.current = primaryId;
          pendingFocusClusterRef.current = { primaryId, childIds: explicitChildIds };
        },
        reheatClusterPhysics: () => {
          const sim = simulationRef.current;
          if (sim) {
            const collideForce = sim.force('collide') as d3.ForceCollide<SimNode> | undefined;
            if (collideForce) {
              collideForce.initialize(simNodesRef.current, Math.random);
            }
            sim.alpha(0.3).restart();
          }
        },
      }),
      [focusClusterInView]
    );

    useTopologyZoomAndResize({
      stageContainerRef,
      gpuStageRef,
      zoomLayerRef,
      zoomBehaviorRef,
      zoomTransformRef,
      committedTransformRef,
      zoomPctSpanRef,
      zoomRafRef,
      hoverRafRef,
      isZoomGestureRef,
      containerSizeRef,
      lastMeasuredWidthRef,
      isFullscreen,
      setIsFullscreen,
      setContainerSize,
      cancelHoverPreview,
      fitToView,
    });

    useTopologySimulation({
      graphData,
      scope,
      depth,
      isCompactViewport,
      showDependencies,
      zoomLayerRef,
      lastLayoutSignatureRef,
      nodePosCacheRef,
      simNodesRef,
      simLinksIndexMapRef,
      simulationRef,
      rafTickRef,
      focusedNodeIdRef,
      isDraggingNodeRef,
      pinOnDragRef,
      pendingFocusClusterRef,
      syncDomCache,
      paintTick,
      schedulePaintTick,
      cancelHoverPreview,
      fitToView,
      focusClusterInView,
    });

    useLayoutEffect(() => {
      syncDomCache();
      paintTick();
    }, [highlightSets, selectedEdgeId, syncDomCache, paintTick]);

    const handleReleaseAndRelayout = () => {
      const sim = simulationRef.current;
      if (!sim) return;
      simNodesRef.current.forEach((n) => {
        n.fx = null;
        n.fy = null;
      });
      sim.alpha(0.9).restart();
    };

    const handleZoomBy = (factor: number) => {
      const stageEl = stageContainerRef.current;
      const zoom = zoomBehaviorRef.current;
      if (!stageEl || !zoom) return;
      d3.select(stageEl)
        .transition()
        .duration(170)
        .ease(d3.easeCubicOut)
        .call(zoom.scaleBy, factor);
    };

    return (
      <div
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 flex flex-col bg-slate-50'
            : 'xl:col-span-7 2xl:col-span-8 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-xs'
        }
      >
        <TopologyToolbar
          scope={scope}
          nodeCount={graphData.nodes.length}
          linkCount={graphData.links.length}
          drillSummary={drillSummary}
          showDependencies={showDependencies}
          onToggleDependencies={onToggleDependencies}
          pinOnDrag={pinOnDrag}
          onTogglePinOnDrag={() => setPinOnDrag((v) => !v)}
          onReleaseAndRelayout={handleReleaseAndRelayout}
          onFocusCurrentCluster={() => focusClusterInView(focusedNodeIdRef.current || selectedLesson.id)}
          onFitToView={() => fitToView(true)}
          zoomPctSpanRef={zoomPctSpanRef}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen((v) => !v)}
        />

        <div
          ref={stageContainerRef}
          style={{ contain: 'strict' }}
          className={`relative w-full bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing ${
            isFullscreen ? 'flex-1 min-h-0' : 'h-[400px] sm:h-[540px] xl:h-[660px]'
          }`}
        >
          <div
            ref={gpuStageRef}
            style={{ transformOrigin: '0 0', willChange: 'transform' }}
            className="h-full w-full touch-none"
          >
            <svg
              ref={svgRef}
              width={containerSize.width}
              height={containerSize.height}
              textRendering="optimizeSpeed"
              onClick={onClearSelection}
              className="block h-full w-full select-none touch-none"
            >
              <defs>
                <marker id="sim-arrow-blue" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#1e3a8a" />
                </marker>
                <marker id="sim-arrow-amber" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#3b5998" />
                </marker>
                <marker id="sim-arrow-muted" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#6b84a6" />
                </marker>
                <marker id="sim-arrow-dep" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#4338ca" />
                </marker>
                <marker id="sim-arrow-glow" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0284c7" />
                </marker>
              </defs>

              <g ref={zoomLayerRef} style={{ willChange: 'transform' }}>
                <TopologySvgLayers
                  graphData={graphData}
                  selectedEdgeId={selectedEdgeId}
                  selectedEdge={selectedEdge}
                  highlightSets={highlightSets}
                  nodeDepthMap={nodeDepthMap}
                  weakNodeIds={weakNodeIds}
                  selectedLessonId={selectedLesson.id}
                  selectedBranch={selectedBranch}
                  selectedAtom={selectedAtom}
                  collapsedSubjects={collapsedSubjects}
                  expandedLessonIds={expandedLessonIds}
                  expandedBranchIds={expandedBranchIds}
                  subjectStats={subjectStats}
                  subjectHeatMap={subjectHeatMap}
                  lessonHeatMap={lessonHeatMap}
                  masteryMap={masteryMap}
                  examRelevanceMap={examRelevanceMap}
                  connCache={connCache}
                  lessonBranchStatsMap={lessonBranchStatsMap}
                  lessonIntuitionMap={lessonIntuitionMap}
                  doesLessonMatch={doesLessonMatch}
                  isFilterActive={isFilterActive}
                  scope={scope}
                  depth={depth}
                  pts={pts}
                  pointerDownPosRef={pointerDownPosRef}
                  shouldHandleTap={shouldHandleTap}
                  onSelectEdge={onSelectEdge}
                  onFocusKnowledgeNode={onFocusKnowledgeNode}
                  onToggleSubjectCollapse={onToggleSubjectCollapse}
                  onToggleLessonExpand={onToggleLessonExpand}
                  onSelectLessonOnly={onSelectLessonOnly}
                  scheduleHoverPreview={scheduleHoverPreview}
                  cancelHoverPreview={cancelHoverPreview}
                />
              </g>
            </svg>
          </div>

          <TopologyHoverCard ref={hoverCardRef} maxWidthRef={containerWidthRef} />

          <TopologyStageOverlays
            onZoomBy={handleZoomBy}
            onFitToView={() => fitToView(true)}
            selectedEdge={selectedEdge}
            showDependencies={showDependencies}
            selectedAtom={selectedAtom}
            selectedBranch={selectedBranch}
            selectedLesson={selectedLesson}
            selectedBranches={selectedBranches}
          />
        </div>

        <TopologyMobileActionStrip
          selectedLesson={selectedLesson}
          selectedAtom={selectedAtom}
          selectedBranches={selectedBranches}
          onScrollToInspectorOnMobile={onScrollToInspectorOnMobile}
        />
      </div>
    );
  }
);
