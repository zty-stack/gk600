import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CognitiveMasteryClass,
  PseudoCriterionId,
  QuestionConfidence,
  QuestionTelemetryInput,
  ScratchpadStroke,
  TelemetryHelpType,
  TelemetryPausePoint,
} from '../types/workbench';

export interface ClassificationResult {
  masteryClass: CognitiveMasteryClass;
  stabilityScore: number;
  reasonText: string;
}

export const MASTERY_CLASS_META: Record<
  CognitiveMasteryClass,
  {
    label: string;
    short: string;
    badgeCls: string;
    textCls: string;
    desc: string;
  }
> = {
  true_mastery: {
    label: '真会 · 稳固掌握',
    short: '真会',
    badgeCls: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    textCls: 'text-emerald-700',
    desc: '独立一次作对、无卡顿停顿、无求助且无反复改选',
  },
  pseudo_mastery: {
    label: '假会 · 脆弱掌握',
    short: '假会',
    badgeCls: 'border-amber-300 bg-amber-50 text-amber-900',
    textCls: 'text-amber-700',
    desc: '虽作对但依赖求助/长停顿卡壳/反复改答案或耗时偏长，变形极易失守',
  },
  lucky_guess: {
    label: '蒙对 · 考场高危',
    short: '蒙对',
    badgeCls: 'border-orange-300 bg-orange-50 text-orange-900',
    textCls: 'text-orange-700',
    desc: '极速盲选、自标“有点蒙”或多次乱切碰对，考场极易丢分',
  },
  unmastered: {
    label: '未掌握 · 显性缺口',
    short: '未掌握',
    badgeCls: 'border-rose-300 bg-rose-50 text-rose-900',
    textCls: 'text-rose-700',
    desc: '当前思路或前置 KC 存在明显断点，需回教材页与 KC 错因库补断链',
  },
};

export const PSEUDO_CRITERION_META: Record<
  PseudoCriterionId,
  { label: string; short: string; category: '蒙对' | '假会' | '迁移失败'; desc: string }
> = {
  rush_plus_variant_fail: {
    label: '蒙对 · 用时异常短 + 正确 + 同 KC 变式失败',
    short: '用时极短+变式失守',
    category: '蒙对',
    desc: '单题耗时异常短且表面选对，但同一 KC 下变式题失守，证实属碰运气蒙对。',
  },
  orig_right_variant_wrong: {
    label: '假会 · 原题/基础做对、变式出错',
    short: '原题对·变式错',
    category: '假会',
    desc: '常规原型题答对产生会了错觉，一旦更换条件或升级为中档/压轴变式即出错。',
  },
  oral_30s_unclear: {
    label: '假会 · 30 秒口述/主动提取讲不清',
    short: '30秒口述不清',
    category: '假会',
    desc: '合书 30 秒内无法清晰说出核心原理与边界前提，属于短期熟悉而非稳固提取。',
  },
  spaced_retrieval_fail: {
    label: '假会 · 间隔后提取失败',
    short: '间隔提取失败',
    category: '假会',
    desc: '跨天间隔复习（FSRS 重忘或错题回炉再次出错）暴露长时保持未闭合。',
  },
  context_transfer_collapse: {
    label: '迁移失败 · 换个情境就崩（最隐蔽漏洞）',
    short: '换情境就崩',
    category: '迁移失败',
    desc: '套路/熟题能对，但换用陌生生活/科研/跨科情境时审题建模崩溃，考场隐蔽失分。',
  },
};

export function classifyQuestionAttempt(params: {
  ok: boolean;
  timeSec: number;
  hesitationCount: number;
  answerSwitches: number;
  confidence?: QuestionConfidence;
  difficulty?: '易' | '中' | '难' | 1 | 2 | 3;
  priorMasteryFlag?: boolean;
  pauseCount?: number;
  longestPauseSec?: number;
  helpRequested?: boolean;
  viewedExplanation?: boolean;
  sameKcVariantFailed?: boolean;
  isTransferContext?: boolean;
}): ClassificationResult {
  const {
    ok,
    timeSec,
    hesitationCount,
    answerSwitches,
    confidence = 'sure',
    difficulty = 2,
    priorMasteryFlag = false,
    pauseCount = 0,
    longestPauseSec = 0,
    helpRequested = false,
    viewedExplanation = false,
    sameKcVariantFailed = false,
    isTransferContext = false,
  } = params;

  const isHard = difficulty === '难' || difficulty === 3;
  const slowThreshold = isHard ? 120 : 75;
  const rushThreshold = isHard ? 6 : 4;
  const variantRushThreshold = isHard ? 14 : 11;

  if (!ok) {
    if (priorMasteryFlag || confidence === 'sure') {
      const reasons: string[] = [];
      if (isTransferContext) reasons.push('换情境迁移失守');
      if (priorMasteryFlag) reasons.push('自评/原题已熟但在本题失守');
      if (confidence === 'sure') reasons.push('作答时误以为“确定”');
      if (answerSwitches > 0) reasons.push(`改选 ${answerSwitches} 次后错选`);
      if (pauseCount > 0) reasons.push(`停顿 ${pauseCount} 处`);
      const stability = Math.max(10, Math.min(34, 28 - hesitationCount * 2 - pauseCount * 2));
      return {
        masteryClass: 'pseudo_mastery',
        stabilityScore: stability,
        reasonText: reasons.join(' · ') || '错觉掌握：以为会了实际未稳',
      };
    }

    const baseStability = Math.max(
      6,
      Math.min(26, 22 - answerSwitches * 3 - hesitationCount * 2 - (helpRequested ? 3 : 0))
    );
    return {
      masteryClass: 'unmastered',
      stabilityScore: baseStability,
      reasonText:
        answerSwitches > 0
          ? `犹豫 ${hesitationCount} 次、改选 ${answerSwitches} 次后仍未作对`
          : `${isTransferContext ? '新情境迁移受阻 · ' : ''}耗时 ${timeSec}s${pauseCount > 0 ? `（停顿 ${pauseCount} 处）` : ''}后作答有误`,
    };
  }

  const isRushWithKcFail = timeSec > 0 && timeSec <= variantRushThreshold && sameKcVariantFailed;
  if (
    confidence === 'guess' ||
    isRushWithKcFail ||
    (timeSec > 0 && timeSec <= rushThreshold && answerSwitches === 0 && !priorMasteryFlag) ||
    (answerSwitches >= 3 && timeSec <= 15 && confidence !== 'sure')
  ) {
    const reasons: string[] = [];
    if (confidence === 'guess') reasons.push('自标有点蒙');
    if (isRushWithKcFail) reasons.push(`用时异常短(${timeSec}s)+对且同 KC 变式失守`);
    else if (timeSec > 0 && timeSec <= rushThreshold) reasons.push(`${timeSec}s 极速盲选`);
    if (answerSwitches >= 2) reasons.push(`切换选项 ${answerSwitches} 次碰对`);
    const stability = Math.max(16, Math.min(34, 28 - answerSwitches * 3));
    return {
      masteryClass: 'lucky_guess',
      stabilityScore: stability,
      reasonText: reasons.join(' · ') || '命中存在明显运气成分，变式极易翻车',
    };
  }

  if (
    helpRequested ||
    answerSwitches >= 1 ||
    hesitationCount >= 3 ||
    pauseCount >= 2 ||
    longestPauseSec >= 16 ||
    confidence === 'unsure' ||
    timeSec >= slowThreshold
  ) {
    const reasons: string[] = [];
    if (helpRequested) reasons.push('作答中曾求助提示');
    if (viewedExplanation) reasons.push('中途查看解析');
    if (answerSwitches >= 1) reasons.push(`改选 ${answerSwitches} 次`);
    if (pauseCount >= 1) reasons.push(`停顿 ${pauseCount} 处(最长 ${longestPauseSec}s)`);
    if (hesitationCount >= 3) reasons.push(`犹豫 ${hesitationCount} 次`);
    if (confidence === 'unsure') reasons.push('把握度标为犹豫');
    if (timeSec >= slowThreshold) reasons.push(`耗时 ${timeSec}s 偏长`);
    const penalty =
      answerSwitches * 9 +
      hesitationCount * 3 +
      pauseCount * 5 +
      (helpRequested ? 14 : 0) +
      (confidence === 'unsure' ? 10 : 0);
    const stability = Math.max(38, Math.min(70, 74 - penalty));
    return {
      masteryClass: 'pseudo_mastery',
      stabilityScore: stability,
      reasonText: `${reasons.join(' · ')}，属支架/边缘通过`,
    };
  }

  const timePenalty = Math.max(0, Math.round((timeSec - 35) * 0.25));
  const stability = Math.max(78, Math.min(98, 96 - hesitationCount * 4 - pauseCount * 3 - timePenalty));
  return {
    masteryClass: 'true_mastery',
    stabilityScore: stability,
    reasonText: `${timeSec}s 一次稳准作答 · 无求助无改选`,
  };
}

export interface QuestionDraftState {
  pickedSingle?: number;
  pickedMulti: number[];
  switches: number;
  hesitations: number;
  confidence: QuestionConfidence;
  pausePoints: TelemetryPausePoint[];
  viewedExplanation: boolean;
  explanationViewSec: number;
  helpRequested: boolean;
  helpCount: number;
  helpTypes: TelemetryHelpType[];
  scratchpadStrokes: ScratchpadStroke[];
  scratchpadNote: string;
}

export const DEFAULT_DRAFT: QuestionDraftState = {
  pickedSingle: undefined,
  pickedMulti: [],
  switches: 0,
  hesitations: 0,
  confidence: 'sure',
  pausePoints: [],
  viewedExplanation: false,
  explanationViewSec: 0,
  helpRequested: false,
  helpCount: 0,
  helpTypes: [],
  scratchpadStrokes: [],
  scratchpadNote: '',
};

export function useQuestionTelemetryController() {
  const [drafts, setDrafts] = useState<Record<string, QuestionDraftState>>({});
  const elapsedMsRef = useRef<Record<string, number>>({});
  const visibleSinceRef = useRef<Record<string, number | null>>({});
  const lastActionRef = useRef<Record<string, number>>({});
  const lastHoverRef = useRef<Record<string, { oi: number; at: number }>>({});
  const explainOpenedAtRef = useRef<Record<string, number | null>>({});

  useEffect(() => {
    const handleVisibility = () => {
      const now = Date.now();
      if (document.hidden) {
        Object.keys(visibleSinceRef.current).forEach((k) => {
          const started = visibleSinceRef.current[k];
          if (started != null && started > 0) {
            elapsedMsRef.current[k] = (elapsedMsRef.current[k] || 0) + (now - started);
            visibleSinceRef.current[k] = -1;
          }
        });
      } else {
        Object.keys(visibleSinceRef.current).forEach((k) => {
          if (visibleSinceRef.current[k] === -1) {
            visibleSinceRef.current[k] = now;
            lastActionRef.current[k] = now;
          }
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const getElapsedSec = useCallback((qKey: string): number => {
    const base = elapsedMsRef.current[qKey] || 0;
    const started = visibleSinceRef.current[qKey];
    const extra = started != null && started > 0 ? Date.now() - started : 0;
    return Math.max(1, Math.round((base + extra) / 1000));
  }, []);

  const recordPauseIfNeeded = useCallback(
    (qKey: string, phase: TelemetryPausePoint['phase']) => {
      const now = Date.now();
      const prevAct = lastActionRef.current[qKey];
      lastActionRef.current[qKey] = now;
      if (!prevAct) return;
      const gapSec = Math.round((now - prevAct) / 1000);
      if (gapSec >= 4) {
        const atSec = getElapsedSec(qKey);
        setDrafts((p) => {
          const cur = p[qKey] || DEFAULT_DRAFT;
          const nextPauses = [
            ...cur.pausePoints.slice(-11),
            { atSec, durationSec: gapSec, phase },
          ];
          return {
            ...p,
            [qKey]: { ...cur, pausePoints: nextPauses },
          };
        });
      }
    },
    [getElapsedSec]
  );

  const setCardVisible = useCallback((qKey: string, isVisible: boolean) => {
    const now = Date.now();
    if (isVisible) {
      if (document.hidden) {
        visibleSinceRef.current[qKey] = -1;
      } else if (visibleSinceRef.current[qKey] == null || visibleSinceRef.current[qKey] === -1) {
        visibleSinceRef.current[qKey] = now;
        if (!lastActionRef.current[qKey]) lastActionRef.current[qKey] = now;
      }
    } else {
      const started = visibleSinceRef.current[qKey];
      if (started != null && started > 0) {
        elapsedMsRef.current[qKey] = (elapsedMsRef.current[qKey] || 0) + (now - started);
      }
      visibleSinceRef.current[qKey] = null;
    }
  }, []);

  const ensureInteractionStarted = useCallback((qKey: string) => {
    const now = Date.now();
    if (visibleSinceRef.current[qKey] == null) {
      visibleSinceRef.current[qKey] = now;
    }
    if (!lastActionRef.current[qKey]) {
      lastActionRef.current[qKey] = now;
    }
  }, []);

  const getDraft = useCallback(
    (qKey: string): QuestionDraftState => drafts[qKey] || DEFAULT_DRAFT,
    [drafts]
  );

  const onHoverOption = useCallback(
    (qKey: string, oi: number, disabled?: boolean) => {
      if (disabled) return;
      ensureInteractionStarted(qKey);
      recordPauseIfNeeded(qKey, 'option_compare');
      const now = Date.now();
      const prev = lastHoverRef.current[qKey];
      if (prev && prev.oi !== oi && now - prev.at >= 420) {
        setDrafts((p) => {
          const cur = p[qKey] || DEFAULT_DRAFT;
          return {
            ...p,
            [qKey]: { ...cur, hesitations: Math.min(20, cur.hesitations + 1) },
          };
        });
      }
      lastHoverRef.current[qKey] = { oi, at: now };
    },
    [ensureInteractionStarted, recordPauseIfNeeded]
  );

  const markHelpRequested = useCallback(
    (qKey: string, helpType: TelemetryHelpType = 'textbook_hint') => {
      ensureInteractionStarted(qKey);
      recordPauseIfNeeded(qKey, 'reading');
      setDrafts((p) => {
        const cur = p[qKey] || DEFAULT_DRAFT;
        const nextTypes = cur.helpTypes.includes(helpType)
          ? cur.helpTypes
          : [...cur.helpTypes, helpType];
        return {
          ...p,
          [qKey]: {
            ...cur,
            helpRequested: true,
            helpCount: cur.helpCount + 1,
            helpTypes: nextTypes,
          },
        };
      });
    },
    [ensureInteractionStarted, recordPauseIfNeeded]
  );

  const markExplanationViewed = useCallback(
    (qKey: string, open = true) => {
      ensureInteractionStarted(qKey);
      const now = Date.now();
      const openedAt = explainOpenedAtRef.current[qKey];
      if (open) {
        explainOpenedAtRef.current[qKey] = now;
        setDrafts((p) => {
          const cur = p[qKey] || DEFAULT_DRAFT;
          return {
            ...p,
            [qKey]: {
              ...cur,
              viewedExplanation: true,
              explanationViewSec: Math.max(cur.explanationViewSec, 3),
            },
          };
        });
      } else if (openedAt) {
        const addedSec = Math.max(1, Math.round((now - openedAt) / 1000));
        explainOpenedAtRef.current[qKey] = null;
        setDrafts((p) => {
          const cur = p[qKey] || DEFAULT_DRAFT;
          return {
            ...p,
            [qKey]: {
              ...cur,
              viewedExplanation: true,
              explanationViewSec: cur.explanationViewSec + addedSec,
            },
          };
        });
      }
    },
    [ensureInteractionStarted]
  );

  const appendScratchpadStroke = useCallback(
    (qKey: string, stroke: ScratchpadStroke) => {
      ensureInteractionStarted(qKey);
      recordPauseIfNeeded(qKey, 'drafting');
      if (stroke.points.length < 2) return;
      setDrafts((p) => {
        const cur = p[qKey] || DEFAULT_DRAFT;
        return {
          ...p,
          [qKey]: {
            ...cur,
            scratchpadStrokes: [...cur.scratchpadStrokes.slice(-39), stroke],
          },
        };
      });
    },
    [ensureInteractionStarted, recordPauseIfNeeded]
  );

  const clearScratchpad = useCallback((qKey: string) => {
    setDrafts((p) => {
      const cur = p[qKey] || DEFAULT_DRAFT;
      return {
        ...p,
        [qKey]: {
          ...cur,
          scratchpadStrokes: [],
          scratchpadNote: '',
        },
      };
    });
  }, []);

  const setScratchpadNote = useCallback(
    (qKey: string, note: string) => {
      ensureInteractionStarted(qKey);
      recordPauseIfNeeded(qKey, 'drafting');
      setDrafts((p) => {
        const cur = p[qKey] || DEFAULT_DRAFT;
        return {
          ...p,
          [qKey]: { ...cur, scratchpadNote: note },
        };
      });
    },
    [ensureInteractionStarted, recordPauseIfNeeded]
  );

  const buildPayload = useCallback(
    (
      qKey: string,
      draftOverride?: QuestionDraftState,
      extra?: Partial<QuestionTelemetryInput>
    ): QuestionTelemetryInput => {
      const cur = draftOverride || drafts[qKey] || DEFAULT_DRAFT;
      const now = Date.now();
      const prevAct = lastActionRef.current[qKey];
      const finalPauses = [...cur.pausePoints];
      if (prevAct) {
        const gap = Math.round((now - prevAct) / 1000);
        if (gap >= 4) {
          finalPauses.push({
            atSec: getElapsedSec(qKey),
            durationSec: gap,
            phase: 'option_compare',
          });
        }
      }
      const longestPauseSec = finalPauses.reduce(
        (mx, p) => Math.max(mx, p.durationSec),
        0
      );
      const hasScratchpad =
        cur.scratchpadStrokes.length > 0 || cur.scratchpadNote.trim().length > 0;

      return {
        timeSec: getElapsedSec(qKey),
        hesitationCount: cur.hesitations,
        answerSwitches: cur.switches,
        confidence: cur.confidence,
        pausePoints: finalPauses,
        pauseCount: finalPauses.length,
        longestPauseSec,
        viewedExplanation: cur.viewedExplanation,
        explanationViewSec: cur.explanationViewSec,
        helpRequested: cur.helpRequested,
        helpCount: cur.helpCount,
        helpTypes: cur.helpTypes,
        hasScratchpad,
        scratchpadStrokeCount: cur.scratchpadStrokes.length,
        scratchpadStrokes:
          cur.scratchpadStrokes.length > 0 ? cur.scratchpadStrokes : undefined,
        scratchpadNote: cur.scratchpadNote.trim() || undefined,
        ...extra,
      };
    },
    [drafts, getElapsedSec]
  );

  const handleSingleClick = useCallback(
    (
      qKey: string,
      oi: number,
      onSubmit: (picked: number, telemetry: QuestionTelemetryInput) => void,
      extra?: Partial<QuestionTelemetryInput>,
      instantSubmit?: boolean
    ) => {
      ensureInteractionStarted(qKey);
      recordPauseIfNeeded(qKey, 'option_compare');
      const cur = drafts[qKey] || DEFAULT_DRAFT;
      if (instantSubmit || cur.pickedSingle === oi) {
        const nextDraft: QuestionDraftState = {
          ...cur,
          pickedSingle: oi,
          switches:
            cur.pickedSingle !== undefined && cur.pickedSingle !== oi
              ? cur.switches + 1
              : cur.switches,
          confidence: cur.confidence || 'sure',
        };
        onSubmit(oi, buildPayload(qKey, nextDraft, extra));
        return;
      }
      const next: QuestionDraftState = {
        ...cur,
        pickedSingle: oi,
        switches: cur.pickedSingle !== undefined ? cur.switches + 1 : cur.switches,
        hesitations:
          cur.pickedSingle !== undefined ? cur.hesitations + 1 : cur.hesitations,
      };
      setDrafts((p) => ({ ...p, [qKey]: next }));
    },
    [buildPayload, drafts, ensureInteractionStarted, recordPauseIfNeeded]
  );

  const submitSingle = useCallback(
    (
      qKey: string,
      onSubmit: (picked: number, telemetry: QuestionTelemetryInput) => void,
      extra?: Partial<QuestionTelemetryInput>
    ) => {
      const cur = drafts[qKey];
      if (!cur || cur.pickedSingle === undefined) return;
      onSubmit(cur.pickedSingle, buildPayload(qKey, cur, extra));
    },
    [buildPayload, drafts]
  );

  const toggleMultiOption = useCallback(
    (qKey: string, oi: number) => {
      ensureInteractionStarted(qKey);
      recordPauseIfNeeded(qKey, 'option_compare');
      setDrafts((p) => {
        const cur = p[qKey] || DEFAULT_DRAFT;
        const has = cur.pickedMulti.includes(oi);
        const nextMulti = has
          ? cur.pickedMulti.filter((x) => x !== oi)
          : [...cur.pickedMulti, oi].sort((a, b) => a - b);
        const switched = has ? cur.switches + 1 : cur.switches;
        return {
          ...p,
          [qKey]: {
            ...cur,
            pickedMulti: nextMulti,
            switches: switched,
            hesitations: has ? cur.hesitations + 1 : cur.hesitations,
          },
        };
      });
    },
    [ensureInteractionStarted, recordPauseIfNeeded]
  );

  const submitMulti = useCallback(
    (
      qKey: string,
      onSubmit: (picked: number[], telemetry: QuestionTelemetryInput) => void,
      extra?: Partial<QuestionTelemetryInput>
    ) => {
      const cur = drafts[qKey];
      if (!cur || cur.pickedMulti.length === 0) return;
      onSubmit(cur.pickedMulti, buildPayload(qKey, cur, extra));
    },
    [buildPayload, drafts]
  );

  const setConfidence = useCallback(
    (qKey: string, confidence: QuestionConfidence) => {
      ensureInteractionStarted(qKey);
      setDrafts((p) => {
        const cur = p[qKey] || DEFAULT_DRAFT;
        return {
          ...p,
          [qKey]: { ...cur, confidence },
        };
      });
    },
    [ensureInteractionStarted]
  );

  return {
    getDraft,
    setCardVisible,
    onHoverOption,
    handleSingleClick,
    submitSingle,
    toggleMultiOption,
    submitMulti,
    setConfidence,
    getElapsedSec,
    markHelpRequested,
    markExplanationViewed,
    appendScratchpadStroke,
    clearScratchpad,
    setScratchpadNote,
  };
}
