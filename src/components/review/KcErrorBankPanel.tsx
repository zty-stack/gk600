import React from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import { SUBJECTS, SUBJECT_INK } from '../../data/meta';
import { FsrsRating, KcErrorBankEntry, WorkbenchState } from '../../types/workbench';
import { CAUSAL_ROOT_LABELS, type UnifiedKnowledgeTelemetrySnapshot } from '../../utils/unifiedDataLayer';
import { SciText } from '../../utils/sciText';

interface KcErrorBankPanelProps {
  state: WorkbenchState;
  snapshot: UnifiedKnowledgeTelemetrySnapshot;
  entries: KcErrorBankEntry[];
  onSelectKcAndOpenGraph: (kcId: string) => void;
  onOpenImmunity: () => void;
  onOpenLesson: (lessonId: string | null) => void;
  onReviewMistake: (id: string, masteredOrRating: boolean | FsrsRating, selfConfirmed?: boolean) => void;
}

export const KcErrorBankPanel: React.FC<KcErrorBankPanelProps> = ({
  state,
  snapshot,
  entries,
  onSelectKcAndOpenGraph,
  onOpenImmunity,
  onOpenLesson,
  onReviewMistake,
}) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            个人 KC 错因库（错因直接挂在 KC 知识点节点上，而非分散在孤立单题里）
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            同一个 KC 下所有错题、遥测摩擦与前置 KC 断点合并计分，直接给出教材页补洞坐标。
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenImmunity}
          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
        >
          <Layers className="h-3.5 w-3.5" />
          <span>去错因免疫树执行阻断协议 →</span>
        </button>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-[#FDFBF7] p-8 text-center text-xs text-slate-500">
          当前筛选下暂无挂接错因的 KC。在随堂测、真题、模考或错题本录入失误后，错因会自动锚定到对应 KC 节点。
        </div>
      ) : (
        <div className="space-y-3.5">
          {entries.map((entry) => {
            const ink = SUBJECT_INK[entry.subj];
            const node = snapshot.kcGraph.byKcId[entry.kcId];
            const attachedMistakes = state.wrongs.filter((w) =>
              entry.linkedMistakeIds.includes(w.id)
            );
            return (
              <div
                key={entry.kcId}
                className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectKcAndOpenGraph(entry.kcId)}
                        className="font-mono-num font-bold text-blue-700 hover:underline cursor-pointer"
                      >
                        {entry.kcId}
                      </button>
                      <span className="font-bold" style={{ color: ink }}>
                        {SUBJECTS[entry.subj].name}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">
                        <SciText text={entry.kcTitle} />
                      </span>
                      <span className="rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-800">
                        主导根因：{entry.dominantRootLabel}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 font-mono-num">
                      教材返修坐标：{entry.textbookPages} · 均题时 {entry.telemetryFriction.avgTimeSec}s · 均停顿 {entry.telemetryFriction.avgPauses} 处
                    </div>
                  </div>

                  <div className="text-right font-mono-num shrink-0">
                    <div className="font-bold text-rose-700 text-sm">
                      未消 {entry.unmasteredCount} / 错因事件 {entry.totalErrorEvents}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      求助率 {entry.telemetryFriction.helpRatePct}% · 草稿率 {entry.telemetryFriction.scratchpadPct}%
                    </div>
                  </div>
                </div>

                {entry.prereqWarning && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-950">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                      <span>{entry.prereqWarning}</span>
                    </span>
                    {(() => {
                      const firstPrereqKc = entry.prereqKcIds[0];
                      if (!firstPrereqKc) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => onSelectKcAndOpenGraph(firstPrereqKc)}
                          className="font-semibold text-blue-800 hover:underline cursor-pointer"
                        >
                          检查前置 KC →
                        </button>
                      );
                    })()}
                  </div>
                )}

                {entry.rootBreakdown.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
                    <span className="text-slate-500">本 KC 根因构成：</span>
                    {entry.rootBreakdown.map((rb) => (
                      <span
                        key={rb.rootId}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-700"
                      >
                        {CAUSAL_ROOT_LABELS[rb.rootId]} ×{rb.count}
                      </span>
                    ))}
                  </div>
                )}

                {attachedMistakes.length > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <div className="text-[11px] font-bold text-slate-500">
                      挂接在本 KC 下的错题实证（{attachedMistakes.length}）：
                    </div>
                    {attachedMistakes.slice(0, 4).map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 last:border-b-0 pb-1.5 last:pb-0"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-semibold text-slate-900 truncate">
                            [{m.trap}] <SciText text={m.q} />
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            来源：{m.source} · 解析：<SciText text={m.why} />
                          </div>
                        </div>
                        <div className="shrink-0">
                          {m.mastered ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              已吃透
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onReviewMistake(m.id, 4, true)}
                              className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                            >
                              秒杀闭环
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                  {entry.lessonId && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(entry.lessonId!)}
                      className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>回第 {node?.lessonNo || ''} 讲重推本 KC →</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
