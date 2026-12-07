import React, { useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  Layers,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { SUBJECT_INK } from '../../data/meta';
import { useDigitalTwin } from '../../hooks/useDigitalTwin';
import {
  CognitiveMasteryClass,
  KcMemoryDimensions,
  SubjectKey,
  WorkbenchState,
} from '../../types/workbench';
import {
  MASTERY_CLASS_META,
  PSEUDO_CRITERION_META,
  QuestionTwinCornerBadge,
} from '../../utils/questionTelemetry';
import { SciText } from '../../utils/sciText';
import { DigitalTwinForecastChart } from './twin/DigitalTwinForecastChart';
import { DigitalTwinVulnList } from './twin/DigitalTwinVulnList';

interface DigitalTwinPanelProps {
  state: WorkbenchState;
  subjFilter?: 'all' | SubjectKey;
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
  onOpenLesson?: (lessonId: string) => void;
  onOpenPractice?: (lessonId: string) => void;
  onResolveAlert?: (alertId: string) => void;
}

type QuadFilter = 'all' | CognitiveMasteryClass;
type KcVerdictType = KcMemoryDimensions['verdict'];
type VerdictFilter = 'all' | KcVerdictType;

const VERDICT_META: Record<KcVerdictType, { badgeCls: string; barCls: string }> = {
  true_mastery: {
    badgeCls: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    barCls: 'bg-emerald-600',
  },
  pseudo_mastery: {
    badgeCls: 'border-red-300 bg-red-50 text-red-800',
    barCls: 'bg-red-500',
  },
  lucky_guess: {
    badgeCls: 'border-rose-400 bg-rose-50 text-rose-900',
    barCls: 'bg-rose-600',
  },
  transfer_failure: {
    badgeCls: 'border-rose-400 bg-rose-100/80 text-rose-950',
    barCls: 'bg-rose-700',
  },
  untested: {
    badgeCls: 'border-slate-200 bg-slate-50 text-slate-600',
    barCls: 'bg-slate-400',
  },
};

export const DigitalTwinPanel: React.FC<DigitalTwinPanelProps> = ({
  state,
  subjFilter = 'all',
  onSetPointMastery,
  onOpenLesson,
  onOpenPractice,
  onResolveAlert,
}) => {
  const snapshot = useDigitalTwin(state);
  const [quadFilter, setQuadFilter] = useState<QuadFilter>('all');
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>('all');

  const filteredVulnerabilities = useMemo(
    () =>
      snapshot.vulnerabilities.filter(
        (v) => subjFilter === 'all' || v.subj === subjFilter
      ),
    [snapshot.vulnerabilities, subjFilter]
  );

  const filteredKcDimensions = useMemo(() => {
    const order: Record<KcVerdictType, number> = {
      transfer_failure: 0,
      lucky_guess: 1,
      pseudo_mastery: 2,
      true_mastery: 3,
      untested: 4,
    };
    return snapshot.kcDimensionsList
      .filter((k) => {
        if (subjFilter !== 'all' && k.subj !== subjFilter) return false;
        if (verdictFilter !== 'all' && k.verdict !== verdictFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (order[a.verdict] !== order[b.verdict]) {
          return order[a.verdict] - order[b.verdict];
        }
        return a.stability - b.stability;
      });
  }, [snapshot.kcDimensionsList, subjFilter, verdictFilter]);

  const filteredEvaluated = useMemo(
    () =>
      snapshot.evaluatedItems.filter((it) => {
        if (subjFilter !== 'all' && it.subj !== subjFilter) return false;
        if (quadFilter !== 'all' && it.masteryClass !== quadFilter) return false;
        return true;
      }),
    [snapshot.evaluatedItems, subjFilter, quadFilter]
  );

  const filteredCounts = useMemo(() => {
    const base = { true_mastery: 0, pseudo_mastery: 0, lucky_guess: 0, unmastered: 0 };
    snapshot.evaluatedItems.forEach((it) => {
      if (subjFilter !== 'all' && it.subj !== subjFilter) return;
      base[it.masteryClass] += 1;
    });
    return base;
  }, [snapshot.evaluatedItems, subjFilter]);

  const totalFilteredCount =
    filteredCounts.true_mastery +
    filteredCounts.pseudo_mastery +
    filteredCounts.lucky_guess +
    filteredCounts.unmastered;

  return (
    <div className="space-y-6">
      {/* 4-Metric Digital Twin Hero Strip (Score Intervals, not single point) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">当下真实得分预测区间</span>
            <Activity className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-slate-900">
              {snapshot.effectiveBandNow[0]}–{snapshot.effectiveBandNow[1]}
            </span>
            <span className="text-xs font-semibold text-slate-600">分</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed font-mono-num">
            表面虚分区间 {snapshot.surfaceBandNow[0]}–{snapshot.surfaceBandNow[1]} · 稳固度{' '}
            {snapshot.behaviorProfile.totalAssessedCount > 0
              ? `${snapshot.trueStabilityPct}%`
              : '待采集'}
          </p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-rose-800">
            <span className="font-semibold">红色假会警报与脆弱敞口</span>
            <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-rose-700">
              -{snapshot.volatileScoreRisk.toFixed(1)}
            </span>
            <span className="text-xs font-medium text-rose-900">分考场易失守敞口</span>
          </div>
          <p className="text-[11px] text-rose-800/90 leading-relaxed font-mono-num">
            {snapshot.isColdStartObservedOnly
              ? `前 ${snapshot.coldStartThreshold} 题仅观察 (${snapshot.totalAssessedCount}/${snapshot.coldStartThreshold})`
              : `警报 ${filteredVulnerabilities.length} 项 · 漏洞关闭率 ${snapshot.closureRatePct}%`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">答题行为遥测画像</span>
            <Clock className="h-3.5 w-3.5 text-cyan-700" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-slate-900">
              {snapshot.behaviorProfile.telemetryCount > 0
                ? `${snapshot.behaviorProfile.avgTimeSec}s`
                : '0 题'}
            </span>
            <span className="font-mono-num text-xs text-slate-500">
              均题时 · 停顿 {snapshot.behaviorProfile.avgPauses} 处 · 改选 {snapshot.behaviorProfile.totalSwitches} 次
            </span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed truncate font-mono-num" title={snapshot.behaviorProfile.switchVerdict}>
            求助 {snapshot.behaviorProfile.helpRatePct}% · 看解析 {snapshot.behaviorProfile.explainViewPct}% · 草稿 {snapshot.behaviorProfile.scratchpadRatePct}% · {snapshot.behaviorProfile.switchVerdict}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">7 天纠偏后预测分数区间</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-emerald-700">
              {snapshot.forecastDay7CorrectedBand[0]}–{snapshot.forecastDay7CorrectedBand[1]}
            </span>
            <span className="text-xs font-medium text-slate-600">
              分（净差 +{snapshot.netDelta7Day.toFixed(1)}）
            </span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed font-mono-num">
            放任假会区间 {snapshot.forecastDay7UncorrectedBand[0]}–{snapshot.forecastDay7UncorrectedBand[1]} 分 · 波动 ±{snapshot.examSwingAmplitude}
          </p>
        </div>
      </div>

      <DigitalTwinForecastChart snapshot={snapshot} />

      <DigitalTwinVulnList
        snapshot={snapshot}
        subjFilter={subjFilter}
        filteredVulnerabilities={filteredVulnerabilities}
        onSetPointMastery={onSetPointMastery}
        onOpenLesson={onOpenLesson}
        onOpenPractice={onOpenPractice}
        onResolveAlert={onResolveAlert}
      />

      {/* Per-KC 4D Memory & Transfer Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-600" />
              KC 四维学情状态（存储强度 / 提取强度 / 迁移强度 / 稳定性）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              每个知识点单独存储四维分值，精准区分「真会 / 假会 / 蒙对 / 换情境迁移失败」
            </p>
          </div>
          <div className="flex flex-wrap gap-1 text-xs">
            {(
              [
                { id: 'all', label: '全部状态' },
                { id: 'transfer_failure', label: '迁移失败' },
                { id: 'lucky_guess', label: '蒙对' },
                { id: 'pseudo_mastery', label: '假会' },
                { id: 'true_mastery', label: '真会' },
              ] as { id: VerdictFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setVerdictFilter(tab.id)}
                className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  verdictFilter === tab.id
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">KC 节点与教材页</th>
                <th className="py-2 pr-3">判定结论</th>
                <th className="py-2 pr-3">存储强度</th>
                <th className="py-2 pr-3">提取强度</th>
                <th className="py-2 pr-3">迁移强度</th>
                <th className="py-2 pr-3">稳定性</th>
                <th className="py-2">触发判据 / 复练</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredKcDimensions.slice(0, 18).map((row) => {
                const vMeta = VERDICT_META[row.verdict];
                return (
                  <tr key={row.kcId} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold" style={{ color: SUBJECT_INK[row.subj] }}>
                          {row.subjName}
                        </span>
                        <span className="font-mono-num text-[11px] font-semibold text-blue-700">
                          {row.kcId}
                        </span>
                      </div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        <SciText text={row.title} />
                      </div>
                      <div className="text-[11px] text-slate-500">{row.textbookPages}</div>
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${vMeta.badgeCls}`}>
                        {row.verdictLabel}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num font-bold text-slate-900">
                      {row.storageStrength}
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num font-bold text-cyan-800">
                      {row.retrievalStrength}
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num font-bold">
                      <span className={row.transferStrength < 55 ? 'text-rose-700' : 'text-indigo-800'}>
                        {row.transferStrength}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num font-bold">
                      <span className={row.stability < 60 ? 'text-rose-700' : 'text-emerald-700'}>
                        {row.stability}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {row.triggeredCriteria.length > 0 ? (
                            row.triggeredCriteria.map((cid) => (
                              <span
                                key={cid}
                                className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-800"
                              >
                                {PSEUDO_CRITERION_META[cid].short}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-slate-400">四维无警报</span>
                          )}
                        </div>
                        {row.lessonId && onOpenLesson && (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(row.lessonId!)}
                            className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                          >
                            回第{row.lessonNo}讲 →
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom 2-Col */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                真会 / 假会 / 蒙对 / 未掌握 · 题目行为明细
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                每题自动附加孪生角标（如「这题你蒙对了」「假会警报」「迁移失守」）与用时停顿记录
              </p>
            </div>
            <div className="flex flex-wrap gap-1 text-xs">
              {(
                [
                  { id: 'all', label: `全部 (${totalFilteredCount})` },
                  { id: 'true_mastery', label: `真会 (${filteredCounts.true_mastery})` },
                  { id: 'pseudo_mastery', label: `假会 (${filteredCounts.pseudo_mastery})` },
                  { id: 'lucky_guess', label: `蒙对 (${filteredCounts.lucky_guess})` },
                  { id: 'unmastered', label: `未掌握 (${filteredCounts.unmastered})` },
                ] as { id: QuadFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQuadFilter(tab.id)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer font-mono-num ${
                    quadFilter === tab.id
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEvaluated.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              当前筛选条件下暂无已评估题目记录。
            </div>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {filteredEvaluated.slice(0, 40).map((it) => {
                const meta = MASTERY_CLASS_META[it.masteryClass];
                return (
                  <div
                    key={it.key}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <QuestionTwinCornerBadge resolvedEvent={it} />
                        <span className="font-bold" style={{ color: SUBJECT_INK[it.subj] }}>
                          {it.subjName}
                        </span>
                        {it.kcId && (
                          <span className="font-mono-num text-[11px] font-semibold text-blue-700">
                            {it.kcId}
                          </span>
                        )}
                        <span className="font-semibold text-slate-900 truncate">
                          {it.label}
                        </span>
                        {it.difficultyLabel && (
                          <span className="text-[11px] text-slate-500">
                            · {it.difficultyLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-2">
                        <span>{it.reasonText}</span>
                        {it.trap && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-rose-700 font-medium">错因：{it.trap}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 font-mono-num text-[11px] shrink-0">
                      {it.hasTelemetry ? (
                        <span className="text-slate-600">
                          {it.timeSec}s · 停顿{it.pauseCount || 0} · 改选{it.answerSwitches}
                          {it.helpRequested ? ' · 求助' : ''}
                          {it.viewedExplanation ? ' · 看解析' : ''}
                          {it.hasScratchpad ? ' · 草稿' : ''}
                        </span>
                      ) : (
                        <span className="text-slate-400">历史记录</span>
                      )}
                      <span className={`font-bold ${meta.textCls}`}>
                        稳固 {it.stabilityScore}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4 text-rose-600" /> 高频错因根因统计
            </h3>
            <span className="font-mono-num text-xs text-slate-500">
              Top {snapshot.behaviorProfile.topTraps.length}
            </span>
          </div>

          {snapshot.behaviorProfile.topTraps.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-xs text-slate-500">
              暂无错因样本。作答出错或记录主观大题错因后，系统会自动汇总“概念混淆 / 推导跳步 / 审题失误”等真实诱因。
            </div>
          ) : (
            <div className="space-y-3">
              {snapshot.behaviorProfile.topTraps.map((row) => (
                <div
                  key={row.trap}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{row.trap}</span>
                    <span className="font-mono-num font-bold text-rose-700">
                      {row.count} 次 ({row.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-rose-500"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{row.advice}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
