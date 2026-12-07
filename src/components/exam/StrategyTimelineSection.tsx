import React from 'react';
import {
  AlertOctagon,
  CheckSquare,
  Clock,
  FastForward,
  FileCheck2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer,
} from 'lucide-react';
import { ExamStrategyPlan, PaperStrategyId } from '../../types/workbench';
import { PAPER_STRATEGY_META } from '../../utils/examStrategyEngine';
import { SciText } from '../../utils/sciText';

interface StrategyTimelineSectionProps {
  plan: ExamStrategyPlan;
  paperId: PaperStrategyId;
  doneChecklist: string[];
  simRunning: boolean;
  simSpeed: 1 | 60;
  elapsedMinutesFloat: number;
  selectedSegIdx: number;
  currentLiveSegIdx: number;
  activeSeg: ExamStrategyPlan['segments'][number] | undefined;
  isOverStopLoss: boolean;
  onToggleSimRunning: () => void;
  onToggleSimSpeed: () => void;
  onResetSim: () => void;
  onSelectSeg: (idx: number, jumpMin?: number) => void;
  onToggleStrategyChecklist: (paperId: string, ruleId: string) => void;
}

export const StrategyTimelineSection: React.FC<StrategyTimelineSectionProps> = ({
  plan,
  paperId,
  doneChecklist,
  simRunning,
  simSpeed,
  elapsedMinutesFloat,
  selectedSegIdx,
  currentLiveSegIdx,
  activeSeg,
  isOverStopLoss,
  onToggleSimRunning,
  onToggleSimSpeed,
  onResetSim,
  onSelectSeg,
  onToggleStrategyChecklist,
}) => {
  const simMinDisplay = Math.floor(elapsedMinutesFloat);
  const simSecDisplay = Math.floor((elapsedMinutesFloat - simMinDisplay) * 60);

  return (
    <>
      {/* Minute-Level Time Allocation Timeline + Pacing Simulator */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-blue-700" />
              <span>分题块分钟预算 & 60× 实时节拍演练器</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              点击任意时间块查看“聚焦守则 + 止损跳过红线”；可启动 60× 速演检查全卷节奏感。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-1.5 text-xs">
            <Timer
              className={`h-3.5 w-3.5 ${
                isOverStopLoss ? 'text-red-600' : 'text-blue-700'
              }`}
            />
            <span className="font-mono-num font-bold text-slate-900">
              {String(simMinDisplay).padStart(2, '0')}:
              {String(simSecDisplay).padStart(2, '0')} / {plan.totalMinutes}:00
            </span>
            <button
              type="button"
              onClick={onToggleSimRunning}
              className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              {simRunning ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>暂停</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>开演</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleSimSpeed}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-mono-num font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="切换 60 倍速预演 (1秒=1分钟) 或 1:1 真实计时"
            >
              <FastForward className="h-3 w-3" />
              <span>{simSpeed}×</span>
            </button>
            <button
              type="button"
              onClick={onResetSim}
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              aria-label="重置演练表"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Visual Horizontal Proportional Budget Bar */}
        <div className="space-y-1.5">
          <div className="flex h-11 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {plan.segments.map((seg, idx) => {
              const widthPct = (seg.allocatedMinutes / plan.totalMinutes) * 100;
              const isSelected =
                (currentLiveSegIdx >= 0 && simRunning
                  ? currentLiveSegIdx
                  : selectedSegIdx) === idx;
              const bgClass =
                seg.priorityLevel === 'must_secure'
                  ? isSelected
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-100 text-emerald-950 hover:bg-emerald-200'
                  : seg.priorityLevel === 'steady_gain'
                    ? isSelected
                      ? 'bg-blue-700 text-white'
                      : 'bg-blue-100 text-blue-950 hover:bg-blue-200'
                    : isSelected
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-100 text-amber-950 hover:bg-amber-200';
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() =>
                    onSelectSeg(
                      idx,
                      !simRunning && elapsedMinutesFloat > 0
                        ? seg.cumulativeEndMinute - seg.allocatedMinutes
                        : undefined
                    )
                  }
                  style={{ width: `${widthPct}%` }}
                  className={`flex flex-col items-center justify-center border-r border-white/70 last:border-r-0 px-1 text-[11px] font-semibold transition-colors cursor-pointer overflow-hidden ${bgClass}`}
                  title={`${seg.label} (${seg.allocatedMinutes}分钟)`}
                >
                  <span className="truncate w-full text-center">
                    {seg.orderIdx}.{seg.allocatedMinutes}m
                  </span>
                  <span className="font-mono-num text-[11px] opacity-80 truncate">
                    →{seg.cumulativeEndMinute}分
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                必须全拿区
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" />
                稳中求准区
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
                限时割舍抢分区
              </span>
            </div>
            <span className="font-mono-num">
              点击上方任意区块切换详情 · 演练到达节点将自动高亮提醒
            </span>
          </div>
        </div>

        {/* Selected Segment Detail Panel */}
        {activeSeg && (
          <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-slate-900 px-2 py-0.5 font-mono-num text-xs font-bold text-white">
                  时段 {activeSeg.orderIdx}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {activeSeg.label}
                </span>
                <span className="text-xs text-slate-500">
                  ({activeSeg.questionRange})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs font-bold">
                <span className="text-blue-700">
                  预算 {activeSeg.allocatedMinutes} 分钟（至开考第{' '}
                  {activeSeg.cumulativeEndMinute} 分）
                </span>
                {activeSeg.fullPoints > 0 && (
                  <span className="text-emerald-700">
                    目标稳拿 {activeSeg.expectedTargetPoints}/{activeSeg.fullPoints} 分
                  </span>
                )}
              </div>
            </div>

            {isOverStopLoss && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-800 flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-red-600 shrink-0" />
                <span>
                  【止损警告】单题/本段已耗时超过 {activeSeg.stopLossMinutes}{' '}
                  分钟红线！立即画圈标△并切换下一板块！
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                <div className="font-bold text-emerald-800">核心执行动作</div>
                <SciText
                  as="p"
                  className="text-slate-700 leading-relaxed"
                  text={activeSeg.focusRule}
                />
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50/40 p-3 space-y-1">
                <div className="font-bold text-red-800">
                  止损放弃线（单题 ≥ {activeSeg.stopLossMinutes}m 触发）
                </div>
                <SciText
                  as="p"
                  className="text-slate-700 leading-relaxed"
                  text={activeSeg.abandonRule}
                />
              </div>
              <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 space-y-1">
                <div className="font-bold text-blue-900">本段收口校验</div>
                <SciText
                  as="p"
                  className="text-slate-700 leading-relaxed"
                  text={activeSeg.checkRule}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom 2-Column Strategy Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-emerald-700" />
              <span>全卷三大强制检查与涂卡节奏节点</span>
            </h3>
            <div className="space-y-2.5">
              {plan.checkCadence.map((cd, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 flex items-start gap-3 text-xs"
                >
                  <span className="shrink-0 rounded bg-slate-900 px-2 py-1 font-mono-num text-[11px] font-bold text-white">
                    {cd.minuteMark}
                  </span>
                  <div className="space-y-1">
                    <div className="font-bold text-slate-900">{cd.phaseLabel}</div>
                    {cd.actions.map((act, ai) => (
                      <p key={ai} className="text-slate-600 leading-relaxed">
                        {act}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <AlertOctagon className="h-4 w-4 text-red-600" />
              <span>舍卒保车换真实分数（硬止损细则）</span>
            </h3>
            <div className="space-y-2.5">
              {plan.abandonLines.map((ab, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{ab.questionTag}</span>
                    <span className="font-mono-num font-bold text-emerald-700">
                      果断跳过预计止损 +{ab.pointsSavedEstimate} 分
                    </span>
                  </div>
                  <div className="text-red-700 font-medium">
                    触发条件：{ab.triggerCondition}
                  </div>
                  <div className="text-slate-700 leading-relaxed">
                    保底换取：{ab.fallbackAction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                草稿分区 · 涂卡规范 · 执行铁律勾选 ({doneChecklist.length}/
                {plan.draftAndCardRules.length})
              </h3>
              <span className="text-[11px] font-mono-num text-slate-500">
                {PAPER_STRATEGY_META[paperId].title.split('（')[0]}
              </span>
            </div>

            <div className="rounded-lg border border-dashed border-slate-300 bg-[#FDFBF7] p-3">
              <div className="text-[11px] font-semibold text-slate-600 mb-2">
                标准化草稿纸对折 8 格分区示范（复查 5 秒锁定原式）
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-[11px] font-mono-num text-center">
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  1–4 选填区
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  5–8 选填区
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  大题①竖算栏
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  大题②竖算栏
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  9–11 多选验算
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  12–14 填空格
                </div>
                <div className="rounded border border-slate-200 bg-white py-2 px-1 text-slate-700">
                  大题③④草稿
                </div>
                <div className="rounded border border-amber-200 bg-amber-50/70 py-2 px-1 font-bold text-amber-900">
                  △ 跳过待补区
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {plan.draftAndCardRules.map((rule) => {
                const checked = doneChecklist.includes(rule.id);
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => onToggleStrategyChecklist(paperId, rule.id)}
                    className={`w-full text-left rounded-lg border p-3 flex items-start gap-2.5 text-xs transition-colors cursor-pointer ${
                      checked
                        ? 'border-emerald-300 bg-emerald-50/50'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 font-bold text-slate-900">
                        <span className="rounded border border-slate-200 bg-[#F8F6F1] px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          {rule.category}
                        </span>
                        <span>{rule.ruleTitle}</span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{rule.detail}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
