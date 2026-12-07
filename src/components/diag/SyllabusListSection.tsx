import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Filter, FlaskConical } from 'lucide-react';
import {
  CHAP_TO_LESSON,
  LESSON_MAP,
  SUBJECTS,
  SUBJECT_INK,
  TEXTBOOK_MAP,
  masteryOfChapter,
} from '../../data/curriculum';
import { ChapterItem, SubjectKey, WorkbenchState } from '../../types/workbench';
import { SciText } from '../../utils/sciText';

interface SyllabusListSectionProps {
  chapters: (ChapterItem & { subj: SubjectKey })[];
  state: WorkbenchState;
  tgtSum: number;
  weakOnly: boolean;
  onToggleWeakOnly: () => void;
  onTogglePoint: (chapId: string, ptIdx: number) => void;
  onOpenLesson: (lessonId: string) => void;
}

export const SyllabusListSection: React.FC<SyllabusListSectionProps> = ({
  chapters,
  state,
  tgtSum,
  weakOnly,
  onToggleWeakOnly,
  onTogglePoint,
  onOpenLesson,
}) => (
  <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-xs">
      <span className="text-slate-600">
        点击每条考点左侧状态标签切换：<b className="text-slate-500">未掌握</b> →{' '}
        <b className="text-amber-700">模糊</b> → <b className="text-emerald-700">已掌握</b>（实时折算到 {tgtSum} 分总计划推进度）
      </span>
      <button
        type="button"
        onClick={onToggleWeakOnly}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold cursor-pointer ${
          weakOnly
            ? 'border-amber-400 bg-amber-50 text-amber-800'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
        }`}
      >
        <Filter className="h-3.5 w-3.5" />
        <span>{weakOnly ? '仅看未吃透章节' : '显示全部章节'}</span>
      </button>
    </div>

    <div className="space-y-4">
      {chapters.map((ch) => {
        const sub = SUBJECTS[ch.subj];
        const ink = SUBJECT_INK[ch.subj];
        const m = masteryOfChapter(ch, state.pts);
        const tb = TEXTBOOK_MAP[ch.id];
        const lid = CHAP_TO_LESSON[ch.id];

        return (
          <div
            key={ch.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold" style={{ color: ink }}>
                    {sub.name}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    <SciText text={ch.name} />
                  </span>
                </div>
                <div className="text-xs text-slate-600 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-blue-700" />
                  <span>{ch.book}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono-num text-xs font-bold text-cyan-700">
                  掌握 {Math.round(m * 100)}%
                </span>
                {lid && LESSON_MAP[lid] && (
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lid)}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                  >
                    <span>第 {LESSON_MAP[lid].no} 讲</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {tb && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs space-y-1">
                {tb.sections && tb.sections.length > 0 && (
                  <div className="text-slate-700">
                    教材节次：<SciText text={tb.sections.join(' ／ ')} />
                  </div>
                )}
                {tb.labs && tb.labs.length > 0 && (
                  <div className="text-cyan-800 font-medium flex items-start gap-1.5">
                    <FlaskConical className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      实验：<SciText text={tb.labs.join('；')} />
                    </span>
                  </div>
                )}
                {tb.hw && (
                  <div className="text-amber-800 font-medium">
                    必做课后题：<SciText text={tb.hw} />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              {ch.pts.map((pt, pi) => {
                const val = state.pts[`${ch.id}:${pi}`] || 0;
                const label = val === 2 ? '已掌握' : val === 1 ? '模糊' : '未掌握';
                const dotColor =
                  val === 2
                    ? 'bg-emerald-600 text-white'
                    : val === 1
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-200 text-slate-600';
                return (
                  <button
                    key={pi}
                    type="button"
                    onClick={() => onTogglePoint(ch.id, pi)}
                    className="w-full flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-left text-xs hover:border-blue-300 hover:bg-white cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${dotColor}`}
                    >
                      {label}
                    </span>
                    <span className={`leading-relaxed ${val === 2 ? 'text-slate-400 line-through' : 'text-slate-800 font-medium'}`}>
                      <SciText text={pt} />
                    </span>
                    {val === 2 && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 ml-auto mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
