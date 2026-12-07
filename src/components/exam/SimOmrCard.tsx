import React from 'react';
import { SUBJECTS } from '../../data/curriculum';
import { FullSimPaper } from '../../types/workbench';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export interface DeskAnswersState {
  objective: Record<string, number | number[]>;
  open: Record<string, string>;
  flagged: Record<string, boolean>;
  switches: Record<string, number>;
}

export function checkQuestionAnswered(
  answers: DeskAnswersState,
  qId: string,
  qType: 'single' | 'multi' | 'open'
): boolean {
  if (qType === 'open') return Boolean((answers.open[qId] || '').trim().length >= 2);
  const val = answers.objective[qId];
  if (qType === 'single') return typeof val === 'number';
  return Array.isArray(val) && val.length > 0;
}

interface SimOmrCardProps {
  paper: FullSimPaper;
  curIdx: number;
  answers: DeskAnswersState;
  omrFilterPending: boolean;
  answeredCount: number;
  onToggleFilterPending: () => void;
  onSelectQuestion: (idx: number) => void;
  onToggleObjectiveOption: (qId: string, qType: 'single' | 'multi', optIdx: number) => void;
}

export const SimOmrCard: React.FC<SimOmrCardProps> = ({
  paper,
  curIdx,
  answers,
  omrFilterPending,
  answeredCount,
  onToggleFilterPending,
  onSelectQuestion,
  onToggleObjectiveOption,
}) => (
  <div className="lg:col-span-5 rounded-xl border border-slate-300 bg-[#FDFBF7] p-4 sm:p-5 space-y-4">
    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
      <div>
        <h3 className="text-sm font-bold text-slate-900">标准机读填涂答题卡</h3>
        <div className="text-[11px] font-mono-num text-slate-500">
          支持在题干作答或直接在卡面点击填涂字母
        </div>
      </div>
      <button
        type="button"
        onClick={onToggleFilterPending}
        className={`rounded border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
          omrFilterPending
            ? 'border-amber-400 bg-amber-100 text-amber-950'
            : 'border-slate-200 bg-white text-slate-600'
        }`}
      >
        {omrFilterPending ? '显示全部题号' : '仅看未填/△'}
      </button>
    </div>

    <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
      {paper.questions
        .map((q, idx) => ({ q, idx }))
        .filter(({ q }) => {
          if (!omrFilterPending) return true;
          return !checkQuestionAnswered(answers, q.id, q.type) || answers.flagged[q.id];
        })
        .map(({ q, idx }) => {
          const isCur = idx === curIdx;
          const isFlag = answers.flagged[q.id];
          const isDone = checkQuestionAnswered(answers, q.id, q.type);
          const val = answers.objective[q.id];

          return (
            <div
              key={q.id}
              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                isCur
                  ? 'border-blue-600 bg-blue-50/70'
                  : isFlag
                    ? 'border-amber-300 bg-amber-50/50'
                    : isDone
                      ? 'border-slate-200 bg-white'
                      : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectQuestion(idx)}
                className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
              >
                <span className="font-mono-num font-bold text-slate-900 w-7">
                  {String(q.paperOrder).padStart(2, '0')}
                </span>
                <span className="text-[11px] text-slate-500">
                  {SUBJECTS[q.subj].short}
                </span>
                {isFlag && (
                  <span className="font-mono-num text-[11px] font-bold text-amber-800">
                    △
                  </span>
                )}
              </button>

              {q.type !== 'open' && q.opts ? (
                <div className="flex items-center gap-1 shrink-0">
                  {q.opts.slice(0, 4).map((_, oi) => {
                    const picked =
                      q.type === 'single'
                        ? val === oi
                        : Array.isArray(val) && val.includes(oi);
                    return (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => {
                          onSelectQuestion(idx);
                          onToggleObjectiveOption(
                            q.id,
                            q.type === 'multi' ? 'multi' : 'single',
                            oi
                          );
                        }}
                        className={`h-6 w-7 rounded font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                          picked
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-300 bg-white text-slate-700 hover:border-blue-500'
                        }`}
                      >
                        {LETTERS[oi]}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectQuestion(idx)}
                  className={`rounded px-2.5 py-1 text-[11px] font-mono-num font-semibold cursor-pointer ${
                    isDone
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                      : 'bg-white border border-slate-300 text-slate-500'
                  }`}
                >
                  {isDone
                    ? `大题已答 (${(answers.open[q.id] || '').trim().length}字)`
                    : '大题未作答'}
                </button>
              )}
            </div>
          );
        })}
    </div>

    <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[11px] font-mono-num text-slate-600">
      <span>完成率 {Math.round((answeredCount / paper.questions.length) * 100)}%</span>
      <span>训练权重总分 {paper.totalScore} 分</span>
    </div>
  </div>
);
