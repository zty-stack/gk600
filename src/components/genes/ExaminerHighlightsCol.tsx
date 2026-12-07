import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import {
  GraderEvaluationResult,
  ScoringBubbleTone,
  StepGradeResult,
} from '../../types/workbench';
import { SciText } from '../../utils/sciText';

const CIRCLE_NUMS = ['①', '②', '③', '④', '⑤', '⑥'];

function getBubbleClasses(
  tone: ScoringBubbleTone,
  active: boolean,
  hasText: boolean
): string {
  if (!hasText) {
    return active
      ? 'border-[#26231F] bg-[#F8F6F1] text-[#26231F] ring-2 ring-[#26231F]/15'
      : 'border-[#E2DDD4] bg-white text-[#5C564E] hover:border-[#9E978D]';
  }
  if (tone === 'green') {
    return active
      ? 'border-emerald-600 bg-emerald-100 text-emerald-950 ring-2 ring-emerald-500/25'
      : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100/80';
  }
  if (tone === 'yellow') {
    return active
      ? 'border-amber-600 bg-amber-100 text-amber-950 ring-2 ring-amber-500/25'
      : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100/80';
  }
  return active
    ? 'border-rose-600 bg-rose-100 text-rose-950 ring-2 ring-rose-500/25'
    : 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100/80';
}

interface ExaminerHighlightsColProps {
  hasText: boolean;
  evalResult: GraderEvaluationResult;
  activeBubbleResult: StepGradeResult | undefined;
  onSelectBubble: (stepId: string) => void;
  onApplyStepUpgrade: (stepRes: StepGradeResult) => void;
}

export const ExaminerHighlightsCol: React.FC<ExaminerHighlightsColProps> = ({
  hasText,
  evalResult,
  activeBubbleResult,
  onSelectBubble,
  onApplyStepUpgrade,
}) => (
  <div className="lg:col-span-7 rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3.5 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2DDD4]">
      <span className="text-xs font-semibold text-[#26231F]">
        答案透视与三色采分点气泡（点气泡看“为什么扣”与升格方案）
      </span>
      <div className="flex items-center gap-2 text-[11px] text-[#5C564E]">
        <span className="inline-flex items-center gap-1 text-emerald-800">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          绿·命中
        </span>
        <span className="inline-flex items-center gap-1 text-amber-800">
          <AlertTriangle className="w-3 h-3 text-amber-600" />
          黄·缺条件/不规范
        </span>
        <span className="inline-flex items-center gap-1 text-rose-800">
          <XCircle className="w-3 h-3 text-rose-600" />
          红·跳步/漏点
        </span>
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
      <div className="sm:col-span-7 rounded-md border border-[#E2DDD4] bg-white p-3 min-h-[130px]">
        <div className="text-[11px] font-semibold text-[#7C756A] mb-1.5">
          作答内容高亮（绿底 = 踩中采分元素）
        </div>
        {hasText ? (
          <div className="text-xs leading-relaxed text-[#26231F] whitespace-pre-wrap">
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
            输入或 OCR 识别作答后，答案旁将实时挂出三色采分点气泡。
          </div>
        )}
      </div>

      <div className="sm:col-span-5 space-y-1.5">
        <div className="text-[11px] font-semibold text-[#7C756A] mb-1">
          答案旁采分点气泡（点击展开诊断）
        </div>
        {evalResult.stepResults.map((res, idx) => {
          const isActive = activeBubbleResult?.step.id === res.step.id;
          const circle = CIRCLE_NUMS[idx] || `${res.step.order}.`;
          const label =
            res.step.stageLabel ||
            res.step.title.replace(/^[①②③④⑤⑥\d.\s]+/, '').slice(0, 12);

          return (
            <button
              key={res.step.id}
              type="button"
              onClick={() => onSelectBubble(res.step.id)}
              className={`w-full text-left rounded-lg border px-2.5 py-2 transition-all cursor-pointer flex items-center justify-between gap-2 ${getBubbleClasses(
                res.bubbleTone,
                isActive,
                hasText
              )}`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {!hasText ? (
                  <span className="w-3.5 h-3.5 rounded-full border border-[#9E978D] shrink-0" />
                ) : res.bubbleTone === 'green' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : res.bubbleTone === 'yellow' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold truncate">
                    {circle} {label}
                  </div>
                  <div className="text-[11px] opacity-85 truncate">
                    {hasText ? res.diagnosisLabel : '等待匹配'}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold font-mono-num shrink-0">
                {hasText
                  ? `${res.earnedPoints}/${res.step.points}分`
                  : `${res.step.points}分`}
              </span>
            </button>
          );
        })}
      </div>
    </div>

    {activeBubbleResult && (
      <div
        className={`rounded-lg border p-3 space-y-2 text-xs ${
          !hasText
            ? 'border-[#E2DDD4] bg-white'
            : activeBubbleResult.bubbleTone === 'green'
              ? 'border-emerald-300 bg-emerald-50/70'
              : activeBubbleResult.bubbleTone === 'yellow'
                ? 'border-amber-300 bg-amber-50/70'
                : 'border-rose-300 bg-rose-50/70'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-bold text-[#26231F]">
            {hasText && activeBubbleResult.bubbleTone === 'green' && (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            {hasText && activeBubbleResult.bubbleTone === 'yellow' && (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            )}
            {hasText && activeBubbleResult.bubbleTone === 'red' && (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>
              为什么扣 · 第
              {CIRCLE_NUMS[activeBubbleResult.step.order - 1] ||
                activeBubbleResult.step.order}
              步「
              {activeBubbleResult.step.stageLabel || activeBubbleResult.step.title}
              」
            </span>
            {hasText && (
              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-white/90 border border-[#E2DDD4]">
                {activeBubbleResult.diagnosisLabel}
              </span>
            )}
          </div>
          <span className="font-mono-num font-bold text-[#26231F]">
            {hasText
              ? activeBubbleResult.lostPoints > 0
                ? `得分 ${activeBubbleResult.earnedPoints}/${activeBubbleResult.step.points}（扣 -${activeBubbleResult.lostPoints}分）`
                : `得分 ${activeBubbleResult.earnedPoints}/${activeBubbleResult.step.points}（满分）`
              : `分值 ${activeBubbleResult.step.points} 分`}
          </span>
        </div>

        <p className="text-[#26231F] leading-relaxed">
          <span className="font-semibold">判分诊断：</span>
          <SciText text={activeBubbleResult.whyDeducted} />
        </p>

        {activeBubbleResult.step.strictRule && (
          <p className="text-[11px] text-rose-800 bg-white/80 rounded border border-rose-200/80 px-2.5 py-1.5">
            <span className="font-semibold">阅卷红线：</span>
            <SciText text={activeBubbleResult.step.strictRule} />
          </p>
        )}

        <div className="rounded-md border border-[#E2DDD4] bg-white p-2.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#1D4ED8] inline-flex items-center gap-1">
              <Wand2 className="w-3.5 h-3.5" />
              标答升格建议
            </span>
            {hasText && activeBubbleResult.diagnosis !== 'hit' && (
              <button
                type="button"
                onClick={() => onApplyStepUpgrade(activeBubbleResult)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[11px] font-semibold hover:bg-[#1E40AF] cursor-pointer transition-colors"
              >
                <Sparkles className="w-3 h-3" />
                一键按升格句补写到作答区
              </button>
            )}
          </div>
          <p className="text-[11px] text-[#26231F] leading-relaxed">
            <SciText text={activeBubbleResult.upgradeSuggestion} />
          </p>
          <div className="text-[11px] text-[#5C564E] bg-[#F8F6F1] rounded px-2 py-1 border border-[#E2DDD4]">
            <span className="font-medium text-[#26231F]">标答规范句：</span>
            <SciText text={activeBubbleResult.step.standardExpression} />
          </div>
        </div>
      </div>
    )}
  </div>
);
