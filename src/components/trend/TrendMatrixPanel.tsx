import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Flame, GitBranch, Target } from 'lucide-react';
import { resolveKcId } from '../../data/kcGraph';
import { SUBJECTS, SUBJECT_BG, SUBJECT_INK } from '../../data/meta';
import { SubjectKey, WorkbenchState } from '../../types/workbench';
import { SciText } from '../../utils/sciText';
import {
  computeHighProbabilityPredictions,
  computeTrendTagMatrix,
} from '../../utils/trendPredictor';

interface TrendMatrixPanelProps {
  state: WorkbenchState;
  onOpenLesson: (lessonId: string) => void;
  onOpenGenes: (geneId?: string) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onPinToRoi?: (kcOrChapKey: string) => void;
  onUpdateTrendFeedback?: (predictionId: string, status: 'pending' | 'hit' | 'miss') => void;
}

const ALL_SUBJ_FILTERS: { id: SubjectKey | 'all'; label: string }[] = [
  { id: 'all', label: '全科融合' },
  { id: 'phy', label: '物理' },
  { id: 'chem', label: '化学' },
  { id: 'bio', label: '生物' },
  { id: 'math', label: '数学' },
  { id: 'chinese', label: '语文' },
  { id: 'english', label: '英语' },
];

export const TrendMatrixPanel: React.FC<TrendMatrixPanelProps> = ({
  state,
  onOpenLesson,
  onOpenGenes,
  onOpenRealExam,
  onPinToRoi,
  onUpdateTrendFeedback,
}) => {
  const [trendSubjFilter, setTrendSubjFilter] = useState<SubjectKey | 'all'>('all');

  const predictions = useMemo(
    () => computeHighProbabilityPredictions(state, trendSubjFilter),
    [state, trendSubjFilter]
  );

  const trendMatrix = useMemo(
    () => computeTrendTagMatrix(trendSubjFilter),
    [trendSubjFilter]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
        <div>
          <b>考情口径说明：</b>
          基于 2011–2026 历年四川/新高考真题频次统计与你的个人错因加权排序，<b>仅作备考优先级参考，不作任何命题命中或保分承诺</b>。考后可点击下方按钮记录实际命题验证情况。
        </div>
        <span className="font-mono-num text-[11px] font-semibold text-amber-900 shrink-0">
          统计范围：2011–2026 真题 + 名市诊断
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {ALL_SUBJ_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setTrendSubjFilter(f.id)}
            className={`rounded-md border px-3 py-1.5 text-xs font-bold cursor-pointer ${
              trendSubjFilter === f.id
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-amber-600" />
            <span>近期重点复盘靶单（真题热度 × 轮动周期 × 个人薄弱度综合排序）</span>
          </h3>
          <span className="text-[11px] font-mono-num text-slate-500">
            Top {predictions.length} 备考关注点
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {predictions.map((card) => {
            const pinKey = card.linkedLessonId
              ? resolveKcId({ subj: card.subj, lessonId: card.linkedLessonId })
              : resolveKcId({ subj: card.subj });
            const isPinned = (state.pinnedRoiIds || []).includes(pinKey);
            const fbStatus = state.trendFeedback?.[card.id]?.status || 'pending';

            return (
              <div
                key={card.id}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-num rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-bold text-white">
                        #{String(card.rank).padStart(2, '0')}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[11px] font-bold shrink-0"
                        style={{
                          backgroundColor: SUBJECT_BG[card.subj],
                          color: SUBJECT_INK[card.subj],
                        }}
                      >
                        {SUBJECTS[card.subj].short}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 truncate">
                        <SciText text={card.title} />
                      </h4>
                    </div>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-bold border ${
                        card.predictedType === '持续升温'
                          ? 'border-red-200 bg-red-50 text-red-800'
                          : card.predictedType === '轮动回补窗口'
                            ? 'border-amber-200 bg-amber-50 text-amber-900'
                            : 'border-blue-200 bg-blue-50 text-blue-800'
                      }`}
                    >
                      {card.predictedType}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-100 bg-[#F8F6F1] p-2.5 text-center font-mono-num">
                    <div>
                      <div className="text-[11px] text-slate-500">考情态势</div>
                      <div className="text-xs font-bold text-red-700 mt-0.5">
                        {card.predictedType}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">个人薄弱度</div>
                      <div className="text-sm font-bold text-amber-800">
                        {card.personalWeaknessPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">综合备考指数</div>
                      <div className="text-sm font-bold text-slate-900">
                        {card.compositePriority}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{card.trendRationale}</p>

                  <div className="space-y-1.5 text-[11px]">
                    <div className="rounded border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-slate-700">
                      <b className="text-slate-900">设问演变：</b>
                      <SciText text={card.framingEvolution} />
                    </div>
                    <div className="rounded border border-blue-200 bg-blue-50/50 px-2.5 py-1.5 text-blue-950">
                      <b>常见迁移情境壳：</b>
                      {card.contextMigrationShell}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {onPinToRoi && (
                      <button
                        type="button"
                        onClick={() => onPinToRoi(pinKey)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-semibold cursor-pointer whitespace-nowrap ${
                          isPinned
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
                        }`}
                      >
                        <span>{isPinned ? `已汇入 ROI 优先池 (${pinKey})` : '汇入 ROI 候选池'}</span>
                      </button>
                    )}
                    {card.linkedLessonId && (
                      <button
                        type="button"
                        onClick={() => onOpenLesson(card.linkedLessonId!)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-800 hover:border-blue-500 cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="h-3.5 w-3.5 text-blue-700" />
                        <span>去精讲</span>
                      </button>
                    )}
                    {card.linkedGeneId && (
                      <button
                        type="button"
                        onClick={() => onOpenGenes(card.linkedGeneId)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-800 hover:border-blue-500 cursor-pointer whitespace-nowrap"
                      >
                        <GitBranch className="h-3.5 w-3.5 text-emerald-700" />
                        <span>母题变式</span>
                      </button>
                    )}
                    {card.linkedRealYear && onOpenRealExam && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenRealExam(card.linkedRealYear!, card.linkedLessonId || '')
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 font-semibold text-white hover:bg-slate-800 cursor-pointer ml-auto whitespace-nowrap"
                      >
                        <Target className="h-3.5 w-3.5" />
                        <span>练 {card.linkedRealYear} 对标真题</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {onUpdateTrendFeedback && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-slate-100">
                      <span className="text-slate-500">考后实际命题核验：</span>
                      <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5">
                        {(
                          [
                            { k: 'pending', label: '待考' },
                            { k: 'hit', label: '实考出现' },
                            { k: 'miss', label: '未出现' },
                          ] as const
                        ).map((st) => (
                          <button
                            key={st.k}
                            type="button"
                            onClick={() => onUpdateTrendFeedback(card.id, st.k)}
                            className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                              fbStatus === st.k
                                ? st.k === 'hit'
                                  ? 'bg-emerald-700 text-white'
                                  : st.k === 'miss'
                                    ? 'bg-rose-700 text-white'
                                    : 'bg-slate-900 text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              2011–2026 历年考点冷热演变与命题迁移矩阵
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              对比旧考纲时代（2011–16）、全国乙/甲卷转型期（2017–23）与四川新高考实卷期（2024–26）真实频次
            </p>
          </div>
          <span className="font-mono-num text-[11px] text-slate-500">
            共 {trendMatrix.length} 组动态聚类考点
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8F6F1] text-[11px] font-bold text-slate-600">
                <th className="py-2.5 px-3">学科 / 考点主题</th>
                <th className="py-2.5 px-2.5 text-center">2011–16</th>
                <th className="py-2.5 px-2.5 text-center">2017–23</th>
                <th className="py-2.5 px-2.5 text-center">2024–26</th>
                <th className="py-2.5 px-3">态势判断</th>
                <th className="py-2.5 px-3">最新年份</th>
                <th className="py-2.5 px-3">直达</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trendMatrix.slice(0, 24).map((row) => (
                <tr key={`${row.subj}-${row.tag}`} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-medium text-slate-900">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded px-1.5 py-0.5 text-[11px] font-bold shrink-0"
                        style={{
                          backgroundColor: SUBJECT_BG[row.subj],
                          color: SUBJECT_INK[row.subj],
                        }}
                      >
                        {SUBJECTS[row.subj].short}
                      </span>
                      <span>
                        <SciText text={row.tag} />
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono-num text-slate-500">
                    {row.earlyCount}
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono-num text-slate-700">
                    {row.midCount}
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono-num font-bold text-blue-700">
                    {row.recentCount}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold ${
                        row.momentumLabel === '持续升温'
                          ? 'bg-red-50 text-red-800 border border-red-200'
                          : row.momentumLabel === '轮动回补窗口'
                            ? 'bg-amber-50 text-amber-900 border border-amber-200'
                            : row.momentumLabel === '新高考稳态高频'
                              ? 'bg-blue-50 text-blue-800 border border-blue-200'
                              : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {row.momentumLabel}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-[11px] text-slate-600">
                    {row.latestYears.join(' · ')}
                  </td>
                  <td className="py-2.5 px-3">
                    {row.linkedRealYear && onOpenRealExam && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenRealExam(row.linkedRealYear!, row.linkedLessonId || '')
                        }
                        className="text-blue-700 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                      >
                        真题 →
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
