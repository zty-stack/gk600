import React from 'react';
import { GitBranch, Layers, Network } from 'lucide-react';
import { LESSON_MAP, type LessonConnections } from '../../data/curriculum';
import { type SecondaryAtomNode } from '../../data/deepTopology';
import { type LessonDeepGuide } from '../../data/lessonEnrichment';
import { Lesson, WorkbenchState } from '../../types/workbench';
import { SciText } from '../../utils/sciText';
import { LeafVisualPlaceholderCard, MicroSlotBadge } from '../SubjectDiagrams';

interface TeachLessonLineagePanelProps {
  state: WorkbenchState;
  curLesson: Lesson;
  curLessonBranches: SecondaryAtomNode[];
  deepGuide?: LessonDeepGuide;
  connections: LessonConnections | null;
  internalSpine: { kind: string; text: string }[];
  activeTopologyBranchIdx: number;
  showAllTopologyBranches: boolean;
  onChangeBranchIdx: (idx: number) => void;
  onToggleShowAllBranches: () => void;
  onSelectLesson: (id: string | null) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
}

export const TeachLessonLineagePanel: React.FC<TeachLessonLineagePanelProps> = ({
  state,
  curLesson,
  curLessonBranches,
  deepGuide,
  connections,
  internalSpine,
  activeTopologyBranchIdx,
  showAllTopologyBranches,
  onChangeBranchIdx,
  onToggleShowAllBranches,
  onSelectLesson,
  onTogglePoint,
}) => (
  <>
    {curLessonBranches.length > 0 && (
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-cyan-700" />
              <span>
                本讲多级知识拓扑（{curLessonBranches.length} 个二级原子知识点 →{' '}
                {curLessonBranches.reduce((a, b) => a + b.atoms.length, 0)} 个三级应用公式点）
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              每个叶子公式点均配齐教材页码锚点、应用法则、考场防错边界与视觉图谱
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleShowAllBranches}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            {showAllTopologyBranches ? '切回分页浏览' : `展开全部 ${curLessonBranches.length} 组`}
          </button>
        </div>

        {!showAllTopologyBranches && (
          <div className="flex flex-wrap gap-1.5">
            {curLessonBranches.map((br, bi) => {
              const active = activeTopologyBranchIdx % curLessonBranches.length === bi;
              return (
                <button
                  key={br.id}
                  type="button"
                  onClick={() => onChangeBranchIdx(bi)}
                  className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-600 bg-cyan-50 text-cyan-950 font-bold'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                  }`}
                >
                  <span>
                    <SciText text={br.label} />
                  </span>
                  <span className="ml-1.5 font-mono-num text-[11px] opacity-80">
                    {br.textbookRef.pages} · {br.atoms.length}式
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-4">
          {(showAllTopologyBranches
            ? curLessonBranches
            : curLessonBranches.slice(
                activeTopologyBranchIdx % curLessonBranches.length,
                (activeTopologyBranchIdx % curLessonBranches.length) + 1
              )
          ).map((br) => (
            <div
              key={br.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-cyan-800">{br.nodeTier}</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-semibold text-slate-700">{br.textbookRef.book}</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono-num font-bold text-blue-700">
                      {br.textbookRef.pages}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    <SciText text={br.label} />
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <SciText text={br.textbookRef.section} /> · {br.textbookRef.anchor}
                  </div>
                </div>
                <MicroSlotBadge visual={br.visualPlaceholder} subject={br.subjectKey} />
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {br.atoms.map((leaf) => {
                  const hasPt = leaf.chapId !== undefined && leaf.ptIdx !== undefined;
                  const val = hasPt ? state.pts[`${leaf.chapId}:${leaf.ptIdx}`] || 0 : 0;
                  return (
                    <LeafVisualPlaceholderCard
                      key={leaf.id}
                      leaf={leaf}
                      masteryVal={val}
                      onToggleMastery={
                        hasPt && onTogglePoint
                          ? () => onTogglePoint(leaf.chapId!, leaf.ptIdx!)
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}

    {deepGuide && (
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            底层第一性原理 · 考场触发动作与直觉纠偏精讲
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            把孤立口诀还原为“为什么成立 → 题干出现什么词就做什么动作 → 高频直觉误区在哪”
          </p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-xs sm:text-sm leading-relaxed text-slate-900">
          <div className="text-xs font-bold text-blue-800 mb-1">本讲第一性原理</div>
          <SciText text={deepGuide.firstPrinciple} />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-800">考场题干触发词 → 条件反射标准动作</div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {deepGuide.triggers.map((tr, ti) => (
              <div key={ti} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
                <div className="font-bold text-cyan-800">
                  题干出现：<SciText text={tr.cue} />
                </div>
                <div className="text-slate-700 leading-relaxed">
                  标准动作：<SciText text={tr.action} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
          <div className="rounded-xl border border-red-200 bg-red-50/50 p-3.5 space-y-1">
            <div className="font-bold text-red-700">高频直觉误区</div>
            <p className="leading-relaxed text-slate-800">
              <SciText text={deepGuide.contrast.wrongIntuition} />
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1">
            <div className="font-bold text-emerald-800">考场严谨破局正解</div>
            <p className="leading-relaxed text-slate-800">
              <SciText text={deepGuide.contrast.rigorousTruth} />
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50/40 px-3.5 py-2.5 text-xs text-slate-800">
          <span className="font-bold text-amber-900 mr-1.5">教材母题 → 四川高考演化路径：</span>
          <SciText text={deepGuide.mutationPath} />
        </div>
      </div>
    )}

    {connections && (
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <Network className="h-4 w-4 text-blue-700" /> 本讲知识基因链 · 内部脉络与跨科同构解剖台
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            不背孤立结论：看清它从哪一讲生长出来、内部怎么推、通向哪一讲以及和谁同构
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
              ① 上游根基（从哪来）
            </div>
            {connections.incoming.length === 0 ? (
              <p className="text-xs text-slate-500">本讲为学科起始基石模块，直接建立原始定义与公理。</p>
            ) : (
              <div className="space-y-2">
                {connections.incoming.map((inc) => (
                  <button
                    key={inc.lesson.id}
                    type="button"
                    onClick={() => onSelectLesson(inc.lesson.id)}
                    className="w-full text-left rounded-lg border border-slate-200 bg-white p-2.5 hover:border-blue-400 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-bold text-blue-700">
                      ← 第 {inc.lesson.no} 讲{' '}
                      <SciText text={inc.lesson.short || inc.lesson.title} />
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                      <SciText text={inc.why} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-blue-800 uppercase tracking-wide">
              ② 本讲内部因果骨架
            </div>
            <ol className="space-y-1.5">
              {internalSpine.map((sp, i) => (
                <li key={i} className="text-xs text-slate-700 flex items-start gap-1.5 leading-snug">
                  <span className="font-mono-num text-[11px] font-bold text-blue-700 shrink-0 mt-0.5">
                    0{i + 1}
                  </span>
                  <span className="line-clamp-2">
                    <SciText text={sp.text} />
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
              ③ 下游生长（通向哪）
            </div>
            {connections.outgoing.length === 0 ? (
              <p className="text-xs text-slate-500">本讲为本模块综合收口专题，直接对接全真压轴综合题。</p>
            ) : (
              <div className="space-y-2">
                {connections.outgoing.map((out) => (
                  <button
                    key={out.lesson.id}
                    type="button"
                    onClick={() => onSelectLesson(out.lesson.id)}
                    className="w-full text-left rounded-lg border border-slate-200 bg-white p-2.5 hover:border-blue-400 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-bold text-emerald-700">
                      → 第 {out.lesson.no} 讲{' '}
                      <SciText text={out.lesson.short || out.lesson.title} />
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                      <SciText text={out.why} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {connections.crossLinks.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-amber-700" /> 本讲直连跨学科底层同构桥
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {connections.crossLinks.map((cl) => {
                const peerId = cl.from === curLesson.id ? cl.to : cl.from;
                const peer = LESSON_MAP[peerId];
                return (
                  <div
                    key={cl.id}
                    className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-900">
                        <SciText text={cl.concept} />
                      </span>
                      {peer && (
                        <button
                          type="button"
                          onClick={() => onSelectLesson(peer.id)}
                          className="text-[11px] font-semibold text-blue-700 hover:underline shrink-0 cursor-pointer whitespace-nowrap"
                        >
                          跳转第 {peer.no} 讲 →
                        </button>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-700">
                      底层元原理：<SciText text={cl.principle} />
                    </div>
                    <p className="text-xs leading-relaxed text-slate-700">
                      <SciText text={cl.insight} />
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-amber-200/80 bg-white p-2.5 text-[11px]">
                      <div>
                        <span className="font-bold text-blue-700">{cl.formulaMap.leftLabel}：</span>
                        <span className="font-mono-num text-slate-800">
                          <SciText text={cl.formulaMap.leftExpr} />
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-emerald-700">{cl.formulaMap.rightLabel}：</span>
                        <span className="font-mono-num text-slate-800">
                          <SciText text={cl.formulaMap.rightExpr} />
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px] leading-relaxed text-amber-900 font-medium">
                      考场迁移术：<SciText text={cl.examTransfer} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    )}
  </>
);
