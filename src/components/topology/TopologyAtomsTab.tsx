import React from 'react';
import { BookOpen, Compass } from 'lucide-react';
import { type MappedChapterInfo } from '../../data/curriculum';
import { SecondaryAtomNode, TertiaryFormulaNode } from '../../data/deepTopology';
import { Lesson, SubjectKey, WorkbenchState } from '../../types/workbench';
import { SciText, truncateSciLabel } from '../../utils/sciText';
import { LeafVisualPlaceholderCard, MicroSlotBadge } from '../SubjectDiagrams';
import { TopologyDepth } from './topologyHelpers';

interface TopologyAtomsTabProps {
  selectedLesson: Lesson;
  selectedChapters: MappedChapterInfo[];
  selectedBranches: DeepBranchNodeList;
  selectedBranch: SecondaryAtomNode | null;
  selectedAtom: TertiaryFormulaNode | null;
  depth: TopologyDepth;
  expandedBranchIds: Record<string, boolean>;
  inspectorBranchFilterId: string | null;
  pts: WorkbenchState['pts'];
  onChangeBranchFilter: (branchId: string | null) => void;
  onExpandBranchInGraph: (branch: SecondaryAtomNode) => void;
  onSelectAtom: (atom: TertiaryFormulaNode, branch: SecondaryAtomNode) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onOpenSyllabus?: (subj: SubjectKey) => void;
}

type DeepBranchNodeList = SecondaryAtomNode[];

export const TopologyAtomsTab: React.FC<TopologyAtomsTabProps> = ({
  selectedLesson,
  selectedChapters,
  selectedBranches,
  selectedBranch,
  selectedAtom,
  depth,
  expandedBranchIds,
  inspectorBranchFilterId,
  pts,
  onChangeBranchFilter,
  onExpandBranchInGraph,
  onSelectAtom,
  onTogglePoint,
  onOpenSyllabus,
}) => {
  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-cyan-700" />
          <span>
            第 {selectedLesson.no} 讲 · {selectedBranches.length} 二级原子点 /{' '}
            {selectedBranches.reduce((a, b) => a + b.atoms.length, 0)} 三级公式点
          </span>
        </div>
        {onOpenSyllabus && (
          <button
            type="button"
            onClick={() => onOpenSyllabus(selectedLesson.chain)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-800 hover:underline cursor-pointer whitespace-nowrap"
          >
            <Compass className="h-3 w-3" />
            <span>考纲清单</span>
          </button>
        )}
      </div>

      {selectedChapters.length > 0 && (
        <div className="rounded-lg border border-cyan-200 bg-cyan-50/40 p-2.5 text-[11px] text-cyan-900">
          教材总映射：{selectedChapters.map((c) => `${c.chapter.book}「${c.chapter.name}」`).join('；')}
        </div>
      )}

      {selectedBranches.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onChangeBranchFilter(null)}
            className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
              !inspectorBranchFilterId
                ? 'border-cyan-600 bg-cyan-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            全部 ({selectedBranches.length}组)
          </button>
          {selectedBranches.map((br) => (
            <button
              key={br.id}
              type="button"
              onClick={() =>
                onChangeBranchFilter(inspectorBranchFilterId === br.id ? null : br.id)
              }
              className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                inspectorBranchFilterId === br.id
                  ? 'border-cyan-600 bg-cyan-50 text-cyan-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <SciText text={truncateSciLabel(br.label, 11)} /> ({br.atoms.length})
            </button>
          ))}
        </div>
      )}

      <div className="space-y-3">
        {(inspectorBranchFilterId
          ? selectedBranches.filter((b) => b.id === inspectorBranchFilterId)
          : selectedBranches
        ).map((br) => {
          const isBranchExpandedInGraph = depth === 3 || !!expandedBranchIds[br.id];
          return (
            <div
              key={br.id}
              className={`rounded-xl border p-3 space-y-2.5 text-xs ${
                selectedBranch?.id === br.id
                  ? 'border-cyan-400 bg-cyan-50/30'
                  : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-cyan-800">{br.nodeTier}</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono-num font-bold text-slate-700">
                      {br.textbookRef.pages}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900">
                    <SciText text={br.label} />
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {br.textbookRef.book} · <SciText text={br.textbookRef.section} />
                  </div>
                  <MicroSlotBadge visual={br.visualPlaceholder} subject={br.subjectKey} />
                </div>
                <button
                  type="button"
                  onClick={() => onExpandBranchInGraph(br)}
                  className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                >
                  {isBranchExpandedInGraph ? '图上已展开' : '在图中展开'}
                </button>
              </div>

              <div className="space-y-2">
                {br.atoms.map((atom) => {
                  const hasPt = atom.chapId !== undefined && atom.ptIdx !== undefined;
                  const val = hasPt ? pts[`${atom.chapId}:${atom.ptIdx}`] || 0 : 0;
                  const isSel = selectedAtom?.id === atom.id;

                  return (
                    <div
                      key={atom.id}
                      onClick={() => onSelectAtom(atom, br)}
                      className={`cursor-pointer rounded-xl transition-all ${
                        isSel ? 'ring-2 ring-blue-500' : ''
                      }`}
                    >
                      <LeafVisualPlaceholderCard
                        leaf={atom}
                        masteryVal={val}
                        onToggleMastery={
                          hasPt && onTogglePoint
                            ? () => onTogglePoint(atom.chapId!, atom.ptIdx!)
                            : undefined
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
