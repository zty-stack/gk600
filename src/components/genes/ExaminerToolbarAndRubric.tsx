import React from 'react';
import {
  ArrowRight,
  Camera,
  Eraser,
  Loader2,
  Scale,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_ORDER } from '../../data/curriculum';
import {
  ScoringPointStep,
  SubjectKey,
} from '../../types/workbench';

const CIRCLE_NUMS = ['①', '②', '③', '④', '⑤', '⑥'];

export interface CustomRubricState {
  open: boolean;
  subj: SubjectKey;
  stdText: string;
  totalPts: number;
  steps: ScoringPointStep[] | null;
}

interface ExaminerToolbarAndRubricProps {
  activeSubj: SubjectKey;
  activeSteps: ScoringPointStep[];
  totalScore: number;
  ocrLoading: boolean;
  ocrInputRef: React.RefObject<HTMLInputElement | null>;
  customRubric: CustomRubricState;
  onProcessAnswerImage: (file: File) => void;
  onFillText: (text: string) => void;
  onClearAll: () => void;
  onSelectBubble: (stepId: string) => void;
  onToggleCustomOpen: () => void;
  onChangeCustomRubric: React.Dispatch<React.SetStateAction<CustomRubricState>>;
  onApplyCustomSplit: () => void;
  onRestoreDefaultSteps: () => void;
  synthesizedSkipSample: string;
  sampleFlawedAnswer: string;
  sampleStandardAnswer: string;
}

export const ExaminerToolbarAndRubric: React.FC<ExaminerToolbarAndRubricProps> = ({
  activeSubj,
  activeSteps,
  totalScore,
  ocrLoading,
  ocrInputRef,
  customRubric,
  onProcessAnswerImage,
  onFillText,
  onClearAll,
  onSelectBubble,
  onToggleCustomOpen,
  onChangeCustomRubric,
  onApplyCustomSplit,
  onRestoreDefaultSteps,
  synthesizedSkipSample,
  sampleFlawedAnswer,
  sampleStandardAnswer,
}) => (
  <>
    <div className="px-4 py-3 bg-[#F8F6F1] border-b border-[#E2DDD4] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Scale className="w-4 h-4 text-[#1D4ED8] shrink-0" />
          <span className="text-xs font-semibold text-[#26231F] tracking-wide">
            阅卷人采分诊断 · 三色气泡与标答升格
          </span>
          <span className="text-[11px] text-[#5C564E] font-mono-num">
            {SUBJECTS[activeSubj].name} · {activeSteps.length} 个采分点 · 满分 {totalScore} 分
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => ocrInputRef.current?.click()}
            disabled={ocrLoading}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border border-blue-300 bg-blue-50 text-blue-900 hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {ocrLoading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Camera className="w-3 h-3" />
            )}
            上传作答图 OCR
          </button>
          <input
            ref={ocrInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onProcessAnswerImage(file);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => onFillText(synthesizedSkipSample)}
            className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            填入跳步/合并式答法
          </button>
          <button
            type="button"
            onClick={() => onFillText(sampleFlawedAnswer)}
            className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            填入缺条件/不规范答法
          </button>
          <button
            type="button"
            onClick={() => onFillText(sampleStandardAnswer)}
            className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            填入满分规范答法
          </button>
          <button
            type="button"
            onClick={onToggleCustomOpen}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              customRubric.open || customRubric.steps
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                : 'border-[#E2DDD4] bg-white text-[#26231F] hover:border-[#9E978D]'
            }`}
          >
            {customRubric.steps ? '已启用自定义拆解' : '拆解自定义标答'}
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded-md border border-[#E2DDD4] bg-[#FFFFFF] text-[#5C564E] hover:text-[#26231F] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eraser className="w-3 h-3" />
            清空
          </button>
        </div>
      </div>

      {/* Ordered Scoring Pipeline Strip */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-[#5C564E] font-medium mr-1">有序采分链：</span>
        {activeSteps.map((st, idx) => (
          <React.Fragment key={st.id}>
            <button
              type="button"
              onClick={() => onSelectBubble(st.id)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E2DDD4] bg-white text-[#26231F] hover:border-[#1D4ED8] cursor-pointer transition-colors whitespace-nowrap"
              title={st.strictRule || st.deductionNote}
            >
              <span className="font-semibold">
                {CIRCLE_NUMS[idx] || `${idx + 1}.`}{' '}
                {st.stageLabel ||
                  st.title.replace(/^[①②③④⑤⑥\d.\s]+/, '').slice(0, 10)}
              </span>
              <span className="font-mono-num text-[#1D4ED8] font-semibold">
                {st.points}分
              </span>
            </button>
            {idx < activeSteps.length - 1 && (
              <ArrowRight className="w-3 h-3 text-[#9E978D] shrink-0" />
            )}
          </React.Fragment>
        ))}
        {activeSteps.some((s) => s.strictRule) && (
          <span className="ml-auto text-[11px] font-medium text-rose-700">
            红线：
            {activeSteps.find((s) => s.strictRule?.includes('原始公式'))?.strictRule ||
              activeSteps.find((s) => s.strictRule)?.strictRule}
          </span>
        )}
      </div>
    </div>

    {customRubric.open && (
      <div className="mx-4 mt-4 rounded-lg border border-blue-200 bg-blue-50/40 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#26231F]">
            把任意标准答案拆成有序采分点
          </span>
          <div className="flex items-center gap-2 text-xs">
            <select
              value={customRubric.subj}
              onChange={(e) =>
                onChangeCustomRubric((prev) => ({
                  ...prev,
                  subj: e.target.value as SubjectKey,
                }))
              }
              className="rounded border border-[#E2DDD4] bg-white px-2 py-1 text-xs text-[#26231F]"
            >
              {SUBJECT_ORDER.map((s) => (
                <option key={s} value={s}>
                  {SUBJECTS[s].name}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1 text-[11px] text-[#5C564E]">
              总分
              <input
                type="number"
                min={2}
                max={30}
                value={customRubric.totalPts}
                onChange={(e) =>
                  onChangeCustomRubric((prev) => ({
                    ...prev,
                    totalPts: Math.max(2, Number(e.target.value) || 10),
                  }))
                }
                className="w-14 rounded border border-[#E2DDD4] bg-white px-1.5 py-0.5 text-xs font-mono-num text-[#26231F]"
              />
            </label>
          </div>
        </div>
        <textarea
          rows={3}
          value={customRubric.stdText}
          onChange={(e) =>
            onChangeCustomRubric((prev) => ({ ...prev, stdText: e.target.value }))
          }
          placeholder="粘贴标准答案（建议用换行、分号或 ①②③④ 分段，例如：① 对物块受力分析（2分）；② 由牛顿第二定律 F = ma（3分）；③ 代入得 a = 5（3分）；④ 结论 v = 15 m/s（2分））"
          className="w-full rounded-md border border-[#E2DDD4] bg-white px-3 py-2 text-xs text-[#26231F] focus:outline-none focus:border-[#1D4ED8]"
        />
        <div className="flex items-center justify-end gap-2">
          {customRubric.steps && (
            <button
              type="button"
              onClick={onRestoreDefaultSteps}
              className="px-2.5 py-1 text-[11px] rounded border border-[#E2DDD4] bg-white text-[#5C564E] hover:text-[#26231F] cursor-pointer"
            >
              恢复当前题目采分点
            </button>
          )}
          <button
            type="button"
            onClick={onApplyCustomSplit}
            disabled={!customRubric.stdText.trim()}
            className="px-3 py-1 text-[11px] font-semibold rounded bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
          >
            立即拆解并启用判分
          </button>
        </div>
      </div>
    )}
  </>
);
