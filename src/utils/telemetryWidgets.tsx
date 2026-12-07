import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Eraser,
  Eye,
  HelpCircle,
  PauseCircle,
  PenTool,
  RefreshCw,
} from 'lucide-react';
import {
  CognitiveMasteryClass,
  QuestionAttemptTelemetry,
  QuestionConfidence,
  ScratchpadStroke,
  TelemetryEventRecord,
  TelemetryHelpType,
} from '../types/workbench';
import type { TwinEvaluatedItem } from './digitalTwinEngine';
import { MASTERY_CLASS_META, QuestionDraftState } from './telemetryClassification';

interface TelemetryObserverCardProps {
  qKey: string;
  active: boolean;
  onVisibilityChange: (qKey: string, visible: boolean) => void;
  className?: string;
  children: React.ReactNode;
}

export const TelemetryObserverCard: React.FC<TelemetryObserverCardProps> = ({
  qKey,
  active,
  onVisibilityChange,
  className = '',
  children,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !active || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          onVisibilityChange(qKey, entry.isIntersecting);
        });
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      onVisibilityChange(qKey, false);
    };
  }, [qKey, active, onVisibilityChange]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

export const ScratchpadMiniPreview: React.FC<{
  strokes?: ScratchpadStroke[];
  className?: string;
}> = ({ strokes, className = 'h-10 w-24' }) => {
  if (!strokes || strokes.length === 0) return null;
  return (
    <svg
      viewBox="0 0 320 120"
      className={`rounded border border-slate-200 bg-[#FDFBF7] ${className}`}
      aria-label="草稿笔迹缩略图"
    >
      {strokes.map((st, idx) => (
        <polyline
          key={idx}
          fill="none"
          stroke={st.color || '#1e293b'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={st.points.map(([x, y]) => `${x},${y}`).join(' ')}
        />
      ))}
    </svg>
  );
};

interface InlineScratchpadProps {
  strokes: ScratchpadStroke[];
  note: string;
  onAddStroke: (stroke: ScratchpadStroke) => void;
  onClear: () => void;
  onChangeNote: (note: string) => void;
}

const InlineScratchpad: React.FC<InlineScratchpadProps> = ({
  strokes,
  note,
  onAddStroke,
  onClear,
  onChangeNote,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drawingPts, setDrawingPts] = useState<[number, number][] | null>(null);

  const toViewBoxPoint = (clientX: number, clientY: number): [number, number] | null => {
    const el = svgRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.round(((clientX - rect.left) / rect.width) * 320);
    const y = Math.round(((clientY - rect.top) / rect.height) * 120);
    return [Math.max(0, Math.min(320, x)), Math.max(0, Math.min(120, y))];
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-[#FDFBF7] p-2.5 space-y-2">
      <div className="flex items-center justify-between text-[11px] text-slate-600">
        <span className="font-semibold flex items-center gap-1">
          <PenTool className="h-3 w-3 text-blue-700" />
          草稿演算板（自动计入遥测笔迹 · {strokes.length} 笔）
        </span>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 cursor-pointer"
        >
          <Eraser className="h-3 w-3" />
          <span>清空草稿</span>
        </button>
      </div>
      <svg
        ref={svgRef}
        viewBox="0 0 320 120"
        onPointerDown={(e) => {
          const pt = toViewBoxPoint(e.clientX, e.clientY);
          if (pt) {
            (e.target as Element).setPointerCapture?.(e.pointerId);
            setDrawingPts([pt]);
          }
        }}
        onPointerMove={(e) => {
          if (!drawingPts) return;
          const pt = toViewBoxPoint(e.clientX, e.clientY);
          if (pt) setDrawingPts((prev) => (prev ? [...prev, pt] : [pt]));
        }}
        onPointerUp={() => {
          if (drawingPts && drawingPts.length >= 2) {
            onAddStroke({ points: drawingPts, color: '#0f172a' });
          }
          setDrawingPts(null);
        }}
        className="w-full h-28 rounded border border-dashed border-slate-300 bg-white touch-none cursor-crosshair"
      >
        <line x1="0" y1="60" x2="320" y2="60" stroke="#f1f5f9" strokeWidth="1" />
        <line x1="160" y1="0" x2="160" y2="120" stroke="#f1f5f9" strokeWidth="1" />
        {strokes.map((st, idx) => (
          <polyline
            key={idx}
            fill="none"
            stroke={st.color || '#0f172a'}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={st.points.map(([x, y]) => `${x},${y}`).join(' ')}
          />
        ))}
        {drawingPts && drawingPts.length >= 2 && (
          <polyline
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={drawingPts.map(([x, y]) => `${x},${y}`).join(' ')}
          />
        )}
      </svg>
      <input
        type="text"
        value={note}
        onChange={(e) => onChangeNote(e.target.value)}
        placeholder="顺手写一句核心式或卡点备注（如 F=BIL / 漏看标况）..."
        className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none"
      />
    </div>
  );
};

interface TelemetryConfirmBarProps {
  qKey: string;
  draft: QuestionDraftState;
  isMulti?: boolean;
  elapsedSec: number;
  helpHintText?: string;
  explanationText?: string;
  onSelectConfidence: (confidence: QuestionConfidence) => void;
  onRequestHelp?: (helpType: TelemetryHelpType) => void;
  onViewExplanation?: (open: boolean) => void;
  onAddScratchStroke?: (stroke: ScratchpadStroke) => void;
  onClearScratchpad?: () => void;
  onChangeScratchNote?: (note: string) => void;
  onSubmit: () => void;
}

const CONFIDENCE_OPTIONS: { key: QuestionConfidence; label: string }[] = [
  { key: 'sure', label: '确定' },
  { key: 'unsure', label: '有点犹豫' },
  { key: 'guess', label: '有点蒙' },
];

export const TelemetryConfirmBar: React.FC<TelemetryConfirmBarProps> = ({
  draft,
  isMulti = false,
  elapsedSec,
  helpHintText,
  explanationText,
  onSelectConfidence,
  onRequestHelp,
  onViewExplanation,
  onAddScratchStroke,
  onClearScratchpad,
  onChangeScratchNote,
  onSubmit,
}) => {
  const [scratchOpen, setScratchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [explainOpen, setExplainOpen] = useState(false);

  const hasSelection = isMulti
    ? draft.pickedMulti.length > 0
    : draft.pickedSingle !== undefined;
  const hasRichDraft =
    scratchOpen ||
    helpOpen ||
    explainOpen ||
    draft.scratchpadStrokes.length > 0 ||
    draft.helpRequested ||
    draft.viewedExplanation;

  if (
    !hasSelection &&
    !hasRichDraft &&
    !onAddScratchStroke &&
    !onRequestHelp &&
    !onViewExplanation
  ) {
    return null;
  }

  const pickedSingle = draft.pickedSingle ?? 0;
  const pickedText = hasSelection
    ? isMulti
      ? draft.pickedMulti.map((i) => ['A', 'B', 'C', 'D'][i] ?? String(i + 1)).join('')
      : ['A', 'B', 'C', 'D'][pickedSingle] ?? String(pickedSingle + 1)
    : null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-slate-600">
          {pickedText ? (
            <span className="font-semibold text-slate-900">
              已预选 <span className="font-mono-num text-blue-700">{pickedText}</span>
            </span>
          ) : (
            <span className="text-[11px] font-medium text-slate-500">遥测采集就绪</span>
          )}
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-slate-500">
            <Clock className="h-3 w-3" /> {elapsedSec}s
          </span>
          {draft.pausePoints.length > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-slate-600">
                <PauseCircle className="h-3 w-3 text-amber-600" /> 停顿 {draft.pausePoints.length} 处
              </span>
            </>
          )}
          {draft.switches > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-amber-700 font-medium">
                <RefreshCw className="h-3 w-3" /> 改选 {draft.switches} 次
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onAddScratchStroke && (
            <button
              type="button"
              onClick={() => setScratchOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                scratchOpen || draft.scratchpadStrokes.length > 0
                  ? 'border-blue-300 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              <PenTool className="h-3 w-3" />
              <span>
                {draft.scratchpadStrokes.length > 0
                  ? `草稿(${draft.scratchpadStrokes.length}笔)`
                  : '草稿演算'}
              </span>
            </button>
          )}
          {onRequestHelp && (
            <button
              type="button"
              onClick={() => {
                if (!helpOpen) onRequestHelp('textbook_hint');
                setHelpOpen((v) => !v);
              }}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                helpOpen || draft.helpRequested
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              <HelpCircle className="h-3 w-3" />
              <span>{draft.helpRequested ? '已求助支架' : '求助提示'}</span>
            </button>
          )}
          {onViewExplanation && (
            <button
              type="button"
              onClick={() => {
                const next = !explainOpen;
                onViewExplanation(next);
                setExplainOpen(next);
              }}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                explainOpen || draft.viewedExplanation
                  ? 'border-cyan-300 bg-cyan-50 text-cyan-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-3 w-3" />
              <span>{draft.viewedExplanation ? '已看解析' : '看解析'}</span>
            </button>
          )}

          {hasSelection && (
            <>
              <div className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                {CONFIDENCE_OPTIONS.map((opt) => {
                  const active = draft.confidence === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => onSelectConfidence(opt.key)}
                      className={`rounded px-2 py-0.5 font-medium cursor-pointer transition-colors ${
                        active
                          ? opt.key === 'sure'
                            ? 'bg-emerald-600 text-white'
                            : opt.key === 'unsure'
                            ? 'bg-amber-600 text-white'
                            : 'bg-orange-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onSubmit}
                className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>确认提交</span>
              </button>
            </>
          )}
        </div>
      </div>

      {helpOpen && (
        <div className="rounded border border-amber-200 bg-amber-50/60 px-2.5 py-2 text-[11px] text-amber-950">
          <span className="font-bold">KC 思路支架（已计入“求助”遥测）：</span>
          {helpHintText || '先圈出题干限定条件，并确认本题属于哪一条前置定律/守恒式，再代入边界极值检验。'}
        </div>
      )}

      {explainOpen && (
        <div className="rounded border border-cyan-200 bg-cyan-50/50 px-2.5 py-2 text-[11px] text-cyan-950 leading-relaxed">
          <span className="font-bold">解析依据预览（已计入“看解析”遥测）：</span>
          {explanationText || '核对核心定理适用条件、隐含边界及单位量纲，再自行重新推导一遍。'}
        </div>
      )}

      {scratchOpen && onAddScratchStroke && onClearScratchpad && onChangeScratchNote && (
        <InlineScratchpad
          strokes={draft.scratchpadStrokes}
          note={draft.scratchpadNote}
          onAddStroke={onAddScratchStroke}
          onClear={onClearScratchpad}
          onChangeNote={onChangeScratchNote}
        />
      )}
    </div>
  );
};

export const QuestionTwinCornerBadge: React.FC<{
  telemetry?: QuestionAttemptTelemetry | TelemetryEventRecord | TwinEvaluatedItem;
  resolvedEvent?: {
    masteryClass: CognitiveMasteryClass;
    stabilityScore: number;
    reasonText: string;
    isTransferContext?: boolean;
    ok?: boolean;
  };
}> = ({ telemetry, resolvedEvent }) => {
  const effectiveClass = resolvedEvent?.masteryClass ?? telemetry?.masteryClass;
  if (!effectiveClass) return null;

  const reason = resolvedEvent?.reasonText ?? telemetry?.reasonText ?? '';
  const isTransferFail =
    Boolean(resolvedEvent?.isTransferContext ?? telemetry?.isTransferContext) &&
    resolvedEvent?.ok === false;

  if (effectiveClass === 'lucky_guess') {
    return (
      <span
        title={reason}
        className="inline-flex items-center rounded border border-rose-400 bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-800 whitespace-nowrap shrink-0"
      >
        这题你蒙对了
      </span>
    );
  }

  if (isTransferFail) {
    return (
      <span
        title={reason}
        className="inline-flex items-center rounded border border-rose-400 bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-900 whitespace-nowrap shrink-0"
      >
        迁移失守 · 换情境崩
      </span>
    );
  }

  if (effectiveClass === 'pseudo_mastery') {
    return (
      <span
        title={reason}
        className="inline-flex items-center rounded border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-800 whitespace-nowrap shrink-0"
      >
        假会警报
      </span>
    );
  }

  if (effectiveClass === 'true_mastery') {
    const stab = resolvedEvent?.stabilityScore ?? telemetry?.stabilityScore ?? 85;
    return (
      <span
        title={reason}
        className="font-mono-num text-[11px] font-semibold text-emerald-700 whitespace-nowrap shrink-0"
      >
        真会 · {stab}%
      </span>
    );
  }

  return (
    <span
      title={reason}
      className="text-[11px] font-semibold text-rose-700 whitespace-nowrap shrink-0"
    >
      未掌握
    </span>
  );
};

export const TelemetryResultStrip: React.FC<{
  telemetry?: QuestionAttemptTelemetry | TwinEvaluatedItem;
  resolvedEvent?: {
    masteryClass: CognitiveMasteryClass;
    stabilityScore: number;
    reasonText: string;
  };
}> = ({ telemetry, resolvedEvent }) => {
  if (!telemetry && !resolvedEvent) return null;
  const effectiveClass = resolvedEvent?.masteryClass ?? telemetry?.masteryClass ?? 'unmastered';
  const meta = MASTERY_CLASS_META[effectiveClass];
  const reasonText = resolvedEvent?.reasonText ?? telemetry?.reasonText ?? meta.desc;
  const stabilityScore = resolvedEvent?.stabilityScore ?? telemetry?.stabilityScore ?? 0;
  const scratchpadStrokes =
    telemetry && 'scratchpadStrokes' in telemetry ? telemetry.scratchpadStrokes : undefined;
  const scratchpadStrokeCount =
    telemetry && 'scratchpadStrokeCount' in telemetry ? telemetry.scratchpadStrokeCount : 0;

  return (
    <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`font-bold ${
            effectiveClass === 'lucky_guess' ? 'text-rose-700' : meta.textCls
          }`}
        >
          {effectiveClass === 'lucky_guess'
            ? '孪生警报：这题你蒙对了'
            : effectiveClass === 'pseudo_mastery'
            ? '孪生警报：假会（脆弱通过）'
            : `孪生判定：${meta.short}`}
        </span>
        {telemetry?.kcId && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num font-semibold text-blue-700">
              {telemetry.kcId}
            </span>
          </>
        )}
        {telemetry && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-slate-600">
              用时 {telemetry.timeSec}s
            </span>
          </>
        )}
        {(telemetry?.pauseCount ?? 0) > 0 && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-slate-600">
              停顿 {telemetry?.pauseCount} 处
            </span>
          </>
        )}
        {telemetry && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-slate-600">
              改选 {telemetry.answerSwitches} 次
            </span>
          </>
        )}
        {telemetry?.helpRequested && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-amber-700 font-medium">曾求助</span>
          </>
        )}
        {telemetry?.viewedExplanation && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-0.5 text-slate-600">
              <Eye className="h-3 w-3" /> 看解析
            </span>
          </>
        )}
        {telemetry?.hasScratchpad && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-0.5 text-blue-700 font-medium">
              <PenTool className="h-3 w-3" /> 有草稿({scratchpadStrokeCount || 1}笔)
            </span>
          </>
        )}
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span className="text-slate-500">{reasonText}</span>
      </div>
      <div className="flex items-center gap-2">
        <ScratchpadMiniPreview strokes={scratchpadStrokes} className="h-7 w-16" />
        <span className={`inline-flex items-center gap-1 font-mono-num font-bold ${meta.textCls}`}>
          <HelpCircle className="h-3 w-3" />
          稳固度 {stabilityScore}%
        </span>
      </div>
    </div>
  );
};
