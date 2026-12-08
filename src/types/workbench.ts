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
  warn?: string;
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
  provenance?: 'official' | 'supplement' | 'mock' | 'template' | 'recall';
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
  kcId?: string;
  chapId?: string;
  lessonId?: string;
  telemetryEventId?: string;
  source: string;
  q: string;
  myChoice?: string;
  correctChoice: string;
  why: string;
  trap: TrapType | string;
  causalRootId?: CausalRootId;
  addedAt: string;
  nextReviewAt: string;
  reviewCount: number;
  mastered: boolean;
  fsrs?: CardFsrsState;
  selfConfirmedAt?: string;
  lastRating?: FsrsRating;
}

export interface MockExamRecord {
  id: string;
  name: string;
  date: string;
  scores: Record<SubjectKey, number>;
}

export type MoodLevel = 'flow' | 'steady' | 'tired' | 'anxious';

export type CognitiveMasteryClass =
  | 'true_mastery'
  | 'pseudo_mastery'
  | 'lucky_guess'
  | 'unmastered';

export type QuestionConfidence = 'sure' | 'unsure' | 'guess';

export interface TelemetryPausePoint {
  atSec: number;
  durationSec: number;
  phase: 'reading' | 'drafting' | 'option_compare';
}

export interface ScratchpadStroke {
  points: [number, number][];
  color?: string;
}

export type TelemetryHelpType = 'hook_tip' | 'textbook_hint' | 'step_hint';

export interface QuestionTelemetryInput {
  timeSec: number;
  hesitationCount: number;
  answerSwitches: number;
  confidence?: QuestionConfidence;
  difficulty?: '易' | '中' | '难' | 1 | 2 | 3;
  sourceKind?: 'quiz' | 'drill' | 'real' | 'municipal' | 'open';
  subj?: SubjectKey;
  kcId?: string;
  chapId?: string;
  lessonId?: string;
  label?: string;
  trap?: TrapType | string;
  pausePoints?: TelemetryPausePoint[];
  pauseCount?: number;
  longestPauseSec?: number;
  viewedExplanation?: boolean;
  explanationViewSec?: number;
  helpRequested?: boolean;
  helpCount?: number;
  helpTypes?: TelemetryHelpType[];
  hasScratchpad?: boolean;
  scratchpadStrokeCount?: number;
  scratchpadStrokes?: ScratchpadStroke[];
  scratchpadNote?: string;
}

export interface QuestionAttemptTelemetry {
  key: string;
  kcId?: string;
  sourceKind: 'quiz' | 'drill' | 'real' | 'municipal' | 'open';
  subj: SubjectKey;
  chapId?: string;
  lessonId?: string;
  label: string;
  ok: boolean;
  timeSec: number;
  hesitationCount: number;
  answerSwitches: number;
  pausePoints?: TelemetryPausePoint[];
  pauseCount?: number;
  longestPauseSec?: number;
  viewedExplanation?: boolean;
  explanationViewSec?: number;
  helpRequested?: boolean;
  helpCount?: number;
  helpTypes?: TelemetryHelpType[];
  hasScratchpad?: boolean;
  scratchpadStrokeCount?: number;
  scratchpadStrokes?: ScratchpadStroke[];
  scratchpadNote?: string;
  confidence: QuestionConfidence;
  trap?: TrapType | string;
  isVariant?: boolean;
  isTransferContext?: boolean;
  difficulty?: '易' | '中' | '难' | 1 | 2 | 3;
  masteryClass: CognitiveMasteryClass;
  stabilityScore: number;
  reasonText: string;
  recordedAt: string;
}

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
  cardState: Record<string, CardFsrsState>;
  wrongs: MistakeRecord[];
  done: Record<string, string[]>;
  pomo: Record<string, number>;
  lessons: Record<string, boolean>;
  quiz: Record<string, { picked: number; ok: boolean }>;
  trapStat: Record<string, number>;
  real: Record<string, number | number[]>;
  drill: Record<string, { picked: number; ok: boolean }>;
  recallScores: Record<string, { score: number; date: string; verdict: string }>;
  telemetry?: Record<string, QuestionAttemptTelemetry>;
  telemetryStream?: TelemetryEventRecord[];
  moodByDate?: Record<string, MoodLevel>;
  energyByDate?: Record<string, EnergyCheckIn>;
  flowProtectionStats?: {
    protectedSessions: number;
    protectedMinutes: number;
    anxietyInterventions: number;
  };
  immunityChecks?: Record<
    string,
    { count: number; lastVerifiedAt: string; consecutiveClean: number }
  >;
  strategyChecklistDone?: Record<string, string[]>;
  simulationHistory?: FullSimulationRecord[];
  roiCalibration?: Record<string, KcRoiCalibration>;
  oralExplain30?: Record<string, OralExplain30Record>;
  kcDimensions?: Record<string, KcMemoryDimensions>;
  engineConfig?: EngineConfig;
  rubricLossLogs?: RubricLossLogEntry[];
  resolvedTwinAlerts?: string[];
  pinnedRoiIds?: string[];
  trendFeedback?: Record<string, TrendFeedbackRecord>;
  savedMaterialSnippets?: SavedMaterialSnippet[];
  calibration?: CalibrationRecord;
  sprint?: {
    startDate: string;
    examDate: string;
  };
  roiCooldown?: Record<string, string>;
  archivedTelemetrySummary?: {
    totalCount: number;
    archivedAt: string;
  };
  /** @deprecated Stripped on persistence migration; no longer populated in runtime state */
  injectedExams?: Record<string, RealExamPaper>;
  /** @deprecated Stripped on persistence migration */
  templateMeta?: {
    generatedAt: string;
    totalInjected: number;
    coveredYears: number[];
  };
  settings: { pomoMin: number };
  privacyConfig?: PrivacySharingConfig;
}

export interface CalibrationRecord {
  calibrated: boolean;
  calibratedAt?: string;
  method?: 'manual' | 'placement';
}

export type VariantAxis = 'mother' | 'condition' | 'question' | 'context';

export type ScoringPointDiagnosisType =
  | 'hit'
  | 'missing_condition'
  | 'format_flaw'
  | 'skip_step';

export type ScoringBubbleTone = 'green' | 'yellow' | 'red';

export interface ScoringPointStep {
  id: string;
  order: number;
  title: string;
  stageLabel?: string; // e.g. 建模/受力分析、原始方程、代入求解、结论含单位
  points: number;
  standardExpression: string;
  keywordGroups: string[][]; // Each inner array is OR-synonyms; student hits >= threshold groups
  minGroupsToFull?: number;
  numericOrFormulaCue?: string[]; // Optional strict token like '= 15' or '↑' or 'kJ/mol'
  conditionCues?: string[]; // Required applicability/reaction/gamete/text-evidence cues
  mergedShortcutPatterns?: string[]; // Patterns indicating skipped raw formula (e.g. merged/secondary shortcut)
  strictRule?: string; // Mandatory redline rule, e.g. "必须写原始公式，合并式不给过程分"
  upgradeTip?: string; // Concrete standard-answer upgrade advice for this step
  deductionNote: string; // Why graders deduct points here
}

export interface RubricProfile {
  id: string;
  subj: SubjectKey;
  title: string;
  totalScore: number;
  sampleFlawedAnswer: string;
  sampleStandardAnswer: string;
  steps: ScoringPointStep[];
}

export interface QuestionGeneVariant {
  axis: Exclude<VariantAxis, 'mother'>;
  axisLabel: string;
  mutationSummary: string;
  stem: string;
  answer: string;
  solutionSteps: string[];
  invariantNote: string;
  rubricSteps: ScoringPointStep[];
}

export interface MotherQuestionStructure {
  context: string; // 情境
  knowns: string[]; // 已知未知 - 已知部分
  unknowns: string[]; // 已知未知 - 未知/求解目标
  coreModel: string; // 核心模型（动量守恒、水解平衡、分离比…）
  questionType: string; // 设问类型
  trapSlots: string[]; // 陷阱位
}

export type GeneClusterMethod = 'manual_seed' | 'rule_match' | 'vector_cluster';

export interface SixAxisSliderValues {
  numericPerturb: number; // -2 ~ +2 (整数档位，对应数值缩放倍率)
  conditionToggle: number; // 0 ~ 2 (原型 / 加约束 / 减条件改边界)
  questionFlip: number; // 0 ~ 2 (正推求值 / 求临界极值 / 逆向求参或比值)
  contextSwap: number; // 0 ~ 2 (母题原型 / 生产生活情境 / 跨模块新载体)
  distractorIntensity: number; // 0 ~ 3 (关闭选项 / 2项排坑 / 4项标准陷阱 / 4项复合高仿干扰)
  multiSolutionLevel: number; // 0 ~ 2 (单解确定 / 分类双支 / 临界多解触发)
}

export type HardValidationRuleId =
  | 'physics_dimension'
  | 'chem_balance_conservation'
  | 'math_domain_monotonicity'
  | 'bio_prob_sum_one'
  | 'numeric_sanity';

export interface HardValidationCheckItem {
  ruleId: HardValidationRuleId;
  ruleLabel: string;
  applicable: boolean;
  passed: boolean;
  detail: string;
}

export interface DiscardedVariantCandidate {
  id: string;
  title: string;
  ruleId: HardValidationRuleId;
  ruleLabel: string;
  reason: string;
  mutationNote: string;
}

export interface HardValidationResult {
  passed: boolean;
  checkedAt: string;
  checks: HardValidationCheckItem[];
  discardedCandidates: DiscardedVariantCandidate[];
  fallbackApplied: boolean;
  fallbackNote?: string;
}

export interface VariantDistractorOption {
  letter: string;
  text: string;
  isCorrect: boolean;
  trapSlotTag?: string;
  trapExplanation: string;
}

export interface GeneratedSixAxisVariant {
  geneId: string;
  geneCode: string;
  coreModelTag: string;
  axisSummaryLabel: string;
  stem: string;
  answer: string;
  solutionSteps: string[];
  invariantNote: string;
  distractorOptions: VariantDistractorOption[];
  multiSolutionBranches: string[];
  activeTrapSlots: string[];
  validation: HardValidationResult;
  rubricSteps: ScoringPointStep[];
  sampleFlawedAnswer: string;
  sampleStandardAnswer: string;
  appliedSliders: SixAxisSliderValues;
}

export interface QuestionGene {
  id: string;
  code: string;
  subj: SubjectKey;
  title: string;
  lessonId?: string;
  chapId?: string;
  examFreqLabel: string;
  scoreStake: number;
  corePattern: string; // 模式识别一句话口诀
  invariantLaw: string; // 题目核心不变量
  triggerKeywords: string[]; // For clustering real/municipal exams
  motherStructure?: MotherQuestionStructure;
  motherStem: string;
  motherAnswer: string;
  motherSteps: string[];
  sampleFlawedAnswer: string;
  sampleStandardAnswer: string;
  motherRubric: ScoringPointStep[];
  variants: {
    condition: QuestionGeneVariant;
    question: QuestionGeneVariant;
    context: QuestionGeneVariant;
  };
}

export interface DeductionPhraseEntry {
  id: string;
  subj: SubjectKey;
  category: string;
  title: string;
  typicalLoss: string;
  studentFlawedPhrase: string;
  examinerStandardPhrase: string;
  gradingRule: string;
  diagnosisType?: ScoringPointDiagnosisType;
  strictRedline?: string;
}

export interface StepGradeResult {
  step: ScoringPointStep;
  status: 'full' | 'partial' | 'zero';
  diagnosis: ScoringPointDiagnosisType;
  diagnosisLabel: '命中' | '缺条件' | '书写不规范' | '跳步';
  bubbleTone: ScoringBubbleTone;
  earnedPoints: number;
  lostPoints: number;
  matchedTokens: string[];
  missingHints: string[];
  reason: string;
  whyDeducted: string;
  upgradeSuggestion: string;
  matchedLineHint?: number;
}

export interface RubricUpgradeSuggestion {
  stepId: string;
  stepOrder: number;
  stageLabel: string;
  diagnosisLabel: '命中' | '缺条件' | '书写不规范' | '跳步';
  currentGap: string;
  upgradedExpression: string;
  ruleRef: string;
}

export interface GraderEvaluationResult {
  earnedScore: number;
  totalScore: number;
  deductedScore: number;
  scoreRatioPct: number;
  stepResults: StepGradeResult[];
  studentHighlights: { text: string; matched: boolean; tone?: ScoringBubbleTone }[];
  triggeredDeductions: string[];
  upgradeSuggestions: RubricUpgradeSuggestion[];
  overallUpgradeAdvice: string;
  summaryVerdict: string;
}

export type FsrsRating = 1 | 2 | 3 | 4;

export interface CardFsrsState {
  box: number;
  due: string;
  reps: number;
  stability?: number; // S in days (R(S, S) = 0.9)
  difficulty?: number; // D in [1, 10]
  lapses?: number;
  lastReviewAt?: string;
  lastGrade?: FsrsRating;
  lastRetrievalPct?: number;
}

export interface InterferenceTwinCluster {
  id: string;
  subj: SubjectKey;
  title: string;
  contrastRule: string;
  conceptA: string;
  conceptB: string;
  keywordsA: string[];
  keywordsB: string[];
  examPitfall: string;
}

export interface VerifiableCitation {
  sourceType: 'textbook' | 'real_exam' | 'gene';
  label: string;
  excerpt: string;
  refId?: string;
}

export interface VerificationCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface VerifiableSolveResult {
  domain: 'phy' | 'chem' | 'bio';
  title: string;
  symbolicSummary: string;
  numericSummary: string;
  checks: VerificationCheck[];
  steps: string[];
  citations: VerifiableCitation[];
  confidencePct: number;
  confidenceLabel: string;
  warnings: string[];
  extraTable?: { headers: string[]; rows: string[][] };
}

export interface LocalSearchDoc {
  id: string;
  kind: 'lesson' | 'chapter' | 'card' | 'gene' | 'real' | 'municipal' | 'mistake';
  subj: SubjectKey | 'mix';
  title: string;
  subtitle: string;
  body: string;
  navTarget: {
    route: 'today' | 'learn' | 'practice' | 'review' | 'exam' | 'settings';
    sub?: string;
    lessonId?: string;
    geneId?: string;
    year?: string;
  };
}

export interface LocalSearchHit {
  doc: LocalSearchDoc;
  score: number;
  snippet: string;
}

export interface QuickCaptureResult {
  text: string;
  subj: SubjectKey;
  trap: TrapType;
  keyFormula?: string;
  sourceHint?: string;
}

export type CausalBranchId =
  | 'knowledge'
  | 'reading'
  | 'calculation'
  | 'expression'
  | 'time'
  | 'mindset';

export type LegacyCausalRootId =
  | 'know-concept'
  | 'know-formula'
  | 'know-model'
  | 'read-qualifier'
  | 'read-condition'
  | 'read-ask'
  | 'calc-algebra'
  | 'calc-unit'
  | 'calc-balance'
  | 'expr-skip'
  | 'expr-term'
  | 'expr-struct'
  | 'time-stall'
  | 'time-rush'
  | 'time-sequence'
  | 'mind-switch'
  | 'mind-panic'
  | 'mind-overconf';

export type CausalRootId = CausalBranchId;

export interface CausalRootDefinition {
  id: CausalRootId;
  branchId: CausalBranchId;
  title: string;
  shortTag: string;
  mechanismDesc: string;
  blockerProtocol: string;
  microDrillPrompt: string;
  mappedTraps: TrapType[];
}

export interface CausalIncidentRecord {
  id: string;
  origin: 'mistake' | 'telemetry' | 'legacy_wrong';
  mistakeId?: string;
  kcId?: string;
  kcTitle?: string;
  subj: SubjectKey;
  sourceLabel: string;
  questionPreview: string;
  rootId: CausalRootId;
  branchId: CausalBranchId;
  date: string;
  mastered: boolean;
  clueText: string;
}

export type ImmunityStatus =
  | 'recurring_critical'
  | 'watching'
  | 'immunized'
  | 'untouched';

export interface CausalNodeStats {
  def: CausalRootDefinition;
  incidentCount: number;
  unmasteredCount: number;
  distinctSubjectsCount: number;
  subjectsAffected: SubjectKey[];
  recurrenceRatePct: number;
  immunityScorePct: number;
  leakScoreAtRisk: number;
  verifiedCleanCount: number;
  lastVerifiedAt?: string;
  status: ImmunityStatus;
  incidents: CausalIncidentRecord[];
}

export interface CausalBranchSummary {
  branchId: CausalBranchId;
  label: string;
  desc: string;
  incidentCount: number;
  recurringNodeCount: number;
  recurrenceSharePct: number;
  avgImmunityPct: number;
  leakScoreAtRisk: number;
  nodes: CausalNodeStats[];
}

export interface ErrorImmunitySnapshot {
  totalIncidents: number;
  activeRecurringNodesCount: number;
  singleOffFilteredCount: number;
  overallImmunityPct: number;
  totalLeakScoreAtRisk: number;
  cleanStreakTarget?: number;
  priorityTargets: CausalNodeStats[];
  branches: CausalBranchSummary[];
}

export type PaperStrategyId =
  | 'chinese'
  | 'math'
  | 'english'
  | 'phy'
  | 'chem'
  | 'bio'
  | 'lizong150';

export interface NationalBaselineStatItem {
  id: string;
  category: string;
  questionTypeLabel: string;
  countInPaper: number;
  bankSampleCount: number;
  fullPoints: number;
  avgMinPerQuestion: number;
  allocatedMinutes: number;
  pointsPerMin: number;
}

export interface SpeedCurvePoint {
  minute: number;
  label: string;
  baselineRate: number;
  personalRate: number;
  cumulativeBaseline: number;
  cumulativePersonal: number;
  isBlackHole: boolean;
}

export interface TimeoutBlackHoleItem {
  id: string;
  title: string;
  subj: SubjectKey;
  categoryLabel: string;
  avgMinutesSpent: number;
  baselineMinutes: number;
  scorePerMin: number;
  baselineScorePerMin: number;
  lostPointsEstimate: number;
  remedy: string;
}

export interface PersonalSpeedProfile {
  points: SpeedCurvePoint[];
  avgPersonalRate: number;
  avgBaselineRate: number;
  dataSourceLabel: string;
  sampleCount: number;
  blackHoles: TimeoutBlackHoleItem[];
}

export interface BattleSheetSummary {
  timeByCategory: {
    category: string;
    questionRange: string;
    minutes: number;
    points: number;
    stopLossMin: number;
    note: string;
  }[];
  customOrder: string;
  orderRationale: string;
  subjectStrengthRanking: {
    subj: SubjectKey;
    label: string;
    ratioPct: number;
    score: number;
    full: number;
  }[];
  abandonRules: {
    target: string;
    budgetOverMin: number;
    action: string;
  }[];
  prioritizedChecks: {
    rank: number;
    trap: string;
    incidentCount: number;
    sharePct: number;
    checkAction: string;
  }[];
  cardFillMarks: {
    minuteMark: string;
    scope: string;
    note: string;
  }[];
}

export interface ExamStrategySegment {
  id: string;
  orderIdx: number;
  label: string;
  questionRange: string;
  fullPoints: number;
  expectedTargetPoints: number;
  allocatedMinutes: number;
  cumulativeEndMinute: number;
  stopLossMinutes: number;
  focusRule: string;
  abandonRule: string;
  checkRule: string;
  priorityLevel: 'must_secure' | 'steady_gain' | 'selective_cap';
}

export interface ExamStrategyPlan {
  paperId: PaperStrategyId;
  title: string;
  subtitle: string;
  totalMinutes: number;
  fullScore: number;
  currentBaselineScore: number;
  simulatedScore: number;
  targetBracketLabel: string;
  predictedExecutionBonus: number;
  stopLossMultiplier?: number;
  nationalBaselineStats: NationalBaselineStatItem[];
  speedProfile: PersonalSpeedProfile;
  battleSheet: BattleSheetSummary;
  questionOrderPlan: {
    recommendedOrder: string;
    reason: string;
    triggersToSwitch: string;
  };
  segments: ExamStrategySegment[];
  abandonLines: {
    questionTag: string;
    triggerCondition: string;
    fallbackAction: string;
    pointsSavedEstimate: number;
  }[];
  checkCadence: {
    phaseLabel: string;
    minuteMark: string;
    actions: string[];
  }[];
  draftAndCardRules: {
    id: string;
    category: '草稿分区' | '涂卡节点' | '心态与改选';
    ruleTitle: string;
    detail: string;
  }[];
  personalizedAlerts: string[];
}

export interface ChineseEssayTheme {
  id: string;
  title: string;
  frequencyTag: string;
  corePrompt: string;
  dialecticalTension: string;
  structureSkeleton: {
    step: string;
    role: string;
    formula: string;
  }[];
  materialAnchors: {
    figure: string;
    event: string;
    reframeLine: string;
  }[];
  tierUpgradeDemo: {
    topicSentence: string;
    lowTierText: string;
    midTierText: string;
    highTierText: string;
    upgradeBreakdown: string[];
  };
  upgradeVocabulary: string[];
}

export interface EnglishContinuationTemplate {
  id: string;
  sceneName: string;
  themeTag: string;
  givenCluePattern: string;
  para1Plan: string;
  para2Plan: string;
  actionChains: string[];
  emotionGradient: { level: string; phrase: string }[];
  endingSublimation: string[];
  sentenceUpgradeCompare: {
    basic: string;
    intermediate: string;
    advanced: string;
    grammarNote: string;
  }[];
}

export interface StemSentencePattern {
  id: string;
  subj: 'bio' | 'chem';
  category: string;
  title: string;
  flawedSpoken: string;
  standardTemplate: string;
  requiredLogicTokens: string[];
  examinerTrapNote: string;
  practicePrompt: string;
}

export interface ExpressionEvalResult {
  score: number;
  maxScore: number;
  tierLabel: string;
  matchedSignals: string[];
  missingSignals: string[];
  diagnosis: string;
  suggestedUpgradeLine: string;
}

export interface ExamTrendTagStat {
  tag: string;
  subj: SubjectKey;
  earlyCount: number; // 2011-2016
  midCount: number; // 2017-2023
  recentCount: number; // 2024-2026
  latestYears: string[];
  momentumLabel: '持续升温' | '新高考稳态高频' | '轮动回补窗口' | '考频相对平稳';
  heatScore: number;
  evolutionFrom: string;
  evolutionTo: string;
  linkedGeneId?: string;
  linkedLessonId?: string;
  linkedRealYear?: string;
}

export interface ExamPredictionCard {
  id: string;
  rank: number;
  subj: SubjectKey;
  title: string;
  predictedType: string;
  personalWeaknessPct: number;
  compositePriority: number;
  trendRationale: string;
  contextMigrationShell: string;
  framingEvolution: string;
  linkedGeneId?: string;
  linkedLessonId?: string;
  linkedRealYear?: string;
}

export type FullSimPresetId =
  | 'math-sc2025'
  | 'phy-sc2026'
  | 'chem-sc2026'
  | 'bio-sc2026'
  | 'english-2025'
  | 'chinese-2025'
  | 'cd-y1-mix'
  | 'lizong-2025';

export interface FullSimQuestion {
  id: string;
  paperOrder: number;
  noLabel: string;
  subj: SubjectKey;
  type: 'single' | 'multi' | 'open';
  points: number;
  stem: string;
  opts?: string[];
  correctAnswer: number | number[] | string;
  why: string;
  materialTitle?: string;
  materialText?: string;
  lessonId?: string;
  chapId?: string;
  rubricKeywords?: string[];
  sourceLabel: string;
}

export interface FullSimPaper {
  presetId: FullSimPresetId;
  title: string;
  subtitle: string;
  disclaimer?: string;
  subjScope: SubjectKey | 'lizong';
  totalMinutes: number;
  totalScore: number;
  checkpointMinutes: number[];
  questions: FullSimQuestion[];
}

export interface FullSimItemGrade {
  questionId: string;
  noLabel: string;
  subj: SubjectKey;
  type: 'single' | 'multi' | 'open';
  maxPoints: number;
  earnedPoints: number;
  status: 'full' | 'partial' | 'zero';
  userResponseText: string;
  expectedAnswerText: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  timeSpentSec: number;
  answerSwitches: number;
}

export interface FullSimulationRecord {
  id: string;
  presetId: FullSimPresetId;
  title: string;
  subjScope: SubjectKey | 'lizong';
  date: string;
  elapsedMinutes: number;
  rawEarnedPoints: number;
  rawTotalPoints: number;
  weightedEarnedPoints?: number;
  weightedTotalPoints?: number;
  scaledSubjectScore: number;
  scaledSubjectFull: number;
  projectedTotal750: number;
  accuracyPct?: number;
  scoreDeltaVsPrev?: number;
  wrongQuestionCount: number;
  stuckDrillsTriggered?: number;
  stuckDrillsPassed?: number;
}

export type FirstPrincipleId =
  | 'conservation'
  | 'extremum'
  | 'rate'
  | 'equilibrium'
  | 'projection';

export interface FirstPrincipleSubjectNode {
  subj: 'phy' | 'math' | 'chem' | 'bio';
  domainTitle: string;
  canonicalEquation: string;
  variableMapping: string;
  commonExamTrap: string;
  linkedLessonIds: string[];
  linkedGeneIds: string[];
  linkedChapIds: string[];
}

export interface FirstPrincipleTransferDrill {
  id: string;
  fromSubj: 'phy' | 'math' | 'chem' | 'bio';
  toSubj: 'phy' | 'math' | 'chem' | 'bio';
  prompt: string;
  isomorphismHint: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

export interface FirstPrincipleModel {
  id: FirstPrincipleId;
  orderNo: string;
  title: string;
  subtitle: string;
  universalAxiomFormula: string;
  axiomaticEssence: string;
  compressionNote: string;
  crossLinkIds: string[];
  subjectNodes: FirstPrincipleSubjectNode[];
  transferDrill: FirstPrincipleTransferDrill;
}

export interface EnergyCheckIn {
  date: string;
  sleepHours: number; // 4.5 - 9.5
  sleepQuality: 1 | 2 | 3 | 4 | 5;
  energyLevel: 1 | 2 | 3 | 4 | 5;
  anxietyScore: number; // 0 - 10
  mood: MoodLevel;
  caffeineOrSportDone?: boolean;
  updatedAt: string;
}

export type EnergyRegimeId =
  | 'peak_flow'
  | 'steady_focus'
  | 'fatigue_repair'
  | 'anxiety_deescalate';

export type DifficultyCeiling = 'hard_allowed' | 'medium_steady' | 'foundation_only';

export interface EnergyScheduleAdaptation {
  checkIn: EnergyCheckIn;
  readinessScore: number; // 0 - 100
  burnoutRiskPct: number; // 0 - 100
  regime: EnergyRegimeId;
  regimeTitle: string;
  regimeSummary: string;
  difficultyCeiling: DifficultyCeiling;
  difficultyLabel: string;
  recommendedBlockMins: number;
  recommendedBreakMins: number;
  dailyLoadRatioPct: number;
  flowShieldRecommended: boolean;
  anxietyProtocolRequired: boolean;
  interventionTitle: string;
  interventionSteps: string[];
  behaviorFatigueScore?: number;
  behaviorSignals?: string[];
  isPreExamTwoWeekMode?: boolean;
  energyTierLabel?: '低' | '中' | '高';
  anxietyTierLabel?: '低' | '中' | '高';
}

export interface KcNode {
  kcId: string; // e.g. 'KC-PHY-01'
  subj: SubjectKey;
  chapId: string;
  lessonId?: string;
  lessonNo?: string;
  title: string;
  book: string;
  textbookPages: string;
  textbookSections: string[];
  textbookLabs: string[];
  prereqKcIds: string[];
  dependentKcIds: string[];
  questionTypes: string[];
  linkedRealIds: string[];
  linkedDrillIds: string[];
  linkedGeneIds: string[];
  atomicPoints: string[];
  examWeight: number;
  isHard750: boolean;
}

export interface TelemetryEventRecord {
  id: string;
  qKey: string;
  kcId: string;
  subj: SubjectKey;
  chapId?: string;
  lessonId?: string;
  sourceKind: 'quiz' | 'drill' | 'real' | 'municipal' | 'open';
  label: string;
  ok: boolean;
  timeSec: number;
  pausePoints: TelemetryPausePoint[];
  pauseCount: number;
  longestPauseSec: number;
  hesitationCount: number;
  answerSwitches: number;
  viewedExplanation: boolean;
  explanationViewSec: number;
  helpRequested: boolean;
  helpCount: number;
  helpTypes: TelemetryHelpType[];
  hasScratchpad: boolean;
  scratchpadStrokeCount: number;
  scratchpadStrokes?: ScratchpadStroke[];
  scratchpadNote?: string;
  confidence: QuestionConfidence;
  trap?: TrapType | string;
  causalRootId?: CausalRootId;
  isVariant?: boolean;
  isTransferContext?: boolean;
  difficulty?: '易' | '中' | '难' | 1 | 2 | 3;
  masteryClass: CognitiveMasteryClass;
  stabilityScore: number;
  reasonText: string;
  recordedAt: string;
  isNormalizedLegacy?: boolean;
}

export interface KcErrorBankEntry {
  kcId: string;
  kcTitle: string;
  subj: SubjectKey;
  chapId: string;
  lessonId?: string;
  textbookPages: string;
  prereqKcIds: string[];
  totalErrorEvents: number;
  unmasteredCount: number;
  dominantRootId: CausalRootId;
  dominantRootLabel: string;
  rootBreakdown: { rootId: CausalRootId; label: string; count: number }[];
  telemetryFriction: {
    attempts: number;
    avgTimeSec: number;
    avgPauses: number;
    avgSwitches: number;
    helpRatePct: number;
    explainViewPct: number;
    scratchpadPct: number;
  };
  linkedMistakeIds: string[];
  prereqWarning?: string;
}

export interface KcRoiCalibration {
  kcId: string;
  calibratedErr: number; // Bayesian posterior personal error rate e in (0, 1)
  calibratedTimeMins: number; // Smoothed historical median duration t in mins
  calibratedMastery: number; // Calibrated mastery m in [0, 1]
  completionMinsHistory: number[]; // Historical "unmastered -> stably correct" minutes for median
  sessionsCount: number;
  totalQuizItems: number;
  totalQuizCorrect: number;
  lastQuizScorePct: number;
  lastTrainedAt: string;
  calibrationNote: string;
}

export type PseudoCriterionId =
  | 'rush_plus_variant_fail'
  | 'orig_right_variant_wrong'
  | 'oral_30s_unclear'
  | 'spaced_retrieval_fail'
  | 'context_transfer_collapse';

export interface OralExplain30Record {
  lessonId: string;
  kcId?: string;
  score: number;
  unclear: boolean;
  durationSec: number;
  note: string;
  date: string;
}

export interface KcMemoryDimensions {
  kcId: string;
  storageStrength: number; // 存储强度 (0~100)
  retrievalStrength: number; // 提取强度 (0~100)
  transferStrength: number; // 迁移强度 (0~100)
  stability: number; // 稳定性 (0~100)
  verdict: 'true_mastery' | 'pseudo_mastery' | 'lucky_guess' | 'transfer_failure' | 'untested';
  verdictLabel: '真会' | '假会' | '蒙对' | '迁移失败' | '待采集';
  triggeredCriteria: PseudoCriterionId[];
  oralCheckScore?: number;
  oralCheckDate?: string;
  oralElapsedSec?: number;
  spacedFailureCount: number;
  variantFailureCount: number;
  transferFailureCount: number;
  rushCorrectCount: number;
}

export interface EngineConfig {
  roiEmaAlpha: number; // 默认 0.30，练习后指数平滑速率
  roiMCap: number; // 默认 0.84，单 KC 掌握度边际上限
  twinColdStartN: number; // 默认 50，冷启动只观察不报警题数阈值
  twinLuckyGuessRatio: number; // 默认 0.30，蒙对短时阈值比例
  immunityCleanStreakTarget: number; // 默认 3，连续不犯次数达成免疫
  strategyStopLossMult: number; // 默认 1.5，超时止损倍数
  fsrsTargetRetention: number; // 默认 0.90，记忆保留目标
  preExamTwoWeekMode: 'auto' | 'on' | 'off'; // 考前两周减量提频保底模式
}

export interface RubricLossLogEntry {
  id: string;
  date: string;
  subj: SubjectKey;
  rubricTitle: string;
  stageLabel: string;
  stepTitle: string;
  lostPoints: number;
  totalPoints: number;
  diagnosisLabel: string;
  reason: string;
}

export interface SavedMaterialSnippet {
  id: string;
  subj: SubjectKey;
  title: string;
  content: string;
  category: string;
  savedAt: string;
}

export interface TrendFeedbackRecord {
  id: string;
  predictionId: string;
  status: 'pending' | 'hit' | 'miss';
  note?: string;
  updatedAt: string;
}

export interface CoachCheckInRecord {
  date: string;
  focusAnswer: string;
  blockAnswer: string;
  commitmentAnswer: string;
  coachFeedback: string;
}

export interface AssignedTaskRecord {
  id: string;
  title: string;
  subj: SubjectKey;
  chapId?: string;
  lessonId?: string;
  assignedBy: string;
  dueLabel: string;
  note: string;
  completed: boolean;
  createdAt: string;
}

export interface PrivacySharingConfig {
  teacherCanViewErrors: boolean;
  teacherCanViewScoreBand: boolean;
  teacherCanAssign: boolean;
  parentMode: 'trend_only' | 'trend_plus_focus' | 'full_readonly';
  peerShowRank: boolean;
}



