import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GeneClusterSummary } from '../../data/questionGenes';
import { GeneClusterMethod, SubjectKey } from '../../types/workbench';
import { SciText } from '../../utils/sciText';
import { SUBJECTS } from '../../data/curriculum';

const CLUSTER_METHOD_LABEL: Record<GeneClusterMethod, string> = {
  manual_seed: '人工种子',
  rule_match: '规则匹配',
  vector_cluster: '向量聚类',
};

interface GeneClusterRefSectionProps {
  activeCluster?: GeneClusterSummary;
  coreModel: string;
  subj: SubjectKey;
  hasRealAction: boolean;
  onOpenRealAction: () => void;
}

export const GeneClusterRefSection: React.FC<GeneClusterRefSectionProps> = ({
  activeCluster,
  coreModel,
  subj,
  hasRealAction,
  onOpenRealAction,
}) => (
  <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h4 className="text-xs font-bold text-[#26231F]">
          真题归母题聚拢列表 · 均标注「考的是同一个模型」（共{' '}
          {activeCluster?.clusteredItems.length || 0} 题）
        </h4>
        <p className="text-[11px] text-[#5C564E] mt-0.5 font-mono-num">
          来源：高考真题 {activeCluster?.realCount || 0} · 四川特训{' '}
          {activeCluster?.drillCount || 0} · 地市模考{' '}
          {activeCluster?.municipalCount || 0} ｜ 聚拢路径：人工种子{' '}
          {activeCluster?.seedCount || 0} · 规则匹配{' '}
          {activeCluster?.ruleCount || 0} · 向量聚类补齐{' '}
          {activeCluster?.vectorCount || 0}
        </p>
      </div>
      {hasRealAction && (
        <button
          type="button"
          onClick={onOpenRealAction}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2DDD4] bg-[#F8F6F1] text-xs font-medium text-[#26231F] hover:border-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
        >
          在{SUBJECTS[subj].name}真题演练中刷同源题
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>

    {activeCluster && activeCluster.clusteredItems.length > 0 ? (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {activeCluster.clusteredItems.slice(0, 10).map((ref) => (
          <div
            key={`${ref.source}-${ref.id}`}
            className="rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-2.5 text-xs space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
              <span className="font-semibold text-[#26231F] truncate">
                {ref.sourceLabel} · {ref.no}
              </span>
              <span
                className={`shrink-0 ${
                  !ref.attempted
                    ? 'text-[#7C756A]'
                    : ref.isFalseMastery
                      ? 'text-rose-700 font-semibold'
                      : ref.ok
                        ? 'text-emerald-700 font-semibold'
                        : 'text-amber-700 font-semibold'
                }`}
              >
                {!ref.attempted
                  ? ref.type === 'open'
                    ? '解答题待练'
                    : '选择题待练'
                  : ref.isFalseMastery
                    ? '疑似假会'
                    : ref.ok
                      ? '真会通过'
                      : '已暴露待改错'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
              <span className="font-bold text-[#1D4ED8] truncate">
                考的是同一个模型：{ref.coreModel || coreModel}
              </span>
              <span className="font-mono-num text-[#5C564E] shrink-0">
                {CLUSTER_METHOD_LABEL[ref.clusterMethod]} {ref.similarityPct}%
              </span>
            </div>

            <p className="text-[11px] text-[#5C564E] line-clamp-2 leading-relaxed">
              <SciText text={ref.stem} />
            </p>
          </div>
        ))}
      </div>
    ) : (
      <div className="text-xs text-[#7C756A] py-3">
        当前筛选项下暂无匹配的真题引用，可直接利用上方母题与六轴滑块完成变形训练。
      </div>
    )}
  </div>
);
