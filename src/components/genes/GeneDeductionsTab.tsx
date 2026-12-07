import React from 'react';
import { CheckCircle2, Scale } from 'lucide-react';
import { SUBJECTS, SUBJECT_INK } from '../../data/curriculum';
import { DeductionPhraseEntry } from '../../types/workbench';
import { SciText } from '../../utils/sciText';

interface GeneDeductionsTabProps {
  entries: DeductionPhraseEntry[];
}

export const GeneDeductionsTab: React.FC<GeneDeductionsTabProps> = ({ entries }) => {
  return (
    <div className="space-y-3">
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-rose-700" />
          <span className="text-xs font-bold text-[#26231F]">
            常见扣分话术对照库（重点攻坚：物理大题原始方程、化工流程微观答因、生物实验设计对照）
          </span>
        </div>
        <span className="text-[11px] text-[#5C564E] font-mono-num">
          共展示 {entries.length} 条阅卷硬规
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {entries.map((entry) => {
          const ink = SUBJECT_INK[entry.subj];
          return (
            <div
              key={entry.id}
              className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span
                      className="w-2 h-2 rounded-xs"
                      style={{ backgroundColor: ink }}
                    />
                    <span style={{ color: ink }}>{SUBJECTS[entry.subj].name}</span>
                    <span className="text-[#5C564E]">· {entry.category}</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#26231F] mt-1">
                    {entry.title}
                  </h4>
                </div>
                <span className="text-xs font-bold text-rose-700 font-mono-num shrink-0 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                  {entry.typicalLoss}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-2.5">
                  <div className="text-[11px] font-semibold text-rose-800 mb-1">
                    考生踩坑低分表达（阅卷必扣）
                  </div>
                  <p className="text-[#26231F] leading-relaxed">
                    <SciText text={entry.studentFlawedPhrase} />
                  </p>
                </div>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-800 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>阅卷满分标准话术</span>
                  </div>
                  <p className="text-[#26231F] leading-relaxed">
                    <SciText text={entry.examinerStandardPhrase} />
                  </p>
                </div>

                <div className="rounded-lg border border-[#E2DDD4] bg-[#F8F6F1] p-2.5 text-[11px] text-[#5C564E] leading-relaxed">
                  <span className="font-semibold text-[#26231F]">判分红线：</span>
                  <SciText text={entry.gradingRule} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
