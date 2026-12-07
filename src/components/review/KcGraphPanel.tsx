import React from 'react';
import { BookOpen, Compass, GitBranch } from 'lucide-react';
import { SUBJECTS, SUBJECT_INK } from '../../data/meta';
import { KcNode } from '../../types/workbench';
import type { KcUnifiedMetrics, UnifiedKnowledgeTelemetrySnapshot } from '../../utils/unifiedDataLayer';
import { SciText } from '../../utils/sciText';

interface KcGraphPanelProps {
  snapshot: UnifiedKnowledgeTelemetrySnapshot;
  filteredKcs: KcNode[];
  activeKcMetric: KcUnifiedMetrics | undefined;
  onSelectKc: (kcId: string) => void;
  onOpenLesson: (lessonId: string | null) => void;
  onOpenGenes: (geneId?: string) => void;
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
}

export const KcGraphPanel: React.FC<KcGraphPanelProps> = ({
  snapshot,
  filteredKcs,
  activeKcMetric,
  onSelectKc,
  onOpenLesson,
  onOpenGenes,
  onSetPointMastery,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: KC Index List */}
      <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-900">
            KC 知识点索引（按错因风险与考频排序）
          </span>
          <span className="font-mono-num text-[11px] text-slate-500">
            {filteredKcs.length} 个节点
          </span>
        </div>

        <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
          {filteredKcs.map((node) => {
            const metric = snapshot.byKcId[node.kcId];
            const active = activeKcMetric?.node.kcId === node.kcId;
            const ink = SUBJECT_INK[node.subj];
            return (
              <button
                key={node.kcId}
                type="button"
                onClick={() => onSelectKc(node.kcId)}
                className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-1.5 ${
                  active
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 bg-[#FDFBF7] hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-num font-bold text-blue-700 shrink-0">
                      {node.kcId}
                    </span>
                    <span className="font-bold shrink-0" style={{ color: ink }}>
                      {SUBJECTS[node.subj].short}
                    </span>
                    <span className="font-semibold text-slate-900 truncate">
                      <SciText text={node.title} />
                    </span>
                  </div>
                  <span
                    className={`font-mono-num text-[11px] font-bold shrink-0 ${
                      (metric?.effectiveMasteryPct || 0) >= 80
                        ? 'text-emerald-700'
                        : (metric?.effectiveMasteryPct || 0) >= 50
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    实稳 {metric?.effectiveMasteryPct ?? 0}%
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-mono-num">
                  <span className="truncate">{node.textbookPages}</span>
                  <span className="shrink-0">
                    前置 {node.prereqKcIds.length} · 题型 {node.questionTypes.length} · 错因{' '}
                    <b className={(metric?.unmasteredWrongs || 0) > 0 ? 'text-rose-700' : 'text-slate-700'}>
                      {metric?.unmasteredWrongs || 0}
                    </b>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Selected KC Dependency, Textbook, Exam & Telemetry Inspector */}
      <div className="lg:col-span-7 space-y-4">
        {activeKcMetric ? (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-num font-bold text-blue-700">
                    {activeKcMetric.node.kcId}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="font-bold" style={{ color: SUBJECT_INK[activeKcMetric.node.subj] }}>
                    {SUBJECTS[activeKcMetric.node.subj].name}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="font-mono-num text-slate-500">
                    考频权 {activeKcMetric.node.examWeight}
                  </span>
                  {activeKcMetric.node.isHard750 && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-rose-700 font-semibold">750 压轴链路</span>
                    </>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  <SciText text={activeKcMetric.node.title} />
                </h3>
                <div className="text-xs text-slate-600 font-mono-num">
                  教材页映射：{activeKcMetric.node.textbookPages}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeKcMetric.node.lessonId && (
                  <button
                    type="button"
                    onClick={() => onOpenLesson(activeKcMetric.node.lessonId!)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>精讲第 {activeKcMetric.node.lessonNo} 讲</span>
                  </button>
                )}
                {onSetPointMastery && (
                  <button
                    type="button"
                    onClick={() => onSetPointMastery(activeKcMetric.node.chapId, 0, 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>标为待巩固</span>
                  </button>
                )}
              </div>
            </div>

            {/* Prerequisite & Dependent Dependency Graph */}
            <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">
                  知识点前置依赖拓扑（点击任意节点横向跳转诊断）
                </span>
                <span className="font-mono-num text-[11px] text-slate-600">
                  前置健康度：{activeKcMetric.prereqHealthPct}%
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs items-stretch">
                {/* Prerequisites */}
                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                  <div className="text-[11px] font-bold text-slate-500">
                    ← 前置依赖 KC ({activeKcMetric.node.prereqKcIds.length})
                  </div>
                  {activeKcMetric.node.prereqKcIds.length === 0 ? (
                    <div className="text-[11px] text-slate-400">学科起始根节点（无前置依赖）</div>
                  ) : (
                    <div className="space-y-1.5">
                      {activeKcMetric.node.prereqKcIds.map((pid) => {
                        const pm = snapshot.byKcId[pid];
                        const isWeak = activeKcMetric.weakPrereqKcIds.includes(pid);
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => onSelectKc(pid)}
                            className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-[11px] cursor-pointer transition-colors ${
                              isWeak
                                ? 'border-rose-300 bg-rose-50/70 text-rose-950'
                                : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-400'
                            }`}
                          >
                            <div className="flex items-center justify-between font-mono-num font-bold">
                              <span>{pid}</span>
                              <span>{pm ? `${pm.effectiveMasteryPct}%` : '--'}</span>
                            </div>
                            <div className="truncate text-slate-600">
                              {pm?.node.title || pid}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Current KC Core */}
                <div className="rounded-lg border-2 border-blue-600 bg-blue-50/40 p-3 flex flex-col justify-between space-y-2">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono-num font-bold text-blue-700">
                      当前锚点 · {activeKcMetric.node.kcId}
                    </div>
                    <div className="font-bold text-slate-900">
                      <SciText text={activeKcMetric.node.title} />
                    </div>
                  </div>
                  <div className="space-y-1 text-[11px] font-mono-num text-slate-700">
                    <div>清单掌握：{activeKcMetric.pointMasteryPct}%</div>
                    <div>真实稳固：{activeKcMetric.effectiveMasteryPct}%</div>
                    <div>作答遥测：{activeKcMetric.attempts} 次 · 错因 {activeKcMetric.unmasteredWrongs}</div>
                  </div>
                </div>

                {/* Downstream Dependent KCs */}
                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                  <div className="text-[11px] font-bold text-slate-500">
                    后续解锁 KC ({activeKcMetric.node.dependentKcIds.length}) →
                  </div>
                  {activeKcMetric.node.dependentKcIds.length === 0 ? (
                    <div className="text-[11px] text-slate-400">当前链路终局综合考点</div>
                  ) : (
                    <div className="space-y-1.5">
                      {activeKcMetric.node.dependentKcIds.slice(0, 5).map((did) => {
                        const dm = snapshot.byKcId[did];
                        return (
                          <button
                            key={did}
                            type="button"
                            onClick={() => onSelectKc(did)}
                            className="w-full text-left rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-800 hover:border-blue-400 cursor-pointer"
                          >
                            <div className="flex items-center justify-between font-mono-num font-bold">
                              <span>{did}</span>
                              <span>{dm ? `${dm.effectiveMasteryPct}%` : '--'}</span>
                            </div>
                            <div className="truncate text-slate-600">
                              {dm?.node.title || did}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Linked Question Types, Real Exams, Genes & Textbook Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2">
                <div className="font-bold text-slate-900">
                  对应真题 / 题型与母题基因
                </div>
                <div className="text-[11px] font-mono-num text-slate-600">
                  关联真题 {activeKcMetric.node.linkedRealIds.length} 题 · 特训 {activeKcMetric.node.linkedDrillIds.length} 题 · 母题基因 {activeKcMetric.node.linkedGeneIds.length} 个
                </div>
                <div className="space-y-1">
                  {activeKcMetric.node.questionTypes.slice(0, 6).map((qt) => (
                    <div
                      key={qt}
                      className="rounded border border-slate-100 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700"
                    >
                      <SciText text={qt} />
                    </div>
                  ))}
                </div>
                {activeKcMetric.node.linkedGeneIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenGenes(activeKcMetric.node.linkedGeneIds[0])}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    <GitBranch className="h-3 w-3" />
                    <span>直达关联母题变式 →</span>
                  </button>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2">
                <div className="font-bold text-slate-900">
                  对应教材章节、课标目与实验
                </div>
                <div className="text-[11px] font-mono-num text-blue-800 font-semibold">
                  {activeKcMetric.node.textbookPages}
                </div>
                {activeKcMetric.node.textbookSections.length > 0 && (
                  <div className="text-[11px] text-slate-600 space-y-0.5">
                    <div className="font-semibold text-slate-700">教材小节：</div>
                    {activeKcMetric.node.textbookSections.map((s) => (
                      <div key={s}>· {s}</div>
                    ))}
                  </div>
                )}
                {activeKcMetric.node.textbookLabs.length > 0 && (
                  <div className="text-[11px] text-emerald-800 space-y-0.5 pt-1 border-t border-slate-100">
                    <div className="font-semibold">教材实验 / 探究：</div>
                    {activeKcMetric.node.textbookLabs.map((lb) => (
                      <div key={lb}>· {lb}</div>
                    ))}
                  </div>
                )}
                <div className="pt-1 border-t border-slate-100 text-[11px] text-slate-500">
                  原子考点 {activeKcMetric.node.atomicPoints.length} 条 · 遥测平均耗时{' '}
                  <span className="font-mono-num font-semibold text-slate-800">
                    {activeKcMetric.avgTimeSec}s
                  </span>{' '}
                  · 平均停顿{' '}
                  <span className="font-mono-num font-semibold text-slate-800">
                    {activeKcMetric.avgPauses} 处
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            请从左侧选择任意 KC 节点检视依赖关系与教材映射。
          </div>
        )}
      </div>
    </div>
  );
};
