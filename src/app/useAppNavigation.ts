import { useEffect, useState, useTransition } from 'react';
import {
  ExamSubTab,
  LearnSubTab,
  PracticeSubTab,
  ReviewSubTab,
  RouteId,
  SettingsSubTab,
  resolveNavigationTarget,
} from './routes';
import {
  RouteCompletionInfo,
  preloadTab,
  recordLessonUsage,
  recordRouteUsage,
} from '../hooks/useTabPreload';
import { warmLocalSearchIndex } from '../utils/localSearchDb';
import { LocalSearchHit, SubjectKey, WorkbenchState } from '../types/workbench';

interface UseAppNavigationParams {
  stateRef: { readonly current: WorkbenchState };
  completionMap: Record<RouteId, RouteCompletionInfo>;
  setBanner: (text: string | null, tone?: 'info' | 'success' | 'error') => void;
}

export function useAppNavigation({
  stateRef,
  completionMap,
  setBanner,
}: UseAppNavigationParams) {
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

  const [modalState, setModalState] = useState({
    paletteOpen: false,
    paletteQuery: '',
    captureOpen: false,
    calibrationOpen: false,
    mobileNavOpen: false,
  });
  const [isTabPending, startTabTransition] = useTransition();

  useEffect(() => {
    warmLocalSearchIndex(stateRef.current.wrongs);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModalState((m) => ({ ...m, paletteOpen: !m.paletteOpen }));
      } else if ((e.ctrlKey || e.metaKey) && e.key === '.') {
        e.preventDefault();
        setModalState((m) => ({ ...m, captureOpen: !m.captureOpen }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stateRef]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route, learnSub, practiceSub, reviewSub, examSub, settingsSub]);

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
      state: stateRef.current,
      completionMap,
    });
    setModalState((m) => ({ ...m, mobileNavOpen: false }));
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

  return {
    route,
    learnSub,
    setLearnSub,
    practiceSub,
    setPracticeSub,
    reviewSub,
    setReviewSub,
    examSub,
    setExamSub,
    settingsSub,
    setSettingsSub,
    curLessonId,
    setCurLessonId,
    realNavTarget,
    diagNavTarget,
    setDiagNavTarget,
    geneTargetId,
    isTabPending,
    paletteOpen: modalState.paletteOpen,
    paletteQuery: modalState.paletteQuery,
    captureOpen: modalState.captureOpen,
    calibrationOpen: modalState.calibrationOpen,
    mobileNavOpen: modalState.mobileNavOpen,
    setPaletteOpen: (open: boolean) =>
      setModalState((m) => ({ ...m, paletteOpen: open })),
    openPaletteWithQuery: (q: string) =>
      setModalState((m) => ({ ...m, paletteQuery: q, paletteOpen: true })),
    setCaptureOpen: (open: boolean) =>
      setModalState((m) => ({ ...m, captureOpen: open })),
    setCalibrationOpen: (open: boolean) =>
      setModalState((m) => ({ ...m, calibrationOpen: open })),
    setMobileNavOpen: (open: boolean) =>
      setModalState((m) => ({ ...m, mobileNavOpen: open })),
    switchRoute,
    handleSmartNavigate,
    handleOpenLesson,
    handleOpenRealExam,
    handleOpenSyllabus,
    handleOpenTwin,
    handleOpenGenes,
    handleNavigateSearchHit,
  };
}
