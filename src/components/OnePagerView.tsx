import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { LESSONS, LESSON_BY_NO, ONEPAGER, SUBJECTS, SUBJECT_INK, SUBJECT_ORDER } from '../data/curriculum';
import { SubjectKey, WorkbenchState } from '../types/workbench';
import { SciText } from '../utils/sciText';

interface OnePagerViewProps {
  state: WorkbenchState;
  onOpenLesson: (lessonId: string) => void;
}

export const OnePagerView: React.FC<OnePagerViewProps> = ({ state, onOpenLesson }) => {
  const [subj, setSubj] = useState<'all' | SubjectKey>('all');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filteredGroups = useMemo(() => {
    const keys = subj === 'all' ? SUBJECT_ORDER : [subj];
    return keys
      .map((sk) => ({
        sk,
        items: (ONEPAGER[sk] || []).filter((item) => {
          if (!q) return true;
          return `${item.title} ${item.nail} ${item.warn}`.toLowerCase().includes(q);
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [subj, q]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubj('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              subj === 'all'
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
            }`}
          >
            全科 {LESSONS.length} 讲
          </button>
          {SUBJECT_ORDER.map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => setSubj(sk)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                subj === sk
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              {SUBJECTS[sk].name} ({ONEPAGER[sk]?.length || 0})
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px] flex-1 sm:flex-none">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索公式 / 结论 / 避坑关键词..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-hidden"
          />
        </div>
      </div>

      <div className="space-y-6">
        {filteredGroups.map(({ sk, items }) => {
          const ink = SUBJECT_INK[sk];
          return (
            <div key={sk} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-sm font-bold" style={{ color: ink }}>
                  {SUBJECTS[sk].name} · 一页纸极速回忆
                </h3>
                <span className="font-mono-num text-xs font-medium text-slate-500">{items.length} 讲</span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {items.map((item) => {
                  const les = LESSON_BY_NO[item.no];
                  const done = les ? !!state.lessons[les.id] : false;
                  return (
                    <div
                      key={item.no}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-bold text-sm text-slate-900">
                            <span
                              className="mr-2 font-mono-num text-xs"
                              style={{ color: ink }}
                            >
                              {item.no}
                            </span>
                            <SciText text={item.title} />
                          </div>
                          {done && (
                            <span className="text-[11px] font-bold text-emerald-700">已学</span>
                          )}
                        </div>

                        <SciText as="p" className="text-xs leading-relaxed text-slate-700" text={item.nail} />

                        {item.warn && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 space-y-1">
                            <div className="text-[11px] font-bold text-amber-800">最易丢分点</div>
                            <SciText as="p" className="text-[11px] leading-relaxed text-slate-700" text={item.warn} />
                          </div>
                        )}
                      </div>

                      {les && (
                        <div className="pt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => onOpenLesson(les.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                          >
                            <span>回讲义看推导 + 知识基因链</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      )}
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
