import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Info,
  Menu,
  X,
} from 'lucide-react';
import { ROUTE_META } from './app/routes';
import { useWorkbenchState } from './app/state';
import { useAppNavigation } from './app/useAppNavigation';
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
  loadSimView,
  loadSolverView,
  loadStrategyView,
  loadTrendView,
} from './hooks/useTabPreload';
import { AppSidebar } from './components/AppSidebar';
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
    handleUpdatePrivacyConfig,
    logMistake,
  } = useWorkbenchState();

  const latestStateRef = useRef(state);
  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);
  const routeCompletionMap = useMemo(() => computeRouteCompletionMap(state), [state]);

  const nav = useAppNavigation({
    stateRef: latestStateRef,
    completionMap: routeCompletionMap,
    setBanner,
  });

  const examDate = state.sprint?.examDate || '2026-06-07';
  const dLeft = Math.max(0, diffDays(today, examDate));
  const activeMeta = ROUTE_META[nav.route];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      <AppSidebar
        route={nav.route}
        examDate={examDate}
        daysLeft={dLeft}
        calibrated={Boolean(state.calibration?.calibrated)}
        curLessonId={nav.curLessonId}
        stateRef={latestStateRef}
        completionMap={routeCompletionMap}
        mobileNavOpen={nav.mobileNavOpen}
        onCloseMobileNav={() => nav.setMobileNavOpen(false)}
        onSwitchRoute={nav.switchRoute}
        onOpenCalibration={() => nav.setCalibrationOpen(true)}
        onOpenPalette={() => nav.openPaletteWithQuery('')}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 sm:gap-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => nav.setMobileNavOpen(true)}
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
                onClick={() => nav.setCaptureOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>快录错题</span>
              </button>
            </div>
          </div>
        </header>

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
          {nav.isTabPending && (
            <div className="text-xs text-slate-500">正在切换视图…</div>
          )}

          {nav.route === 'learn' && (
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
                  onClick={() => nav.setLearnSub(t.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    nav.learnSub === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {nav.route === 'practice' && (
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
                  onClick={() => nav.setPracticeSub(t.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    nav.practiceSub === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {nav.route === 'review' && (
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
                  onClick={() => nav.setReviewSub(t.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    nav.reviewSub === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {nav.route === 'exam' && (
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
                  onClick={() => nav.setExamSub(t.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    nav.examSub === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {nav.route === 'today' && (
            <TodayView
              state={state}
              today={today}
              onToggleTask={handleToggleTask}
              onLogPomo={handleLogPomo}
              onOpenLesson={nav.handleOpenLesson}
              onOpenSyllabus={nav.handleOpenSyllabus}
              onOpenTwin={nav.handleOpenTwin}
              onNavigate={nav.handleSmartNavigate}
              onSetMood={handleSetMood}
              onUpdateEnergyCheckIn={handleUpdateEnergyCheckIn}
              onLogFlowSession={handleLogFlowSession}
              onLogAnxietyIntervention={handleLogAnxietyIntervention}
              onSubmitRoiCalibration={handleSubmitRoiCalibration}
              onOpenCalibration={() => nav.setCalibrationOpen(true)}
            />
          )}

          {nav.route === 'learn' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              {nav.learnSub === 'lesson' && (
                <TeachView
                  state={state}
                  curId={nav.curLessonId}
                  onSelectLesson={nav.setCurLessonId}
                  onToggleLessonDone={handleToggleLessonDone}
                  onAnswerQuiz={handleAnswerLessonQuiz}
                  onAnswerDrill={handleAnswerDrill}
                  onAnswerRealMcq={handleAnswerRealMcq}
                  onSaveRecallScore={handleSaveRecallScore}
                  onSaveOralExplain30={handleSaveOralExplain30}
                  onTogglePoint={handleTogglePoint}
                  onOpenRealExam={nav.handleOpenRealExam}
                  onOpenSyllabus={nav.handleOpenSyllabus}
                  onOpenPrinciples={() => nav.setLearnSub('principles')}
                  onNavigate={nav.handleSmartNavigate}
                />
              )}
              {nav.learnSub === 'tree' && (
                <TeachView
                  state={state}
                  curId={nav.curLessonId}
                  initialTreeOnly
                  onSelectLesson={(id) => {
                    nav.setCurLessonId(id);
                    nav.setLearnSub('lesson');
                  }}
                  onToggleLessonDone={handleToggleLessonDone}
                  onAnswerQuiz={handleAnswerLessonQuiz}
                  onAnswerDrill={handleAnswerDrill}
                  onAnswerRealMcq={handleAnswerRealMcq}
                  onSaveRecallScore={handleSaveRecallScore}
                  onSaveOralExplain30={handleSaveOralExplain30}
                  onTogglePoint={handleTogglePoint}
                  onOpenRealExam={nav.handleOpenRealExam}
                  onOpenSyllabus={nav.handleOpenSyllabus}
                  onOpenPrinciples={() => nav.setLearnSub('principles')}
                  onNavigate={nav.handleSmartNavigate}
                />
              )}
              {nav.learnSub === 'diag' && (
                <DiagSyllabusView
                  state={state}
                  navTarget={nav.diagNavTarget}
                  onClearNavTarget={() => nav.setDiagNavTarget(null)}
                  onUpdateScores={handleUpdateScores}
                  onTogglePoint={handleTogglePoint}
                  onSetPointMastery={handleSetPointMastery}
                  onOpenLesson={nav.handleOpenLesson}
                  onResolveTwinAlert={handleResolveTwinAlert}
                  onUpdateEngineConfig={handleUpdateEngineConfig}
                  onSubmitRoiCalibration={handleSubmitRoiCalibration}
                  onOpenCalibration={() => nav.setCalibrationOpen(true)}
                />
              )}
              {nav.learnSub === 'principles' && (
                <FirstPrinciplesView
                  state={state}
                  onOpenLesson={nav.handleOpenLesson}
                  onOpenGenes={nav.handleOpenGenes}
                  onOpenSolver={() => {
                    nav.setPracticeSub('solver');
                    nav.switchRoute('practice');
                  }}
                />
              )}
            </Suspense>
          )}

          {nav.route === 'practice' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              {nav.practiceSub === 'real' && (
                <RealDrillView
                  state={state}
                  navTarget={nav.realNavTarget}
                  onAnswerDrill={handleAnswerDrill}
                  onAnswerRealMcq={handleAnswerRealMcq}
                  onOpenLesson={nav.handleOpenLesson}
                  onOpenGenes={nav.handleOpenGenes}
                  onLogMistake={logMistake}
                />
              )}
              {nav.practiceSub === 'genes' && (
                <GeneWorkbenchView
                  state={state}
                  initialGeneId={nav.geneTargetId}
                  onOpenLesson={nav.handleOpenLesson}
                  onOpenRealExam={nav.handleOpenRealExam}
                  onLogMistake={logMistake}
                  onRecordRubricLoss={handleRecordRubricLoss}
                />
              )}
              {nav.practiceSub === 'solver' && (
                <VerifiableSolverView
                  onOpenLesson={nav.handleOpenLesson}
                  onOpenGenes={nav.handleOpenGenes}
                  onOpenSyllabus={nav.handleOpenSyllabus}
                  onOpenRealExam={nav.handleOpenRealExam}
                  onLogMistake={logMistake}
                />
              )}
              {nav.practiceSub === 'trend' && (
                <ExpressionTrendView
                  state={state}
                  initialSubTab="trend"
                  onSaveMaterialSnippet={handleSaveMaterialSnippet}
                  onPinToRoi={handlePinToRoi}
                  onUpdateTrendFeedback={handleUpdateTrendFeedback}
                  onOpenGenes={nav.handleOpenGenes}
                  onOpenLesson={nav.handleOpenLesson}
                  onOpenRealExam={nav.handleOpenRealExam}
                />
              )}
            </Suspense>
          )}

          {nav.route === 'review' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              {(nav.reviewSub === 'cards' || nav.reviewSub === 'mistakes' || nav.reviewSub === 'immunity') && (
                <CardsMistakesView
                  state={state}
                  activeSubTab={nav.reviewSub}
                  onChangeSubTab={(s) => nav.setReviewSub(s)}
                  onGradeCard={handleGradeCard}
                  onReviewMistake={handleReviewMistake}
                  onDeleteMistake={handleDeleteMistake}
                  onAddManualMistake={logMistake}
                  onOpenLesson={nav.handleOpenLesson}
                  onRecordImmunityCheck={handleRecordImmunityCheck}
                  onReassignMistakeCausalRoot={handleReassignMistakeCausalRoot}
                  onOpenStrategyEngine={() => {
                    nav.setExamSub('strategy');
                    nav.switchRoute('exam');
                  }}
                />
              )}
              {nav.reviewSub === 'kc' && (
                <ReviewLayerView
                  state={state}
                  onOpenLesson={nav.handleOpenLesson}
                  onOpenGenes={nav.handleOpenGenes}
                  onOpenRealExam={nav.handleOpenRealExam}
                  onUpdateEngineConfig={handleUpdateEngineConfig}
                  onOpenRoi={() => {
                    nav.setLearnSub('diag');
                    nav.switchRoute('learn');
                  }}
                  onOpenTwin={(subj) => nav.handleOpenTwin(subj)}
                  onOpenImmunity={() => nav.setReviewSub('immunity')}
                  onReviewMistake={handleReviewMistake}
                  onSetPointMastery={handleSetPointMastery}
                />
              )}
            </Suspense>
          )}

          {nav.route === 'exam' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              {nav.examSub === 'strategy' && (
                <ExamStrategyView
                  state={state}
                  onToggleStrategyChecklist={handleToggleStrategyChecklist}
                  onNavigate={nav.handleSmartNavigate}
                />
              )}
              {nav.examSub === 'sim' && (
                <FullExamSimView
                  state={state}
                  onSaveSimulationRecord={handleSaveSimulationRecord}
                  onOpenLesson={nav.handleOpenLesson}
                  onOpenTwin={() => nav.handleOpenTwin()}
                  onOpenImmunity={() => {
                    nav.setReviewSub('immunity');
                    nav.switchRoute('review');
                  }}
                />
              )}
              {nav.examSub === 'plan' && (
                <ScorePlanView
                  state={state}
                  onAddExam={handleAddExam}
                  onOpenLesson={nav.handleOpenLesson}
                  onOpenTwin={() => nav.handleOpenTwin()}
                  onOpenStrategy={() => nav.setExamSub('strategy')}
                  onOpenCalibration={() => nav.setCalibrationOpen(true)}
                />
              )}
            </Suspense>
          )}

          {nav.route === 'settings' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              <SettingsView
                state={state}
                activeSubTab={nav.settingsSub}
                onChangeSubTab={nav.setSettingsSub}
                onUpdateScores={handleUpdateScores}
                onUpdateSprint={handleUpdateSprint}
                onUpdatePrivacyConfig={handleUpdatePrivacyConfig}
                onOpenCalibration={() => nav.setCalibrationOpen(true)}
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

      <CalibrationFlow
        open={nav.calibrationOpen}
        state={state}
        onClose={() => nav.setCalibrationOpen(false)}
        onApplyCalibration={handleApplyCalibration}
      />

      {nav.paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={nav.paletteOpen}
            initialQuery={nav.paletteQuery}
            wrongs={state.wrongs}
            onClose={() => nav.setPaletteOpen(false)}
            onNavigateTab={nav.handleSmartNavigate}
            onNavigateSearchHit={nav.handleNavigateSearchHit}
            onOpenCapture={() => nav.setCaptureOpen(true)}
          />
        </Suspense>
      )}

      {nav.captureOpen && (
        <Suspense fallback={null}>
          <QuickCaptureModal
            open={nav.captureOpen}
            onClose={() => nav.setCaptureOpen(false)}
            onSaveMistake={logMistake}
            onSearchInPalette={(q) => nav.openPaletteWithQuery(q)}
            onOpenSolver={() => {
              nav.setPracticeSub('solver');
              nav.switchRoute('practice');
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
