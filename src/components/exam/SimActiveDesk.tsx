import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  Flag,
  Info,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_BG, SUBJECT_INK } from '../../data/curriculum';
import {
  FullSimItemGrade,
  FullSimPaper,
  FullSimulationRecord,
  SubjectKey,
  WorkbenchState,
} from '../../types/workbench';
import {
  FULL_SIM_DISCLAIMER,
  gradeFullSimulationPaper,
} from '../../utils/fullExamEngine';
import { SciText } from '../../utils/sciText';
import {
  checkQuestionAnswered,
  DeskAnswersState,
  SimOmrCard,
} from './SimOmrCard';
import { SimStuckDrillModal } from './SimStuckDrillModal';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export interface MistakePayload {
  subj: SubjectKey;
  chapId?: string;
  lessonId?: string;
  source: string;
  q: string;
  myChoice?: string;
  correctChoice: string;
  why: string;
  trap: string;
}

interface SimActiveDeskProps {
  paper: FullSimPaper;
  state: WorkbenchState;
  clockSpeed: 1 | 10;
  stressTestMode: boolean;
  stuckDrillEnabled: boolean;
  onFinish: (
    result: {
      itemGrades: FullSimItemGrade[];
      record: FullSimulationRecord;
      mistakePayloads: MistakePayload[];
    }
  ) => void;
}

interface StuckDrillState {
  open: boolean;
  sec: number;
  feedback: string | null;
  triggered: number;
  passed: number;
  autoFiredQs: Record<string, boolean>;
}

export const SimActiveDesk: React.FC<SimActiveDeskProps> = ({
  paper,
  state,
  clockSpeed,
  stressTestMode,
  stuckDrillEnabled,
  onFinish,
}) => {
  const [curIdx, setCurIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(() => paper.totalMinutes * 60);
  const [answers, setAnswers] = useState<DeskAnswersState>({
    objective: {},
    open: {},
    flagged: {},
    switches: {},
  });
  const [timeByQ, setTimeByQ] = useState<Record<string, number>>({});
  const [showMaterial, setShowMaterial] = useState(true);
  const [omrFilterPending, setOmrFilterPending] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [stuckDrill, setStuckDrill] = useState<StuckDrillState>({
    open: false,
    sec: 15,
    feedback: null,
    triggered: 0,
    passed: 0,
    autoFiredQs: {},
  });

  const activeQuestion = paper.questions[curIdx] || null;

  const submitExamPaper = useCallback(() => {
    const elapsedMin = Math.max(
      1,
      Math.round((paper.totalMinutes * 60 - remainingSec) / 60)
    );
    const graded = gradeFullSimulationPaper(
      paper,
      answers.objective,
      answers.open,
      timeByQ,
      answers.switches,
      elapsedMin,
      state,
      { triggered: stuckDrill.triggered, passed: stuckDrill.passed }
    );
    onFinish(graded);
  }, [
    paper,
    remainingSec,
    answers,
    timeByQ,
    state,
    stuckDrill.triggered,
    stuckDrill.passed,
    onFinish,
  ]);

  const submitRef = useRef(submitExamPaper);
  useEffect(() => {
    submitRef.current = submitExamPaper;
  }, [submitExamPaper]);

  const autoSubmittedRef = useRef(false);

  // Countdown tick + auto-submit when hits 0
  useEffect(() => {
    const activeQId = paper.questions[curIdx]?.id;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        const next = prev - clockSpeed;
        if (next <= 0) {
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            window.setTimeout(() => submitRef.current(), 0);
          }
          return 0;
        }
        return next;
      });
      if (activeQId) {
        setTimeByQ((prev) => ({
          ...prev,
          [activeQId]: (prev[activeQId] || 0) + clockSpeed,
        }));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [paper, curIdx, clockSpeed]);

  // 15-second decision timer inside stuck-question drill
  useEffect(() => {
    if (!stuckDrill.open) return;
    const t = window.setInterval(() => {
      setStuckDrill((prev) => ({
        ...prev,
        sec: prev.sec > 0 ? prev.sec - 1 : 0,
      }));
    }, 1000);
    return () => window.clearInterval(t);
  }, [stuckDrill.open]);

  const triggerStuckQuestionDrill = useCallback(() => {
    if (!activeQuestion) return;
    setStuckDrill((prev) => ({
      ...prev,
      open: true,
      sec: 15,
      feedback: null,
      triggered: prev.triggered + 1,
      autoFiredQs: { ...prev.autoFiredQs, [activeQuestion.id]: true },
    }));
  }, [activeQuestion]);

  const activeQuestionTime = activeQuestion ? timeByQ[activeQuestion.id] || 0 : 0;

  // Check auto-trigger threshold outside effect body via derived ref-guard or timed interval
  useEffect(() => {
    if (
      !stuckDrillEnabled ||
      !stressTestMode ||
      stuckDrill.open ||
      !activeQuestion ||
      stuckDrill.triggered >= 2 ||
      stuckDrill.autoFiredQs[activeQuestion.id]
    ) {
      return;
    }
    if (activeQuestionTime >= 45) {
      const id = window.setTimeout(() => triggerStuckQuestionDrill(), 0);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [
    activeQuestionTime,
    stuckDrillEnabled,
    stressTestMode,
    stuckDrill.open,
    stuckDrill.triggered,
    stuckDrill.autoFiredQs,
    activeQuestion,
    triggerStuckQuestionDrill,
  ]);

  const handleStuckDrillChoice = (choice: 'grind' | 'protocol' | 'blind_skip') => {
    if (!activeQuestion) return;
    if (choice === 'grind') {
      setStuckDrill((prev) => ({
        ...prev,
        feedback:
          '【心态塌方警报】继续死磕将再烧掉 4 分钟并引发后面 2 道中档稳分题来不及审题！考场遇到卡壳超过止损线，必须“呼吸归零 + 写下框架/保底项 + 标 △ 撤退”。请重选正确脱敏动作。',
      }));
      return;
    }
    if (choice === 'blind_skip') {
      setStuckDrill((prev) => ({
        ...prev,
        feedback:
          '【回防漏题风险】不标 △ 直接跳过极易在最后 5 分钟忘掉回补，且主观题留白比写上原始公式少拿 2–4 分过程分！请执行标准止损协议。',
      }));
      return;
    }

    setStuckDrill((prev) => ({
      ...prev,
      passed: prev.passed + 1,
      open: false,
      feedback: null,
    }));
    setAnswers((prev) => {
      const nextFlagged = { ...prev.flagged, [activeQuestion.id]: true };
      const nextOpen = { ...prev.open };
      const nextObj = { ...prev.objective };
      if (activeQuestion.type === 'open') {
        const cur = (nextOpen[activeQuestion.id] || '').trim();
        if (cur.length === 0) {
          const cue = activeQuestion.rubricKeywords?.[0] || '基本定律与已知边界条件';
          nextOpen[activeQuestion.id] =
            `（已按止损协议先写出核心切入式/采分关键词：${cue}，标△后待余时回补）`;
        }
      } else if (!checkQuestionAnswered(prev, activeQuestion.id, activeQuestion.type)) {
        nextObj[activeQuestion.id] = activeQuestion.type === 'multi' ? [0] : 1;
      }
      return {
        ...prev,
        flagged: nextFlagged,
        open: nextOpen,
        objective: nextObj,
      };
    });
    if (curIdx < paper.questions.length - 1) {
      setCurIdx(curIdx + 1);
    }
  };

  const toggleObjectiveOption = (
    qId: string,
    qType: 'single' | 'multi',
    optIdx: number
  ) => {
    setAnswers((prev) => {
      const existing = prev.objective[qId];
      const nextSwitches = { ...prev.switches };
      let nextVal: number | number[];
      if (qType === 'single') {
        if (typeof existing === 'number' && existing !== optIdx) {
          nextSwitches[qId] = (nextSwitches[qId] || 0) + 1;
        }
        nextVal = optIdx;
      } else {
        const arr = Array.isArray(existing) ? [...existing] : [];
        const has = arr.includes(optIdx);
        if (arr.length > 0) {
          nextSwitches[qId] = (nextSwitches[qId] || 0) + 1;
        }
        nextVal = has
          ? arr.filter((x) => x !== optIdx)
          : [...arr, optIdx].sort((a, b) => a - b);
      }
      return {
        ...prev,
        switches: nextSwitches,
        objective: { ...prev.objective, [qId]: nextVal },
      };
    });
  };

  const answeredCount = useMemo(
    () =>
      paper.questions.filter((q) => checkQuestionAnswered(answers, q.id, q.type)).length,
    [paper.questions, answers]
  );

  const flaggedCount = useMemo(
    () => Object.values(answers.flagged).filter(Boolean).length,
    [answers.flagged]
  );

  const elapsedExamMin = Math.floor((paper.totalMinutes * 60 - remainingSec) / 60);

  const activeStressWarning = useMemo(() => {
    if (!stressTestMode) return null;
    if (remainingSec > 0 && remainingSec <= 8 * 60) {
      return '涂卡红线预警（最后 8 分钟）：请立即停止新攻大题！逐行核对右侧机读答题卡有无串行/漏涂。';
    }
    if (activeQuestionTime >= 90) {
      return `单题滞留预警（已耗 ${activeQuestionTime} 秒）：触发考场止损策略——先点「△ 存疑」跳过，把时间让给后面稳分题！`;
    }
    const nearCheckpoint = paper.checkpointMinutes.find(
      (cp) => Math.abs(elapsedExamMin - cp) <= 2 && elapsedExamMin >= cp
    );
    if (nearCheckpoint) {
      return `已抵达第 ${nearCheckpoint} 分钟节点检查线：核对当前模块是否已按计划推进，切勿与单题死磕。`;
    }
    return null;
  }, [stressTestMode, paper, remainingSec, activeQuestionTime, elapsedExamMin]);

  if (!activeQuestion) return null;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2 flex items-start gap-2 text-xs text-amber-950">
        <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <span>{paper.disclaimer || FULL_SIM_DISCLAIMER}</span>
      </div>

      {/* Sticky Exam Bar */}
      <div className="sticky top-14 z-10 rounded-xl border border-slate-300 bg-white p-3.5 sm:px-5 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">{paper.title}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-slate-500">
              <span>
                已作答 <b className="text-slate-900">{answeredCount}</b>/
                {paper.questions.length}
              </span>
              <span>·</span>
              <span>存疑 {flaggedCount}</span>
              <span>·</span>
              <span>检查节点：{paper.checkpointMinutes.join('m / ')}m</span>
              {clockSpeed > 1 && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900">
                  {clockSpeed}× 脱敏加压中
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={triggerStuckQuestionDrill}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
            >
              <Zap className="h-3.5 w-3.5 text-amber-700" />
              <span>触发中途卡题演练</span>
            </button>

            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono-num text-sm font-bold ${
                remainingSec <= 8 * 60
                  ? 'border-red-300 bg-red-50 text-red-800'
                  : remainingSec <= 20 * 60
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-[#F8F6F1] text-slate-900'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatCountdown(remainingSec)}</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              <span>交卷并自动批改</span>
            </button>
          </div>
        </div>

        {confirmSubmitOpen && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-amber-950">
              确认交卷？当前已完成 {answeredCount}/{paper.questions.length} 题，未答题目将计 0 分并自动同步至错题与因果免疫树。
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="rounded border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                返回检查答题卡
              </button>
              <button
                type="button"
                onClick={submitExamPaper}
                className="rounded bg-red-700 px-3.5 py-1 font-bold text-white hover:bg-red-800 cursor-pointer"
              >
                确认立即交卷
              </button>
            </div>
          </div>
        )}

        {activeStressWarning && (
          <div className="rounded-lg border border-red-200 bg-red-50/80 px-3.5 py-2 flex items-center gap-2 text-xs text-red-950 font-medium">
            <ShieldAlert className="h-4 w-4 text-red-700 shrink-0" />
            <span>{activeStressWarning}</span>
          </div>
        )}

        {stuckDrill.open && (
          <SimStuckDrillModal
            activeQuestion={activeQuestion}
            activeQuestionTime={activeQuestionTime}
            remainingQuestionsCount={Math.max(0, paper.questions.length - curIdx - 1)}
            secLeft={stuckDrill.sec}
            feedback={stuckDrill.feedback}
            onChoose={handleStuckDrillChoice}
          />
        )}
      </div>

      {/* Main Split Desk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                {activeQuestion.noLabel}
              </span>
              <span
                className="rounded px-2 py-0.5 text-xs font-bold"
                style={{
                  backgroundColor: SUBJECT_BG[activeQuestion.subj],
                  color: SUBJECT_INK[activeQuestion.subj],
                }}
              >
                {SUBJECTS[activeQuestion.subj].name}
              </span>
              <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                {activeQuestion.type === 'single'
                  ? '单选题'
                  : activeQuestion.type === 'multi'
                    ? '多选题（漏选按比例给分）'
                    : '主观大题'}
              </span>
              <span className="font-mono-num text-xs font-bold text-blue-800">
                权重 {activeQuestion.points} 分
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono-num text-[11px] text-slate-500">
                本题已用 {activeQuestionTime}s
              </span>
              <button
                type="button"
                onClick={() =>
                  setAnswers((prev) => ({
                    ...prev,
                    flagged: {
                      ...prev.flagged,
                      [activeQuestion.id]: !prev.flagged[activeQuestion.id],
                    },
                  }))
                }
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  answers.flagged[activeQuestion.id]
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                <span>
                  {answers.flagged[activeQuestion.id] ? '已标 △ 待查' : '标 △ 存疑'}
                </span>
              </button>
            </div>
          </div>

          <div className="text-[11px] text-slate-500">
            试卷出处：{activeQuestion.sourceLabel}
          </div>

          {activeQuestion.materialText && (
            <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  {activeQuestion.materialTitle || '题干背景材料'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowMaterial((v) => !v)}
                  className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  {showMaterial ? '收起材料' : '展开材料'}
                </button>
              </div>
              {showMaterial && (
                <div className="text-xs text-slate-700 leading-relaxed max-h-48 overflow-y-auto whitespace-pre-line">
                  <SciText text={activeQuestion.materialText} />
                </div>
              )}
            </div>
          )}

          <div className="text-sm text-slate-900 leading-relaxed font-medium">
            <SciText text={activeQuestion.stem} />
          </div>

          {activeQuestion.type !== 'open' && activeQuestion.opts ? (
            <div className="space-y-2.5">
              {activeQuestion.opts.map((opt, oi) => {
                const currentVal = answers.objective[activeQuestion.id];
                const selected =
                  activeQuestion.type === 'single'
                    ? currentVal === oi
                    : Array.isArray(currentVal) && currentVal.includes(oi);
                return (
                  <button
                    key={oi}
                    type="button"
                    onClick={() =>
                      toggleObjectiveOption(
                        activeQuestion.id,
                        activeQuestion.type === 'multi' ? 'multi' : 'single',
                        oi
                      )
                    }
                    className={`w-full rounded-xl border px-4 py-3 text-left text-xs sm:text-sm flex items-start gap-3 transition-colors cursor-pointer ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-[#FDFBF7] text-slate-800 hover:border-blue-400 hover:bg-white'
                    }`}
                  >
                    <span
                      className={`font-mono-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold ${
                        selected
                          ? 'bg-white text-slate-900'
                          : 'border border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {LETTERS[oi]}
                    </span>
                    <span className="leading-relaxed">
                      <SciText text={opt} />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">
                  主观题答题区（支持公式简记与分点作答）
                </span>
                <span className="font-mono-num text-[11px] text-slate-500">
                  按 {activeQuestion.rubricKeywords?.length || 0} 个采分点自动判卷
                </span>
              </div>
              <textarea
                rows={7}
                value={answers.open[activeQuestion.id] || ''}
                onChange={(e) =>
                  setAnswers((prev) => ({
                    ...prev,
                    open: { ...prev.open, [activeQuestion.id]: e.target.value },
                  }))
                }
                placeholder="请在此书写规范推导步骤、方程表达式或关键采分术语（如：(1)由牛顿第二定律得……；(2)故……）"
                className="w-full rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none leading-relaxed"
              />
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={curIdx === 0}
              onClick={() => setCurIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>上一题</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAnswers((prev) => ({
                  ...prev,
                  flagged: { ...prev.flagged, [activeQuestion.id]: true },
                }));
                if (curIdx < paper.questions.length - 1) setCurIdx(curIdx + 1);
              }}
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              止损标△并跳下一题
            </button>

            <button
              type="button"
              disabled={curIdx >= paper.questions.length - 1}
              onClick={() =>
                setCurIdx((i) => Math.min(paper.questions.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <span>下一题</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <SimOmrCard
          paper={paper}
          curIdx={curIdx}
          answers={answers}
          omrFilterPending={omrFilterPending}
          answeredCount={answeredCount}
          onToggleFilterPending={() => setOmrFilterPending((v) => !v)}
          onSelectQuestion={setCurIdx}
          onToggleObjectiveOption={toggleObjectiveOption}
        />
      </div>
    </div>
  );
};
