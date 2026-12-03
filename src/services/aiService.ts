export interface TutorMessage {
  role: 'user' | 'model';
  text: string;
}

export interface RecallCheckResult {
  scorePercent: number;
  verdict: string;
  masteredPoints: string[];
  missedPoints: string[];
  misconceptionFixes: string[];
  followUpQuestion: string;
}

export interface OpenGradeResult {
  estimatedScore: number;
  maxScore: number;
  rubricBreakdown: { criterion: string; hit: boolean; feedback: string }[];
  missingKeywords: string[];
  polishedVersion: string;
  suggestedTrap: string;
}

export interface GeneratedDrillQuestion {
  difficulty: string;
  q: string;
  opts: string[];
  a: number;
  why: string;
  pitfall: string;
  traps: string[];
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `请求失败（HTTP ${res.status}）`);
  }
  return data as T;
}

export function askTutor(payload: {
  lessonTitle: string;
  lessonSub: string;
  subjectName: string;
  textbook: string;
  blocksSummary: string;
  weakTraps: string;
  studentMessage: string;
  history: TutorMessage[];
}): Promise<{ reply: string }> {
  return postJson<{ reply: string }>('/api/ai/tutor', payload);
}

export function checkActiveRecall(payload: {
  lessonTitle: string;
  subjectName: string;
  textbook: string;
  expectedPoints: string;
  studentRecall: string;
}): Promise<RecallCheckResult> {
  return postJson<RecallCheckResult>('/api/ai/recall-check', payload);
}

export function gradeOpenAnswer(payload: {
  subjectName: string;
  questionStem: string;
  referenceAnswer: string;
  studentAnswer: string;
}): Promise<OpenGradeResult> {
  return postJson<OpenGradeResult>('/api/ai/grade-open', payload);
}

export interface DeepConnectResult {
  firstPrinciple: string;
  causalChain: { step: string; logic: string }[];
  isomorphisms: { otherSubject: string; sharedStructure: string; mapping: string }[];
  examKillMove: string;
}

export function generateMeceDrill(payload: {
  subjectName: string;
  chapterName: string;
  textbook: string;
  weakTraps: string;
  focusTopic: string;
}): Promise<{ questions: GeneratedDrillQuestion[] }> {
  return postJson<{ questions: GeneratedDrillQuestion[] }>('/api/ai/mece-drill', payload);
}

export function analyzeDeepConnection(payload: {
  lessonTitle: string;
  subjectName: string;
  textbook: string;
  blocksSummary: string;
  linkedTitles: string;
  targetFocus: string;
}): Promise<DeepConnectResult> {
  return postJson<DeepConnectResult>('/api/ai/deep-connect', payload);
}

export interface BigQuestionScoringStep {
  stepName: string;
  content: string;
  scoreWeight: string;
}

export interface BigQuestionTemplateResult {
  templateTitle: string;
  firstAction: string;
  coreTheorems: string[];
  scoringSteps: BigQuestionScoringStep[];
  pitfalls: string[];
  methodTransfer: string;
  suggestedTrap: string;
}

export async function generateBigQuestionTemplate(payload: {
  subjectName: string;
  questionStem: string;
  knowledgeTags: string[];
  city?: string;
  round?: string;
  referenceAnswer?: string;
  studentThoughts?: string;
}): Promise<BigQuestionTemplateResult> {
  try {
    return await postJson<BigQuestionTemplateResult>('/api/ai/big-question-template', payload);
  } catch (err) {
    // Offline or network error fallback: generate grounded template from knowledge tags
    const tag = payload.knowledgeTags[0] || '核心综合大题';
    const cityStr = payload.city ? `${payload.city}` : '成都/绵阳名市模考';
    const roundStr = payload.round ? `${payload.round}` : '诊断统考';

    return {
      templateTitle: `【${cityStr}·${roundStr}】${tag} 高考大题分步采分规范模版`,
      firstAction: `【题眼突破与前 15 秒动笔动作】锁定题干中给出的边界条件与几何/物理/化学核心变量，写出定义域与第一步初始状态平衡/守恒方程，切忌直接凭直觉跳入复杂代数运算。`,
      coreTheorems: [
        `考点主干原理：${payload.knowledgeTags.join(' ↔ ') || '综合学科第一性原理'}`,
        '适用前提条件核对（如标况/无阻力/单调可导区间/平衡常数适用温度）',
        '极值点、拐点与临界状态判别准则',
      ],
      scoringSteps: [
        {
          stepName: '步骤一：明确模型、标定初始变量与定义域（基准踩分）',
          content: `明确写出题干所给已知量的物理/数学/化学符号关系，交代初末状态或定义域。高考阅卷此处通常占 2~3 分基础分。`,
          scoreWeight: '2~3分',
        },
        {
          stepName: '步骤二：列出核心定律方程与中间状态推导（过程踩分）',
          content: `依据 ${tag}，严谨列出原始守恒定律或求导方程，保留完整推导步骤，严禁写合并后的连等式。此处占 4~6 分核心过程分。`,
          scoreWeight: '4~6分',
        },
        {
          stepName: '步骤三：联立求解、分类讨论并检验边界条件（结论踩分）',
          content: `完成代数代入与单位/正负符号核查，对含参变量进行完整且不重不漏的分类讨论，写出明确的最终结论。`,
          scoreWeight: '3~4分',
        },
      ],
      pitfalls: [
        '未交代公式前提条件直接套用推论（高考踩分标准要求写原始定理表达式）',
        '分类讨论时遗漏特殊端点或零解情况',
        '代数计算粗心或未核查结果物理量纲与正负号',
      ],
      methodTransfer: `考场对标通法：看到【${tag}】大题，先定状态再列原始方程，分步书写不跳步，踩准采分点拿下 85% 以上分数！`,
      suggestedTrap: '推导跳步',
    };
  }
}

export interface DailyFocusWrongInput {
  id: string;
  subj: string;
  chapId?: string;
  lessonId?: string;
  source: string;
  trap: string;
  nextReviewAt: string;
  mastered: boolean;
  reviewCount: number;
  q: string;
}

export interface DailyFocusLessonInput {
  id: string;
  no: string;
  chain: string;
  title: string;
  links: string[];
}

export interface DailyFocusWeakChapterInput {
  chapId: string;
  subj: string;
  name: string;
  masteryPct: number;
  weight: number;
}

export interface DailyFocusNode {
  id: string;
  order: number;
  lessonId: string;
  chapId?: string;
  subj: 'chinese' | 'math' | 'english' | 'phy' | 'chem' | 'bio';
  title: string;
  urgency: 'overdue' | 'due_today' | 'upcoming' | 'foundation';
  urgencyLabel: string;
  wrongCount: number;
  nearestReviewAt: string;
  coreGap: string;
  actionStep: string;
  breakthroughTarget: string;
  linkedWrongIds: string[];
}

export interface DailyFocusEdge {
  fromId: string;
  toId: string;
  relation: string;
  reason: string;
}

export interface DailyFocusChainResult {
  generatedAt: string;
  summary: string;
  strategyNote: string;
  totalEstimatedMins: number;
  nodes: DailyFocusNode[];
  edges: DailyFocusEdge[];
}

export function fetchDailyFocus(payload: {
  today: string;
  wrongs: DailyFocusWrongInput[];
  lessonCatalog: DailyFocusLessonInput[];
  weakChapters: DailyFocusWeakChapterInput[];
}): Promise<DailyFocusChainResult> {
  return postJson<DailyFocusChainResult>('/api/ai/daily-focus', payload);
}

