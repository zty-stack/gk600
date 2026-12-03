import React, { useMemo, useState } from 'react';
import { Check, Layers, Plus, RotateCw, Trash2 } from 'lucide-react';
import {
  ALL_CARDS,
  ALL_CHAPTERS,
  CHAPTER_MAP,
  SUBJECTS,
  SUBJECT_INK,
  SUBJECT_ORDER,
  todayIso,
} from '../data/curriculum';
import { SubjectKey, TRAP_ADVICE, TrapType, WorkbenchState } from '../types/workbench';

interface CardsMistakesViewProps {
  state: WorkbenchState;
  onGradeCard: (cardIdx: number, grade: 0 | 1 | 2) => void;
  onReviewMistake: (id: string, mastered: boolean) => void;
  onDeleteMistake: (id: string) => void;
  onAddManualMistake: (payload: {
    subj: SubjectKey;
    source: string;
    q: string;
    correctChoice: string;
    why: string;
    trap: string;
  }) => void;
}

export const CardsMistakesView: React.FC<CardsMistakesViewProps> = ({
  state,
  onGradeCard,
  onReviewMistake,
  onDeleteMistake,
  onAddManualMistake,
}) => {
  const [tab, setTab] = useState<'cards' | 'mistakes'>('cards');
  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>('all');
  const [dueOnly, setDueOnly] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [cursor, setCursor] = useState(0);

  // Mistakes filters & manual add
  const [trapFilter, setTrapFilter] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [mSubj, setMSubj] = useState<SubjectKey>('phy');
  const [mSource, setMSource] = useState('');
  const [mQ, setMQ] = useState('');
  const [mAns, setMAns] = useState('');
  const [mWhy, setMWhy] = useState('');
  const [mTrap, setMTrap] = useState<TrapType>('概念混淆');

  const today = todayIso();

  const cardQueue = useMemo(() => {
    return ALL_CARDS.map((card, idx) => ({ card, idx }))
      .filter(({ card, idx }) => {
        if (subjFilter !== 'all' && card.s !== subjFilter) return false;
        if (!dueOnly) return true;
        const st = state.cardState[String(idx)];
        return !st || st.due <= today;
      });
  }, [subjFilter, dueOnly, state.cardState, today]);

  const activeEntry = cardQueue.length ? cardQueue[cursor % cardQueue.length] : null;

  const filteredWrongs = useMemo(() => {
    return state.wrongs.filter((w) => {
      if (subjFilter !== 'all' && w.subj !== subjFilter) return false;
      if (trapFilter !== 'all' && w.trap !== trapFilter) return false;
      return true;
    });
  }, [state.wrongs, subjFilter, trapFilter]);

  const handleGrade = (grade: 0 | 1 | 2) => {
    if (!activeEntry) return;
    onGradeCard(activeEntry.idx, grade);
    setFlipped(false);
    setCursor((c) => (dueOnly ? 0 : c + 1));
  };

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setTab('cards')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'cards' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            记忆卡片 · 全 {ALL_CHAPTERS.length} 章 ({ALL_CARDS.length} 张)
          </button>
          <button
            type="button"
            onClick={() => setTab('mistakes')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'mistakes' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            艾宾浩斯错题回炉 ({state.wrongs.filter((w) => !w.mastered).length} 待消)
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSubjFilter('all');
              setCursor(0);
              setFlipped(false);
            }}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
              subjFilter === 'all'
                ? 'bg-cyan-50 text-cyan-800 border border-cyan-300'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            全科
          </button>
          {SUBJECT_ORDER.map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => {
                setSubjFilter(sk);
                setCursor(0);
                setFlipped(false);
              }}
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

      {tab === 'cards' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-xs">
            <span className="text-slate-600 flex items-center gap-2">
              <Layers className="h-4 w-4 text-cyan-700" />
              当前队列：<b className="font-mono-num text-slate-900">{cardQueue.length}</b> 张卡片
              （含 600 分基座与 750 满分进阶，实现 {ALL_CHAPTERS.length}/{ALL_CHAPTERS.length} 章 100% 覆盖）
            </span>
            <button
              type="button"
              onClick={() => {
                setDueOnly((v) => !v);
                setCursor(0);
                setFlipped(false);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {dueOnly ? '仅看今日到期（点击看全部）' : '查看全部卡片（点击仅看今日到期）'}
            </button>
          </div>

          {activeEntry ? (
            <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold" style={{ color: SUBJECT_INK[activeEntry.card.s] }}>
                  {SUBJECTS[activeEntry.card.s].name} ·{' '}
                  {CHAPTER_MAP[activeEntry.card.c]?.name.replace(/^[^·]*·\s*/, '') || activeEntry.card.c}
                </span>
                <span className="font-mono-num font-medium text-slate-500">
                  {(cursor % cardQueue.length) + 1} / {cardQueue.length}
                </span>
              </div>

              <div className="min-h-[140px] flex flex-col justify-center space-y-4">
                <p className="text-base sm:text-lg font-bold leading-relaxed text-slate-900">
                  {activeEntry.card.q}
                </p>
                {flipped && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-sm leading-relaxed text-slate-800">
                    {activeEntry.card.a}
                  </div>
                )}
              </div>

              {!flipped ? (
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <RotateCw className="h-4 w-4" />
                  <span>先在脑中默念答案，点击核对</span>
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleGrade(0)}
                    className="rounded-xl border border-red-300 bg-red-50 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    忘了（今天重来）
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrade(1)}
                    className="rounded-xl border border-amber-300 bg-amber-50 py-2.5 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                  >
                    模糊（1 天后）
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrade(2)}
                    className="rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                  >
                    秒答（间隔拉长）
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-2">
              <p className="text-sm font-bold text-emerald-700">当前筛选的到期记忆卡已全部过完</p>
              <p className="text-xs text-slate-500">可以切换查看全部卡片，或去做专项特训。</p>
            </div>
          )}
        </div>
      ) : (
        /* Ebbinghaus Mistake Book */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-slate-600">按错因筛选：</span>
              <select
                value={trapFilter}
                onChange={(e) => setTrapFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="all">全部错因</option>
                {(Object.keys(TRAP_ADVICE) as TrapType[]).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>录入纸质刷题错题</span>
            </button>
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
                加入艾宾浩斯回炉队列
              </button>
            </form>
          )}

          {filteredWrongs.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 shadow-xs">
              当前筛选下没有错题。在讲义自测或「真题与靶向特训」中答错的题目会自动进入这里。
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWrongs.map((w) => {
                const sub = SUBJECTS[w.subj];
                const ink = SUBJECT_INK[w.subj];
                const isDue = !w.mastered && w.nextReviewAt <= today;
                return (
                  <div
                    key={w.id}
                    className={`rounded-xl border p-4 shadow-xs space-y-2.5 ${
                      w.mastered
                        ? 'border-emerald-200 bg-emerald-50/40 opacity-75'
                        : isDue
                        ? 'border-amber-300 bg-amber-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold" style={{ color: ink }}>
                          {sub.name}
                        </span>
                        <span className="text-slate-600">· {w.source}</span>
                        <span className="rounded bg-red-50 border border-red-200 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">
                          {w.trap}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] text-slate-500">
                        {w.mastered ? '已彻底消灭' : `下次复习：${w.nextReviewAt}（已过 ${w.reviewCount} 轮）`}
                      </span>
                    </div>

                    <p className="text-sm font-medium text-slate-900 leading-relaxed">{w.q}</p>
                    {w.myChoice && (
                      <p className="text-xs text-red-700">误选：{w.myChoice}</p>
                    )}
                    <p className="text-xs font-semibold text-emerald-700">正解：{w.correctChoice}</p>
                    <p className="text-xs text-slate-600 leading-relaxed">{w.why}</p>

                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      {!w.mastered ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onReviewMistake(w.id, false)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>今天重做过了（推至下一轮）</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onReviewMistake(w.id, true)}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          >
                            彻底吃透标绿
                          </button>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700">已闭环消灭</span>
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
      )}
    </div>
  );
};
