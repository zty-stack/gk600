import React, { useMemo, useState } from 'react';
import { ALL_CARDS } from '../data/curriculum';
import { SUBJECTS, SUBJECT_ORDER, todayIso } from '../data/meta';
import {
  CausalRootId,
  FsrsRating,
  MistakeRecord,
  SubjectKey,
  TRAP_ADVICE,
  WorkbenchState,
} from '../types/workbench';
import {
  ScheduleStrategy,
  buildScientificCardSchedule,
  buildVariantCheckForCard,
  evaluateActiveRetrieval,
  getCardMetrics,
  previewFsrsIntervals,
} from '../utils/fsrsEngine';
import { computeErrorImmunitySnapshot, inferCausalRootFromMistake } from '../utils/errorImmunityEngine';
import { ErrorImmunityPanel } from './ErrorImmunityPanel';
import { FsrsCardsPanel } from './review/FsrsCardsPanel';
import {
  MistakesPipelinePanel,
  SourceCategory,
  StatusFilter,
  SubjectFilter,
  classifyMistakeSource,
} from './review/MistakesPipelinePanel';

const SCIENCE_SUBJECTS: SubjectKey[] = ['phy', 'chem', 'bio'];

function matchesSubjectFilter(subj: SubjectKey, filter: SubjectFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'science') return SCIENCE_SUBJECTS.includes(subj);
  return subj === filter;
}

export interface CardsMistakesViewProps {
  state: WorkbenchState;
  activeSubTab?: 'cards' | 'mistakes' | 'immunity';
  initialSubTab?: 'cards' | 'mistakes' | 'immunity';
  onChangeSubTab?: (tab: 'cards' | 'mistakes' | 'immunity') => void;
  onGradeCard: (cardIdx: number, rating: FsrsRating, retrievalPct?: number) => void;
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
  onOpenLesson?: (lessonId: string | null) => void;
  onRecordImmunityCheck: (rootId: CausalRootId) => void;
  onReassignMistakeCausalRoot: (mistakeId: string, rootId: CausalRootId) => void;
  onOpenStrategyEngine?: () => void;
}

export const CardsMistakesView: React.FC<CardsMistakesViewProps> = ({
  state,
  activeSubTab,
  initialSubTab,
  onChangeSubTab,
  onGradeCard,
  onReviewMistake,
  onDeleteMistake,
  onAddManualMistake,
  onOpenLesson,
  onRecordImmunityCheck,
  onReassignMistakeCausalRoot,
  onOpenStrategyEngine,
}) => {
  const [internalTab, setInternalTab] = useState<'cards' | 'mistakes' | 'immunity'>(
    activeSubTab || initialSubTab || 'cards'
  );
  const tab = activeSubTab || internalTab;
  const setTab = (next: 'cards' | 'mistakes' | 'immunity') => {
    setInternalTab(next);
    onChangeSubTab?.(next);
  };

  const [filters, setFilters] = useState<{
    subj: SubjectFilter;
    trap: string;
    causal: CausalRootId | 'all';
    source: SourceCategory;
    status: StatusFilter;
  }>({
    subj: 'all',
    trap: 'all',
    causal: 'all',
    source: 'all',
    status: 'all',
  });
  const [cardUi, setCardUi] = useState<{
    dueOnly: boolean;
    strategy: ScheduleStrategy;
    flipped: boolean;
    cursor: number;
    pinnedIdx: number | null;
    recallInput: string;
    recallEval: ReturnType<typeof evaluateActiveRetrieval> | null;
    variantPick: number | null;
  }>({
    dueOnly: true,
    strategy: 'interleaved',
    flipped: false,
    cursor: 0,
    pinnedIdx: null,
    recallInput: '',
    recallEval: null,
    variantPick: null,
  });

  const {
    subj: subjFilter,
    trap: trapFilter,
    causal: causalFilter,
    source: sourceFilter,
    status: statusFilter,
  } = filters;
  const {
    dueOnly,
    strategy,
    flipped,
    cursor,
    pinnedIdx,
    recallInput,
    recallEval,
    variantPick,
  } = cardUi;

  const today = todayIso();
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
        return (
          buildScientificCardSchedule(
            state,
            [{ card: fallbackCard, idx: pinnedIdx }],
            'blocked',
            today
          )[0] ?? null
        );
      }
    }
    return cardQueue.length ? (cardQueue[cursor % cardQueue.length] ?? null) : null;
  }, [pinnedIdx, cardQueue, cursor, state, today]);

  const targetRetention = state.engineConfig?.fsrsTargetRetention ?? 0.9;

  const intervalPreviews = useMemo(() => {
    if (!activeEntry) return null;
    return previewFsrsIntervals(state.cardState[String(activeEntry.idx)], today, targetRetention);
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

  const handleSelectSubjFilter = (next: SubjectFilter) => {
    setFilters((p) => ({ ...p, subj: next }));
    setCardUi((p) => ({
      ...p,
      pinnedIdx: null,
      cursor: 0,
      flipped: false,
      recallInput: '',
      recallEval: null,
      variantPick: null,
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('cards')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            FSRS 科学调度卡 ({ALL_CARDS.length} 张)
          </button>
          <button
            type="button"
            onClick={() => setTab('immunity')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'immunity' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            错因免疫因果树 ({immunitySnapshot.activeRecurringNodesCount} 复发根因)
          </button>
          <button
            type="button"
            onClick={() => setTab('mistakes')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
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
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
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
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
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
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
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
        <FsrsCardsPanel
          state={state}
          cardQueue={cardQueue}
          activeEntry={activeEntry}
          cursor={cursor}
          pinnedIdx={pinnedIdx}
          dueOnly={dueOnly}
          strategy={strategy}
          flipped={flipped}
          recallInput={recallInput}
          recallEval={recallEval}
          variantPick={variantPick}
          fsrsGlobalStats={fsrsGlobalStats}
          interferenceCount={interferenceCount}
          intervalPreviews={intervalPreviews}
          inlineVariant={inlineVariant}
          targetRetention={targetRetention}
          onChangeStrategy={(st) => {
            setCardUi((p) => ({
              ...p,
              strategy: st,
              pinnedIdx: null,
              cursor: 0,
              flipped: false,
              recallInput: '',
              recallEval: null,
              variantPick: null,
            }));
          }}
          onToggleDueOnly={() => {
            setCardUi((p) => ({
              ...p,
              dueOnly: !p.dueOnly,
              pinnedIdx: null,
              cursor: 0,
              flipped: false,
              recallInput: '',
              recallEval: null,
              variantPick: null,
            }));
          }}
          onChangeRecallInput={(val) => setCardUi((p) => ({ ...p, recallInput: val }))}
          onCheckActiveRetrieval={() => {
            if (!activeEntry) return;
            const evalRes = evaluateActiveRetrieval(recallInput, activeEntry.card.a);
            setCardUi((p) => ({ ...p, recallEval: evalRes, flipped: true }));
          }}
          onFlip={() => setCardUi((p) => ({ ...p, flipped: true }))}
          onPickVariant={(pick) => setCardUi((p) => ({ ...p, variantPick: pick }))}
          onGrade={(rating) => {
            if (!activeEntry) return;
            onGradeCard(activeEntry.idx, rating, recallEval?.scorePct);
            setCardUi((p) => ({
              ...p,
              flipped: false,
              recallInput: '',
              recallEval: null,
              variantPick: null,
              pinnedIdx: p.pinnedIdx !== null ? null : p.pinnedIdx,
              cursor:
                p.pinnedIdx !== null
                  ? p.cursor
                  : p.dueOnly && rating > 1
                  ? 0
                  : p.cursor + 1,
            }));
          }}
          onPinTwin={(idx) => {
            setCardUi((p) => ({
              ...p,
              pinnedIdx: idx,
              flipped: false,
              recallInput: '',
              recallEval: null,
              variantPick: null,
            }));
          }}
        />
      ) : tab === 'immunity' ? (
        <ErrorImmunityPanel
          state={state}
          onRecordImmunityCheck={onRecordImmunityCheck}
          onFilterMistakesByRoot={(rootId) => {
            setFilters((p) => ({ ...p, causal: rootId }));
            setTab('mistakes');
          }}
          onOpenStrategyEngine={onOpenStrategyEngine}
        />
      ) : (
        <MistakesPipelinePanel
          today={today}
          targetRetention={targetRetention}
          subjFilter={subjFilter}
          trapFilter={trapFilter}
          causalFilter={causalFilter}
          sourceFilter={sourceFilter}
          statusFilter={statusFilter}
          trapOptions={trapOptions}
          mistakeCounts={mistakeCounts}
          filteredWrongs={filteredWrongs}
          hasActiveMistakeFilter={hasActiveMistakeFilter}
          onSelectSubjFilter={handleSelectSubjFilter}
          onSetTrapFilter={(t) => setFilters((p) => ({ ...p, trap: t }))}
          onSetCausalFilter={(c) => setFilters((p) => ({ ...p, causal: c }))}
          onSetSourceFilter={(s) => setFilters((p) => ({ ...p, source: s }))}
          onSetStatusFilter={(s) => setFilters((p) => ({ ...p, status: s }))}
          onResetFilters={() => {
            setFilters({
              subj: 'all',
              trap: 'all',
              causal: 'all',
              source: 'all',
              status: 'all',
            });
          }}
          onReviewMistake={onReviewMistake}
          onDeleteMistake={onDeleteMistake}
          onAddManualMistake={onAddManualMistake}
          onReassignMistakeCausalRoot={onReassignMistakeCausalRoot}
          onOpenLesson={onOpenLesson}
        />
      )}
    </div>
  );
};
