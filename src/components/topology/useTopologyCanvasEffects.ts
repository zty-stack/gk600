import type React from 'react';
import { useEffect, useLayoutEffect } from 'react';
import * as d3 from 'd3';
import { SimLink, SimNode, TopologyDepth, TreeScope } from './topologyHelpers';

interface UseTopologyZoomAndResizeParams {
  stageContainerRef: React.RefObject<HTMLDivElement | null>;
  gpuStageRef: React.RefObject<HTMLDivElement | null>;
  zoomLayerRef: React.RefObject<SVGGElement | null>;
  zoomBehaviorRef: React.MutableRefObject<d3.ZoomBehavior<HTMLDivElement, unknown> | null>;
  zoomTransformRef: React.MutableRefObject<d3.ZoomTransform>;
  committedTransformRef: React.MutableRefObject<d3.ZoomTransform>;
  zoomPctSpanRef: React.RefObject<HTMLSpanElement | null>;
  zoomRafRef: React.MutableRefObject<number | null>;
  hoverRafRef: React.MutableRefObject<number | null>;
  isZoomGestureRef: React.MutableRefObject<boolean>;
  containerSizeRef: React.RefObject<{ width: number; height: number }>;
  lastMeasuredWidthRef: React.MutableRefObject<number>;
  isFullscreen: boolean;
  setIsFullscreen: React.Dispatch<React.SetStateAction<boolean>>;
  setContainerSize: React.Dispatch<React.SetStateAction<{ width: number; height: number }>>;
  cancelHoverPreview: (id?: string) => void;
  fitToView: (animate?: boolean) => void;
}

export function useTopologyZoomAndResize({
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
}: UseTopologyZoomAndResizeParams): void {
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, setIsFullscreen]);

  useEffect(() => {
    const stageEl = stageContainerRef.current;
    const gpuEl = gpuStageRef.current;
    const layerEl = zoomLayerRef.current;
    if (!stageEl || !gpuEl || !layerEl) return;

    let idleCommitTimer: number | undefined;
    let isPointerGestureActive = false;

    const commitSvgTransform = (t: d3.ZoomTransform) => {
      layerEl.setAttribute(
        'transform',
        `translate(${t.x.toFixed(2)},${t.y.toFixed(2)}) scale(${t.k.toFixed(4)})`
      );
      gpuEl.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      committedTransformRef.current = t;
      if (zoomPctSpanRef.current) {
        zoomPctSpanRef.current.textContent = `${Math.round(t.k * 100)}%`;
      }
    };

    const applyGpuDeltaOrRebase = (t: d3.ZoomTransform) => {
      if (zoomPctSpanRef.current) {
        zoomPctSpanRef.current.textContent = `${Math.round(t.k * 100)}%`;
      }
      const c = committedTransformRef.current;
      const rk = t.k / (c.k || 1);
      const dx = t.x - rk * c.x;
      const dy = t.y - rk * c.y;
      const w = containerSizeRef.current.width || 600;
      const h = containerSizeRef.current.height || 450;

      const wideDeltaOk = isPointerGestureActive
        ? rk >= 0.38 && rk <= 2.6 && Math.abs(dx) <= w * 1.35 && Math.abs(dy) <= h * 1.35
        : rk >= 0.48 && rk <= 2.1 && Math.abs(dx) <= w * 0.9 && Math.abs(dy) <= h * 0.9;

      if (wideDeltaOk) {
        gpuEl.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${rk.toFixed(4)})`;
      } else {
        commitSvgTransform(t);
      }
    };

    const zoom = d3
      .zoom<HTMLDivElement, unknown>()
      .scaleExtent([0.16, 2.8])
      .clickDistance(10)
      .filter((event) => {
        const target = event.target as HTMLElement | null;
        if (target && target.closest('button')) return false;
        return (!event.ctrlKey || event.type === 'wheel') && !event.button;
      })
      .wheelDelta((event: WheelEvent) => {
        const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 240 : 1;
        const step = -(event.deltaY * unit) * 0.0022;
        return Math.max(-0.28, Math.min(0.28, step)) * (event.ctrlKey ? 1.8 : 1);
      })
      .on('start', (event) => {
        window.clearTimeout(idleCommitTimer);
        if (event.sourceEvent) {
          isPointerGestureActive = true;
          isZoomGestureRef.current = true;
        }
        cancelHoverPreview();
      })
      .on('zoom', (event: d3.D3ZoomEvent<HTMLDivElement, unknown>) => {
        zoomTransformRef.current = event.transform;
        if (zoomRafRef.current === null) {
          zoomRafRef.current = window.requestAnimationFrame(() => {
            zoomRafRef.current = null;
            applyGpuDeltaOrRebase(zoomTransformRef.current);
          });
        }
        if (event.sourceEvent?.type === 'wheel') {
          window.clearTimeout(idleCommitTimer);
          idleCommitTimer = window.setTimeout(() => {
            isPointerGestureActive = false;
            isZoomGestureRef.current = false;
            commitSvgTransform(zoomTransformRef.current);
          }, 110);
        }
      })
      .on('end', (event: d3.D3ZoomEvent<HTMLDivElement, unknown>) => {
        window.clearTimeout(idleCommitTimer);
        isPointerGestureActive = false;
        isZoomGestureRef.current = false;
        if (zoomRafRef.current !== null) {
          window.cancelAnimationFrame(zoomRafRef.current);
          zoomRafRef.current = null;
        }
        zoomTransformRef.current = event.transform;
        commitSvgTransform(event.transform);
      });

    zoomBehaviorRef.current = zoom;
    const sel = d3.select(stageEl);
    sel.call(zoom);
    sel.on('dblclick.zoom', null);

    return () => {
      window.clearTimeout(idleCommitTimer);
      isZoomGestureRef.current = false;
      if (zoomRafRef.current !== null) {
        window.cancelAnimationFrame(zoomRafRef.current);
        zoomRafRef.current = null;
      }
      if (hoverRafRef.current !== null) {
        window.cancelAnimationFrame(hoverRafRef.current);
        hoverRafRef.current = null;
      }
      sel.on('.zoom', null);
    };
  }, [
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
    cancelHoverPreview,
  ]);

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    let timer: number | undefined;
    const measureAndRefit = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      if (nextW <= 0 || nextH <= 0) return;

      const widthDelta = Math.abs(lastMeasuredWidthRef.current - nextW);
      if (widthDelta >= 24) {
        lastMeasuredWidthRef.current = nextW;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          fitToView(true);
        }, 160);
      }

      setContainerSize((prev) => {
        if (Math.abs(prev.width - nextW) < 4 && Math.abs(prev.height - nextH) < 4) {
          return prev;
        }
        return { width: nextW, height: nextH };
      });
    };

    const rafInit = window.requestAnimationFrame(measureAndRefit);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measureAndRefit);
      ro.observe(el);
    }
    window.addEventListener('orientationchange', measureAndRefit);

    return () => {
      window.cancelAnimationFrame(rafInit);
      window.clearTimeout(timer);
      ro?.disconnect();
      window.removeEventListener('orientationchange', measureAndRefit);
    };
  }, [stageContainerRef, lastMeasuredWidthRef, setContainerSize, fitToView, isFullscreen]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      fitToView(true);
    }, 120);
    return () => window.clearTimeout(t);
  }, [isFullscreen, fitToView]);
}

interface UseTopologySimulationParams {
  graphData: { nodes: SimNode[]; links: SimLink[] };
  scope: TreeScope;
  depth: TopologyDepth;
  isCompactViewport: boolean;
  showDependencies: boolean;
  zoomLayerRef: React.RefObject<SVGGElement | null>;
  lastLayoutSignatureRef: React.MutableRefObject<string>;
  nodePosCacheRef: React.RefObject<Map<string, { x: number; y: number; vx: number; vy: number }>>;
  simNodesRef: React.MutableRefObject<SimNode[]>;
  simLinksIndexMapRef: React.MutableRefObject<Map<string, { link: SimLink; idx: number }>>;
  simulationRef: React.MutableRefObject<d3.Simulation<SimNode, SimLink> | null>;
  rafTickRef: React.MutableRefObject<number | null>;
  focusedNodeIdRef: React.RefObject<string | null>;
  isDraggingNodeRef: React.MutableRefObject<boolean>;
  pinOnDragRef: React.RefObject<boolean>;
  pendingFocusClusterRef: React.MutableRefObject<{ primaryId: string; childIds: string[] } | null>;
  syncDomCache: () => void;
  paintTick: () => void;
  schedulePaintTick: () => void;
  cancelHoverPreview: (id?: string) => void;
  fitToView: (animate?: boolean) => void;
  focusClusterInView: (primaryId: string, explicitChildIds?: string[]) => void;
}

export function useTopologySimulation({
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
}: UseTopologySimulationParams): void {
  useLayoutEffect(() => {
    const layerEl = zoomLayerRef.current;
    if (!layerEl) return;

    const { nodes, links } = graphData;
    const layoutSignature = `${scope}|${depth}|${showDependencies ? 1 : 0}|${isCompactViewport ? 1 : 0}`;
    const isMajorLayoutChange = lastLayoutSignatureRef.current !== layoutSignature;
    lastLayoutSignatureRef.current = layoutSignature;

    if (!isMajorLayoutChange && nodePosCacheRef.current.size > 0) {
      const incomingNodeMap = new Map(nodes.map((n) => [n.id, n]));
      nodes.forEach((n, idx) => {
        const cached = nodePosCacheRef.current.get(n.id);
        if (cached) {
          n.x = cached.x;
          n.y = cached.y;
          n.vx = cached.vx * 0.35;
          n.vy = cached.vy * 0.35;
        } else {
          const parentId =
            n.kind === 'atom' && n.branch
              ? n.branch.id
              : n.kind === 'branch' && n.lesson
              ? n.lesson.id
              : null;
          const parentPos = parentId
            ? nodePosCacheRef.current.get(parentId) || incomingNodeMap.get(parentId)
            : null;
          if (parentPos && parentPos.x != null && parentPos.y != null) {
            const angle = (idx % 7) * 0.88 - 2.6;
            n.x = parentPos.x + Math.cos(angle) * 72;
            n.y = parentPos.y + Math.sin(angle) * 52;
          }
        }
      });
    }

    simNodesRef.current = nodes;
    simLinksIndexMapRef.current = new Map(links.map((l, idx) => [l.id, { link: l, idx }]));

    if (simulationRef.current) {
      simulationRef.current.stop();
    }
    if (rafTickRef.current !== null) {
      window.cancelAnimationFrame(rafTickRef.current);
      rafTickRef.current = null;
    }

    const isDenseGraph = nodes.length > 160;
    const isUltraDenseGraph = nodes.length > 300;

    const simulation = d3
      .forceSimulation<SimNode, SimLink>(nodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(links)
          .id((d) => d.id)
          .distance((l) => {
            if (l.kind === 'sub') return 166;
            if (l.kind === 'hub') return 172;
            if (l.kind === 'cross') return 310;
            if (l.kind === 'dep') {
              const s = l.supportStrength ?? 0.65;
              return Math.round(285 - s * 140);
            }
            return 222;
          })
          .strength((l) => {
            if (l.kind === 'sub') return 0.58;
            if (l.kind === 'cross') return showDependencies ? 0.14 : 0.08;
            if (l.kind === 'hub') return 0.4;
            if (l.kind === 'dep') {
              const s = l.supportStrength ?? 0.65;
              return Number((0.12 + Math.pow(s, 1.35) * 0.78).toFixed(3));
            }
            return 0.34;
          })
      )
      .force(
        'charge',
        d3
          .forceManyBody<SimNode>()
          .strength((d) => {
            if (d.kind === 'subject') return -840;
            if (d.kind === 'lesson') return -470;
            if (d.kind === 'branch') return -280;
            return -170;
          })
          .distanceMax(isDenseGraph ? 460 : 640)
      )
      .force(
        'collide',
        d3
          .forceCollide<SimNode>()
          .radius((d) => {
            const baseHalfDiag = Math.hypot(d.w, d.h) * 0.53;
            const isPrimaryFocus = d.id === focusedNodeIdRef.current;
            const pad =
              d.kind === 'subject'
                ? 18
                : isPrimaryFocus
                ? 28
                : d.kind === 'lesson'
                ? 18
                : d.kind === 'branch'
                ? 15
                : 12;
            return Math.round(baseHalfDiag + pad);
          })
          .strength(0.96)
          .iterations(isDenseGraph ? 2 : 3)
      )
      .force(
        'x',
        d3
          .forceX<SimNode>((d) => d.targetX)
          .strength(showDependencies ? (scope === 'all' ? 0.15 : 0.18) : scope === 'all' ? 0.24 : 0.32)
      )
      .force(
        'y',
        d3
          .forceY<SimNode>((d) => d.targetY)
          .strength(showDependencies ? (scope === 'all' ? 0.15 : 0.12) : scope === 'all' ? 0.24 : 0.18)
      )
      .velocityDecay(isDenseGraph ? 0.46 : 0.4)
      .alphaDecay(isDenseGraph ? 0.08 : 0.044)
      .alphaMin(0.015);

    const preTicks = isMajorLayoutChange
      ? isUltraDenseGraph
        ? 84
        : isDenseGraph
        ? 68
        : 58
      : 26;
    for (let i = 0; i < preTicks; i++) {
      simulation.tick();
    }
    if (!isMajorLayoutChange) {
      simulation.alpha(0.24);
    } else if (isDenseGraph) {
      simulation.alpha(isUltraDenseGraph ? 0.05 : 0.12);
    }

    simulationRef.current = simulation;

    const layer = d3.select(layerEl);
    const nodeSelection = layer
      .selectAll<SVGGElement, SimNode>('g.sim-node-g')
      .data(nodes, (d) => d?.id || '');

    const dragBehavior = d3
      .drag<SVGGElement, SimNode>()
      .clickDistance(10)
      .filter((event) => {
        if (event.ctrlKey || event.button) return false;
        if ('touches' in event && (event as TouchEvent).touches.length > 1) return false;
        return true;
      })
      .on('start', function (event, d) {
        if (!d) return;
        isDraggingNodeRef.current = true;
        cancelHoverPreview();
        this.classList.add('is-dragging');
        if (!event.active) simulation.alphaTarget(0.24).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        if (!d) return;
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', function (event, d) {
        isDraggingNodeRef.current = false;
        this.classList.remove('is-dragging');
        if (!d) return;
        if (!event.active) simulation.alphaTarget(0);
        if (!pinOnDragRef.current) {
          d.fx = null;
          d.fy = null;
        }
      });

    nodeSelection.call(dragBehavior);

    syncDomCache();
    paintTick();
    simulation.on('tick', schedulePaintTick);

    const fitTimer = window.setTimeout(() => {
      if (pendingFocusClusterRef.current) {
        const target = pendingFocusClusterRef.current;
        pendingFocusClusterRef.current = null;
        focusClusterInView(target.primaryId, target.childIds);
      } else if (isMajorLayoutChange) {
        fitToView(false);
      }
    }, 32);

    return () => {
      window.clearTimeout(fitTimer);
      isDraggingNodeRef.current = false;
      if (rafTickRef.current !== null) {
        window.cancelAnimationFrame(rafTickRef.current);
        rafTickRef.current = null;
      }
      simulation.stop();
      nodeSelection.on('.drag', null);
    };
  }, [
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
  ]);
}
