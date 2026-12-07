import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Crosshair,
  Play,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { SUBJECT_INK } from '../../data/meta';
import {
  ClosedLoopCalibrationResult,
  RoiMicroQuizQuestion,
  RoiTargetItem,
} from '../../utils/roiEngine';
import { SciText } from '../../utils/sciText';

export interface ActiveAttackSession {
  target: RoiTargetItem;
  phase: 'study' | 'quiz' | 'result';
  questions: RoiMicroQuizQuestion[];
  answers: Record<string, number>;
  elapsedMins: number;
  timerSec: number;
  calibrationResult?: ClosedLoopCalibrationResult;
}

interface RoiAttackSessionCardProps {
  session: ActiveAttackSession;
  nextTopTarget?: RoiTargetItem;
  allQuizAnswered: boolean;
  onClose: () => void;
  onChangeElapsedMins: (mins: number) => void;
  onSetPhase: (phase: 'study' | 'quiz' | 'result') => void;
  onPickOption: (qId: string, optIdx: number) => void;
  onSubmitQuiz: () => void;
  onStartNext: (target: RoiTargetItem) => void;
  onOpenLesson: (lessonId: string) => void;
}

export const RoiAttackSessionCard: React.FC<RoiAttackSessionCardProps> = ({
  session,
  nextTopTarget,
  allQuizAnswered,
  onClose,
  onChangeElapsedMins,
  onSetPhase,
  onPickOption,
  onSubmitQuiz,
  onStartNext,
  onOpenLesson,
}) => {
  const tierAfterCal =
    session.calibrationResult &&
    session.calibrationResult.summary.nextGainPerMin >= session.calibrationResult.summary.prevGainPerMin
      ? '优先级保持/上调'
      : '已按实测降权（防刷已会）';

  return (
    <div className="border-b border-slate-200 bg-[#F8F6F1] px-5 py-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
            <span className="font-bold text-slate-900">闭环特训</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span
              className="font-bold"
              style={{ color: SUBJECT_INK[session.target.subj] }}
            >
              {session.target.subjName}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num font-semibold text-blue-700">
              {session.target.kcId}
            </span>
            {session.target.textbookPages && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono-num text-slate-500">
                  {session.target.textbookPages}
                </span>
              </>
            )}
          </div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            <SciText
              text={`${session.target.chapName} · ${session.target.questionTypeLabel}`}
            />
          </h3>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="inline-flex items-center gap-1.5 font-mono-num text-xs text-slate-600">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            <span>
              {String(Math.floor(session.timerSec / 60)).padStart(2, '0')}:
              {String(session.timerSec % 60).padStart(2, '0')}
            </span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>关闭</span>
          </button>
        </div>
      </div>

      {session.phase === 'study' && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-500">核心攻克靶点</div>
            <p className="text-sm text-slate-800 leading-relaxed">
              <SciText text={session.target.pointText} />
            </p>
            <div className="pt-1 text-xs text-slate-500 font-mono-num">
              收益档位：{session.target.expectedGainTier || '中'}（{session.target.roiPercentileLabel || '前 50%'}） · 当前错误率估值{' '}
              {Math.round(session.target.errorRate * 100)}%（
              {session.target.errorBasis}） · 预计耗时 {session.target.costMins} 分钟
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700">本次攻克投入时长：</span>
              {[10, 15, 25, 35].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onChangeElapsedMins(mins)}
                  className={`rounded-md px-2 py-1 font-mono-num font-semibold cursor-pointer ${
                    session.elapsedMins === mins
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {mins} 分钟
                </button>
              ))}
              <div className="inline-flex items-center border border-slate-200 rounded-md bg-white overflow-hidden font-mono-num">
                <button
                  type="button"
                  onClick={() => onChangeElapsedMins(Math.max(3, session.elapsedMins - 2))}
                  className="px-2 py-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  −
                </button>
                <span className="px-2 py-1 font-bold text-slate-900">
                  {session.elapsedMins}m
                </span>
                <button
                  type="button"
                  onClick={() => onChangeElapsedMins(Math.min(90, session.elapsedMins + 2))}
                  className="px-2 py-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {session.target.lessonId && (
                <button
                  type="button"
                  onClick={() => onOpenLesson(session.target.lessonId!)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BookOpen className="h-3.5 w-3.5 text-blue-700" />
                  <span>第 {session.target.lessonNo} 讲精讲</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onSetPhase('quiz')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>
                  攻克完成，立即小测（{session.questions.length} 题）
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {session.phase === 'quiz' && (
        <div className="space-y-3">
          {session.questions.map((q, qi) => {
            const picked = session.answers[q.id];
            return (
              <div
                key={q.id}
                className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    小测第 {qi + 1}/{session.questions.length} 题 · {q.sourceLabel}
                  </span>
                  <span className="font-mono-num">
                    {typeof picked === 'number'
                      ? `已选 ${String.fromCharCode(65 + picked)}`
                      : '待作答'}
                  </span>
                </div>
                <div className="text-sm font-medium text-slate-900 leading-relaxed">
                  <SciText text={q.stem} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {q.opts.map((opt, oi) => {
                    const selected = picked === oi;
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => onPickOption(q.id, oi)}
                        className={`text-left rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50 text-blue-950 font-semibold'
                            : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span className="font-mono-num font-bold mr-1.5">
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        <SciText text={opt} />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-600 font-mono-num">
              本轮投入 {session.elapsedMins} 分钟 · 提交后自动回写 e、t、m 并重排榜单
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSetPhase('study')}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                返回靶点说明
              </button>
              <button
                type="button"
                disabled={!allQuizAnswered}
                onClick={onSubmitQuiz}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  allQuizAnswered
                    ? 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                提交小测并闭环校准 ROI
              </button>
            </div>
          </div>
        </div>
      )}

      {session.phase === 'result' && session.calibrationResult && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold text-slate-900">
              闭环实测完成：小测正确率{' '}
              <span className="font-mono-num text-blue-700">
                {session.calibrationResult.summary.quizAccuracyPct}%
              </span>
            </div>
            <span className="text-xs font-mono-num text-slate-500">
              已持久化至 {session.target.kcId} · 下方排行榜已即时重排
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-[#F8F6F1] p-3 text-xs border border-slate-200/80">
            <div>
              <div className="text-[11px] text-slate-500">错误率 e（平滑校准）</div>
              <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                {session.calibrationResult.summary.prevErrPct}% →{' '}
                <span className="text-blue-700">
                  {session.calibrationResult.summary.nextErrPct}%
                </span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">掌握耗时 t（稳态中位）</div>
              <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                {session.calibrationResult.summary.prevTimeMins}m →{' '}
                <span className="text-blue-700">
                  {session.calibrationResult.summary.nextTimeMins}m
                </span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">把握度 m</div>
              <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                {session.calibrationResult.summary.prevConfidencePct}% →{' '}
                <span className="text-emerald-700">
                  {session.calibrationResult.summary.nextConfidencePct}%
                </span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">榜单排序调节</div>
              <div className="font-semibold text-slate-800 mt-0.5">{tierAfterCal}</div>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {session.questions.map((q, qi) => {
              const picked = session.answers[q.id];
              const isOk = picked === q.correctIdx;
              return (
                <div key={q.id} className="py-2.5 space-y-1 text-xs">
                  <div className="flex items-start gap-2">
                    {isOk ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1 min-w-0">
                      <div className="font-medium text-slate-900">
                        Q{qi + 1}. <SciText text={q.stem} />
                      </div>
                      <div className="font-mono-num text-slate-600">
                        你的选择：{typeof picked === 'number' ? String.fromCharCode(65 + picked) : '未选'} ·
                        正确答案：<b className="text-emerald-700">{String.fromCharCode(65 + q.correctIdx)}</b>
                      </div>
                      <div className="text-slate-600">
                        解析：<SciText text={q.why} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {nextTopTarget && nextTopTarget.id !== session.target.id && (
              <button
                type="button"
                onClick={() => onStartNext(nextTopTarget)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                <span>开练新榜首：{nextTopTarget.questionTypeLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>返回 Top 5 榜单</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
