import React, { useMemo } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Compass, Layers } from 'lucide-react';
import {
  CHAINS,
  CHAP_TO_LESSON,
  LESSON_MAP,
  STAGE_TARGET_600,
  SUBJECTS,
  SUBJECT_INK,
  TEXTBOOK_MAP,
  rankedChapters,
} from '../data/curriculum';
import { SubjectKey, WorkbenchState } from '../types/workbench';
import { SciText } from '../utils/sciText';

interface SubjectPriorityPanelProps {
  state: WorkbenchState;
  activeSubject: SubjectKey;
  onChangeSubject: (subj: SubjectKey) => void;
  onSelectLesson: (lessonId: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onOpenSyllabus?: (subj: SubjectKey) => void;
}

export const SubjectPriorityPanel: React.FC<SubjectPriorityPanelProps> = ({
  state,
  activeSubject,
  onChangeSubject,
  onSelectLesson,
  onTogglePoint,
  onOpenSyllabus,
}) => {
  const subjectData = SUBJECTS[activeSubject];
  const ink = SUBJECT_INK[activeSubject];

  const { topThree, totalWeight, avgMasteryPct, allMastered, scoreGap } = useMemo(() => {
    const ranked = rankedChapters(state, activeSubject);
    const totalW = subjectData.chapters.reduce((acc, c) => acc + c.w, 0) || 1;
    const avgM =
      ranked.length > 0
        ? ranked.reduce((acc, r) => acc + r.mastery, 0) / ranked.length
        : 0;
    const isAllDone = ranked.every((r) => r.mastery >= 0.999);

    // When all chapters are 100% mastered, rank by exam score weight descending for final maintenance
    const top = isAllDone
      ? [...ranked].sort((a, b) => b.chapter.w - a.chapter.w).slice(0, 3)
      : ranked.slice(0, 3);

    const gap = Math.max(0, (state.target[activeSubject] || 0) - (state.base[activeSubject] || 0));

    return {
      topThree: top,
      totalWeight: totalW,
      avgMasteryPct: Math.round(avgM * 100),
      allMastered: isAllDone,
      scoreGap: gap,
    };
  }, [state, activeSubject, subjectData]);

  return (
    <section
      aria-label="学科知识点突破优先级推荐"
      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      {/* Header & Subject Segmented Switcher */}
      <div className="px-5 py-4 sm:px-6 border-b border-slate-200 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold" style={{ color: ink }}>
              {subjectData.name}突破诊断
            </span>
            <span aria-hidden="true">·</span>
            <span>四川考纲权重 × 当前掌握度实时加权</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-slate-700">
              目标增分 +{scoreGap} 分
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
            {subjectData.name}最需优先突破的 3 个核心章节
          </h3>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            role="tablist"
            aria-label="切换推荐学科"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {CHAINS.map((c) => {
              const active = activeSubject === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeSubject(c.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {onOpenSyllabus && (
            <button
              type="button"
              onClick={() => onOpenSyllabus(activeSubject)}
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-slate-500" />
              <span>完整考纲</span>
            </button>
          )}
        </div>
      </div>

      {/* Discipline Summary Bar (Unboxed Tabular Telemetry) */}
      <div className="px-5 py-3 sm:px-6 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-slate-600">
          <span>
            学科总章节：<strong className="font-mono-num text-slate-900">{subjectData.chapters.length}</strong> 章
          </span>
          <span>
            当前平均掌握度：<strong className="font-mono-num text-slate-900">{avgMasteryPct}%</strong>
          </span>
          <span>
            基线 → 阶段 → 总计划：
            <strong className="font-mono-num text-slate-900">
              {state.base[activeSubject]} → {(state.stageTarget || STAGE_TARGET_600)[activeSubject]} → {state.target[activeSubject]} 分
            </strong>
          </span>
        </div>

        <div className="text-xs text-slate-500">
          {allMastered
            ? '本学科已全章熟练，以下按考纲分值权重推荐保温复习章节'
            : '点击下方考点标签可直接更新「未 / 糊 / 熟」状态，列表将实时重排'}
        </div>
      </div>

      {/* Top 3 Priority Chapters List */}
      <div className="divide-y divide-slate-200">
        {topThree.map((entry, idx) => {
          const { chapter: ch, idx: prioScore, mastery } = entry;
          const masteryPct = Math.round(mastery * 100);
          const weightPct = Math.round((ch.w / totalWeight) * 100);
          const mappedLessonId = CHAP_TO_LESSON[ch.id];
          const mappedLesson = mappedLessonId ? LESSON_MAP[mappedLessonId] : null;
          const textbook = TEXTBOOK_MAP[ch.id];

          let masteredPts = 0;
          let fuzzyPts = 0;
          let unstartedPts = 0;
          ch.pts.forEach((_, pi) => {
            const val = state.pts[`${ch.id}:${pi}`] || 0;
            if (val === 2) masteredPts += 1;
            else if (val === 1) fuzzyPts += 1;
            else unstartedPts += 1;
          });

          const statusLabel =
            masteryPct >= 85
              ? '考前保温'
              : masteryPct >= 40
              ? '重点提纯'
              : '急需突破';
          const statusColor =
            masteryPct >= 85
              ? 'text-emerald-700'
              : masteryPct >= 40
              ? 'text-amber-700'
              : 'text-rose-700';

          return (
            <div
              key={ch.id}
              className="px-5 py-5 sm:px-6 transition-colors hover:bg-slate-50/50 space-y-3.5"
            >
              {/* Top Line: Editorial Index + Chapter Title + Key Metrics */}
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-num font-bold text-slate-900">
                      0{idx + 1}.
                    </span>
                    <span className={`font-semibold ${statusColor}`}>
                      {statusLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{ch.book}</span>
                  </div>

                  <h4 className="text-base font-bold text-slate-900 leading-snug">
                    <SciText text={ch.name} />
                  </h4>

                  {textbook?.sections && textbook.sections.length > 0 && (
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        教材节次：<SciText text={textbook.sections.slice(0, 3).join(' / ')} />
                      </span>
                    </div>
                  )}
                </div>

                {/* Right Quantitative Strip (Tabular Numerals) */}
                <div className="flex flex-wrap items-center gap-5 shrink-0 md:text-right">
                  <div>
                    <div className="text-[11px] text-slate-500">考纲分值比重</div>
                    <div className="font-mono-num text-sm font-bold text-slate-900">
                      {ch.w} 分 · {weightPct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">当前掌握度</div>
                    <div className={`font-mono-num text-sm font-bold ${statusColor}`}>
                      {masteryPct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">ROI 优先级</div>
                    <div className="font-mono-num text-sm font-bold text-blue-700">
                      {prioScore.toFixed(1)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mastery Progress Hairline Bar + Breakdown */}
              <div className="space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 flex">
                  {ch.pts.length > 0 && (
                    <>
                      <div
                        className="h-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${(masteredPts / ch.pts.length) * 100}%` }}
                      />
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${(fuzzyPts / ch.pts.length) * 100}%` }}
                      />
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-mono-num">
                  <span>
                    考点分布：熟 {masteredPts} / 糊 {fuzzyPts} / 未 {unstartedPts}（共 {ch.pts.length} 项）
                  </span>
                  <span>预计突破耗时：约 {ch.h} h</span>
                </div>
              </div>

              {/* Interactive Syllabus Points Checkboxes */}
              {ch.pts.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
                    {ch.pts.map((pt, pi) => {
                      const val = state.pts[`${ch.id}:${pi}`] || 0;
                      const stateTag = val === 2 ? '熟' : val === 1 ? '糊' : '未';
                      const textCls =
                        val === 2
                          ? 'text-emerald-800 bg-emerald-50/60 border-emerald-200'
                          : val === 1
                          ? 'text-amber-900 bg-amber-50/70 border-amber-200'
                          : 'text-slate-700 bg-white border-slate-200 hover:border-slate-300';
                      const tagCls =
                        val === 2
                          ? 'text-emerald-700'
                          : val === 1
                          ? 'text-amber-700'
                          : 'text-slate-400';

                      return (
                        <button
                          key={pi}
                          type="button"
                          disabled={!onTogglePoint}
                          onClick={() => onTogglePoint?.(ch.id, pi)}
                          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${textCls} ${
                            onTogglePoint ? 'cursor-pointer' : 'cursor-default'
                          }`}
                        >
                          <span className={`font-mono-num font-bold shrink-0 ${tagCls}`}>
                            [{stateTag}]
                          </span>
                          <SciText className="leading-relaxed" text={pt} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Bottom Action Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-slate-400" />
                  {mappedLesson ? (
                    <span>
                      关联精讲：第 {mappedLesson.no} 讲「<SciText text={mappedLesson.title} />」
                      {state.lessons[mappedLesson.id] ? ' · 已学完' : ' · 待精讲'}
                    </span>
                  ) : (
                    <span>对应教材章节专项训练</span>
                  )}
                </div>

                {mappedLesson && (
                  <button
                    type="button"
                    onClick={() => onSelectLesson(mappedLesson.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {state.lessons[mappedLesson.id] ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : null}
                    <span>进入第 {mappedLesson.no} 讲突破</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
