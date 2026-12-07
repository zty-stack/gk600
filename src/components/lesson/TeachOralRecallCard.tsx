import React, { useEffect, useState } from 'react';
import { Brain, Clock, Eye, EyeOff } from 'lucide-react';
import { Lesson, OralExplain30Record, WorkbenchState } from '../../types/workbench';
import { SciText } from '../../utils/sciText';

interface TeachOralRecallCardProps {
  curLesson: Lesson;
  state: WorkbenchState;
  lessonSummaryText: string;
  onSaveRecallScore: (lessonId: string, score: number, verdict: string) => void;
  onSaveOralExplain30?: (
    lessonId: string,
    payload: Omit<OralExplain30Record, 'lessonId' | 'date'>
  ) => void;
}

export const TeachOralRecallCard: React.FC<TeachOralRecallCardProps> = ({
  curLesson,
  state,
  lessonSummaryText,
  onSaveRecallScore,
  onSaveOralExplain30,
}) => {
  const [recallText, setRecallText] = useState('');
  const [recallShowKey, setRecallShowKey] = useState(false);
  const [oralTimerRunning, setOralTimerRunning] = useState(false);
  const [oralSecLeft, setOralSecLeft] = useState(30);

  useEffect(() => {
    if (!oralTimerRunning) return;
    const id = window.setInterval(() => {
      setOralSecLeft((prev) => {
        if (prev <= 1) {
          setOralTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [oralTimerRunning]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Brain className="h-4 w-4 text-cyan-700" /> 合书 30 秒口述测假会 · 白纸默写自检
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            真会判据：合上讲义后能否在 30 秒内用一句话讲清本讲核心定理、适用前提与易错边界；讲不清即自动标记为「假会警报」
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(() => {
            const oralRec = state.oralExplain30?.[curLesson.id];
            if (!oralRec) return null;
            return (
              <span
                className={`rounded border px-2 py-0.5 text-[11px] font-bold ${
                  oralRec.unclear
                    ? 'border-red-300 bg-red-50 text-red-800'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                }`}
              >
                {oralRec.unclear
                  ? '30s口述不清（假会警报）'
                  : `30s口述通过 · ${oralRec.score}分`}
              </span>
            );
          })()}
          {(() => {
            const recallRec = state.recallScores[curLesson.id];
            if (!recallRec) return null;
            return (
              <span className="font-mono-num text-xs font-bold text-emerald-700">
                历史最高：{recallRec.score} 分
              </span>
            );
          })()}
        </div>
      </div>

      <div className="rounded-xl border border-cyan-200 bg-cyan-50/50 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              if (oralTimerRunning) {
                setOralTimerRunning(false);
              } else {
                if (oralSecLeft === 0) setOralSecLeft(30);
                setOralTimerRunning(true);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold cursor-pointer whitespace-nowrap shrink-0 ${
              oralTimerRunning
                ? 'bg-amber-600 text-white'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>
              {oralTimerRunning
                ? `暂停 (${oralSecLeft}s)`
                : oralSecLeft < 30
                ? `继续 30s 计时 (${oralSecLeft}s)`
                : '启动 30s 口述复述'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOralTimerRunning(false);
              setOralSecLeft(30);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
          >
            重置 30s
          </button>
          <span className="font-mono-num font-bold text-cyan-900 whitespace-nowrap">
            倒计时 {oralSecLeft}s / 30s
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOralTimerRunning(false);
              const used = Math.max(5, 30 - oralSecLeft);
              if (onSaveOralExplain30) {
                onSaveOralExplain30(curLesson.id, {
                  unclear: false,
                  durationSec: used,
                  score: 92,
                  note: recallText.trim() || '30秒内口述清晰：讲清核心定理与适用边界',
                });
              } else {
                onSaveRecallScore(curLesson.id, 92, '30s口述清晰过关');
              }
            }}
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            30s 内讲清前提与结论（真会）
          </button>
          <button
            type="button"
            onClick={() => {
              setOralTimerRunning(false);
              const used = Math.max(8, 30 - oralSecLeft);
              if (onSaveOralExplain30) {
                onSaveOralExplain30(curLesson.id, {
                  unclear: true,
                  durationSec: used,
                  score: 48,
                  note: recallText.trim() || '合书 30 秒口述卡壳或说不清成立条件',
                });
              } else {
                onSaveRecallScore(curLesson.id, 48, '30s口述卡壳/不清（假会警报）');
              }
              setRecallShowKey(true);
            }}
            className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 font-bold text-red-800 hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            卡壳 / 讲不清边界（记假会警报）
          </button>
        </div>
      </div>

      <textarea
        rows={4}
        value={recallText}
        onChange={(e) => setRecallText(e.target.value)}
        placeholder="合书默写 / 口述提纲：1）这讲的底层主线是什么？2）核心公式怎么推导、适用边界是什么？3）最容易踩的坑在哪里？"
        className="w-full rounded-xl border border-slate-300 bg-slate-50/60 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setRecallShowKey((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-700 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-800 cursor-pointer whitespace-nowrap"
        >
          {recallShowKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{recallShowKey ? '收起标准要点对比' : '展开标准要点对比自检'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-500">白纸自评记入掌握度：</span>
          {[
            { score: 60, label: '60分 · 有印象' },
            { score: 85, label: '85分 · 主干过关' },
            { score: 100, label: '100分 · 完全默通' },
          ].map((item) => (
            <button
              key={item.score}
              type="button"
              onClick={() => onSaveRecallScore(curLesson.id, item.score, item.label)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-cyan-400 hover:bg-cyan-50 hover:text-cyan-800 cursor-pointer whitespace-nowrap"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {recallShowKey && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs text-slate-700">
          <div className="font-bold text-slate-900">本讲标准核心要点与避坑核对：</div>
          <pre className="whitespace-pre-wrap font-sans leading-relaxed text-slate-700">
            <SciText text={lessonSummaryText} />
          </pre>
        </div>
      )}
    </div>
  );
};
