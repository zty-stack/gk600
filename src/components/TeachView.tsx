import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Eye,
  EyeOff,
  GitBranch,
  Layers,
  Lightbulb,
  Loader2,
  Network,
  Send,
  Sparkles,
  Target,
  AlertTriangle,
} from 'lucide-react';
import {
  CHAINS,
  CROSS_LINKS,
  LESSONS,
  LESSON_MAP,
  LESSON_VISUAL_MAP,
  MASTERY_750_LESSON_IDS,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  getLessonChapters,
  getLessonConnections,
} from '../data/curriculum';
import { getLessonDeepGuide } from '../data/lessonEnrichment';
import {
  Lesson,
  RealExamItem,
  SichuanDrillItem,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { LessonVisual } from './InteractiveVisuals';
import { KnowledgeTopologyTree } from './KnowledgeTopologyTree';
import { SubjectPriorityPanel } from './SubjectPriorityPanel';
import { TopologyErrorBoundary } from './TopologyErrorBoundary';
import {
  LeafVisualPlaceholderCard,
  LessonDiagramThumb,
  MicroSlotBadge,
} from './SubjectDiagrams';
import {
  SCIENCE_ATOMIC_TOPOLOGY_JSON,
  getLessonDeepBranches,
  getScienceJsonExpansionStats,
  getSubjectTopologyStats,
} from '../data/deepTopology';
import { getDistilledLessonMethod } from '../data/eliteSchoolResources';
import {
  DeepConnectResult,
  RecallCheckResult,
  TutorMessage,
  analyzeDeepConnection,
  askTutor,
  checkActiveRecall,
} from '../services/aiService';

interface TeachViewProps {
  state: WorkbenchState;
  curLessonId: string | null;
  onSelectLesson: (id: string | null) => void;
  onToggleLessonDone: (id: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onAnswerQuiz: (lesson: Lesson, quizIdx: number, pickedIdx: number) => void;
  onAnswerDrill: (item: SichuanDrillItem, pickedIdx: number) => void;
  onAnswerRealMcq: (item: RealExamItem, year: number, picked: number | number[]) => void;
  onSaveRecallScore: (lessonId: string, score: number, verdict: string) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onOpenSyllabus?: (subj: SubjectKey) => void;
}

function renderBoldText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const TeachView: React.FC<TeachViewProps> = ({
  state,
  curLessonId,
  onSelectLesson,
  onToggleLessonDone,
  onTogglePoint,
  onAnswerQuiz,
  onAnswerDrill,
  onAnswerRealMcq,
  onSaveRecallScore,
  onOpenRealExam,
  onOpenSyllabus,
}) => {
  const curLesson = curLessonId ? LESSON_MAP[curLessonId] || null : null;
  const [tocSubj, setTocSubj] = useState<SubjectKey>(curLesson?.chain || 'phy');
  const [focusTreeLessonId, setFocusTreeLessonId] = useState<string | null>(null);
  const [openHookTip, setOpenHookTip] = useState(false);
  const [openExamples, setOpenExamples] = useState<Record<number, boolean>>({});
  const [stepRevealCount, setStepRevealCount] = useState<Record<number, number>>({});
  const [blindEmbeddedExam, setBlindEmbeddedExam] = useState<boolean>(true);
  const [activeCrossIdx, setActiveCrossIdx] = useState<number | null>(0);
  const [multiDraft, setMultiDraft] = useState<Record<string, number[]>>({});

  // Deep Connection AI Analyzer state
  const [deepLoading, setDeepLoading] = useState(false);
  const [deepError, setDeepError] = useState<string | null>(null);
  const [deepResults, setDeepResults] = useState<Record<string, DeepConnectResult>>({});

  // AI Active Recall Grader state
  const [recallText, setRecallText] = useState('');
  const [recallLoading, setRecallLoading] = useState(false);
  const [recallError, setRecallError] = useState<string | null>(null);
  const [recallResult, setRecallResult] = useState<RecallCheckResult | null>(null);

  // AI Socratic Tutor state
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorInput, setTutorInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [tutorHistory, setTutorHistory] = useState<TutorMessage[]>([]);

  const [activeTopologyBranchIdx, setActiveTopologyBranchIdx] = useState<number>(0);
  const [showAllTopologyBranches, setShowAllTopologyBranches] = useState<boolean>(false);
  const [mobileTocOpen, setMobileTocOpen] = useState<boolean>(false);
  const [eliteDigestChecks, setEliteDigestChecks] = useState<Record<string, boolean>>({});

  const handleOpenLesson = (id: string | null) => {
    setOpenHookTip(false);
    setOpenExamples({});
    setStepRevealCount({});
    setActiveTopologyBranchIdx(0);
    setShowAllTopologyBranches(false);
    setRecallText('');
    setRecallResult(null);
    setRecallError(null);
    setTutorHistory([]);
    setTutorError(null);
    setDeepError(null);
    if (id && LESSON_MAP[id]) {
      setTocSubj(LESSON_MAP[id].chain);
    }
    onSelectLesson(id);
  };

  const lessonsInSubj = useMemo(
    () => LESSONS.filter((l) => l.chain === tocSubj),
    [tocSubj]
  );

  const connections = useMemo(
    () => (curLesson ? getLessonConnections(curLesson.id, state.injectedExams) : null),
    [curLesson, state.injectedExams]
  );

  const mappedChapterInfos = useMemo(
    () => (curLesson ? getLessonChapters(curLesson.id) : []),
    [curLesson]
  );

  const linkedChapters = useMemo(
    () => mappedChapterInfos.map((m) => m.chapter),
    [mappedChapterInfos]
  );

  const deepGuide = useMemo(
    () => (curLesson ? getLessonDeepGuide(curLesson.id, curLesson.chain) : null),
    [curLesson]
  );

  const curLessonBranches = useMemo(
    () => (curLesson ? getLessonDeepBranches(curLesson) : []),
    [curLesson]
  );

  const topWeakTraps = useMemo(() => {
    const entries = Object.entries(state.trapStat).sort((a, b) => b[1] - a[1]);
    return entries.slice(0, 3).map(([k, v]) => `${k}(${v}次)`).join('、');
  }, [state.trapStat]);

  const lessonSummaryText = useMemo(() => {
    if (!curLesson) return '';
    const keys = curLesson.blocks
      .filter((b) => b.t === 'key' || b.t === 'warn' || b.t === 'h')
      .map((b) => ('x' in b ? b.x : ''))
      .join('\n');
    return `${keys}\n钉死一句话：\n${curLesson.nail || ''}`;
  }, [curLesson]);

  // Internal logic spine extracted from lesson blocks
  const internalSpine = useMemo(() => {
    if (!curLesson) return [];
    return curLesson.blocks
      .filter((b) => b.t === 'h' || b.t === 'key')
      .slice(0, 6)
      .map((b) => ({
        kind: b.t === 'h' ? '阶段' : '结论',
        text: ('x' in b ? b.x : '').replace(/\*\*/g, ''),
      }));
  }, [curLesson]);

  const handleAnalyzeDeep = async () => {
    if (!curLesson || !connections) return;
    setDeepLoading(true);
    setDeepError(null);
    try {
      const textbookStr = linkedChapters.map((c) => c.book).join('；') || SUBJECTS[curLesson.chain].note;
      const linkedTitlesStr = [
        ...connections.incoming.map((x) => `前置：第${x.lesson.no}讲 ${x.lesson.title}（${x.why}）`),
        ...connections.outgoing.map((x) => `延伸：第${x.lesson.no}讲 ${x.lesson.title}（${x.why}）`),
        ...connections.crossLinks.map((c) => `跨科桥：${c.concept} - ${c.principle}`),
      ].join('\n');

      const res = await analyzeDeepConnection({
        lessonTitle: `第 ${curLesson.no} 讲 · ${curLesson.title}`,
        subjectName: SUBJECTS[curLesson.chain].name,
        textbook: textbookStr,
        blocksSummary: lessonSummaryText,
        linkedTitles: linkedTitlesStr || '本讲为核心基石模块',
        targetFocus: '第一性原理、内部因果链与跨学科同构迁移',
      });
      setDeepResults((p) => ({ ...p, [curLesson.id]: res }));
    } catch (err) {
      setDeepError(err instanceof Error ? err.message : '深度脉络解剖失败');
    } finally {
      setDeepLoading(false);
    }
  };

  const submitRecallCheck = async () => {
    if (!curLesson) return;
    setRecallLoading(true);
    setRecallError(null);
    try {
      const textbookStr = linkedChapters.map((c) => c.book).join('；') || SUBJECTS[curLesson.chain].note;
      const result = await checkActiveRecall({
        lessonTitle: `第 ${curLesson.no} 讲 · ${curLesson.title}`,
        subjectName: SUBJECTS[curLesson.chain].name,
        textbook: textbookStr,
        expectedPoints: lessonSummaryText,
        studentRecall: recallText,
      });
      setRecallResult(result);
      onSaveRecallScore(curLesson.id, result.scorePercent, result.verdict);
    } catch (err) {
      setRecallError(err instanceof Error ? err.message : '批改失败');
    } finally {
      setRecallLoading(false);
    }
  };

  const sendTutorMessage = async (msg: string) => {
    if (!curLesson || !msg.trim()) return;
    const trimmed = msg.trim();
    const nextHist: TutorMessage[] = [...tutorHistory, { role: 'user', text: trimmed }];
    setTutorHistory(nextHist);
    setTutorInput('');
    setTutorLoading(true);
    setTutorError(null);
    setTutorOpen(true);

    try {
      const textbookStr = linkedChapters.map((c) => c.book).join('；') || SUBJECTS[curLesson.chain].note;
      const { reply } = await askTutor({
        lessonTitle: `第 ${curLesson.no} 讲 · ${curLesson.title}`,
        lessonSub: curLesson.sub,
        subjectName: SUBJECTS[curLesson.chain].name,
        textbook: textbookStr,
        blocksSummary: lessonSummaryText,
        weakTraps: topWeakTraps,
        studentMessage: trimmed,
        history: tutorHistory,
      });
      setTutorHistory([...nextHist, { role: 'model', text: reply }]);
    } catch (err) {
      setTutorError(err instanceof Error ? err.message : '助教响应失败');
    } finally {
      setTutorLoading(false);
    }
  };

  const curIdx = curLesson ? LESSONS.findIndex((l) => l.id === curLesson.id) : -1;
  const prevLesson = curIdx > 0 ? LESSONS[curIdx - 1] : null;
  const nextLesson = curIdx >= 0 && curIdx < LESSONS.length - 1 ? LESSONS[curIdx + 1] : null;
  const activeDeep = curLesson ? deepResults[curLesson.id] : undefined;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left TOC Rail — ordered below Panorama Topology on mobile so graph renders immediately above the fold */}
      <aside
        className={`lg:col-span-4 xl:col-span-3 space-y-4 ${
          !curLesson ? 'order-2 lg:order-1' : 'order-1'
        }`}
      >
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3 sm:space-y-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileTocOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 lg:cursor-default cursor-pointer touch-manipulation"
            >
              <span>六科 {LESSONS.length} 讲目录</span>
              <span className="lg:hidden inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                {mobileTocOpen ? '收起' : '展开目录'}
                {mobileTocOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleOpenLesson(null);
                setMobileTocOpen(false);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0 ${
                !curLesson
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>全景拓扑</span>
            </button>
          </div>

          <div className={`${mobileTocOpen ? 'block' : 'hidden'} lg:block space-y-3 sm:space-y-4`}>
            <div className="grid grid-cols-3 gap-1.5">
              {CHAINS.map((c) => {
                const ls = LESSONS.filter((l) => l.chain === c.id);
                const done = ls.filter((l) => state.lessons[l.id]).length;
                const active = tocSubj === c.id;
                const ink = SUBJECT_INK[c.id];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setTocSubj(c.id);
                      if (ls[0]) handleOpenLesson(ls[0].id);
                    }}
                    className={`rounded-lg border px-2 py-2 text-left transition-colors cursor-pointer touch-manipulation ${
                      active
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold" style={{ color: ink }}>
                      {c.name}
                    </div>
                    <div className="font-mono-num text-[11px] text-slate-500">
                      {done}/{ls.length}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="max-h-[320px] lg:max-h-[420px] overflow-y-auto pr-1 space-y-1">
              {lessonsInSubj.map((l) => {
                const isCur = curLesson?.id === l.id;
                const isDone = !!state.lessons[l.id];
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      handleOpenLesson(l.id);
                      setMobileTocOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer touch-manipulation ${
                      isCur
                        ? 'bg-slate-900 text-white font-semibold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className={`font-mono-num text-[11px] font-semibold shrink-0 ${
                        isCur ? 'text-slate-300' : 'text-blue-700'
                      }`}
                    >
                      {l.no}
                    </span>
                    <span className="flex-1 truncate">{l.title}</span>
                    {MASTERY_750_LESSON_IDS.has(l.id) && (
                      <span
                        className={`text-[10px] font-semibold shrink-0 ${
                          isCur ? 'text-indigo-200' : 'text-indigo-700'
                        }`}
                      >
                        750进阶
                      </span>
                    )}
                    {isDone && (
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isCur ? 'text-emerald-400' : 'text-emerald-600'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`lg:col-span-8 xl:col-span-9 min-w-0 space-y-6 ${
          !curLesson ? 'order-1 lg:order-2' : 'order-2'
        }`}
      >
        {!curLesson ? (
          <KnowledgeMapPanel
            state={state}
            initialTreeLessonId={focusTreeLessonId}
            activeSubject={tocSubj}
            onChangeActiveSubject={setTocSubj}
            activeCrossIdx={activeCrossIdx}
            onSelectCross={setActiveCrossIdx}
            onSelectLesson={(id) => handleOpenLesson(id)}
            onToggleLessonDone={onToggleLessonDone}
            onTogglePoint={onTogglePoint}
            onAnswerDrill={onAnswerDrill}
            onAnswerRealMcq={onAnswerRealMcq}
            onOpenRealExam={onOpenRealExam}
            onOpenSyllabus={onOpenSyllabus}
          />
        ) : (
          <div className="space-y-6">
            {/* 4-Stage Deep Learning Navigation Rail */}
            <div className="sticky top-14 z-10 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xs px-3 py-2 shadow-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { id: 'sec-intro', label: '① 直觉与教材映射' },
                  { id: 'sec-deep', label: '② 第一性原理与考场触发词' },
                  { id: 'sec-body', label: '③ 逐层推导与错因对比' },
                  { id: 'sec-quiz', label: '④ 自测与真题盲做' },
                ].map((nav) => (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => {
                      document.getElementById(nav.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                  >
                    {nav.label}
                  </button>
                ))}
              </div>
              <span className="font-mono-num text-[11px] text-slate-500">
                第 {curLesson.no} 讲 · 预计 {curLesson.mins} 分钟
              </span>
            </div>

            {/* Lesson Header Card */}
            <div id="sec-intro" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs scroll-mt-28">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className="rounded-md px-2 py-0.5 font-mono-num font-bold"
                    style={{
                      backgroundColor: SUBJECT_BG[curLesson.chain],
                      color: SUBJECT_INK[curLesson.chain],
                    }}
                  >
                    第 {curLesson.no} 讲 · {SUBJECTS[curLesson.chain].name}
                  </span>
                  {MASTERY_750_LESSON_IDS.has(curLesson.id) && (
                    <span className="font-semibold text-indigo-700">· 600→750 满分进阶</span>
                  )}
                  <span className="text-slate-500">· 预计 {curLesson.mins} 分钟</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusTreeLessonId(curLesson.id);
                      handleOpenLesson(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <GitBranch className="h-3.5 w-3.5 text-blue-700" />
                    <span>在 D3 物理拓扑定位</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTutorOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{tutorOpen ? '收起 AI 助教' : 'AI 随堂追问助教'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLessonDone(curLesson.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      state.lessons[curLesson.id]
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{state.lessons[curLesson.id] ? '已学完打卡' : '标记学完'}</span>
                  </button>
                </div>
              </div>

              <h2 className="mt-3 text-xl sm:text-2xl font-bold text-slate-900">
                {curLesson.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{curLesson.sub}</p>

              {/* Linked Sichuan Textbook Details */}
              {mappedChapterInfos.length > 0 && (
                <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50/35 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-cyan-900 flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-cyan-700" /> 四川教材精确映射与考点掌握度打卡（{mappedChapterInfos.length} 章）
                    </div>
                    {onOpenSyllabus && (
                      <button
                        type="button"
                        onClick={() => onOpenSyllabus(curLesson.chain)}
                        className="font-semibold text-cyan-800 hover:underline cursor-pointer"
                      >
                        前往考纲清单 →
                      </button>
                    )}
                  </div>
                  {mappedChapterInfos.map(({ chapter: ch, textbook: tb }) => (
                    <div key={ch.id} className="rounded-lg border border-cyan-200/80 bg-white p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-900 font-bold">{ch.name}</span>
                        <span className="text-[11px] font-medium text-cyan-800">{ch.book}</span>
                      </div>
                      {tb?.sections?.length ? (
                        <div className="text-[11px] text-slate-600">
                          对应节次：{tb.sections.join(' ／ ')}
                        </div>
                      ) : null}
                      {tb?.labs?.length ? (
                        <div className="text-[11px] text-cyan-800 font-medium">
                          必做实验：{tb.labs.join('；')}
                        </div>
                      ) : null}
                      {tb?.hw && (
                        <div className="text-[11px] text-amber-800 font-medium">必做课后题：{tb.hw}</div>
                      )}
                      {onTogglePoint && ch.pts.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {ch.pts.map((pt, pi) => {
                            const val = state.pts[`${ch.id}:${pi}`] || 0;
                            const label = val === 2 ? '熟' : val === 1 ? '糊' : '未';
                            const cls =
                              val === 2
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : val === 1
                                ? 'border-amber-300 bg-amber-50 text-amber-800'
                                : 'border-slate-200 bg-slate-50 text-slate-700';
                            return (
                              <button
                                key={pi}
                                type="button"
                                onClick={() => onTogglePoint(ch.id, pi)}
                                className={`rounded border px-2 py-0.5 text-[11px] font-medium cursor-pointer ${cls}`}
                              >
                                [{label}] {pt}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Distilled Pedagogical Execution Card (Take Essence, Discard Dross) */}
              {(() => {
                const methodGuide = getDistilledLessonMethod(curLesson);
                return (
                  <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/35 p-4 text-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-indigo-950 flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-indigo-700" />
                        <span>备考方法论提纯 · 本讲三阶执行卡</span>
                      </div>
                      <span className="rounded bg-white border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                        {methodGuide.diagTier} · {methodGuide.bookRef}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div className="rounded-lg border border-indigo-200/80 bg-white p-3 space-y-1.5">
                        <div className="font-bold text-blue-800">思维消化三步法（学懂 → 会推 → 写对）</div>
                        <p className="text-[11px] text-slate-700 leading-relaxed">
                          <b>① 课前前置台阶：</b>{methodGuide.preStepCompensate}
                        </p>
                        <p className="text-[11px] text-slate-700 leading-relaxed">
                          <b>② 拐点独立手推：</b>{methodGuide.pauseDeriveNode}
                        </p>
                        <p className="text-[11px] text-slate-700 leading-relaxed">
                          <b>③ 课后合书消化：</b>{methodGuide.secondDigest}
                        </p>
                      </div>

                      <div className="rounded-lg border border-indigo-200/80 bg-white p-3 space-y-1.5">
                        <div className="font-bold text-cyan-900">母题拆壳建模 & 错因周清</div>
                        <p className="text-[11px] text-slate-700 leading-relaxed">{methodGuide.modelSummary}</p>
                        <p className="text-[11px] text-amber-800 leading-relaxed">
                          <b>周清铁律：</b>{methodGuide.weeklyClearRule}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {methodGuide.takeVsDiscard.map((item, idx) => (
                        <div key={idx} className="rounded-lg border border-slate-200 bg-white/95 px-2.5 py-2 space-y-1">
                          <div className="text-[11px] font-bold text-slate-900">{item.label}</div>
                          <p className="text-[11px] text-emerald-800 leading-relaxed">
                            <b>取精华：</b>{item.keep}
                          </p>
                          <p className="text-[11px] text-rose-700 leading-relaxed">
                            <b>去糟粕：</b>{item.drop}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {methodGuide.digestChecklist.map((step, idx) => {
                        const key = `${curLesson.id}:${idx}`;
                        const checked = !!eliteDigestChecks[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() =>
                              setEliteDigestChecks((prev) => ({ ...prev, [key]: !prev[key] }))
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                              checked
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <CheckCircle2 className={`h-3.5 w-3.5 ${checked ? 'text-emerald-600' : 'text-slate-300'}`} />
                            <span>{step}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Hook Question */}
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <Lightbulb className="h-4 w-4" /> 先想一个具体问题（别直接翻结论）
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900">{curLesson.hook.q}</p>
                <button
                  type="button"
                  onClick={() => setOpenHookTip((v) => !v)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                >
                  {openHookTip ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                  <span>{openHookTip ? '收起直觉提示' : '先对照一下我的直觉哪里容易骗人'}</span>
                </button>
                {openHookTip && (
                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    {curLesson.hook.tip}
                  </p>
                )}
              </div>
            </div>

            {/* Multi-Level Knowledge Topology Bench: 二级原子知识点 -> 三级应用公式点（含教材页码 + 视觉占位符） */}
            {curLessonBranches.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-cyan-700" />
                      <span>
                        本讲多级知识拓扑（{curLessonBranches.length} 个二级原子知识点 →{' '}
                        {curLessonBranches.reduce((a, b) => a + b.atoms.length, 0)} 个三级应用公式点）
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      每个叶子公式点均配齐教材页码锚点、应用法则、考场防错边界与视觉图谱占位符
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAllTopologyBranches((v) => !v)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {showAllTopologyBranches ? '切回分页浏览' : `展开全部 ${curLessonBranches.length} 组`}
                    </button>
                  </div>
                </div>

                {/* Secondary Atom Selector Tabs */}
                {!showAllTopologyBranches && (
                  <div className="flex flex-wrap gap-1.5">
                    {curLessonBranches.map((br, bi) => {
                      const active = (activeTopologyBranchIdx % curLessonBranches.length) === bi;
                      return (
                        <button
                          key={br.id}
                          type="button"
                          onClick={() => setActiveTopologyBranchIdx(bi)}
                          className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? 'border-cyan-600 bg-cyan-50 text-cyan-950 font-bold'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                          }`}
                        >
                          <span>{br.label}</span>
                          <span className="ml-1.5 font-mono-num text-[10px] opacity-75">
                            {br.textbookRef.pages} · {br.atoms.length}式
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Active Secondary Atom(s) & All Tertiary Formula Leaves */}
                <div className="space-y-4">
                  {(showAllTopologyBranches
                    ? curLessonBranches
                    : [curLessonBranches[activeTopologyBranchIdx % curLessonBranches.length]]
                  ).map((br) => (
                    <div
                      key={br.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="font-bold text-cyan-800">{br.nodeTier}</span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-slate-700">{br.textbookRef.book}</span>
                            <span className="text-slate-300">·</span>
                            <span className="font-mono-num font-bold text-blue-700">
                              {br.textbookRef.pages}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-slate-900">{br.label}</div>
                          <div className="text-[11px] text-slate-600">
                            {br.textbookRef.section} · {br.textbookRef.anchor}
                          </div>
                        </div>
                        <MicroSlotBadge visual={br.visualPlaceholder} subject={br.subjectKey} />
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                        {br.atoms.map((leaf) => {
                          const hasPt = leaf.chapId !== undefined && leaf.ptIdx !== undefined;
                          const val = hasPt ? (state.pts[`${leaf.chapId}:${leaf.ptIdx}`] || 0) : 0;
                          return (
                            <LeafVisualPlaceholderCard
                              key={leaf.id}
                              leaf={leaf}
                              masteryVal={val}
                              onToggleMastery={
                                hasPt && onTogglePoint
                                  ? () => onTogglePoint(leaf.chapId!, leaf.ptIdx!)
                                  : undefined
                              }
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Deep Lesson Enrichment Bench: First Principle + Trigger Cues + Wrong Intuition Contrast + Mutation Path */}
            {deepGuide && (
              <div id="sec-deep" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4 scroll-mt-28">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    底层第一性原理 · 考场触发动作与直觉纠偏精讲
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    把孤立口诀还原为“为什么成立 → 题干出现什么词就做什么动作 → 90% 复读生错在哪”
                  </p>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-xs sm:text-sm leading-relaxed text-slate-900">
                  <div className="text-xs font-bold text-blue-800 mb-1">本讲第一性原理</div>
                  {deepGuide.firstPrinciple}
                </div>

                {/* Trigger Cue -> Standard Exam Action Table */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-800">考场题干触发词 → 条件反射标准动作</div>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {deepGuide.triggers.map((tr, ti) => (
                      <div key={ti} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
                        <div className="font-bold text-cyan-800">题干出现：{tr.cue}</div>
                        <div className="text-slate-700 leading-relaxed">标准动作：{tr.action}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 90% Misconception vs Rigorous Truth Contrast */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-red-200 bg-red-50/50 p-3.5 space-y-1">
                    <div className="font-bold text-red-700">90% 基础薄弱直觉误区</div>
                    <p className="leading-relaxed text-slate-800">{deepGuide.contrast.wrongIntuition}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1">
                    <div className="font-bold text-emerald-800">考场严谨破局正解</div>
                    <p className="leading-relaxed text-slate-800">{deepGuide.contrast.rigorousTruth}</p>
                  </div>
                </div>

                {/* Textbook -> Gaokao Mutation Path */}
                <div className="rounded-lg border border-amber-200 bg-amber-50/40 px-3.5 py-2.5 text-xs text-slate-800">
                  <span className="font-bold text-amber-900 mr-1.5">教材母题 → 四川高考演化路径：</span>
                  {deepGuide.mutationPath}
                </div>
              </div>
            )}

            {/* Deep Knowledge Lineage & Cross-Subject Isomorphism Bench */}
            {connections && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                      <Network className="h-4 w-4 text-blue-700" /> 本讲知识基因链 · 内部脉络与跨科同构解剖台
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      不背孤立结论：看清它从哪一讲生长出来、内部怎么推、通向哪一讲以及和谁同构
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={deepLoading}
                    onClick={handleAnalyzeDeep}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                  >
                    {deepLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>{deepLoading ? 'AI 深度推演第一性原理…' : activeDeep ? '重新深挖底层脉络' : 'AI 深度解剖底层联系'}</span>
                  </button>
                </div>

                {/* 3-Column Causal Lineage: Upstream -> Core Spine -> Downstream */}
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                  {/* Upstream */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                      ① 上游根基（从哪来）
                    </div>
                    {connections.incoming.length === 0 ? (
                      <p className="text-xs text-slate-500">本讲为学科起始基石模块，直接建立原始定义与公理。</p>
                    ) : (
                      <div className="space-y-2">
                        {connections.incoming.map((inc) => (
                          <button
                            key={inc.lesson.id}
                            type="button"
                            onClick={() => handleOpenLesson(inc.lesson.id)}
                            className="w-full text-left rounded-lg border border-slate-200 bg-white p-2.5 hover:border-blue-400 transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-bold text-blue-700">
                              ← 第 {inc.lesson.no} 讲 {inc.lesson.short || inc.lesson.title}
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">{inc.why}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Internal Reasoning Spine */}
                  <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-2">
                    <div className="text-[11px] font-bold text-blue-800 uppercase tracking-wide">
                      ② 本讲内部因果骨架
                    </div>
                    <ol className="space-y-1.5">
                      {internalSpine.map((sp, i) => (
                        <li key={i} className="text-xs text-slate-700 flex items-start gap-1.5 leading-snug">
                          <span className="font-mono-num text-[11px] font-bold text-blue-700 shrink-0 mt-0.5">
                            0{i + 1}
                          </span>
                          <span className="line-clamp-2">{sp.text}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Downstream */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                      ③ 下游生长（通向哪）
                    </div>
                    {connections.outgoing.length === 0 ? (
                      <p className="text-xs text-slate-500">本讲为本模块综合收口专题，直接对接全真压轴综合题。</p>
                    ) : (
                      <div className="space-y-2">
                        {connections.outgoing.map((out) => (
                          <button
                            key={out.lesson.id}
                            type="button"
                            onClick={() => handleOpenLesson(out.lesson.id)}
                            className="w-full text-left rounded-lg border border-slate-200 bg-white p-2.5 hover:border-blue-400 transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-bold text-emerald-700">
                              → 第 {out.lesson.no} 讲 {out.lesson.short || out.lesson.title}
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">{out.why}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Deep Cross-Subject Bridges linked to this lesson */}
                {connections.crossLinks.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-amber-700" /> 本讲直连跨学科底层同构桥
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {connections.crossLinks.map((cl) => {
                        const peerId = cl.from === curLesson.id ? cl.to : cl.from;
                        const peer = LESSON_MAP[peerId];
                        return (
                          <div
                            key={cl.id}
                            className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-amber-900">{cl.concept}</span>
                              {peer && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenLesson(peer.id)}
                                  className="text-[11px] font-semibold text-blue-700 hover:underline shrink-0 cursor-pointer"
                                >
                                  跳转第 {peer.no} 讲 →
                                </button>
                              )}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-700">
                              底层元原理：{cl.principle}
                            </div>
                            <p className="text-xs leading-relaxed text-slate-700">{cl.insight}</p>
                            <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-amber-200/80 bg-white p-2.5 text-[11px]">
                              <div>
                                <span className="font-bold text-blue-700">{cl.formulaMap.leftLabel}：</span>
                                <span className="font-mono-num text-slate-800">{cl.formulaMap.leftExpr}</span>
                              </div>
                              <div>
                                <span className="font-bold text-emerald-700">{cl.formulaMap.rightLabel}：</span>
                                <span className="font-mono-num text-slate-800">{cl.formulaMap.rightExpr}</span>
                              </div>
                            </div>
                            <div className="text-[11px] leading-relaxed text-amber-900 font-medium">
                              考场迁移术：{cl.examTransfer}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {deepError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {deepError}
                  </div>
                )}

                {activeDeep && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
                    <div className="text-xs font-bold text-blue-800 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" /> AI 第一性原理与同构深度解剖报告
                    </div>
                    <div className="rounded-lg border border-blue-100 bg-white p-3 text-xs text-slate-800">
                      <span className="font-bold text-blue-700">第一性原理：</span>
                      {activeDeep.firstPrinciple}
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {activeDeep.causalChain.map((item, i) => (
                        <div key={i} className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700 space-y-1">
                          <div className="font-bold text-blue-700">
                            <span className="font-mono-num mr-1.5">Step {i + 1}</span>
                            {item.step}
                          </div>
                          <div className="text-slate-600 leading-relaxed">{item.logic}</div>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      {activeDeep.isomorphisms.map((iso, i) => (
                        <div key={i} className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
                          <div className="font-bold text-slate-900">同构学科/板块 → {iso.otherSubject}</div>
                          <div className="text-slate-700">
                            <span className="font-semibold text-emerald-700">共同数学/逻辑结构：</span>
                            {iso.sharedStructure}
                          </div>
                          <div className="text-slate-600">
                            <span className="font-semibold text-amber-700">精准迁移映射：</span>
                            {iso.mapping}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
                      考场秒杀迁移招法：{activeDeep.examKillMove}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Inline AI Socratic Tutor Drawer */}
            {tutorOpen && (
              <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-blue-800 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4" /> AI 随堂深挖与跨科同构助教
                    </h3>
                    <p className="text-xs text-slate-500">
                      已挂载本讲讲义脉络、四川对应教材与你的高频错因，直讲底层推导与跨科关联
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    '把这讲核心结论从零推导给我看，一步不要跳',
                    '这一讲的底层思维和数学/其他理科哪块知识同构？',
                    '针对本讲最阴险的 2 个考场坑点，给我举反例对比',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={tutorLoading}
                      onClick={() => sendTutorMessage(prompt)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {tutorHistory.length > 0 && (
                  <div className="max-h-[340px] overflow-y-auto space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    {tutorHistory.map((m, idx) => (
                      <div
                        key={idx}
                        className={`rounded-lg p-3 text-xs leading-relaxed whitespace-pre-wrap ${
                          m.role === 'user'
                            ? 'bg-blue-600 text-white ml-8'
                            : 'bg-white text-slate-800 border border-slate-200 mr-4'
                        }`}
                      >
                        <div className={`mb-1 text-[11px] font-bold ${m.role === 'user' ? 'text-blue-100' : 'text-blue-700'}`}>
                          {m.role === 'user' ? '你的追问' : 'AI 教研导师'}
                        </div>
                        {m.text}
                      </div>
                    ))}
                    {tutorLoading && (
                      <div className="flex items-center gap-2 text-xs text-blue-700 px-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>正在深度推导与检索跨科联系…</span>
                      </div>
                    )}
                  </div>
                )}

                {tutorError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {tutorError}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendTutorMessage(tutorInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={tutorInput}
                    onChange={(e) => setTutorInput(e.target.value)}
                    placeholder="输入不懂的推导步骤、公式前提或想对比的题目..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={tutorLoading || !tutorInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>追问</span>
                  </button>
                </form>
              </div>
            )}

            {/* Interactive Visual / Micro-Simulation if mapped for this lesson */}
            {LESSON_VISUAL_MAP[curLesson.id] && (
              <LessonVisual
                kind={LESSON_VISUAL_MAP[curLesson.id].kind}
                title={LESSON_VISUAL_MAP[curLesson.id].title}
                caption={LESSON_VISUAL_MAP[curLesson.id].cap}
              />
            )}

            {/* Lesson Body Blocks with Interactive Step-by-Step Reveal */}
            <div id="sec-body" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xs space-y-4 scroll-mt-28">
              {curLesson.blocks.map((b, idx) => {
                if (b.t === 'h') {
                  return (
                    <h3
                      key={idx}
                      className="pt-4 text-base font-bold text-slate-900 border-t border-slate-100 first:border-t-0 first:pt-0"
                    >
                      {b.x}
                    </h3>
                  );
                }
                if (b.t === 'p') {
                  return (
                    <p key={idx} className="text-sm leading-7 text-slate-700">
                      {renderBoldText(b.x)}
                    </p>
                  );
                }
                if (b.t === 'key') {
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm leading-relaxed text-slate-800"
                    >
                      <span className="mr-2 font-bold text-blue-700">核心结论</span>
                      {renderBoldText(b.x)}
                    </div>
                  );
                }
                if (b.t === 'warn') {
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-amber-200 bg-amber-50/75 px-4 py-3 text-sm leading-relaxed text-slate-800"
                    >
                      <span className="mr-2 font-bold text-amber-800">考场避坑</span>
                      {renderBoldText(b.x)}
                    </div>
                  );
                }
                if (b.t === 'back') {
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 text-sm leading-relaxed text-slate-800"
                    >
                      <span className="mr-2 font-bold text-emerald-700">回扣开篇问题</span>
                      {renderBoldText(b.x)}
                    </div>
                  );
                }
                if (b.t === 'steps') {
                  const total = b.items.length;
                  const shown = stepRevealCount[idx] ?? 1;
                  const visibleItems = b.items.slice(0, shown);
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-cyan-800">{b.title}</div>
                        <span className="font-mono-num text-[11px] text-slate-500">
                          推导步进 {Math.min(shown, total)}/{total}
                        </span>
                      </div>
                      <ol className="space-y-2">
                        {visibleItems.map((st, si) => (
                          <li key={si} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
                            <span className="font-mono-num text-xs font-bold text-blue-700 mt-1">
                              0{si + 1}
                            </span>
                            <span>{renderBoldText(st)}</span>
                          </li>
                        ))}
                      </ol>
                      {total > 1 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {shown < total ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setStepRevealCount((p) => ({
                                    ...p,
                                    [idx]: Math.min(total, (p[idx] ?? 1) + 1),
                                  }))
                                }
                                className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                              >
                                先自己想下一步，再点展开第 0{shown + 1} 步
                              </button>
                              <button
                                type="button"
                                onClick={() => setStepRevealCount((p) => ({ ...p, [idx]: total }))}
                                className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                              >
                                一键展开全部 {total} 步
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setStepRevealCount((p) => ({ ...p, [idx]: 1 }))}
                              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              折叠回第 1 步（重新自推一遍）
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                }
                if (b.t === 'ex') {
                  const isOpen = !!openExamples[idx];
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-violet-200 bg-violet-50/40 p-4 space-y-2"
                    >
                      <div className="text-xs font-bold text-violet-800">例题拆解</div>
                      <p className="text-sm leading-relaxed text-slate-900 font-medium">
                        {renderBoldText(b.q)}
                      </p>
                      <button
                        type="button"
                        onClick={() => setOpenExamples((p) => ({ ...p, [idx]: !p[idx] }))}
                        className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        {isOpen ? '收起标准解析' : '自己想完后，点开看标准推导'}
                      </button>
                      {isOpen && (
                        <div className="pt-2 border-t border-violet-200/60 space-y-2 text-sm leading-relaxed text-slate-700">
                          {b.steps && b.steps.length > 0 && (
                            <ol className="space-y-1.5">
                              {b.steps.map((st, si) => (
                                <li key={si} className="flex gap-2">
                                  <span className="font-mono-num text-xs font-bold text-violet-700 mt-0.5">
                                    ({si + 1})
                                  </span>
                                  <span>{renderBoldText(st)}</span>
                                </li>
                              ))}
                            </ol>
                          )}
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                            结论：{renderBoldText(b.ans)}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                if (b.t === 'svg') {
                  if (LESSON_VISUAL_MAP[curLesson.id]?.kind === b.k) return null;
                  return <LessonVisual key={idx} kind={b.k} caption={b.cap} />;
                }
                return null;
              })}

              {curLesson.nail && (
                <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50/60 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-cyan-800">合书前钉死这一句</div>
                  <p className="text-sm leading-relaxed font-medium text-slate-900">
                    {renderBoldText(curLesson.nail)}
                  </p>
                </div>
              )}

              {curLesson.links.length > 0 && (
                <div className="pt-2 flex flex-wrap gap-2">
                  {curLesson.links.map((lk) => {
                    const target = LESSON_MAP[lk.id];
                    if (!target) return null;
                    return (
                      <button
                        key={lk.id}
                        type="button"
                        onClick={() => handleOpenLesson(lk.id)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-blue-400 cursor-pointer"
                      >
                        <div className="font-bold text-blue-700">
                          串联 → 第 {target.no} 讲 {target.title}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">{lk.why}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3-Tier Self Quiz */}
            {curLesson.quiz.length > 0 && (
              <div id="sec-quiz" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4 scroll-mt-28">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    随堂自测（易 · 中 · 难三阶检验）
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    答错选项将自动触发错因标签并收入「错题回炉」与「错因画像」
                  </p>
                </div>

                {curLesson.quiz.map((q, qi) => {
                  const ansRecord = state.quiz[`${curLesson.id}:${qi}`];
                  const diffLabel = q.d === 1 ? '基础' : q.d === 2 ? '中档' : '进阶';
                  return (
                    <div
                      key={qi}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                    >
                      <p className="text-sm font-medium text-slate-900 leading-relaxed">
                        <span className="mr-2 font-mono-num text-xs font-bold text-blue-700">
                          Q{qi + 1} [{diffLabel}]
                        </span>
                        {q.q}
                      </p>

                      <div className="grid grid-cols-1 gap-2">
                        {q.opts.map((opt, oi) => {
                          const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                          const isPicked = ansRecord?.picked === oi;
                          const isCorrect = oi === q.a;
                          let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                          if (ansRecord) {
                            if (isCorrect) {
                              cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                            } else if (isPicked) {
                              cls = 'border-red-400 bg-red-50 text-red-900';
                            } else {
                              cls = 'border-slate-200 bg-slate-50 text-slate-400';
                            }
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={Boolean(ansRecord)}
                              onClick={() => onAnswerQuiz(curLesson, qi, oi)}
                              className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors flex items-start gap-2.5 ${cls} ${
                                ansRecord ? 'cursor-default' : 'cursor-pointer'
                              }`}
                            >
                              <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {ansRecord && (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
                          <div className="font-bold">
                            {ansRecord.ok ? (
                              <span className="text-emerald-700">回答正确</span>
                            ) : (
                              (() => {
                                const tr = q.traps?.find((item) => item.oi === ansRecord.picked);
                                return (
                                  <span className="text-red-600">
                                    已自动归入错题回炉
                                    {tr ? ` · 错因：${tr.t}（${tr.x}）` : ''}
                                  </span>
                                );
                              })()
                            )}
                          </div>
                          <p className="leading-relaxed text-slate-700">{q.why}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Embedded Lesson-Matched Sichuan Drills & Verbatim Real Exams (with Blind Mode) */}
            {connections && (connections.drills.length > 0 || connections.realItems.length > 0) && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Target className="h-4 w-4 text-orange-700" /> 本讲直通 2011–2026 真题与四川对标实战（{connections.drills.length + connections.allRealItems.length} 题）
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      学完本讲立刻用真题盲做验血，进度与「2011–2026 四川及新高考 I 卷真题库」及 D3 拓扑节点实时同步
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBlindEmbeddedExam((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        blindEmbeddedExam
                          ? 'border-amber-400 bg-amber-50 text-amber-900'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {blindEmbeddedExam ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{blindEmbeddedExam ? '盲做中' : '显示年份'}</span>
                    </button>
                    {onOpenRealExam && connections.allRealItems[0] && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenRealExam(String(connections.allRealItems[0].year), curLesson.id)
                        }
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        进全真盲做库 ({connections.allRealItems.length}) →
                      </button>
                    )}
                  </div>
                </div>

                {connections.drills.map((item) => {
                  const ans = state.drill[item.id];
                  return (
                    <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-orange-700">
                          {blindEmbeddedExam && !ans
                            ? '盲做对标特训（作答后揭晓难度与标签）'
                            : `四川对标特训 · ${item.tag}（${item.difficulty}）`}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 leading-relaxed">{item.q}</p>
                      <div className="grid grid-cols-1 gap-2">
                        {item.opts.map((opt, oi) => {
                          const letter = ['A', 'B', 'C', 'D'][oi];
                          const picked = ans?.picked === oi;
                          const correct = oi === item.a;
                          let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                          if (ans) {
                            if (correct) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                            else if (picked) cls = 'border-red-400 bg-red-50 text-red-900';
                            else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={Boolean(ans)}
                              onClick={() => onAnswerDrill(item, oi)}
                              className={`w-full rounded-lg border px-3.5 py-2 text-left text-xs flex items-start gap-2 ${cls} ${
                                ans ? 'cursor-default' : 'cursor-pointer'
                              }`}
                            >
                              <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                      {ans && (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
                          <div className={`font-bold ${ans.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                            {ans.ok ? '回答正确' : `已自动收入错题回炉（错因：${item.traps[ans.picked] || '概念混淆'}）`}
                          </div>
                          <p className="text-slate-700 leading-relaxed">{item.why}</p>
                          <p className="text-amber-800 font-medium">避坑：{item.pitfall}</p>
                        </div>
                      )}
                    </div>
                  );
                })}

                {connections.realItems.map(({ year, item }) => {
                  const recorded = state.real[item.id];
                  const answered = recorded !== undefined;
                  const isMulti = item.type === 'multi';
                  const draftArr = multiDraft[item.id] || [];
                  const correctSet = Array.isArray(item.a) ? item.a : [item.a as number];
                  const pickedSet = Array.isArray(recorded)
                    ? recorded
                    : typeof recorded === 'number'
                    ? [recorded]
                    : [];

                  return (
                    <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                      <div className="text-xs font-bold text-blue-700">
                        {blindEmbeddedExam && !answered
                          ? `盲做真题（${isMulti ? '多选' : '单选'} · 提交后揭晓年份）`
                          : `${year} 高考真题 · 第 ${item.no} 题（${isMulti ? '多选' : '单选'}）`}
                      </div>
                      <p className="text-sm font-medium text-slate-900 leading-relaxed whitespace-pre-wrap">
                        {item.q}
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {item.opts?.map((opt, oi) => {
                          const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                          let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                          if (answered) {
                            if (correctSet.includes(oi)) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                            else if (pickedSet.includes(oi)) cls = 'border-red-400 bg-red-50 text-red-900';
                            else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                          } else if (isMulti && draftArr.includes(oi)) {
                            cls = 'border-blue-600 bg-blue-50 text-blue-900 font-semibold';
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={answered}
                              onClick={() => {
                                if (isMulti) {
                                  setMultiDraft((p) => {
                                    const cur = p[item.id] || [];
                                    const next = cur.includes(oi)
                                      ? cur.filter((x) => x !== oi)
                                      : [...cur, oi].sort();
                                    return { ...p, [item.id]: next };
                                  });
                                } else {
                                  onAnswerRealMcq(item, year, oi);
                                }
                              }}
                              className={`w-full rounded-lg border px-3.5 py-2 text-left text-xs flex items-start gap-2 ${cls} ${
                                answered ? 'cursor-default' : 'cursor-pointer'
                              }`}
                            >
                              <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                      {isMulti && !answered && (
                        <button
                          type="button"
                          disabled={draftArr.length === 0}
                          onClick={() => onAnswerRealMcq(item, year, draftArr)}
                          className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                        >
                          提交多选答案
                        </button>
                      )}
                      {answered && (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
                          <div className="font-bold text-emerald-700">
                            参考答案：{correctSet.map((i) => ['A', 'B', 'C', 'D'][i]).join('')}
                          </div>
                          <p className="text-slate-700 leading-relaxed">{item.why}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* AI Active Recall White-Paper Grader */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Brain className="h-4 w-4 text-cyan-700" /> 合书白纸默写 · AI 实时批改官
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    别用眼睛骗自己“看懂了”。不看上方讲义，写出本讲的核心公式、推导步骤与易错前提条件
                  </p>
                </div>
                {state.recallScores[curLesson.id] && (
                  <span className="font-mono-num text-xs font-bold text-emerald-700">
                    历史最高：{state.recallScores[curLesson.id].score} 分
                  </span>
                )}
              </div>

              <textarea
                rows={4}
                value={recallText}
                onChange={(e) => setRecallText(e.target.value)}
                placeholder="合书默写：1）这讲的底层主线是什么？2）核心公式怎么推导、适用边界是什么？3）最容易踩的坑在哪里？"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/60 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-hidden"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={recallLoading || !recallText.trim()}
                  onClick={submitRecallCheck}
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-700 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-800 disabled:opacity-50 cursor-pointer"
                >
                  {recallLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{recallLoading ? 'AI 正在逐条比对标准要点…' : '提交 AI 批改我的白纸默写'}</span>
                </button>
              </div>

              {recallError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {recallError}
                </div>
              )}

              {recallResult && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{recallResult.verdict}</span>
                    <span className="font-mono-num text-lg font-bold text-cyan-700">
                      {recallResult.scorePercent} / 100
                    </span>
                  </div>

                  {recallResult.masteredPoints?.length > 0 && (
                    <div>
                      <div className="font-bold text-emerald-700 mb-1">已真懂记住：</div>
                      <ul className="space-y-1 text-slate-700">
                        {recallResult.masteredPoints.map((pt, i) => (
                          <li key={i}>• {pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {recallResult.missedPoints?.length > 0 && (
                    <div>
                      <div className="font-bold text-amber-800 mb-1">遗漏的核心要点 / 前提条件：</div>
                      <ul className="space-y-1 text-slate-700">
                        {recallResult.missedPoints.map((pt, i) => (
                          <li key={i}>• {pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {recallResult.misconceptionFixes?.length > 0 && (
                    <div>
                      <div className="font-bold text-red-600 mb-1 flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5" /> 模糊与错误纠偏：
                      </div>
                      <ul className="space-y-1 text-red-800">
                        {recallResult.misconceptionFixes.map((pt, i) => (
                          <li key={i}>• {pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {recallResult.followUpQuestion && (
                    <div className="rounded-lg border border-blue-200 bg-white p-3 text-slate-800">
                      <span className="font-bold text-blue-700">追命一问：</span>
                      {recallResult.followUpQuestion}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Prev/Next Navigation */}
            <div className="flex items-center justify-between gap-3">
              {prevLesson ? (
                <button
                  type="button"
                  onClick={() => handleOpenLesson(prevLesson.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>上一讲：{prevLesson.no} {prevLesson.title}</span>
                </button>
              ) : (
                <div />
              )}
              {nextLesson && (
                <button
                  type="button"
                  onClick={() => handleOpenLesson(nextLesson.id)}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <span>下一讲：{nextLesson.no} {nextLesson.title}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- 六科全景知识拓扑网与 16 条跨科同构桥 ---------- */
const NODE_POS: Record<SubjectKey, { x: number; y: number }> = {
  math: { x: 260, y: 46 },
  phy: { x: 420, y: 105 },
  chem: { x: 375, y: 208 },
  bio: { x: 145, y: 208 },
  chinese: { x: 96, y: 105 },
  english: { x: 150, y: 46 },
};

const KnowledgeMapPanel: React.FC<{
  state: WorkbenchState;
  initialTreeLessonId?: string | null;
  activeSubject: SubjectKey;
  onChangeActiveSubject: (subj: SubjectKey) => void;
  activeCrossIdx: number | null;
  onSelectCross: (idx: number | null) => void;
  onSelectLesson: (id: string) => void;
  onToggleLessonDone: (id: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onAnswerDrill: (item: SichuanDrillItem, pickedIdx: number) => void;
  onAnswerRealMcq: (item: RealExamItem, year: number, picked: number | number[]) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onOpenSyllabus?: (subj: SubjectKey) => void;
}> = ({
  state,
  initialTreeLessonId,
  activeSubject,
  onChangeActiveSubject,
  activeCrossIdx,
  onSelectCross,
  onSelectLesson,
  onToggleLessonDone,
  onTogglePoint,
  onAnswerDrill,
  onAnswerRealMcq,
  onOpenRealExam,
  onOpenSyllabus,
}) => {
  const [mapMode, setMapMode] = useState<'tree' | 'cross' | 'chain'>('tree');
  const [chainSubj, setChainSubj] = useState<SubjectKey>(activeSubject);
  const [jsonViewerOpen, setJsonViewerOpen] = useState(false);
  const [jsonSubj, setJsonSubj] = useState<'phy' | 'chem' | 'bio'>('phy');
  const [copiedJson, setCopiedJson] = useState(false);

  const scienceJsonStats = useMemo(() => getScienceJsonExpansionStats(), []);
  const allSubjectStats = useMemo(() => getSubjectTopologyStats(), []);
  const lessonsByChain = useMemo(() => {
    const map: Record<SubjectKey, Lesson[]> = {
      phy: [],
      chem: [],
      bio: [],
      math: [],
      chinese: [],
      english: [],
    };
    LESSONS.forEach((l) => {
      map[l.chain]?.push(l);
    });
    return map;
  }, []);
  const lessonBranchSummary = useMemo(() => {
    const map: Record<string, { branches: ReturnType<typeof getLessonDeepBranches>; leafCount: number }> = {};
    LESSONS.forEach((l) => {
      const branches = getLessonDeepBranches(l);
      const leafCount = branches.reduce((acc, b) => acc + b.atoms.length, 0);
      map[l.id] = { branches, leafCount };
    });
    return map;
  }, []);
  const activeJsonDoc = SCIENCE_ATOMIC_TOPOLOGY_JSON[jsonSubj];
  const activeJsonString = useMemo(
    () => (jsonViewerOpen ? JSON.stringify(activeJsonDoc, null, 2) : ''),
    [jsonViewerOpen, activeJsonDoc]
  );

  const handleCopyScienceJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(activeJsonDoc, null, 2));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly in restricted iframes
    }
  };

  const activeCross = activeCrossIdx !== null ? CROSS_LINKS[activeCrossIdx] : null;
  const activeFromSubj = activeCross ? LESSON_MAP[activeCross.from]?.chain : null;
  const activeToSubj = activeCross ? LESSON_MAP[activeCross.to]?.chain : null;

  const chainLessons = useMemo(
    () => lessonsByChain[chainSubj] || [],
    [lessonsByChain, chainSubj]
  );

  const handleTopologyScopeChange = useCallback(
    (sc: 'all' | SubjectKey) => {
      if (sc !== 'all') onChangeActiveSubject(sc);
    },
    [onChangeActiveSubject]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              六科 {LESSONS.length} 讲四层超细分知识拓扑 · 二级原子与三级公式图谱
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              0层学科枢纽 → 1层{LESSONS.length}讲（含600→750进阶{MASTERY_750_LESSON_IDS.size}讲） → 2层二级原子知识点 → 3层三级应用公式点{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono-num font-semibold text-slate-800">
                物理+{scienceJsonStats.phy.tertiaryFormulas} / 化学+{scienceJsonStats.chem.tertiaryFormulas} / 生物+{scienceJsonStats.bio.tertiaryFormulas}
              </span>{' '}
              底层公式节点
            </p>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setJsonViewerOpen((v) => !v)}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation transition-colors ${
                jsonViewerOpen
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>{jsonViewerOpen ? '收起 JSON' : '分级 JSON 结构'}</span>
            </button>
            <div className="shrink-0 inline-flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMapMode('tree')}
                className={`whitespace-nowrap rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation ${
                  mapMode === 'tree' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                D3 拓扑图
              </button>
              <button
                type="button"
                onClick={() => setMapMode('cross')}
                className={`whitespace-nowrap rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation ${
                  mapMode === 'cross' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                跨科 {CROSS_LINKS.length} 桥
              </button>
              <button
                type="button"
                onClick={() => setMapMode('chain')}
                className={`whitespace-nowrap rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation ${
                  mapMode === 'chain' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                单科因果链
              </button>
            </div>
          </div>
        </div>

        {/* Toggleable Hierarchical JSON Structure Inspector for Phy/Chem/Bio */}
        {jsonViewerOpen && (
          <div className="rounded-xl border border-indigo-200 bg-slate-50/90 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-2.5">
              <div className="space-y-0.5">
                <div className="font-bold text-slate-900">
                  理化生分级 JSON 底层原子知识库（深度 {activeJsonDoc.depthLevels} 级 · {activeJsonDoc.tierNames.join(' → ')}）
                </div>
                <div className="text-[11px] text-slate-600">
                  {activeJsonDoc.textbookEdition} · 覆盖 {scienceJsonStats[jsonSubj].lessons} 讲 /{' '}
                  {scienceJsonStats[jsonSubj].secondaryAtoms} 个二级原子 /{' '}
                  <span className="font-mono-num font-bold text-indigo-700">
                    {scienceJsonStats[jsonSubj].tertiaryFormulas}
                  </span>{' '}
                  个三级公式点（共 {scienceJsonStats[jsonSubj].totalExpandedNodes} 个扩充节点）
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['phy', 'chem', 'bio'] as const).map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => setJsonSubj(sk)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      jsonSubj === sk
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {scienceJsonStats[sk].subjectName} (+{scienceJsonStats[sk].tertiaryFormulas})
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleCopyScienceJson}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {copiedJson ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedJson ? '已复制 JSON' : '复制本学科 JSON'}</span>
                </button>
              </div>
            </div>

            <pre className="max-h-72 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono-num text-[11px] leading-relaxed text-slate-100">
              {activeJsonString.slice(0, 8000)}
              {activeJsonString.length > 8000 ? '\n  // ... 点击右上角「复制本学科 JSON」获取完整分级 JSON 结构' : ''}
            </pre>
          </div>
        )}

        {mapMode === 'tree' ? (
          <TopologyErrorBoundary onFallbackAction={() => setMapMode('tree')}>
            <KnowledgeTopologyTree
              state={state}
              initialLessonId={initialTreeLessonId}
              onSelectLesson={onSelectLesson}
              onToggleLessonDone={onToggleLessonDone}
              onTogglePoint={onTogglePoint}
              onAnswerDrill={onAnswerDrill}
              onAnswerRealMcq={onAnswerRealMcq}
              onOpenRealExam={onOpenRealExam}
              onOpenSyllabus={onOpenSyllabus}
              onScopeChange={handleTopologyScopeChange}
              onActiveSubjectChange={onChangeActiveSubject}
            />
          </TopologyErrorBoundary>
        ) : mapMode === 'cross' ? (
          <div className="space-y-4">
            {/* Visual Interactive SVG Topology Diagram */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-center">
              <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <svg viewBox="0 0 520 250" preserveAspectRatio="xMidYMid meet" className="w-full h-auto touch-manipulation">
                  {CROSS_LINKS.map((cl, idx) => {
                    const s1 = LESSON_MAP[cl.from]?.chain;
                    const s2 = LESSON_MAP[cl.to]?.chain;
                    if (!s1 || !s2) return null;
                    const p1 = NODE_POS[s1];
                    const p2 = NODE_POS[s2];
                    const isSel = activeCrossIdx === idx;
                    if (s1 === s2) {
                      return (
                        <g key={cl.id} onClick={() => onSelectCross(idx)} className="cursor-pointer">
                          <circle cx={p1.x + 26} cy={p1.y - 16} r={16} fill="none" stroke="transparent" strokeWidth={14} />
                          <circle
                            cx={p1.x + 26}
                            cy={p1.y - 16}
                            r={16}
                            fill="none"
                            stroke={isSel ? '#b45309' : '#cbd5e1'}
                            strokeWidth={isSel ? 2.5 : 1.1}
                          />
                        </g>
                      );
                    }
                    const mx = (p1.x + p2.x) / 2;
                    const my = (p1.y + p2.y) / 2 - 18;
                    return (
                      <g key={cl.id} onClick={() => onSelectCross(idx)} className="cursor-pointer">
                        <path
                          d={`M ${p1.x},${p1.y} Q ${mx},${my} ${p2.x},${p2.y}`}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={16}
                        />
                        <path
                          d={`M ${p1.x},${p1.y} Q ${mx},${my} ${p2.x},${p2.y}`}
                          fill="none"
                          stroke={isSel ? '#b45309' : '#cbd5e1'}
                          strokeWidth={isSel ? 3 : 1.2}
                          strokeOpacity={isSel ? 1 : 0.75}
                          className="transition-all"
                        />
                      </g>
                    );
                  })}

                  {(Object.keys(NODE_POS) as SubjectKey[]).map((sk) => {
                    const pos = NODE_POS[sk];
                    const highlighted = activeFromSubj === sk || activeToSubj === sk;
                    return (
                      <g key={sk}>
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={highlighted ? 24 : 20}
                          fill={highlighted ? SUBJECT_BG[sk] : '#ffffff'}
                          stroke={highlighted ? SUBJECT_INK[sk] : '#94a3b8'}
                          strokeWidth={highlighted ? 2.5 : 1.4}
                        />
                        <text
                          x={pos.x}
                          y={pos.y + 4}
                          textAnchor="middle"
                          fill={SUBJECT_INK[sk]}
                          fontSize="12"
                          fontWeight="700"
                        >
                          {SUBJECTS[sk].name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <p className="mt-1 text-center text-[11px] text-slate-500">
                  点击图中连线或右侧桥梁标签，查看两科的底层共同方程与考场迁移术
                </p>
              </div>

              {/* Bridge Selector Grid */}
              <div className="xl:col-span-7 flex flex-wrap gap-1.5">
                {CROSS_LINKS.map((cl, idx) => {
                  const on = activeCrossIdx === idx;
                  return (
                    <button
                      key={cl.id}
                      type="button"
                      onClick={() => onSelectCross(on ? null : idx)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        on
                          ? 'border-amber-500 bg-amber-50 text-amber-900 font-semibold'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      {cl.concept}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeCross && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[240px]">
                    <div className="text-xs font-bold text-amber-900">
                      跨科底层同构 · {activeCross.concept}
                    </div>
                    <div className="text-xs font-semibold text-slate-800">
                      第一性原理：{activeCross.principle}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-700">{activeCross.insight}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[activeCross.from, activeCross.to].map((lid) => {
                      const les = LESSON_MAP[lid];
                      if (!les) return null;
                      return (
                        <button
                          key={lid}
                          type="button"
                          onClick={() => onSelectLesson(lid)}
                          className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                        >
                          第 {les.no} 讲 {les.short || les.title.slice(0, 6)} →
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-amber-200/70 bg-white p-3 text-xs">
                    <div className="font-bold text-blue-700">{activeCross.formulaMap.leftLabel}</div>
                    <div className="mt-1 font-mono-num text-slate-800">{activeCross.formulaMap.leftExpr}</div>
                  </div>
                  <div className="rounded-lg border border-amber-200/70 bg-white p-3 text-xs">
                    <div className="font-bold text-emerald-700">{activeCross.formulaMap.rightLabel}</div>
                    <div className="mt-1 font-mono-num text-slate-800">{activeCross.formulaMap.rightExpr}</div>
                  </div>
                </div>

                <div className="rounded-lg border border-emerald-200 bg-white px-3.5 py-2.5 text-xs text-slate-800">
                  <span className="font-bold text-emerald-700 mr-1.5">考场迁移破题术：</span>
                  {activeCross.examTransfer}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Single-Subject Causal Lineage Mode */
          <div className="space-y-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CHAINS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setChainSubj(c.id);
                    onChangeActiveSubject(c.id);
                  }}
                  className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation ${
                    chainSubj === c.id
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {chainLessons.map((les) => {
                const conn = getLessonConnections(les.id);
                const isDone = !!state.lessons[les.id];
                const { branches, leafCount: atomCnt } = lessonBranchSummary[les.id] || {
                  branches: [],
                  leafCount: 0,
                };
                return (
                  <div
                    key={les.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectLesson(les.id)}
                        className="text-left text-sm font-bold text-slate-900 hover:text-blue-700 cursor-pointer flex items-center gap-2.5"
                      >
                        <LessonDiagramThumb lessonId={les.id} subject={les.chain} size="md" />
                        <span className="font-mono-num text-xs px-1.5 py-0.5 rounded bg-white border border-slate-200 text-blue-700">
                          {les.no}
                        </span>
                        <span>{les.title}</span>
                        {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectLesson(les.id)}
                        className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        进入精讲与图解 ({branches.length}二级原子/{atomCnt}三级公式) →
                      </button>
                    </div>
                    <p className="text-xs text-slate-600">{les.sub}</p>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {branches.map((br) => (
                        <span key={br.id} className="rounded bg-white border border-slate-200 px-2 py-0.5 text-slate-700 font-medium">
                          ❖ {br.label} · {br.textbookRef.pages} ({br.atoms.length}式)
                        </span>
                      ))}
                      {conn.outgoing.map((out) => (
                        <span key={out.lesson.id} className="rounded bg-blue-50 border border-blue-200 px-2 py-0.5 text-blue-800">
                          → 延伸第{out.lesson.no}讲：{out.why}
                        </span>
                      ))}
                      {conn.crossLinks.map((cl) => (
                        <span key={cl.id} className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-amber-800 font-medium">
                          跨科同构：{cl.concept}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Subject Knowledge Priority Recommendation List (Top 3 Core Chapters) */}
      <SubjectPriorityPanel
        state={state}
        activeSubject={activeSubject}
        onChangeSubject={onChangeActiveSubject}
        onSelectLesson={onSelectLesson}
        onTogglePoint={onTogglePoint}
        onOpenSyllabus={onOpenSyllabus}
      />

      {/* 6-Subject Directory Cards — Every Lesson Card Paired With Its Visual Diagram Thumbnail */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CHAINS.map((c) => {
          const ls = lessonsByChain[c.id] || [];
          const doneN = ls.filter((l) => state.lessons[l.id]).length;
          const ink = SUBJECT_INK[c.id];
          const subjStats = allSubjectStats[c.id];
          return (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <div className="text-sm font-bold" style={{ color: ink }}>
                    {c.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {c.sub} · {subjStats.secondaryAtoms}二级原子 / {subjStats.tertiaryFormulas}三级公式
                  </div>
                </div>
                <span className="font-mono-num text-xs font-semibold text-slate-600 shrink-0">
                  {doneN}/{ls.length} 讲
                </span>
              </div>
              <div className="space-y-1.5">
                {ls.map((l) => {
                  const isDone = !!state.lessons[l.id];
                  const isHighlighted =
                    activeCross && (activeCross.from === l.id || activeCross.to === l.id);
                  const summary = lessonBranchSummary[l.id];
                  const brLen = summary ? summary.branches.length : 0;
                  const leafCount = summary ? summary.leafCount : 0;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onSelectLesson(l.id)}
                      className={`w-full flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors cursor-pointer touch-manipulation ${
                        isHighlighted
                          ? 'border-amber-500 bg-amber-50 text-amber-950 font-semibold'
                          : isDone
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                          : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-blue-300 hover:bg-white'
                      }`}
                    >
                      <LessonDiagramThumb lessonId={l.id} subject={l.chain} size="sm" />
                      <span className="font-mono-num text-[11px] font-bold shrink-0" style={{ color: ink }}>
                        {l.no}
                      </span>
                      <span className="flex-1 truncate font-medium">{l.title}</span>
                      <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                        {brLen}原·{leafCount}式
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
