import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, GitBranch } from 'lucide-react';
import {
  CHAINS,
  LESSONS,
  MASTERY_750_LESSON_IDS,
  SUBJECT_INK,
} from '../../data/curriculum';
import { Lesson, SubjectKey, WorkbenchState } from '../../types/workbench';
import { SciText } from '../../utils/sciText';

const TOC_LESSONS_BY_CHAIN: Partial<Record<SubjectKey, Lesson[]>> = LESSONS.reduce(
  (acc, lesson) => {
    (acc[lesson.chain] ??= []).push(lesson);
    return acc;
  },
  {} as Partial<Record<SubjectKey, Lesson[]>>
);

interface TeachTocRailProps {
  state: WorkbenchState;
  curLesson: Lesson | null;
  tocSubj: SubjectKey;
  onChangeTocSubj: (subj: SubjectKey) => void;
  onSelectLesson: (id: string | null) => void;
}

export const TeachTocRail: React.FC<TeachTocRailProps> = ({
  state,
  curLesson,
  tocSubj,
  onChangeTocSubj,
  onSelectLesson,
}) => {
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const lessonsInSubj = TOC_LESSONS_BY_CHAIN[tocSubj] || [];

  return (
    <aside
      className={`lg:col-span-4 xl:col-span-3 space-y-4 ${
        !curLesson ? 'order-2 lg:order-1' : 'order-1'
      }`}
    >
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3 sm:space-y-4 lg:sticky lg:top-20">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileTocOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 lg:cursor-default cursor-pointer touch-manipulation"
          >
            <span>六科 {LESSONS.length} 讲目录</span>
            <span className="lg:hidden inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
              {mobileTocOpen ? '收起' : '展开目录'}
              {mobileTocOpen ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectLesson(null);
              setMobileTocOpen(false);
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0 ${
              !curLesson
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>全景拓扑</span>
          </button>
        </div>

        <div className={`${mobileTocOpen ? 'block' : 'hidden'} lg:block space-y-3 sm:space-y-4`}>
          <div className="grid grid-cols-3 gap-1.5">
            {CHAINS.map((c) => {
              const ls = TOC_LESSONS_BY_CHAIN[c.id] || [];
              const done = ls.filter((l) => state.lessons[l.id]).length;
              const active = tocSubj === c.id;
              const ink = SUBJECT_INK[c.id];
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onChangeTocSubj(c.id);
                    if (ls[0]) onSelectLesson(ls[0].id);
                  }}
                  className={`rounded-lg border px-2 py-2 text-left transition-colors cursor-pointer touch-manipulation ${
                    active
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold" style={{ color: ink }}>
                    {c.name}
                  </div>
                  <div className="font-mono-num text-[11px] text-slate-500">
                    {done}/{ls.length}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="max-h-[320px] lg:max-h-[420px] overflow-y-auto pr-1 space-y-1">
            {lessonsInSubj.map((l) => {
              const isCur = curLesson?.id === l.id;
              const isDone = !!state.lessons[l.id];
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    onSelectLesson(l.id);
                    setMobileTocOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer touch-manipulation ${
                    isCur
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`font-mono-num text-[11px] font-semibold shrink-0 ${
                      isCur ? 'text-slate-300' : 'text-blue-700'
                    }`}
                  >
                    {l.no}
                  </span>
                  <span className="flex-1 truncate">
                    <SciText text={l.title} />
                  </span>
                  {MASTERY_750_LESSON_IDS.has(l.id) && (
                    <span
                      className={`text-[11px] font-semibold shrink-0 whitespace-nowrap ${
                        isCur ? 'text-indigo-200' : 'text-indigo-700'
                      }`}
                    >
                      压轴进阶
                    </span>
                  )}
                  {isDone && (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isCur ? 'text-emerald-400' : 'text-emerald-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
