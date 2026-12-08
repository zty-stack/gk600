import rawSubjects from './extracted/subjects.json';
import rawPlan from './extracted/plan.json';
import rawLessonIndex from './extracted/lesson_index.json';
import {
  ChainMeta,
  ChapterItem,
  MoodLevel,
  PhaseInfo,
  SubjectData,
  SubjectKey,
  SubjectPlaybook,
  WorkbenchState,
} from '../types/workbench';
import { getDailyMainlineQueue } from '../utils/mainline';
import { DEFAULT_ENGINE_CONFIG, masteryOfChapter } from '../domain/mastery';

export { DEFAULT_ENGINE_CONFIG, masteryOfChapter };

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

export interface LessonSummary {
  id: string;
  chain: SubjectKey;
  no: string;
  mins: number;
  title: string;
  sub: string;
  short?: string;
  quizCount: number;
  chapIds: string[];
}

interface LessonIndexPayload {
  chains: ChainMeta[];
  lessonOrder: string[];
  lessonChap: Record<string, string[]>;
  mastery750Chapters: Record<SubjectKey, ChapterItem[]>;
  lessonSummaries: LessonSummary[];
}

const INDEX_DATA = rawLessonIndex as LessonIndexPayload;
const BASE_SUBJECTS = rawSubjects as Record<SubjectKey, SubjectData>;

export const SUBJECTS: Record<SubjectKey, SubjectData> = SUBJECT_ORDER.reduce((acc, sk) => {
  acc[sk] = {
    ...BASE_SUBJECTS[sk],
    chapters: [...BASE_SUBJECTS[sk].chapters, ...(INDEX_DATA.mastery750Chapters[sk] || [])],
  };
  return acc;
}, {} as Record<SubjectKey, SubjectData>);

export const CHAINS: ChainMeta[] = INDEX_DATA.chains;
export const LESSON_ORDER: string[] = INDEX_DATA.lessonOrder;
export const LESSON_CHAP: Record<string, string[]> = INDEX_DATA.lessonChap;
export const LESSON_SUMMARIES: LessonSummary[] = INDEX_DATA.lessonSummaries;
export const LESSON_SUMMARY_MAP: Record<string, LessonSummary> = Object.fromEntries(
  LESSON_SUMMARIES.map((l) => [l.id, l])
);

export const MASTERY_750_LESSON_IDS = new Set(
  LESSON_SUMMARIES.filter(
    (l) => Number(l.no) >= 81 || l.no.includes('750') || l.title.includes('750')
  ).map((l) => l.id)
);

export const PHASES = rawPlan.phases as PhaseInfo[];
export const TIMETABLE = rawPlan.timetable as [string, string, string, string][];
export const PLAYS = rawPlan.plays as SubjectPlaybook[];

export const ALL_CHAPTERS: (ChapterItem & { subj: SubjectKey })[] = SUBJECT_ORDER.flatMap((sk) =>
  SUBJECTS[sk].chapters.map((ch) => ({ ...ch, subj: sk }))
);

export const CHAPTER_MAP: Record<string, ChapterItem & { subj: SubjectKey }> = Object.fromEntries(
  ALL_CHAPTERS.map((c) => [c.id, c])
);

export const CHAP_TO_LESSON: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  LESSON_SUMMARIES.forEach((l) => {
    if (CHAPTER_MAP[l.id]) map[l.id] = l.id;
  });
  Object.entries(LESSON_CHAP).forEach(([lid, cids]) => {
    if (!LESSON_SUMMARY_MAP[lid]) return;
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
  {
    subj: '语文',
    paper: '全国新课标 II 卷',
    book: '统编版（必修上/下 + 选必上/中/下）',
    mode: '原始分 150 分 · 150 min',
    detail: '现代文阅读 35 分 + 古诗文 35 分 + 语用 20 分 + 作文 60 分',
  },
  {
    subj: '数学',
    paper: '全国新课标 II 卷（19 题新结构）',
    book: '人教 A 版（必修1-2 + 选必1-3）',
    mode: '原始分 150 分 · 120 min',
    detail: '8单选(40) + 3多选(18) + 3填空(15) = 选填 73 分；5 解答题 = 77 分（13+15+15+17+17）',
  },
  {
    subj: '英语',
    paper: '全国新课标 II 卷',
    book: '外研版（必修1-3 + 选必1-4）',
    mode: '原始分 150 分 · 120 min',
    detail: '听力 30 分 + 阅读 40 分 + 七选五 10 分 + 完形 15 分 + 语填 15 分 + 应用文 15 分 + 读后续写 25 分',
  },
  {
    subj: '物理',
    paper: '四川省自主命题（新高考首选）',
    book: '教科版（必修1-3 + 选必1-3）',
    mode: '原始分 100 分 · 75 min',
    detail: '单选 + 多选 + 力电实验 + 计算大题，重过程建模与步骤分',
  },
  {
    subj: '化学',
    paper: '四川省自主命题（新高考再选）',
    book: '人教版（必修1-2 + 选必1-3）',
    mode: '等级赋分 100 分 · 75 min',
    detail: '15 道单选 × 3 = 45 分 + 4 道非选择题（流程/原理/实验/有机）55 分',
  },
  {
    subj: '生物',
    paper: '四川省自主命题（新高考再选）',
    book: '人教版（必修1-2 + 选必1-3）',
    mode: '等级赋分 100 分 · 75 min',
    detail: '单选紧扣人教版黑体与旁栏原话；非选择重因果长句、遗传系谱与实验对照',
  },
];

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
  return new Date(y || 2026, (m || 1) - 1, d || 1);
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

export function createDefaultState(): WorkbenchState {
  const start = todayIso();
  const examDate = addDays(start, SPRINT_TOTAL_DAYS);
  return {
    v: 7,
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
    telemetryStream: [],
    moodByDate: {},
    engineConfig: { ...DEFAULT_ENGINE_CONFIG },
    rubricLossLogs: [],
    resolvedTwinAlerts: [],
    pinnedRoiIds: [],
    trendFeedback: {},
    savedMaterialSnippets: [],
    calibration: { calibrated: false },
    sprint: { startDate: start, examDate },
    roiCooldown: {},
    settings: { pomoMin: 25 },
  };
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
  const latestExam = state.exams[state.exams.length - 1];
  if (latestExam) {
    const last = latestExam.scores;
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

  let loadPct: number;
  let moodForecast: string;
  let strategy: string;

  if (phaseIndex === 0) {
    if (isRecovery) {
      loadPct = 52;
      moodForecast = '缓冲整固日 · 节奏回落';
      strategy = '下午减负 35%，梳理前 4 天错因并散步放松';
    } else if (day <= 3) {
      loadPct = 64 + day * 3;
      moodForecast = '启动适应期';
      strategy = '只看教材主干与基础例题，建立稳定节奏';
    } else {
      loadPct = 74;
      moodForecast = '掌控感建立期';
      strategy = '每日基础选填训练 + 卡片巩固';
    }
  } else if (phaseIndex === 1) {
    if (isRecovery) {
      loadPct = 54;
      moodForecast = '高原缓冲日 · 整理记忆';
      strategy = '暂停高难新题，复盘教材结论与 30min 轻运动';
    } else if (day >= 11 && day <= 15) {
      loadPct = 82;
      moodForecast = '中段坚持期';
      strategy = '盯紧错因归类与步骤规范，用运动与作息保持精力';
    } else {
      loadPct = 86;
      moodForecast = '中档突破上升期';
      strategy = '专攻近两年中档真题，稳拿过程步骤分';
    }
  } else {
    if (isRecovery) {
      loadPct = 46;
      moodForecast = '考前轻缓定心日';
      strategy = '减少新题输入，回看高频记忆卡，按时休息';
    } else if (day >= 23) {
      loadPct = 56;
      moodForecast = '收敛蓄能期';
      strategy = '保持 7.5h 睡眠与平稳专注节律';
    } else {
      loadPct = 68;
      moodForecast = '考场时段适应';
      strategy = '按考试时段节奏演练，错题当日复盘';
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
    label: '精力充沛 · 状态高',
    short: '状态充沛',
    badgeCls: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    cardCls: 'border-emerald-200 bg-emerald-50/50',
    prescription: '当前专注度处在高位：上午块可优先推进 1 个重点专题，仍需按时停下活动并保持作息稳定，避免透支。',
    taskTip: '正常推进全块任务 + 可选做 1 组变式巩固',
  },
  steady: {
    label: '平稳正常 · 常规节律',
    short: '平稳正常',
    badgeCls: 'border-blue-300 bg-blue-50 text-blue-800',
    cardCls: 'border-blue-200 bg-blue-50/40',
    prescription: '这是冲刺周期内最可持续的状态：按计划块推进，块间适当远眺与午休，稳步完成每日清单。',
    taskTip: '遵循今日节律块推进，保持作息规律',
  },
  tired: {
    label: '体感疲惫 · 自动减载',
    short: '体感疲惫',
    badgeCls: 'border-amber-300 bg-amber-50 text-amber-900',
    cardCls: 'border-amber-200 bg-amber-50/50',
    prescription: '今日自评偏累：已为你按比例减载至轻量节奏，暂停高耗能压轴题，优先过教材要点与到期卡片并早睡休息。',
    taskTip: '已全科按 0.6 比例减载，优先稳分与早睡',
  },
  anxious: {
    label: '紧张波动 · 轻量稳心',
    short: '紧张波动',
    badgeCls: 'border-rose-300 bg-rose-50 text-rose-900',
    cardCls: 'border-rose-200 bg-rose-50/50',
    prescription: '紧张降噪建议：① 先休息 5 分钟调整呼吸节奏；② 今日暂停压轴难题，全科只做确定性高的基础巩固任务；③ 傍晚适当散步放松。',
    taskTip: '已全科按 0.6 比例减载，稳步完成确定性基础任务',
  },
};

export function getSprintDayMeta(
  dateStr: string,
  sprint?: { startDate: string; examDate: string }
) {
  const startDate = sprint?.startDate || SPRINT_START;
  const examDate = sprint?.examDate || SPRINT_END;
  const totalDays = Math.max(1, diffDays(startDate, examDate));
  const rawIdx = diffDays(startDate, dateStr);
  const dayIdx = clamp(rawIdx, 0, totalDays - 1);
  const dayNumber = dayIdx + 1;
  const daysRemaining = Math.max(0, diffDays(dateStr, examDate));
  const progressRatio = dayNumber / totalDays;
  const phaseIdx: 0 | 1 | 2 = progressRatio <= 0.36 ? 0 : progressRatio <= 0.76 ? 1 : 2;
  const isRecoveryDay = dayNumber % 5 === 0;
  const waveIdx = clamp(Math.round(((dayIdx / Math.max(1, totalDays - 1)) * (EMOTION_WAVE_25.length - 1))), 0, EMOTION_WAVE_25.length - 1);
  const baseWave = EMOTION_WAVE_25[waveIdx];
  const dateObj = parseIsoDate(dateStr);
  const dateLabel = `${dateObj.getMonth() + 1}/${dateObj.getDate()}`;
  return {
    dayIdx,
    dayNumber,
    totalDays,
    daysRemaining,
    startDate,
    examDate,
    phaseIdx,
    isRecoveryDay,
    wave: { ...baseWave, day: dayNumber, dateLabel, isRecovery: isRecoveryDay, phaseIndex: phaseIdx },
  };
}

export interface ScheduleSlotSpec {
  time: string;
  subj: SubjectKey;
  dur: number;
  blockLabel?: string;
}

/**
 * 均衡课表槽位构造（总学术时长 380m ∈ [330, 400]，六科全覆盖；
 * 语文、英语双块组合，主语科 80m（两块各 40m）+ 辅语科 30m；math/phy 70m，chem/bio 65m）
 */
export function buildBalancedSlots(dayIdx: number): ScheduleSlotSpec[] {
  const primaryLang: SubjectKey = dayIdx % 2 === 0 ? 'chinese' : 'english';
  const secondaryLang: SubjectKey = primaryLang === 'chinese' ? 'english' : 'chinese';
  return [
    { time: '08:30 – 09:40', subj: 'math', dur: 70 },
    { time: '09:50 – 11:00', subj: 'phy', dur: 70 },
    { time: '11:10 – 11:50', subj: primaryLang, dur: 40, blockLabel: '区块 1 · 文本与语用' },
    { time: '14:00 – 15:05', subj: 'chem', dur: 65 },
    { time: '15:15 – 16:20', subj: 'bio', dur: 65 },
    { time: '16:30 – 17:10', subj: primaryLang, dur: 40, blockLabel: '区块 2 · 读写强化' },
    { time: '19:15 – 19:45', subj: secondaryLang, dur: 30, blockLabel: '每日保持块' },
  ];
}

export const SLOTS = buildBalancedSlots(0);

const PHASE_ACTIONS = [
  [
    { t: '稳态启动 · 讲义主干+基础例题', d: '通读本讲主干并独立推导，完成基础自测题' },
    { t: '稳态启动 · 教材精读+自查清单', d: '核对教材对应章节与实验要点，完成讲义微练习' },
  ],
  [
    { t: '高原攻坚 · 近年中档题练习', d: '做对应中档专项并核对采分步骤，整理错因' },
    { t: '高原缓冲 · 规范作答巩固', d: '限时完成 1 组中档练习，强化书写规范与公式前提' },
  ],
  [
    { t: '收敛定心 · 考场节奏保持', d: '按考试时段完成节奏保持练习，守住确定性得分' },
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
  isRoiFastTrack?: boolean;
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
  scheduleMode: 'roi' | 'sequential' = 'roi',
  roiPriorityLessons?: { lessonId: string; kcId: string; mastery: number; tierLabel: string }[]
): DailyTaskItem[] {
  const { dayIdx, dayNumber, phaseIdx: ph, isRecoveryDay } = getSprintDayMeta(dateStr, state.sprint);
  const mood: MoodLevel = state.moodByDate?.[dateStr] || 'steady';
  const lowLoadMode = isRecoveryDay || mood === 'tired' || mood === 'anxious';
  const activeSlots = buildBalancedSlots(dayIdx);

  const mainlineQueue = getDailyMainlineQueue({
    dateStr,
    state,
    lessons: LESSON_SUMMARIES,
    scheduleMode,
    roiPriorityLessons,
  });

  const pickedBySubj = new Map<SubjectKey, typeof mainlineQueue.picks[number]>();
  mainlineQueue.picks.forEach((p) => {
    if (!pickedBySubj.has(p.subj)) pickedBySubj.set(p.subj, p);
  });

  const seenLessonForSecondBlock = new Set<string>();
  const list: DailyTaskItem[] = [];

  activeSlots.forEach((slot, si) => {
    const sk = slot.subj;
    const allCh = SUBJECTS[sk].chapters.map((c) => ({ ...c, subj: sk }));
    const pickInfo = pickedBySubj.get(sk);

    let les = pickInfo ? LESSON_SUMMARY_MAP[pickInfo.lessonId] : undefined;
    const isSecondLangBlock = Boolean(les && seenLessonForSecondBlock.has(les.id));
    if (isSecondLangBlock) {
      // Pick the following uncompleted lesson in the same subject for block 2 if available
      const subjLessons = LESSON_SUMMARIES.filter((l) => l.chain === sk);
      const nextLes = subjLessons.find((l) => l.id !== les?.id && !state.lessons[l.id]) || subjLessons.find((l) => l.id !== les?.id);
      if (nextLes) les = nextLes;
    } else if (les) {
      seenLessonForSecondBlock.add(les.id);
    }

    const chapId = (les?.chapIds && les.chapIds[0]) || allCh[0]?.id;
    const chap = (chapId ? CHAPTER_MAP[chapId] : undefined) || allCh[0];
    const acts = PHASE_ACTIONS[ph] ?? PHASE_ACTIONS[0] ?? [{ t: '稳态启动', d: '通读主干并完成基础自测' }];
    const act = acts[(dayIdx + si) % acts.length] ?? { t: '稳态启动', d: '通读主干并完成基础自测' };
    const isRoi = Boolean(pickInfo?.isRoiFastTrack && !isSecondLangBlock);

    const baseDur = slot.dur;
    const finalDur = lowLoadMode ? Math.round(baseDur * 0.6) : baseDur;

    const adaptedAct = lowLoadMode
      ? `轻量巩固 · 基础复盘（第 ${dayNumber} 天减载节奏）`
      : isRoi
      ? `ROI 快插 · ${act.t}`
      : slot.blockLabel
      ? `${slot.blockLabel} · ${act.t}`
      : act.t;

    const adaptedDesc = lowLoadMode
      ? `${les ? `回顾第 ${les.no} 讲核心结论，` : ''}做 5 道确定性基础题稳住手感`
      : `${les ? `推进第 ${les.no} 讲《${les.title}》，` : ''}${act.d}`;

    list.push({
      id: `${dateStr}-s${si}`,
      subj: sk,
      chap: chap?.id,
      lessonId: les?.id,
      lessonNo: les?.no,
      name: les?.title || chap?.name.replace(/^[^·]*·\s*/, '') || SUBJECTS[sk].name,
      full: les ? `第 ${les.no} 讲 · ${les.title}` : chap?.name || SUBJECTS[sk].name,
      act: adaptedAct,
      desc: adaptedDesc,
      time: slot.time,
      dur: finalDur,
      isRoiFastTrack: isRoi,
    });
  });

  // Single consolidated mix task kept strictly within 20-30m
  const mixBaseDur = 25;
  list.push({
    id: `${dateStr}-m0`,
    subj: 'mix',
    name: lowLoadMode ? '轻量化记忆卡与错题整理 15 分钟' : '到期记忆卡提取与错题复盘 25 分钟',
    full: '间隔重复与错题收口',
    act: lowLoadMode ? '稳心轻练 · 过到期高频卡 + 早睡休息' : '先提取后核对 · 完成今日到期卡与错题自评',
    desc: '认出来不算通过，合眼回忆关键前提后再翻面自评（20–30 分钟收口）',
    time: '20:30 – 20:55',
    dur: lowLoadMode ? Math.round(mixBaseDur * 0.6) : mixBaseDur,
  });

  return list;
}
