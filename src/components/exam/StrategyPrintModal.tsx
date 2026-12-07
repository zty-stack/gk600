import React from 'react';
import { Printer, X } from 'lucide-react';
import { ExamStrategyPlan } from '../../types/workbench';

interface StrategyPrintModalProps {
  plan: ExamStrategyPlan;
  onClose: () => void;
}

export const StrategyPrintModal: React.FC<StrategyPrintModalProps> = ({
  plan,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-w-3xl w-full rounded-xl border border-slate-300 bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
          <div className="text-sm font-bold text-slate-900">
            可打印单卷考前 10 分钟速览作战纸
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (typeof window.print === 'function') window.print();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>打印 / 导出 PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="关闭打印预览"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-baseline justify-between border-b border-slate-900 pb-2">
            <h3 className="text-base font-bold text-slate-900">
              {plan.title} · 一页纸作战表
            </h3>
            <span className="font-mono-num text-slate-600">
              总时长 {plan.totalMinutes}m · 目标 {plan.simulatedScore}/{plan.fullScore} ·
              止损系数 ×{(plan.stopLossMultiplier ?? 1.5).toFixed(1)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200 p-3 space-y-1.5">
              <div className="font-bold text-slate-900">1. 分钟切分预算与放弃红线</div>
              {plan.battleSheet.timeByCategory.map((b, i) => (
                <div
                  key={i}
                  className="flex justify-between font-mono-num border-b border-slate-100 pb-1 last:border-b-0"
                >
                  <span>
                    {b.category} ({b.questionRange})
                  </span>
                  <span>
                    {b.minutes}m · 止损 {b.stopLossMin}m
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-slate-200 p-3 space-y-1.5">
              <div className="font-bold text-slate-900">
                2. 强弱定制题序 & 涂卡时点
              </div>
              <div className="text-slate-800 font-semibold">
                {plan.battleSheet.customOrder}
              </div>
              <div className="text-slate-600">{plan.battleSheet.orderRationale}</div>
              {plan.segments.slice(0, 3).map((s) => (
                <div key={s.id} className="text-slate-700">
                  <b>第{s.orderIdx}段：</b>
                  {s.label}（{s.allocatedMinutes}m · 止损 {s.stopLossMinutes}m）
                </div>
              ))}
              <div className="pt-1 border-t border-slate-100 font-mono-num text-blue-800">
                涂卡节点：
                {plan.battleSheet.cardFillMarks
                  .map((c) => `${c.minuteMark} ${c.scope}`)
                  .join(' ｜ ')}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 p-3 space-y-1">
            <div className="font-bold text-slate-900">
              3. 考后复查优先级 & 止损铁律
            </div>
            {plan.battleSheet.prioritizedChecks.slice(0, 4).map((cp) => (
              <div key={cp.rank} className="text-slate-700">
                #{cp.rank} <b>{cp.trap}</b>（占比 {cp.sharePct}%）— {cp.checkAction}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
