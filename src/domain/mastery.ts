import { ChapterItem, EngineConfig, MistakeRecord, WorkbenchState } from '../types/workbench';

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  roiEmaAlpha: 0.3,
  roiMCap: 0.84,
  twinColdStartN: 50,
  twinLuckyGuessRatio: 0.3,
  immunityCleanStreakTarget: 3,
  strategyStopLossMult: 1.5,
  fsrsTargetRetention: 0.9,
  preExamTwoWeekMode: 'auto',
};

export function resolveEngineConfig(state?: WorkbenchState): EngineConfig {
  return {
    ...DEFAULT_ENGINE_CONFIG,
    ...(state?.engineConfig || {}),
  };
}

/**
 * Pure chapter mastery ratio in [0, 1], computed from point states
 * (`state.pts`: 0=unknown, 1=fuzzy, 2=solid).
 */
export function masteryOfChapter(
  chapter: Pick<ChapterItem, 'id' | 'pts'>,
  ptsState: Record<string, 0 | 1 | 2>
): number {
  const n = chapter.pts.length;
  if (!n) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += ptsState[`${chapter.id}:${i}`] || 0;
  }
  return sum / (n * 2);
}

export function masteryPctOfChapter(
  chapter: Pick<ChapterItem, 'id' | 'pts'>,
  ptsState: Record<string, 0 | 1 | 2>
): number {
  return Math.round(masteryOfChapter(chapter, ptsState) * 100);
}

/**
 * Pure KC / lesson mastery in [0, 1] combining chapter point ratings, lesson completion,
 * quiz scores, unmastered wrong counts, and optional ROI calibration.
 */
export function computeLessonMastery(params: {
  lessonId: string;
  chapIds: string[];
  chapters: ChapterItem[];
  state: WorkbenchState;
}): number {
  const { lessonId, chapIds, chapters, state } = params;

  let chAvg = 0;
  let chCount = 0;
  for (const ch of chapters) {
    if (!chapIds.includes(ch.id)) continue;
    chAvg += masteryOfChapter(ch, state.pts);
    chCount += 1;
  }
  const ptsMastery = chCount > 0 ? chAvg / chCount : 0;

  let quizOk = 0;
  let quizTotal = 0;
  Object.entries(state.quiz || {}).forEach(([k, v]) => {
    if (k.startsWith(`${lessonId}-`)) {
      quizTotal += 1;
      if (v.ok) quizOk += 1;
    }
  });
  const quizMastery = quizTotal > 0 ? quizOk / quizTotal : 0;

  const lessonDoneBonus = state.lessons?.[lessonId] ? 0.52 : 0.08;
  const unmasteredWrongs = (state.wrongs || []).filter(
    (w) => !w.mastered && (w.lessonId === lessonId || (w.chapId && chapIds.includes(w.chapId)))
  ).length;
  const wrongPenalty = Math.min(0.28, unmasteredWrongs * 0.08);

  let raw = 0.45 * ptsMastery + 0.3 * quizMastery + 0.25 * lessonDoneBonus - wrongPenalty;
  const roiCal = state.roiCalibration?.[lessonId];
  if (roiCal) {
    raw = 0.4 * raw + 0.6 * roiCal.calibratedMastery;
  }
  return Math.max(0.05, Math.min(0.98, raw));
}

export function computeKcBayesianError(params: {
  kcId: string;
  lessonId?: string;
  chapIds: string[];
  wrongList: MistakeRecord[];
  telemetryEvents: { kcId: string; ok: boolean }[];
  quizResults: { ok: boolean }[];
  priorAlpha?: number;
  priorBeta?: number;
  calibratedErr?: number;
}): number {
  const {
    kcId,
    lessonId,
    chapIds,
    wrongList,
    telemetryEvents,
    quizResults,
    priorAlpha = 2,
    priorBeta = 5,
    calibratedErr,
  } = params;

  const kcTelemetry = telemetryEvents.filter((ev) => ev.kcId === kcId);
  const telCorrect = kcTelemetry.filter((ev) => ev.ok).length;
  const telWrong = kcTelemetry.length - telCorrect;

  const relatedWrongs = wrongList.filter(
    (w) =>
      w.kcId === kcId ||
      (lessonId && w.lessonId === lessonId) ||
      (w.chapId && chapIds.includes(w.chapId))
  );
  const unmasteredWrongs = relatedWrongs.filter((w) => !w.mastered).length;
  const masteredWrongs = relatedWrongs.length - unmasteredWrongs;

  const quizCorrect = quizResults.filter((q) => q.ok).length;
  const quizWrong = quizResults.length - quizCorrect;

  const totalSuccess = telCorrect + quizCorrect + masteredWrongs * 0.5;
  const totalFail = telWrong + quizWrong + unmasteredWrongs * 1.4;

  const posterior = (priorAlpha + totalFail) / (priorAlpha + priorBeta + totalFail + totalSuccess);
  const blended =
    calibratedErr !== undefined ? 0.55 * calibratedErr + 0.45 * posterior : posterior;
  return Math.max(0.06, Math.min(0.95, blended));
}
