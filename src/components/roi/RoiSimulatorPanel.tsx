import React, { useState } from 'react';
import { ChevronDown, ChevronUp, TrendingUp } from 'lucide-react';
import { SUBJECT_INK } from '../../data/meta';
import { RoiScheduleComparison } from '../../utils/roiEngine';
import { SciText } from '../../utils/sciText';

const BUDGET_OPTIONS = [60, 90, 120, 180] as const;

interface RoiSimulatorPanelProps {
  budgetMins: number;
  onChangeBudgetMins: (mins: number) => void;
  comparison: RoiScheduleComparison;
}

export const RoiSimulatorPanel: React.FC<RoiSimulatorPanelProps> = ({
  budgetMins,
  onChangeBudgetMins,
  comparison,
}) => {
  const [showCompareDetails, setShowCompareDetails] = useState(false);

  const maxCompareGain = Math.max(comparison.roiTotalGain, comparison.seqTotalGain, 1);
  const roiBarPct = Math.round((comparison.roiTotalGain / maxCompareGain) * 100);
  const seqBarPct = Math.round((comparison.seqTotalGain / maxCompareGain) * 100);

  return (
    <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 space-y-3 text-xs">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-600 pb-3 border-b border-slate-200/80">
        <div>
          <div className="font-semibold text-slate-900 mb-0.5">冷启动与先验机制</div>
          <p className="leading-relaxed">
            无个人作答记录的 KC 自动以「同龄错误率先验 + 四川 3+1+2 题型基线耗时」启动计算，避免冷启动空白。
          </p>
        </div>
        <div>
          <div className="font-semibold text-slate-900 mb-0.5">按 KC 边际递减与上限</div>
          <p className="leading-relaxed">
            把握度 m 超过 70% / 84% 触发边际折损，并叠加 KC 单位分钟增分上限与同 KC 饱和衰减，防止刷已会题。
          </p>
        </div>
        <div>
          <div className="font-semibold text-slate-900 mb-0.5">攻完小测闭环校准</div>
          <p className="leading-relaxed">
            点「开练」完成 2~3 题即时小测后，以指数平滑 α≈0.30 与历史中位数回写 e、t、m 并即时重排。
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="font-bold text-slate-900">同时间投入对照：</span>
          <span className="text-slate-600">
            同等 <b className="font-mono-num text-slate-900">{budgetMins} 分钟</b>：
            按 ROI 优先排课相对按教材章节顺序推进，单位时间性价比提升{' '}
            <b className="font-mono-num text-emerald-700">
              {comparison.efficiencyLiftPct > 0 ? `+${comparison.efficiencyLiftPct}%` : '持平'}
            </b>
          </span>
        </div>

        <div className="flex items-center gap-1">
          {BUDGET_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeBudgetMins(m)}
              className={`rounded-md px-2 py-1 text-[11px] font-mono-num font-semibold cursor-pointer ${
                budgetMins === m
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {m}m
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowCompareDetails((v) => !v)}
            className="ml-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
          >
            <span>{showCompareDetails ? '收起明细' : '查看路线'}</span>
            {showCompareDetails ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-blue-800">
              ROI 优先（{comparison.roiTargets.length} 项 · {comparison.roiTotalMins} 分钟）
            </span>
            <span className="font-mono-num font-bold text-blue-700">
              高回报靶向优先
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-blue-600" style={{ width: `${roiBarPct}%` }} />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-600">
              顺序章节推进（{comparison.sequentialTargets.length} 项 · {comparison.seqTotalMins} 分钟）
            </span>
            <span className="font-mono-num font-bold text-slate-600">
              固定顺序对照
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-slate-400" style={{ width: `${seqBarPct}%` }} />
          </div>
        </div>
      </div>

      {showCompareDetails && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200/70">
          <div>
            <div className="font-semibold text-blue-800 mb-1">ROI 靶向序列</div>
            <ul className="space-y-1 text-slate-700">
              {comparison.roiTargets.map((t, i) => (
                <li key={t.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    <span className="font-mono-num font-bold text-blue-700 mr-1.5">
                      0{i + 1}
                    </span>
                    <span className="font-semibold" style={{ color: SUBJECT_INK[t.subj] }}>
                      {t.subjShort}
                    </span>{' '}
                    <SciText text={`${t.chapName} · ${t.questionTypeLabel}`} />
                  </span>
                  <span className="shrink-0 font-mono-num text-slate-600">
                    {t.costMins}m · {t.expectedGainTier || '中'}档 ({t.roiPercentileLabel || '前 50%'})
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-semibold text-slate-600 mb-1">顺序推进序列</div>
            <ul className="space-y-1 text-slate-500">
              {comparison.sequentialTargets.map((t, i) => (
                <li key={t.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    <span className="font-mono-num font-semibold mr-1.5">0{i + 1}</span>
                    <span>{t.subjShort}</span>{' '}
                    <SciText text={`${t.chapName} · ${t.questionTypeLabel}`} />
                  </span>
                  <span className="shrink-0 font-mono-num">
                    {t.costMins}m · {t.expectedGainTier || '中'}档
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
