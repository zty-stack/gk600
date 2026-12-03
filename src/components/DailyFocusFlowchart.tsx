import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  GitBranch,
  Layers,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { LESSON_MAP, SUBJECTS, SUBJECT_INK } from '../data/curriculum';
import { DailyFocusChainResult, DailyFocusEdge, DailyFocusNode } from '../services/aiService';
import { MistakeRecord, SubjectKey } from '../types/workbench';

interface DailyFocusFlowchartProps {
  today: string;
  data: DailyFocusChainResult | null;
  loading: boolean;
  error: string | null;
  wrongs: MistakeRecord[];
  completedNodeIds: string[];
  onToggleNodeComplete: (nodeId: string) => void;
  onRegenerate: () => void;
  onOpenLesson: (lessonId: string) => void;
  onNavigate: (tab: string) => void;
  onReviewMistake?: (mistakeId: string, mastered: boolean) => void;
}

interface NodeCoord {
  x: number;
  y: number;
}

function computeNodeCoords(count: number, width: number, height: number): NodeCoord[] {
  if (count <= 0) return [];
  const padX = Math.min(118, Math.max(88, width * 0.145));
  const usableW = Math.max(160, width - padX * 2);
  const topY = Math.round(height * 0.31);
  const bottomY = Math.round(height * 0.69);
  const midY = Math.round(height * 0.5);

  if (count === 1) {
    return [{ x: width / 2, y: midY }];
  }
  if (count === 2) {
    return [
      { x: padX + usableW * 0.15, y: midY },
      { x: padX + usableW * 0.85, y: midY },
    ];
  }
  if (count === 3) {
    return [
      { x: padX, y: Math.round(height * 0.56) },
      { x: width / 2, y: Math.round(height * 0.3) },
      { x: width - padX, y: Math.round(height * 0.56) },
    ];
  }
  return Array.from({ length: count }, (_, idx) => {
    const ratio = count === 1 ? 0.5 : idx / (count - 1);
    const x = Math.round(padX + usableW * ratio);
    const y = idx % 2 === 0 ? topY : bottomY;
    return { x, y };
  });
}

function buildCurvePath(from: NodeCoord, to: NodeCoord): {
  d: string;
  labelX: number;
  labelY: number;
} {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const cx1 = from.x + dx * 0.45;
  const cy1 = from.y + (Math.abs(dy) < 12 ? -36 : dy * 0.08);
  const cx2 = to.x - dx * 0.45;
  const cy2 = to.y - (Math.abs(dy) < 12 ? 36 : dy * 0.08);
  const d = `M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`;
  // Cubic Bezier midpoint at t=0.5
  const labelX = 0.125 * from.x + 0.375 * cx1 + 0.375 * cx2 + 0.125 * to.x;
  const labelY = 0.125 * from.y + 0.375 * cy1 + 0.375 * cy2 + 0.125 * to.y;
  return { d, labelX, labelY };
}

function getUrgencyDisplay(urgency: DailyFocusNode['urgency']) {
  switch (urgency) {
    case 'overdue':
      return {
        textCls: 'text-red-700',
        borderCls: 'border-red-300',
        activeBgCls: 'bg-red-50/70',
        Icon: AlertTriangle,
      };
    case 'due_today':
      return {
        textCls: 'text-amber-700',
        borderCls: 'border-amber-300',
        activeBgCls: 'bg-amber-50/70',
        Icon: Clock,
      };
    case 'upcoming':
      return {
        textCls: 'text-sky-700',
        borderCls: 'border-sky-300',
        activeBgCls: 'bg-sky-50/60',
        Icon: GitBranch,
      };
    default:
      return {
        textCls: 'text-slate-700',
        borderCls: 'border-slate-300',
        activeBgCls: 'bg-slate-50',
        Icon: Layers,
      };
  }
}

export const DailyFocusFlowchart: React.FC<DailyFocusFlowchartProps> = ({
  today,
  data,
  loading,
  error,
  wrongs,
  completedNodeIds,
  onToggleNodeComplete,
  onRegenerate,
  onOpenLesson,
  onNavigate,
  onReviewMistake,
}) => {
  const nodes = data?.nodes || [];
  const edges = data?.edges || [];

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeIdx, setSelectedEdgeIdx] = useState<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 720, h: 356 });

  useEffect(() => {
    if (nodes.length === 0) {
      setSelectedNodeId(null);
      setSelectedEdgeIdx(null);
      return;
    }
    if (!selectedNodeId || !nodes.some((n) => n.id === selectedNodeId)) {
      setSelectedNodeId(nodes[0].id);
      setSelectedEdgeIdx(null);
    }
  }, [nodes, selectedNodeId]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [nodes.length]);

  const unmasteredDueCount = useMemo(
    () => wrongs.filter((w) => !w.mastered && w.nextReviewAt <= today).length,
    [wrongs, today]
  );
  const unmasteredTotalCount = useMemo(
    () => wrongs.filter((w) => !w.mastered).length,
    [wrongs]
  );
  const masteredCount = useMemo(
    () => wrongs.filter((w) => w.mastered).length,
    [wrongs]
  );

  const selectedNodeIndex = Math.max(
    0,
    nodes.findIndex((n) => n.id === selectedNodeId)
  );
  const selectedNode: DailyFocusNode | null = nodes[selectedNodeIndex] || nodes[0] || null;
  const selectedEdge: DailyFocusEdge | null =
    selectedEdgeIdx !== null ? edges[selectedEdgeIdx] || null : null;

  const coords = useMemo(
    () => computeNodeCoords(nodes.length, stageSize.w, stageSize.h),
    [nodes.length, stageSize.w, stageSize.h]
  );

  const nodeCoordMap = useMemo(() => {
    const map = new Map<string, NodeCoord>();
    nodes.forEach((n, idx) => {
      if (coords[idx]) map.set(n.id, coords[idx]);
    });
    return map;
  }, [nodes, coords]);

  const linkedMistakes = useMemo(() => {
    if (!selectedNode) return [];
    const byId = new Set(selectedNode.linkedWrongIds || []);
    const direct = wrongs.filter((w) => byId.has(w.id));
    if (direct.length > 0) return direct;
    // Secondary matching by lessonId / chapId / subj among unmastered wrongs
    return wrongs
      .filter(
        (w) =>
          !w.mastered &&
          ((selectedNode.lessonId && w.lessonId === selectedNode.lessonId) ||
            (selectedNode.chapId && w.chapId === selectedNode.chapId) ||
            w.subj === selectedNode.subj)
      )
      .slice(0, 4);
  }, [selectedNode, wrongs]);

  const outgoingEdges = useMemo(() => {
    if (!selectedNode) return [];
    return edges.filter((e) => e.fromId === selectedNode.id);
  }, [edges, selectedNode]);

  const incomingEdges = useMemo(() => {
    if (!selectedNode) return [];
    return edges.filter((e) => e.toId === selectedNode.id);
  }, [edges, selectedNode]);

  const completedCount = nodes.filter((n) => completedNodeIds.includes(n.id)).length;

  return (
    <section
      aria-label="今日核心突破知识链流程图"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-sky-700 inline-flex items-center gap-1.5">
              <GitBranch className="h-3.5 w-3.5" />
              <span>AI 错题优先级诊断</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              到期未掌握 {unmasteredDueCount} 道
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              全部未掌握 {unmasteredTotalCount} 道
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              已掌握排除 {masteredCount} 道
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
            今日核心知识点突破链条
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
            {loading
              ? '正在读取错题本的 nextReviewAt 到期时间与 mastered 掌握状态，生成今日 3–5 个核心知识点突破流程图...'
              : data?.summary ||
                '自动按逾期/今日到期未掌握错题与依赖链顺序，锁定今日最优先攻克的 3–5 个提分节点。'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {nodes.length > 0 && (
            <span className="text-xs font-mono-num font-semibold text-slate-600 px-2 py-1">
              已突破 {completedCount}/{nodes.length} · 约 {data?.totalEstimatedMins || 60}m
            </span>
          )}
          <button
            type="button"
            onClick={onRegenerate}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-sky-400 hover:bg-white disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-sky-700 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? '生成中...' : '重新生成链条'}</span>
          </button>
        </div>
      </div>

      {/* Error State (explicit error message + retry, never masked) */}
      {error && !loading && (
        <div className="rounded-xl border border-red-200 bg-red-50/60 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-red-900">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold">今日突破链生成遇到问题</div>
              <div className="text-red-700">{error}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重试生成</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && nodes.length === 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-[#f8fafc] p-6 h-[340px] flex flex-col justify-between">
            <div className="text-xs font-medium text-slate-500">
              正在根据错题复习日期与专题依赖推导 3–5 步突破路径...
            </div>
            <div className="grid grid-cols-3 gap-4 my-auto">
              {[1, 2, 3].map((k) => (
                <div
                  key={k}
                  className="h-24 rounded-xl border border-slate-200 bg-white/80 p-3 flex flex-col justify-between"
                >
                  <div className="h-2.5 w-16 rounded bg-slate-200" />
                  <div className="h-3.5 w-full rounded bg-slate-200" />
                  <div className="h-2.5 w-20 rounded bg-slate-100" />
                </div>
              ))}
            </div>
            <div className="text-[11px] text-slate-400">
              模型：Gemini · 依据 nextReviewAt 优先级与未掌握状态排序
            </div>
          </div>
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50/70 p-5 h-[340px] flex flex-col justify-center items-center text-center text-xs text-slate-500">
            正在装载节点诊断卡与关联错题详情...
          </div>
        </div>
      )}

      {/* Interactive Two-Zone Sandbox Layout */}
      {nodes.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Zone: Interactive Flowchart Canvas */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 bg-[#f8fafc] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                交互路径图 · 点击节点或连线查看突破方案
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const prevIdx = Math.max(0, selectedNodeIndex - 1);
                    setSelectedNodeId(nodes[prevIdx]?.id || null);
                    setSelectedEdgeIdx(null);
                  }}
                  disabled={selectedNodeIndex <= 0}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>上一步</span>
                </button>
                <span className="font-mono-num text-xs text-slate-600 px-1.5">
                  {selectedNodeIndex + 1}/{nodes.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = Math.min(nodes.length - 1, selectedNodeIndex + 1);
                    setSelectedNodeId(nodes[nextIdx]?.id || null);
                    setSelectedEdgeIdx(null);
                  }}
                  disabled={selectedNodeIndex >= nodes.length - 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  <span>下一步</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Desktop Interactive Spatial DAG Flowchart */}
            <div
              ref={stageRef}
              className="hidden md:block relative w-full h-[356px] rounded-lg border border-slate-200/80 bg-white overflow-hidden"
            >
              <svg
                width={stageSize.w}
                height={stageSize.h}
                viewBox={`0 0 ${stageSize.w} ${stageSize.h}`}
                className="absolute inset-0 pointer-events-auto"
                aria-hidden="true"
              >
                <defs>
                  <pattern
                    id="daily-focus-grid"
                    width="24"
                    height="24"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 24 0 L 0 0 0 24"
                      fill="none"
                      stroke="#f1f5f9"
                      strokeWidth="1"
                    />
                  </pattern>
                  <marker
                    id="flow-arrow-idle"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#94a3b8" />
                  </marker>
                  <marker
                    id="flow-arrow-active"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#0284c7" />
                  </marker>
                  <marker
                    id="flow-arrow-done"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#059669" />
                  </marker>
                </defs>

                <rect width={stageSize.w} height={stageSize.h} fill="url(#daily-focus-grid)" />

                {edges.map((edge, idx) => {
                  const p1 = nodeCoordMap.get(edge.fromId);
                  const p2 = nodeCoordMap.get(edge.toId);
                  if (!p1 || !p2) return null;

                  // Shorten path start/end slightly to meet card perimeter gracefully
                  const dx = p2.x - p1.x;
                  const dy = p2.y - p1.y;
                  const dist = Math.hypot(dx, dy) || 1;
                  const startPad = 56;
                  const endPad = 58;
                  const sx = p1.x + (dx / dist) * startPad;
                  const sy = p1.y + (dy / dist) * (Math.abs(dy) > Math.abs(dx) ? 38 : 22);
                  const tx = p2.x - (dx / dist) * endPad;
                  const ty = p2.y - (dy / dist) * (Math.abs(dy) > Math.abs(dx) ? 38 : 22);

                  const { d, labelX, labelY } = buildCurvePath({ x: sx, y: sy }, { x: tx, y: ty });
                  const isEdgeSelected = selectedEdgeIdx === idx;
                  const isConnected =
                    selectedNode &&
                    (edge.fromId === selectedNode.id || edge.toId === selectedNode.id);
                  const isFromDone = completedNodeIds.includes(edge.fromId);

                  const strokeColor = isEdgeSelected || isConnected
                    ? '#0284c7'
                    : isFromDone
                    ? '#059669'
                    : '#cbd5e1';

                  const markerUrl =
                    isEdgeSelected || isConnected
                      ? 'url(#flow-arrow-active)'
                      : isFromDone
                      ? 'url(#flow-arrow-done)'
                      : 'url(#flow-arrow-idle)';

                  return (
                    <g
                      key={`${edge.fromId}-${edge.toId}-${idx}`}
                      className="cursor-pointer"
                      onClick={() => {
                        setSelectedEdgeIdx(idx);
                        setSelectedNodeId(edge.toId);
                      }}
                    >
                      <path d={d} fill="none" stroke="transparent" strokeWidth={18} />
                      <path
                        d={d}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isEdgeSelected || isConnected ? 2.4 : 1.75}
                        markerEnd={markerUrl}
                        className="transition-colors duration-150"
                      />
                      {(isConnected || isEdgeSelected) && (
                        <path
                          d={d}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth={2}
                          className="topology-stream-flow pointer-events-none"
                        />
                      )}
                      <g transform={`translate(${labelX}, ${labelY})`}>
                        <rect
                          x={-34}
                          y={-11}
                          width={68}
                          height={22}
                          rx={5}
                          fill={isEdgeSelected ? '#e0f2fe' : '#ffffff'}
                          stroke={isEdgeSelected || isConnected ? '#7dd3fc' : '#e2e8f0'}
                          strokeWidth={1}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="10"
                          fontWeight={600}
                          fill={isEdgeSelected || isConnected ? '#0369a1' : '#64748b'}
                        >
                          {edge.relation}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>

              {/* Interactive Node Cards positioned on coordinates */}
              {nodes.map((node, idx) => {
                const pos = coords[idx];
                if (!pos) return null;
                const isSelected = selectedNode?.id === node.id;
                const isDone = completedNodeIds.includes(node.id);
                const urg = getUrgencyDisplay(node.urgency);
                const UrgIcon = urg.Icon;
                const subjName = SUBJECTS[node.subj as SubjectKey]?.short || node.subj;
                const subjColor = SUBJECT_INK[node.subj as SubjectKey] || '#0284c7';

                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => {
                      setSelectedNodeId(node.id);
                      setSelectedEdgeIdx(null);
                    }}
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                      transform: 'translate(-50%, -50%)',
                      width: nodes.length >= 5 ? '144px' : '162px',
                    }}
                    className={`absolute z-10 rounded-xl border p-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      isSelected
                        ? 'border-sky-600 bg-white shadow-md ring-2 ring-sky-100 scale-[1.03]'
                        : isDone
                        ? 'border-emerald-300 bg-emerald-50/70 hover:border-emerald-400'
                        : `bg-white hover:border-sky-400 hover:shadow-xs ${urg.borderCls}`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="font-mono-num font-bold" style={{ color: subjColor }}>
                        0{node.order} · {subjName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-0.5 font-semibold ${
                          isDone ? 'text-emerald-700' : urg.textCls
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-3 w-3 shrink-0" />
                        ) : (
                          <UrgIcon className="h-3 w-3 shrink-0" />
                        )}
                        <span className="truncate max-w-[54px]">
                          {isDone ? '已突破' : node.urgencyLabel}
                        </span>
                      </span>
                    </div>

                    <div className="mt-1.5 text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                      {node.title}
                    </div>

                    <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono-num text-slate-500">
                      <span>{node.wrongCount > 0 ? `${node.wrongCount}题待破` : '防线补强'}</span>
                      <span>{node.nearestReviewAt.slice(5)}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Mobile Vertical Flowchart */}
            <div className="md:hidden space-y-2">
              {nodes.map((node, idx) => {
                const isSelected = selectedNode?.id === node.id;
                const isDone = completedNodeIds.includes(node.id);
                const urg = getUrgencyDisplay(node.urgency);
                const UrgIcon = urg.Icon;
                const subjName = SUBJECTS[node.subj as SubjectKey]?.name || node.subj;
                const nextEdge = edges.find(
                  (e) => e.fromId === node.id && e.toId === nodes[idx + 1]?.id
                );

                return (
                  <div key={node.id} className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNodeId(node.id);
                        setSelectedEdgeIdx(null);
                      }}
                      className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-sky-600 bg-white ring-2 ring-sky-100'
                          : isDone
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-num font-bold text-slate-700">
                          0{node.order} · {subjName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isDone ? 'text-emerald-700' : urg.textCls
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <UrgIcon className="h-3.5 w-3.5" />
                          )}
                          <span>{isDone ? '已突破' : node.urgencyLabel}</span>
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-bold text-slate-900">{node.title}</div>
                      <div className="mt-1 text-[11px] font-mono-num text-slate-500">
                        关联未掌握 {node.wrongCount} 道 · 复习基准 {node.nearestReviewAt}
                      </div>
                    </button>
                    {idx < nodes.length - 1 && (
                      <div className="flex items-center justify-center gap-1.5 py-0.5 text-[11px] text-slate-500">
                        <ArrowDown className="h-3.5 w-3.5 text-sky-600" />
                        <span>{nextEdge?.relation || '递进突破'}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Flow Strategy Footer Note */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-600 pt-1">
              <span>
                <b className="text-slate-800">链条编排逻辑：</b>
                {selectedEdge
                  ? `${selectedEdge.relation} — ${selectedEdge.reason}`
                  : data?.strategyNote}
              </span>
            </div>
          </div>

          {/* Right Zone: Selected Node Inspector & Mistake Action Deck */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4">
            {selectedNode ? (
              <>
                <div className="space-y-4">
                  {/* Metadata Line (Zero-Pill Typography) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span
                        className="font-bold"
                        style={{
                          color: SUBJECT_INK[selectedNode.subj as SubjectKey] || '#0284c7',
                        }}
                      >
                        步骤 0{selectedNode.order} ·{' '}
                        {SUBJECTS[selectedNode.subj as SubjectKey]?.name || selectedNode.subj}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={getUrgencyDisplay(selectedNode.urgency).textCls + ' font-semibold'}>
                        {selectedNode.urgencyLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">到期日 {selectedNode.nearestReviewAt}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleNodeComplete(selectedNode.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        completedNodeIds.includes(selectedNode.id)
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-400 hover:text-emerald-700'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>
                        {completedNodeIds.includes(selectedNode.id) ? '已完成突破' : '标记已突破'}
                      </span>
                    </button>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900">{selectedNode.title}</h3>
                    {LESSON_MAP[selectedNode.lessonId] && (
                      <div className="mt-1 text-xs text-slate-500">
                        对应课程：第 {LESSON_MAP[selectedNode.lessonId].no} 讲《
                        {LESSON_MAP[selectedNode.lessonId].title}》
                      </div>
                    )}
                  </div>

                  {/* Diagnosis & Action Steps */}
                  <div className="space-y-3 text-xs leading-relaxed">
                    <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                      <div className="font-semibold text-slate-900">卡点与失分归因</div>
                      <p className="text-slate-700">{selectedNode.coreGap}</p>
                    </div>

                    <div className="rounded-lg bg-sky-50/70 p-3 space-y-1">
                      <div className="font-semibold text-sky-900">今日突破动作</div>
                      <p className="text-slate-800">{selectedNode.actionStep}</p>
                      <p className="text-[11px] font-medium text-sky-800 pt-0.5">
                        验收标准：{selectedNode.breakthroughTarget}
                      </p>
                    </div>

                    {(incomingEdges.length > 0 || outgoingEdges.length > 0) && (
                      <div className="text-xs text-slate-600 space-y-1 pt-0.5">
                        {incomingEdges.map((e, i) => {
                          const prevNode = nodes.find((n) => n.id === e.fromId);
                          return prevNode ? (
                            <div key={`in-${i}`}>
                              前置依赖：
                              <button
                                type="button"
                                onClick={() => setSelectedNodeId(prevNode.id)}
                                className="font-semibold text-sky-700 hover:underline cursor-pointer"
                              >
                                0{prevNode.order} {prevNode.title}
                              </button>
                              <span className="text-slate-500">（{e.relation}）</span>
                            </div>
                          ) : null;
                        })}
                        {outgoingEdges.map((e, i) => {
                          const nextNode = nodes.find((n) => n.id === e.toId);
                          return nextNode ? (
                            <div key={`out-${i}`}>
                              解锁下游：
                              <button
                                type="button"
                                onClick={() => setSelectedNodeId(nextNode.id)}
                                className="font-semibold text-sky-700 hover:underline cursor-pointer"
                              >
                                0{nextNode.order} {nextNode.title}
                              </button>
                              <span className="text-slate-500">（{e.reason}）</span>
                            </div>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>

                  {/* Associated Wrongs List */}
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        关联错题回炉（{linkedMistakes.length}）
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('cards')}
                        className="font-semibold text-sky-700 hover:underline cursor-pointer"
                      >
                        前往错题本
                      </button>
                    </div>

                    {linkedMistakes.length > 0 ? (
                      <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                        {linkedMistakes.map((w) => {
                          const isOverdue = !w.mastered && w.nextReviewAt < today;
                          const isDueToday = !w.mastered && w.nextReviewAt === today;
                          return (
                            <div
                              key={w.id}
                              className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-slate-500 truncate">
                                  {w.source} · {w.trap}
                                </span>
                                <span
                                  className={`font-mono-num font-semibold shrink-0 ${
                                    w.mastered
                                      ? 'text-emerald-700'
                                      : isOverdue
                                      ? 'text-red-700'
                                      : isDueToday
                                      ? 'text-amber-700'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {w.mastered
                                    ? '已掌握'
                                    : isOverdue
                                    ? `逾期 (${w.nextReviewAt})`
                                    : isDueToday
                                    ? '今日到期'
                                    : w.nextReviewAt}
                                </span>
                              </div>
                              <p className="text-slate-800 line-clamp-2">{w.q}</p>
                              {onReviewMistake && !w.mastered && (
                                <div className="pt-0.5 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => onReviewMistake(w.id, true)}
                                    className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                                  >
                                    标记已掌握
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        当前节点暂无直接绑定的未掌握错题，已依据薄弱章节与讲义前置依赖纳入今日巩固链。
                      </p>
                    )}
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(selectedNode.lessonId)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>
                      进入第 {LESSON_MAP[selectedNode.lessonId]?.no || selectedNode.order} 讲精讲
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('real')}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>去真题验证</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-500 py-10 text-center">
                点击左侧任意节点查看详细突破步骤与关联错题。
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
