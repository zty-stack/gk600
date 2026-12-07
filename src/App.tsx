import React, { Suspense, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Info,
  Menu,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ExamSubTab,
  LearnSubTab,
  NAV_ITEMS,
  PracticeSubTab,
  ROUTE_META,
  ReviewSubTab,
  RouteId,
  SettingsSubTab,
  resolveNavigationTarget,
} from './app/routes';
import { useWorkbenchState } from './app/state';
import { diffDays } from './data/meta';
import {
  computeRouteCompletionMap,
  loadCardsView,
  loadCommandPalette,
  loadDiagView,
  loadGenesView,
  loadLearnView,
  loadPlanView,
  loadPracticeRealView,
  loadPrinciplesView,
  loadQuickCaptureModal,
  loadReviewView,
  loadSettingsView,
  loadSolverView,
  loadStrategyView,
  loadSimView,
  loadTrendView,
  preloadTab,
  recordLessonUsage,
  recordRouteUsage,
} from './hooks/useTabPreload';
import { scheduleSearchDbWarmup } from './utils/localSearchDb';
import { LocalSearchHit, SubjectKey } from './types/workbench';
import { CalibrationFlow } from './components/CalibrationFlow';
import { TodayView } from './components/TodayView';

const TeachView = React.lazy(loadLearnView);
const RealDrillView = React.lazy(loadPracticeRealView);
const GeneWorkbenchView = React.lazy(loadGenesView);
const VerifiableSolverView = React.lazy(loadSolverView);
const ExpressionTrendView = React.lazy(loadTrendView);
const DiagSyllabusView = React.lazy(loadDiagView);
const FirstPrinciplesView = React.lazy(loadPrinciplesView);
const CardsMistakesView = React.lazy(loadCardsView);
const ReviewLayerView = React.lazy(loadReviewView);
const ExamStrategyView = React.lazy(loadStrategyView);
const FullExamSimView = React.lazy(loadSimView);
const ScorePlanView = React.lazy(loadPlanView);
const SettingsView = React.lazy(loadSettingsView);
const CommandPalette = React.lazy(loadCommandPalette);
const QuickCaptureModal = React.lazy(loadQuickCaptureModal);

const ViewLoadingFallback: React.FC = () => (
  <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
    正在按需加载本模块数据与视图…
  </div>
);

export function App() {
  const {
    state,
    today,
    banner,
    setBanner,
    handleToggleTask,
    handleLogPomo,
    handleToggleLessonDone,
    handleAnswerLessonQuiz,
    handleSaveRecallScore,
    handleSaveOralExplain30,
    handleUpdateScores,
    handleApplyCalibration,
    handleUpdateSprint,
    handleTogglePoint,
    handleSetPointMastery,
    handleAnswerDrill,
    handleAnswerRealMcq,
    handleGradeCard,
    handleReviewMistake,
    handleDeleteMistake,
    handleAddExam,
    handleSubmitRoiCalibration,
    handleSaveSimulationRecord,
    handleExport,
    applyImportedState,
    restoreFromSnapshot,
    createManualSnapshot,
    confirmSafeReset,
    handleSetMood,
    handleUpdateEnergyCheckIn,
    handleLogFlowSession,
    handleLogAnxietyIntervention,
    handleUpdateEngineConfig,
    handleResolveTwinAlert,
    handleRecordImmunityCheck,
    handleReassignMistakeCausalRoot,
    handleToggleStrategyChecklist,
    handleRecordRubricLoss,
    handleSaveMaterialSnippet,
    handlePinToRoi,
    handleUpdateTrendFeedback,
    logMistake,
  } = useWorkbenchState();

  const [route, setRoute] = useState<RouteId>('today');
  const [learnSub, setLearnSub] = useState<LearnSubTab>('lesson');
  const [practiceSub, setPracticeSub] = useState<PracticeSubTab>('real');
  const [reviewSub, setReviewSub] = useState<ReviewSubTab>('cards');
  const [examSub, setExamSub] = useState<ExamSubTab>('strategy');
  const [settingsSub, setSettingsSub] = useState<SettingsSubTab>('profile');

  const [curLessonId, setCurLessonId] = useState<string | null>(null);
  const [realNavTarget, setRealNavTarget] = useState<{
    mode?: 'sichuan' | 'real' | 'municipal';
    year?: string;
    lessonId?: string;
  } | null>(null);
  const [diagNavTarget, setDiagNavTarget] = useState<{
    subTab?: 'diag' | 'syllabus' | 'twin';
    subj?: SubjectKey;
  } | null>(null);
  const [geneTargetId, setGeneTargetId] = useState<string | null>(null);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [captureOpen, setCaptureOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isTabPending, startTabTransition] = useTransition();

  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  const routeCompletionMap = useMemo(() => computeRouteCompletionMap(state), [state]);

  const dLeft = Math.max(
    0,
    diffDays(today, state.sprint?.examDate || '2026-06-07')
  );

  // Idle background warmup for search index + keyboard shortcuts
  useEffect(() => {
    scheduleSearchDbWarmup(latestStateRef.current.wrongs);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '.') {
        e.preventDefault();
        setCaptureOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Scroll to top cleanly on route or subtab change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route, learnSub, practiceSub, reviewSub, examSub, settingsSub]);

  // Auto clear one-shot navigation params once destination renders
  useEffect(() => {
    if (realNavTarget && route === 'practice' && practiceSub === 'real') {
      const id = window.setTimeout(() => setRealNavTarget(null), 150);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [realNavTarget, route, practiceSub]);

  useEffect(() => {
    if (diagNavTarget && route === 'learn' && diagNavTarget.subTab !== 'diag') {
      const id = window.setTimeout(() => setDiagNavTarget(null), 150);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [diagNavTarget, route]);

  useEffect(() => {
    if (geneTargetId && route === 'practice' && practiceSub === 'genes') {
      const id = window.setTimeout(() => setGeneTargetId(null), 150);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [geneTargetId, route, practiceSub]);

  const switchRoute = (nextRoute: RouteId) => {
    const prevRoute = route;
    recordRouteUsage(nextRoute, prevRoute, curLessonId);
    preloadTab(nextRoute, {
      lessonId: curLessonId,
      fromRoute: prevRoute,
      includeCompanions: true,
      mode: 'switch',
      state: latestStateRef.current,
      completionMap: routeCompletionMap,
    });
    setMobileNavOpen(false);
    startTabTransition(() => {
      setRoute(nextRoute);
    });
  };

  const handleSmartNavigate = (rawTarget: string) => {
    const resolved = resolveNavigationTarget(rawTarget);
    if (!resolved.known) {
      setBanner(`未识别的目标路径「${rawTarget}」，已返回今日作战主屏`, 'info');
    }
    if (resolved.learnSub) setLearnSub(resolved.learnSub);
    if (resolved.practiceSub) setPracticeSub(resolved.practiceSub);
    if (resolved.reviewSub) setReviewSub(resolved.reviewSub);
    if (resolved.examSub) setExamSub(resolved.examSub);
    if (resolved.settingsSub) setSettingsSub(resolved.settingsSub);
    if (resolved.diagSub) setDiagNavTarget({ subTab: resolved.diagSub });
    if (resolved.realMode) setRealNavTarget({ mode: resolved.realMode });
    switchRoute(resolved.route);
  };

  const handleOpenLesson = (lessonId: string | null) => {
    recordLessonUsage(lessonId);
    setCurLessonId(lessonId);
    setLearnSub('lesson');
    switchRoute('learn');
  };

  const handleOpenRealExam = (year: string, lessonId: string) => {
    setRealNavTarget({ mode: 'real', year, lessonId });
    setPracticeSub('real');
    switchRoute('practice');
  };

  const handleOpenSyllabus = (subj: SubjectKey) => {
    setDiagNavTarget({ subTab: 'syllabus', subj });
    setLearnSub('diag');
    switchRoute('learn');
  };

  const handleOpenTwin = (subj?: SubjectKey) => {
    setDiagNavTarget({ subTab: 'twin', subj });
    setLearnSub('diag');
    switchRoute('learn');
  };

  const handleOpenGenes = (geneId?: string) => {
    setGeneTargetId(geneId || null);
    setPracticeSub('genes');
    switchRoute('practice');
  };

  const handleNavigateSearchHit = (hit: LocalSearchHit) => {
    const { doc } = hit;
    const nav = doc.navTarget;
    if (doc.kind === 'gene' || nav.geneId) {
      handleOpenGenes(nav.geneId);
    } else if (doc.kind === 'lesson' || nav.lessonId) {
      handleOpenLesson(nav.lessonId || null);
    } else if (doc.kind === 'real') {
      setRealNavTarget({ mode: 'real', year: nav.year, lessonId: nav.lessonId });
      setPracticeSub('real');
      switchRoute('practice');
    } else if (doc.kind === 'municipal') {
      setRealNavTarget({ mode: 'municipal' });
      setPracticeSub('real');
      switchRoute('practice');
    } else if (doc.kind === 'chapter') {
      handleOpenSyllabus(doc.subj === 'mix' ? 'math' : doc.subj);
    } else {
      setReviewSub(doc.kind === 'mistake' ? 'mistakes' : 'cards');
      switchRoute('review');
    }
  };

  const activeMeta = ROUTE_META[route];

  const SidebarNav = (
    <div className="flex h-full flex-col justify-between p-4 bg-white text-slate-900">
      <div className="space-y-6">
        <div className="px-2.5 pt-1 pb-3 border-b border-slate-100">
          <div className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            750 作战台
          </div>
          <p className="mt-1 text-xs text-slate-500 font-mono-num">
            {state.sprint?.examDate || '2026-06-07'} <span aria-hidden="true">·</span> D-{dLeft}
          </p>
        </div>

        <nav className="space-y-1" aria-label="主导航">
          {NAV_ITEMS.map((it) => {
            const Icon = it.icon;
            const active = route === it.id;
            return (
              <button
                key={it.id}
                type="button"
                onMouseEnter={() =>
                  preloadTab(it.id, {
                    lessonId: curLessonId,
                    includeCompanions: true,
                    mode: 'hover',
                    state: latestStateRef.current,
                    completionMap: routeCompletionMap,
                  })
                }
                onFocus={() =>
                  preloadTab(it.id, {
                    lessonId: curLessonId,
                    includeCompanions: true,
                    mode: 'hover',
                    state: latestStateRef.current,
                    completionMap: routeCompletionMap,
                  })
                }
                onClick={() => switchRoute(it.id)}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-500'}`} />
                <span className="truncate">{it.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setCalibrationOpen(true)}
          className="w-full flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600 shrink-0" />
          <span>{state.calibration?.calibrated ? '重校摸底基线' : '60 秒摸底校准'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPaletteQuery('');
            setPaletteOpen(true);
          }}
          className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-slate-500" />
            <span>全局检索</span>
          </span>
          <span className="font-mono-num text-[11px] text-slate-400">Ctrl+K</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen">
        {SidebarNav}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/40 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <div className="w-64 bg-white h-full shadow-xl border-r border-slate-200">
            <div className="flex justify-end p-2 border-b border-slate-100">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="关闭导航"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {SidebarNav}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: 3 zones */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 sm:gap-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="打开导航"
                className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                  {activeMeta.title}
                </h1>
              </div>
            </div>

            <div className="hidden md:block text-xs text-slate-500 truncate">
              {activeMeta.sub}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCaptureOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>快录错题</span>
              </button>
            </div>
          </div>
        </header>

        {/* Tiered Banner */}
        {banner && (
          <div
            role="status"
            className={`border-b px-4 sm:px-6 py-2.5 text-xs font-medium ${
              banner.tone === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-900'
                : banner.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-blue-200 bg-blue-50 text-blue-900'
            }`}
          >
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {banner.tone === 'error' ? (
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                ) : banner.tone === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Info className="h-4 w-4 text-blue-600 shrink-0" />
                )}
                <span>{banner.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setBanner(null)}
                aria-label="关闭通知"
                className="rounded p-1 hover:bg-black/5 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
          {isTabPending && (
            <div className="text-xs text-slate-500">正在切换视图…</div>
          )}

          {/* Contextual Sub-Tab Strip */}
          {route === 'learn' && (
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'lesson', label: '三段精讲' },
                  { id: 'tree', label: '知识拓扑图' },
                  { id: 'diag', label: '诊断、孪生与教材' },
                  { id: 'principles', label: '第一性原理模型' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLearnSub(t.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    learnSub === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {route === 'practice' && (
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'real', label: '真题与模考' },
                  { id: 'genes', label: '母题变式与阅卷' },
                  { id: 'solver', label: '可验证学科推理' },
                  { id: 'trend', label: '表达升格与考情' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPracticeSub(t.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    practiceSub === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {route === 'review' && (
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'cards', label: '记忆卡片调度' },
                  { id: 'mistakes', label: '错题四档复习' },
                  { id: 'immunity', label: '错因免疫因果树' },
                  { id: 'kc', label: 'KC 图谱与遥测' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setReviewSub(t.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    reviewSub === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {route === 'exam' && (
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'strategy', label: '考场分钟策略' },
                  { id: 'sim', label: '限时套题训练' },
                  { id: 'plan', label: '分数推演与方案' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setExamSub(t.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    examSub === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {/* Active Route Views */}
          {route === 'today' && (
            <TodayView
              state={state}
              today={today}
              onToggleTask={handleToggleTask}
              onLogPomo={handleLogPomo}
              onOpenLesson={handleOpenLesson}
              onOpenSyllabus={handleOpenSyllabus}
              onOpenTwin={handleOpenTwin}
              onNavigate={handleSmartNavigate}
              onSetMood={handleSetMood}
              onUpdateEnergyCheckIn={handleUpdateEnergyCheckIn}
              onLogFlowSession={handleLogFlowSession}
              onLogAnxietyIntervention={handleLogAnxietyIntervention}
              onSubmitRoiCalibration={handleSubmitRoiCalibration}
              onOpenCalibration={() => setCalibrationOpen(true)}
            />
          )}

          {route === 'learn' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              {learnSub === 'lesson' && (
                <TeachView
                  state={state}
                  curId={curLessonId}
                  onSelectLesson={setCurLessonId}
                  onToggleLessonDone={handleToggleLessonDone}
                  onAnswerQuiz={handleAnswerLessonQuiz}
                  onSaveRecallScore={handleSaveRecallScore}
                  onSaveOralExplain30={handleSaveOralExplain30}
                  onTogglePoint={handleTogglePoint}
                  onOpenRealExam={handleOpenRealExam}
                  onOpenSyllabus={handleOpenSyllabus}
                  onOpenPrinciples={() => setLearnSub('principles')}
                  onNavigate={handleSmartNavigate}
                />
              )}
              {learnSub === 'tree' && (
                <TeachView
                  state={state}
                  curId={curLessonId}
                  initialTreeOnly
                  onSelectLesson={(id) => {
                    setCurLessonId(id);
                    setLearnSub('lesson');
                  }}
                  onToggleLessonDone={handleToggleLessonDone}
                  onAnswerQuiz={handleAnswerLessonQuiz}
                  onSaveRecallScore={handleSaveRecallScore}
                  onSaveOralExplain30={handleSaveOralExplain30}
                  onTogglePoint={handleTogglePoint}
                  onOpenRealExam={handleOpenRealExam}
                  onOpenSyllabus={handleOpenSyllabus}
                  onOpenPrinciples={() => setLearnSub('principles')}
                  onNavigate={handleSmartNavigate}
                />
              )}
              {learnSub === 'diag' && (
                <DiagSyllabusView
                  state={state}
                  navTarget={diagNavTarget}
                  onClearNavTarget={() => setDiagNavTarget(null)}
                  onUpdateScores={handleUpdateScores}
                  onTogglePoint={handleTogglePoint}
                  onSetPointMastery={handleSetPointMastery}
                  onOpenLesson={handleOpenLesson}
                  onResolveTwinAlert={handleResolveTwinAlert}
                  onUpdateEngineConfig={handleUpdateEngineConfig}
                  onSubmitRoiCalibration={handleSubmitRoiCalibration}
                />
              )}
              {learnSub === 'principles' && (
                <FirstPrinciplesView
                  state={state}
                  onOpenLesson={handleOpenLesson}
                  onOpenGenes={handleOpenGenes}
                />
              )}
            </Suspense>
          )}

          {route === 'practice' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              {practiceSub === 'real' && (
                <RealDrillView
                  state={state}
                  navTarget={realNavTarget}
                  onAnswerDrill={handleAnswerDrill}
                  onAnswerRealMcq={handleAnswerRealMcq}
                  onOpenLesson={handleOpenLesson}
                  onLogMistake={logMistake}
                />
              )}
              {practiceSub === 'genes' && (
                <GeneWorkbenchView
                  state={state}
                  initialGeneId={geneTargetId}
                  onOpenLesson={handleOpenLesson}
                  onOpenRealExam={handleOpenRealExam}
                  onLogMistake={logMistake}
                  onRecordRubricLoss={handleRecordRubricLoss}
                />
              )}
              {practiceSub === 'solver' && (
                <VerifiableSolverView
                  onOpenLesson={handleOpenLesson}
                  onLogMistake={logMistake}
                />
              )}
              {practiceSub === 'trend' && (
                <ExpressionTrendView
                  state={state}
                  initialSubTab="trend"
                  onSaveMaterialSnippet={handleSaveMaterialSnippet}
                  onPinToRoi={handlePinToRoi}
                  onUpdateTrendFeedback={handleUpdateTrendFeedback}
                  onOpenGenes={handleOpenGenes}
                  onOpenLesson={handleOpenLesson}
                />
              )}
            </Suspense>
          )}

          {route === 'review' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              {(reviewSub === 'cards' || reviewSub === 'mistakes' || reviewSub === 'immunity') && (
                <CardsMistakesView
                  state={state}
                  activeSubTab={reviewSub}
                  onChangeSubTab={(s) => setReviewSub(s)}
                  onGradeCard={handleGradeCard}
                  onReviewMistake={handleReviewMistake}
                  onDeleteMistake={handleDeleteMistake}
                  onOpenLesson={handleOpenLesson}
                  onRecordImmunityCheck={handleRecordImmunityCheck}
                  onReassignMistakeCausalRoot={handleReassignMistakeCausalRoot}
                />
              )}
              {reviewSub === 'kc' && (
                <ReviewLayerView
                  state={state}
                  onOpenLesson={handleOpenLesson}
                  onOpenGenes={handleOpenGenes}
                  onOpenRealExam={handleOpenRealExam}
                  onUpdateEngineConfig={handleUpdateEngineConfig}
                />
              )}
            </Suspense>
          )}

          {route === 'exam' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              {examSub === 'strategy' && (
                <ExamStrategyView
                  state={state}
                  onToggleStrategyChecklist={handleToggleStrategyChecklist}
                  onNavigate={handleSmartNavigate}
                />
              )}
              {examSub === 'sim' && (
                <FullExamSimView
                  state={state}
                  onSaveSimulationRecord={handleSaveSimulationRecord}
                  onOpenTwin={() => handleOpenTwin()}
                  onOpenImmunity={() => {
                    setReviewSub('immunity');
                    switchRoute('review');
                  }}
                />
              )}
              {examSub === 'plan' && (
                <ScorePlanView
                  state={state}
                  onAddExam={handleAddExam}
                  onOpenLesson={handleOpenLesson}
                />
              )}
            </Suspense>
          )}

          {route === 'settings' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              <SettingsView
                state={state}
                activeSubTab={settingsSub}
                onChangeSubTab={setSettingsSub}
                onUpdateScores={handleUpdateScores}
                onUpdateSprint={handleUpdateSprint}
                onOpenCalibration={() => setCalibrationOpen(true)}
                onExport={handleExport}
                onApplyImport={applyImportedState}
                onRestoreSnapshot={restoreFromSnapshot}
                onCreateSnapshot={() => createManualSnapshot('manual')}
                onConfirmReset={confirmSafeReset}
                onNotify={setBanner}
              />
            </Suspense>
          )}
        </main>
      </div>

      {/* Global Dialogs */}
      <CalibrationFlow
        open={calibrationOpen}
        state={state}
        onClose={() => setCalibrationOpen(false)}
        onApplyCalibration={handleApplyCalibration}
      />

      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            initialQuery={paletteQuery}
            wrongs={state.wrongs}
            onClose={() => setPaletteOpen(false)}
            onNavigateTab={handleSmartNavigate}
            onNavigateSearchHit={handleNavigateSearchHit}
            onOpenCapture={() => setCaptureOpen(true)}
          />
        </Suspense>
      )}

      {captureOpen && (
        <Suspense fallback={null}>
          <QuickCaptureModal
            open={captureOpen}
            onClose={() => setCaptureOpen(false)}
            onSaveMistake={logMistake}
            onSearchInPalette={(q) => {
              setPaletteQuery(q);
              setPaletteOpen(true);
            }}
            onOpenSolver={() => {
              setPracticeSub('solver');
              switchRoute('practice');
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
