export type SubjectKey = 'chinese' | 'math' | 'english' | 'phy' | 'chem' | 'bio';

export type TrapType =
  | '概念混淆'
  | '公式记错'
  | '推导跳步'
  | '单位与符号'
  | '审题失误'
  | '以偏概全'
  | '经验误用'
  | '计算失误';

export const TRAP_ADVICE: Record<TrapType, string> = {
  概念混淆: '合书把定义一字不漏复述出来——能说清“它是什么、不是什么”，才算真懂。',
  公式记错: '别死背公式，回讲义看它是从哪两步推出来的。推一遍顶背十遍。',
  推导跳步: '写全每一步过渡，你觉得“显然”的那一步往往藏着前提条件。',
  单位与符号: '物理每步带单位；先定正方向与零势能面，再列方程。',
  审题失误: '动笔前圈出题干限定词（至少/最多/正确/不正确/标况/恒温恒容）。',
  以偏概全: '主动找反例：这个结论有没有边界或例外？例外就是高考坑点。',
  经验误用: '用物理/化学规律替代生活直觉；直觉骗过你一次，就会骗第二次。',
  计算失误: '独立限时做 15 道纯代数/配平计算，草稿纸分区书写、不许跳步。',
};

export interface ChapterItem {
  id: string;
  name: string;
  book: string;
  w: number;
  h: number;
  pts: string[];
  subj?: SubjectKey;
}

export interface SubjectData {
  key: SubjectKey;
  name: string;
  short: string;
  color: string;
  full: number;
  kind: 'raw' | 'graded';
  examMin: number;
  note: string;
  chapters: ChapterItem[];
}

export interface ChainMeta {
  id: SubjectKey;
  name: string;
  sub: string;
  color: string;
  desc: string;
}

export type LessonBlock =
  | { t: 'p' | 'h' | 'key' | 'warn' | 'back'; x: string }
  | { t: 'steps'; title: string; items: string[] }
  | { t: 'ex'; q: string; steps: string[]; ans: string }
  | { t: 'svg'; k: string; cap: string };

export interface LessonQuizTrap {
  oi: number;
  t: string;
  x: string;
}

export interface LessonQuizItem {
  q: string;
  opts: string[];
  a: number;
  why: string;
  d: 1 | 2 | 3;
  traps?: LessonQuizTrap[];
}

export interface LessonLink {
  id: string;
  why: string;
}

export interface Lesson {
  id: string;
  chain: SubjectKey;
  no: string;
  mins: number;
  title: string;
  sub: string;
  short?: string;
  hook: { q: string; tip: string };
  blocks: LessonBlock[];
  nail: string;
  quiz: LessonQuizItem[];
  links: LessonLink[];
}

export interface TextbookEntry {
  sections?: string[];
  labs?: string[];
  columns?: string[];
  hw?: string;
}

export interface Flashcard {
  s: SubjectKey;
  c: string;
  q: string;
  a: string;
  isEnriched?: boolean;
}

export interface RealExamItem {
  id: string;
  subj: SubjectKey;
  no: string;
  type: 'single' | 'multi' | 'open';
  subType?: string;
  track?: 'sichuan' | 'gaokao1';
  province?: string;
  paperLabel?: string;
  lesson?: string;
  chapId?: string;
  knowledgeTags?: string[];
  difficulty?: '易' | '中' | '难';
  isTemplate?: boolean;
  mat?: string;
  q: string;
  opts?: string[];
  a: number | number[] | string;
  why: string;
  score?: number;
}

export interface RealExamMaterial {
  title: string;
  text: string;
}

export interface RealExamPaper {
  year: number;
  title: string;
  note: string;
  materials: Record<string, RealExamMaterial>;
  items: RealExamItem[];
}

export interface SichuanDrillItem {
  id: string;
  subj: SubjectKey;
  chapId: string;
  lessonId?: string;
  tag: string;
  difficulty: '易' | '中' | '难';
  q: string;
  opts: string[];
  a: number;
  why: string;
  pitfall: string;
  traps: string[];
}

export interface CrossLink {
  id: string;
  from: string;
  to: string;
  concept: string;
  principle: string;
  insight: string;
  formulaMap: { leftLabel: string; leftExpr: string; rightLabel: string; rightExpr: string };
  examTransfer: string;
}

export interface MistakeRecord {
  id: string;
  subj: SubjectKey;
  chapId?: string;
  lessonId?: string;
  source: string;
  q: string;
  myChoice?: string;
  correctChoice: string;
  why: string;
  trap: TrapType | string;
  addedAt: string;
  nextReviewAt: string;
  reviewCount: number;
  mastered: boolean;
}

export interface MockExamRecord {
  id: string;
  name: string;
  date: string;
  scores: Record<SubjectKey, number>;
}

export type MoodLevel = 'flow' | 'steady' | 'tired' | 'anxious';

export interface PhaseInfo {
  k: string;
  t: string;
  d: string;
  goal: string;
  emotionNote?: string;
  items: string[];
}

export interface SubjectPlaybook {
  s: string;
  color: string;
  items: string[];
}

export interface WorkbenchState {
  v: number;
  base: Record<SubjectKey, number>;
  stageTarget?: Record<SubjectKey, number>;
  target: Record<SubjectKey, number>;
  exams: MockExamRecord[];
  pts: Record<string, 0 | 1 | 2>;
  cardState: Record<string, { box: number; due: string; reps: number }>;
  wrongs: MistakeRecord[];
  done: Record<string, string[]>;
  pomo: Record<string, number>;
  lessons: Record<string, boolean>;
  quiz: Record<string, { picked: number; ok: boolean }>;
  trapStat: Record<string, number>;
  real: Record<string, number | number[]>;
  drill: Record<string, { picked: number; ok: boolean }>;
  recallScores: Record<string, { score: number; date: string; verdict: string }>;
  moodByDate?: Record<string, MoodLevel>;
  injectedExams?: Record<string, RealExamPaper>;
  templateMeta?: {
    generatedAt: string;
    totalInjected: number;
    coveredYears: number[];
  };
  settings: { pomoMin: number };
}
