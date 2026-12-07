import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ExpressionEvalResult } from '../../types/workbench';
import { SciText } from '../../utils/sciText';

export const SentenceDiffPanel: React.FC<{
  beforeText: string;
  afterText: string;
  beforeLabel: string;
  afterLabel: string;
  highlightTokens?: string[];
}> = ({ beforeText, afterText, beforeLabel, afterLabel, highlightTokens }) => {
  const beforeSents = beforeText.split(/(?<=[。；！？.!?;])/).filter((s) => s.trim().length > 0);
  const afterSents = afterText.split(/(?<=[。；！？.!?;])/).filter((s) => s.trim().length > 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
      <div className="rounded-lg border border-red-200 bg-red-50/50 p-3 space-y-1.5">
        <div className="font-bold text-red-900">{beforeLabel}</div>
        <div className="space-y-1 text-red-950 leading-relaxed">
          {beforeSents.map((sent, i) => (
            <p key={i} className="rounded bg-red-100/70 px-1.5 py-0.5 line-through decoration-red-400">
              <SciText text={sent} />
            </p>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-1.5">
        <div className="font-bold text-emerald-900">{afterLabel}</div>
        <div className="space-y-1 text-emerald-950 leading-relaxed font-medium">
          {afterSents.map((sent, i) => {
            const matchesToken = highlightTokens?.some((tk) =>
              tk.split('|').some((sub) => sent.includes(sub))
            );
            return (
              <p
                key={i}
                className={`rounded px-1.5 py-0.5 ${
                  matchesToken || !beforeText.includes(sent.slice(0, 6))
                    ? 'bg-emerald-200/70 text-emerald-950'
                    : ''
                }`}
              >
                <SciText text={sent} />
              </p>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const EvalResultCard: React.FC<{ res: ExpressionEvalResult }> = ({ res }) => {
  return (
    <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 space-y-2.5 text-xs">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <span className="font-bold text-slate-900">{res.tierLabel}</span>
        <span className="font-mono-num text-sm font-bold text-blue-800">
          {res.score} / {res.maxScore}
        </span>
      </div>

      <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
        <b>评测稳定性说明：</b>当前基于确定性评分细则引擎计算（同等文本连续多次评测结果一致，避免随机抖动）。
      </div>

      <p className="text-slate-700 leading-relaxed">
        <SciText text={res.diagnosis} />
      </p>

      {res.matchedSignals.length > 0 && (
        <div className="space-y-1">
          <div className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>已踩中采分/亮点信号：</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {res.matchedSignals.map((m) => (
              <span
                key={m}
                className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-900"
              >
                <SciText text={m} />
              </span>
            ))}
          </div>
        </div>
      )}

      {res.missingSignals.length > 0 && (
        <div className="space-y-1">
          <div className="text-[11px] font-bold text-amber-800">缺失扣分风险点：</div>
          <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-950">
            {res.missingSignals.map((m) => (
              <li key={m}>
                <SciText text={m} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded border border-blue-200 bg-white p-2.5 text-[11px] text-slate-800 leading-relaxed">
        <b className="text-blue-800">升格参考句：</b>
        <SciText text={res.suggestedUpgradeLine} />
      </div>
    </div>
  );
};
