import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eraser,
  FileCheck2,
  RotateCcw,
  Scale,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ScoringPointStep } from '../types/workbench';
import { gradeStudentAnswer } from '../utils/rubricGrader';
import { SciText } from '../utils/sciText';

interface ExaminerGraderPanelProps {
  rubricKey: string;
  steps: ScoringPointStep[];
  sampleFlawedAnswer: string;
  sampleStandardAnswer: string;
  initialStudentAnswer?: string;
  compact?: boolean;
  onSyncSelfGrade?: (scoreStatus: 0 | 1 | 2) => void;
}

export const ExaminerGraderPanel: React.FC<ExaminerGraderPanelProps> = ({
  rubricKey,
  steps,
  sampleFlawedAnswer,
  sampleStandardAnswer,
  initialStudentAnswer = '',
  compact = false,
  onSyncSelfGrade,
}) => {
  const [studentText, setStudentText] = useState<string>(initialStudentAnswer);
  const [manualOverrides, setManualOverrides] = useState<
    Record<string, 'full' | 'partial' | 'zero'>
  >({});

  useEffect(() => {
    setStudentText(initialStudentAnswer);
    setManualOverrides({});
  }, [rubricKey, initialStudentAnswer]);

  const evalResult = useMemo(
    () => gradeStudentAnswer(studentText, steps, manualOverrides),
    [studentText, steps, manualOverrides]
  );

  const handleOverride = (
    stepId: string,
    mode: 'auto' | 'full' | 'partial' | 'zero'
  ) => {
    setManualOverrides((prev) => {
      const next = { ...prev };
      if (mode === 'auto') {
        delete next[stepId];
      } else {
        next[stepId] = mode;
      }
      return next;
    });
  };

  const hasText = studentText.trim().length > 0;
  const totalScore = Math.max(1, evalResult.totalScore);
  const earnedPct = Math.round((evalResult.earnedScore / totalScore) * 100);
  const deductedPct = Math.max(0, 100 - earnedPct);

  const suggestedSelfStatus: 0 | 1 | 2 =
    evalResult.scoreRatioPct >= 85 ? 2 : evalResult.scoreRatioPct >= 45 ? 1 : 0;

  return (
    <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 bg-[#F8F6F1] border-b border-[#E2DDD4] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-[#1D4ED8]" />
          <span className="text-xs font-semibold text-[#26231F] tracking-wide">
            阅卷人模拟 · 采分点工程与答案 Diff
          </span>
          <span className="text-[11px] text-[#5C564E] font-mono-num">
            {steps.length} 个采分点 · 满分 {evalResult.totalScore} 分
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setStudentText(sampleFlawedAnswer);
              setManualOverrides({});
            }}
            className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
          >
            填入半对踩坑答法
          </button>
          <button
            type="button"
            onClick={() => {
              setStudentText(sampleStandardAnswer);
              setManualOverrides({});
            }}
            className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            填入满分规范答法
          </button>
          <button
            type="button"
            onClick={() => {
              setStudentText('');
              setManualOverrides({});
            }}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded-md border border-[#E2DDD4] bg-[#FFFFFF] text-[#5C564E] hover:text-[#26231F] transition-colors cursor-pointer"
          >
            <Eraser className="w-3 h-3" />
            清空
          </button>
        </div>
      </div>

      <div className={compact ? 'p-3.5 space-y-3.5' : 'p-4 space-y-4'}>
        {/* Student Input */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-semibold text-[#5C564E]">
              你的考场手写式作答（按采分公式、关键机制短语与单位规范书写）
            </label>
            {Object.keys(manualOverrides).length > 0 && (
              <button
                type="button"
                onClick={() => setManualOverrides({})}
                className="inline-flex items-center gap-1 text-[11px] text-[#1D4ED8] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                恢复自动判分
              </button>
            )}
          </div>
          <textarea
            value={studentText}
            onChange={(e) => setStudentText(e.target.value)}
            rows={compact ? 3 : 4}
            placeholder="请试着完整写出原始定律方程、核心因果链、化学反应符号与单位……（也可点击右上角一键填入「半对踩坑答法」体验阅卷扣分现场）"
            className="w-full rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] px-3 py-2 text-xs text-[#26231F] leading-relaxed focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        {/* Visual Score Bar & Verdict */}
        <div className="rounded-lg border border-[#E2DDD4] bg-[#F8F6F1] p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <div className="flex items-baseline gap-2.5">
              <span className="text-xs font-semibold text-[#5C564E]">模拟阅卷得分</span>
              <span className="text-xl font-bold text-[#26231F] font-mono-num">
                {evalResult.earnedScore}
                <span className="text-xs font-normal text-[#5C564E] ml-0.5">
                  / {evalResult.totalScore} 分
                </span>
              </span>
              <span
                className={`text-xs font-semibold font-mono-num ${
                  !hasText
                    ? 'text-[#5C564E]'
                    : evalResult.deductedScore === 0
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                }`}
              >
                {hasText
                  ? evalResult.deductedScore === 0
                    ? '全对不扣分'
                    : `合计被扣 -${evalResult.deductedScore} 分`
                  : '待输入判分'}
              </span>
            </div>

            {hasText && onSyncSelfGrade && (
              <button
                type="button"
                onClick={() => onSyncSelfGrade(suggestedSelfStatus)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                按本次模拟得分同步题目成绩（
                {suggestedSelfStatus === 2
                  ? '完全掌握'
                  : suggestedSelfStatus === 1
                    ? '半对补漏'
                    : '未掌握'}
                ）
              </button>
            )}
          </div>

          {/* Stacked Score / Deduction Progress Bar */}
          <div className="h-3 w-full rounded-md overflow-hidden bg-[#E2DDD4] flex">
            {evalResult.stepResults.map((res) => {
              const stepPct = (res.step.points / totalScore) * 100;
              const earnedSubPct = (res.earnedPoints / res.step.points) * 100;
              const lostSubPct = 100 - earnedSubPct;
              return (
                <div
                  key={res.step.id}
                  style={{ width: `${stepPct}%` }}
                  className="h-full flex border-r border-white/80 last:border-r-0"
                  title={`${res.step.title}: ${res.earnedPoints}/${res.step.points} 分`}
                >
                  {earnedSubPct > 0 && (
                    <div
                      style={{ width: `${earnedSubPct}%` }}
                      className={
                        res.status === 'full' ? 'bg-emerald-600' : 'bg-amber-500'
                      }
                    />
                  )}
                  {lostSubPct > 0 && (
                    <div
                      style={{ width: `${lostSubPct}%` }}
                      className={hasText ? 'bg-rose-400/80' : 'bg-[#D8D1C5]'}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C564E]">
            <p className="text-[#26231F] font-medium">{evalResult.summaryVerdict}</p>
            <span className="font-mono-num">
              得分率 {earnedPct}% · 失分率 {hasText ? deductedPct : 0}%
            </span>
          </div>
        </div>

        {/* Student Answer vs. Standard Answer Diff Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Left: Student Highlighted Diff */}
          <div className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3 flex flex-col">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E2DDD4]">
              <span className="text-xs font-semibold text-[#26231F]">
                学生答案 Diff 透视（绿底 = 踩中采分元素）
              </span>
              <span className="text-[11px] text-[#5C564E] font-mono-num">
                命中 {evalResult.stepResults.filter((r) => r.status === 'full').length}/
                {steps.length} 步
              </span>
            </div>

            {hasText ? (
              <div className="text-xs leading-relaxed text-[#26231F] whitespace-pre-wrap flex-1">
                {evalResult.studentHighlights.map((seg, i) =>
                  seg.matched ? (
                    <mark
                      key={i}
                      className="bg-emerald-100 text-emerald-950 px-0.5 rounded border-b border-emerald-500 font-medium"
                    >
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={i} className="text-[#5C564E]">
                      {seg.text}
                    </span>
                  )
                )}
              </div>
            ) : (
              <div className="text-xs text-[#7C756A] py-6 text-center">
                输入作答后，系统将按阅卷规则高亮命中得分词并定位漏点。
              </div>
            )}

            {hasText && evalResult.triggeredDeductions.length > 0 && (
              <div className="mt-3 pt-2.5 border-t border-[#E2DDD4] space-y-1.5">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>本次触发的阅卷扣分项</span>
                </div>
                {evalResult.triggeredDeductions.map((d, idx) => (
                  <p key={idx} className="text-[11px] text-rose-800 leading-snug">
                    <SciText text={d} />
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Right: Step-by-step Standard Scoring Points Diff */}
          <div className="rounded-lg border border-[#E2DDD4] bg-[#FFFFFF] p-3 space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-[#E2DDD4]">
              <span className="text-xs font-semibold text-[#26231F]">
                标答分步采分清单（对比缺失块与人工核调）
              </span>
              <span className="text-[11px] text-[#5C564E]">按步给分 · 互不掩盖</span>
            </div>

            <div className="space-y-2">
              {evalResult.stepResults.map((res) => {
                const isOverridden = Boolean(manualOverrides[res.step.id]);
                const boxTone =
                  !hasText
                    ? 'border-[#E2DDD4] bg-[#FDFBF7]'
                    : res.status === 'full'
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : res.status === 'partial'
                        ? 'border-amber-200 bg-amber-50/50'
                        : 'border-rose-200 bg-rose-50/50';

                return (
                  <div
                    key={res.step.id}
                    className={`rounded-md border p-2.5 text-xs ${boxTone}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-1.5">
                        {res.status === 'full' && hasText ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : res.status === 'partial' && hasText ? (
                          <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-semibold text-[#26231F]">
                            {res.step.order}. <SciText text={res.step.title} />
                          </div>
                          <div className="mt-1 text-[11px] text-[#26231F] bg-white/80 border border-[#E2DDD4] rounded px-2 py-1">
                            <span className="text-[#5C564E] font-medium">标答踩分句：</span>
                            <SciText text={res.step.standardExpression} />
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-bold font-mono-num text-[#26231F]">
                          +{res.earnedPoints}
                          <span className="text-[11px] font-normal text-[#5C564E]">
                            /{res.step.points}分
                          </span>
                        </div>
                        {hasText && res.lostPoints > 0 && (
                          <div className="text-[11px] font-semibold text-rose-700 font-mono-num">
                            -{res.lostPoints}分
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Missing tokens + reason + manual override */}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="text-[#5C564E] leading-snug flex-1 min-w-[180px]">
                        {res.reason}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {(['full', 'partial', 'zero'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() =>
                              handleOverride(
                                res.step.id,
                                manualOverrides[res.step.id] === m ? 'auto' : m
                              )
                            }
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
                              manualOverrides[res.step.id] === m
                                ? 'bg-[#26231F] text-white border-[#26231F]'
                                : 'bg-white text-[#5C564E] border-[#E2DDD4] hover:border-[#9E978D]'
                            }`}
                          >
                            {m === 'full' ? (
                              <span className="inline-flex items-center gap-0.5">
                                <Check className="w-2.5 h-2.5" />给全分
                              </span>
                            ) : m === 'partial' ? (
                              '给半分'
                            ) : (
                              '扣0分'
                            )}
                          </button>
                        ))}
                        {isOverridden && (
                          <span className="text-[10px] text-[#1D4ED8] ml-0.5">已人工微调</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
