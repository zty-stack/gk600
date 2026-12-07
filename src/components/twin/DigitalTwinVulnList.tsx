import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Crosshair,
  ShieldAlert,
} from 'lucide-react';
import { LESSON_MAP } from '../../data/curriculum';
import { SUBJECT_INK } from '../../data/meta';
import { PseudoCriterionId, SubjectKey } from '../../types/workbench';
import { DigitalTwinSnapshot, TwinVulnerabilityItem } from '../../utils/digitalTwinEngine';
import { PSEUDO_CRITERION_META } from '../../utils/questionTelemetry';
import { SciText } from '../../utils/sciText';

type CriterionFilter = 'all' | PseudoCriterionId;

interface DigitalTwinVulnListProps {
  snapshot: DigitalTwinSnapshot;
  subjFilter: 'all' | SubjectKey;
  filteredVulnerabilities: TwinVulnerabilityItem[];
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
  onOpenLesson?: (lessonId: string) => void;
  onOpenPractice?: (lessonId: string) => void;
  onResolveAlert?: (alertId: string) => void;
}

export const DigitalTwinVulnList: React.FC<DigitalTwinVulnListProps> = ({
  snapshot,
  subjFilter,
  filteredVulnerabilities,
  onSetPointMastery,
  onOpenLesson,
  onOpenPractice,
  onResolveAlert,
}) => {
  const [criterionFilter, setCriterionFilter] = useState<CriterionFilter>('all');
  const [showObservedCandidates, setShowObservedCandidates] = useState(false);

  const criterionCounts = useMemo(() => {
    const map: Record<PseudoCriterionId, number> = {
      rush_plus_variant_fail: 0,
      orig_right_variant_wrong: 0,
      oral_30s_unclear: 0,
      spaced_retrieval_fail: 0,
      context_transfer_collapse: 0,
    };
    snapshot.vulnerabilities
      .filter((v) => subjFilter === 'all' || v.subj === subjFilter)
      .forEach((v) => {
        v.triggeredCriteria.forEach((cid) => {
          map[cid] += 1;
        });
      });
    return map;
  }, [snapshot.vulnerabilities, subjFilter]);

  const visibleVulns = useMemo(() => {
    if (criterionFilter === 'all') return filteredVulnerabilities;
    return filteredVulnerabilities.filter((v) =>
      v.triggeredCriteria.includes(criterionFilter)
    );
  }, [filteredVulnerabilities, criterionFilter]);

  return (
    <div className="rounded-xl border border-rose-300 bg-rose-50/40 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-rose-950 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            红色「假会警报」清单（{visibleVulns.length} 项高危警报）
          </h3>
          <p className="text-xs text-rose-800/80 mt-0.5">
            按 5 项硬判据揪出伪掌握：原题对变式错 · 30秒口述不清 · 间隔提取失败 · 换情境就崩 · 用时极短+变式失守蒙对
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs">
          <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
            漏洞关闭率 {snapshot.closureRatePct}%（已消警 {snapshot.resolvedAlertsCount} 项）
          </span>
          <span className="font-bold text-rose-700">
            总潜在失分风险 {visibleVulns.reduce((a, b) => a + b.scoreAtRisk, 0).toFixed(1)} 分
          </span>
        </div>
      </div>

      {snapshot.isColdStartObservedOnly && (
        <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-950 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">
              冷启动期「待观察」策略生效中（当前累计已评估 {snapshot.totalAssessedCount}/{snapshot.coldStartThreshold} 题 · 前 {snapshot.coldStartThreshold} 题只静默观察，不拉红色假会警报）
            </span>
            {snapshot.observedVulnerabilities.length > 0 && (
              <button
                type="button"
                onClick={() => setShowObservedCandidates((v) => !v)}
                className="rounded border border-blue-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-50 cursor-pointer whitespace-nowrap"
              >
                {showObservedCandidates
                  ? '隐藏待观察候选'
                  : `静默观察候选 (${snapshot.observedVulnerabilities.length})`}
              </button>
            )}
          </div>
          {showObservedCandidates && snapshot.observedVulnerabilities.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
              {snapshot.observedVulnerabilities.slice(0, 6).map((ov) => (
                <div
                  key={ov.id}
                  className="rounded border border-blue-200 bg-white px-3 py-2 text-[11px] text-slate-700"
                >
                  <span className="font-bold text-slate-900">{ov.subjName}·{ov.chapName}</span> · {ov.kindLabel}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 text-xs">
        <button
          type="button"
          onClick={() => setCriterionFilter('all')}
          className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
            criterionFilter === 'all'
              ? 'border-rose-700 bg-rose-700 text-white'
              : 'border-rose-200 bg-white text-rose-800 hover:bg-rose-50'
          }`}
        >
          全部警报 ({snapshot.vulnerabilities.filter((v) => subjFilter === 'all' || v.subj === subjFilter).length})
        </button>
        {(Object.keys(PSEUDO_CRITERION_META) as PseudoCriterionId[]).map((cid) => {
          const meta = PSEUDO_CRITERION_META[cid];
          const cnt = criterionCounts[cid];
          return (
            <button
              key={cid}
              type="button"
              onClick={() => setCriterionFilter(cid)}
              className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap shrink-0 font-mono-num ${
                criterionFilter === cid
                  ? 'border-rose-700 bg-rose-700 text-white'
                  : 'border-rose-200 bg-white text-rose-800 hover:bg-rose-50'
              }`}
            >
              {meta.short} ({cnt})
            </button>
          );
        })}
      </div>

      {visibleVulns.length === 0 ? (
        <div className="rounded-lg border border-dashed border-rose-200 bg-white/80 p-5 text-xs text-slate-600 space-y-1.5">
          <div className="font-bold text-rose-900">
            {snapshot.isColdStartObservedOnly
              ? `冷启动安全观察中（已记录 ${snapshot.totalAssessedCount}/${snapshot.coldStartThreshold} 题），暂不发出红色误报`
              : '当前筛选下暂无「假会 / 蒙对 / 迁移失败」警报'}
          </div>
          <p className="leading-relaxed">
            系统交叉监测随堂自测、30 秒合书口述、跨天 FSRS/错题回炉与新情境题表现：达到校准阈值后，一旦触发「用时极短蒙对」「原题对变式错」「30s口述卡壳」「间隔后忘回」或「换情境崩溃」，这里会立即拉响红色警报。
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleVulns.slice(0, 15).map((v) => {
            const lesson = v.lessonId ? LESSON_MAP[v.lessonId] : undefined;
            const ink = SUBJECT_INK[v.subj];
            const dims = v.dimensions;
            return (
              <div
                key={v.id}
                className={`rounded-xl border p-4 space-y-2.5 ${
                  v.severity === 'critical'
                    ? 'border-rose-400 bg-white shadow-xs'
                    : 'border-rose-200 bg-white/95'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-rose-400 bg-rose-600 px-1.5 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shrink-0">
                      {v.severity === 'critical' ? '红色急警' : '假会警报'}
                    </span>
                    <span className="font-bold" style={{ color: ink }}>
                      {v.subjName}
                    </span>
                    {v.kcId && (
                      <span className="font-mono-num text-[11px] font-semibold text-blue-700">
                        {v.kcId}
                      </span>
                    )}
                    <span className="font-semibold text-slate-900">{v.chapName}</span>
                    <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-bold text-rose-900">
                      {v.kindLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono-num text-[11px]">
                    <span className="font-bold text-rose-700">风险 -{v.scoreAtRisk} 分</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-500">修补约 {v.patchCostMins} min</span>
                  </div>
                </div>

                {v.criteriaLabels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {v.criteriaLabels.map((lbl, idx) => (
                      <span
                        key={idx}
                        className="rounded border border-rose-200 bg-rose-50/70 px-2 py-0.5 font-semibold text-rose-800"
                      >
                        判据：{lbl}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-xs font-medium text-slate-800 leading-relaxed">
                  <SciText text={v.pointText} />
                </p>

                {dims && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                    <div>
                      <div className="flex justify-between text-slate-600">
                        <span>存储强度</span>
                        <span className="font-mono-num font-bold text-slate-900">{dims.storageStrength}</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-full bg-blue-600" style={{ width: `${dims.storageStrength}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-slate-600">
                        <span>提取强度</span>
                        <span className="font-mono-num font-bold text-slate-900">{dims.retrievalStrength}</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-full bg-cyan-600" style={{ width: `${dims.retrievalStrength}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-slate-600">
                        <span>迁移强度</span>
                        <span className={`font-mono-num font-bold ${dims.transferStrength < 55 ? 'text-rose-700' : 'text-slate-900'}`}>
                          {dims.transferStrength}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full ${dims.transferStrength < 55 ? 'bg-rose-600' : 'bg-indigo-600'}`}
                          style={{ width: `${dims.transferStrength}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-slate-600">
                        <span>稳定性</span>
                        <span className={`font-mono-num font-bold ${dims.stability < 60 ? 'text-rose-700' : 'text-slate-900'}`}>
                          {dims.stability}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full ${dims.stability < 60 ? 'bg-amber-600' : 'bg-emerald-600'}`}
                          style={{ width: `${dims.stability}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
                    <span className="font-semibold text-slate-500">假象信号：</span>
                    <span className="text-slate-800 font-medium">{v.illusionSignal}</span>
                  </div>
                  <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2">
                    <span className="font-semibold text-rose-800">失守实证：</span>
                    <span className="text-rose-950 font-medium">{v.collapseSignal}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    {onSetPointMastery && v.pointMastery === 2 && (
                      <button
                        type="button"
                        onClick={() => onSetPointMastery(v.chapId, v.ptIdx, 1)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer"
                      >
                        <ArrowDownRight className="h-3.5 w-3.5" />
                        <span>降级为「模糊」重算今日 ROI</span>
                      </button>
                    )}
                    {v.pointMastery < 2 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        已纳入薄弱队列（当前：{v.pointMastery === 1 ? '模糊' : '未掌握'}）
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {lesson && onOpenLesson && (
                      <button
                        type="button"
                        onClick={() => onOpenLesson(lesson.id)}
                        className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>回第 {lesson.no} 讲重推 + 30s口述</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                    {onOpenPractice && (
                      <button
                        type="button"
                        onClick={() => onOpenPractice(v.lessonId || '')}
                        className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                      >
                        <Crosshair className="h-3.5 w-3.5" />
                        <span>重刷变式/迁移题</span>
                      </button>
                    )}
                    {onResolveAlert && (
                      <button
                        type="button"
                        onClick={() => onResolveAlert(v.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>变式已通过 · 消警</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
