import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Atom,
  BookOpen,
  Calendar,
  Camera,
  Check,
  ClipboardCheck,
  Clock,
  Command,
  Compass,
  Database,
  Download,
  FileText,
  GitBranch,
  Layers,
  Menu,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Target,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_CHAPTERS,
  CROSS_LINKS,
  LESSONS,
  LESSON_CHAP,
  SPRINT_END,
  STAGE_TARGET_600,
  SUBJECTS,
  TOTAL_TARGET_750,
  addDays,
  createDefaultState,
  diffDays,
  mergeRealExamsWithInjected,
  todayIso,
} from './data/curriculum';
import { resolveKcId } from './data/kcGraph';
import {
  CausalRootId,
  EnergyCheckIn,
  FsrsRating,
  FullSimulationRecord,
  Lesson,
  LocalSearchHit,
  MockExamRecord,
  MoodLevel,
  OralExplain30Record,
  QuestionAttemptTelemetry,
  QuestionTelemetryInput,
  RealExamItem,
  RealExamPaper,
  SichuanDrillItem,
  SubjectKey,
  TelemetryEventRecord,
  WorkbenchState,
} from './types/workbench';
import { buildDefaultEnergyCheckIn } from './utils/energyScheduler';
import { classifyQuestionAttempt } from './utils/questionTelemetry';
import { computeNextFsrsState } from './utils/fsrsEngine';
import {
  RoiMicroQuizQuestion,
  RoiTargetItem,
  computeClosedLoopCalibration,
} from './utils/roiEngine';
import { buildKcDimensionsMap } from './utils/unifiedDataLayer';
import { warmLocalSearchIndex } from './utils/localSearchDb';
import { TodayView } from './components/TodayView';
import { CommandPalette } from './components/CommandPalette';
import { QuickCaptureModal } from './components/QuickCaptureModal';

const TeachView = lazy(() =>
  import('./components/TeachView').then((m) => ({ default: m.TeachView }))
);
const OnePagerView = lazy(() =>
  import('./components/OnePagerView').then((m) => ({ default: m.OnePagerView }))
);
const DiagSyllabusView = lazy(() =>
  import('./components/DiagSyllabusView').then((m) => ({ default: m.DiagSyllabusView }))
);
const RealDrillView = lazy(() =>
  import('./components/RealDrillView').then((m) => ({ default: m.RealDrillView }))
);
const CardsMistakesView = lazy(() =>
  import('./components/CardsMistakesView').then((m) => ({ default: m.CardsMistakesView }))
);
const ScorePlanView = lazy(() =>
  import('./components/ScorePlanView').then((m) => ({ default: m.ScorePlanView }))
);
const GeneWorkbenchView = lazy(() =>
  import('./components/GeneWorkbenchView').then((m) => ({ default: m.GeneWorkbenchView }))
);
const VerifiableSolverView = lazy(() =>
  import('./components/VerifiableSolverView').then((m) => ({ default: m.VerifiableSolverView }))
);
const ExamStrategyView = lazy(() =>
  import('./components/ExamStrategyView').then((m) => ({
    default: m.ExamStrategyView,
  }))
);
const ExpressionTrendView = lazy(() =>
  import('./components/ExpressionTrendView').then((m) => ({
    default: m.ExpressionTrendView,
  }))
);
const FullExamSimView = lazy(() =>
  import('./components/FullExamSimView').then((m) => ({
    default: m.FullExamSimView,
  }))
);
const FirstPrinciplesView = lazy(() =>
  import('./components/FirstPrinciplesView').then((m) => ({
    default: m.FirstPrinciplesView,
  }))
);
const ReviewLayerView = lazy(() =>
  import('./components/ReviewLayerView').then((m) => ({
    default: m.ReviewLayerView,
  }))
);

type TabId =
  | 'today'
  | 'teach'
  | 'principles'
  | 'onepager'
  | 'diag'
  | 'real'
  | 'genes'
  | 'solver'
  | 'cards'
  | 'review'
  | 'strategy'
  | 'expression'
  | 'sim'
  | 'plan';

const STORAGE_KEY = 'gk600_sichuan_workbench_v2';

function migrateStatePlan(
  def: WorkbenchState,
  parsed: Partial<WorkbenchState>
): WorkbenchState {
  const hasInjected =
    parsed.injectedExams && Object.keys(parsed.injectedExams).length > 0;
  const parsedTarget = { ...def.target, ...(parsed.target || {}) };
  const parsedTargetSum = Object.values(parsedTarget).reduce((a, b) => a + (Number(b) || 0), 0);
  const isLegacy600 = (parsed.v ?? 1) < 3 && parsedTargetSum === 600;
  const needsBankRefresh =
    (parsed.v ?? 1) < 5 ||
    !hasInjected ||
    !parsed.templateMeta?.coveredYears?.includes(2011);
  return {
    ...def,
    ...parsed,
    v: 5,
    base: { ...def.base, ...(parsed.base || {}) },
    stageTarget: parsed.stageTarget
      ? { ...STAGE_TARGET_600, ...parsed.stageTarget }
      : isLegacy600
      ? { ...parsedTarget }
      : { ...STAGE_TARGET_600 },
    target: isLegacy600 ? { ...TOTAL_TARGET_750 } : parsedTarget,
    settings: { ...def.settings, ...(parsed.settings || {}) },
    wrongs: Array.isArray(parsed.wrongs) ? parsed.wrongs : [],
    exams: Array.isArray(parsed.exams) ? parsed.exams : [],
    drill: parsed.drill || {},
    recallScores: parsed.recallScores || {},
    telemetry: parsed.telemetry || {},
    telemetryStream: Array.isArray(parsed.telemetryStream) ? parsed.telemetryStream : [],
    oralExplain30: parsed.oralExplain30 || {},
    roiCalibration: parsed.roiCalibration || {},
    moodByDate: parsed.moodByDate || {},
    energyByDate: parsed.energyByDate || {},
    flowProtectionStats: parsed.flowProtectionStats || {
      protectedSessions: 0,
      protectedMinutes: 0,
      anxietyInterventions: 0,
    },
    simulationHistory: Array.isArray(parsed.simulationHistory)
      ? parsed.simulationHistory
      : [],
    injectedExams: needsBankRefresh ? def.injectedExams : parsed.injectedExams,
    templateMeta: needsBankRefresh ? def.templateMeta : parsed.templateMeta,
  };
}

function loadInitialState(): WorkbenchState {
  const def = createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem('gk600.v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WorkbenchState>;
      const migrated = migrateStatePlan(def, parsed);
      return {
        ...migrated,
        kcDimensions:
          parsed.kcDimensions && Object.keys(parsed.kcDimensions).length > 0
            ? parsed.kcDimensions
            : buildKcDimensionsMap(migrated),
      };
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    ...def,
    kcDimensions: buildKcDimensionsMap(def),
  };
}

export default function App() {
  const [state, setState] = useState<WorkbenchState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [curLessonId, setCurLessonId] = useState<string | null>(null);
  const [realNavTarget, setRealNavTarget] = useState<{
    mode?: 'sichuan' | 'real' | 'municipal';
    year?: string;
    lessonId?: string;
  } | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [diagNavTarget, setDiagNavTarget] = useState<{
    subTab?: 'diag' | 'syllabus' | 'twin';
    subj?: SubjectKey;
  } | null>(null);
  const [geneTargetId, setGeneTargetId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteInitQuery, setPaletteInitQuery] = useState('');
  const [captureOpen, setCaptureOpen] = useState(false);
  const [cardsSubTab, setCardsSubTab] = useState<'cards' | 'mistakes' | 'immunity'>('cards');
  const [expressionSubTab, setExpressionSubTab] = useState<'expression' | 'trend'>('expression');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    warmLocalSearchIndex(state.wrongs);
  }, [state.wrongs]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteInitQuery('');
        setPaletteOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key === '.') {
        e.preventDefault();
        setCaptureOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(() => setBanner(null), 3600);
    return () => window.clearTimeout(t);
  }, [banner]);

  const today = todayIso();
  const dLeft = Math.max(0, diffDays(today, SPRINT_END));

  const appendMistake = (
    prev: WorkbenchState,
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
  ): WorkbenchState => {
    const resolvedKcId =
      payload.kcId ||
      resolveKcId({
        subj: payload.subj,
        chapId: payload.chapId,
        lessonId: payload.lessonId,
      });
    const dup = prev.wrongs.some((w) => w.q === payload.q && !w.mastered);
    const nextTrap = {
      ...prev.trapStat,
      [payload.trap]: (prev.trapStat[payload.trap] || 0) + 1,
    };
    if (dup) {
      return { ...prev, trapStat: nextTrap };
    }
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
          addedAt: today,
          nextReviewAt: addDays(today, 1),
          reviewCount: 0,
          mastered: false,
        },
        ...prev.wrongs,
      ],
    };
  };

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
    setBanner(`已完成 1 个 ${minutes} 分钟专注块，已自动记入连续打卡`);
  };

  const handleOpenLesson = (lessonId: string | null) => {
    setCurLessonId(lessonId);
    setActiveTab('teach');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenRealExam = (year: string, lessonId: string) => {
    setRealNavTarget({ mode: 'real', year, lessonId });
    setActiveTab('real');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSyllabus = (subj: SubjectKey) => {
    setDiagNavTarget({ subTab: 'syllabus', subj });
    setActiveTab('diag');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTwin = (subj?: SubjectKey) => {
    setDiagNavTarget({ subTab: 'twin', subj });
    setActiveTab('diag');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGenes = (geneId?: string) => {
    setGeneTargetId(geneId || null);
    setActiveTab('genes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSearchHit = (hit: LocalSearchHit) => {
    const { doc } = hit;
    const nav = doc.navTarget;
    if (nav.tab === 'genes' || doc.kind === 'gene') {
      handleOpenGenes(nav.geneId);
    } else if (nav.tab === 'teach' || doc.kind === 'lesson') {
      handleOpenLesson(nav.lessonId || null);
    } else if (doc.kind === 'real') {
      setRealNavTarget({ mode: 'real', year: nav.year, lessonId: nav.lessonId });
      setActiveTab('real');
    } else if (doc.kind === 'municipal') {
      setRealNavTarget({ mode: 'municipal' });
      setActiveTab('real');
    } else if (nav.tab === 'diag' || doc.kind === 'chapter') {
      handleOpenSyllabus(doc.subj === 'mix' ? 'math' : doc.subj);
    } else {
      setCardsSubTab(doc.kind === 'mistake' ? 'mistakes' : 'cards');
      setActiveTab('cards');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStrategyChecklist = (paperId: string, ruleId: string) => {
    setState((prev) => {
      const map = prev.strategyChecklistDone || {};
      const cur = map[paperId] || [];
      const next = cur.includes(ruleId) ? cur.filter((r) => r !== ruleId) : [...cur, ruleId];
      return {
        ...prev,
        strategyChecklistDone: {
          ...map,
          [paperId]: next,
        },
      };
    });
  };

  const handleRecordImmunityCheck = (rootId: CausalRootId) => {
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
    setBanner('已记录一次因果阻断免疫验证，该根因跨题复发风险已下降');
  };

  const handleReassignMistakeCausalRoot = (mistakeId: string, rootId: CausalRootId) => {
    setState((prev) => ({
      ...prev,
      wrongs: prev.wrongs.map((w) =>
        w.id === mistakeId ? { ...w, causalRootId: rootId } : w
      ),
    }));
    setBanner('已更新该错题在因果树中的精准根因归属');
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
        next = appendMistake(next, mp);
      }
      return next;
    });
    setBanner(
      `全真仿真完成：映射总分 ${record.projectedTotal750}/750（卷面得分率 ${record.accuracyPct ?? 0}%），已同步 ${mistakePayloads.length} 道错题至错因免疫树`
    );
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
      resolveKcId({
        subj: payload.target.subj,
        chapId: payload.target.chapId,
        lessonId: payload.target.lessonId,
      });

    const previewCal = computeClosedLoopCalibration({
      target: payload.target,
      existing: state.roiCalibration?.[kcId],
      quizTotal: payload.quizTotal,
      quizCorrect: payload.quizCorrect,
      elapsedMins: payload.elapsedMins,
      today,
    });

    setState((prev) => {
      const cal = computeClosedLoopCalibration({
        target: payload.target,
        existing: prev.roiCalibration?.[kcId],
        quizTotal: payload.quizTotal,
        quizCorrect: payload.quizCorrect,
        elapsedMins: payload.elapsedMins,
        today,
      });

      const perItemSec = Math.max(
        12,
        Math.round((payload.elapsedMins * 60) / Math.max(1, payload.quizTotal))
      );

      let nextState: WorkbenchState = {
        ...prev,
        pts: {
          ...prev.pts,
          [payload.target.id]: cal.nextPointMastery,
        },
        roiCalibration: {
          ...(prev.roiCalibration || {}),
          [kcId]: cal.nextCalibration,
        },
      };

      const tel = buildTelemetryRecord(nextState, {
        key: `roi-quiz:${kcId}:${Date.now()}`,
        sourceKind: 'quiz',
        subj: payload.target.subj,
        chapId: payload.target.chapId,
        lessonId: payload.target.lessonId,
        label: `${payload.target.questionTypeLabel} · 闭环小测(${payload.quizCorrect}/${payload.quizTotal})`,
        ok: payload.quizCorrect === payload.quizTotal,
        trap:
          payload.missedItems && payload.missedItems.length > 0
            ? '概念混淆'
            : undefined,
        input: {
          timeSec: perItemSec,
          hesitationCount: payload.quizCorrect < payload.quizTotal ? 1 : 0,
          answerSwitches: 0,
          confidence:
            payload.quizCorrect === payload.quizTotal ? 'sure' : 'unsure',
        },
      });

      nextState = {
        ...nextState,
        telemetry: {
          ...nextState.telemetry,
          [tel.rec.key]: tel.rec,
        },
        telemetryStream: [
          tel.streamEvent,
          ...(nextState.telemetryStream || []),
        ].slice(0, 600),
      };

      if (payload.missedItems && payload.missedItems.length > 0) {
        payload.missedItems.forEach(({ question, pickedIdx }) => {
          const myChoice = question.opts[pickedIdx] || `选项 ${pickedIdx + 1}`;
          const correctChoice =
            question.opts[question.correctIdx] ||
            `选项 ${question.correctIdx + 1}`;
          const trapGuess = question.trapByOpt?.[pickedIdx]
            ? '审题漏条件'
            : '概念混淆';
          nextState = appendMistake(nextState, {
            subj: payload.target.subj,
            chapId: payload.target.chapId,
            lessonId: payload.target.lessonId,
            kcId,
            telemetryEventId: tel.streamEvent.id,
            source: `ROI 闭环小测 · ${question.sourceLabel}`,
            q: question.stem,
            myChoice,
            correctChoice,
            why: question.why,
            trap: trapGuess,
          });
        });
      }

      return {
        ...nextState,
        kcDimensions: buildKcDimensionsMap(nextState),
      };
    });

    setBanner(
      `ROI 闭环校准（${kcId}）：错误率 ${previewCal.summary.prevErrPct}%→${previewCal.summary.nextErrPct}% · 耗时 ${previewCal.summary.prevTimeMins}→${previewCal.summary.nextTimeMins}m · 把握度 ${previewCal.summary.prevConfidencePct}%→${previewCal.summary.nextConfidencePct}%`
    );
  };

  const handleSmartNavigate = (t: string) => {
    if (t === 'cards:immunity') {
      setCardsSubTab('immunity');
      setActiveTab('cards');
    } else if (t === 'expression:trend') {
      setExpressionSubTab('trend');
      setActiveTab('expression');
    } else if (t === 'expression') {
      setExpressionSubTab('expression');
      setActiveTab('expression');
    } else {
      setActiveTab(t as TabId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasPriorMastery = (
    prev: WorkbenchState,
    chapId?: string,
    lessonId?: string
  ): boolean => {
    const chapIds = new Set<string>();
    if (chapId) chapIds.add(chapId);
    if (lessonId) {
      if (prev.lessons[lessonId]) return true;
      if ((prev.recallScores[lessonId]?.score || 0) >= 80) return true;
      (LESSON_CHAP[lessonId] || []).forEach((cid) => chapIds.add(cid));
    }
    for (const cid of chapIds) {
      const hasFamiliarPt = Object.entries(prev.pts).some(
        ([k, v]) => k.startsWith(`${cid}:`) && v === 2
      );
      if (hasFamiliarPt) return true;
    }
    return false;
  };

  const isTransferContextStem = (text?: string): boolean => {
    if (!text) return false;
    return /情境|实际|生活|科学前沿|新材料|航天|新能源|生物工程|工艺|流程|实验设计|实验探究|图像|曲线|新高考|模型|迁移/.test(
      text
    );
  };

  const buildTelemetryRecord = (
    prev: WorkbenchState,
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
  ): { rec: QuestionAttemptTelemetry; streamEvent: TelemetryEventRecord } => {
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
    const kcId = resolveKcId({
      subj: opts.subj,
      chapId: opts.chapId,
      lessonId: opts.lessonId,
      realId: opts.realItemId,
      drillId: opts.drillItemId,
    });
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
    const inferredTransfer =
      opts.isTransferContext ?? isTransferContextStem(opts.label);
    const sameKcVariantFailed =
      (prev.telemetryStream || []).some((ev) => ev.kcId === kcId && !ev.ok) ||
      Object.values(prev.telemetry || {}).some((t) => t.kcId === kcId && !t.ok) ||
      prev.wrongs.some((w) => !w.mastered && w.kcId === kcId);

    const priorFlag = hasPriorMastery(prev, opts.chapId, opts.lessonId);
    const cls = classifyQuestionAttempt({
      ok: opts.ok,
      timeSec,
      hesitationCount,
      answerSwitches,
      confidence,
      difficulty: opts.difficulty,
      priorMasteryFlag: priorFlag,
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
    const streamEvent: TelemetryEventRecord = {
      ...rec,
      id: eventId,
      qKey: opts.key,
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
      scratchpadStrokes,
      scratchpadNote,
    };
    return { rec, streamEvent };
  };

  const handleToggleLessonDone = (id: string) => {
    setState((prev) => {
      const next = { ...prev.lessons };
      if (next[id]) delete next[id];
      else next[id] = true;
      const updated = { ...prev, lessons: next };
      return { ...updated, kcDimensions: buildKcDimensionsMap(updated) };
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
      const { rec, streamEvent } = buildTelemetryRecord(prev, {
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
        const whyNote = matchedTrap?.x ? `${matchedTrap.x}｜${q.why}` : q.why;
        next = appendMistake(next, {
          subj: lesson.chain,
          chapId: linkedChapId,
          lessonId: lesson.id,
          kcId: rec.kcId,
          telemetryEventId: streamEvent.id,
          source: `第 ${lesson.no} 讲自测 Q${qi + 1}`,
          q: q.q,
          myChoice: q.opts[picked],
          correctChoice: q.opts[q.a] || '',
          why: whyNote,
          trap: trap || '概念混淆',
        });
      }
      return { ...next, kcDimensions: buildKcDimensionsMap(next) };
    });
  };

  const handleSaveRecallScore = (lessonId: string, score: number, verdict: string) => {
    setState((prev) => {
      const old = prev.recallScores[lessonId];
      const best = old && old.score > score ? old.score : score;
      const next: WorkbenchState = {
        ...prev,
        recallScores: {
          ...prev.recallScores,
          [lessonId]: { score: best, date: today, verdict },
        },
      };
      return { ...next, kcDimensions: buildKcDimensionsMap(next) };
    });
  };

  const handleSaveOralExplain30 = (
    lessonId: string,
    payload: Omit<OralExplain30Record, 'lessonId' | 'date'>
  ) => {
    setState((prev) => {
      const chapId = LESSON_CHAP[lessonId]?.[0];
      const kcId = payload.kcId || resolveKcId({ lessonId, chapId, subj: 'phy' });
      const record: OralExplain30Record = {
        ...payload,
        lessonId,
        kcId,
        date: today,
      };
      const oldRecall = prev.recallScores[lessonId];
      const next: WorkbenchState = {
        ...prev,
        oralExplain30: {
          ...(prev.oralExplain30 || {}),
          [lessonId]: record,
        },
        recallScores: {
          ...prev.recallScores,
          [lessonId]: {
            score: payload.unclear
              ? Math.min(oldRecall?.score ?? payload.score, payload.score)
              : Math.max(oldRecall?.score ?? 0, payload.score),
            date: today,
            verdict: payload.unclear
              ? `30s口述卡壳/不清（假会警报 · ${payload.durationSec}s）`
              : `30s口述清晰过关（${payload.durationSec}s）`,
          },
        },
      };
      return { ...next, kcDimensions: buildKcDimensionsMap(next) };
    });
    if (payload.unclear) {
      setBanner('已触发「30 秒口述不清 · 假会警报」，学情孪生已下调该 KC 提取强度与稳定性');
    } else {
      setBanner(`30 秒口述自检通过（用时 ${payload.durationSec}s），提取强度已提升`);
    }
  };

  const handleUpdateScores = (
    kind: 'base' | 'stageTarget' | 'target',
    subj: SubjectKey,
    val: number
  ) => {
    setState((prev) => {
      const currentMap =
        kind === 'stageTarget' ? prev.stageTarget || STAGE_TARGET_600 : prev[kind];
      return {
        ...prev,
        [kind]: { ...currentMap, [subj]: val },
      };
    });
  };

  const handleTogglePoint = (chapId: string, ptIdx: number) => {
    const key = `${chapId}:${ptIdx}`;
    setState((prev) => {
      const cur = prev.pts[key] || 0;
      const nextVal = ((cur + 1) % 3) as 0 | 1 | 2;
      const next = { ...prev, pts: { ...prev.pts, [key]: nextVal } };
      return { ...next, kcDimensions: buildKcDimensionsMap(next) };
    });
  };

  const handleSetPointMastery = (chapId: string, ptIdx: number, val: 0 | 1 | 2) => {
    const key = `${chapId}:${ptIdx}`;
    setState((prev) => {
      const next = {
        ...prev,
        pts: { ...prev.pts, [key]: val },
      };
      return { ...next, kcDimensions: buildKcDimensionsMap(next) };
    });
    const label = val === 2 ? '熟' : val === 1 ? '模糊' : '未掌握';
    setBanner(`已将该考点标记为「${label}」并同步重算 ROI 优先级与 7 天轨迹`);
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
      const { rec, streamEvent } = buildTelemetryRecord(prev, {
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
        next = appendMistake(next, {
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
      return { ...next, kcDimensions: buildKcDimensionsMap(next) };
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
      const { rec, streamEvent } = buildTelemetryRecord(prev, {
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
        isTransferContext: isTransferContextStem(
          `${(item.knowledgeTags || []).join(' ')} ${item.q}`
        ),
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
        next = appendMistake(next, {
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
      return { ...next, kcDimensions: buildKcDimensionsMap(next) };
    });
  };

  const handleGradeCard = (cardIdx: number, rating: FsrsRating, retrievalPct?: number) => {
    const key = String(cardIdx);
    setState((prev) => {
      const nextFsrs = computeNextFsrsState(prev.cardState[key], rating, today, retrievalPct);
      const next: WorkbenchState = {
        ...prev,
        cardState: {
          ...prev.cardState,
          [key]: nextFsrs,
        },
      };
      return { ...next, kcDimensions: buildKcDimensionsMap(next) };
    });
  };

  const handleReviewMistake = (id: string, mastered: boolean) => {
    const intervals = [1, 3, 7, 15];
    setState((prev) => {
      const next: WorkbenchState = {
        ...prev,
        wrongs: prev.wrongs.map((w) => {
          if (w.id !== id) return w;
          const nextCnt = w.reviewCount + 1;
          const days = intervals[Math.min(intervals.length - 1, nextCnt)];
          return {
            ...w,
            mastered,
            reviewCount: nextCnt,
            nextReviewAt: mastered ? w.nextReviewAt : addDays(today, days),
          };
        }),
      };
      return { ...next, kcDimensions: buildKcDimensionsMap(next) };
    });
  };

  const handleDeleteMistake = (id: string) => {
    setState((prev) => ({
      ...prev,
      wrongs: prev.wrongs.filter((w) => w.id !== id),
    }));
  };

  const handleAddExam = (exam: MockExamRecord) => {
    setState((prev) => ({
      ...prev,
      exams: [...prev.exams, exam],
    }));
    setBanner(`已记录模考「${exam.name}」`);
  };

  const handleInjectExamTemplates = (
    papers: Record<string, RealExamPaper>,
    meta: { generatedAt: string; totalInjected: number; coveredYears: number[] },
    strategy: 'merge' | 'replace' = 'replace'
  ) => {
    setState((prev) => {
      const nextInjected =
        strategy === 'merge'
          ? mergeRealExamsWithInjected(prev.injectedExams || {}, papers)
          : papers;
      const totalItems = Object.values(nextInjected).reduce(
        (acc, p) => acc + (p?.items?.length || 0),
        0
      );
      return {
        ...prev,
        injectedExams: nextInjected,
        templateMeta: {
          generatedAt: meta.generatedAt,
          totalInjected: totalItems,
          coveredYears: Object.keys(nextInjected).map(Number).sort((a, b) => a - b),
        },
      };
    });
    setBanner(`已成功将 ${meta.totalInjected} 道 2011–2026 全题型/全考点模板注入应用状态`);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `750-workbench-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBanner('已导出学习进度备份文件');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<WorkbenchState>;
        if (parsed && parsed.base && parsed.target) {
          const def = createDefaultState();
          setState(migrateStatePlan(def, parsed));
          setBanner('已成功恢复档案进度');
        } else {
          setBanner('导入失败：不是有效的 750 作战台备份 JSON');
        }
      } catch {
        setBanner('导入失败：JSON 格式错误');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSetMood = (dateStr: string, mood: MoodLevel) => {
    setState((prev) => {
      const existing = prev.energyByDate?.[dateStr] || buildDefaultEnergyCheckIn(prev, dateStr);
      return {
        ...prev,
        moodByDate: {
          ...(prev.moodByDate || {}),
          [dateStr]: mood,
        },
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
      const nextEntry: EnergyCheckIn = {
        ...base,
        ...patch,
        date: dateStr,
        updatedAt: today,
      };
      return {
        ...prev,
        moodByDate: {
          ...(prev.moodByDate || {}),
          [dateStr]: nextEntry.mood,
        },
        energyByDate: {
          ...(prev.energyByDate || {}),
          [dateStr]: nextEntry,
        },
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
    setBanner(`已结束心流保护专注（记入 ${minutes} 分钟深度认知保护时长）`);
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
    setBanner('已完成考前生理降噪干预，系统已切换为稳心确定性任务保护节奏');
  };

  const handleReset = () => {
    setState(createDefaultState());
    setBanner('已恢复至四川 3+1+2 总计划 750 分（阶段 600 分）标准档案');
  };

  const navItems: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'today', label: '今日作战', icon: Calendar },
    { id: 'teach', label: '讲授 · 知识拓扑', icon: BookOpen },
    { id: 'principles', label: '第一性原理模型网', icon: Atom },
    { id: 'onepager', label: '速览一页纸', icon: FileText },
    { id: 'diag', label: '诊断与教材清单', icon: Compass },
    { id: 'real', label: '真题 · 特训 · 模考', icon: Target },
    { id: 'genes', label: '母题变式 · 阅卷', icon: GitBranch },
    { id: 'solver', label: '可验证学科推理', icon: ShieldCheck },
    { id: 'cards', label: '记忆 · 错因免疫', icon: Layers },
    { id: 'review', label: '复盘 · KC遥测底座', icon: Database },
    { id: 'strategy', label: '临场策略引擎', icon: Clock },
    { id: 'expression', label: '表达升格 · 押题', icon: TrendingUp },
    { id: 'sim', label: '全真仿真模考', icon: ClipboardCheck },
    { id: 'plan', label: '分数推演与方案', icon: Activity },
  ];

  const tabMeta: Record<TabId, { title: string; sub: string }> = {
    today: {
      title: '今日作战',
      sub: '睡眠/精力/焦虑实时调度 + 极简零决策聚焦 + 下一步最高 ROI 行动',
    },
    teach: {
      title: '讲授 · 知识拓扑',
      sub: `${LESSONS.length} 讲底层推导（含 600→750 压轴进阶） + ${CROSS_LINKS.length} 条跨科同构桥`,
    },
    principles: {
      title: '第一性原理 · 跨科模型网络',
      sub: '物 ↔ 数 ↔ 化 ↔ 生守恒、极值、速率、平衡与正交同构体系（用 5 套底层公理覆盖全卷高频考法）',
    },
    onepager: { title: '速览一页纸', sub: `${LESSONS.length} 讲高密度核心结论与高频陷阱速扫` },
    diag: {
      title: '诊断 · 数字孪生 · 教材清单',
      sub: `学情数字孪生假会识别 · ROI 优先级 · ${ALL_CHAPTERS.length} 章四川教材映射`,
    },
    real: { title: '真题 · 特训 · 模考', sub: '2011–2026 四川真题 + 近10年新高考 I 卷区真题 + 川内名市模考题库' },
    genes: {
      title: '母题变式 · 阅卷采分',
      sub: '36 个四川题型基因三轴变形演化 + 采分点 Diff 阅卷模拟 + 常见扣分话术库',
    },
    solver: {
      title: '可验证学科推理',
      sub: '物理符号与量纲校验 · 化学线性矩阵配平 · 生物配子贝叶斯推理（附教材/真题出处与置信度）',
    },
    cards: {
      title: '记忆卡 · 错题 · 错因免疫树',
      sub: `全 ${ALL_CHAPTERS.length} 章 FSRS-4.5 科学调度 + 六大因果树跨题复发追踪与根因阻断`,
    },
    review: {
      title: '复盘层 · KC 知识图谱与遥测底座',
      sub: 'KC 编号与前置依赖/真题/教材页 + 7 维遥测事件流 + 个人 KC 错因库（三处引擎同源共吃）',
    },
    strategy: {
      title: '临场策略引擎',
      sub: '数学/理综分钟切分预算 · 动态题序 · 止损放弃线 · 检查节奏与草稿涂卡规范',
    },
    expression: {
      title: '主观表达升格 · 考情趋势押题',
      sub: '语英作文升格与生/化长句规范对照 + 2011–2026 真题冷热演进与高概率押题靶单',
    },
    sim: {
      title: '全真仿真模考场',
      sub: '完整套卷 + 实时计时与应激脱敏预警 + 双向标准机读答题卡 + 自动阅卷归因',
    },
    plan: {
      title: '分数推演与方案',
      sub: '总计划 750 分与阶段计划 600 分双轨推演 · 情绪节律 · 核验报告',
    },
  };

  const Sidebar = (
    <div className="flex h-full flex-col justify-between p-4 bg-white text-slate-900">
      <div className="space-y-6">
        <div className="px-2.5 pt-1 pb-3 border-b border-slate-100">
          <div className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            750 作战台
          </div>
          <p className="mt-1 text-xs text-slate-500">
            总计划 750 · 阶段 600 <span aria-hidden="true">·</span>{' '}
            <span className="font-mono-num font-semibold text-slate-700">D-{dLeft}</span>
          </p>
        </div>

        <nav className="space-y-1" aria-label="主导航">
          {navItems.map((it) => {
            const Icon = it.icon;
            const active = activeTab === it.id;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => {
                  setActiveTab(it.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-500'}`} />
                <span>{it.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-4">
        <div className="px-2.5 text-[11px] font-medium text-slate-500">本地档案备份</div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>导出</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <Upload className="h-3.5 w-3.5 text-slate-500" />
            <span>导入</span>
          </button>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-50 cursor-pointer transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>恢复默认档案</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImport}
          className="hidden"
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex selection:bg-blue-100 selection:text-blue-900">
      {/* Desktop Navigation Rail */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen">
        {Sidebar}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-50 w-64 max-w-[82vw] h-full border-r border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              aria-label="关闭菜单"
            >
              <X className="h-5 w-5" />
            </button>
            {Sidebar}
          </aside>
        </div>
      )}

      {/* Main Container */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-8 h-14 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              aria-label="打开导航"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-baseline gap-2.5 min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight whitespace-nowrap shrink-0">
                {tabMeta[activeTab].title}
              </h1>
              <span className="hidden md:inline text-slate-300" aria-hidden="true">/</span>
              <p className="hidden md:block text-xs text-slate-500 truncate">
                {tabMeta[activeTab].sub}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 text-xs shrink-0">
            <span className="hidden xl:inline font-mono-num text-slate-600 whitespace-nowrap mr-1">
              距验收 <strong className="text-slate-900">D-{dLeft}</strong> 天
            </span>
            <button
              type="button"
              onClick={() => {
                setPaletteInitQuery('');
                setPaletteOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8F6F1] px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
              title="全局快速检索 (Cmd+K / Ctrl+K)"
            >
              <Command className="h-3.5 w-3.5 text-slate-600" />
              <span className="hidden sm:inline">⌘K 速搜</span>
            </button>
            <button
              type="button"
              onClick={() => setCaptureOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer whitespace-nowrap shrink-0"
              title="拍照/截图粘贴 OCR 或语音录题 (Ctrl+.)"
            >
              <Camera className="h-3.5 w-3.5 text-blue-700" />
              <span className="hidden sm:inline">录题</span>
            </button>
            <button
              type="button"
              onClick={() => setShowInstallGuide(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Smartphone className="h-3.5 w-3.5 text-blue-700" />
              <span className="hidden md:inline">离线安装指南</span>
            </button>
          </div>
        </header>

        {banner && (
          <div className="mx-4 sm:mx-8 mt-4 rounded-lg border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs font-medium text-blue-950 flex items-center justify-between">
            <span>{banner}</span>
            <button type="button" onClick={() => setBanner(null)} className="text-blue-700 hover:text-blue-950 cursor-pointer p-1">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1320px] w-full mx-auto">
          {activeTab === 'today' && (
            <TodayView
              state={state}
              onToggleTask={handleToggleTask}
              onTogglePoint={handleTogglePoint}
              onSetPointMastery={handleSetPointMastery}
              onOpenLesson={handleOpenLesson}
              onOpenPractice={(lessonId) => handleOpenRealExam('2025', lessonId)}
              onSubmitRoiCalibration={handleSubmitRoiCalibration}
              onOpenTwin={handleOpenTwin}
              onLogPomo={handleLogPomo}
              onSetMood={handleSetMood}
              onUpdateEnergyCheckIn={handleUpdateEnergyCheckIn}
              onLogFlowSession={handleLogFlowSession}
              onLogAnxietyIntervention={handleLogAnxietyIntervention}
              onNavigate={handleSmartNavigate}
              onOpenCapture={() => setCaptureOpen(true)}
              onOpenCommandPalette={() => {
                setPaletteInitQuery('');
                setPaletteOpen(true);
              }}
            />
          )}

          {activeTab !== 'today' && (
            <Suspense
              fallback={
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                  正在增量装载工作台模块...
                </div>
              }
            >
              {activeTab === 'teach' && (
                <TeachView
                  state={state}
                  curLessonId={curLessonId}
                  onSelectLesson={(id) => setCurLessonId(id)}
                  onToggleLessonDone={handleToggleLessonDone}
                  onTogglePoint={handleTogglePoint}
                  onAnswerQuiz={handleAnswerLessonQuiz}
                  onAnswerDrill={handleAnswerDrill}
                  onAnswerRealMcq={handleAnswerRealMcq}
                  onSaveRecallScore={handleSaveRecallScore}
                  onSaveOralExplain30={handleSaveOralExplain30}
                  onOpenRealExam={handleOpenRealExam}
                  onOpenSyllabus={handleOpenSyllabus}
                  onOpenPrinciples={() => setActiveTab('principles')}
                />
              )}

              {activeTab === 'principles' && (
                <FirstPrinciplesView
                  state={state}
                  onOpenLesson={handleOpenLesson}
                  onOpenGenes={handleOpenGenes}
                  onOpenSolver={() => setActiveTab('solver')}
                />
              )}

              {activeTab === 'onepager' && (
                <OnePagerView state={state} onOpenLesson={handleOpenLesson} />
              )}

              {activeTab === 'diag' && (
                <DiagSyllabusView
                  state={state}
                  initialSubTab={diagNavTarget?.subTab}
                  initialSubj={diagNavTarget?.subj}
                  onUpdateScores={handleUpdateScores}
                  onTogglePoint={handleTogglePoint}
                  onSetPointMastery={handleSetPointMastery}
                  onOpenLesson={handleOpenLesson}
                  onOpenPractice={(lessonId) => handleOpenRealExam('2025', lessonId)}
                />
              )}

              {activeTab === 'real' && (
                <RealDrillView
                  state={state}
                  initialMode={realNavTarget?.mode}
                  initialYear={realNavTarget?.year}
                  highlightLessonId={realNavTarget?.lessonId}
                  onClearHighlightLesson={() => setRealNavTarget(null)}
                  onInjectExamTemplates={handleInjectExamTemplates}
                  onAnswerDrill={handleAnswerDrill}
                  onAnswerRealMcq={handleAnswerRealMcq}
                  onLogOpenMistake={(payload) => {
                    setState((prev) => appendMistake(prev, payload));
                    setBanner(
                      `已将该题（${SUBJECTS[payload.subj].name} · ${payload.trap}）自动归入错题回炉`
                    );
                  }}
                  onOpenLesson={handleOpenLesson}
                  onOpenGenes={handleOpenGenes}
                />
              )}

              {activeTab === 'genes' && (
                <GeneWorkbenchView
                  state={state}
                  initialGeneId={geneTargetId}
                  onOpenLesson={handleOpenLesson}
                  onOpenRealDrill={() => {
                    setRealNavTarget({ mode: 'real' });
                    setActiveTab('real');
                  }}
                />
              )}

              {activeTab === 'solver' && (
                <VerifiableSolverView
                  onOpenGenes={handleOpenGenes}
                  onOpenSyllabus={handleOpenSyllabus}
                  onOpenRealExam={handleOpenRealExam}
                />
              )}

              {activeTab === 'cards' && (
                <CardsMistakesView
                  state={state}
                  initialSubTab={cardsSubTab}
                  onGradeCard={handleGradeCard}
                  onReviewMistake={handleReviewMistake}
                  onDeleteMistake={handleDeleteMistake}
                  onAddManualMistake={(payload) => {
                    setState((prev) => appendMistake(prev, payload));
                    setBanner('已录入错题本并自动归入错因免疫因果树');
                  }}
                  onRecordImmunityCheck={handleRecordImmunityCheck}
                  onReassignMistakeCausalRoot={handleReassignMistakeCausalRoot}
                  onOpenStrategyEngine={() => setActiveTab('strategy')}
                />
              )}

              {activeTab === 'review' && (
                <ReviewLayerView
                  state={state}
                  onOpenLesson={handleOpenLesson}
                  onOpenGenes={handleOpenGenes}
                  onOpenRoi={() => {
                    setDiagNavTarget({ subTab: 'diag' });
                    setActiveTab('diag');
                  }}
                  onOpenTwin={handleOpenTwin}
                  onOpenImmunity={() => {
                    setCardsSubTab('immunity');
                    setActiveTab('cards');
                  }}
                  onReviewMistake={handleReviewMistake}
                  onSetPointMastery={handleSetPointMastery}
                />
              )}

              {activeTab === 'strategy' && (
                <ExamStrategyView
                  state={state}
                  onToggleChecklist={handleToggleStrategyChecklist}
                  onOpenImmunityTree={() => {
                    setCardsSubTab('immunity');
                    setActiveTab('cards');
                  }}
                />
              )}

              {activeTab === 'expression' && (
                <ExpressionTrendView
                  state={state}
                  initialSubTab={expressionSubTab}
                  onOpenLesson={handleOpenLesson}
                  onOpenGenes={handleOpenGenes}
                  onOpenRealExam={handleOpenRealExam}
                />
              )}

              {activeTab === 'sim' && (
                <FullExamSimView
                  state={state}
                  onFinishSimulation={handleSaveSimulationRecord}
                  onOpenLesson={handleOpenLesson}
                  onOpenImmunity={() => {
                    setCardsSubTab('immunity');
                    setActiveTab('cards');
                  }}
                />
              )}

              {activeTab === 'plan' && (
                <ScorePlanView
                  state={state}
                  onAddExam={handleAddExam}
                  onOpenTwin={handleOpenTwin}
                />
              )}
            </Suspense>
          )}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        initialQuery={paletteInitQuery}
        wrongs={state.wrongs}
        onClose={() => setPaletteOpen(false)}
        onNavigateTab={handleSmartNavigate}
        onNavigateSearchHit={handleNavigateSearchHit}
        onOpenCapture={() => {
          setPaletteOpen(false);
          setCaptureOpen(true);
        }}
      />

      <QuickCaptureModal
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        onSaveMistake={(payload) => {
          setState((prev) => appendMistake(prev, payload));
          setBanner(
            `已将识别题目（${SUBJECTS[payload.subj].name} · ${payload.trap}）录入错题与 IndexedDB 索引`
          );
        }}
        onSearchInPalette={(q) => {
          setCaptureOpen(false);
          setPaletteInitQuery(q);
          setPaletteOpen(true);
        }}
        onOpenSolver={() => {
          setCaptureOpen(false);
          setActiveTab('solver');
        }}
      />

      {showInstallGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-w-xl w-full rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  手机/桌面安装与 Android APK 打包指南
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
              {/* Method 1: PWA Instant Install */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-indigo-950 text-sm">
                  <span className="rounded-full bg-indigo-600 text-white w-5 h-5 flex items-center justify-center text-xs">1</span>
                  <span>最推荐：手机/电脑 1 秒免安装包安装（PWA）</span>
                </div>
                <p className="text-slate-600">
                  当前应用已完整配置 <b>Progressive Web App (PWA)</b> 与 Service Worker，无需繁琐下载几十兆的安装包，即可像原生 App 一样常驻桌面，并支持无网断网离线刷题：
                </p>
                <ul className="list-disc list-inside space-y-1 text-slate-800 font-medium pl-1">
                  <li>
                    <b>安卓手机（Chrome / 夸克 / 华为 / 小米浏览器）</b>：点击浏览器右上角或底部的菜单「三个点 <b>⋮</b>」或「设置」，点击<b>「添加到主屏幕」</b>或<b>「安装应用」</b>，手机桌面即可生成 750 作战台原生 App 图标。
                  </li>
                  <li>
                    <b>苹果 iPhone / iPad（Safari 浏览器）</b>：点击 Safari 底部居中的<b>「分享」</b>按钮（方框带向上箭头），下拉找到并点击<b>「添加到主屏幕」</b>即可。
                  </li>
                  <li>
                    <b>电脑端（Chrome / Edge）</b>：直接在网址栏右侧点击<b>「安装应用」</b>图标，即可作为无边框桌面原生软件独立运行。
                  </li>
                </ul>
              </div>

              {/* Method 2: Android APK Packaging */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <span className="rounded-full bg-slate-800 text-white w-5 h-5 flex items-center justify-center text-xs">2</span>
                  <span>打包为独立 Android APK 安装包（分发或离线分发）</span>
                </div>
                <p className="text-slate-600">
                  因为本项目已自带 <code>manifest.json</code> 与符合规范的 <code>sw.js</code>，可以通过以下两种极简方式生成 <code>.apk</code> 文件：
                </p>
                <div className="space-y-2">
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                    <div className="font-bold text-slate-900">方式 A：在线 10 秒免环境打包（推荐）</div>
                    <p className="text-slate-600">
                      1. 打开微软官方或开源工具 <b>PWABuilder</b> (<code>https://www.pwabuilder.com</code>)；<br />
                      2. 输入本应用的在线网址并点击「Start」；<br />
                      3. 点击「Package for Stores」下的「Android」，即可直接免费下载打包好的 <code>.apk</code> 文件，安装至任何安卓手机。
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                    <div className="font-bold text-slate-900">方式 B：使用 Google 官方 Bubblewrap CLI</div>
                    <p className="text-slate-600">
                      在电脑命令行中输入：<br />
                      <code className="block bg-slate-100 rounded p-1.5 font-mono text-[11px] text-slate-800 my-1">
                        npx @bubblewrap/cli init --manifest=manifest.json<br />
                        npx @bubblewrap/cli build
                      </code>
                      即刻输出签名的生产级 Android APK 与 AAB。
                    </p>
                  </div>
                </div>
              </div>

              {/* Data Safety & Offline Notice */}
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-emerald-950 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-700" />
                  <span>离线数据持久化保障</span>
                </div>
                <p className="text-[11px] text-emerald-900">
                  所有题库（2011–2026 四川真题、近10年新高考 I 卷真题、名市模考大题）、艾宾浩斯复习流水线与学习进度均采用本地 localStorage 与 Service Worker 双重缓存，在飞行模式或教室无网环境下可完整流畅使用。
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                我知道了，返回作战台
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
