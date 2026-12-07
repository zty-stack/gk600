import React from 'react';
import {
  AlertOctagon,
  Clock,
  Compass,
  FileCheck2,
  Flame,
  Layers,
  Play,
  Printer,
} from 'lucide-react';
import { ExamStrategyPlan, PaperStrategyId } from '../../types/workbench';

interface StrategyBattleSheetProps {
  plan: ExamStrategyPlan;
  paperId: PaperStrategyId;
  onOpenPrintSheet: () => void;
  onOpenSimulator: () => void;
}

export const StrategyBattleSheet: React.FC<StrategyBattleSheetProps> = ({
  plan,
  paperId,
  onOpenPrintSheet,
  onOpenSimulator,
}) => {
  return (
    <div className="rounded-xl border border-slate-300 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-2">
            <Compass className="h-4 w-4 text-blue-700" />
            <span>本卷一页纸考场作战总表：{plan.title}</span>
            <span className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-0.5 font-mono-num text-[11px] font-semibold text-slate-700">
              止损系数 ×{(plan.stopLossMultiplier ?? 1.5).toFixed(1)}
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            一图统领五项考场硬决策：题型时间预算 ｜ 强弱定制题序 ｜ 超预算止损放弃线 ｜ 错因检查优先级 ｜ 机读涂卡时点
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenPrintSheet}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" />
            <span>打印一页纸作战表</span>
          </button>
          <button
            type="button"
            onClick={onOpenSimulator}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-900 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" />
            <span>按此作战表开考脱敏</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. Time Budget by Category */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-900">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-blue-700" />
              <span>① 分题型时间预算</span>
            </span>
            <span className="font-mono-num text-[11px] text-slate-500">
              含复查 {plan.totalMinutes} 分钟
            </span>
          </div>
          <div className="space-y-1.5">
            {plan.battleSheet.timeByCategory.map((tb, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <span>{tb.category}</span>
                    <span className="font-mono-num text-[11px] text-slate-500 font-normal truncate">
                      {tb.note}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {tb.questionRange}
                  </div>
                </div>
                <div className="text-right font-mono-num shrink-0">
                  <div className="font-bold text-blue-800">{tb.minutes} min</div>
                  <div className="text-[11px] text-red-700">
                    单题&gt;{tb.stopLossMin}m 止损
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Customized Order & 5. Card Fill Marks */}
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-2">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-blue-700" />
              <span>② 按你强弱定制题序建议</span>
            </div>
            <div className="rounded-lg border border-blue-200 bg-white p-2.5 text-xs font-bold text-blue-950 leading-relaxed">
              {plan.battleSheet.customOrder}
            </div>
            <p className="text-[11px] text-slate-700 leading-relaxed">
              {plan.battleSheet.orderRationale}
            </p>
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {plan.battleSheet.subjectStrengthRanking
                .filter((s) =>
                  paperId === 'lizong150'
                    ? s.subj === 'phy' || s.subj === 'chem' || s.subj === 'bio'
                    : true
                )
                .slice(0, 3)
                .map((s) => (
                  <div
                    key={s.subj}
                    className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-mono-num flex items-center justify-between"
                  >
                    <span className="font-sans font-bold text-slate-700">
                      {s.label}
                    </span>
                    <span
                      className={`font-bold ${
                        s.ratioPct >= 75
                          ? 'text-emerald-700'
                          : s.ratioPct >= 62
                            ? 'text-blue-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {s.ratioPct}%
                    </span>
                  </div>
                ))}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <FileCheck2 className="h-3.5 w-3.5 text-amber-700" />
              <span>⑤ 机读卡强制涂卡时点</span>
            </div>
            <div className="space-y-1.5">
              {plan.battleSheet.cardFillMarks.map((cm, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-amber-200 bg-white px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-900 px-2 py-0.5 font-mono-num text-[11px] font-bold text-white">
                      {cm.minuteMark}
                    </span>
                    <span className="font-bold text-slate-900">{cm.scope}</span>
                  </div>
                  <span className="text-[11px] text-slate-500">{cm.note}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Abandon Lines & 4. Prioritized Checks */}
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-xl border border-red-200 bg-red-50/30 p-4 space-y-2">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <AlertOctagon className="h-3.5 w-3.5 text-red-600" />
              <span>③ 超预算止损放弃线</span>
            </div>
            <div className="space-y-1.5">
              {plan.battleSheet.abandonRules.map((ar, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-red-200 bg-white px-3 py-2 text-[11px] space-y-0.5"
                >
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{ar.target}</span>
                    <span className="font-mono-num text-red-700">
                      超预算 +{ar.budgetOverMin}m 止损
                    </span>
                  </div>
                  <div className="text-slate-600 leading-relaxed">{ar.action}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 space-y-2">
            <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-emerald-700" />
                <span>④ 检查优先级（按你的高频错因排序）</span>
              </span>
            </div>
            <div className="space-y-1.5">
              {plan.battleSheet.prioritizedChecks.map((pc) => (
                <div
                  key={pc.rank}
                  className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11px] space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      P{pc.rank} · {pc.trap}
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-emerald-800">
                      占比 {pc.sharePct}%（{pc.incidentCount} 频次）
                    </span>
                  </div>
                  <div className="text-slate-600 leading-relaxed">{pc.checkAction}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
