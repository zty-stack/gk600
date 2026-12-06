import rawSubjects from './extracted/subjects.json';
import rawLessons from './extracted/lessons.json';
import rawTextbook from './extracted/textbook.json';
import rawCards from './extracted/cards.json';
import rawPlan from './extracted/plan.json';
import {
  ENRICHED_CARDS,
  CROSS_LINKS as BASE_CROSS_LINKS,
  LESSON_VISUAL_MAP as BASE_LESSON_VISUAL_MAP,
  SICHUAN_DRILLS as BASE_SICHUAN_DRILLS,
} from './enrichment';
import {
  MASTERY_750_CARDS,
  MASTERY_750_CHAPTERS,
  MASTERY_750_CROSS_LINKS,
  MASTERY_750_DRILLS,
  MASTERY_750_LESSONS,
  MASTERY_750_LESSON_CHAP,
  MASTERY_750_LESSON_IDS,
  MASTERY_750_ONEPAGER,
  MASTERY_750_TEXTBOOK,
  MASTERY_750_VISUAL_MAP,
} from './mastery750';
import {
  SICHUAN_QUESTION_BLUEPRINTS,
  TARGET_TEMPLATE_YEARS,
  auditExamCoverageMatrix,
  generateSichuanExamTemplates,
  getBaseMergedRealExams,
  mergeRealExamsWithInjected,
} from './examTemplateGenerator';
import {
  ChainMeta,
  ChapterItem,
  Flashcard,
  Lesson,
  MoodLevel,
  PhaseInfo,
  RealExamPaper,
  SubjectData,
  SubjectKey,
  SubjectPlaybook,
  TextbookEntry,
  WorkbenchState,
} from '../types/workbench';

export const SUBJECT_ORDER: SubjectKey[] = ['chinese', 'math', 'english', 'phy', 'chem', 'bio'];

export const STAGE_TARGET_600: Record<SubjectKey, number> = {
  chinese: 115,
  math: 124,
  english: 117,
  phy: 73,
  chem: 84,
  bio: 87,
};

export const TOTAL_TARGET_750: Record<SubjectKey, number> = {
  chinese: 150,
  math: 150,
  english: 150,
  phy: 100,
  chem: 100,
  bio: 100,
};

const BASE_SUBJECTS = rawSubjects as Record<SubjectKey, SubjectData>;
export const SUBJECTS: Record<SubjectKey, SubjectData> = SUBJECT_ORDER.reduce((acc, sk) => {
  acc[sk] = {
    ...BASE_SUBJECTS[sk],
    chapters: [...BASE_SUBJECTS[sk].chapters, ...(MASTERY_750_CHAPTERS[sk] || [])],
  };
  return acc;
}, {} as Record<SubjectKey, SubjectData>);

export const CHAINS = rawLessons.chains as ChainMeta[];
export const LESSONS: Lesson[] = [...(rawLessons.lessons as Lesson[]), ...MASTERY_750_LESSONS];
export const LESSON_ORDER: string[] = [
  ...(rawLessons.order as string[]),
  ...MASTERY_750_LESSONS.map((l) => l.id),
];
export const LESSON_CHAP: Record<string, string[]> = {
  ...(rawLessons.lessonChap as Record<string, string[]>),
  b3: ['bi11', 'bi12', 'bi13'],
  ...MASTERY_750_LESSON_CHAP,
};

const BASE_ONEPAGER = rawLessons.onepager as Record<
  SubjectKey,
  { no: string; title: string; nail: string; warn: string }[]
>;
export const ONEPAGER: Record<
  SubjectKey,
  { no: string; title: string; nail: string; warn: string }[]
> = SUBJECT_ORDER.reduce((acc, sk) => {
  acc[sk] = [...(BASE_ONEPAGER[sk] || []), ...(MASTERY_750_ONEPAGER[sk] || [])];
  return acc;
}, {} as Record<SubjectKey, { no: string; title: string; nail: string; warn: string }[]>);

export const AUDIT_INFO = rawLessons.audit as { count: number; types: Record<string, number> };

export const TEXTBOOK_MAP: Record<string, TextbookEntry> = {
  ...(rawTextbook as Record<string, TextbookEntry>),
  ...MASTERY_750_TEXTBOOK,
};
export const ALL_CARDS: Flashcard[] = [
  ...(rawCards as Flashcard[]),
  ...ENRICHED_CARDS,
  ...MASTERY_750_CARDS,
];
export const CROSS_LINKS = [...BASE_CROSS_LINKS, ...MASTERY_750_CROSS_LINKS];
export const SICHUAN_DRILLS = [...BASE_SICHUAN_DRILLS, ...MASTERY_750_DRILLS];
export const LESSON_VISUAL_MAP = {
  ...BASE_LESSON_VISUAL_MAP,
  ...MASTERY_750_VISUAL_MAP,
};

export const PHASES = rawPlan.phases as PhaseInfo[];
export const TIMETABLE = rawPlan.timetable as [string, string, string, string][];
export const PLAYS = rawPlan.plays as SubjectPlaybook[];

export const REAL_EXAMS: Record<string, RealExamPaper> = getBaseMergedRealExams();

export {
  MASTERY_750_LESSON_IDS,
  SICHUAN_QUESTION_BLUEPRINTS,
  TARGET_TEMPLATE_YEARS,
  auditExamCoverageMatrix,
  generateSichuanExamTemplates,
  mergeRealExamsWithInjected,
};

export const ALL_CHAPTERS: (ChapterItem & { subj: SubjectKey })[] = SUBJECT_ORDER.flatMap((sk) =>
  SUBJECTS[sk].chapters.map((ch) => ({ ...ch, subj: sk }))
);

export const CHAPTER_MAP: Record<string, ChapterItem & { subj: SubjectKey }> = Object.fromEntries(
  ALL_CHAPTERS.map((c) => [c.id, c])
);

export const LESSON_MAP: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
export const LESSON_BY_NO: Record<string, Lesson> = Object.fromEntries(
  LESSONS.map((l) => [l.no, l])
);

export const CHAP_TO_LESSON: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  LESSONS.forEach((l) => {
    if (CHAPTER_MAP[l.id]) map[l.id] = l.id;
  });
  Object.entries(LESSON_CHAP).forEach(([lid, cids]) => {
    if (!LESSON_MAP[lid]) return;
    cids.forEach((cid) => {
      if (!map[cid]) map[cid] = lid;
    });
  });
  return map;
})();

export const SUBJECT_INK: Record<SubjectKey, string> = {
  chinese: '#b45309',
  math: '#1d4ed8',
  english: '#6d28d9',
  phy: '#0e7490',
  chem: '#c2410c',
  bio: '#15803d',
};

export const SUBJECT_BG: Record<SubjectKey, string> = {
  chinese: '#fffbeb',
  math: '#eff6ff',
  english: '#f5f3ff',
  phy: '#ecfeff',
  chem: '#fff7ed',
  bio: '#f0fdf4',
};

export const SICHUAN_VERIFIED_SPECS = [
  { subj: '语文', paper: '全国新课标 II 卷', book: '统编版（必修上/下 + 选必上/中/下）', mode: '原始分 150 分 · 150 min', detail: '现代文阅读 35 分 + 古诗文 35 分 + 语用 20 分 + 作文 60 分' },
  { subj: '数学', paper: '全国新课标 II 卷（19 题新结构）', book: '人教 A 版（必修1-2 + 选必1-3）', mode: '原始分 150 分 · 120 min', detail: '8单选(40) + 3多选(18) + 3填空(15) = 选填 73 分；5 解答题 = 77 分（13+15+15+17+17）' },
  { subj: '英语', paper: '全国新课标 II 卷', book: '外研版（必修1-3 + 选必1-4）', mode: '原始分 150 分 · 120 min', detail: '听力 30 分 + 阅读 40 分 + 七选五 10 分 + 完形 15 分 + 语填 15 分 + 应用文 15 分 + 读后续写 25 分' },
  { subj: '物理', paper: '四川省自主命题（新高考首选）', book: '教科版（必修1-3 + 选必1-3）', mode: '原始分 100 分 · 75 min', detail: '单选 + 多选 + 力电实验 + 计算大题，重过程建模与步骤分' },
  { subj: '化学', paper: '四川省自主命题（新高考再选）', book: '人教版（必修1-2 + 选必1-3）', mode: '等级赋分 100 分 · 75 min', detail: '15 道单选 × 3 = 45 分 + 4 道非选择题（流程/原理/实验/有机）55 分' },
  { subj: '生物', paper: '四川省自主命题（新高考再选）', book: '人教版（必修1-2 + 选必1-3）', mode: '等级赋分 100 分 · 75 min', detail: '单选紧扣人教版黑体与旁栏原话；非选择重因果长句、遗传系谱与实验对照' },
];

export interface LessonConnections {
  incoming: { lesson: Lesson; why: string }[];
  outgoing: { lesson: Lesson; why: string }[];
  crossLinks: typeof CROSS_LINKS;
  drills: typeof SICHUAN_DRILLS;
  realItems: { year: number; item: RealExamPaper['items'][number] }[];
  allRealItems: {
    year: number;
    paperTitle: string;
    materialTitle?: string;
    item: RealExamPaper['items'][number];
  }[];
}

export interface MappedChapterInfo {
  chapter: ChapterItem & { subj: SubjectKey };
  textbook?: TextbookEntry;
}

export function getLessonChapters(lessonId: string): MappedChapterInfo[] {
  const chapIds = new Set<string>();
  if (CHAPTER_MAP[lessonId]) chapIds.add(lessonId);
  (LESSON_CHAP[lessonId] || []).forEach((cid) => chapIds.add(cid));
  return Array.from(chapIds)
    .map((cid) => CHAPTER_MAP[cid])
    .filter(Boolean)
    .map((chapter) => ({
      chapter,
      textbook: TEXTBOOK_MAP[chapter.id],
    }));
}

export function getLessonConnections(
  lessonId: string,
  injectedExams?: Record<string, RealExamPaper>
): LessonConnections {
  const cur = LESSON_MAP[lessonId];
  if (!cur) {
    return {
      incoming: [],
      outgoing: [],
      crossLinks: [],
      drills: [],
      realItems: [],
      allRealItems: [],
    };
  }

  const incoming: { lesson: Lesson; why: string }[] = [];
  LESSONS.forEach((other) => {
    if (other.id === lessonId) return;
    const hit = other.links.find((lk) => lk.id === lessonId);
    if (hit) {
      incoming.push({ lesson: other, why: hit.why });
    }
  });

  const outgoing: { lesson: Lesson; why: string }[] = [];
  cur.links.forEach((lk) => {
    const target = LESSON_MAP[lk.id];
    if (target) {
      outgoing.push({ lesson: target, why: lk.why });
    }
  });

  const crossLinks = CROSS_LINKS.filter((cl) => cl.from === lessonId || cl.to === lessonId);

  const drills = SICHUAN_DRILLS.filter(
    (d) => d.lessonId === lessonId || (d.chapId && CHAP_TO_LESSON[d.chapId] === lessonId)
  );

  const mergedExams = mergeRealExamsWithInjected(REAL_EXAMS, injectedExams);
  const realItems: { year: number; item: RealExamPaper['items'][number] }[] = [];
  const allRealItems: LessonConnections['allRealItems'] = [];
  Object.values(mergedExams)
    .sort((a, b) => b.year - a.year)
    .forEach((paper) => {
      paper.items.forEach((it) => {
        if (it.lesson === lessonId) {
          allRealItems.push({
            year: paper.year,
            paperTitle: paper.title,
            materialTitle: it.mat ? paper.materials?.[it.mat]?.title : undefined,
            item: it,
          });
          if (it.type !== 'open' && it.opts && realItems.length < 6) {
            realItems.push({ year: paper.year, item: it });
          }
        }
      });
    });

  return { incoming, outgoing, crossLinks, drills, realItems, allRealItems };
}

export type LessonMasteryStatus = 'mastered' | 'in_progress' | 'weak' | 'unstarted';

export interface LessonMasteryInfo {
  status: LessonMasteryStatus;
  symbol: string;
  label: string;
  stroke: string;
  fill: string;
  text: string;
  badgeBg: string;
  done: boolean;
  quizDone: number;
  quizTotal: number;
  quizCorrect: number;
  quizWrong: number;
  drillDone: number;
  drillCorrect: number;
  drillTotal: number;
  realDone: number;
  realCorrect: number;
  realMcqTotal: number;
  unmasteredWrongs: number;
  recallBest: number | null;
  chapterMasteryPct: number | null;
  scorePct: number;
}

export const MASTERY_STYLE_META: Record<
  LessonMasteryStatus,
  { symbol: string; label: string; stroke: string; fill: string; text: string; badgeBg: string }
> = {
  mastered: {
    symbol: '✓',
    label: '已精通',
    stroke: '#059669',
    fill: '#ecfdf5',
    text: '#065f46',
    badgeBg: '#d1fae5',
  },
  in_progress: {
    symbol: '◐',
    label: '推进中',
    stroke: '#2563eb',
    fill: '#eff6ff',
    text: '#1e40af',
    badgeBg: '#dbeafe',
  },
  weak: {
    symbol: '!',
    label: '薄弱/需回炉',
    stroke: '#dc2626',
    fill: '#fef2f2',
    text: '#991b1b',
    badgeBg: '#fee2e2',
  },
  unstarted: {
    symbol: '○',
    label: '未开始',
    stroke: '#94a3b8',
    fill: '#ffffff',
    text: '#334155',
    badgeBg: '#f1f5f9',
  },
};

export function computeLessonMastery(
  lessonId: string,
  state: WorkbenchState
): LessonMasteryInfo {
  const lesson = LESSON_MAP[lessonId];
  const done = !!state.lessons[lessonId];

  const quizTotal = lesson?.quiz.length || 0;
  let quizDone = 0;
  let quizCorrect = 0;
  let quizWrong = 0;
  if (lesson) {
    lesson.quiz.forEach((_, qi) => {
      const rec = state.quiz[`${lessonId}:${qi}`];
      if (rec) {
        quizDone += 1;
        if (rec.ok) quizCorrect += 1;
        else quizWrong += 1;
      }
    });
  }

  const drills = SICHUAN_DRILLS.filter(
    (d) => d.lessonId === lessonId || (d.chapId && CHAP_TO_LESSON[d.chapId] === lessonId)
  );
  let drillDone = 0;
  let drillCorrect = 0;
  let drillWrong = 0;
  drills.forEach((d) => {
    const rec = state.drill[d.id];
    if (rec) {
      drillDone += 1;
      if (rec.ok) drillCorrect += 1;
      else drillWrong += 1;
    }
  });

  const mergedExams = mergeRealExamsWithInjected(REAL_EXAMS, state.injectedExams);
  const realMcqs: RealExamPaper['items'][number][] = [];
  Object.values(mergedExams).forEach((paper) => {
    paper.items.forEach((it) => {
      if (it.lesson === lessonId && it.type !== 'open') {
        realMcqs.push(it);
      }
    });
  });
  let realDone = 0;
  let realCorrect = 0;
  let realWrong = 0;
  realMcqs.forEach((it) => {
    const rec = state.real[it.id];
    if (rec !== undefined) {
      realDone += 1;
      const ok = Array.isArray(it.a)
        ? Array.isArray(rec) &&
          rec.length === it.a.length &&
          rec.every((v, idx) => v === (it.a as number[])[idx])
        : rec === it.a;
      if (ok) realCorrect += 1;
      else realWrong += 1;
    }
  });

  const unmasteredWrongs = state.wrongs.filter(
    (w) =>
      !w.mastered &&
      (w.lessonId === lessonId || (w.chapId && CHAP_TO_LESSON[w.chapId] === lessonId))
  ).length;

  const recallBest =
    state.recallScores[lessonId] !== undefined ? state.recallScores[lessonId].score : null;

  const chaps = getLessonChapters(lessonId).map((m) => m.chapter);
  const chapterMasteryPct =
    chaps.length > 0
      ? Math.round(
          (chaps.reduce((acc, ch) => acc + masteryOfChapter(ch, state.pts), 0) / chaps.length) *
            100
        )
      : null;

  const hasActivity =
    done ||
    quizDone > 0 ||
    drillDone > 0 ||
    realDone > 0 ||
    recallBest !== null ||
    unmasteredWrongs > 0 ||
    (chapterMasteryPct !== null && chapterMasteryPct > 0);

  let status: LessonMasteryStatus = 'unstarted';
  if (
    unmasteredWrongs > 0 ||
    quizWrong > 0 ||
    drillWrong > 0 ||
    realWrong > 0 ||
    (recallBest !== null && recallBest < 60) ||
    (chapterMasteryPct !== null && chapterMasteryPct < 40 && (done || quizDone > 0))
  ) {
    status = 'weak';
  } else if (
    done &&
    (quizTotal === 0 || (quizDone === quizTotal && quizWrong === 0)) &&
    (recallBest === null || recallBest >= 80) &&
    unmasteredWrongs === 0
  ) {
    status = 'mastered';
  } else if (hasActivity) {
    status = 'in_progress';
  }

  let scorePct = 0;
  if (hasActivity) {
    const parts: number[] = [];
    parts.push(done ? 100 : 25);
    if (quizTotal > 0 && quizDone > 0) parts.push((quizCorrect / quizTotal) * 100);
    if (drillDone > 0) parts.push((drillCorrect / drillDone) * 100);
    if (realDone > 0) parts.push((realCorrect / realDone) * 100);
    if (recallBest !== null) parts.push(recallBest);
    if (chapterMasteryPct !== null && chapterMasteryPct > 0) parts.push(chapterMasteryPct);
    const raw = parts.reduce((a, b) => a + b, 0) / parts.length;
    scorePct = Math.max(0, Math.min(100, Math.round(raw - unmasteredWrongs * 12)));
  }

  const meta = MASTERY_STYLE_META[status];
  return {
    status,
    ...meta,
    done,
    quizDone,
    quizTotal,
    quizCorrect,
    quizWrong,
    drillDone,
    drillCorrect,
    drillTotal: drills.length,
    realDone,
    realCorrect,
    realMcqTotal: realMcqs.length,
    unmasteredWrongs,
    recallBest,
    chapterMasteryPct,
    scorePct,
  };
}

export const SPRINT_START = '2026-11-30';
export const SPRINT_END = '2026-12-25';
export const SPRINT_TOTAL_DAYS = 25;

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function parseIsoDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(s: string, days: number): string {
  const d = parseIsoDate(s);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseIsoDate(b).getTime() - parseIsoDate(a).getTime()) / 86400000);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const DEFAULT_ENGINE_CONFIG = {
  roiEmaAlpha: 0.3,
  roiMCap: 0.84,
  twinColdStartN: 50,
  twinLuckyGuessRatio: 0.3,
  immunityCleanStreakTarget: 3,
  strategyStopLossMult: 1.5,
  fsrsTargetRetention: 0.9,
  preExamTwoWeekMode: 'auto' as const,
};

export const DEFAULT_PRIVACY_CONFIG = {
  teacherCanViewErrors: true,
  teacherCanViewScoreBand: true,
  teacherCanAssign: true,
  parentMode: 'trend_only' as const,
  peerShowRank: false,
};

export function createDefaultState(): WorkbenchState {
  const initialTpl = generateSichuanExamTemplates({ mode: 'fill_gaps' });
  return {
    v: 6,
    base: { chinese: 100, math: 100, english: 100, phy: 50, chem: 45, bio: 45 },
    stageTarget: { ...STAGE_TARGET_600 },
    target: { ...TOTAL_TARGET_750 },
    exams: [],
    pts: {},
    cardState: {},
    wrongs: [],
    done: {},
    pomo: {},
    lessons: {},
    quiz: {},
    trapStat: {},
    real: {},
    drill: {},
    recallScores: {},
    telemetry: {},
    moodByDate: {},
    injectedExams: initialTpl.papers,
    templateMeta: {
      generatedAt: initialTpl.generatedAt,
      totalInjected: initialTpl.generatedCount,
      coveredYears: initialTpl.coveredYears,
    },
    engineConfig: { ...DEFAULT_ENGINE_CONFIG },
    rubricLossLogs: [],
    resolvedTwinAlerts: [],
    pinnedRoiIds: [],
    trendFeedback: {},
    savedMaterialSnippets: [],
    coachCheckIns: {},
    assignedTasks: [],
    privacyConfig: { ...DEFAULT_PRIVACY_CONFIG },
    settings: { pomoMin: 25 },
  };
}

export function masteryOfChapter(ch: ChapterItem, pts: Record<string, 0 | 1 | 2>): number {
  if (!ch.pts.length) return 0;
  let sum = 0;
  ch.pts.forEach((_, idx) => {
    sum += pts[`${ch.id}:${idx}`] || 0;
  });
  return sum / (ch.pts.length * 2);
}

export function prioOfChapter(
  ch: ChapterItem & { subj: SubjectKey },
  state: WorkbenchState
): { idx: number; mastery: number; need: number } {
  const mastery = masteryOfChapter(ch, state.pts);
  const need = 1 - mastery;
  const gap = Math.max(0, (state.target[ch.subj] || 0) - (state.base[ch.subj] || 0));
  const factor = 0.5 + gap / 45;
  const idx = (Math.pow(ch.w, 1.5) * need * factor) / Math.max(0.6, ch.h);
  return { idx: Math.round(idx * 10) / 10, mastery, need };
}

export function rankedChapters(state: WorkbenchState, subj?: SubjectKey) {
  return ALL_CHAPTERS.filter((c) => !subj || c.subj === subj)
    .map((c) => ({ chapter: c, ...prioOfChapter(c, state) }))
    .sort((a, b) => b.idx - a.idx);
}

export function estGainOfSubject(subj: SubjectKey, state: WorkbenchState): number {
  const s = SUBJECTS[subj];
  const totalW = s.chapters.reduce((acc, c) => acc + c.w, 0) || 1;
  const gap = Math.max(0, (state.target[subj] || 0) - (state.base[subj] || 0));
  return s.chapters.reduce(
    (acc, ch) => acc + masteryOfChapter(ch, state.pts) * gap * (ch.w / totalW),
    0
  );
}

export function estTotalScore(state: WorkbenchState): number {
  return SUBJECT_ORDER.reduce(
    (acc, sk) => acc + (Number(state.base[sk]) || 0) + estGainOfSubject(sk, state),
    0
  );
}

export function actualTotalScore(state: WorkbenchState): number {
  if (state.exams.length) {
    const last = state.exams[state.exams.length - 1].scores;
    return SUBJECT_ORDER.reduce((acc, sk) => acc + (Number(last[sk]) || 0), 0);
  }
  return SUBJECT_ORDER.reduce((acc, sk) => acc + (Number(state.base[sk]) || 0), 0);
}

export function targetTotalScore(state: WorkbenchState): number {
  return SUBJECT_ORDER.reduce((acc, sk) => acc + (Number(state.target[sk]) || 0), 0);
}

export function stageTargetTotalScore(state: WorkbenchState): number {
  const st = state.stageTarget || STAGE_TARGET_600;
  return SUBJECT_ORDER.reduce((acc, sk) => acc + (Number(st[sk]) || 0), 0);
}

export function baseTotalScore(state: WorkbenchState): number {
  return SUBJECT_ORDER.reduce((acc, sk) => acc + (Number(state.base[sk]) || 0), 0);
}

export interface EmotionWavePoint {
  day: number;
  dateLabel: string;
  phaseIndex: 0 | 1 | 2;
  loadPct: number;
  moodForecast: string;
  isRecovery: boolean;
  strategy: string;
}

export const EMOTION_WAVE_25: EmotionWavePoint[] = Array.from({ length: SPRINT_TOTAL_DAYS }, (_, idx) => {
  const day = idx + 1;
  const dateIso = addDays(SPRINT_START, idx);
  const [, mm, dd] = dateIso.split('-');
  const dateLabel = `${Number(mm)}/${Number(dd)}`;
  const phaseIndex: 0 | 1 | 2 = day <= 9 ? 0 : day <= 19 ? 1 : 2;
  const isRecovery = day % 5 === 0;

  let loadPct = 68;
  let moodForecast = '稳步投入';
  let strategy = '按 90 分钟超昼夜节律推进主科，不熬夜';

  if (phaseIndex === 0) {
    if (isRecovery) {
      loadPct = 52;
      moodForecast = '首个缓冲日 · 焦虑回落';
      strategy = '下午减负 35%，梳理前 4 天错因并散步放松';
    } else if (day <= 3) {
      loadPct = 64 + day * 3;
      moodForecast = '启动适应期 · 易现畏难';
      strategy = '只看教材主干与基础例题，拒绝压轴题挫败感';
    } else {
      loadPct = 74;
      moodForecast = '掌控感建立期';
      strategy = '每日 35min 基础选填 + 30min 卡片巩固';
    }
  } else if (phaseIndex === 1) {
    if (isRecovery) {
      loadPct = 54;
      moodForecast = '高原泄压日 · 修复记忆';
      strategy = '暂停高压新题，只过黑体字、模板与 45min 有氧运动';
    } else if (day >= 11 && day <= 15) {
      loadPct = 82;
      moodForecast = '高原倦怠易发区';
      strategy = '遇分值停滞只盯错因归类，用运动代谢皮质醇';
    } else {
      loadPct = 86;
      moodForecast = '中档突破上升期';
      strategy = '专攻 2025–2026 四川中档真题，稳拿步骤分';
    }
  } else {
    if (isRecovery) {
      loadPct = 46;
      moodForecast = '考前轻缓定心日';
      strategy = '停止新题输入，只看红标记忆卡与定心卡，22:00 断电';
    } else if (day >= 23) {
      loadPct = 56;
      moodForecast = '收敛蓄能 · 防失眠过醒';
      strategy = '轻唤醒 + 7.5h 睡眠保护，保持松弛敏锐心流';
    } else {
      loadPct = 68;
      moodForecast = '生物钟稳态模拟';
      strategy = '按高考时间节奏演练，错题当日轻复盘';
    }
  }

  return { day, dateLabel, phaseIndex, loadPct, moodForecast, isRecovery, strategy };
});

export const MOOD_PRESCRIPTIONS: Record<
  MoodLevel,
  {
    label: string;
    short: string;
    badgeCls: string;
    cardCls: string;
    prescription: string;
    taskTip: string;
  }
> = {
  flow: {
    label: '精力充沛 · 心流态',
    short: '心流充沛',
    badgeCls: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    cardCls: 'border-emerald-200 bg-emerald-50/50',
    prescription: '前额叶专注度处在高位：上午 90 分钟黄金块可优先攻克 1 个薄弱硬核专题，仍须严格在 17:30 停下运动并按时就寝，防止过度透支引发次日情绪回落。',
    taskTip: '正常推进全块任务 + 可选做 1 组变式巩固',
  },
  steady: {
    label: '平稳正常 · 常规节律',
    short: '平稳正常',
    badgeCls: 'border-blue-300 bg-blue-50 text-blue-800',
    cardCls: 'border-blue-200 bg-blue-50/40',
    prescription: '这是 25 天中最可持续的状态：按 90/85 分钟块推进，中间留足 20 分钟远眺与 35 分钟午休，不盲目加码也不焦虑比较。',
    taskTip: '严格遵循今日节律块与傍晚 45 分钟有氧放松',
  },
  tired: {
    label: '疲惫倦怠 · 高原疲态',
    short: '疲惫倦怠',
    badgeCls: 'border-amber-300 bg-amber-50 text-amber-900',
    cardCls: 'border-amber-200 bg-amber-50/50',
    prescription: '大脑提示神经疲劳（多发于第 10–16 天高原期）：今日已为你切换“低耗能巩固模式”，暂停高压运算大题，改用“教材黑体字 + 记忆卡 + 45 分钟快走 + 22:00 早睡”完成修复。',
    taskTip: '已自动降载：优先完成前 2 个轻量核心块并早睡',
  },
  anxious: {
    label: '焦虑烦躁 · 情绪波动',
    short: '焦虑波动',
    badgeCls: 'border-rose-300 bg-rose-50 text-rose-900',
    cardCls: 'border-rose-200 bg-rose-50/50',
    prescription: '情绪降噪处方：① 先做 2 分钟 4-7-8 深呼吸（吸4秒-屏7秒-呼8秒）；② 今日跳过一切难题与模考估分，只做最有把握的 2 个基础任务找回“我能掌控”的确定感；③ 傍晚务必出门快走 25 分钟。',
    taskTip: '情绪保护中：只完成带「稳心」标记的确定性任务即可收工',
  },
};

export function getSprintDayMeta(dateStr: string) {
  const rawIdx = diffDays(SPRINT_START, dateStr);
  const dayIdx = clamp(rawIdx, 0, SPRINT_TOTAL_DAYS - 1);
  const dayNumber = dayIdx + 1;
  const phaseIdx: 0 | 1 | 2 = dayNumber <= 9 ? 0 : dayNumber <= 19 ? 1 : 2;
  const isRecoveryDay = dayNumber % 5 === 0;
  const wave = EMOTION_WAVE_25[dayIdx];
  return { dayIdx, dayNumber, phaseIdx, isRecoveryDay, wave };
}

const SLOTS: { time: string; subj: SubjectKey[]; dur: number }[] = [
  { time: '08:30 – 10:00', subj: ['math', 'phy'], dur: 90 },
  { time: '10:20 – 11:50', subj: ['phy', 'math'], dur: 90 },
  { time: '14:15 – 15:40', subj: ['chem'], dur: 85 },
  { time: '16:00 – 17:25', subj: ['bio'], dur: 85 },
  { time: '19:15 – 20:35', subj: ['chinese', 'english'], dur: 80 },
];

const PHASE_ACTIONS = [
  [
    { t: '稳态启动 · 讲义主干+基础例题', d: '通读本章主干并独立推导，只做教材例题与 8 道基础题（跳过压轴）' },
    { t: '稳态启动 · 教材精读+小胜检验', d: '精读对应教材节次、黑体字与实验，完成讲义基础自测建立信心' },
  ],
  [
    { t: '高原攻坚 · 2025–2026 四川中档题', d: '做四川对标特训 + 历年中档题，错题归因但不自我批评' },
    { t: '高原缓冲 · 模板定型+稳分练习', d: '卡时间做 1 组中档专项，背熟规范长句与步骤得分点' },
  ],
  [
    { t: '收敛定心 · 生物钟轻量模拟', d: '按高考时段完成节奏演练（不碰生僻新题），守住确定性分数' },
  ],
];

export interface DailyTaskItem {
  id: string;
  subj: SubjectKey | 'mix';
  chap?: string;
  lessonId?: string;
  lessonNo?: string;
  name: string;
  full: string;
  act: string;
  desc: string;
  time: string;
  dur: number;
  tbHint?: string;
  roiMeta?: {
    pointId: string;
    questionTypeLabel: string;
    roi: number;
    expectedGain: number;
    costMins: number;
    examFreq: number;
    errorRate: number;
    itemScore: number;
  };
}

export function getTasksForDate(
  dateStr: string,
  state: WorkbenchState,
  scheduleMode: 'roi' | 'sequential' = 'roi'
): DailyTaskItem[] {
  const { dayIdx, dayNumber, phaseIdx: ph, isRecoveryDay } = getSprintDayMeta(dateStr);
  const mood: MoodLevel = state.moodByDate?.[dateStr] || 'steady';
  const lowLoadMode = isRecoveryDay || mood === 'tired' || mood === 'anxious';
  const list: DailyTaskItem[] = [];

  // In recovery / tired / anxious mode, keep only 3 focused academic blocks (morning + light afternoon) to protect mental energy
  const activeSlots = lowLoadMode ? SLOTS.filter((_, idx) => idx === 0 || idx === 2 || idx === 4) : SLOTS;

  activeSlots.forEach((slot, si) => {
    const sk = slot.subj[si === 0 ? dayIdx % slot.subj.length : (dayIdx + 1) % slot.subj.length];
    const allCh = SUBJECTS[sk].chapters.map((c) => ({ ...c, subj: sk }));
    const sorted =
      scheduleMode === 'sequential'
        ? allCh.slice().sort((a, b) => {
            const la = LESSON_MAP[CHAP_TO_LESSON[a.id] || ''];
            const lb = LESSON_MAP[CHAP_TO_LESSON[b.id] || ''];
            return (parseInt(la?.no || '999', 10) || 999) - (parseInt(lb?.no || '999', 10) || 999);
          })
        : rankedChapters(state, sk).map((r) => r.chapter);

    // Deduplicate chapters sharing one lesson
    const seen = new Set<string>();
    const dedup = sorted.filter((c) => {
      const lid = CHAP_TO_LESSON[c.id];
      if (!lid) return true;
      if (seen.has(lid)) return false;
      seen.add(lid);
      return true;
    });

    const weak = dedup.filter((c) => masteryOfChapter(c, state.pts) < 0.7);
    const pool = weak.length ? weak : dedup;
    if (!pool.length) return;

    const occBase = ph === 0 ? dayIdx : dayIdx - (ph === 1 ? 9 : 19);
    const occ = si === activeSlots.length - 1 ? Math.floor(Math.max(0, occBase) / 2) : Math.max(0, occBase);
    const pick = pool[occ % pool.length];
    const acts = PHASE_ACTIONS[ph];
    const act = acts[(dayIdx + si) % acts.length];
    const lid = CHAP_TO_LESSON[pick.id];
    const les = lid ? LESSON_MAP[lid] : undefined;
    const tb = TEXTBOOK_MAP[pick.id];
    const sec = tb?.sections?.[0]?.replace(/^.*?[：:]/, '') || '';
    const hw = tb?.hw ? (tb.hw.length > 42 ? `${tb.hw.slice(0, 42)}…` : tb.hw) : '';

    const adaptedAct = lowLoadMode
      ? `稳心轻学 · 教材复盘与基础巩固（第 ${dayNumber} 天减负节奏）`
      : act.t;
    const adaptedDesc = lowLoadMode
      ? `${les ? `翻阅第 ${les.no} 讲知识拓扑与黑体字结论，` : ''}只做 5 道确定性基础例题找回掌控感，不熬耗时`
      : `${les ? `先攻第 ${les.no} 讲，再` : ''}${act.d}`;

    list.push({
      id: `${dateStr}-s${si}`,
      subj: sk,
      chap: pick.id,
      lessonId: les?.id,
      lessonNo: les?.no,
      name: pick.name.replace(/^[^·]*·\s*/, ''),
      full: pick.name,
      act: adaptedAct,
      desc: adaptedDesc,
      time: slot.time,
      dur: lowLoadMode ? Math.min(60, slot.dur) : slot.dur,
      tbHint: sec || hw ? `教材：${sec || '本章'}${hw ? ` · 课后题：${hw}` : ''}` : undefined,
    });
  });

  list.push(
    {
      id: `${dateStr}-m0`,
      subj: 'mix',
      name: '晨间记忆卡 + 核心词 30 分钟',
      full: '间隔重复',
      act: '稳心 · 过今日到期卡片',
      desc: '保证夜间 7.5h+ 睡眠后清醒过卡；认出来不算，合眼 3 秒说出关键条件即通过',
      time: '07:20 – 07:50',
      dur: 30,
    },
    {
      id: `${dateStr}-m-health`,
      subj: 'mix',
      name: isRecoveryDay ? '情绪缓冲日 · 户外有氧与彻底放空' : '傍晚有氧运动 + 皮质醇清零',
      full: '身心健康节律',
      act: isRecoveryDay ? '4+1 恢复日：快走/拉伸 + 远离题海 45 分钟' : '快走/慢跑/拉伸 25–45 分钟',
      desc: isRecoveryDay
        ? '每 4 天推进配 1 天恢复日是 25 天防倦怠的核心机制；运动后洗热水澡、听轻音乐放松'
        : '傍晚有氧代谢白天堆积的压力激素，明显改善晚间学习效率与睡眠深度',
      time: '17:30 – 18:15',
      dur: 45,
    },
    {
      id: `${dateStr}-m1`,
      subj: 'mix',
      name: lowLoadMode ? '错题轻量浏览 25 分钟' : '错题回炉 40 分钟',
      full: '错题本',
      act: lowLoadMode ? '稳心 · 只看今天最容易改对的 3 道错题' : '清零今日错题与到期复习',
      desc: '归入八大错因并写下“下次第一眼反应”，绝不因做错而自我否定',
      time: '20:50 – 21:30',
      dur: lowLoadMode ? 25 : 40,
    },
    {
      id: `${dateStr}-m2`,
      subj: 'mix',
      name: '合书默写 + 情绪自评与助眠收口',
      full: '主动回忆与睡眠保护',
      act: '记录 3 个已掌握点，22:30 准时入睡',
      desc: '睡前写下今日完成的小胜利替代焦虑空想，22:00 停止刷题，保证 7.5–8 小时记忆固化睡眠',
      time: '21:30 – 22:00',
      dur: 30,
    }
  );

  return list;
}
