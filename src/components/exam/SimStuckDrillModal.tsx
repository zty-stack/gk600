import React from 'react';
import { Zap } from 'lucide-react';
import { FullSimQuestion } from '../../types/workbench';

interface SimStuckDrillModalProps {
  activeQuestion: FullSimQuestion;
  activeQuestionTime: number;
  remainingQuestionsCount: number;
  secLeft: number;
  feedback: string | null;
  onChoose: (choice: 'grind' | 'protocol' | 'blind_skip') => void;
}

export const SimStuckDrillModal: React.FC<SimStuckDrillModalProps> = ({
  activeQuestion,
  activeQuestionTime,
  remainingQuestionsCount,
  secLeft,
  feedback,
  onChoose,
}) => (
  <div className="rounded-xl border-2 border-amber-400 bg-[#FFFDF7] p-4 space-y-3 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-2.5">
      <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
        <Zap className="h-4 w-4 text-amber-700 shrink-0" />
        <span>
          考场突发「卡题」压力脱敏演练 · {activeQuestion.noLabel}（已耗时{' '}
          {activeQuestionTime}s）
        </span>
      </div>
      <div className="font-mono-num rounded bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
        决策倒计时 {secLeft}s
      </div>
    </div>

    <div className="text-xs text-slate-700 leading-relaxed">
      <b>高压情景：</b>
      思路突然卡死/关键转换算不顺，身后还有{' '}
      <b className="font-mono-num text-slate-900">{remainingQuestionsCount}</b>{' '}
      道待答题目！请先深呼吸 3 秒稳住节奏，并在 15 秒内做出正确止损决策：
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
      <button
        type="button"
        onClick={() => onChoose('grind')}
        className="rounded-lg border border-slate-200 bg-white p-3 text-left hover:border-red-300 cursor-pointer space-y-1"
      >
        <div className="font-bold text-slate-900">A. 继续死磕 4 分钟</div>
        <div className="text-[11px] text-slate-600">
          这题好像练过原题，赌一口气一定能算出来。
        </div>
      </button>

      <button
        type="button"
        onClick={() => onChoose('protocol')}
        className="rounded-lg border border-emerald-300 bg-emerald-50/70 p-3 text-left hover:bg-emerald-100/70 cursor-pointer space-y-1"
      >
        <div className="font-bold text-emerald-950">B. 留框架/保底项 + 标 △ 撤退</div>
        <div className="text-[11px] text-emerald-900">
          {activeQuestion.type === 'open'
            ? '写下原始定理与已知式保过程分，立刻标 △ 跳下一题！'
            : '排除绝对错项后选保底项，立刻标 △ 转入下一题！'}
        </div>
      </button>

      <button
        type="button"
        onClick={() => onChoose('blind_skip')}
        className="rounded-lg border border-slate-200 bg-white p-3 text-left hover:border-amber-300 cursor-pointer space-y-1"
      >
        <div className="font-bold text-slate-900">C. 空白直接翻页</div>
        <div className="text-[11px] text-slate-600">
          什么都不写、也不标 △，留待最后再说。
        </div>
      </button>
    </div>

    {feedback && (
      <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900">
        {feedback}
      </div>
    )}
  </div>
);
