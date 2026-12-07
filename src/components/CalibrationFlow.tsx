import React, { useState } from 'react';
import {
  ALL_CHAPTERS,
  SUBJECT_ORDER,
  SUBJECTS,
  clamp,
  todayIso,
} from '../data/meta';
import { SubjectKey, WorkbenchState } from '../types/workbench';
import { Check, ChevronRight, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Modal } from './Modal';

interface CalibrationFlowProps {
  open: boolean;
  state: WorkbenchState;
  onClose: () => void;
  onApplyCalibration: (patch: {
    base: Record<SubjectKey, number>;
    stageTarget: Record<SubjectKey, number>;
    sprint: { startDate: string; examDate: string };
    weakChaps: string[];
  }) => void;
}

const TARGET_PRESETS: {
  id: string;
  label: string;
  totalLabel: string;
  scores: Record<SubjectKey, number>;
}[] = [
  {
    id: '600',
    label: '稳固 600 分档',
    totalLabel: '阶段 600 分基准',
    scores: { chinese: 115, math: 124, english: 117, phy: 73, chem: 84, bio: 87 },
  },
  {
    id: '640',
    label: '高分 640 冲刺',
    totalLabel: '中上强化目标',
    scores: { chinese: 120, math: 132, english: 126, phy: 82, chem: 90, bio: 90 },
  },
  {
    id: '680',
    label: '顶尖 680+ 拔高',
    totalLabel: '压轴满拿档',
    scores: { chinese: 126, math: 140, english: 134, phy: 92, chem: 94, bio: 94 },
  },
];

export const CalibrationFlow: React.FC<CalibrationFlowProps> = ({
  open,
  state,
  onClose,
  onApplyCalibration,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [baseScores, setBaseScores] = useState<Record<SubjectKey, number>>({ ...state.base });
  const [stageTarget, setStageTarget] = useState<Record<SubjectKey, number>>({
    ...(state.stageTarget || state.target),
  });
  const [weakChaps, setWeakChaps] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(state.sprint?.startDate || todayIso());
  const [examDate, setExamDate] = useState(state.sprint?.examDate || '2026-06-07');

  const currentBaseTotal = SUBJECT_ORDER.reduce((a, k) => a + (Number(baseScores[k]) || 0), 0);
  const currentTargetTotal = SUBJECT_ORDER.reduce((a, k) => a + (Number(stageTarget[k]) || 0), 0);

  const toggleWeakChap = (chapId: string) => {
    setWeakChaps((prev) =>
      prev.includes(chapId)
        ? prev.filter((id) => id !== chapId)
        : prev.length >= 4
        ? [...prev.slice(1), chapId]
        : [...prev, chapId]
    );
  };

  const handleFinish = () => {
    onApplyCalibration({
      base: baseScores,
      stageTarget,
      sprint: {
        startDate: startDate || todayIso(),
        examDate: examDate || '2026-06-07',
      },
      weakChaps,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="90 秒基线与薄弱点校准"
      subtitle="录入当前各科模考水平、圈选薄弱模块与冲刺起止日期，立即生成个人主线排序"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Stepper */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          {[
            { n: 1 as const, label: '1. 当前摸底与目标' },
            { n: 2 as const, label: '2. 圈选优先补弱项' },
            { n: 3 as const, label: '3. 设定冲刺周期' },
          ].map((item) => (
            <button
              key={item.n}
              type="button"
              onClick={() => setStep(item.n)}
              className={`rounded-lg border px-3 py-2 text-left font-semibold transition-colors cursor-pointer ${
                step === item.n
                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                  : step > item.n
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <div>
                当前总分 <strong className="font-mono-num text-slate-900">{currentBaseTotal}</strong>
                <span className="mx-2 text-slate-300">/</span>
                阶段目标 <strong className="font-mono-num text-blue-700">{currentTargetTotal}</strong>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TARGET_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setStageTarget({ ...p.scores })}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 cursor-pointer"
                  >
                    套用{p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SUBJECT_ORDER.map((sk) => {
                const sub = SUBJECTS[sk];
                return (
                  <div
                    key={sk}
                    className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span>{sub.name}</span>
                      <span className="font-mono-num text-slate-500">满分 {sub.full}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label className="space-y-1">
                        <span className="block text-[11px] text-slate-500">最近摸底</span>
                        <input
                          type="number"
                          min={0}
                          max={sub.full}
                          value={baseScores[sk]}
                          onChange={(e) =>
                            setBaseScores((prev) => ({
                              ...prev,
                              [sk]: clamp(Number(e.target.value) || 0, 0, sub.full),
                            }))
                          }
                          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono-num text-xs text-slate-900"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[11px] text-slate-500">阶段目标</span>
                        <input
                          type="number"
                          min={0}
                          max={sub.full}
                          value={stageTarget[sk]}
                          onChange={(e) =>
                            setStageTarget((prev) => ({
                              ...prev,
                              [sk]: clamp(Number(e.target.value) || 0, 0, sub.full),
                            }))
                          }
                          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono-num text-xs text-blue-800"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>勾选 1–4 个近期最常丢分的章节（也可跳过，直接按考频基线推荐）：</span>
              <span className="font-mono-num font-semibold text-blue-700">
                已选 {weakChaps.length}/4
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {ALL_CHAPTERS.slice(0, 28).map((ch) => {
                const picked = weakChaps.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleWeakChap(ch.id)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      picked
                        ? 'border-blue-500 bg-blue-50 text-blue-950 font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">
                      [{SUBJECTS[ch.subj].name}] {ch.name}
                    </span>
                    <span className="shrink-0 font-mono-num text-[11px] text-slate-500">
                      权 {ch.w}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                <span className="block font-semibold text-slate-800">冲刺起始日期</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono-num text-xs"
                />
              </label>
              <label className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                <span className="block font-semibold text-slate-800">目标考试日期</span>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono-num text-xs"
                />
              </label>
            </div>
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-950 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-blue-700" />
                <span>校准完成后将立即启用：</span>
              </div>
              <p className="text-blue-900">
                今日主线将按「前 30 天高产保底 + 4+1 恢复节律」自动排课，同时 ROI 提分性价比会优先置顶你勾选的薄弱章节。
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                上一步
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                稍后再填
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <span>下一步</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>保存基线并启用作战台</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export const CalibrationPromptStrip: React.FC<{ onOpen: () => void }> = ({ onOpen }) => (
  <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-2.5 text-xs text-blue-950">
      <SlidersHorizontal className="h-4 w-4 text-blue-700 shrink-0" />
      <span>
        尚未校准个人摸底基线：建议花 60 秒录入各科最近分数，让今日主线与提分性价比榜贴合你的真实差距。
      </span>
    </div>
    <button
      type="button"
      onClick={onOpen}
      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer shrink-0"
    >
      立即 60 秒校准
    </button>
  </div>
);
