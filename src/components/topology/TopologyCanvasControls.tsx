import React from 'react';
import {
  Crosshair,
  GitBranch,
  Link2,
  Maximize2,
  Minimize2,
  Pin,
  PinOff,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SUBJECTS } from '../../data/curriculum';
import { DeepBranchNode, TertiaryFormulaNode } from '../../data/deepTopology';
import { Lesson } from '../../types/workbench';
import { SciText } from '../../utils/sciText';
import { LessonDiagramThumb } from '../SubjectDiagrams';
import { SimLink, TreeScope } from './topologyHelpers';

interface TopologyToolbarProps {
  scope: TreeScope;
  nodeCount: number;
  linkCount: number;
  drillSummary: { totalPracticed: number; totalCorrect: number; accuracyPct: number | null };
  showDependencies: boolean;
  onToggleDependencies: () => void;
  pinOnDrag: boolean;
  onTogglePinOnDrag: () => void;
  onReleaseAndRelayout: () => void;
  onFocusCurrentCluster: () => void;
  onFitToView: () => void;
  zoomPctSpanRef: React.RefObject<HTMLSpanElement | null>;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const TopologyToolbar: React.FC<TopologyToolbarProps> = ({
  scope,
  nodeCount,
  linkCount,
  drillSummary,
  showDependencies,
  onToggleDependencies,
  pinOnDrag,
  onTogglePinOnDrag,
  onReleaseAndRelayout,
  onFocusCurrentCluster,
  onFitToView,
  zoomPctSpanRef,
  isFullscreen,
  onToggleFullscreen,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:px-3.5 py-2 shrink-0">
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 min-w-0">
      <GitBranch className="h-3.5 w-3.5 text-blue-700 shrink-0" />
      <span className="font-semibold text-slate-900 truncate">
        {scope === 'all' ? '六科深度拓扑' : `${SUBJECTS[scope].name}深度细分拓扑`}
      </span>
      <span className="text-[11px] text-slate-500 font-mono-num shrink-0">
        {nodeCount}点 · {linkCount}线
      </span>
      <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-slate-500 border-l border-slate-200 pl-2">
        <span>热力与连线明暗：</span>
        <span className="inline-block h-2 w-12 rounded-xs bg-gradient-to-r from-slate-200 via-sky-500 to-emerald-600" />
        <span className="font-mono-num text-slate-700">
          真题实练 {drillSummary.totalPracticed} 题
          {drillSummary.accuracyPct !== null ? ` (${drillSummary.accuracyPct}%正)` : ''}
        </span>
      </span>
    </div>

    <div className="flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={onToggleDependencies}
        aria-pressed={showDependencies}
        title="开启/关闭四川高考章节前置知识依赖弧"
        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          showDependencies
            ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        <Link2 className="h-3 w-3" />
        <span>{showDependencies ? '依赖弧 · 开' : '知识依赖弧'}</span>
      </button>
      <button
        type="button"
        onClick={onTogglePinOnDrag}
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
          pinOnDrag
            ? 'border-blue-300 bg-blue-50 text-blue-800'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        {pinOnDrag ? <Pin className="h-3 w-3" /> : <PinOff className="h-3 w-3" />}
        <span className="hidden sm:inline">{pinOnDrag ? '拖拽固定' : '弹性松手'}</span>
      </button>
      <button
        type="button"
        onClick={onReleaseAndRelayout}
        title="释放所有固定节点并重新物理平衡"
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
      >
        <RotateCcw className="h-3 w-3" />
        <span className="hidden sm:inline">重排</span>
      </button>
      <button
        type="button"
        onClick={onFocusCurrentCluster}
        title="平滑居中当前节点及关联子知识点"
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
      >
        <Crosshair className="h-3 w-3" />
        <span>定位</span>
      </button>
      <button
        type="button"
        onClick={onFitToView}
        title="自适应画布"
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
      >
        <Maximize2 className="h-3 w-3" />
        <span ref={zoomPctSpanRef} className="font-mono-num">
          100%
        </span>
      </button>
      <button
        type="button"
        onClick={onToggleFullscreen}
        title={isFullscreen ? '退出全屏' : '全屏探索'}
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
          isFullscreen
            ? 'border-blue-600 bg-blue-600 text-white'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
        }`}
      >
        {isFullscreen ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
        <span>{isFullscreen ? '退出全屏' : '全屏'}</span>
      </button>
    </div>
  </div>
);

interface TopologyStageOverlaysProps {
  onZoomBy: (factor: number) => void;
  onFitToView: () => void;
  selectedEdge: SimLink | null;
  showDependencies: boolean;
  selectedAtom: TertiaryFormulaNode | null;
  selectedBranch: DeepBranchNode | null;
  selectedLesson: Lesson;
  selectedBranches: DeepBranchNode[];
}

export const TopologyStageOverlays: React.FC<TopologyStageOverlaysProps> = ({
  onZoomBy,
  onFitToView,
  selectedEdge,
  showDependencies,
  selectedAtom,
  selectedBranch,
  selectedLesson,
  selectedBranches,
}) => (
  <>
    <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-xs">
      <button
        type="button"
        onClick={() => onZoomBy(1.25)}
        aria-label="放大拓扑图"
        className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:bg-slate-200 cursor-pointer"
      >
        <ZoomIn className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onZoomBy(0.8)}
        aria-label="缩小拓扑图"
        className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:bg-slate-200 cursor-pointer"
      >
        <ZoomOut className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onFitToView}
        aria-label="适应屏幕尺寸"
        className="flex h-10 px-2.5 sm:h-8 sm:px-2 items-center justify-center gap-1 rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-800 hover:bg-slate-200 cursor-pointer"
      >
        <Maximize2 className="h-3.5 w-3.5" />
        <span>全览</span>
      </button>
    </div>

    <div className="pointer-events-none absolute bottom-3 left-3 max-w-[65%] rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] text-slate-600 shadow-xs truncate">
      {selectedEdge ? (
        <span>
          连线：
          <b className={selectedEdge.kind === 'dep' ? 'text-indigo-700' : 'text-blue-700'}>
            {selectedEdge.kind === 'dep'
              ? `前置依赖弧（支撑 ${Math.round((selectedEdge.supportStrength ?? 0.65) * 100)}%）`
              : selectedEdge.kind === 'cross'
              ? '跨科同构桥'
              : '知识点因果'}
          </b>
        </span>
      ) : showDependencies ? (
        <span>
          知识依赖弧已开启 · <b className="text-indigo-700">弧线粗细与引力 = 四川考纲前置支撑强度</b>
        </span>
      ) : selectedAtom ? (
        <span>
          3层公式：<b className="text-blue-700"><SciText text={selectedAtom.label} /></b> ·{' '}
          <b className="font-mono-num text-cyan-800">{selectedAtom.textbookRef.pages}</b> ·{' '}
          <span className="text-indigo-700 font-semibold">{selectedAtom.highFreqExams.frequencyTier}</span>
        </span>
      ) : selectedBranch ? (
        <span>
          2层原子：<b className="text-blue-700"><SciText text={selectedBranch.label} /></b> ·{' '}
          <b className="font-mono-num text-cyan-800">{selectedBranch.atoms.length}公式点</b>
        </span>
      ) : (
        <span>
          0层学科→1层第{selectedLesson.no}讲 ·{' '}
          <b className="text-blue-700">{selectedBranches.length}</b>二级原子 /{' '}
          <b className="text-cyan-700 font-mono-num">
            {selectedBranches.reduce((a, b) => a + b.atoms.length, 0)}
          </b>
          三级公式
        </span>
      )}
    </div>
  </>
);

interface TopologyMobileActionStripProps {
  selectedLesson: Lesson;
  selectedAtom: TertiaryFormulaNode | null;
  selectedBranches: DeepBranchNode[];
  onScrollToInspectorOnMobile: () => void;
}

export const TopologyMobileActionStrip: React.FC<TopologyMobileActionStripProps> = ({
  selectedLesson,
  selectedAtom,
  selectedBranches,
  onScrollToInspectorOnMobile,
}) => (
  <div className="flex xl:hidden items-center justify-between gap-2 border-t border-slate-200 bg-white px-3.5 py-2.5">
    <div className="flex items-center gap-2 min-w-0">
      <LessonDiagramThumb lessonId={selectedLesson.id} subject={selectedLesson.chain} size="sm" />
      <div className="min-w-0">
        <div className="text-xs font-bold text-slate-900 truncate">
          第 {selectedLesson.no} 讲 · <SciText text={selectedLesson.short || selectedLesson.title} />
        </div>
        <div className="text-[11px] text-slate-500 truncate">
          {selectedAtom ? (
            <>
              三级公式点：<SciText text={selectedAtom.label} /> ({selectedAtom.textbookRef.pages})
            </>
          ) : (
            `${selectedBranches.length} 二级原子点 / ${selectedBranches.reduce((a, b) => a + b.atoms.length, 0)} 三级公式点`
          )}
        </div>
      </div>
    </div>
    <button
      type="button"
      onClick={onScrollToInspectorOnMobile}
      className="shrink-0 whitespace-nowrap min-h-[36px] rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
    >
      看公式与页码
    </button>
  </div>
);
