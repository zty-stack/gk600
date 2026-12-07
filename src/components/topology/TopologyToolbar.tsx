import React from 'react';
import { ArrowRight, Search } from 'lucide-react';
import {
  CHAINS,
  LESSONS,
  LESSON_MAP,
  MASTERY_STYLE_META,
  SUBJECTS,
  SUBJECT_INK,
  type LessonConnections,
  type LessonMasteryStatus,
} from '../../data/curriculum';
import { DeepBranchNode } from '../../data/deepTopology';
import { Lesson, SubjectKey } from '../../types/workbench';
import { SciText } from '../../utils/sciText';
import {
  MasteryFilter,
  TopologyDepth,
  TreeScope,
  summarizeConceptLine,
} from './topologyHelpers';

interface TopologyToolbarProps {
  scope: TreeScope;
  depth: TopologyDepth;
  masteryFilter: MasteryFilter;
  searchQuery: string;
  subjectStats: Record<
    SubjectKey,
    { lessons: number; secondaryAtoms: number; tertiaryFormulas: number }
  >;
  masteryCounts: Record<LessonMasteryStatus, number>;
  totalBranchCount: number;
  totalAtomCount: number;
  matchedLessons: Lesson[];
  selectedLesson: Lesson;
  selectedConns: LessonConnections;
  selectedBranches: DeepBranchNode[];
  firstPrinciple: string;
  mutationPath: string;
  onScopeSelect: (nextScope: TreeScope) => void;
  onChangeDepth: (nextDepth: TopologyDepth) => void;
  onChangeMasteryFilter: (nextFilter: MasteryFilter) => void;
  onChangeSearchQuery: (nextQuery: string) => void;
  onJumpToNode: (lessonId: string) => void;
}

export const TopologyToolbar: React.FC<TopologyToolbarProps> = ({
  scope,
  depth,
  masteryFilter,
  searchQuery,
  subjectStats,
  masteryCounts,
  totalBranchCount,
  totalAtomCount,
  matchedLessons,
  selectedLesson,
  selectedConns,
  selectedBranches,
  firstPrinciple,
  mutationPath,
  onScopeSelect,
  onChangeDepth,
  onChangeMasteryFilter,
  onChangeSearchQuery,
  onJumpToNode,
}) => {
  return (
    <>
      {/* Top Filter, Depth Controller & Legend Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
            <button
              type="button"
              onClick={() => onScopeSelect('all')}
              className={`shrink-0 whitespace-nowrap min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                scope === 'all'
                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
              }`}
            >
              全科星图 <span className="font-mono-num text-[11px] opacity-80">{LESSONS.length}讲</span>
            </button>
            {CHAINS.map((c) => {
              const st = subjectStats[c.id];
              const active = scope === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onScopeSelect(c.id)}
                  className={`shrink-0 whitespace-nowrap min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                  }`}
                >
                  <span style={{ color: active ? undefined : SUBJECT_INK[c.id] }}>{c.name}</span>
                  <span className="ml-1 font-mono-num text-[11px] text-slate-500 hidden sm:inline">
                    {st.lessons}讲·{st.secondaryAtoms}原·{st.tertiaryFormulas}式
                  </span>
                  <span className="ml-1 font-mono-num text-[11px] text-slate-500 sm:hidden">
                    {st.tertiaryFormulas}式
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matchedLessons[0]) {
                  onJumpToNode(matchedLessons[0].id);
                }
              }}
              placeholder="搜讲次/公式/页码/考点 (回车聚焦)"
              className="w-full min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-hidden"
            />
          </div>
        </div>

        {/* Topology Depth Controls + Mastery Filter */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            <span className="text-[11px] font-semibold text-slate-500 shrink-0 hidden sm:inline">
              拓扑多级深度：
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 shrink-0">
              {(
                [
                  { d: 1 as TopologyDepth, label: `1层·${LESSONS.length}讲专题`, shortLabel: '1层·专题' },
                  {
                    d: 2 as TopologyDepth,
                    label: `2层·二级原子知识点(${totalBranchCount})`,
                    shortLabel: `2层·原子(${totalBranchCount})`,
                  },
                  {
                    d: 3 as TopologyDepth,
                    label: `3层·三级应用公式点(${totalAtomCount})`,
                    shortLabel: `3层·公式(${totalAtomCount})`,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.d}
                  type="button"
                  onClick={() => onChangeDepth(item.d)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    depth === item.d
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 sm:flex-wrap">
            <button
              type="button"
              onClick={() => onChangeMasteryFilter('all')}
              className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                masteryFilter === 'all'
                  ? 'border-slate-800 bg-slate-800 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              全部 <span className="font-mono-num ml-0.5">{LESSONS.length}</span>
            </button>
            {(['mastered', 'in_progress', 'weak', 'unstarted'] as const).map((st) => {
              const meta = MASTERY_STYLE_META[st];
              const active = masteryFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChangeMasteryFilter(active ? 'all' : st)}
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                  style={{
                    borderColor: active ? meta.stroke : '#e2e8f0',
                    backgroundColor: active ? meta.fill : '#ffffff',
                    color: active ? meta.text : '#475569',
                  }}
                >
                  <span
                    className="inline-flex h-4 w-4 items-center justify-center rounded text-[11px] font-bold text-white"
                    style={{ backgroundColor: meta.stroke }}
                  >
                    {meta.symbol}
                  </span>
                  <span>{meta.label}</span>
                  <span className="font-mono-num">{masteryCounts[st]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cognitive Water-Flow Guide Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-stretch">
          <div className="lg:col-span-3 flex flex-col justify-between gap-2 rounded-lg bg-slate-50/80 border border-slate-200/80 p-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-500">01 · 从哪流来（前置源头）</span>
              <span className="font-mono-num text-slate-400">
                {selectedConns.incoming.length > 0 ? `${selectedConns.incoming.length} 项铺垫` : '体系起点'}
              </span>
            </div>
            {selectedConns.incoming.length > 0 ? (
              <div className="space-y-1.5">
                {selectedConns.incoming.slice(0, 2).map((inc) => (
                  <button
                    key={inc.lesson.id}
                    type="button"
                    onClick={() => onJumpToNode(inc.lesson.id)}
                    className="w-full text-left rounded-md border border-slate-200 bg-white px-2.5 py-1.5 hover:border-blue-400 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px]">
                      <span className="font-semibold text-blue-900 truncate">
                        第{inc.lesson.no}讲 <SciText text={inc.lesson.short || inc.lesson.title} />
                      </span>
                      <ArrowRight className="h-3 w-3 text-blue-600 shrink-0" />
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      <SciText text={inc.why} />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-600 leading-relaxed">
                本讲是{SUBJECTS[selectedLesson.chain].name}体系基石起点，直接从教材原概念推导后续全部模型。
              </div>
            )}
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-2 rounded-lg bg-blue-50/40 border border-blue-200/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-blue-900">
                02 · 本讲核心直觉 · 第 {selectedLesson.no} 讲 <SciText text={selectedLesson.title} />
              </span>
              <span className="font-mono-num text-slate-500">
                {SUBJECTS[selectedLesson.chain].name} · {selectedBranches.length} 组原子点
              </span>
            </div>
            <p className="text-[13px] font-medium text-slate-900 leading-relaxed">
              <SciText text={firstPrinciple} />
            </p>
            {selectedLesson.nail && (
              <div className="text-xs text-slate-700 leading-relaxed border-t border-blue-200/60 pt-2">
                <span className="font-semibold text-blue-900">考场钉死：</span>
                <SciText text={selectedLesson.nail} />
              </div>
            )}
          </div>

          <div className="lg:col-span-3 flex flex-col justify-between gap-2 rounded-lg bg-slate-50/80 border border-slate-200/80 p-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-500">03 · 流向何处（考法迁移）</span>
              <span className="font-mono-num text-slate-400">
                {selectedConns.outgoing.length + selectedConns.crossLinks.length} 项去向
              </span>
            </div>
            {selectedConns.outgoing.length > 0 || selectedConns.crossLinks.length > 0 ? (
              <div className="space-y-1.5">
                {selectedConns.outgoing.slice(0, 2).map((out) => (
                  <button
                    key={out.lesson.id}
                    type="button"
                    onClick={() => onJumpToNode(out.lesson.id)}
                    className="w-full text-left rounded-md border border-slate-200 bg-white px-2.5 py-1.5 hover:border-blue-400 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px]">
                      <span className="font-semibold text-emerald-800 truncate">
                        流向第{out.lesson.no}讲 <SciText text={out.lesson.short || out.lesson.title} />
                      </span>
                      <ArrowRight className="h-3 w-3 text-emerald-600 shrink-0" />
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      <SciText text={out.why} />
                    </div>
                  </button>
                ))}
                {selectedConns.outgoing.length === 0 &&
                  selectedConns.crossLinks.slice(0, 1).map((cl) => {
                    const peerId = cl.from === selectedLesson.id ? cl.to : cl.from;
                    const peer = LESSON_MAP[peerId];
                    return (
                      <button
                        key={cl.id}
                        type="button"
                        onClick={() => peer && onJumpToNode(peer.id)}
                        className="w-full text-left rounded-md border border-slate-200 bg-white px-2.5 py-1.5 hover:border-blue-400 transition-colors cursor-pointer"
                      >
                        <div className="text-[11px] font-semibold text-blue-900 truncate">
                          跨科同构 · <SciText text={cl.concept} />
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          <SciText text={cl.principle} />
                        </div>
                      </button>
                    );
                  })}
              </div>
            ) : (
              <div className="text-xs text-slate-600 leading-relaxed">
                <SciText text={summarizeConceptLine(mutationPath, 42)} />
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
