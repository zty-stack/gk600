import React from 'react';
import { SUBJECTS } from '../../data/curriculum';
import { RubricLossLogEntry } from '../../types/workbench';
import { SUBJECT_RUBRIC_PRESETS, SubjectRubricPreset } from '../../utils/rubricGrader';
import { SciText } from '../../utils/sciText';
import { ExaminerGraderPanel } from '../ExaminerGraderPanel';

interface GeneRubricSandboxTabProps {
  activePreset: SubjectRubricPreset;
  onSelectPreset: (presetId: string) => void;
  rubricLossLogs?: RubricLossLogEntry[];
  onRecordRubricLoss?: (entries: RubricLossLogEntry[]) => void;
}

export const GeneRubricSandboxTab: React.FC<GeneRubricSandboxTabProps> = ({
  activePreset,
  onSelectPreset,
  rubricLossLogs,
  onRecordRubricLoss,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#26231F]">
              分学科标答拆解与三色采分气泡阅卷沙盒
            </h3>
            <p className="text-xs text-[#5C564E] mt-0.5">
              切换物理/化学/生物/语文典型大题示范，或点击下方「拆解自定义标答」输入任意题目标答与学生手写/OCR作答。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {SUBJECT_RUBRIC_PRESETS.map((preset) => {
              const active = preset.id === activePreset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#26231F] text-white border-[#26231F]'
                      : 'bg-[#F8F6F1] text-[#26231F] border-[#E2DDD4] hover:border-[#9E978D]'
                  }`}
                >
                  {SUBJECTS[preset.subj].name}示范
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3 space-y-1.5 text-xs">
          <div className="font-semibold text-[#1D4ED8]">{activePreset.label}</div>
          <p className="text-[#26231F] leading-relaxed">
            <span className="font-semibold">示例题干：</span>
            <SciText text={activePreset.questionStem} />
          </p>
        </div>
      </div>

      <ExaminerGraderPanel
        key={`sandbox-${activePreset.id}`}
        rubricKey={`sandbox-${activePreset.id}`}
        subj={activePreset.subj}
        steps={activePreset.steps}
        sampleSkippedAnswer={activePreset.sampleSkippedAnswer}
        sampleFlawedAnswer={activePreset.sampleFlawedAnswer}
        sampleStandardAnswer={activePreset.sampleStandardAnswer}
        initialStudentAnswer={activePreset.sampleSkippedAnswer}
        rubricLossLogs={rubricLossLogs}
        onRecordRubricLoss={onRecordRubricLoss}
      />
    </div>
  );
};
