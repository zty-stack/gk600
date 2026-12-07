import React from 'react';
import { ChevronDown, ChevronRight, Eye, EyeOff, Target } from 'lucide-react';
import { type LessonConnections } from '../../data/curriculum';
import {
  Lesson,
  RealExamItem,
  SichuanDrillItem,
  WorkbenchState,
} from '../../types/workbench';
import { SciText } from '../../utils/sciText';

interface TopologyInspectorExamsProps {
  state: WorkbenchState;
  selectedLesson: Lesson;
  selectedConns: LessonConnections;
  expandedExamKey: string | null;
  blindExamInInspector: boolean;
  multiDraft: Record<string, number[]>;
  showAllInspectorExams: boolean;
  onToggleExamExpand: (key: string | null) => void;
  onToggleBlindExam: () => void;
  onToggleMultiDraft: (itemId: string, optionIdx: number) => void;
  onToggleShowAllExams: () => void;
  onAnswerDrill?: (item: SichuanDrillItem, pickedIdx: number) => void;
  onAnswerRealMcq?: (item: RealExamItem, year: number, picked: number | number[]) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
}

export const TopologyInspectorExams: React.FC<TopologyInspectorExamsProps> = ({
  state,
  selectedLesson,
  selectedConns,
  expandedExamKey,
  blindExamInInspector,
  multiDraft,
  showAllInspectorExams,
  onToggleExamExpand,
  onToggleBlindExam,
  onToggleMultiDraft,
  onToggleShowAllExams,
  onAnswerDrill,
  onAnswerRealMcq,
  onOpenRealExam,
}) => (
  <div className="p-4 bg-blue-50/35 space-y-2.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
        <Target className="h-3.5 w-3.5 text-blue-700" />
        <span>
          4. 实证真题与特训（{selectedConns.allRealItems.length} 真题 +{' '}
          {selectedConns.drills.length} 特训）
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleBlindExam}
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
            blindExamInInspector
              ? 'border-amber-400 bg-amber-50 text-amber-800'
              : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
          }`}
        >
          {blindExamInInspector ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          <span>{blindExamInInspector ? '盲做中' : '盲做'}</span>
        </button>
        {(() => {
          const firstRealItem = selectedConns.allRealItems[0];
          if (!onOpenRealExam || !firstRealItem) return null;
          return (
            <button
              type="button"
              onClick={() =>
                onOpenRealExam(String(firstRealItem.year), selectedLesson.id)
              }
              className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              进真题库 →
            </button>
          );
        })()}
      </div>
    </div>

    {selectedConns.allRealItems.length === 0 && selectedConns.drills.length === 0 ? (
      <p className="text-xs text-slate-500">暂无直接挂载题目。</p>
    ) : (
      <div className="space-y-2">
        {(showAllInspectorExams
          ? selectedConns.allRealItems.slice(0, 6)
          : selectedConns.allRealItems.slice(0, 3)
        ).map(({ year, item, materialTitle }) => {
          const key = `real:${item.id}`;
          const isOpen = expandedExamKey === key;
          const recorded = state.real[item.id];
          const answered = recorded !== undefined;
          const isMulti = item.type === 'multi';
          const draftArr = multiDraft[item.id] || [];
          const correctSet = Array.isArray(item.a) ? item.a : [item.a as number];
          const pickedSet = Array.isArray(recorded)
            ? recorded
            : typeof recorded === 'number'
              ? [recorded]
              : [];
          const isRight =
            answered &&
            correctSet.length === pickedSet.length &&
            correctSet.every((v) => pickedSet.includes(v));

          return (
            <div key={key} className="rounded-lg border border-blue-200 bg-white overflow-hidden shadow-xs">
              <button
                type="button"
                onClick={() => onToggleExamExpand(isOpen ? null : key)}
                className="w-full p-2.5 text-left hover:bg-blue-50/40 cursor-pointer flex items-start justify-between gap-2"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-mono-num font-bold text-blue-700">
                      {blindExamInInspector && !answered
                        ? '盲做真题'
                        : `${year} 真题 · 第 ${item.no} 题`}
                    </span>
                    {answered && (
                      <span className={`font-bold ${isRight ? 'text-emerald-700' : 'text-red-600'}`}>
                        {isRight ? '✓ 正确' : '× 错题'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-900 line-clamp-2 leading-relaxed">
                    <SciText text={item.q} />
                  </p>
                </div>
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                )}
              </button>

              {isOpen && (
                <div className="border-t border-slate-100 bg-slate-50/60 p-3 space-y-2.5 text-xs">
                  {materialTitle && (
                    <div className="text-[11px] font-semibold text-slate-500">
                      材料：<SciText text={materialTitle} />
                    </div>
                  )}
                  <p className="whitespace-pre-wrap leading-relaxed text-slate-900">
                    <SciText text={item.q} />
                  </p>
                  {item.type !== 'open' && item.opts && onAnswerRealMcq ? (
                    <div className="space-y-1.5">
                      {item.opts.map((opt, oi) => {
                        const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                        let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                        if (answered) {
                          if (correctSet.includes(oi))
                            cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                          else if (pickedSet.includes(oi))
                            cls = 'border-red-400 bg-red-50 text-red-900';
                          else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                        } else if (isMulti && draftArr.includes(oi)) {
                          cls = 'border-blue-600 bg-blue-50 text-blue-900 font-semibold';
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={answered}
                            onClick={() => {
                              if (isMulti) onToggleMultiDraft(item.id, oi);
                              else onAnswerRealMcq(item, year, oi);
                            }}
                            className={`w-full rounded border px-2.5 py-1.5 text-left flex items-start gap-1.5 ${cls} ${
                              answered ? 'cursor-default' : 'cursor-pointer'
                            }`}
                          >
                            <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                            <span>
                              <SciText text={opt} />
                            </span>
                          </button>
                        );
                      })}
                      {isMulti && !answered && (
                        <button
                          type="button"
                          disabled={draftArr.length === 0}
                          onClick={() => onAnswerRealMcq(item, year, draftArr)}
                          className="rounded bg-blue-600 px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-50 cursor-pointer"
                        >
                          提交多选
                        </button>
                      )}
                      {answered && (
                        <div className="rounded border border-slate-200 bg-white p-2 space-y-1">
                          <div className="font-bold text-emerald-700">
                            答案：{correctSet.map((i) => ['A', 'B', 'C', 'D'][i]).join('')}
                          </div>
                          <p className="text-slate-700 leading-relaxed">
                            <SciText text={item.why} />
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded border border-slate-200 bg-white p-2.5 space-y-1">
                      <div className="font-bold text-emerald-700">参考答案：</div>
                      <p className="whitespace-pre-wrap text-slate-800">
                        <SciText text={String(item.a)} />
                      </p>
                      {item.why && (
                        <p className="text-slate-600 pt-1 border-t border-slate-100">
                          <SciText text={item.why} />
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {(showAllInspectorExams
          ? selectedConns.drills
          : selectedConns.drills.slice(0, 2)
        ).map((d) => {
          const key = `drill:${d.id}`;
          const isOpen = expandedExamKey === key;
          const ans = state.drill[d.id];
          return (
            <div key={key} className="rounded-lg border border-orange-200 bg-white overflow-hidden shadow-xs">
              <button
                type="button"
                onClick={() => onToggleExamExpand(isOpen ? null : key)}
                className="w-full p-2.5 text-left hover:bg-orange-50/40 cursor-pointer flex items-start justify-between gap-2"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-orange-700">
                      {blindExamInInspector && !ans
                        ? '盲做对标特训'
                        : `四川特训 · ${d.tag}（${d.difficulty}）`}
                    </span>
                    {ans && (
                      <span className={`font-bold ${ans.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                        {ans.ok ? '✓ 正确' : '× 错题'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-900 line-clamp-2 leading-relaxed">
                    <SciText text={d.q} />
                  </p>
                </div>
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                )}
              </button>

              {isOpen && (
                <div className="border-t border-slate-100 bg-slate-50/60 p-3 space-y-2.5 text-xs">
                  <p className="leading-relaxed text-slate-900">
                    <SciText text={d.q} />
                  </p>
                  {onAnswerDrill && (
                    <div className="space-y-1.5">
                      {d.opts.map((opt, oi) => {
                        const letter = ['A', 'B', 'C', 'D'][oi];
                        const picked = ans?.picked === oi;
                        const correct = oi === d.a;
                        let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                        if (ans) {
                          if (correct)
                            cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                          else if (picked)
                            cls = 'border-red-400 bg-red-50 text-red-900';
                          else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={Boolean(ans)}
                            onClick={() => onAnswerDrill(d, oi)}
                            className={`w-full rounded border px-2.5 py-1.5 text-left flex items-start gap-1.5 ${cls} ${
                              ans ? 'cursor-default' : 'cursor-pointer'
                            }`}
                          >
                            <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                            <span>
                              <SciText text={opt} />
                            </span>
                          </button>
                        );
                      })}
                      {ans && (
                        <div className="rounded border border-slate-200 bg-white p-2 space-y-1">
                          <p className="text-slate-700 leading-relaxed">
                            <SciText text={d.why} />
                          </p>
                          <p className="text-amber-800 font-medium">
                            避坑：<SciText text={d.pitfall} />
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {(selectedConns.allRealItems.length > 3 || selectedConns.drills.length > 2) && (
          <button
            type="button"
            onClick={onToggleShowAllExams}
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-blue-800 hover:bg-slate-50 cursor-pointer"
          >
            {showAllInspectorExams ? '收起部分题目' : '展开全部关联真题与特训'}
          </button>
        )}
      </div>
    )}
  </div>
);
