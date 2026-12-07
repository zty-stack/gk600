import React from 'react';
import { Clock, Eye, HelpCircle, PauseCircle, PenTool, RefreshCw } from 'lucide-react';
import { SUBJECTS, SUBJECT_INK } from '../../data/meta';
import { CognitiveMasteryClass, TelemetryEventRecord } from '../../types/workbench';
import { MASTERY_CLASS_META, ScratchpadMiniPreview } from '../../utils/questionTelemetry';

export type StreamFilter = 'all' | 'paused' | 'helped' | 'explained' | 'scratchpad' | 'risk';

const PAUSE_PHASE_LABEL: Record<string, string> = {
  reading: '读题停滞',
  option_compare: '选项纠结',
  drafting: '演算卡壳',
};

interface TelemetryStreamPanelProps {
  events: TelemetryEventRecord[];
  streamFilter: StreamFilter;
  onChangeFilter: (next: StreamFilter) => void;
  onSelectKcAndOpenGraph: (kcId: string) => void;
}

export const TelemetryStreamPanel: React.FC<TelemetryStreamPanelProps> = ({
  events,
  streamFilter,
  onChangeFilter,
  onSelectKcAndOpenGraph,
}) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            7 维答题行为遥测事件流（用时 / 停顿点 / 改答案 / 看解析 / 求助 / 草稿笔迹 / 是否正确）
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            在任意随堂自测、对标特训或真题答题卡片中悬停犹豫、停顿思考、点“看解析/求助提示”或用“草稿演算板”画笔均会实时写入此流。
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              { id: 'all', label: '全部事件' },
              { id: 'paused', label: '有停顿卡壳' },
              { id: 'helped', label: '曾求助' },
              { id: 'explained', label: '曾看解析' },
              { id: 'scratchpad', label: '有草稿笔迹' },
              { id: 'risk', label: '假会/错题' },
            ] as { id: StreamFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onChangeFilter(f.id)}
              className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
                streamFilter === f.id
                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {events.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-[#FDFBF7] p-8 text-center text-xs text-slate-500">
          当前筛选下暂无遥测事件流。去「精讲与图谱」或「真题、特训与模考」做题并尝试使用草稿演算、求助提示或看解析即可立即看到明细。
        </div>
      ) : (
        <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
          {events.slice(0, 60).map((ev) => {
            const meta = MASTERY_CLASS_META[ev.masteryClass as CognitiveMasteryClass];
            const ink = SUBJECT_INK[ev.subj];
            return (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectKcAndOpenGraph(ev.kcId)}
                      className="font-mono-num font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      {ev.kcId}
                    </button>
                    <span className="font-bold" style={{ color: ink }}>
                      {SUBJECTS[ev.subj].name}
                    </span>
                    <span className="font-semibold text-slate-900">{ev.label}</span>
                    <span className={`rounded border px-1.5 py-0.5 text-[11px] font-bold ${meta.badgeCls}`}>
                      {meta.short} · {ev.stabilityScore}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2 font-mono-num text-[11px]">
                    <span className={ev.ok ? 'font-bold text-emerald-700' : 'font-bold text-rose-700'}>
                      {ev.ok ? '作答正确' : '作答有误'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-500">{ev.recordedAt}</span>
                  </div>
                </div>

                {/* Explicit 7 Telemetry Dimensions */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 font-mono-num text-[11px]">
                  <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                    <div className="text-slate-400">用时</div>
                    <div className="font-bold text-slate-900 flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-500" />
                      {ev.timeSec}s
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                    <div className="text-slate-400">停顿点</div>
                    <div className="font-bold text-slate-900 flex items-center gap-1">
                      <PauseCircle className="h-3 w-3 text-amber-600" />
                      {ev.pauseCount} 处 (最长{ev.longestPauseSec}s)
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                    <div className="text-slate-400">改答案</div>
                    <div className="font-bold text-slate-900 flex items-center gap-1">
                      <RefreshCw className="h-3 w-3 text-slate-500" />
                      {ev.answerSwitches} 次
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                    <div className="text-slate-400">看解析</div>
                    <div className={`font-bold flex items-center gap-1 ${ev.viewedExplanation ? 'text-cyan-800' : 'text-slate-500'}`}>
                      <Eye className="h-3 w-3" />
                      {ev.viewedExplanation ? `已看(${ev.explanationViewSec}s)` : '未看'}
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                    <div className="text-slate-400">求助</div>
                    <div className={`font-bold flex items-center gap-1 ${ev.helpRequested ? 'text-amber-800' : 'text-slate-500'}`}>
                      <HelpCircle className="h-3 w-3" />
                      {ev.helpRequested ? `求助 ${ev.helpCount}次` : '独立'}
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                    <div className="text-slate-400">草稿笔迹</div>
                    <div className={`font-bold flex items-center gap-1 ${ev.hasScratchpad ? 'text-blue-700' : 'text-slate-500'}`}>
                      <PenTool className="h-3 w-3" />
                      {ev.hasScratchpad ? `${ev.scratchpadStrokeCount} 笔` : '无草稿'}
                    </div>
                  </div>
                </div>

                {(ev.pausePoints.length > 0 || ev.hasScratchpad || ev.trap) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-slate-600">
                    <div className="space-y-1">
                      {ev.pausePoints.length > 0 && (
                        <div className="font-mono-num">
                          停顿明细：
                          {ev.pausePoints
                            .map(
                              (p) =>
                                `@${p.atSec}s 停 ${p.durationSec}s(${PAUSE_PHASE_LABEL[p.phase] || p.phase})`
                            )
                            .join(' · ')}
                        </div>
                      )}
                      {ev.scratchpadNote && (
                        <div className="text-blue-900 font-medium">
                          草稿批注：{ev.scratchpadNote}
                        </div>
                      )}
                      {ev.trap && (
                        <div className="text-rose-700 font-medium">
                          错因标签：{ev.trap}
                        </div>
                      )}
                    </div>

                    <ScratchpadMiniPreview strokes={ev.scratchpadStrokes} className="h-11 w-28 shrink-0" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
