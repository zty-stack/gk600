import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_ENGINE_CONFIG,
  LESSON_CHAP,
  STAGE_TARGET_600,
  SUBJECTS,
  addDays,
  createDefaultState,
  todayIso,
} from '../data/meta';
import {
  CalibrationRecord,
  EngineConfig,
  EnergyCheckIn,
  FsrsRating,
  FullSimulationRecord,
  Lesson,
  MoodLevel,
  OralExplain30Record,
  PrivacySharingConfig,
  QuestionAttemptTelemetry,
  QuestionTelemetryInput,
  RealExamItem,
  RubricLossLogEntry,
  SavedMaterialSnippet,
  SichuanDrillItem,
  SubjectKey,
  TelemetryEventRecord,
  WorkbenchState,
} from '../types/workbench';
import { normalizeCausalRootId } from '../domain/causalRoot';
import {
  loadStateFromStorage,
  sanitizeAndMigrateState,
  saveStateToStorage,
} from '../utils/storage';
import { createSnapshot, SnapshotReason } from '../utils/backupStore';
import { classifyQuestionAttempt } from '../utils/questionTelemetry';
import { computeMistakeNextFsrs, computeNextFsrsState } from '../utils/fsrsEngine';
import {
  RoiMicroQuizQuestion,
  RoiTargetItem,
  computeClosedLoopCalibration,
} from '../utils/roiEngine';
import { buildDefaultEnergyCheckIn } from '../utils/energyScheduler';

export type BannerTone = 'info' | 'success' | 'error';

export interface BannerState {
  text: string;
  tone: BannerTone;
}

const TRANSFER_RE =
  /情境|实际|生活|科学前沿|新材料|航天|新能源|生物工程|工艺|流程|实验设计|实验探究|图像|曲线|新高考|模型|迁移/;

function isTransferContextStem(text?: string): boolean {
  return Boolean(text && TRANSFER_RE.test(text));
}

function fallbackKcId(opts: { subj: SubjectKey; chapId?: string; lessonId?: string }): string {
  if (opts.chapId) return `KC-${opts.subj.toUpperCase()}-${opts.chapId}`;
  if (opts.lessonId) return `KC-${opts.subj.toUpperCase()}-${opts.lessonId}`;
  return `KC-${opts.subj.toUpperCase()}-01`;
}

function hasPriorMastery(
  prev: WorkbenchState,
  chapId?: string,
  lessonId?: string
): boolean {
  const chapIds = new Set<string>();
  if (chapId) chapIds.add(chapId);
  if (lessonId) {
    if (prev.lessons[lessonId]) return true;
    if ((prev.recallScores[lessonId]?.score || 0) >= 80) return true;
    (LESSON_CHAP[lessonId] || []).forEach((cid) => chapIds.add(cid));
  }
  for (const cid of chapIds) {
    if (Object.entries(prev.pts).some(([k, v]) => k.startsWith(`${cid}:`) && v === 2)) {
      return true;
    }
  }
  return false;
}

export function appendMistakeRecord(
  prev: WorkbenchState,
  today: string,
  payload: {
    subj: SubjectKey;
    chapId?: string;
    lessonId?: string;
    kcId?: string;
    telemetryEventId?: string;
    source: string;
    q: string;
    myChoice?: string;
    correctChoice: string;
    why: string;
    trap: string;
  }
): WorkbenchState {
  const resolvedKcId =
    payload.kcId ||
    fallbackKcId({ subj: payload.subj, chapId: payload.chapId, lessonId: payload.lessonId });
  const dup = prev.wrongs.some((w) => w.q === payload.q && !w.mastered);
  const nextTrap = {
    ...prev.trapStat,
    [payload.trap]: (prev.trapStat[payload.trap] || 0) + 1,
  };
  if (dup) return { ...prev, trapStat: nextTrap };
  return {
    ...prev,
    trapStat: nextTrap,
    wrongs: [
      {
        id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        subj: payload.subj,
        chapId: payload.chapId,
        lessonId: payload.lessonId,
        kcId: resolvedKcId,
        telemetryEventId: payload.telemetryEventId,
        source: payload.source,
        q: payload.q,
        myChoice: payload.myChoice,
        correctChoice: payload.correctChoice,
        why: payload.why,
        trap: payload.trap,
        causalRootId: normalizeCausalRootId(undefined, payload.trap),
        addedAt: today,
        nextReviewAt: addDays(today, 1),
        reviewCount: 0,
        mastered: false,
      },
      ...prev.wrongs,
    ],
  };
}

export function buildTelemetryRecord(
  prev: WorkbenchState,
  today: string,
  opts: {
    key: string;
    sourceKind: 'quiz' | 'drill' | 'real' | 'municipal';
    subj: SubjectKey;
    chapId?: string;
    lessonId?: string;
    realItemId?: string;
    drillItemId?: string;
    label: string;
    ok: boolean;
    difficulty?: '易' | '中' | '难' | 1 | 2 | 3;
    isVariant?: boolean;
    isTransferContext?: boolean;
    trap?: string;
    input?: QuestionTelemetryInput;
  }
): { rec: QuestionAttemptTelemetry; streamEvent: TelemetryEventRecord } {
  const timeSec = Math.max(1, Math.round(opts.input?.timeSec ?? 18));
  const hesitationCount = Math.max(0, Math.round(opts.input?.hesitationCount ?? 0));
  const answerSwitches = Math.max(0, Math.round(opts.input?.answerSwitches ?? 0));
  const confidence = opts.input?.confidence || 'sure';
  const pausePoints = opts.input?.pausePoints || [];
  const pauseCount = opts.input?.pauseCount ?? pausePoints.length;
  const longestPauseSec =
    opts.input?.longestPauseSec ??
    pausePoints.reduce((mx, p) => Math.max(mx, p.durationSec), 0);
  const viewedExplanation = Boolean(opts.input?.viewedExplanation);
  const explanationViewSec = Math.max(0, Math.round(opts.input?.explanationViewSec ?? 0));
  const helpRequested = Boolean(opts.input?.helpRequested);
  const helpCount = Math.max(0, Math.round(opts.input?.helpCount ?? (helpRequested ? 1 : 0)));
  const helpTypes = opts.input?.helpTypes || [];
  const scratchpadStrokes = opts.input?.scratchpadStrokes;
  const scratchpadStrokeCount =
    opts.input?.scratchpadStrokeCount ?? (scratchpadStrokes?.length || 0);
  const scratchpadNote = opts.input?.scratchpadNote;
  const hasScratchpad = Boolean(
    opts.input?.hasScratchpad || scratchpadStrokeCount > 0 || (scratchpadNote && scratchpadNote.trim())
  );
  const kcId = fallbackKcId({ subj: opts.subj, chapId: opts.chapId, lessonId: opts.lessonId });
  const inferredVariant =
    opts.isVariant ??
    Boolean(
      opts.difficulty === 2 ||
        opts.difficulty === 3 ||
        opts.difficulty === '中' ||
        opts.difficulty === '难' ||
        opts.sourceKind === 'drill' ||
        opts.sourceKind === 'real' ||
        opts.sourceKind === 'municipal'
    );
  const inferredTransfer = opts.isTransferContext ?? isTransferContextStem(opts.label);
  const sameKcVariantFailed =
    (prev.telemetryStream || []).some((ev) => ev.kcId === kcId && !ev.ok) ||
    Object.values(prev.telemetry || {}).some((t) => t.kcId === kcId && !t.ok) ||
    prev.wrongs.some((w) => !w.mastered && w.kcId === kcId);

  const cls = classifyQuestionAttempt({
    ok: opts.ok,
    timeSec,
    hesitationCount,
    answerSwitches,
    confidence,
    difficulty: opts.difficulty,
    priorMasteryFlag: hasPriorMastery(prev, opts.chapId, opts.lessonId),
    pauseCount,
    longestPauseSec,
    helpRequested,
    viewedExplanation,
    sameKcVariantFailed,
    isTransferContext: inferredTransfer,
  });

  const eventId = `tel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const rec: QuestionAttemptTelemetry = {
    key: opts.key,
    sourceKind: opts.sourceKind,
    subj: opts.subj,
    chapId: opts.chapId,
    lessonId: opts.lessonId,
    kcId,
    label: opts.label,
    ok: opts.ok,
    difficulty: opts.difficulty,
    isVariant: inferredVariant,
    isTransferContext: inferredTransfer,
    timeSec,
    hesitationCount,
    answerSwitches,
    confidence,
    trap: opts.trap,
    masteryClass: cls.masteryClass,
    stabilityScore: cls.stabilityScore,
    reasonText: cls.reasonText,
    recordedAt: today,
    pausePoints,
    pauseCount,
    longestPauseSec,
    viewedExplanation,
    explanationViewSec,
    helpRequested,
    helpCount,
    helpTypes,
    hasScratchpad,
    scratchpadStrokeCount,
    scratchpadStrokes,
    scratchpadNote,
  };
  return {
    rec,
    streamEvent: {
      ...rec,
      kcId,
      pausePoints,
      pauseCount,
      longestPauseSec,
      viewedExplanation,
      explanationViewSec,
      helpRequested,
      helpCount,
      helpTypes,
      hasScratchpad,
      scratchpadStrokeCount,
      id: eventId,
      qKey: opts.key,
    },
  };
}

export function useWorkbenchState() {
  const [state, setState] = useState<WorkbenchState>(() => loadStateFromStorage());
  const [banner, setBannerState] = useState<BannerState | null>(null);
  const latestStateRef = useRef(state);
  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  const setBanner = (text: string | null, tone: BannerTone = 'info') => {
    if (!text) {
      setBannerState(null);
      return;
    }
    const inferredTone: BannerTone =
      tone !== 'info'
        ? tone
        : /失败|错误|已满|不可|警告/.test(text)
        ? 'error'
        : /成功|完成|已保存|已确认|通过|已记录|已恢复|已重置/.test(text)
        ? 'success'
        : 'info';
    setBannerState({ text, tone: inferredTone });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveStateToStorage(latestStateRef.current, (errMsg) => setBanner(errMsg, 'error'));
    }, 450);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const flush = () => {
      saveStateToStorage(latestStateRef.current);
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, []);

  useEffect(() => {
    if (!banner) return;
    const dur = banner.tone === 'error' ? 5200 : 3400;
    const t = window.setTimeout(() => setBannerState(null), dur);
    return () => window.clearTimeout(t);
  }, [banner]);

  const today = todayIso();

  const handleToggleTask = (dateStr: string, taskId: string) => {
    setState((prev) => {
      const cur = prev.done[dateStr] || [];
      const next = cur.includes(taskId)
        ? cur.filter((id) => id !== taskId)
        : [...cur, taskId];
      return { ...prev, done: { ...prev.done, [dateStr]: next } };
    });
  };

  const handleLogPomo = (dateStr: string, minutes: number) => {
    setState((prev) => ({
      ...prev,
      pomo: { ...prev.pomo, [dateStr]: (prev.pomo[dateStr] || 0) + 1 },
    }));
    setBanner(`已完成 1 个 ${minutes} 分钟专注块`, 'success');
  };

  const handleToggleLessonDone = (id: string) => {
    setState((prev) => {
      const next = { ...prev.lessons };
      if (next[id]) delete next[id];
      else next[id] = true;
      return { ...prev, lessons: next };
    });
  };

  const handleAnswerLessonQuiz = (
    lesson: Lesson,
    qi: number,
    picked: number,
    telemetryInput?: QuestionTelemetryInput
  ) => {
    const q = lesson.quiz[qi];
    if (!q) return;
    const key = `${lesson.id}:${qi}`;
    const ok = picked === q.a;
    setState((prev) => {
      if (prev.quiz[key]) return prev;
      const matchedTrap = !ok ? q.traps?.find((tr) => tr.oi === picked) : undefined;
      const trap = !ok ? matchedTrap?.t || '概念混淆' : undefined;
      const linkedChapId = LESSON_CHAP[lesson.id]?.[0];
      const { rec, streamEvent } = buildTelemetryRecord(prev, today, {
        key: `quiz:${key}`,
        sourceKind: 'quiz',
        subj: lesson.chain,
        chapId: linkedChapId,
        lessonId: lesson.id,
        label: `第 ${lesson.no} 讲自测 Q${qi + 1}`,
        ok,
        difficulty: q.d,
        isVariant: q.d >= 2,
        isTransferContext: isTransferContextStem(q.q),
        trap,
        input: telemetryInput,
      });
      let next: WorkbenchState = {
        ...prev,
        quiz: { ...prev.quiz, [key]: { picked, ok } },
        telemetry: { ...(prev.telemetry || {}), [rec.key]: rec },
        telemetryStream: [streamEvent, ...(prev.telemetryStream || [])].slice(0, 400),
      };
      if (!ok) {
        next = appendMistakeRecord(next, today, {
          subj: lesson.chain,
          chapId: linkedChapId,
          lessonId: lesson.id,
          kcId: rec.kcId,
          telemetryEventId: streamEvent.id,
          source: `第 ${lesson.no} 讲自测 Q${qi + 1}`,
          q: q.q,
          myChoice: q.opts[picked],
          correctChoice: q.opts[q.a] || '',
          why: matchedTrap?.x ? `${matchedTrap.x}｜${q.why}` : q.why,
          trap: trap || '概念混淆',
        });
      }
      return next;
    });
  };

  const handleSaveRecallScore = (lessonId: string, score: number, verdict: string) => {
    setState((prev) => {
      const old = prev.recallScores[lessonId];
      const best = old && old.score > score ? old.score : score;
      return {
        ...prev,
        recallScores: {
          ...prev.recallScores,
          [lessonId]: { score: best, date: today, verdict },
        },
      };
    });
  };

  const handleSaveOralExplain30 = (
    lessonId: string,
    payload: Omit<OralExplain30Record, 'lessonId' | 'date'>
  ) => {
    setState((prev) => {
      const chapId = LESSON_CHAP[lessonId]?.[0];
      const kcId = payload.kcId || fallbackKcId({ lessonId, chapId, subj: 'phy' });
      const record: OralExplain30Record = { ...payload, lessonId, kcId, date: today };
      const oldRecall = prev.recallScores[lessonId];
      return {
        ...prev,
        oralExplain30: { ...(prev.oralExplain30 || {}), [lessonId]: record },
        recallScores: {
          ...prev.recallScores,
          [lessonId]: {
            score: payload.unclear
              ? Math.min(oldRecall?.score ?? payload.score, payload.score)
              : Math.max(oldRecall?.score ?? 0, payload.score),
            date: today,
            verdict: payload.unclear
              ? `30s口述不清（假会警报 · ${payload.durationSec}s）`
              : `30s口述通过（${payload.durationSec}s）`,
          },
        },
      };
    });
    setBanner(
      payload.unclear
        ? '已触发「30 秒口述不清 · 假会警报」，已下调提取强度'
        : `30 秒口述自检通过（用时 ${payload.durationSec}s）`,
      payload.unclear ? 'info' : 'success'
    );
  };

  const handleUpdateScores = (
    kind: 'base' | 'stageTarget' | 'target',
    subj: SubjectKey,
    val: number
  ) => {
    setState((prev) => {
      const cur = kind === 'stageTarget' ? prev.stageTarget || STAGE_TARGET_600 : prev[kind];
      return { ...prev, [kind]: { ...cur, [subj]: val } };
    });
  };

  const handleApplyCalibration = (patch: {
    base: Record<SubjectKey, number>;
    stageTarget: Record<SubjectKey, number>;
    sprint: { startDate: string; examDate: string };
    weakChaps: string[];
  }) => {
    setState((prev) => {
      const nextPts = { ...prev.pts };
      patch.weakChaps.forEach((cid) => {
        if (nextPts[`${cid}:0`] === undefined) {
          nextPts[`${cid}:0`] = 0;
        }
      });
      const cal: CalibrationRecord = {
        calibrated: true,
        calibratedAt: today,
        method: 'manual',
      };
      return {
        ...prev,
        base: patch.base,
        stageTarget: patch.stageTarget,
        sprint: patch.sprint,
        pts: nextPts,
        calibration: cal,
      };
    });
    setBanner('基线与冲刺周期校准已保存，今日主线与性价比榜已更新', 'success');
  };

  const handleUpdateSprint = (sprint: { startDate: string; examDate: string }) => {
    setState((prev) => ({ ...prev, sprint }));
    setBanner('已更新冲刺起止日期', 'success');
  };

  const handleTogglePoint = (chapId: string, ptIdx: number) => {
    const key = `${chapId}:${ptIdx}`;
    setState((prev) => ({
      ...prev,
      pts: { ...prev.pts, [key]: (((prev.pts[key] || 0) + 1) % 3) as 0 | 1 | 2 },
    }));
  };

  const handleSetPointMastery = (chapId: string, ptIdx: number, val: 0 | 1 | 2) => {
    const key = `${chapId}:${ptIdx}`;
    setState((prev) => ({ ...prev, pts: { ...prev.pts, [key]: val } }));
    const label = val === 2 ? '熟' : val === 1 ? '模糊' : '未掌握';
    setBanner(`已标记该考点为「${label}」并重算优先级`, 'success');
  };

  const handleAnswerDrill = (
    item: SichuanDrillItem,
    picked: number,
    telemetryInput?: QuestionTelemetryInput
  ) => {
    if (state.drill[item.id]) return;
    const ok = picked === item.a;
    setState((prev) => {
      const trap = !ok ? item.traps[picked] || '概念混淆' : undefined;
      const { rec, streamEvent } = buildTelemetryRecord(prev, today, {
        key: `drill:${item.id}`,
        sourceKind: 'drill',
        subj: item.subj,
        chapId: item.chapId,
        lessonId: item.lessonId,
        drillItemId: item.id,
        label: `四川对标特训 · ${item.tag}`,
        ok,
        difficulty: item.difficulty,
        isVariant: true,
        isTransferContext: isTransferContextStem(`${item.tag} ${item.q}`),
        trap,
        input: telemetryInput,
      });
      let next: WorkbenchState = {
        ...prev,
        drill: { ...prev.drill, [item.id]: { picked, ok } },
        telemetry: { ...(prev.telemetry || {}), [rec.key]: rec },
        telemetryStream: [streamEvent, ...(prev.telemetryStream || [])].slice(0, 400),
      };
      if (!ok) {
        next = appendMistakeRecord(next, today, {
          subj: item.subj,
          chapId: item.chapId,
          lessonId: item.lessonId,
          kcId: rec.kcId,
          telemetryEventId: streamEvent.id,
          source: `四川对标特训 · ${item.tag}`,
          q: item.q,
          myChoice: item.opts[picked],
          correctChoice: item.opts[item.a] || '',
          why: `${item.why}（避坑：${item.pitfall}）`,
          trap: trap || '概念混淆',
        });
      }
      return next;
    });
  };

  const handleAnswerRealMcq = (
    item: RealExamItem,
    year: number,
    picked: number | number[],
    telemetryInput?: QuestionTelemetryInput
  ) => {
    setState((prev) => {
      const correctArr = Array.isArray(item.a) ? item.a : [item.a as number];
      const pickedArr = Array.isArray(picked) ? picked : [picked];
      const ok =
        correctArr.length === pickedArr.length &&
        correctArr.every((v) => pickedArr.includes(v));
      const metaItem = item as RealExamItem & { city?: string; round?: string };
      const isMunicipal = Boolean(metaItem.city && metaItem.round);
      const sourceLabel = isMunicipal
        ? `${metaItem.city}·${metaItem.round}·第${item.no}题`
        : `${year}真题 第${item.no}题`;
      const inferredTrap = !ok
        ? telemetryInput?.trap ||
          (item.type === 'multi' ? '以偏概全' : item.difficulty === '难' ? '推导跳步' : '审题失误')
        : undefined;
      const { rec, streamEvent } = buildTelemetryRecord(prev, today, {
        key: `${isMunicipal ? 'municipal' : 'real'}:${item.id}`,
        sourceKind: isMunicipal ? 'municipal' : 'real',
        subj: item.subj,
        chapId: item.chapId,
        lessonId: item.lesson,
        realItemId: item.id,
        label: sourceLabel,
        ok,
        difficulty: item.difficulty,
        isVariant: true,
        isTransferContext: isTransferContextStem(`${(item.knowledgeTags || []).join(' ')} ${item.q}`),
        trap: inferredTrap,
        input: telemetryInput,
      });

      let next: WorkbenchState = {
        ...prev,
        real: { ...prev.real, [item.id]: picked },
        telemetry: { ...(prev.telemetry || {}), [rec.key]: rec },
        telemetryStream: [streamEvent, ...(prev.telemetryStream || [])].slice(0, 400),
      };
      if (!ok && item.opts) {
        next = appendMistakeRecord(next, today, {
          subj: item.subj,
          lessonId: item.lesson,
          chapId: item.chapId,
          kcId: rec.kcId,
          telemetryEventId: streamEvent.id,
          source: sourceLabel,
          q: item.q,
          myChoice: pickedArr.map((i) => item.opts![i]).join(' / '),
          correctChoice: correctArr.map((i) => item.opts![i]).join(' / '),
          why: item.why || '对照真题解析复盘',
          trap: inferredTrap || '审题失误',
        });
      }
      return next;
    });
  };

  const handleGradeCard = (cardIdx: number, rating: FsrsRating, retrievalPct?: number) => {
    const key = String(cardIdx);
    setState((prev) => ({
      ...prev,
      cardState: {
        ...prev.cardState,
        [key]: computeNextFsrsState(
          prev.cardState[key],
          rating,
          today,
          retrievalPct,
          prev.engineConfig?.fsrsTargetRetention ?? 0.9
        ),
      },
    }));
  };

  const handleReviewMistake = (
    id: string,
    masteredOrRating: boolean | FsrsRating,
    selfConfirmed?: boolean
  ) => {
    setState((prev) => ({
      ...prev,
      wrongs: prev.wrongs.map((w) => {
        if (w.id !== id) return w;
        if (typeof masteredOrRating === 'number') {
          const updatedFsrs = computeMistakeNextFsrs(w, masteredOrRating, today, {
            selfConfirmed,
            targetRetention: prev.engineConfig?.fsrsTargetRetention ?? 0.9,
          });
          return { ...w, ...updatedFsrs };
        }
        const intervals = [1, 3, 7, 15];
        const nextCnt = w.reviewCount + 1;
        const days = intervals[Math.min(intervals.length - 1, nextCnt)] || 7;
        return {
          ...w,
          mastered: masteredOrRating,
          reviewCount: nextCnt,
          nextReviewAt: masteredOrRating ? w.nextReviewAt : addDays(today, days),
        };
      }),
    }));
  };

  const handleDeleteMistake = (id: string) => {
    setState((prev) => ({
      ...prev,
      wrongs: prev.wrongs.filter((w) => w.id !== id),
    }));
  };

  const handleAddExam = (exam: { id: string; name: string; date: string; scores: Record<SubjectKey, number> }) => {
    setState((prev) => ({ ...prev, exams: [...prev.exams, exam] }));
    setBanner(`已记录模考「${exam.name}」`, 'success');
  };

  const handleSubmitRoiCalibration = (payload: {
    target: RoiTargetItem;
    quizTotal: number;
    quizCorrect: number;
    elapsedMins: number;
    missedItems?: { question: RoiMicroQuizQuestion; pickedIdx: number }[];
  }) => {
    const kcId =
      payload.target.kcId ||
      fallbackKcId({ subj: payload.target.subj, chapId: payload.target.chapId, lessonId: payload.target.lessonId });

    const preview = computeClosedLoopCalibration({
      target: payload.target,
      existing: state.roiCalibration?.[kcId],
      quizTotal: payload.quizTotal,
      quizCorrect: payload.quizCorrect,
      elapsedMins: payload.elapsedMins,
      today,
      emaAlpha: state.engineConfig?.roiEmaAlpha,
      mCap: state.engineConfig?.roiMCap,
    });

    setState((prev) => {
      const cal = computeClosedLoopCalibration({
        target: payload.target,
        existing: prev.roiCalibration?.[kcId],
        quizTotal: payload.quizTotal,
        quizCorrect: payload.quizCorrect,
        elapsedMins: payload.elapsedMins,
        today,
        emaAlpha: prev.engineConfig?.roiEmaAlpha,
        mCap: prev.engineConfig?.roiMCap,
      });
      const perItemSec = Math.max(
        12,
        Math.round((payload.elapsedMins * 60) / Math.max(1, payload.quizTotal))
      );
      let nextState: WorkbenchState = {
        ...prev,
        pts: { ...prev.pts, [payload.target.id]: cal.nextPointMastery },
        roiCalibration: { ...(prev.roiCalibration || {}), [kcId]: cal.nextCalibration },
        roiCooldown: { ...(prev.roiCooldown || {}), [kcId]: today },
      };
      const tel = buildTelemetryRecord(nextState, today, {
        key: `roi-quiz:${kcId}:${Date.now()}`,
        sourceKind: 'quiz',
        subj: payload.target.subj,
        chapId: payload.target.chapId,
        lessonId: payload.target.lessonId,
        label: `${payload.target.questionTypeLabel} · 小测(${payload.quizCorrect}/${payload.quizTotal})`,
        ok: payload.quizCorrect === payload.quizTotal,
        trap: payload.missedItems && payload.missedItems.length > 0 ? '概念混淆' : undefined,
        input: {
          timeSec: perItemSec,
          hesitationCount: payload.quizCorrect < payload.quizTotal ? 1 : 0,
          answerSwitches: 0,
          confidence: payload.quizCorrect === payload.quizTotal ? 'sure' : 'unsure',
        },
      });
      nextState = {
        ...nextState,
        telemetry: { ...nextState.telemetry, [tel.rec.key]: tel.rec },
        telemetryStream: [tel.streamEvent, ...(nextState.telemetryStream || [])].slice(0, 400),
      };
      if (payload.missedItems && payload.missedItems.length > 0) {
        payload.missedItems.forEach(({ question, pickedIdx }) => {
          nextState = appendMistakeRecord(nextState, today, {
            subj: payload.target.subj,
            chapId: payload.target.chapId,
            lessonId: payload.target.lessonId,
            kcId,
            telemetryEventId: tel.streamEvent.id,
            source: `ROI 闭环小测 · ${question.sourceLabel}`,
            q: question.stem,
            myChoice: question.opts[pickedIdx] || `选项 ${pickedIdx + 1}`,
            correctChoice: question.opts[question.correctIdx] || `选项 ${question.correctIdx + 1}`,
            why: question.why,
            trap: question.trapByOpt?.[pickedIdx] ? '审题失误' : '概念混淆',
          });
        });
      }
      return nextState;
    });

    setBanner(
      `已校准（${kcId}）：把握度 ${preview.summary.prevConfidencePct}%→${preview.summary.nextConfidencePct}% · 耗时 ${preview.summary.prevTimeMins}→${preview.summary.nextTimeMins}m`,
      'success'
    );
  };

  const handleSaveSimulationRecord = (
    record: FullSimulationRecord,
    mistakePayloads: {
      subj: SubjectKey;
      chapId?: string;
      lessonId?: string;
      source: string;
      q: string;
      myChoice?: string;
      correctChoice: string;
      why: string;
      trap: string;
    }[]
  ) => {
    setState((prev) => {
      let next: WorkbenchState = {
        ...prev,
        simulationHistory: [record, ...(prev.simulationHistory || [])].slice(0, 30),
      };
      for (const mp of mistakePayloads) {
        next = appendMistakeRecord(next, today, mp);
      }
      return next;
    });
    setBanner(
      `套题训练完成：卷面得分率 ${record.accuracyPct ?? 0}%（权重分 ${record.weightedEarnedPoints ?? record.rawEarnedPoints}/${record.weightedTotalPoints ?? record.rawTotalPoints}），同步 ${mistakePayloads.length} 道错题`,
      'success'
    );
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `750-workbench-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBanner('已导出 JSON 备份档案', 'success');
  };

  const applyImportedState = (rawParsed: Partial<WorkbenchState>) => {
    createSnapshot(latestStateRef.current, 'before_import');
    const clean = sanitizeAndMigrateState(rawParsed);
    setState(clean);
    setBanner('已先创建导入前快照，并成功恢复档案', 'success');
  };

  const restoreFromSnapshot = (snapState: WorkbenchState) => {
    createSnapshot(latestStateRef.current, 'manual');
    setState(sanitizeAndMigrateState(snapState));
    setBanner('已从历史快照回滚档案', 'success');
  };

  const createManualSnapshot = (reason: SnapshotReason = 'manual') => {
    createSnapshot(latestStateRef.current, reason);
    setBanner('已创建本地档案快照', 'success');
  };

  const confirmSafeReset = () => {
    createSnapshot(latestStateRef.current, 'before_reset');
    setState(createDefaultState());
    setBanner('已安全重置档案（重置前状态已保留至历史快照）', 'info');
  };

  const handleSetMood = (dateStr: string, mood: MoodLevel) => {
    setState((prev) => {
      const existing = prev.energyByDate?.[dateStr] || buildDefaultEnergyCheckIn(prev, dateStr);
      return {
        ...prev,
        moodByDate: { ...(prev.moodByDate || {}), [dateStr]: mood },
        energyByDate: {
          ...(prev.energyByDate || {}),
          [dateStr]: { ...existing, mood, updatedAt: today },
        },
      };
    });
  };

  const handleUpdateEnergyCheckIn = (dateStr: string, patch: Partial<EnergyCheckIn>) => {
    setState((prev) => {
      const base = prev.energyByDate?.[dateStr] || buildDefaultEnergyCheckIn(prev, dateStr);
      const nextEntry: EnergyCheckIn = { ...base, ...patch, date: dateStr, updatedAt: today };
      return {
        ...prev,
        moodByDate: { ...(prev.moodByDate || {}), [dateStr]: nextEntry.mood },
        energyByDate: { ...(prev.energyByDate || {}), [dateStr]: nextEntry },
      };
    });
  };

  const handleLogFlowSession = (minutes: number) => {
    setState((prev) => {
      const cur = prev.flowProtectionStats || {
        protectedSessions: 0,
        protectedMinutes: 0,
        anxietyInterventions: 0,
      };
      return {
        ...prev,
        flowProtectionStats: {
          ...cur,
          protectedSessions: cur.protectedSessions + 1,
          protectedMinutes: cur.protectedMinutes + Math.max(10, minutes),
        },
      };
    });
    setBanner(`已完成 ${minutes} 分钟专注保护块`, 'success');
  };

  const handleLogAnxietyIntervention = () => {
    setState((prev) => {
      const cur = prev.flowProtectionStats || {
        protectedSessions: 0,
        protectedMinutes: 0,
        anxietyInterventions: 0,
      };
      return {
        ...prev,
        flowProtectionStats: {
          ...cur,
          anxietyInterventions: cur.anxietyInterventions + 1,
        },
      };
    });
    setBanner('已切换为轻量稳分保护节奏', 'info');
  };

  const handleUpdateEngineConfig = (patch: Partial<EngineConfig>) => {
    setState((prev) => ({
      ...prev,
      engineConfig: { ...DEFAULT_ENGINE_CONFIG, ...(prev.engineConfig || {}), ...patch },
    }));
    setBanner('已保存实时引擎参数', 'success');
  };

  const handleResolveTwinAlert = (alertId: string) => {
    setState((prev) => {
      const cur = prev.resolvedTwinAlerts || [];
      if (cur.includes(alertId)) return prev;
      return { ...prev, resolvedTwinAlerts: [...cur, alertId] };
    });
    setBanner('已通过变式消警，漏洞关闭率已更新', 'success');
  };

  const handleRecordImmunityCheck = (rawRootId: string) => {
    const rootId = normalizeCausalRootId(rawRootId);
    setState((prev) => {
      const checks = prev.immunityChecks || {};
      const existing = checks[rootId] || { count: 0, lastVerifiedAt: today, consecutiveClean: 0 };
      return {
        ...prev,
        immunityChecks: {
          ...checks,
          [rootId]: {
            count: existing.count + 1,
            consecutiveClean: existing.consecutiveClean + 1,
            lastVerifiedAt: today,
          },
        },
      };
    });
    setBanner('已记录一次因果阻断验证', 'success');
  };

  const handleReassignMistakeCausalRoot = (mistakeId: string, rawRootId: string) => {
    const rootId = normalizeCausalRootId(rawRootId);
    setState((prev) => ({
      ...prev,
      wrongs: prev.wrongs.map((w) => (w.id === mistakeId ? { ...w, causalRootId: rootId } : w)),
    }));
    setBanner('已更新该错题归因分类', 'success');
  };

  const handleToggleStrategyChecklist = (paperId: string, ruleId: string) => {
    setState((prev) => {
      const map = prev.strategyChecklistDone || {};
      const cur = map[paperId] || [];
      const next = cur.includes(ruleId) ? cur.filter((r) => r !== ruleId) : [...cur, ruleId];
      return { ...prev, strategyChecklistDone: { ...map, [paperId]: next } };
    });
  };

  const handleRecordRubricLoss = (entries: RubricLossLogEntry[]) => {
    if (!entries.length) return;
    setState((prev) => ({
      ...prev,
      rubricLossLogs: [...entries, ...(prev.rubricLossLogs || [])].slice(0, 200),
    }));
    setBanner(`已记入 ${entries.length} 条失分采分点`, 'success');
  };

  const handleSaveMaterialSnippet = (snippet: SavedMaterialSnippet) => {
    setState((prev) => ({
      ...prev,
      savedMaterialSnippets: [snippet, ...(prev.savedMaterialSnippets || [])].slice(0, 80),
    }));
    setBanner(`已收藏句式「${snippet.title}」`, 'success');
  };

  const handlePinToRoi = (kcOrChapKey: string) => {
    setState((prev) => {
      const cur = prev.pinnedRoiIds || [];
      const exists = cur.includes(kcOrChapKey);
      return {
        ...prev,
        pinnedRoiIds: exists ? cur.filter((x) => x !== kcOrChapKey) : [...cur, kcOrChapKey],
      };
    });
    setBanner(`已更新提分优先池标记`, 'info');
  };

  const handleUpdateTrendFeedback = (
    predictionId: string,
    status: 'pending' | 'hit' | 'miss'
  ) => {
    setState((prev) => ({
      ...prev,
      trendFeedback: {
        ...(prev.trendFeedback || {}),
        [predictionId]: {
          id: `tf-${predictionId}`,
          predictionId,
          status,
          updatedAt: today,
        },
      },
    }));
  };

  const handleUpdatePrivacyConfig = (patch: Partial<PrivacySharingConfig>) => {
    const defaults: PrivacySharingConfig = {
      teacherCanViewErrors: true,
      teacherCanViewScoreBand: true,
      teacherCanAssign: false,
      parentMode: 'trend_only',
      peerShowRank: false,
    };
    setState((prev) => ({
      ...prev,
      privacyConfig: { ...defaults, ...(prev.privacyConfig || {}), ...patch },
    }));
    setBanner('已更新本地数据与隐私设置', 'success');
  };

  return {
    state,
    setState,
    today,
    banner,
    setBanner,
    handleToggleTask,
    handleLogPomo,
    handleToggleLessonDone,
    handleAnswerLessonQuiz,
    handleSaveRecallScore,
    handleSaveOralExplain30,
    handleUpdateScores,
    handleApplyCalibration,
    handleUpdateSprint,
    handleTogglePoint,
    handleSetPointMastery,
    handleAnswerDrill,
    handleAnswerRealMcq,
    handleGradeCard,
    handleReviewMistake,
    handleDeleteMistake,
    handleAddExam,
    handleSubmitRoiCalibration,
    handleSaveSimulationRecord,
    handleExport,
    applyImportedState,
    restoreFromSnapshot,
    createManualSnapshot,
    confirmSafeReset,
    handleSetMood,
    handleUpdateEnergyCheckIn,
    handleLogFlowSession,
    handleLogAnxietyIntervention,
    handleUpdateEngineConfig,
    handleResolveTwinAlert,
    handleRecordImmunityCheck,
    handleReassignMistakeCausalRoot,
    handleToggleStrategyChecklist,
    handleRecordRubricLoss,
    handleSaveMaterialSnippet,
    handlePinToRoi,
    handleUpdateTrendFeedback,
    handleUpdatePrivacyConfig,
    logMistake: (payload: Parameters<typeof appendMistakeRecord>[2]) => {
      setState((prev) => appendMistakeRecord(prev, today, payload));
      setBanner(`已将题目（${SUBJECTS[payload.subj].name} · ${payload.trap}）录入错题本`, 'success');
    },
  };
}
