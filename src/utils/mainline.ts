import { SubjectKey, WorkbenchState } from '../types/workbench';

export interface MainlineLessonLike {
  id: string;
  chain: SubjectKey;
  no: string;
  title: string;
  chapIds?: string[];
}

export interface MainlineSubjectProgress {
  subj: SubjectKey;
  completed: number;
  total: number;
  pct: number;
  nextLesson?: MainlineLessonLike;
}

const SUBJECT_KEYS: SubjectKey[] = ['chinese', 'math', 'english', 'phy', 'chem', 'bio'];

function parseLessonOrderNo(no: string): number {
  const m = no.match(/\d+/);
  return m ? parseInt(m[0], 10) : 999;
}

function diffIsoDays(a: string, b: string): number {
  const pa = a.split('-').map(Number);
  const pb = b.split('-').map(Number);
  const da = new Date(pa[0] || 2026, (pa[1] || 1) - 1, pa[2] || 1).getTime();
  const db = new Date(pb[0] || 2026, (pb[1] || 1) - 1, pb[2] || 1).getTime();
  return Math.round((db - da) / 86400000);
}

export function getMainlineSubjectProgress(
  state: WorkbenchState,
  lessons: MainlineLessonLike[]
): Record<SubjectKey, MainlineSubjectProgress> {
  const result = {} as Record<SubjectKey, MainlineSubjectProgress>;
  SUBJECT_KEYS.forEach((subj) => {
    const subjLessons = lessons
      .filter((l) => l.chain === subj)
      .slice()
      .sort((a, b) => parseLessonOrderNo(a.no) - parseLessonOrderNo(b.no));
    const completed = subjLessons.filter((l) => Boolean(state.lessons[l.id])).length;
    const nextLesson = subjLessons.find((l) => !state.lessons[l.id]) || subjLessons[0];
    const total = subjLessons.length;
    result[subj] = {
      subj,
      completed,
      total,
      pct: total > 0 ? Math.round((completed / total) * 100) : 0,
      nextLesson,
    };
  });
  return result;
}

export function getMainlineNextLesson(
  state: WorkbenchState,
  lessons: MainlineLessonLike[],
  preferSubj?: SubjectKey
): MainlineLessonLike | undefined {
  const progress = getMainlineSubjectProgress(state, lessons);
  if (preferSubj && progress[preferSubj]?.nextLesson && !state.lessons[progress[preferSubj].nextLesson!.id]) {
    return progress[preferSubj].nextLesson;
  }
  const ordered = SUBJECT_KEYS.map((s) => progress[s]).sort((a, b) => a.pct - b.pct);
  for (const item of ordered) {
    if (item.nextLesson && !state.lessons[item.nextLesson.id]) {
      return item.nextLesson;
    }
  }
  return preferSubj ? progress[preferSubj]?.nextLesson : lessons[0];
}

export interface DailyMainlinePick {
  subj: SubjectKey;
  lessonId: string;
  kcId?: string;
  isRoiFastTrack: boolean;
}

export function getDailyMainlineQueue(params: {
  dateStr: string;
  state: WorkbenchState;
  lessons: MainlineLessonLike[];
  scheduleMode?: 'roi' | 'sequential';
  roiPriorityLessons?: { lessonId: string; kcId: string; mastery: number; tierLabel: string }[];
}): {
  picks: DailyMainlinePick[];
  roiCooldownUpdates: Record<string, string>;
} {
  const { dateStr, state, lessons, scheduleMode = 'roi', roiPriorityLessons = [] } = params;
  const progress = getMainlineSubjectProgress(state, lessons);
  const picks: DailyMainlinePick[] = [];
  const roiCooldownUpdates: Record<string, string> = {};

  // Eligible ROI fast-track: at most 1/day, only if unmastered wrong or m < 0.5, and cooldown >= 3 days
  let roiFastTrackPick: { subj: SubjectKey; lessonId: string; kcId: string } | null = null;
  if (scheduleMode === 'roi' && roiPriorityLessons.length > 0) {
    for (const candidate of roiPriorityLessons) {
      const lastFastTrackDate = state.roiCooldown?.[candidate.kcId];
      if (lastFastTrackDate && diffIsoDays(lastFastTrackDate, dateStr) < 3) continue;
      const les = lessons.find((l) => l.id === candidate.lessonId);
      if (!les) continue;
      const hasUnmasteredWrong = (state.wrongs || []).some(
        (w) =>
          !w.mastered &&
          (w.kcId === candidate.kcId ||
            w.lessonId === les.id ||
            (w.chapId && les.chapIds?.includes(w.chapId)))
      );
      if (!hasUnmasteredWrong && candidate.mastery >= 0.5) continue;
      roiFastTrackPick = { subj: les.chain, lessonId: les.id, kcId: candidate.kcId };
      roiCooldownUpdates[candidate.kcId] = dateStr;
      break;
    }
  }

  SUBJECT_KEYS.forEach((subj) => {
    if (roiFastTrackPick && roiFastTrackPick.subj === subj) {
      picks.push({
        subj,
        lessonId: roiFastTrackPick.lessonId,
        kcId: roiFastTrackPick.kcId,
        isRoiFastTrack: true,
      });
      return;
    }
    const nextLes = progress[subj]?.nextLesson;
    if (nextLes) {
      picks.push({
        subj,
        lessonId: nextLes.id,
        isRoiFastTrack: false,
      });
    }
  });

  return { picks, roiCooldownUpdates };
}
