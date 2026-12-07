import React from 'react';
import { SUBJECTS, SUBJECT_INK } from '../../data/curriculum';
import { getGeneMotherStructure } from '../../data/motherStructureRegistry';
import { GeneClusterSummary } from '../../data/questionGenes';
import { QuestionGene } from '../../types/workbench';
import { SciText } from '../../utils/sciText';

interface GeneCatalogPanelProps {
  genes: QuestionGene[];
  activeGeneId: string;
  clustersByGene: Record<string, GeneClusterSummary>;
  onSelectGene: (geneId: string) => void;
}

export const GeneCatalogPanel: React.FC<GeneCatalogPanelProps> = ({
  genes,
  activeGeneId,
  clustersByGene,
  onSelectGene,
}) => {
  return (
    <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl overflow-hidden">
      <div className="px-3.5 py-2.5 bg-[#F8F6F1] border-b border-[#E2DDD4] flex items-center justify-between">
        <span className="text-xs font-semibold text-[#26231F]">
          母题题根目录（{genes.length} 项）
        </span>
        <span className="text-[11px] text-[#5C564E]">点击切换母题卡</span>
      </div>
      <div className="max-h-[820px] overflow-y-auto divide-y divide-[#EDE8DF]">
        {genes.map((g) => {
          const isSelected = g.id === activeGeneId;
          const ink = SUBJECT_INK[g.subj];
          const cluster = clustersByGene[g.id];
          const ms = getGeneMotherStructure(g);
          const clusteredLen = cluster?.clusteredItems.length || 0;
          const mastery = cluster?.masteryRatePct ?? null;
          const falseCnt = cluster?.falseMasteryCount || 0;

          return (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelectGene(g.id)}
              className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                isSelected ? 'bg-[#F4EFE6]' : 'bg-[#FFFFFF] hover:bg-[#FAF8F4]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{ backgroundColor: ink }}
                  />
                  <span className="text-[11px] font-bold font-mono-num text-[#26231F]">
                    {g.code}
                  </span>
                  <span className="text-[11px] text-[#5C564E]">
                    {SUBJECTS[g.subj].name}
                  </span>
                </div>
                <span className="text-[11px] text-[#5C564E] font-mono-num">
                  {g.scoreStake}分 · 聚{clusteredLen}题
                </span>
              </div>

              <div className="mt-1 text-xs font-semibold text-[#26231F] leading-snug">
                {g.title}
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#1D4ED8] truncate">
                核心模型：<SciText text={ms.coreModel} />
              </div>

              {(mastery !== null || falseCnt > 0) && (
                <div className="mt-1 flex items-center gap-2 text-[11px] font-mono-num">
                  {mastery !== null && cluster && (
                    <span
                      className={
                        mastery >= 75
                          ? 'text-emerald-700 font-medium'
                          : mastery >= 45
                            ? 'text-amber-700 font-medium'
                            : 'text-rose-700 font-medium'
                      }
                    >
                      已练 {cluster.attemptedCount} 题 · 真实掌控 {mastery}%
                    </span>
                  )}
                  {falseCnt > 0 && (
                    <span className="text-rose-700 font-semibold">
                      · 虚假掌握 {falseCnt} 处
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
        {genes.length === 0 && (
          <div className="p-6 text-center text-xs text-[#7C756A]">
            没有匹配到母题基因，请清空搜索词或切换学科。
          </div>
        )}
      </div>
    </div>
  );
};
