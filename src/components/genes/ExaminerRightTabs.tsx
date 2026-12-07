import React, { useMemo, useState } from 'react';
import { BookOpen, Check } from 'lucide-react';
import { SUBJECTS } from '../../data/curriculum';
import { getSubjectDeductionRules } from '../../data/questionGenes';
import { GraderEvaluationResult, StepGradeResult, SubjectKey } from '../../types/workbench';
import { SciText } from '../../utils/sciText';

export type ExaminerRightTab = 'rubric' | 'upgrade' | 'phrases' | 'lossmap';

const CIRCLE_NUMS = ['①', '②', '③', '④', '⑤', '⑥'];

export interface AggregatedLossMap {
  isLivePreviewOnly: boolean;
  totalEntries: number;
  buckets: {
    stageLabel: string;
    totalLost: number;
    occurrences: number;
    topDiagnosis: string;
    topReason: string;
  }[];
}

interface ExaminerRightTabsProps {
  rightTab: ExaminerRightTab;
  onChangeTab: (tab: ExaminerRightTab) => void;
  activeSubj: SubjectKey;
  activeStepsCount: number;
  evalResult: GraderEvaluationResult;
  activeBubbleResult?: StepGradeResult;
  manualOverrides: Record<string, 'full' | 'partial' | 'zero'>;
  hasText: boolean;
  sampleStandardAnswer: string;
  aggregatedLossMap: AggregatedLossMap;
  onSelectStep: (stepId: string) => void;
  onOverride: (stepId: string, mode: 'auto' | 'full' | 'partial' | 'zero') => void;
  onApplyStandardSample: (text: string) => void;
}

export const ExaminerRightTabs: React.FC<ExaminerRightTabsProps> = ({
  rightTab,
  onChangeTab,
  activeSubj,
  activeStepsCount,
  evalResult,
  activeBubbleResult,
  manualOverrides,
  hasText,
  sampleStandardAnswer,
  aggregatedLossMap,
  onSelectStep,
  onOverride,
  onApplyStandardSample,
}) => {
  const [phraseScope, setPhraseScope] = useState<'current' | SubjectKey>('current');

  const subjectRules = useMemo(() => {
    const targetSubj = phraseScope === 'current' ? activeSubj : phraseScope;
    return getSubjectDeductionRules(targetSubj);
  }, [phraseScope, activeSubj]);

  return (
    <div className="lg:col-span-5 rounded-lg border border-[#E2DDD4] bg-[#FFFFFF] p-3 space-y-2.5">
      <div className="flex items-center gap-1 bg-[#F8F6F1] p-1 rounded-md border border-[#E2DDD4]">
        <button
          type="button"
          onClick={() => onChangeTab('rubric')}
          className={`flex-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            rightTab === 'rubric'
              ? 'bg-[#26231F] text-white'
              : 'text-[#5C564E] hover:text-[#26231F]'
          }`}
        >
          采分清单 ({activeStepsCount})
        </button>
        <button
          type="button"
          onClick={() => onChangeTab('upgrade')}
          className={`flex-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            rightTab === 'upgrade'
              ? 'bg-[#26231F] text-white'
              : 'text-[#5C564E] hover:text-[#26231F]'
          }`}
        >
          标答升格 ({evalResult.upgradeSuggestions.length})
        </button>
        <button
          type="button"
          onClick={() => onChangeTab('phrases')}
          className={`flex-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            rightTab === 'phrases'
              ? 'bg-[#26231F] text-white'
              : 'text-[#5C564E] hover:text-[#26231F]'
          }`}
        >
          学科话术库
        </button>
        <button
          type="button"
          onClick={() => onChangeTab('lossmap')}
          className={`flex-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            rightTab === 'lossmap'
              ? 'bg-[#26231F] text-white'
              : 'text-[#5C564E] hover:text-[#26231F]'
          }`}
        >
          丢分地图 ({aggregatedLossMap.buckets.length})
        </button>
      </div>

      {rightTab === 'rubric' && (
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
          {evalResult.stepResults.map((res) => {
            const isOverridden = Boolean(manualOverrides[res.step.id]);
            const isFocused = activeBubbleResult?.step.id === res.step.id;
            const boxTone = !hasText
              ? 'border-[#E2DDD4] bg-[#FDFBF7]'
              : res.bubbleTone === 'green'
                ? 'border-emerald-200 bg-emerald-50/45'
                : res.bubbleTone === 'yellow'
                  ? 'border-amber-200 bg-amber-50/45'
                  : 'border-rose-200 bg-rose-50/45';

            return (
              <div
                key={res.step.id}
                onClick={() => onSelectStep(res.step.id)}
                className={`rounded-md border p-2.5 text-xs cursor-pointer transition-all ${boxTone} ${
                  isFocused ? 'ring-1 ring-[#1D4ED8]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#26231F]">
                      {res.step.order}. <SciText text={res.step.title} />
                    </div>
                    <div className="mt-1 text-[11px] text-[#26231F] bg-white/85 border border-[#E2DDD4] rounded px-2 py-1">
                      <span className="text-[#5C564E] font-medium">标答踩分句：</span>
                      <SciText text={res.step.standardExpression} />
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

                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                  <span className="text-[#5C564E] leading-snug flex-1 min-w-[140px]">
                    {hasText ? res.diagnosisLabel : '待判'} · {res.step.deductionNote}
                  </span>
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {(['full', 'partial', 'zero'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          onOverride(
                            res.step.id,
                            manualOverrides[res.step.id] === m ? 'auto' : m
                          )
                        }
                        className={`px-1.5 py-0.5 rounded border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                          manualOverrides[res.step.id] === m
                            ? 'bg-[#26231F] text-white border-[#26231F]'
                            : 'bg-white text-[#5C564E] border-[#E2DDD4] hover:border-[#9E978D]'
                        }`}
                      >
                        {m === 'full' ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Check className="w-2.5 h-2.5" />全分
                          </span>
                        ) : m === 'partial' ? (
                          '半分'
                        ) : (
                          '0分'
                        )}
                      </button>
                    ))}
                    {isOverridden && (
                      <span className="text-[11px] text-[#1D4ED8]">已微调</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {rightTab === 'upgrade' && (
        <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-0.5">
          <div className="rounded-md border border-[#E2DDD4] bg-[#F8F6F1] p-2.5 text-[11px] text-[#26231F] leading-relaxed">
            <span className="font-semibold text-[#1D4ED8]">总升格路径：</span>
            {evalResult.overallUpgradeAdvice}
          </div>

          {evalResult.upgradeSuggestions.length > 0 ? (
            <>
              {evalResult.upgradeSuggestions.map((sug) => (
                <div
                  key={sug.stepId}
                  className="rounded-md border border-[#E2DDD4] bg-[#FDFBF7] p-2.5 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#26231F]">
                      {CIRCLE_NUMS[sug.stepOrder - 1] || sug.stepOrder} {sug.stageLabel}
                    </span>
                    <span className="text-[11px] font-semibold text-rose-700">
                      {sug.diagnosisLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5C564E] leading-snug">
                    <SciText text={sug.currentGap} />
                  </p>
                  <div className="rounded border border-emerald-200 bg-emerald-50/60 p-2 text-[11px] text-emerald-950">
                    <span className="font-semibold">升格为标答：</span>
                    <SciText text={sug.upgradedExpression} />
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => onApplyStandardSample(sampleStandardAnswer)}
                className="w-full py-1.5 rounded-md bg-emerald-700 text-white text-[11px] font-semibold hover:bg-emerald-800 cursor-pointer transition-colors"
              >
                一键对比满分标答规范写法
              </button>
            </>
          ) : (
            <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-4 text-center text-xs text-emerald-900">
              {hasText
                ? '当前作答所有采分点均已命中，无需额外升格！'
                : '输入作答或点击“填入跳步/合并式答法”，即可在此生成逐点升格清单。'}
            </div>
          )}
        </div>
      )}

      {rightTab === 'phrases' && (
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setPhraseScope('current')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
                phraseScope === 'current'
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-[#F8F6F1] text-[#5C564E] border-[#E2DDD4]'
              }`}
            >
              当前学科（{SUBJECTS[activeSubj].name}）
            </button>
            {(['phy', 'chem', 'bio', 'chinese', 'math', 'english'] as SubjectKey[]).map(
              (s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setPhraseScope(s)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium border cursor-pointer whitespace-nowrap ${
                    phraseScope === s
                      ? 'bg-[#26231F] text-white border-[#26231F]'
                      : 'bg-white text-[#5C564E] border-[#E2DDD4]'
                  }`}
                >
                  {SUBJECTS[s].name}
                </button>
              )
            )}
          </div>

          {subjectRules.map((entry) => (
            <div
              key={entry.id}
              className="rounded-md border border-[#E2DDD4] bg-[#FDFBF7] p-2.5 space-y-1.5 text-[11px]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-[#26231F]">{entry.title}</span>
                <span className="text-[11px] font-mono-num text-rose-700 shrink-0">
                  {entry.typicalLoss}
                </span>
              </div>
              <div className="text-[#5C564E]">
                <span className="font-medium text-rose-800">踩坑写法：</span>
                <SciText text={entry.studentFlawedPhrase} />
              </div>
              <div className="text-[#26231F] bg-emerald-50/60 border border-emerald-200 rounded px-2 py-1">
                <span className="font-medium text-emerald-800 inline-flex items-center gap-0.5">
                  <BookOpen className="w-3 h-3" />
                  升格规范：
                </span>
                <SciText text={entry.examinerStandardPhrase} />
              </div>
            </div>
          ))}
        </div>
      )}

      {rightTab === 'lossmap' && (
        <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-0.5 text-xs">
          <div className="rounded-md border border-[#E2DDD4] bg-[#F8F6F1] px-3 py-2 text-[11px] text-[#5C564E]">
            {aggregatedLossMap.isLivePreviewOnly
              ? '按采分点类型聚合实时扣分分布；点击上方「写入丢分地图」可跨题长期累积追踪。'
              : `已持久化累积 ${aggregatedLossMap.totalEntries} 条采分点失分记录，按高频丢分阶段降序排列：`}
          </div>
          {aggregatedLossMap.buckets.length === 0 ? (
            <div className="rounded-md border border-dashed border-[#E2DDD4] p-5 text-center text-xs text-[#7C756A]">
              暂无扣分聚集项。点击上方「填入跳步/合并式答法」或批改真实作答后即可生成丢分地图。
            </div>
          ) : (
            aggregatedLossMap.buckets.map((b) => (
              <div
                key={b.stageLabel}
                className="rounded-md border border-rose-200 bg-rose-50/40 p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#26231F]">{b.stageLabel}</span>
                  <span className="font-mono-num font-bold text-rose-700">
                    累计失分 -{b.totalLost} 分 · {b.occurrences} 次
                  </span>
                </div>
                <div className="text-[11px] text-rose-900">
                  高频判因：{b.topDiagnosis}
                </div>
                <p className="text-[11px] text-[#5C564E] leading-snug">
                  <SciText text={b.topReason} />
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
