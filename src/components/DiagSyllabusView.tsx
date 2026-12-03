import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Filter, FlaskConical } from 'lucide-react';
import {
  ALL_CHAPTERS,
  CHAP_TO_LESSON,
  LESSON_MAP,
  STAGE_TARGET_600,
  SUBJECTS,
  SUBJECT_INK,
  SUBJECT_ORDER,
  TEXTBOOK_MAP,
  baseTotalScore,
  clamp,
  masteryOfChapter,
  rankedChapters,
  stageTargetTotalScore,
  targetTotalScore,
} from '../data/curriculum';
import { SubjectKey, TRAP_ADVICE, TrapType, WorkbenchState } from '../types/workbench';

interface DiagSyllabusViewProps {
  state: WorkbenchState;
  initialSubTab?: 'diag' | 'syllabus';
  initialSubj?: 'all' | SubjectKey;
  onUpdateScores: (kind: 'base' | 'stageTarget' | 'target', subj: SubjectKey, val: number) => void;
  onTogglePoint: (chapId: string, ptIdx: number) => void;
  onOpenLesson: (lessonId: string) => void;
}

export const DiagSyllabusView: React.FC<DiagSyllabusViewProps> = ({
  state,
  initialSubTab = 'diag',
  initialSubj = 'all',
  onUpdateScores,
  onTogglePoint,
  onOpenLesson,
}) => {
  const [subTab, setSubTab] = useState<'diag' | 'syllabus'>(initialSubTab);
  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>(initialSubj);
  const [weakOnly, setWeakOnly] = useState(false);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    setSubjFilter(initialSubj);
  }, [initialSubj]);

  const ranked = useMemo(
    () => rankedChapters(state, subjFilter === 'all' ? undefined : subjFilter),
    [state, subjFilter]
  );

  const filteredChapters = useMemo(() => {
    return ALL_CHAPTERS.filter((c) => {
      if (subjFilter !== 'all' && c.subj !== subjFilter) return false;
      if (weakOnly && masteryOfChapter(c, state.pts) >= 0.85) return false;
      return true;
    });
  }, [subjFilter, weakOnly, state.pts]);

  const trapList = useMemo(() => {
    const keys = Object.keys(TRAP_ADVICE) as TrapType[];
    const total = keys.reduce((acc, k) => acc + (state.trapStat[k] || 0), 0);
    return {
      total,
      rows: keys
        .map((k) => ({ trap: k, count: state.trapStat[k] || 0 }))
        .filter((x) => x.count > 0)
        .sort((a, b) => b.count - a.count),
    };
  }, [state.trapStat]);

  const baseSum = baseTotalScore(state);
  const stageSum = stageTargetTotalScore(state);
  const tgtSum = targetTotalScore(state);

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setSubTab('diag')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'diag' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            提分诊断与 ROI 排序
          </button>
          <button
            type="button"
            onClick={() => setSubTab('syllabus')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'syllabus' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            全 {ALL_CHAPTERS.length} 章考纲与四川教材清单
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubjFilter('all')}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
              subjFilter === 'all'
                ? 'bg-cyan-50 text-cyan-800 border border-cyan-300'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            全部 6 科
          </button>
          {SUBJECT_ORDER.map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => setSubjFilter(sk)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                subjFilter === sk
                  ? 'bg-blue-50 text-blue-800 border border-blue-300'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              {SUBJECTS[sk].name}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'diag' ? (
        <div className="space-y-6">
          {/* Score Matrix & Raw vs Graded note */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  六科基线 · 阶段计划 {stageSum} 分 · 总计划 {tgtSum} 分拆解（可微调）
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  当前总分 <b className="font-mono-num text-slate-900">{baseSum}</b> → 阶段计划{' '}
                  <b className="font-mono-num text-amber-700">{stageSum}</b> → 总计划{' '}
                  <b className="font-mono-num text-blue-700">{tgtSum}</b>（总冲刺空间{' '}
                  <b className="font-mono-num text-red-600">+{Math.max(0, tgtSum - baseSum)}</b> 分）。
                  先确保阶段 600 底座稳固，再按第 81–98 讲（18 大 750 进阶专题）攻克压轴清零满分 750。
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SUBJECT_ORDER.map((sk) => {
                const sub = SUBJECTS[sk];
                const ink = SUBJECT_INK[sk];
                const cur = state.base[sk];
                const stg = (state.stageTarget || STAGE_TARGET_600)[sk];
                const tgt = state.target[sk];
                const stageGap = Math.max(0, stg - cur);
                const fullGap = Math.max(0, tgt - cur);
                return (
                  <div
                    key={sk}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold" style={{ color: ink }}>
                        {sub.name}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {sub.kind === 'raw' ? '原始分' : '等级赋分'} · 满分 {sub.full}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <label className="text-slate-600 font-medium">
                        当前分
                        <input
                          type="number"
                          min={0}
                          max={sub.full}
                          value={cur}
                          onChange={(e) =>
                            onUpdateScores('base', sk, clamp(Number(e.target.value) || 0, 0, sub.full))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono-num font-bold text-slate-900"
                        />
                      </label>
                      <label className="text-slate-600 font-medium">
                        阶段计划
                        <input
                          type="number"
                          min={0}
                          max={sub.full}
                          value={stg}
                          onChange={(e) =>
                            onUpdateScores('stageTarget', sk, clamp(Number(e.target.value) || 0, 0, sub.full))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono-num font-bold text-amber-700"
                        />
                      </label>
                      <label className="text-slate-600 font-medium">
                        总计划
                        <input
                          type="number"
                          min={0}
                          max={sub.full}
                          value={tgt}
                          onChange={(e) =>
                            onUpdateScores('target', sk, clamp(Number(e.target.value) || 0, 0, sub.full))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono-num font-bold text-blue-700"
                        />
                      </label>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      阶段缺口 <b className="font-mono-num text-amber-700">+{stageGap}</b> · 满分缺口{' '}
                      <b className="font-mono-num text-slate-900">+{fullGap}</b> 分
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Error Trap Profile + ROI Table */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">八大错因诊断画像</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  自测或专项特训做错后自动统计，精准定位你是概念糊、跳步还是审题漏限定词
                </p>
              </div>
              {trapList.total === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  暂无错因记录。去讲义自测或「真题与靶向特训」做题，错题会自动在此生成错因分布与纠偏处方。
                </p>
              ) : (
                <div className="space-y-3">
                  {trapList.rows.map((r) => {
                    const pct = Math.round((r.count / trapList.total) * 100);
                    return (
                      <div key={r.trap} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-slate-900">{r.trap}</span>
                          <span className="font-mono-num text-slate-600">
                            {r.count} 次 · {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: pct > 30 ? '#dc2626' : pct > 15 ? '#d97706' : '#2563eb',
                            }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500">{TRAP_ADVICE[r.trap]}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  章节投入产出比（ROI）排行
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  ROI = 真题考频^1.5 × (1 − 当前掌握度) × 科目目标分差系数 ÷ 预计耗时（先打指数最高的）
                </p>
              </div>

              <div className="max-h-[420px] overflow-y-auto pr-1 space-y-2">
                {ranked.slice(0, 24).map((item, idx) => {
                  const sub = SUBJECTS[item.chapter.subj];
                  const ink = SUBJECT_INK[item.chapter.subj];
                  const lid = CHAP_TO_LESSON[item.chapter.id];
                  return (
                    <div
                      key={item.chapter.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="font-mono-num font-bold text-slate-500 w-5">
                          {idx + 1}
                        </span>
                        <span
                          className="shrink-0 font-bold"
                          style={{ color: ink }}
                        >
                          {sub.short}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-slate-900">
                            {item.chapter.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            考频权 {item.chapter.w} · 耗时 {item.chapter.h}h · 掌握{' '}
                            {Math.round(item.mastery * 100)}%
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-mono-num font-bold text-cyan-700">
                          ROI {item.idx.toFixed(1)}
                        </span>
                        {lid && LESSON_MAP[lid] && (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(lid)}
                            className="font-semibold text-blue-700 hover:underline cursor-pointer"
                          >
                            去听第 {LESSON_MAP[lid].no} 讲 →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Syllabus + Textbook + Labs Checklist */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-xs">
            <span className="text-slate-600">
              点击每条考点左侧状态标签切换：<b className="text-slate-500">未掌握</b> →{' '}
              <b className="text-amber-700">模糊</b> → <b className="text-emerald-700">已掌握</b>（实时折算到 {tgtSum} 分总计划推进度）
            </span>
            <button
              type="button"
              onClick={() => setWeakOnly((v) => !v)}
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
            {filteredChapters.map((ch) => {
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
                        <span className="text-sm font-bold text-slate-900">{ch.name}</span>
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

                  {/* Textbook sections, labs, homework */}
                  {tb && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs space-y-1">
                      {tb.sections && tb.sections.length > 0 && (
                        <div className="text-slate-700">教材节次：{tb.sections.join(' ／ ')}</div>
                      )}
                      {tb.labs && tb.labs.length > 0 && (
                        <div className="text-cyan-800 font-medium flex items-start gap-1.5">
                          <FlaskConical className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          <span>实验：{tb.labs.join('；')}</span>
                        </div>
                      )}
                      {tb.hw && <div className="text-amber-800 font-medium">必做课后题：{tb.hw}</div>}
                    </div>
                  )}

                  {/* Interactive mastery checklist points */}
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
                            className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${dotColor}`}
                          >
                            {label}
                          </span>
                          <span className={`leading-relaxed ${val === 2 ? 'text-slate-400 line-through' : 'text-slate-800 font-medium'}`}>
                            {pt}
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
      )}
    </div>
  );
};
