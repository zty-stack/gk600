import rawLessons from './extracted/lessons.json';
import rawTextbook from './extracted/textbook.json';
import rawCards from './extracted/cards.json';
import {
  ENRICHED_CARDS,
  CROSS_LINKS as BASE_CROSS_LINKS,
  LESSON_VISUAL_MAP as BASE_LESSON_VISUAL_MAP,
  SICHUAN_DRILLS as BASE_SICHUAN_DRILLS,
} from './enrichment';
import {
  MASTERY_750_CARDS,
  MASTERY_750_CROSS_LINKS,
  MASTERY_750_DRILLS,
  MASTERY_750_LESSONS,
  MASTERY_750_ONEPAGER,
  MASTERY_750_TEXTBOOK,
  MASTERY_750_VISUAL_MAP,
} from './mastery750';
import {
  SICHUAN_QUESTION_BLUEPRINTS,
  TARGET_TEMPLATE_YEARS,
  auditExamCoverageMatrix,
  getBaseMergedRealExams,
  getTemplatePracticeItems,
  isOfficialOrSupplementItem,
  mergeRealExamsWithInjected,
  normalizeProvenance,
  PROVENANCE_LABELS,
} from './examTemplateGenerator';
import {
  Flashcard,
  Lesson,
  RealExamPaper,
  SubjectKey,
  TextbookEntry,
  WorkbenchState,
} from '../types/workbench';
import {
  ALL_CHAPTERS,
  CHAPTER_MAP,
  CHAP_TO_LESSON,
  CHAINS,
  DEFAULT_ENGINE_CONFIG,
  EMOTION_WAVE_25,
  LESSON_CHAP,
  LESSON_ORDER,
  LESSON_SUMMARIES,
  LESSON_SUMMARY_MAP,
  MASTERY_750_LESSON_IDS,
  MOOD_PRESCRIPTIONS,
  PHASES,
  PLAYS,
  SICHUAN_VERIFIED_SPECS,
  SLOTS,
  SPRINT_END,
  SPRINT_START,
  SPRINT_TOTAL_DAYS,
  STAGE_TARGET_600,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  SUBJECT_ORDER,
  TIMETABLE,
  TOTAL_TARGET_750,
  actualTotalScore,
  addDays,
  baseTotalScore,
  clamp,
  createDefaultState,
  diffDays,
  estGainOfSubject,
  estTotalScore,
  getSprintDayMeta,
  getTasksForDate,
  masteryOfChapter,
  pad2,
  parseIsoDate,
  prioOfChapter,
  rankedChapters,
  stageTargetTotalScore,
  targetTotalScore,
  toIsoDate,
  todayIso,
  type DailyTaskItem,
  type EmotionWavePoint,
} from './meta';

export {
  ALL_CHAPTERS,
  CHAPTER_MAP,
  CHAP_TO_LESSON,
  CHAINS,
  DEFAULT_ENGINE_CONFIG,
  EMOTION_WAVE_25,
  LESSON_CHAP,
  LESSON_ORDER,
  LESSON_SUMMARIES,
  LESSON_SUMMARY_MAP,
  MASTERY_750_LESSON_IDS,
  MOOD_PRESCRIPTIONS,
  PHASES,
  PLAYS,
  PROVENANCE_LABELS,
  SICHUAN_QUESTION_BLUEPRINTS,
  SICHUAN_VERIFIED_SPECS,
  SLOTS,
  SPRINT_END,
  SPRINT_START,
  SPRINT_TOTAL_DAYS,
  STAGE_TARGET_600,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  SUBJECT_ORDER,
  TARGET_TEMPLATE_YEARS,
  TIMETABLE,
  TOTAL_TARGET_750,
  actualTotalScore,
  addDays,
  auditExamCoverageMatrix,
  baseTotalScore,
  clamp,
  createDefaultState,
  diffDays,
  estGainOfSubject,
  estTotalScore,
  getSprintDayMeta,
  getTasksForDate,
  getTemplatePracticeItems,
  isOfficialOrSupplementItem,
  masteryOfChapter,
  mergeRealExamsWithInjected,
  normalizeProvenance,
  pad2,
  parseIsoDate,
  prioOfChapter,
  rankedChapters,
  stageTargetTotalScore,
  targetTotalScore,
  toIsoDate,
  todayIso,
  type DailyTaskItem,
  type EmotionWavePoint,
};

// Fold legacy ONEPAGER warnings directly onto Lesson.warn (removing separate ONEPAGER export)
const BASE_ONEPAGER = rawLessons.onepager as Record<
  SubjectKey,
  { no: string; title: string; nail: string; warn: string }[]
>;
const WARN_BY_LESSON_NO: Record<string, string> = {};
SUBJECT_ORDER.forEach((sk) => {
  [...(BASE_ONEPAGER[sk] || []), ...(MASTERY_750_ONEPAGER[sk] || [])].forEach((entry) => {
    if (entry.no && entry.warn) {
      WARN_BY_LESSON_NO[entry.no] = entry.warn;
    }
  });
});

export const LESSONS: Lesson[] = [...(rawLessons.lessons as Lesson[]), ...MASTERY_750_LESSONS].map(
  (les) => ({
    ...les,
    warn: les.warn || WARN_BY_LESSON_NO[les.no],
  })
);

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

export const REAL_EXAMS: Record<string, RealExamPaper> = getBaseMergedRealExams();

export const LESSON_MAP: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
export const LESSON_BY_NO: Record<string, Lesson> = Object.fromEntries(
  LESSONS.map((l) => [l.no, l])
);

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
  chapter: (typeof ALL_CHAPTERS)[number];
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

  // Only official | supplement items count toward real-exam attachments and stats
  const mergedExams = mergeRealExamsWithInjected(REAL_EXAMS, injectedExams);
  const realItems: { year: number; item: RealExamPaper['items'][number] }[] = [];
  const allRealItems: LessonConnections['allRealItems'] = [];
  Object.values(mergedExams)
    .sort((a, b) => b.year - a.year)
    .forEach((paper) => {
      paper.items.forEach((it) => {
        if (!isOfficialOrSupplementItem(it, String(paper.year))) return;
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

  // Only count official | supplement real exam items
  const mergedExams = mergeRealExamsWithInjected(REAL_EXAMS, state.injectedExams);
  const realMcqs: RealExamPaper['items'][number][] = [];
  Object.values(mergedExams).forEach((paper) => {
    paper.items.forEach((it) => {
      if (!isOfficialOrSupplementItem(it, String(paper.year))) return;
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
