import type React from 'react';
import {
  SimLink,
  SimNode,
  TreeScope,
  computeEdgeCurve,
  round1,
} from './topologyHelpers';

export interface CachedVisEdge {
  el: SVGPathElement;
  link: SimLink;
  idx: number;
  lastSx: number;
  lastSy: number;
  lastTx: number;
  lastTy: number;
  lastD: string;
  lastMx: number;
  lastMy: number;
}

export interface CachedPathEdge {
  el: SVGPathElement;
  link: SimLink;
  idx: number;
  lastD: string;
}

export interface CachedTagEdge {
  el: SVGTextElement;
  link: SimLink;
  idx: number;
  lastX: string;
  lastY: string;
}

export interface CachedNode {
  el: SVGGElement;
  node: SimNode;
  lastTransform: string;
}

export interface TopologyDomCacheRefs {
  zoomLayerRef: React.RefObject<SVGGElement | null>;
  simNodesRef: React.RefObject<SimNode[]>;
  simLinksIndexMapRef: React.RefObject<Map<string, { link: SimLink; idx: number }>>;
  nodePosCacheRef: React.RefObject<Map<string, { x: number; y: number; vx: number; vy: number }>>;
  cachedVisEdgesRef: React.MutableRefObject<CachedVisEdge[]>;
  cachedHitEdgesRef: React.MutableRefObject<CachedPathEdge[]>;
  cachedFlowEdgesRef: React.MutableRefObject<CachedPathEdge[]>;
  cachedTagEdgesRef: React.MutableRefObject<CachedTagEdge[]>;
  cachedNodesRef: React.MutableRefObject<CachedNode[]>;
  scopeRef: React.RefObject<TreeScope>;
}

export function syncTopologyDomCache(refs: TopologyDomCacheRefs): void {
  const layerEl = refs.zoomLayerRef.current;
  if (!layerEl) return;

  const links = refs.simLinksIndexMapRef.current;
  const visEls = layerEl.querySelectorAll<SVGPathElement>('path.sim-edge-vis');
  const hitEls = layerEl.querySelectorAll<SVGPathElement>('path.sim-edge-hit');
  const flowEls = layerEl.querySelectorAll<SVGPathElement>('path.sim-edge-flow');
  const tagEls = layerEl.querySelectorAll<SVGTextElement>('text.sim-edge-tag');
  const nodeEls = layerEl.querySelectorAll<SVGGElement>('g.sim-node-g');

  const visArr: CachedVisEdge[] = [];
  for (let i = 0; i < visEls.length; i++) {
    const el = visEls[i];
    if (!el) continue;
    const eid = el.getAttribute('data-edge-id');
    const entry = eid ? links.get(eid) : undefined;
    if (entry) {
      visArr.push({
        el,
        link: entry.link,
        idx: entry.idx,
        lastSx: NaN,
        lastSy: NaN,
        lastTx: NaN,
        lastTy: NaN,
        lastD: el.getAttribute('d') || '',
        lastMx: 0,
        lastMy: 0,
      });
    }
  }
  refs.cachedVisEdgesRef.current = visArr;

  const hitArr: CachedPathEdge[] = [];
  for (let i = 0; i < hitEls.length; i++) {
    const el = hitEls[i];
    if (!el) continue;
    const eid = el.getAttribute('data-edge-id');
    const entry = eid ? links.get(eid) : undefined;
    if (entry) hitArr.push({ el, link: entry.link, idx: entry.idx, lastD: el.getAttribute('d') || '' });
  }
  refs.cachedHitEdgesRef.current = hitArr;

  const flowArr: CachedPathEdge[] = [];
  for (let i = 0; i < flowEls.length; i++) {
    const el = flowEls[i];
    if (!el) continue;
    const eid = el.getAttribute('data-edge-id');
    const entry = eid ? links.get(eid) : undefined;
    if (entry) flowArr.push({ el, link: entry.link, idx: entry.idx, lastD: el.getAttribute('d') || '' });
  }
  refs.cachedFlowEdgesRef.current = flowArr;

  const tagArr: CachedTagEdge[] = [];
  for (let i = 0; i < tagEls.length; i++) {
    const el = tagEls[i];
    if (!el) continue;
    const eid = el.getAttribute('data-edge-id');
    const entry = eid ? links.get(eid) : undefined;
    if (entry) {
      tagArr.push({
        el,
        link: entry.link,
        idx: entry.idx,
        lastX: el.getAttribute('x') || '',
        lastY: el.getAttribute('y') || '',
      });
    }
  }
  refs.cachedTagEdgesRef.current = tagArr;

  const nodeMap = new Map(refs.simNodesRef.current.map((n) => [n.id, n]));
  const nodeArr: CachedNode[] = [];
  for (let i = 0; i < nodeEls.length; i++) {
    const el = nodeEls[i];
    if (!el) continue;
    const nid = el.getAttribute('data-node-id');
    const node = nid ? nodeMap.get(nid) : undefined;
    if (node) {
      nodeArr.push({
        el,
        node,
        lastTransform: el.getAttribute('transform') || '',
      });
    }
  }
  refs.cachedNodesRef.current = nodeArr;
}

export function paintTopologyTick(refs: TopologyDomCacheRefs): void {
  const visArr = refs.cachedVisEdgesRef.current;
  const hitArr = refs.cachedHitEdgesRef.current;
  const flowArr = refs.cachedFlowEdgesRef.current;
  const tagArr = refs.cachedTagEdgesRef.current;
  const nodeArr = refs.cachedNodesRef.current;
  if (visArr.length === 0 && nodeArr.length === 0) return;

  const preferRiverFlow = refs.scopeRef.current !== 'all';
  const pathCache = new Map<string, { d: string; mx: number; my: number }>();

  for (let i = 0; i < visArr.length; i++) {
    const entry = visArr[i];
    if (!entry) continue;
    const { el, link: lk, idx } = entry;
    const s = typeof lk.source === 'object' && lk.source !== null ? (lk.source as SimNode) : null;
    const t = typeof lk.target === 'object' && lk.target !== null ? (lk.target as SimNode) : null;
    if (!s || !t || s.x == null || s.y == null || t.x == null || t.y == null) continue;

    const rsx = round1(s.x);
    const rsy = round1(s.y);
    const rtx = round1(t.x);
    const rty = round1(t.y);

    if (
      entry.lastD !== '' &&
      rsx === entry.lastSx &&
      rsy === entry.lastSy &&
      rtx === entry.lastTx &&
      rty === entry.lastTy
    ) {
      pathCache.set(lk.id, { d: entry.lastD, mx: entry.lastMx, my: entry.lastMy });
      continue;
    }

    entry.lastSx = rsx;
    entry.lastSy = rsy;
    entry.lastTx = rtx;
    entry.lastTy = rty;

    const curve = computeEdgeCurve(s.x, s.y, t.x, t.y, lk.kind, idx, preferRiverFlow);
    entry.lastMx = curve.mx;
    entry.lastMy = curve.my;
    pathCache.set(lk.id, curve);

    if (entry.lastD !== curve.d) {
      entry.lastD = curve.d;
      el.setAttribute('d', curve.d);
    }
  }

  for (let i = 0; i < hitArr.length; i++) {
    const entry = hitArr[i];
    if (!entry) continue;
    const cached = pathCache.get(entry.link.id);
    if (cached && entry.lastD !== cached.d) {
      entry.lastD = cached.d;
      entry.el.setAttribute('d', cached.d);
    }
  }

  for (let i = 0; i < flowArr.length; i++) {
    const entry = flowArr[i];
    if (!entry) continue;
    const cached = pathCache.get(entry.link.id);
    if (cached && entry.lastD !== cached.d) {
      entry.lastD = cached.d;
      entry.el.setAttribute('d', cached.d);
    }
  }

  for (let i = 0; i < tagArr.length; i++) {
    const entry = tagArr[i];
    if (!entry) continue;
    const cached = pathCache.get(entry.link.id);
    if (cached) {
      const nx = String(cached.mx);
      const ny = String(round1(cached.my - 5));
      if (entry.lastX !== nx) {
        entry.lastX = nx;
        entry.el.setAttribute('x', nx);
      }
      if (entry.lastY !== ny) {
        entry.lastY = ny;
        entry.el.setAttribute('y', ny);
      }
    }
  }

  const posCache = refs.nodePosCacheRef.current;
  for (let i = 0; i < nodeArr.length; i++) {
    const entry = nodeArr[i];
    if (!entry) continue;
    const d = entry.node;
    const cx = d.x ?? d.targetX;
    const cy = d.y ?? d.targetY;
    posCache.set(d.id, {
      x: cx,
      y: cy,
      vx: d.vx ?? 0,
      vy: d.vy ?? 0,
    });
    const x = round1(cx - d.w / 2);
    const y = round1(cy - d.h / 2);
    const nextTransform = `translate(${x},${y})`;
    if (entry.lastTransform !== nextTransform) {
      entry.lastTransform = nextTransform;
      entry.el.setAttribute('transform', nextTransform);
    }
  }
}

export function getTopologyGraphBounds(nodes: SimNode[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  nodes.forEach((n) => {
    const nx = n.x ?? n.targetX;
    const ny = n.y ?? n.targetY;
    minX = Math.min(minX, nx - n.w / 2);
    maxX = Math.max(maxX, nx + n.w / 2);
    minY = Math.min(minY, ny - n.h / 2);
    maxY = Math.max(maxY, ny + n.h / 2);
  });
  if (!Number.isFinite(minX)) {
    return { minX: -400, maxX: 400, minY: -300, maxY: 300 };
  }
  return { minX, maxX, minY, maxY };
}
