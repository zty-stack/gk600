import React, { useState } from 'react';
import { BookOpen, Filter, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { SUBJECTS, SUBJECT_INK, SUBJECT_ORDER } from '../../data/meta';
import { getKcNode, resolveKcId } from '../../data/kcGraph';
import {
  CausalBranchId,
  CausalRootId,
  FsrsRating,
  MistakeRecord,
  SubjectKey,
  TRAP_ADVICE,
  TrapType,
} from '../../types/workbench';
import {
  CAUSAL_BRANCH_META,
  CAUSAL_ROOT_CATALOG,
  CAUSAL_ROOT_MAP,
  inferCausalRootFromMistake,
} from '../../utils/errorImmunityEngine';
import { previewFsrsIntervals } from '../../utils/fsrsEngine';
import { SciText } from '../../utils/sciText';

export type SubjectFilter = 'all' | 'science' | SubjectKey;
export type SourceCategory = 'all' | 'lesson' | 'drill' | 'exam' | 'manual';
export type StatusFilter = 'all' | 'due' | 'pending' | 'mastered';

const SUBJECT_FILTER_ORDER: SubjectKey[] = ['phy', 'chem', 'bio', 'chinese', 'math', 'english'];

const BRANCH_ACCENT_COLOR: Record<CausalBranchId, string> = {
  knowledge: '#4338ca',
  reading: '#b45309',
  calculation: '#be123c',
  expression: '#7e22ce',
  time: '#0e7490',
  mindset: '#047857',
};

const SOURCE_LABELS: Record<Exclude<SourceCategory, 'all'>, string> = {
  lesson: '讲义自测',
  drill: '专项特训',
  exam: '真题/模考',
  manual: '纸质录入',
};

export function classifyMistakeSource(source: string): Exclude<SourceCategory, 'all'> {
  if (source.includes('讲自测') || /第\s*\d+\s*讲/.test(source)) return 'lesson';
  if (source.includes('特训') || source.includes('变式')) return 'drill';
  if (
    source.includes('真题') ||
    source.includes('一诊') ||
    source.includes('二诊') ||
    source.includes('三诊') ||
    source.includes('联考') ||
    source.includes('模考')
  ) {
    return 'exam';
  }
  return 'manual';
}

interface MistakesPipelinePanelProps {
  today: string;
  targetRetention: number;
  subjFilter: SubjectFilter;
  trapFilter: string;
  causalFilter: CausalRootId | 'all';
  sourceFilter: SourceCategory;
  statusFilter: StatusFilter;
  trapOptions: string[];
  mistakeCounts: {
    total: number;
    science: number;
    bySubj: Record<SubjectKey, number>;
    byTrap: Record<string, number>;
    bySource: Record<Exclude<SourceCategory, 'all'>, number>;
    due: number;
    pending: number;
    mastered: number;
  };
  filteredWrongs: MistakeRecord[];
  hasActiveMistakeFilter: boolean;
  onSelectSubjFilter: (next: SubjectFilter) => void;
  onSetTrapFilter: (next: string) => void;
  onSetCausalFilter: (next: CausalRootId | 'all') => void;
  onSetSourceFilter: (next: SourceCategory) => void;
  onSetStatusFilter: (next: StatusFilter) => void;
  onResetFilters: () => void;
  onReviewMistake: (id: string, masteredOrRating: boolean | FsrsRating, selfConfirmed?: boolean) => void;
  onDeleteMistake: (id: string) => void;
  onAddManualMistake: (payload: {
    subj: SubjectKey;
    source: string;
    q: string;
    correctChoice: string;
    why: string;
    trap: string;
  }) => void;
  onReassignMistakeCausalRoot: (mistakeId: string, rootId: CausalRootId) => void;
  onOpenLesson?: (lessonId: string | null) => void;
}

export const MistakesPipelinePanel: React.FC<MistakesPipelinePanelProps> = ({
  today,
  targetRetention,
  subjFilter,
  trapFilter,
  causalFilter,
  sourceFilter,
  statusFilter,
  trapOptions,
  mistakeCounts,
  filteredWrongs,
  hasActiveMistakeFilter,
  onSelectSubjFilter,
  onSetTrapFilter,
  onSetCausalFilter,
  onSetSourceFilter,
  onSetStatusFilter,
  onResetFilters,
  onReviewMistake,
  onDeleteMistake,
  onAddManualMistake,
  onReassignMistakeCausalRoot,
  onOpenLesson,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [mSubj, setMSubj] = useState<SubjectKey>('phy');
  const [mSource, setMSource] = useState('');
  const [mQ, setMQ] = useState('');
  const [mAns, setMAns] = useState('');
  const [mWhy, setMWhy] = useState('');
  const [mTrap, setMTrap] = useState<TrapType>('概念混淆');
  const [selfConfirmedMap, setSelfConfirmedMap] = useState<Record<string, boolean>>({});

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mQ.trim() || !mAns.trim()) return;
    onAddManualMistake({
      subj: mSubj,
      source: mSource.trim() || '日常纸质刷题录入',
      q: mQ.trim(),
      correctChoice: mAns.trim(),
      why: mWhy.trim() || '按对应讲义主干重推一遍',
      trap: mTrap,
    });
    setMQ('');
    setMAns('');
    setMWhy('');
    setMSource('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
              <Filter className="h-3.5 w-3.5 text-blue-600" />
              <span>错题分类过滤器</span>
            </span>
            <span className="font-mono-num text-slate-500">
              当前匹配 <b className="text-slate-900">{filteredWrongs.length}</b> / {mistakeCounts.total} 题
              {mistakeCounts.due > 0 && (
                <span className="ml-1.5 text-amber-700 font-semibold">
                  （今日到期 {mistakeCounts.due} 题）
                </span>
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveMistakeFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                <span>重置筛选</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>录入纸质刷题错题</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
          <span className="text-[11px] font-semibold text-slate-500 mr-1">按学科：</span>
          <button
            type="button"
            onClick={() => onSelectSubjFilter('all')}
            className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
              subjFilter === 'all'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
            }`}
          >
            全部学科 <span className="font-mono-num opacity-75">({mistakeCounts.total})</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectSubjFilter('science')}
            className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
              subjFilter === 'science'
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-indigo-200 bg-indigo-50/70 text-indigo-800 hover:bg-indigo-100/70'
            }`}
          >
            物化生 <span className="font-mono-num opacity-80">({mistakeCounts.science})</span>
          </button>
          {SUBJECT_FILTER_ORDER.map((sk) => {
            const cnt = mistakeCounts.bySubj[sk] || 0;
            const active = subjFilter === sk;
            return (
              <button
                key={sk}
                type="button"
                onClick={() => onSelectSubjFilter(sk)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-xs shrink-0"
                  style={{ backgroundColor: SUBJECT_INK[sk] }}
                  aria-hidden="true"
                />
                <span>{SUBJECTS[sk].name}</span>
                <span className="font-mono-num text-[11px] text-slate-500">({cnt})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
          <span className="text-[11px] font-semibold text-slate-500 mr-1">错题类型：</span>
          <button
            type="button"
            onClick={() => onSetTrapFilter('all')}
            className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
              trapFilter === 'all'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
            }`}
          >
            全部类型 <span className="font-mono-num opacity-75">({mistakeCounts.total})</span>
          </button>
          {trapOptions.map((t) => {
            const cnt = mistakeCounts.byTrap[t] || 0;
            const active = trapFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => onSetTrapFilter(active ? 'all' : t)}
                className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-red-500 bg-red-50 text-red-800'
                    : cnt > 0
                    ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    : 'border-slate-100 bg-slate-50/70 text-slate-400 hover:text-slate-600'
                }`}
              >
                {t}
                {cnt > 0 && <span className="ml-1 font-mono-num text-[11px] opacity-80">({cnt})</span>}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">题目来源：</span>
            {(
              [
                { k: 'all', label: '全部来源', cnt: mistakeCounts.total },
                { k: 'lesson', label: SOURCE_LABELS.lesson, cnt: mistakeCounts.bySource.lesson },
                { k: 'drill', label: SOURCE_LABELS.drill, cnt: mistakeCounts.bySource.drill },
                { k: 'exam', label: SOURCE_LABELS.exam, cnt: mistakeCounts.bySource.exam },
                { k: 'manual', label: SOURCE_LABELS.manual, cnt: mistakeCounts.bySource.manual },
              ] as const
            ).map((item) => (
              <button
                key={item.k}
                type="button"
                onClick={() => onSetSourceFilter(item.k)}
                className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  sourceFilter === item.k
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label} <span className="font-mono-num opacity-75">({item.cnt})</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">复习状态：</span>
            {(
              [
                { k: 'all', label: '全部', cnt: mistakeCounts.total },
                { k: 'due', label: '今日到期', cnt: mistakeCounts.due },
                { k: 'pending', label: '待消灭', cnt: mistakeCounts.pending },
                { k: 'mastered', label: '已吃透', cnt: mistakeCounts.mastered },
              ] as const
            ).map((st) => (
              <button
                key={st.k}
                type="button"
                onClick={() => onSetStatusFilter(st.k)}
                className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  statusFilter === st.k
                    ? st.k === 'due'
                      ? 'border-amber-500 bg-amber-50 text-amber-900'
                      : st.k === 'mastered'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-slate-800 bg-slate-800 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st.label} <span className="font-mono-num opacity-75">({st.cnt})</span>
              </button>
            ))}
          </div>
        </div>

        {causalFilter !== 'all' && CAUSAL_ROOT_MAP[causalFilter] && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs text-blue-950 flex items-center justify-between gap-2">
            <span>
              <b>当前按因果根因筛选：</b>
              {CAUSAL_BRANCH_META[CAUSAL_ROOT_MAP[causalFilter].branchId].label} →{' '}
              {CAUSAL_ROOT_MAP[causalFilter].title}（{CAUSAL_ROOT_MAP[causalFilter].blockerProtocol}）
            </span>
            <button
              type="button"
              onClick={() => onSetCausalFilter('all')}
              className="shrink-0 font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              清除根因筛选
            </button>
          </div>
        )}

        {trapFilter !== 'all' && TRAP_ADVICE[trapFilter as TrapType] && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
            <b>{trapFilter} · 针对性纠偏建议：</b>
            <SciText text={TRAP_ADVICE[trapFilter as TrapType]} />
          </div>
        )}
      </div>

      {showAddForm && (
        <form
          onSubmit={handleManualSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium text-slate-600">
              科目
              <select
                value={mSubj}
                onChange={(e) => setMSubj(e.target.value as SubjectKey)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                {SUBJECT_ORDER.map((sk) => (
                  <option key={sk} value={sk}>
                    {SUBJECTS[sk].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              核心错因
              <select
                value={mTrap}
                onChange={(e) => setMTrap(e.target.value as TrapType)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                {(Object.keys(TRAP_ADVICE) as TrapType[]).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              来源（教材/套卷/题号）
              <input
                type="text"
                value={mSource}
                onChange={(e) => setMSource(e.target.value)}
                placeholder="例：教科版必修一P42 第3题"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              />
            </label>
          </div>
          <textarea
            rows={2}
            required
            value={mQ}
            onChange={(e) => setMQ(e.target.value)}
            placeholder="题干或卡壳的关键条件..."
            className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={mAns}
              onChange={(e) => setMAns(e.target.value)}
              placeholder="正确结论 / 正确选项..."
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
            />
            <input
              type="text"
              value={mWhy}
              onChange={(e) => setMWhy(e.target.value)}
              placeholder="为什么当时写错？下次第一眼看什么？"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
          >
            加入 FSRS 错题回炉队列
          </button>
        </form>
      )}

      {filteredWrongs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 shadow-xs space-y-2.5">
          {mistakeCounts.total > 0 && hasActiveMistakeFilter ? (
            <>
              <p className="font-semibold text-slate-700">当前筛选条件下暂无匹配的错题</p>
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>查看全部 {mistakeCounts.total} 道错题</span>
              </button>
            </>
          ) : (
            <p>当前筛选下没有错题。在讲义自测或「真题与模考」中答错的题目会自动进入这里。</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredWrongs.map((w) => {
            const sub = SUBJECTS[w.subj];
            const ink = SUBJECT_INK[w.subj];
            const isDue = !w.mastered && w.nextReviewAt <= today;
            const srcCat = classifyMistakeSource(w.source);
            const causalRootId = inferCausalRootFromMistake(w);
            const causalDef = CAUSAL_ROOT_MAP[causalRootId];
            const resolvedKcId =
              w.kcId || resolveKcId({ subj: w.subj, chapId: w.chapId, lessonId: w.lessonId });
            const kcNode = getKcNode(resolvedKcId);
            const intervals = previewFsrsIntervals(w.fsrs, today, targetRetention);
            const selfConfirmed = selfConfirmedMap[w.id] ?? true;

            return (
              <div
                key={w.id}
                className={`rounded-xl border p-4 shadow-xs space-y-2.5 ${
                  w.mastered
                    ? 'border-emerald-200 bg-emerald-50/40 opacity-80'
                    : isDue
                    ? 'border-amber-300 bg-amber-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectSubjFilter(w.subj)}
                      className="font-bold hover:underline cursor-pointer"
                      style={{ color: ink }}
                      title={`仅看${sub.name}错题`}
                    >
                      {sub.name}
                    </button>
                    <span
                      className="font-mono-num text-[11px] font-semibold text-blue-700"
                      title={kcNode ? `${kcNode.title} · ${kcNode.textbookPages}` : undefined}
                    >
                      {resolvedKcId}
                      {kcNode ? ` (${kcNode.textbookPages})` : ''}
                    </span>
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      {SOURCE_LABELS[srcCat]}
                    </span>
                    <span className="text-slate-600">
                      · <SciText text={w.source} />
                    </span>
                    <button
                      type="button"
                      onClick={() => onSetTrapFilter(trapFilter === w.trap ? 'all' : w.trap)}
                      className="rounded bg-red-50 border border-red-200 px-1.5 py-0.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      {w.trap}
                    </button>
                    <select
                      aria-label="修改因果树根因归属"
                      value={causalRootId}
                      onChange={(e) =>
                        onReassignMistakeCausalRoot(w.id, e.target.value as CausalRootId)
                      }
                      className="rounded border border-slate-200 bg-[#F8F6F1] px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      {CAUSAL_ROOT_CATALOG.map((d) => (
                        <option key={d.id} value={d.id}>
                          {CAUSAL_BRANCH_META[d.branchId].label} → {d.shortTag}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onSetCausalFilter(causalRootId)}
                      className="text-[11px] font-semibold hover:underline cursor-pointer"
                      style={{ color: BRANCH_ACCENT_COLOR[causalDef.branchId] }}
                    >
                      只看同根因
                    </button>
                  </div>
                  <span className="font-mono-num text-[11px] text-slate-500">
                    {w.mastered ? '已彻底消灭' : `下次复习：${w.nextReviewAt}（已过 ${w.reviewCount} 轮）`}
                  </span>
                </div>

                <SciText as="p" className="text-sm font-medium text-slate-900 leading-relaxed" text={w.q} />
                {w.myChoice && (
                  <p className="text-xs text-red-700">
                    误选：<SciText text={w.myChoice} />
                  </p>
                )}
                <p className="text-xs font-semibold text-emerald-700">
                  正解：<SciText text={w.correctChoice} />
                </p>
                <SciText as="p" className="text-xs text-slate-600 leading-relaxed" text={w.why} />

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  {!w.mastered ? (
                    <>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 mr-1 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={selfConfirmed}
                          onChange={(e) =>
                            setSelfConfirmedMap((prev) => ({ ...prev, [w.id]: e.target.checked }))
                          }
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>已独立重做并口述清晰</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => onReviewMistake(w.id, 1)}
                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer whitespace-nowrap"
                      >
                        1·重来 (0d)
                      </button>
                      <button
                        type="button"
                        onClick={() => onReviewMistake(w.id, 2)}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                      >
                        2·困难 (+{intervals[2].days}d)
                      </button>
                      <button
                        type="button"
                        onClick={() => onReviewMistake(w.id, 3, selfConfirmed)}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                      >
                        3·记住 (+{intervals[3].days}d)
                      </button>
                      <button
                        type="button"
                        onClick={() => onReviewMistake(w.id, 4, true)}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                      >
                        4·彻底掌握 (+{intervals[4].days}d)
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700">已闭环消灭</span>
                  )}
                  {w.lessonId && onOpenLesson && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(w.lessonId!)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-blue-700" />
                      <span>回原讲重推</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteMistake(w.id)}
                    className="ml-auto p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    aria-label="删除错题"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
