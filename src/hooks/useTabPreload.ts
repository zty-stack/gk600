import { RouteId } from '../app/routes';
import {
  ALL_CHAPTERS,
  LESSON_CHAP,
  LESSON_ORDER,
  LESSON_SUMMARY_MAP,
} from '../data/meta';
import { STORAGE_KEYS } from '../utils/storage';
import { SubjectKey, WorkbenchState } from '../types/workbench';

export const loadLearnView = () =>
  import('../components/TeachView').then((m) => ({ default: m.TeachView }));
export const loadPracticeRealView = () =>
  import('../components/RealDrillView').then((m) => ({ default: m.RealDrillView }));
export const loadGenesView = () =>
  import('../components/GeneWorkbenchView').then((m) => ({ default: m.GeneWorkbenchView }));
export const loadSolverView = () =>
  import('../components/VerifiableSolverView').then((m) => ({ default: m.VerifiableSolverView }));
export const loadTrendView = () =>
  import('../components/ExpressionTrendView').then((m) => ({ default: m.ExpressionTrendView }));
export const loadDiagView = () =>
  import('../components/DiagSyllabusView').then((m) => ({ default: m.DiagSyllabusView }));
export const loadPrinciplesView = () =>
  import('../components/FirstPrinciplesView').then((m) => ({ default: m.FirstPrinciplesView }));
export const loadCardsView = () =>
  import('../components/CardsMistakesView').then((m) => ({ default: m.CardsMistakesView }));
export const loadReviewView = () =>
  import('../components/ReviewLayerView').then((m) => ({ default: m.ReviewLayerView }));
export const loadStrategyView = () =>
  import('../components/ExamStrategyView').then((m) => ({ default: m.ExamStrategyView }));
export const loadSimView = () =>
  import('../components/FullExamSimView').then((m) => ({ default: m.FullExamSimView }));
export const loadPlanView = () =>
  import('../components/ScorePlanView').then((m) => ({ default: m.ScorePlanView }));
export const loadSettingsView = () =>
  import('../components/SettingsView').then((m) => ({ default: m.SettingsView }));
export const loadCommandPalette = () =>
  import('../components/CommandPalette').then((m) => ({ default: m.CommandPalette }));
export const loadQuickCaptureModal = () =>
  import('../components/QuickCaptureModal').then((m) => ({ default: m.QuickCaptureModal }));

const loadLessonEnrichment = () => import('../data/lessonEnrichment');
const loadDeepTopology = () => import('../data/deepTopology');
const loadEliteSchoolResources = () => import('../data/eliteSchoolResources');
const loadExamBank = () => import('../data/examBank');
const loadCurriculum = () => import('../data/curriculum');
const loadQuestionGenes = () => import('../data/questionGenes');
const loadRubricGrader = () => import('../utils/rubricGrader');
const loadFsrsEngine = () => import('../utils/fsrsEngine');
const loadRoiEngine = () => import('../utils/roiEngine');
const loadDigitalTwinEngine = () => import('../utils/digitalTwinEngine');
const loadExamStrategyEngine = () => import('../utils/examStrategyEngine');

type DataChunkLoader = () => Promise<unknown>;

const ROUTE_VIEW_LOADERS: Partial<Record<RouteId, DataChunkLoader[]>> = {
  learn: [loadLearnView, loadDiagView, loadPrinciplesView],
  practice: [loadPracticeRealView, loadGenesView, loadSolverView, loadTrendView],
  review: [loadCardsView, loadReviewView],
  exam: [loadStrategyView, loadSimView, loadPlanView],
  settings: [loadSettingsView],
};

const ROUTE_DATA_LOADERS: Partial<Record<RouteId, DataChunkLoader[]>> = {
  today: [loadRoiEngine, loadDigitalTwinEngine, loadFsrsEngine],
  learn: [loadCurriculum, loadLessonEnrichment, loadDeepTopology, loadEliteSchoolResources],
  practice: [loadExamBank, loadQuestionGenes, loadRubricGrader],
  review: [loadFsrsEngine, loadDigitalTwinEngine],
  exam: [loadExamStrategyEngine, loadExamBank],
};

const ROUTE_COMPANIONS: Record<RouteId, RouteId[]> = {
  today: ['learn', 'practice', 'review'],
  learn: ['practice', 'review', 'today'],
  practice: ['learn', 'review', 'exam'],
  review: ['practice', 'learn', 'exam'],
  exam: ['practice', 'review', 'today'],
  settings: ['today'],
};

const LESSON_DATA_SET = new Set<DataChunkLoader>([
  loadCurriculum,
  loadLessonEnrichment,
  loadDeepTopology,
  loadEliteSchoolResources,
]);

const DEFAULT_ROUTE_PRIORITY: Record<RouteId, number> = {
  today: 10,
  learn: 9,
  practice: 8,
  review: 7,
  exam: 5,
  settings: 2,
};

interface UsageMetric {
  count: number;
  lastUsedAt: number;
}

interface TabUsageStore {
  tabs: Partial<Record<RouteId, UsageMetric>>;
  transitions: Partial<Record<RouteId, Partial<Record<RouteId, number>>>>;
  recentLessons: string[];
}

let usageCache: TabUsageStore | null = null;

function readUsageStore(): TabUsageStore {
  if (usageCache) return usageCache;
  const empty: TabUsageStore = { tabs: {}, transitions: {}, recentLessons: [] };
  if (typeof window === 'undefined') {
    usageCache = empty;
    return usageCache;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.tabUsageWeights);
    if (!raw) {
      usageCache = empty;
      return empty;
    }
    const parsed = JSON.parse(raw) as Partial<TabUsageStore>;
    usageCache = {
      tabs: parsed.tabs && typeof parsed.tabs === 'object' ? parsed.tabs : {},
      transitions:
        parsed.transitions && typeof parsed.transitions === 'object' ? parsed.transitions : {},
      recentLessons: Array.isArray(parsed.recentLessons)
        ? parsed.recentLessons.filter((id): id is string => typeof id === 'string').slice(0, 8)
        : [],
    };
    return usageCache;
  } catch {
    usageCache = empty;
    return empty;
  }
}

function writeUsageStore(store: TabUsageStore): void {
  usageCache = store;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.tabUsageWeights, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function recordRouteUsage(
  route: RouteId,
  fromRoute?: RouteId | null,
  lessonId?: string | null
): void {
  const prev = readUsageStore();
  const metric = prev.tabs[route] || { count: 0, lastUsedAt: 0 };
  const nextTabs: TabUsageStore['tabs'] = {
    ...prev.tabs,
    [route]: { count: metric.count + 1, lastUsedAt: Date.now() },
  };
  let nextTrans = prev.transitions;
  if (fromRoute && fromRoute !== route) {
    const row = prev.transitions[fromRoute] || {};
    nextTrans = {
      ...prev.transitions,
      [fromRoute]: { ...row, [route]: (row[route] || 0) + 1 },
    };
  }
  let nextRecent = prev.recentLessons;
  if (lessonId && LESSON_SUMMARY_MAP[lessonId]) {
    nextRecent = [lessonId, ...prev.recentLessons.filter((x) => x !== lessonId)].slice(0, 8);
  }
  writeUsageStore({
    tabs: nextTabs,
    transitions: nextTrans,
    recentLessons: nextRecent,
  });
}

export function recordLessonUsage(lessonId: string | null): void {
  if (!lessonId || !LESSON_SUMMARY_MAP[lessonId]) return;
  const prev = readUsageStore();
  const nextRecent = [lessonId, ...prev.recentLessons.filter((x) => x !== lessonId)].slice(0, 8);
  writeUsageStore({ ...prev, recentLessons: nextRecent });
}

export type MasteryBand = 'observing' | 'low' | 'high';

export interface RouteCompletionInfo {
  completionRatio: number;
  masteryBand: MasteryBand;
  sampleCount: number;
}

const CHAPTER_BY_ID = new Map(ALL_CHAPTERS.map((c) => [c.id, c]));
const COMPLETION_CACHE = new WeakMap<WorkbenchState, Record<RouteId, RouteCompletionInfo>>();

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function classifyBand(ratio: number, samples: number, forceObs = false): MasteryBand {
  if (forceObs || samples < 4) return 'observing';
  return ratio >= 0.72 ? 'high' : 'low';
}

export function computeLessonMasteryInfo(
  lessonId: string,
  state: WorkbenchState
): RouteCompletionInfo {
  const chapIds = LESSON_CHAP[lessonId] || [];
  let totalPts = 0;
  let earnedPts = 0;
  let rated = 0;
  for (const cid of chapIds) {
    const ch = CHAPTER_BY_ID.get(cid);
    if (!ch) continue;
    for (let i = 0; i < ch.pts.length; i++) {
      totalPts += 2;
      const v = state.pts[`${cid}:${i}`] || 0;
      earnedPts += v;
      if (v > 0) rated += 1;
    }
  }
  const ptsRatio = totalPts > 0 ? earnedPts / totalPts : 0;
  const isDone = state.lessons[lessonId] ? 1 : 0;
  const recall = state.recallScores[lessonId]?.score;
  const recallRatio = typeof recall === 'number' ? clamp01(recall / 100) : isDone ? 0.5 : 0;
  const activeWrong = state.wrongs.filter((w) => !w.mastered && w.lessonId === lessonId).length;
  const ratio = clamp01(isDone * 0.36 + ptsRatio * 0.42 + recallRatio * 0.22 - Math.min(0.3, activeWrong * 0.1));
  const samples = rated + isDone * 2 + (typeof recall === 'number' ? 2 : 0) + activeWrong;
  return {
    completionRatio: ratio,
    masteryBand: classifyBand(ratio, samples, samples === 0),
    sampleCount: samples,
  };
}

export function computeRouteCompletionMap(
  state: WorkbenchState
): Record<RouteId, RouteCompletionInfo> {
  const cached = COMPLETION_CACHE.get(state);
  if (cached) return cached;

  const scienceSubjs = new Set<SubjectKey>(['phy', 'chem', 'bio', 'math']);
  let totalPts = 0;
  let earnedPts = 0;
  let ratedPts = 0;
  let sciTotal = 0;
  let sciEarned = 0;
  for (const ch of ALL_CHAPTERS) {
    const isSci = scienceSubjs.has(ch.subj);
    for (let i = 0; i < ch.pts.length; i++) {
      const v = state.pts[`${ch.id}:${i}`] || 0;
      totalPts += 2;
      earnedPts += v;
      if (v > 0) ratedPts += 1;
      if (isSci) {
        sciTotal += 2;
        sciEarned += v;
      }
    }
  }
  const globalPtsRatio = totalPts > 0 ? earnedPts / totalPts : 0;
  const sciPtsRatio = sciTotal > 0 ? sciEarned / sciTotal : 0;
  const lessonDoneCount = Object.values(state.lessons).filter(Boolean).length;
  const lessonRatio =
    LESSON_ORDER.length > 0 ? lessonDoneCount / LESSON_ORDER.length : 0;

  const quizEntries = Object.values(state.quiz || {});
  const drillEntries = Object.values(state.drill || {});
  const realCount = Object.keys(state.real || {}).length;
  const totalWrongs = state.wrongs.length;
  const masteredWrongs = state.wrongs.filter((w) => w.mastered).length;
  const wrongRatio = totalWrongs > 0 ? masteredWrongs / totalWrongs : 0.65;
  const reviewedCards = Object.keys(state.cardState || {}).length;
  const simCount = (state.simulationHistory || []).length;

  const learnRatio = clamp01(lessonRatio * 0.5 + globalPtsRatio * 0.5);
  const practiceRatio = clamp01(
    Math.min(1, (realCount + drillEntries.length) / 50) * 0.5 + wrongRatio * 0.3 + sciPtsRatio * 0.2
  );
  const reviewRatio = clamp01(
    Math.min(1, reviewedCards / 120) * 0.5 + wrongRatio * 0.5
  );
  const examRatio = clamp01(Math.min(1, simCount / 4) * 0.5 + globalPtsRatio * 0.5);

  const map: Record<RouteId, RouteCompletionInfo> = {
    today: {
      completionRatio: clamp01(learnRatio * 0.5 + practiceRatio * 0.5),
      masteryBand: classifyBand(learnRatio, lessonDoneCount + ratedPts, lessonDoneCount === 0),
      sampleCount: lessonDoneCount + ratedPts,
    },
    learn: {
      completionRatio: learnRatio,
      masteryBand: classifyBand(learnRatio, lessonDoneCount + ratedPts, lessonDoneCount === 0),
      sampleCount: lessonDoneCount + ratedPts,
    },
    practice: {
      completionRatio: practiceRatio,
      masteryBand: classifyBand(practiceRatio, realCount + drillEntries.length + quizEntries.length),
      sampleCount: realCount + drillEntries.length + quizEntries.length,
    },
    review: {
      completionRatio: reviewRatio,
      masteryBand: classifyBand(reviewRatio, reviewedCards + totalWrongs),
      sampleCount: reviewedCards + totalWrongs,
    },
    exam: {
      completionRatio: examRatio,
      masteryBand: classifyBand(examRatio, simCount * 4 + state.exams.length * 2, simCount === 0),
      sampleCount: simCount * 4 + state.exams.length * 2,
    },
    settings: {
      completionRatio: 1,
      masteryBand: 'high',
      sampleCount: 10,
    },
  };

  COMPLETION_CACHE.set(state, map);
  return map;
}

export function computeTabPreloadWeight(
  route: RouteId,
  fromRoute?: RouteId | null,
  taskCompletion?: RouteCompletionInfo | number | null,
  now = Date.now()
): number {
  const store = readUsageStore();
  const metric = store.tabs[route];
  const basePriority = DEFAULT_ROUTE_PRIORITY[route] || 0;
  const transCount = fromRoute ? store.transitions[fromRoute]?.[route] || 0 : 0;

  let usageScore = basePriority + Math.log1p(transCount) * 10;
  if (metric) {
    const freqScore = Math.log1p(metric.count) * 18 + Math.min(metric.count, 30) * 1.4;
    const ageHours = Math.max(0, (now - metric.lastUsedAt) / (1000 * 60 * 60));
    const recencyScore = metric.lastUsedAt > 0 ? 32 * Math.exp(-ageHours / 36) : 0;
    usageScore = basePriority + freqScore + recencyScore + Math.log1p(transCount) * 12;
  }

  if (taskCompletion === undefined || taskCompletion === null) return usageScore;
  const info: RouteCompletionInfo =
    typeof taskCompletion === 'number'
      ? {
          completionRatio: clamp01(taskCompletion),
          masteryBand: taskCompletion >= 0.72 ? 'high' : 'low',
          sampleCount: 10,
        }
      : taskCompletion;

  if (info.masteryBand === 'high') {
    return usageScore - (22 + Math.max(0, info.completionRatio - 0.72) * 45);
  }
  if (info.masteryBand === 'observing') {
    return usageScore + 22;
  }
  return usageScore + 26 + (1 - info.completionRatio) * 14;
}

export function computeLessonPackPreloadWeight(
  baseWeight: number,
  taskCompletion?: RouteCompletionInfo | number | null
): number {
  if (taskCompletion === undefined || taskCompletion === null) return baseWeight;
  const band: MasteryBand =
    typeof taskCompletion === 'number'
      ? taskCompletion >= 0.72
        ? 'high'
        : 'low'
      : taskCompletion.masteryBand;
  if (band === 'high') return Math.max(2, baseWeight - 36);
  if (band === 'observing') return baseWeight + 20;
  return baseWeight + 24;
}

export function getAdjacentLessonIds(lessonId: string | null | undefined): string[] {
  if (!lessonId) return [];
  const idx = LESSON_ORDER.indexOf(lessonId);
  if (idx < 0) return [];
  const res: string[] = [];
  if (idx > 0 && LESSON_ORDER[idx - 1]) res.push(LESSON_ORDER[idx - 1]!);
  if (idx < LESSON_ORDER.length - 1 && LESSON_ORDER[idx + 1]) res.push(LESSON_ORDER[idx + 1]!);
  return res;
}

interface IdleDeadlineLike {
  didTimeout: boolean;
  timeRemaining: () => number;
}

function runIdleWork(cb: (deadline: IdleDeadlineLike) => void, timeout = 900): void {
  if (typeof window === 'undefined') return;
  const ric = (
    window as Window & {
      requestIdleCallback?: (
        fn: (deadline: IdleDeadlineLike) => void,
        opts?: { timeout: number }
      ) => number;
    }
  ).requestIdleCallback;
  if (typeof ric === 'function') {
    ric(cb, { timeout });
  } else {
    window.setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 16 }), 40);
  }
}

const PRELOADED_ROUTES = new Set<RouteId>();
const LOADED_LOADERS = new Set<DataChunkLoader>();
const INFLIGHT_LOADERS = new Map<DataChunkLoader, Promise<unknown>>();
const QUEUE: Array<{ loader: DataChunkLoader; priority: number }> = [];
let draining = false;

function runTracked(loader: DataChunkLoader): Promise<unknown> {
  if (LOADED_LOADERS.has(loader)) return Promise.resolve();
  const cur = INFLIGHT_LOADERS.get(loader);
  if (cur) return cur;
  const p = loader()
    .then((m) => {
      LOADED_LOADERS.add(loader);
      INFLIGHT_LOADERS.delete(loader);
      return m;
    })
    .catch(() => {
      INFLIGHT_LOADERS.delete(loader);
    });
  INFLIGHT_LOADERS.set(loader, p);
  return p;
}

function scheduleDrain(): void {
  if (draining || QUEUE.length === 0) return;
  draining = true;
  runIdleWork((deadline) => {
    draining = false;
    if (QUEUE.length === 0) return;
    const count = deadline.timeRemaining() > 14 ? 2 : 1;
    const batch = QUEUE.splice(0, count);
    const promises = batch.map((item) => runTracked(item.loader));
    if (QUEUE.length > 0) {
      void Promise.allSettled(promises).then(() => scheduleDrain());
    }
  }, 750);
}

function enqueueDataLoaders(loaders: DataChunkLoader[], priority: number): void {
  const pending = loaders.filter((l) => !LOADED_LOADERS.has(l) && !INFLIGHT_LOADERS.has(l));
  if (pending.length === 0) return;
  for (const loader of pending) {
    const existing = QUEUE.find((item) => item.loader === loader);
    if (existing) {
      if (priority > existing.priority) existing.priority = priority;
    } else {
      QUEUE.push({ loader, priority });
    }
  }
  QUEUE.sort((a, b) => b.priority - a.priority);
  scheduleDrain();
}

export function warmLessonPackages(
  candidateIds?: Array<string | null | undefined>,
  priority = 70,
  state?: WorkbenchState
): void {
  const store = readUsageStore();
  const merged = [...(candidateIds || []), ...store.recentLessons, LESSON_ORDER[0], LESSON_ORDER[1]]
    .filter((id): id is string => Boolean(id && LESSON_SUMMARY_MAP[id]));
  const deduped = Array.from(new Set(merged));
  if (deduped.length === 0) return;

  const hasLowOrObs = !state || deduped.some((id) => computeLessonMasteryInfo(id, state).masteryBand !== 'high');
  if (!hasLowOrObs && priority < 60) return;

  enqueueDataLoaders([loadCurriculum, loadLessonEnrichment, loadDeepTopology, loadEliteSchoolResources], priority);
}

export interface PreloadOptions {
  lessonId?: string | null;
  fromRoute?: RouteId | null;
  includeCompanions?: boolean;
  mode?: 'switch' | 'hover' | 'background';
  state?: WorkbenchState;
  completionMap?: Partial<Record<RouteId, RouteCompletionInfo>>;
}

export function preloadTab(route: RouteId, options?: PreloadOptions): void {
  const mode = options?.mode ?? 'hover';
  const compMap =
    options?.completionMap ??
    (options?.state ? computeRouteCompletionMap(options.state) : undefined);

  let resolvedComp = compMap?.[route];
  if (route === 'learn' && options?.lessonId && options?.state) {
    resolvedComp = computeLessonMasteryInfo(options.lessonId, options.state);
  }

  const weight = computeTabPreloadWeight(route, options?.fromRoute, resolvedComp);
  const modeBase = mode === 'switch' ? 100 : mode === 'hover' ? 60 : 20;
  const effPriority = modeBase + weight;
  const lessonPriority = computeLessonPackPreloadWeight(effPriority, resolvedComp);
  const isHighBg = mode === 'background' && resolvedComp?.masteryBand === 'high';

  const viewLoaders = ROUTE_VIEW_LOADERS[route];
  if (viewLoaders && !PRELOADED_ROUTES.has(route)) {
    PRELOADED_ROUTES.add(route);
    if (mode === 'background') {
      runIdleWork(() => {
        viewLoaders.forEach((l) => {
          void l();
        });
      }, 900);
    } else {
      viewLoaders.forEach((l) => {
        void l();
      });
    }
  }

  const dataLoaders = ROUTE_DATA_LOADERS[route];
  if (dataLoaders && dataLoaders.length > 0) {
    const regular: DataChunkLoader[] = [];
    const lessonPacks: DataChunkLoader[] = [];
    dataLoaders.forEach((dl) => {
      if (LESSON_DATA_SET.has(dl)) lessonPacks.push(dl);
      else regular.push(dl);
    });
    if (regular.length > 0) enqueueDataLoaders(regular, effPriority);
    if (lessonPacks.length > 0 && !isHighBg) enqueueDataLoaders(lessonPacks, lessonPriority);
  }

  if ((route === 'learn' || options?.lessonId) && !isHighBg) {
    warmLessonPackages(
      [options?.lessonId, ...getAdjacentLessonIds(options?.lessonId)],
      lessonPriority,
      options?.state
    );
  }

  if (options?.includeCompanions !== false) {
    const peers = ROUTE_COMPANIONS[route] || [];
    const candidates = peers.filter((r) => r !== route && r !== 'today' && !PRELOADED_ROUTES.has(r));
    if (candidates.length > 0) {
      const now = Date.now();
      candidates.sort(
        (a, b) =>
          computeTabPreloadWeight(b, route, compMap?.[b], now) -
          computeTabPreloadWeight(a, route, compMap?.[a], now)
      );
      runIdleWork(() => {
        candidates.slice(0, 2).forEach((peer) => {
          preloadTab(peer, {
            lessonId: options?.lessonId,
            fromRoute: route,
            includeCompanions: false,
            mode: 'background',
            state: options?.state,
            completionMap: compMap,
          });
        });
      }, 900);
    }
  }
}
