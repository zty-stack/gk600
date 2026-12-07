import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  Minus,
  Plus,
} from 'lucide-react';
import {
  LESSON_MAP,
  LESSON_VISUAL_MAP,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  type LessonConnections,
  type LessonMasteryInfo,
  type MappedChapterInfo,
} from '../../data/curriculum';
import { SecondaryAtomNode, TertiaryFormulaNode } from '../../data/deepTopology';
import { getDistilledLessonMethod } from '../../data/eliteSchoolResources';
import { type LessonDeepGuide } from '../../data/lessonEnrichment';
import {
  Lesson,
  RealExamItem,
  SichuanDrillItem,
  SubjectKey,
  WorkbenchState,
} from '../../types/workbench';
import { SciText } from '../../utils/sciText';
import { LessonVisual } from '../InteractiveVisuals';
import { LeafVisualPlaceholderCard, LessonDiagramThumb, MicroSlotBadge } from '../SubjectDiagrams';
import { TopologyAtomsTab } from './TopologyAtomsTab';
import { TopologyEdgeDetailPanel, type EdgeDetailInfo } from './TopologyEdgeDetailPanel';
import { TopologyInspectorExams } from './TopologyInspectorExams';
import { SimLink, TopologyDepth } from './topologyHelpers';

interface TopologyInspectorProps {
  inspectorRef: React.RefObject<HTMLDivElement | null>;
  state: WorkbenchState;
  edgeDetailInfo: EdgeDetailInfo | null;
  selectedLesson: Lesson;
  selectedMastery: LessonMasteryInfo;
  selectedConns: LessonConnections;
  selectedDeepGuide: LessonDeepGuide;
  selectedBranches: SecondaryAtomNode[];
  selectedChapters: MappedChapterInfo[];
  selectedBranch: SecondaryAtomNode | null;
  selectedAtom: TertiaryFormulaNode | null;
  expandedLessonIds: Record<string, boolean>;
  expandedBranchIds: Record<string, boolean>;
  depth: TopologyDepth;
  inspectorTab: 'overview' | 'atoms' | 'links';
  expandedExamKey: string | null;
  blindExamInInspector: boolean;
  multiDraft: Record<string, number[]>;
  inspectorBranchFilterId: string | null;
  showAllInspectorExams: boolean;
  linkById: Record<string, SimLink>;
  onClearEdge: () => void;
  onClearAtom: () => void;
  onChangeInspectorTab: (tab: 'overview' | 'atoms' | 'links') => void;
  onToggleExamExpand: (key: string | null) => void;
  onToggleBlindExam: () => void;
  onToggleMultiDraft: (itemId: string, optionIdx: number) => void;
  onChangeBranchFilter: (branchId: string | null) => void;
  onToggleShowAllExams: () => void;
  onExpandBranchInGraph: (branch: SecondaryAtomNode) => void;
  onSelectAtomInTab: (atom: TertiaryFormulaNode, branch: SecondaryAtomNode) => void;
  onSelectEdge: (edge: SimLink) => void;
  onJumpToNode: (lessonId: string) => void;
  onSelectLesson: (id: string) => void;
  onToggleLessonExpand: (lessonId: string) => void;
  onToggleLessonDone: (id: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onAnswerDrill?: (item: SichuanDrillItem, pickedIdx: number) => void;
  onAnswerRealMcq?: (item: RealExamItem, year: number, picked: number | number[]) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onOpenSyllabus?: (subj: SubjectKey) => void;
}

export const TopologyInspector: React.FC<TopologyInspectorProps> = ({
  inspectorRef,
  state,
  edgeDetailInfo,
  selectedLesson,
  selectedMastery,
  selectedConns,
  selectedDeepGuide,
  selectedBranches,
  selectedChapters,
  selectedBranch,
  selectedAtom,
  expandedLessonIds,
  expandedBranchIds,
  depth,
  inspectorTab,
  expandedExamKey,
  blindExamInInspector,
  multiDraft,
  inspectorBranchFilterId,
  showAllInspectorExams,
  linkById,
  onClearEdge,
  onClearAtom,
  onChangeInspectorTab,
  onToggleExamExpand,
  onToggleBlindExam,
  onToggleMultiDraft,
  onChangeBranchFilter,
  onToggleShowAllExams,
  onExpandBranchInGraph,
  onSelectAtomInTab,
  onSelectEdge,
  onJumpToNode,
  onSelectLesson,
  onToggleLessonExpand,
  onToggleLessonDone,
  onTogglePoint,
  onAnswerDrill,
  onAnswerRealMcq,
  onOpenRealExam,
  onOpenSyllabus,
}) => {
  const currentLessonVisual = LESSON_VISUAL_MAP[selectedLesson.id];

  return (
    <div
      ref={inspectorRef}
      className="xl:col-span-5 2xl:col-span-4 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden"
    >
      {edgeDetailInfo ? (
        <TopologyEdgeDetailPanel
          edgeDetailInfo={edgeDetailInfo}
          onClearEdge={onClearEdge}
          onJumpToNode={onJumpToNode}
          onOpenRealExam={onOpenRealExam}
        />
      ) : (
        <div>
          {/* Node Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
            <div className="flex items-start gap-3">
              <LessonDiagramThumb
                lessonId={selectedLesson.id}
                subject={selectedLesson.chain}
                size="md"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="rounded px-2 py-0.5 font-mono-num font-bold"
                      style={{
                        backgroundColor: SUBJECT_BG[selectedLesson.chain],
                        color: SUBJECT_INK[selectedLesson.chain],
                      }}
                    >
                      第 {selectedLesson.no} 讲 · {SUBJECTS[selectedLesson.chain].name}
                    </span>
                    <span className="font-mono-num text-slate-500">{selectedLesson.mins} min</span>
                  </div>
                  <span
                    className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: selectedMastery.badgeBg,
                      color: selectedMastery.text,
                    }}
                  >
                    <span>{selectedMastery.symbol}</span>
                    <span>{selectedMastery.label}</span>
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  <SciText text={selectedLesson.title} />
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  <SciText text={selectedLesson.sub} />
                </p>
              </div>
            </div>

            {selectedAtom && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-blue-800">
                    当前聚焦叶子节点（{selectedAtom.nodeTier}）
                  </span>
                  <button
                    type="button"
                    onClick={onClearAtom}
                    className="text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    清除聚焦
                  </button>
                </div>
                <LeafVisualPlaceholderCard
                  leaf={selectedAtom}
                  masteryVal={
                    selectedAtom.chapId && selectedAtom.ptIdx !== undefined
                      ? state.pts[`${selectedAtom.chapId}:${selectedAtom.ptIdx}`] || 0
                      : 0
                  }
                  onToggleMastery={
                    selectedAtom.chapId && selectedAtom.ptIdx !== undefined && onTogglePoint
                      ? () => onTogglePoint(selectedAtom.chapId!, selectedAtom.ptIdx!)
                      : undefined
                  }
                />
              </div>
            )}

            {!selectedAtom && selectedBranch && (
              <div className="rounded-lg border border-cyan-200 bg-cyan-50/50 p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-cyan-900">
                    {selectedBranch.nodeTier}：<SciText text={selectedBranch.label} />
                    {selectedBranch.isExpandedJsonNode && (
                      <span className="ml-1.5 text-[11px] font-semibold text-indigo-700">· 细化扩充</span>
                    )}
                  </span>
                  <span className="font-mono-num text-[11px] font-bold text-cyan-800">
                    {selectedBranch.textbookRef.pages}
                  </span>
                </div>
                <div className="text-[11px] text-slate-700">
                  教材位置：{selectedBranch.textbookRef.book} · {selectedBranch.textbookRef.section}（
                  {selectedBranch.textbookRef.anchor}）
                </div>
                <div className="text-[11px] text-indigo-800">
                  高频关联：
                  {Array.from(
                    new Set(selectedBranch.atoms.flatMap((a) => a.highFreqExams.examTags))
                  )
                    .slice(0, 4)
                    .join(' · ')}
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <MicroSlotBadge
                    visual={selectedBranch.visualPlaceholder}
                    subject={selectedBranch.subjectKey}
                  />
                  <span className="text-[11px] font-semibold text-blue-700">
                    下方含 {selectedBranch.atoms.length} 个三级应用公式点
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onSelectLesson(selectedLesson.id)}
                className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>进入第 {selectedLesson.no} 讲精讲</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleLessonExpand(selectedLesson.id)}
                className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                {expandedLessonIds[selectedLesson.id] ? (
                  <Minus className="h-3.5 w-3.5 text-blue-600" />
                ) : (
                  <Plus className="h-3.5 w-3.5 text-blue-600" />
                )}
                <span>{expandedLessonIds[selectedLesson.id] ? '收起子树' : '展开子树'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleLessonDone(selectedLesson.id)}
                className={`min-h-[38px] inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  selectedMastery.done
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{selectedMastery.done ? '已学完' : '打卡'}</span>
              </button>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70">
            <button
              type="button"
              onClick={() => onChangeInspectorTab('overview')}
              className={`py-2.5 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
                inspectorTab === 'overview'
                  ? 'border-blue-600 bg-white text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              原理图解 & 真题
            </button>
            <button
              type="button"
              onClick={() => onChangeInspectorTab('atoms')}
              className={`py-2.5 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
                inspectorTab === 'atoms'
                  ? 'border-blue-600 bg-white text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              原子公式树 ({selectedBranches.length}·
              {selectedBranches.reduce((a, b) => a + b.atoms.length, 0)})
            </button>
            <button
              type="button"
              onClick={() => onChangeInspectorTab('links')}
              className={`py-2.5 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
                inspectorTab === 'links'
                  ? 'border-blue-600 bg-white text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              关联连线 (
              {selectedConns.incoming.length +
                selectedConns.outgoing.length +
                selectedConns.crossLinks.length}
              )
            </button>
          </div>

          {/* Body */}
          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
            {inspectorTab === 'overview' ? (
              <>
                <div className="p-4 bg-white space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-blue-900">1. 一句话抓本质（先通直觉）</span>
                    <span className="font-mono-num text-slate-400">
                      {getDistilledLessonMethod(selectedLesson).bookRef}
                    </span>
                  </div>
                  <p className="text-[13px] font-medium text-slate-900 leading-relaxed">
                    <SciText text={selectedDeepGuide.firstPrinciple} />
                  </p>
                  {selectedLesson.nail && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      <span className="font-semibold text-slate-800">核心结论：</span>
                      <SciText text={selectedLesson.nail} />
                    </p>
                  )}
                </div>

                <div className="p-3.5 bg-slate-50/50 space-y-3">
                  {currentLessonVisual && (
                    <LessonVisual
                      kind={currentLessonVisual.kind}
                      title={currentLessonVisual.title}
                      caption={currentLessonVisual.cap}
                    />
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                    <div className="rounded-lg border border-red-200/80 bg-white p-2.5 space-y-1">
                      <div className="font-semibold text-red-700">× 常见直觉误区</div>
                      <p className="text-slate-600 leading-relaxed">
                        <SciText text={selectedDeepGuide.contrast.wrongIntuition} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200/80 bg-white p-2.5 space-y-1">
                      <div className="font-semibold text-emerald-700">✓ 底层严谨真相</div>
                      <p className="text-slate-700 leading-relaxed">
                        <SciText text={selectedDeepGuide.contrast.rigorousTruth} />
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-white space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">3. 看见条件 → 顺流列式</span>
                    <button
                      type="button"
                      onClick={() => onChangeInspectorTab('atoms')}
                      className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      全部 {selectedBranches.length} 组公式树 →
                    </button>
                  </div>
                  <div className="space-y-2">
                    {selectedDeepGuide.triggers.slice(0, 3).map((trg, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
                        <div className="text-[11px] font-semibold text-blue-900">
                          看见：<SciText text={trg.cue} />
                        </div>
                        <div className="text-[11px] text-slate-700 leading-relaxed">
                          动作：<SciText text={trg.action} />
                        </div>
                      </div>
                    ))}
                  </div>
                  {selectedBranches.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-500">
                        本讲核心公式速览（点击查看详细教材页码）
                      </div>
                      <div className="space-y-1.5">
                        {selectedBranches
                          .slice(0, 2)
                          .flatMap((br) => br.atoms.slice(0, 2))
                          .map((atom) => (
                            <button
                              key={atom.id}
                              type="button"
                              onClick={() => {
                                const ownerBr = selectedBranches.find((b) => b.id === atom.branchId);
                                if (ownerBr) onSelectAtomInTab(atom, ownerBr);
                                onChangeInspectorTab('atoms');
                              }}
                              className="w-full text-left rounded-lg border border-slate-200 bg-white px-2.5 py-2 hover:border-blue-400 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-semibold text-slate-900 truncate">
                                  <SciText text={atom.label} />
                                </span>
                                <span className="font-mono-num text-blue-800 shrink-0">
                                  {atom.textbookRef.pages}
                                </span>
                              </div>
                              <div className="font-mono-num text-[11px] text-blue-700 mt-0.5 truncate">
                                <SciText text={atom.formula} />
                              </div>
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>

                <TopologyInspectorExams
                  state={state}
                  selectedLesson={selectedLesson}
                  selectedConns={selectedConns}
                  expandedExamKey={expandedExamKey}
                  blindExamInInspector={blindExamInInspector}
                  multiDraft={multiDraft}
                  showAllInspectorExams={showAllInspectorExams}
                  onToggleExamExpand={onToggleExamExpand}
                  onToggleBlindExam={onToggleBlindExam}
                  onToggleMultiDraft={onToggleMultiDraft}
                  onToggleShowAllExams={onToggleShowAllExams}
                  onAnswerDrill={onAnswerDrill}
                  onAnswerRealMcq={onAnswerRealMcq}
                  onOpenRealExam={onOpenRealExam}
                />
              </>
            ) : inspectorTab === 'atoms' ? (
              <TopologyAtomsTab
                selectedLesson={selectedLesson}
                selectedChapters={selectedChapters}
                selectedBranches={selectedBranches}
                selectedBranch={selectedBranch}
                selectedAtom={selectedAtom}
                depth={depth}
                expandedBranchIds={expandedBranchIds}
                inspectorBranchFilterId={inspectorBranchFilterId}
                pts={state.pts}
                onChangeBranchFilter={onChangeBranchFilter}
                onExpandBranchInGraph={onExpandBranchInGraph}
                onSelectAtom={onSelectAtomInTab}
                onTogglePoint={onTogglePoint}
                onOpenSyllabus={onOpenSyllabus}
              />
            ) : (
              <div className="p-4 space-y-4">
                {selectedConns.crossLinks.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5" /> 跨科底层同构连线
                    </div>
                    {selectedConns.crossLinks.map((cl) => {
                      const edgeObj = linkById[`cross:${cl.id}`];
                      const peerId = cl.from === selectedLesson.id ? cl.to : cl.from;
                      const peer = LESSON_MAP[peerId];
                      return (
                        <div
                          key={cl.id}
                          onClick={() => edgeObj && onSelectEdge(edgeObj)}
                          className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-1.5 text-xs hover:border-amber-400 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-amber-900">
                              <SciText text={cl.concept} />
                            </span>
                            {peer && (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 shrink-0">
                                <LessonDiagramThumb lessonId={peer.id} subject={peer.chain} />
                                <span>↔ 第{peer.no}讲</span>
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-700 leading-relaxed">
                            <SciText text={cl.insight} />
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-blue-800">
                    ← 上游前置连线（{selectedConns.incoming.length}）
                  </div>
                  {selectedConns.incoming.length === 0 ? (
                    <p className="text-xs text-slate-500">本讲为本支线根基起点模块。</p>
                  ) : (
                    selectedConns.incoming.map((inc) => {
                      const edgeObj =
                        linkById[`causal:${inc.lesson.id}->${selectedLesson.id}`] ||
                        linkById[`dep:${inc.lesson.id}->${selectedLesson.id}`];
                      return (
                        <div
                          key={inc.lesson.id}
                          onClick={() => edgeObj && onSelectEdge(edgeObj)}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs hover:border-blue-400 cursor-pointer flex items-start gap-2.5"
                        >
                          <LessonDiagramThumb lessonId={inc.lesson.id} subject={inc.lesson.chain} />
                          <div>
                            <div className="font-bold text-blue-700">
                              第 {inc.lesson.no} 讲{' '}
                              <SciText text={inc.lesson.short || inc.lesson.title} /> → 本讲
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5">
                              <SciText text={inc.why} />
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-emerald-800">
                    → 下游衍生连线（{selectedConns.outgoing.length}）
                  </div>
                  {selectedConns.outgoing.length === 0 ? (
                    <p className="text-xs text-slate-500">本讲为该板块综合收口节点。</p>
                  ) : (
                    selectedConns.outgoing.map((out) => {
                      const edgeObj =
                        linkById[`causal:${selectedLesson.id}->${out.lesson.id}`] ||
                        linkById[`dep:${selectedLesson.id}->${out.lesson.id}`];
                      return (
                        <div
                          key={out.lesson.id}
                          onClick={() => edgeObj && onSelectEdge(edgeObj)}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs hover:border-emerald-400 cursor-pointer flex items-start gap-2.5"
                        >
                          <LessonDiagramThumb lessonId={out.lesson.id} subject={out.lesson.chain} />
                          <div>
                            <div className="font-bold text-emerald-700">
                              本讲 → 第 {out.lesson.no} 讲{' '}
                              <SciText text={out.lesson.short || out.lesson.title} />
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5">
                              <SciText text={out.why} />
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
