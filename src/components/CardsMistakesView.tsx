import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Check,
  Filter,
  GitCompare,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ALL_CARDS,
  ALL_CHAPTERS,
  CHAPTER_MAP,
  SUBJECTS,
  SUBJECT_INK,
  SUBJECT_ORDER,
  todayIso,
} from '../data/curriculum';
import {
  FsrsRating,
  MistakeRecord,
  SubjectKey,
  TRAP_ADVICE,
  TrapType,
  WorkbenchState,
} from '../types/workbench';
import {
  ScheduleStrategy,
  buildScientificCardSchedule,
  buildVariantCheckForCard,
  computeRetrievability,
  evaluateActiveRetrieval,
  getCardMetrics,
  previewFsrsIntervals,
} from '../utils/fsrsEngine';
import {
  CAUSAL_BRANCH_META,
  CAUSAL_ROOT_DEFS,
  CAUSAL_ROOT_MAP,
  computeErrorImmunitySnapshot,
  inferCausalRootFromMistake,
} from '../utils/errorImmunityEngine';
import { CausalRootId } from '../types/workbench';
import { getKcNode, resolveKcId } from '../data/kcGraph';
import { SciText } from '../utils/sciText';
import { ErrorImmunityPanel } from './ErrorImmunityPanel';

type SubjectFilter = 'all' | 'science' | SubjectKey;
type SourceCategory = 'all' | 'lesson' | 'drill' | 'exam' | 'manual';
type StatusFilter = 'all' | 'due' | 'pending' | 'mastered';

const SCIENCE_SUBJECTS: SubjectKey[] = ['phy', 'chem', 'bio'];
const SUBJECT_FILTER_ORDER: SubjectKey[] = ['phy', 'chem', 'bio', 'chinese', 'math', 'english'];

const SOURCE_LABELS: Record<Exclude<SourceCategory, 'all'>, string> = {
  lesson: '讲义自测',
  drill: '专项特训',
  exam: '真题/模考',
  manual: '纸质录入',
};

const STRATEGY_META: Record<
  ScheduleStrategy,
  { label: string; desc: string }
> = {
  interleaved: {
    label: '科学交错调度',
    desc: 'FSRS 到期急迫度优先 + 跨学科/跨章穿插，防机械顺背幻觉',
  },
  interference: {
    label: '易混干扰隔离',
    desc: '优先抽出物理/化学/生物/数学高混淆双胞胎成对辨析',
  },
  blocked: {
    label: '按章顺序',
    desc: '按教材章节从前到后依次推进记忆卡',
  },
};

function matchesSubjectFilter(subj: SubjectKey, filter: SubjectFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'science') return SCIENCE_SUBJECTS.includes(subj);
  return subj === filter;
}

function classifyMistakeSource(source: string): Exclude<SourceCategory, 'all'> {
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

const FsrsCurveMiniChart: React.FC<{
  curStability: number;
  goodStability: number;
}> = ({ curStability, goodStability }) => {
  const width = 320;
  const height = 96;
  const padL = 26;
  const padR = 10;
  const padT = 10;
  const padB = 18;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const days = [0, 2, 5, 8, 12, 16, 20, 25];
  const toX = (d: number) => padL + (d / 25) * innerW;
  const toY = (r: number) => padT + (1 - r) * innerH;

  const buildPath = (s: number) =>
    days
      .map((d, idx) => {
        const r = computeRetrievability(d, s);
        return `${idx === 0 ? 'M' : 'L'}${toX(d).toFixed(1)},${toY(r).toFixed(1)}`;
      })
      .join(' ');

  const curPath = buildPath(curStability);
  const nextPath = buildPath(goodStability);
  const y90 = toY(0.9);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-24 overflow-visible"
      role="img"
      aria-label="FSRS 遗忘衰减与强化对比曲线"
    >
      <line
        x1={padL}
        y1={y90}
        x2={width - padR}
        y2={y90}
        stroke="#dc2626"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <text x={padL - 3} y={y90 + 3} fontSize="8" fill="#dc2626" textAnchor="end">
        90%
      </text>
      <line
        x1={padL}
        y1={padT + innerH}
        x2={width - padR}
        y2={padT + innerH}
        stroke="#e2e8f0"
        strokeWidth="1"
      />
      <path d={curPath} fill="none" stroke="#94a3b8" strokeWidth="1.6" strokeDasharray="4 2" />
      <path d={nextPath} fill="none" stroke="#1d4ed8" strokeWidth="2.2" />
      {[0, 5, 10, 15, 20, 25].map((d) => (
        <text
          key={d}
          x={toX(d)}
          y={height - 4}
          fontSize="8"
          fill="#64748b"
          textAnchor="middle"
        >
          {d}d
        </text>
      ))}
    </svg>
  );
};

interface CardsMistakesViewProps {
  state: WorkbenchState;
  initialSubTab?: 'cards' | 'mistakes' | 'immunity';
  onGradeCard: (cardIdx: number, rating: FsrsRating, retrievalPct?: number) => void;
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
  onRecordImmunityCheck: (rootId: CausalRootId) => void;
  onReassignMistakeCausalRoot: (mistakeId: string, rootId: CausalRootId) => void;
  onOpenStrategyEngine?: () => void;
}

export const CardsMistakesView: React.FC<CardsMistakesViewProps> = ({
  state,
  initialSubTab,
  onGradeCard,
  onReviewMistake,
  onDeleteMistake,
  onAddManualMistake,
  onRecordImmunityCheck,
  onReassignMistakeCausalRoot,
  onOpenStrategyEngine,
}) => {
  const [tab, setTab] = useState<'cards' | 'mistakes' | 'immunity'>(initialSubTab || 'cards');
  const [subjFilter, setSubjFilter] = useState<SubjectFilter>('all');
  const [dueOnly, setDueOnly] = useState(true);
  const [strategy, setStrategy] = useState<ScheduleStrategy>('interleaved');
  const [flipped, setFlipped] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  // Active Retrieval state before flipping + Post-review 1-question variant verification
  const [recallInput, setRecallInput] = useState('');
  const [recallEval, setRecallEval] = useState<ReturnType<typeof evaluateActiveRetrieval> | null>(
    null
  );
  const [variantPick, setVariantPick] = useState<number | null>(null);

  // Mistakes filters & manual add
  const [trapFilter, setTrapFilter] = useState<string>('all');
  const [causalFilter, setCausalFilter] = useState<CausalRootId | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<SourceCategory>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [mSubj, setMSubj] = useState<SubjectKey>('phy');
  const [mSource, setMSource] = useState('');
  const [mQ, setMQ] = useState('');
  const [mAns, setMAns] = useState('');
  const [mWhy, setMWhy] = useState('');
  const [mTrap, setMTrap] = useState<TrapType>('概念混淆');

  const today = todayIso();

  React.useEffect(() => {
    if (initialSubTab) setTab(initialSubTab);
  }, [initialSubTab]);

  const immunitySnapshot = useMemo(() => computeErrorImmunitySnapshot(state), [state]);

  const fsrsGlobalStats = useMemo(() => {
    let reviewed = 0;
    let dueCount = 0;
    let sumR = 0;
    let sumS = 0;
    ALL_CARDS.forEach((_, idx) => {
      const m = getCardMetrics(state.cardState[String(idx)], today);
      if (m.isDue) dueCount += 1;
      if (state.cardState[String(idx)]) {
        reviewed += 1;
        sumR += m.retrievabilityPct;
        sumS += m.stability;
      }
    });
    return {
      reviewed,
      dueCount,
      avgR: reviewed ? Math.round(sumR / reviewed) : 0,
      avgS: reviewed ? (sumS / reviewed).toFixed(1) : '0.0',
    };
  }, [state.cardState, today]);

  const filteredBaseCards = useMemo(() => {
    return ALL_CARDS.map((card, idx) => ({ card, idx })).filter(({ card, idx }) => {
      if (!matchesSubjectFilter(card.s, subjFilter)) return false;
      if (!dueOnly) return true;
      const st = state.cardState[String(idx)];
      return !st || st.due <= today;
    });
  }, [subjFilter, dueOnly, state.cardState, today]);

  const cardQueue = useMemo(
    () => buildScientificCardSchedule(state, filteredBaseCards, strategy, today),
    [state, filteredBaseCards, strategy, today]
  );

  const interferenceCount = useMemo(
    () => cardQueue.filter((e) => Boolean(e.interference)).length,
    [cardQueue]
  );

  const activeEntry = useMemo(() => {
    if (pinnedIdx !== null) {
      const hitInQueue = cardQueue.find((e) => e.idx === pinnedIdx);
      if (hitInQueue) return hitInQueue;
      const fallbackCard = ALL_CARDS[pinnedIdx];
      if (fallbackCard) {
        return buildScientificCardSchedule(
          state,
          [{ card: fallbackCard, idx: pinnedIdx }],
          'blocked',
          today
        )[0];
      }
    }
    return cardQueue.length ? cardQueue[cursor % cardQueue.length] : null;
  }, [pinnedIdx, cardQueue, cursor, state, today]);

  const targetRetention = state.engineConfig?.fsrsTargetRetention ?? 0.9;

  const intervalPreviews = useMemo(() => {
    if (!activeEntry) return null;
    return previewFsrsIntervals(
      state.cardState[String(activeEntry.idx)],
      today,
      targetRetention
    );
  }, [activeEntry, state.cardState, today, targetRetention]);

  const inlineVariant = useMemo(() => {
    if (!activeEntry) return null;
    return buildVariantCheckForCard(activeEntry.card, activeEntry.interference);
  }, [activeEntry]);

  const trapOptions = useMemo(() => {
    const base = Object.keys(TRAP_ADVICE);
    const extras: string[] = [];
    state.wrongs.forEach((w) => {
      if (w.trap && !base.includes(w.trap) && !extras.includes(w.trap)) {
        extras.push(w.trap);
      }
    });
    return [...base, ...extras];
  }, [state.wrongs]);

  const mistakeCounts = useMemo(() => {
    const bySubj: Record<SubjectKey, number> = {
      chinese: 0,
      math: 0,
      english: 0,
      phy: 0,
      chem: 0,
      bio: 0,
    };
    const byTrap: Record<string, number> = {};
    const bySource: Record<Exclude<SourceCategory, 'all'>, number> = {
      lesson: 0,
      drill: 0,
      exam: 0,
      manual: 0,
    };
    let science = 0;
    let due = 0;
    let pending = 0;
    let mastered = 0;

    state.wrongs.forEach((w: MistakeRecord) => {
      bySubj[w.subj] = (bySubj[w.subj] || 0) + 1;
      if (SCIENCE_SUBJECTS.includes(w.subj)) science += 1;
      byTrap[w.trap] = (byTrap[w.trap] || 0) + 1;
      const srcCat = classifyMistakeSource(w.source);
      bySource[srcCat] += 1;
      if (w.mastered) {
        mastered += 1;
      } else {
        pending += 1;
        if (w.nextReviewAt <= today) due += 1;
      }
    });

    return {
      total: state.wrongs.length,
      science,
      bySubj,
      byTrap,
      bySource,
      due,
      pending,
      mastered,
    };
  }, [state.wrongs, today]);

  const filteredWrongs = useMemo(() => {
    return state.wrongs.filter((w) => {
      if (!matchesSubjectFilter(w.subj, subjFilter)) return false;
      if (trapFilter !== 'all' && w.trap !== trapFilter) return false;
      if (causalFilter !== 'all' && inferCausalRootFromMistake(w) !== causalFilter) return false;
      if (sourceFilter !== 'all' && classifyMistakeSource(w.source) !== sourceFilter) return false;
      if (statusFilter === 'due' && (w.mastered || w.nextReviewAt > today)) return false;
      if (statusFilter === 'pending' && w.mastered) return false;
      if (statusFilter === 'mastered' && !w.mastered) return false;
      return true;
    });
  }, [state.wrongs, subjFilter, trapFilter, causalFilter, sourceFilter, statusFilter, today]);

  const hasActiveMistakeFilter =
    subjFilter !== 'all' ||
    trapFilter !== 'all' ||
    causalFilter !== 'all' ||
    sourceFilter !== 'all' ||
    statusFilter !== 'all';

  const resetMistakeFilters = () => {
    setSubjFilter('all');
    setTrapFilter('all');
    setCausalFilter('all');
    setSourceFilter('all');
    setStatusFilter('all');
  };

  const resetCardInteraction = () => {
    setFlipped(false);
    setRecallInput('');
    setRecallEval(null);
    setVariantPick(null);
  };

  const handleSelectSubjFilter = (next: SubjectFilter) => {
    setSubjFilter(next);
    setPinnedIdx(null);
    setCursor(0);
    resetCardInteraction();
  };

  const handleCheckActiveRetrieval = () => {
    if (!activeEntry) return;
    const res = evaluateActiveRetrieval(recallInput, activeEntry.card.a);
    setRecallEval(res);
    setFlipped(true);
  };

  const handleGrade = (rating: FsrsRating) => {
    if (!activeEntry) return;
    onGradeCard(activeEntry.idx, rating, recallEval?.scorePct);
    resetCardInteraction();
    if (pinnedIdx !== null) {
      setPinnedIdx(null);
    } else {
      setCursor((c) => (dueOnly && rating > 1 ? 0 : c + 1));
    }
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
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('cards')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            FSRS 科学调度卡 ({ALL_CARDS.length} 张)
          </button>
          <button
            type="button"
            onClick={() => setTab('immunity')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'immunity' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            错因免疫因果树 ({immunitySnapshot.activeRecurringNodesCount} 复发根因)
          </button>
          <button
            type="button"
            onClick={() => setTab('mistakes')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'mistakes' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            错题回炉流水线 ({mistakeCounts.pending} 待消)
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => handleSelectSubjFilter('all')}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
              subjFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            全科
          </button>
          <button
            type="button"
            onClick={() => handleSelectSubjFilter('science')}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
              subjFilter === 'science'
                ? 'bg-blue-700 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            物化生
          </button>
          {SUBJECT_ORDER.map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => handleSelectSubjFilter(sk)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                subjFilter === sk
                  ? 'bg-blue-50 text-blue-900 border border-blue-400'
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
          {/* FSRS Memory Overview + Scheduling Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2.5">
                <div className="text-[11px] font-medium text-slate-500">当前队列到期数</div>
                <div className="mt-1 text-lg font-bold font-mono-num text-slate-900">
                  {cardQueue.length}
                  <span className="ml-1 text-xs font-normal text-slate-500">
                    / {ALL_CARDS.length} 张
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2.5">
                <div className="text-[11px] font-medium text-slate-500">已建档平均可提取率 R</div>
                <div className="mt-1 text-lg font-bold font-mono-num text-blue-700">
                  {fsrsGlobalStats.reviewed ? `${fsrsGlobalStats.avgR}%` : '待首次提取'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2.5">
                <div className="text-[11px] font-medium text-slate-500">平均记忆稳定性 S</div>
                <div className="mt-1 text-lg font-bold font-mono-num text-slate-900">
                  {fsrsGlobalStats.avgS}
                  <span className="ml-1 text-xs font-normal text-slate-500">天</span>
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2.5">
                <div className="text-[11px] font-medium text-slate-500">队列高易混干扰卡</div>
                <div className="mt-1 text-lg font-bold font-mono-num text-amber-700">
                  {interferenceCount}
                  <span className="ml-1 text-xs font-normal text-slate-500">组双胞胎</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 mr-1">
                  <Shuffle className="h-3.5 w-3.5 text-blue-700" />
                  <span>调度引擎：</span>
                </span>
                {(['interleaved', 'interference', 'blocked'] as ScheduleStrategy[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setStrategy(st);
                      setPinnedIdx(null);
                      setCursor(0);
                      resetCardInteraction();
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      strategy === st
                        ? 'border-blue-700 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {STRATEGY_META[st].label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setDueOnly((v) => !v);
                  setPinnedIdx(null);
                  setCursor(0);
                  resetCardInteraction();
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {dueOnly ? '仅看今日到期（点击看全部）' : '查看全部卡片（点击仅看今日到期）'}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">{STRATEGY_META[strategy].desc}</p>
          </div>

          {activeEntry && intervalPreviews ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left 8 cols: Active Retrieval Card */}
              <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold" style={{ color: SUBJECT_INK[activeEntry.card.s] }}>
                      {SUBJECTS[activeEntry.card.s].name} ·{' '}
                      <SciText
                        text={
                          CHAPTER_MAP[activeEntry.card.c]?.name.replace(/^[^·]*·\s*/, '') ||
                          activeEntry.card.c
                        }
                      />
                    </span>
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono-num text-[11px] text-slate-600">
                      调度依据：{activeEntry.scheduleReason}
                    </span>
                  </div>
                  <span className="font-mono-num font-medium text-slate-500">
                    {pinnedIdx !== null
                      ? '双胞胎对比查看'
                      : `${(cursor % cardQueue.length) + 1} / ${cardQueue.length}`}
                  </span>
                </div>

                {/* Question Stem */}
                <div className="min-h-[110px] flex flex-col justify-center space-y-4">
                  <SciText
                    as="p"
                    className="text-base sm:text-lg font-bold leading-relaxed text-slate-900"
                    text={activeEntry.card.q}
                  />

                  {/* Active Retrieval Prompt BEFORE Flipping */}
                  {!flipped && (
                    <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                          <Brain className="h-3.5 w-3.5 text-blue-700" />
                          <span>主动提取测试（闭眼写出关键公式/关键词，防“看了就以为会”）</span>
                        </span>
                        <span className="text-[11px] text-slate-500">选填，填完直接核对命中率</span>
                      </div>
                      <textarea
                        rows={2}
                        value={recallInput}
                        onChange={(e) => setRecallInput(e.target.value)}
                        placeholder="写下关键推导式、临界条件或易混反例结论..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Revealed Answer + Active Retrieval Match Feedback */}
                  {flipped && (
                    <div className="space-y-3">
                      {recallEval && (
                        <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3 text-xs space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              主动提取命中率：
                              <span
                                className={`ml-1 font-mono-num ${
                                  recallEval.scorePct >= 75
                                    ? 'text-emerald-700'
                                    : recallEval.scorePct >= 40
                                      ? 'text-amber-700'
                                      : 'text-red-700'
                                }`}
                              >
                                {recallEval.scorePct}%
                              </span>
                            </span>
                            <span className="text-[11px] text-slate-600">
                              系统建议评分：
                              <b className="text-blue-800">
                                {recallEval.suggestedRating === 4
                                  ? '4 · 秒杀'
                                  : recallEval.suggestedRating === 3
                                    ? '3 · 记住'
                                    : recallEval.suggestedRating === 2
                                      ? '2 · 困难'
                                      : '1 · 重来'}
                              </b>
                            </span>
                          </div>
                          {recallEval.hitTerms.length > 0 && (
                            <p className="text-[11px] text-emerald-800">
                              命中核心词：{recallEval.hitTerms.join('、')}
                            </p>
                          )}
                          {recallEval.missedTerms.length > 0 && (
                            <p className="text-[11px] text-red-700">
                              漏提/模糊词：{recallEval.missedTerms.join('、')}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-sm leading-relaxed text-slate-800">
                        <SciText text={activeEntry.card.a} />
                      </div>

                      {inlineVariant && (
                        <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              第③步：一屏即时变式校验（{inlineVariant.sourceLabel}）
                            </span>
                            <span className="font-mono-num text-[11px] text-slate-500">
                              目标保留率 {Math.round(targetRetention * 100)}%
                            </span>
                          </div>
                          <div className="font-medium text-slate-800 leading-relaxed">
                            <SciText text={inlineVariant.stem} />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {inlineVariant.opts.map((opt, oi) => {
                              const picked = variantPick === oi;
                              const isAns = oi === inlineVariant.correctIdx;
                              let cls = 'border-slate-200 bg-white text-slate-700 hover:border-blue-400';
                              if (variantPick !== null) {
                                if (isAns) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                                else if (picked) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                                else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                              }
                              return (
                                <button
                                  key={oi}
                                  type="button"
                                  onClick={() => setVariantPick(oi)}
                                  className={`text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${cls}`}
                                >
                                  <span className="font-mono-num font-bold mr-1">
                                    {String.fromCharCode(65 + oi)}.
                                  </span>
                                  <SciText text={opt} />
                                </button>
                              );
                            })}
                          </div>
                          {variantPick !== null && (
                            <div
                              className={`rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
                                variantPick === inlineVariant.correctIdx
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                  : 'border-rose-200 bg-rose-50 text-rose-900'
                              }`}
                            >
                              <b>
                                {variantPick === inlineVariant.correctIdx
                                  ? '变式过关 ✓：可放心点下方「3·记住」或「4·秒杀」'
                                  : '变式掉坑 ✕：建议点下方「1·重来」或「2·困难」加固'}
                              </b>
                              <div className="mt-0.5 text-slate-700">
                                <SciText text={inlineVariant.why} />
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Flip / FSRS 4-button Grading */}
                {!flipped ? (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    {recallInput.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={handleCheckActiveRetrieval}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 px-4 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>核对主动提取命中率并翻卡</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setFlipped(true)}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-900 py-3 px-4 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCw className="h-4 w-4" />
                      <span>{recallInput.trim() ? '仅翻卡核对' : '先主动默答，再点击翻卡'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => handleGrade(1)}
                      className="rounded-xl border border-red-300 bg-red-50 py-2.5 px-2 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <div>1 · 重来</div>
                      <div className="mt-0.5 font-mono-num text-[10px] font-medium text-red-600">
                        今日回炉 (0d)
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade(2)}
                      className="rounded-xl border border-amber-300 bg-amber-50 py-2.5 px-2 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                    >
                      <div>2 · 困难</div>
                      <div className="mt-0.5 font-mono-num text-[10px] font-medium text-amber-700">
                        +{intervalPreviews[2].days}d 后复现
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade(3)}
                      className="rounded-xl border border-blue-300 bg-blue-50 py-2.5 px-2 text-xs font-bold text-blue-800 hover:bg-blue-100 cursor-pointer"
                    >
                      <div>3 · 记住</div>
                      <div className="mt-0.5 font-mono-num text-[10px] font-medium text-blue-700">
                        +{intervalPreviews[3].days}d (S→{intervalPreviews[3].nextStability}d)
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade(4)}
                      className="rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 px-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    >
                      <div>4 · 秒杀</div>
                      <div className="mt-0.5 font-mono-num text-[10px] font-medium text-emerald-600">
                        +{intervalPreviews[4].days}d (S→{intervalPreviews[4].nextStability}d)
                      </div>
                    </button>
                  </div>
                )}

                {pinnedIdx !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setPinnedIdx(null);
                      resetCardInteraction();
                    }}
                    className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    返回原交错队列 →
                  </button>
                )}
              </div>

              {/* Right 4 cols: FSRS Forgetting Curve + Interference Twin Shield */}
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">本卡 FSRS 记忆参数</span>
                    <span className="font-mono-num text-[11px] text-slate-500">
                      遗忘次数 {activeEntry.metrics.lapses}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] py-2 px-1">
                      <div className="text-[10px] text-slate-500">当前提取率 R</div>
                      <div className="mt-0.5 text-sm font-bold font-mono-num text-blue-700">
                        {activeEntry.metrics.retrievabilityPct}%
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] py-2 px-1">
                      <div className="text-[10px] text-slate-500">稳定性 S</div>
                      <div className="mt-0.5 text-sm font-bold font-mono-num text-slate-900">
                        {activeEntry.metrics.stability}d
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] py-2 px-1">
                      <div className="text-[10px] text-slate-500">难度系数 D</div>
                      <div className="mt-0.5 text-sm font-bold font-mono-num text-slate-900">
                        {activeEntry.metrics.difficulty.toFixed(1)}
                      </div>
                    </div>
                  </div>
                  <FsrsCurveMiniChart
                    curStability={activeEntry.metrics.stability}
                    goodStability={intervalPreviews[3].nextStability}
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>虚线：当前遗忘轨迹</span>
                    <span className="text-blue-700 font-semibold">实线：选“记住”后稳定性跃迁</span>
                  </div>
                </div>

                {activeEntry.interference && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50/50 p-4 space-y-2.5 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-amber-950">
                      <GitCompare className="h-4 w-4 text-amber-700 shrink-0" />
                      <span>易混概念干扰防火墙</span>
                    </div>
                    <div className="font-semibold text-slate-900">
                      {activeEntry.interference.cluster.title}
                    </div>
                    <SciText
                      as="p"
                      className="text-[11px] leading-relaxed text-slate-700"
                      text={activeEntry.interference.cluster.contrastRule}
                    />
                    <div className="rounded-lg border border-amber-200 bg-white p-2.5 text-[11px] text-red-800 flex items-start gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-red-600 shrink-0 mt-0.5" />
                      <span>高频扣分：{activeEntry.interference.cluster.examPitfall}</span>
                    </div>
                    {activeEntry.interference.twinCards.length > 0 && (
                      <div className="pt-1 space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-700">
                          点击联动辨析易混双胞胎卡：
                        </div>
                        {activeEntry.interference.twinCards.map((tc) => (
                          <button
                            key={tc.idx}
                            type="button"
                            onClick={() => {
                              setPinnedIdx(tc.idx);
                              resetCardInteraction();
                            }}
                            className="w-full text-left rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-800 hover:bg-amber-50 cursor-pointer"
                          >
                            <SciText text={tc.card.q} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-2">
              <p className="text-sm font-bold text-emerald-700">当前筛选的 FSRS 到期记忆卡已全部过完</p>
              <p className="text-xs text-slate-500">
                可切换上方“查看全部卡片”或换为“易混干扰隔离”模式继续巩固双胞胎考点。
              </p>
            </div>
          )}
        </div>
      ) : tab === 'immunity' ? (
        <ErrorImmunityPanel
          state={state}
          onRecordImmunityCheck={onRecordImmunityCheck}
          onFilterMistakesByRoot={(rootId) => {
            setCausalFilter(rootId);
            setTab('mistakes');
          }}
          onOpenStrategyEngine={onOpenStrategyEngine}
        />
      ) : (
        /* Ebbinghaus Mistake Book */
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            {/* Header & Actions */}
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
                    onClick={resetMistakeFilters}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>重置筛选</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>录入纸质刷题错题</span>
                </button>
              </div>
            </div>

            {/* Subject Filter Row (Physics, Chemistry, Biology prioritized) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">按学科：</span>
              <button
                type="button"
                onClick={() => handleSelectSubjFilter('all')}
                className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
                  subjFilter === 'all'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                }`}
              >
                全部学科 <span className="font-mono-num opacity-75">({mistakeCounts.total})</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectSubjFilter('science')}
                className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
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
                    onClick={() => handleSelectSubjFilter(sk)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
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

            {/* Mistake Type (Trap Tag) Filter Row */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">错题类型：</span>
              <button
                type="button"
                onClick={() => setTrapFilter('all')}
                className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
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
                    onClick={() => setTrapFilter(active ? 'all' : t)}
                    className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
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

            {/* Source & Review Status Filter Row */}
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
                    onClick={() => setSourceFilter(item.k)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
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
                    onClick={() => setStatusFilter(st.k)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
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
                  onClick={() => setCausalFilter('all')}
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
                加入艾宾浩斯回炉队列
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
                    onClick={resetMistakeFilters}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>查看全部 {mistakeCounts.total} 道错题</span>
                  </button>
                </>
              ) : (
                <p>当前筛选下没有错题。在讲义自测或「真题 · 特训 · 模考」中答错的题目会自动进入这里。</p>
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
                const causalBranch = CAUSAL_BRANCH_META[causalDef.branchId];
                const resolvedKcId =
                  w.kcId ||
                  resolveKcId({
                    subj: w.subj,
                    chapId: w.chapId,
                    lessonId: w.lessonId,
                  });
                const kcNode = getKcNode(resolvedKcId);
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
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectSubjFilter(w.subj)}
                          className="font-bold hover:underline cursor-pointer"
                          style={{ color: ink }}
                          title={`仅看${sub.name}错题`}
                        >
                          {sub.name}
                        </button>
                        <span className="font-mono-num text-[11px] font-semibold text-blue-700" title={kcNode ? `${kcNode.title} · ${kcNode.textbookPages}` : undefined}>
                          {resolvedKcId}
                          {kcNode ? ` (${kcNode.textbookPages})` : ''}
                        </span>
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {SOURCE_LABELS[srcCat]}
                        </span>
                        <span className="text-slate-600">
                          · <SciText text={w.source} />
                        </span>
                        <button
                          type="button"
                          onClick={() => setTrapFilter(trapFilter === w.trap ? 'all' : w.trap)}
                          className="rounded bg-red-50 border border-red-200 px-1.5 py-0.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                          title="按此错因类型筛选"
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
                          title="因果树精准根因归属（可手动微调）"
                        >
                          {CAUSAL_ROOT_DEFS.map((d) => (
                            <option key={d.id} value={d.id}>
                              {CAUSAL_BRANCH_META[d.branchId].label} → {d.shortTag}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setCausalFilter(causalRootId);
                          }}
                          className="text-[11px] font-semibold hover:underline cursor-pointer"
                          style={{ color: causalBranch.priorityColor }}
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
