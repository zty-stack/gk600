import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Eraser,
  Eye,
  HelpCircle,
  PauseCircle,
  PenTool,
  RefreshCw,
} from 'lucide-react';
import {
  CognitiveMasteryClass,
  PseudoCriterionId,
  QuestionAttemptTelemetry,
  QuestionConfidence,
  QuestionTelemetryInput,
  ScratchpadStroke,
  TelemetryEventRecord,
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

  // Answered correctly: detect lucky_guess (用时异常短 + 正确 + 同 KC 变式失败 / 极速盲选 / 自标蒙对)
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

const DEFAULT_DRAFT: QuestionDraftState = {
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
      } else if (explainOpenedAtRef.current[qKey]) {
        const addedSec = Math.max(
          1,
          Math.round((now - explainOpenedAtRef.current[qKey]!) / 1000)
        );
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

interface TelemetryObserverCardProps {
  qKey: string;
  active: boolean;
  onVisibilityChange: (qKey: string, visible: boolean) => void;
  className?: string;
  children: React.ReactNode;
}

export const TelemetryObserverCard: React.FC<TelemetryObserverCardProps> = ({
  qKey,
  active,
  onVisibilityChange,
  className = '',
  children,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !active || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          onVisibilityChange(qKey, entry.isIntersecting);
        });
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      onVisibilityChange(qKey, false);
    };
  }, [qKey, active, onVisibilityChange]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

export const ScratchpadMiniPreview: React.FC<{
  strokes?: ScratchpadStroke[];
  className?: string;
}> = ({ strokes, className = 'h-10 w-24' }) => {
  if (!strokes || strokes.length === 0) return null;
  return (
    <svg
      viewBox="0 0 320 120"
      className={`rounded border border-slate-200 bg-[#FDFBF7] ${className}`}
      aria-label="草稿笔迹缩略图"
    >
      {strokes.map((st, idx) => (
        <polyline
          key={idx}
          fill="none"
          stroke={st.color || '#1e293b'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={st.points.map(([x, y]) => `${x},${y}`).join(' ')}
        />
      ))}
    </svg>
  );
};

interface InlineScratchpadProps {
  strokes: ScratchpadStroke[];
  note: string;
  onAddStroke: (stroke: ScratchpadStroke) => void;
  onClear: () => void;
  onChangeNote: (note: string) => void;
}

const InlineScratchpad: React.FC<InlineScratchpadProps> = ({
  strokes,
  note,
  onAddStroke,
  onClear,
  onChangeNote,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drawingPts, setDrawingPts] = useState<[number, number][] | null>(null);

  const toViewBoxPoint = (clientX: number, clientY: number): [number, number] | null => {
    const el = svgRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.round(((clientX - rect.left) / rect.width) * 320);
    const y = Math.round(((clientY - rect.top) / rect.height) * 120);
    return [Math.max(0, Math.min(320, x)), Math.max(0, Math.min(120, y))];
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-[#FDFBF7] p-2.5 space-y-2">
      <div className="flex items-center justify-between text-[11px] text-slate-600">
        <span className="font-semibold flex items-center gap-1">
          <PenTool className="h-3 w-3 text-blue-700" />
          草稿演算板（自动计入遥测笔迹 · {strokes.length} 笔）
        </span>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 cursor-pointer"
        >
          <Eraser className="h-3 w-3" />
          <span>清空草稿</span>
        </button>
      </div>
      <svg
        ref={svgRef}
        viewBox="0 0 320 120"
        onPointerDown={(e) => {
          const pt = toViewBoxPoint(e.clientX, e.clientY);
          if (pt) {
            (e.target as Element).setPointerCapture?.(e.pointerId);
            setDrawingPts([pt]);
          }
        }}
        onPointerMove={(e) => {
          if (!drawingPts) return;
          const pt = toViewBoxPoint(e.clientX, e.clientY);
          if (pt) setDrawingPts((prev) => (prev ? [...prev, pt] : [pt]));
        }}
        onPointerUp={() => {
          if (drawingPts && drawingPts.length >= 2) {
            onAddStroke({ points: drawingPts, color: '#0f172a' });
          }
          setDrawingPts(null);
        }}
        className="w-full h-28 rounded border border-dashed border-slate-300 bg-white touch-none cursor-crosshair"
      >
        <line x1="0" y1="60" x2="320" y2="60" stroke="#f1f5f9" strokeWidth="1" />
        <line x1="160" y1="0" x2="160" y2="120" stroke="#f1f5f9" strokeWidth="1" />
        {strokes.map((st, idx) => (
          <polyline
            key={idx}
            fill="none"
            stroke={st.color || '#0f172a'}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={st.points.map(([x, y]) => `${x},${y}`).join(' ')}
          />
        ))}
        {drawingPts && drawingPts.length >= 2 && (
          <polyline
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={drawingPts.map(([x, y]) => `${x},${y}`).join(' ')}
          />
        )}
      </svg>
      <input
        type="text"
        value={note}
        onChange={(e) => onChangeNote(e.target.value)}
        placeholder="顺手写一句核心式或卡点备注（如 F=BIL / 漏看标况）..."
        className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none"
      />
    </div>
  );
};

interface TelemetryConfirmBarProps {
  qKey: string;
  draft: QuestionDraftState;
  isMulti?: boolean;
  elapsedSec: number;
  helpHintText?: string;
  explanationText?: string;
  onSelectConfidence: (confidence: QuestionConfidence) => void;
  onRequestHelp?: (helpType: TelemetryHelpType) => void;
  onViewExplanation?: (open: boolean) => void;
  onAddScratchStroke?: (stroke: ScratchpadStroke) => void;
  onClearScratchpad?: () => void;
  onChangeScratchNote?: (note: string) => void;
  onSubmit: () => void;
}

const CONFIDENCE_OPTIONS: { key: QuestionConfidence; label: string }[] = [
  { key: 'sure', label: '确定' },
  { key: 'unsure', label: '有点犹豫' },
  { key: 'guess', label: '有点蒙' },
];

export const TelemetryConfirmBar: React.FC<TelemetryConfirmBarProps> = ({
  draft,
  isMulti = false,
  elapsedSec,
  helpHintText,
  explanationText,
  onSelectConfidence,
  onRequestHelp,
  onViewExplanation,
  onAddScratchStroke,
  onClearScratchpad,
  onChangeScratchNote,
  onSubmit,
}) => {
  const [scratchOpen, setScratchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [explainOpen, setExplainOpen] = useState(false);

  const hasSelection = isMulti
    ? draft.pickedMulti.length > 0
    : draft.pickedSingle !== undefined;
  const hasRichDraft =
    scratchOpen ||
    helpOpen ||
    explainOpen ||
    draft.scratchpadStrokes.length > 0 ||
    draft.helpRequested ||
    draft.viewedExplanation;

  // Always offer compact scratchpad & help trigger even before option pick, or full bar once picked
  if (
    !hasSelection &&
    !hasRichDraft &&
    !onAddScratchStroke &&
    !onRequestHelp &&
    !onViewExplanation
  ) {
    return null;
  }

  const pickedText = hasSelection
    ? isMulti
      ? draft.pickedMulti.map((i) => ['A', 'B', 'C', 'D'][i] || String(i + 1)).join('')
      : ['A', 'B', 'C', 'D'][draft.pickedSingle!] || String((draft.pickedSingle ?? 0) + 1)
    : null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-slate-600">
          {pickedText ? (
            <span className="font-semibold text-slate-900">
              已预选 <span className="font-mono-num text-blue-700">{pickedText}</span>
            </span>
          ) : (
            <span className="text-[11px] font-medium text-slate-500">遥测采集就绪</span>
          )}
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-slate-500">
            <Clock className="h-3 w-3" /> {elapsedSec}s
          </span>
          {draft.pausePoints.length > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-slate-600">
                <PauseCircle className="h-3 w-3 text-amber-600" /> 停顿 {draft.pausePoints.length} 处
              </span>
            </>
          )}
          {draft.switches > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-amber-700 font-medium">
                <RefreshCw className="h-3 w-3" /> 改选 {draft.switches} 次
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onAddScratchStroke && (
            <button
              type="button"
              onClick={() => setScratchOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                scratchOpen || draft.scratchpadStrokes.length > 0
                  ? 'border-blue-300 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              <PenTool className="h-3 w-3" />
              <span>
                {draft.scratchpadStrokes.length > 0
                  ? `草稿(${draft.scratchpadStrokes.length}笔)`
                  : '草稿演算'}
              </span>
            </button>
          )}
          {onRequestHelp && (
            <button
              type="button"
              onClick={() => {
                if (!helpOpen) onRequestHelp('textbook_hint');
                setHelpOpen((v) => !v);
              }}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                helpOpen || draft.helpRequested
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              <HelpCircle className="h-3 w-3" />
              <span>{draft.helpRequested ? '已求助支架' : '求助提示'}</span>
            </button>
          )}
          {onViewExplanation && (
            <button
              type="button"
              onClick={() => {
                const next = !explainOpen;
                onViewExplanation(next);
                setExplainOpen(next);
              }}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                explainOpen || draft.viewedExplanation
                  ? 'border-cyan-300 bg-cyan-50 text-cyan-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-3 w-3" />
              <span>{draft.viewedExplanation ? '已看解析' : '看解析'}</span>
            </button>
          )}

          {hasSelection && (
            <>
              <div className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                {CONFIDENCE_OPTIONS.map((opt) => {
                  const active = draft.confidence === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => onSelectConfidence(opt.key)}
                      className={`rounded px-2 py-0.5 font-medium cursor-pointer transition-colors ${
                        active
                          ? opt.key === 'sure'
                            ? 'bg-emerald-600 text-white'
                            : opt.key === 'unsure'
                            ? 'bg-amber-600 text-white'
                            : 'bg-orange-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onSubmit}
                className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>确认提交</span>
              </button>
            </>
          )}
        </div>
      </div>

      {helpOpen && (
        <div className="rounded border border-amber-200 bg-amber-50/60 px-2.5 py-2 text-[11px] text-amber-950">
          <span className="font-bold">KC 思路支架（已计入“求助”遥测）：</span>
          {helpHintText || '先圈出题干限定条件，并确认本题属于哪一条前置定律/守恒式，再代入边界极值检验。'}
        </div>
      )}

      {explainOpen && (
        <div className="rounded border border-cyan-200 bg-cyan-50/50 px-2.5 py-2 text-[11px] text-cyan-950 leading-relaxed">
          <span className="font-bold">解析依据预览（已计入“看解析”遥测）：</span>
          {explanationText || '核对核心定理适用条件、隐含边界及单位量纲，再自行重新推导一遍。'}
        </div>
      )}

      {scratchOpen && onAddScratchStroke && onClearScratchpad && onChangeScratchNote && (
        <InlineScratchpad
          strokes={draft.scratchpadStrokes}
          note={draft.scratchpadNote}
          onAddStroke={onAddScratchStroke}
          onClear={onClearScratchpad}
          onChangeNote={onChangeScratchNote}
        />
      )}
    </div>
  );
};

export const QuestionTwinCornerBadge: React.FC<{
  telemetry?: QuestionAttemptTelemetry | TelemetryEventRecord;
  resolvedEvent?: {
    masteryClass: CognitiveMasteryClass;
    stabilityScore: number;
    reasonText: string;
    isTransferContext?: boolean;
    ok?: boolean;
  };
}> = ({ telemetry, resolvedEvent }) => {
  const effectiveClass = resolvedEvent?.masteryClass ?? telemetry?.masteryClass;
  if (!effectiveClass) return null;

  const reason = resolvedEvent?.reasonText ?? telemetry?.reasonText ?? '';
  const isTransferFail =
    Boolean(resolvedEvent?.isTransferContext ?? telemetry?.isTransferContext) &&
    resolvedEvent?.ok === false;

  if (effectiveClass === 'lucky_guess') {
    return (
      <span
        title={reason}
        className="inline-flex items-center rounded border border-rose-400 bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-800 whitespace-nowrap shrink-0"
      >
        这题你蒙对了
      </span>
    );
  }

  if (isTransferFail) {
    return (
      <span
        title={reason}
        className="inline-flex items-center rounded border border-rose-400 bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-900 whitespace-nowrap shrink-0"
      >
        迁移失守 · 换情境崩
      </span>
    );
  }

  if (effectiveClass === 'pseudo_mastery') {
    return (
      <span
        title={reason}
        className="inline-flex items-center rounded border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-800 whitespace-nowrap shrink-0"
      >
        假会警报
      </span>
    );
  }

  if (effectiveClass === 'true_mastery') {
    const stab = resolvedEvent?.stabilityScore ?? telemetry?.stabilityScore ?? 85;
    return (
      <span
        title={reason}
        className="font-mono-num text-[11px] font-semibold text-emerald-700 whitespace-nowrap shrink-0"
      >
        真会 · {stab}%
      </span>
    );
  }

  return (
    <span
      title={reason}
      className="text-[11px] font-semibold text-rose-700 whitespace-nowrap shrink-0"
    >
      未掌握
    </span>
  );
};

export const TelemetryResultStrip: React.FC<{
  telemetry?: QuestionAttemptTelemetry;
  resolvedEvent?: {
    masteryClass: CognitiveMasteryClass;
    stabilityScore: number;
    reasonText: string;
  };
}> = ({ telemetry, resolvedEvent }) => {
  if (!telemetry && !resolvedEvent) return null;
  const effectiveClass = resolvedEvent?.masteryClass ?? telemetry?.masteryClass ?? 'unmastered';
  const meta = MASTERY_CLASS_META[effectiveClass];
  const reasonText = resolvedEvent?.reasonText ?? telemetry?.reasonText ?? meta.desc;
  const stabilityScore = resolvedEvent?.stabilityScore ?? telemetry?.stabilityScore ?? 0;

  return (
    <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`font-bold ${
            effectiveClass === 'lucky_guess' ? 'text-rose-700' : meta.textCls
          }`}
        >
          {effectiveClass === 'lucky_guess'
            ? '孪生警报：这题你蒙对了'
            : effectiveClass === 'pseudo_mastery'
            ? '孪生警报：假会（脆弱通过）'
            : `孪生判定：${meta.short}`}
        </span>
        {telemetry?.kcId && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num font-semibold text-blue-700">
              {telemetry.kcId}
            </span>
          </>
        )}
        {telemetry && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-slate-600">
              用时 {telemetry.timeSec}s
            </span>
          </>
        )}
        {(telemetry?.pauseCount ?? 0) > 0 && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-slate-600">
              停顿 {telemetry?.pauseCount} 处
            </span>
          </>
        )}
        {telemetry && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num text-slate-600">
              改选 {telemetry.answerSwitches} 次
            </span>
          </>
        )}
        {telemetry?.helpRequested && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-amber-700 font-medium">曾求助</span>
          </>
        )}
        {telemetry?.viewedExplanation && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-0.5 text-slate-600">
              <Eye className="h-3 w-3" /> 看解析
            </span>
          </>
        )}
        {telemetry?.hasScratchpad && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-0.5 text-blue-700 font-medium">
              <PenTool className="h-3 w-3" /> 有草稿({telemetry.scratchpadStrokeCount || 1}笔)
            </span>
          </>
        )}
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span className="text-slate-500">{reasonText}</span>
      </div>
      <div className="flex items-center gap-2">
        <ScratchpadMiniPreview strokes={telemetry?.scratchpadStrokes} className="h-7 w-16" />
        <span className={`inline-flex items-center gap-1 font-mono-num font-bold ${meta.textCls}`}>
          <HelpCircle className="h-3 w-3" />
          稳固度 {stabilityScore}%
        </span>
      </div>
    </div>
  );
};
