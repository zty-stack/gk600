import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Filter,
  GitBranch,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  CAUSAL_BRANCH_META,
  computeErrorImmunitySnapshot,
  getSubjectBadgeList,
} from '../utils/errorImmunityEngine';
import {
  CausalBranchId,
  CausalNodeStats,
  CausalRootId,
  WorkbenchState,
} from '../types/workbench';
import { SciText } from '../utils/sciText';

const BRANCH_ACCENT_COLOR: Record<CausalBranchId, string> = {
  knowledge: '#4338ca',
  reading: '#b45309',
  calculation: '#be123c',
  expression: '#7e22ce',
  time: '#0e7490',
  mindset: '#047857',
};

interface ErrorImmunityPanelProps {
  state: WorkbenchState;
  onRecordImmunityCheck: (rootId: CausalRootId) => void;
  onFilterMistakesByRoot: (rootId: CausalRootId) => void;
  onOpenStrategyEngine?: () => void;
}

export const ErrorImmunityPanel: React.FC<ErrorImmunityPanelProps> = ({
  state,
  onRecordImmunityCheck,
  onFilterMistakesByRoot,
  onOpenStrategyEngine,
}) => {
  const snapshot = useMemo(() => computeErrorImmunitySnapshot(state), [state]);
  const [selectedBranch, setSelectedBranch] = useState<CausalBranchId>('reading');
  const [onlyActiveNodes, setOnlyActiveNodes] = useState(false);
  const [expandedRootId, setExpandedRootId] = useState<CausalRootId | null>(
    snapshot.priorityTargets[0]?.def.id || null
  );

  // Sync default selectedBranch to highest-risk branch on first non-empty mount
  const activeBranchObj = useMemo(
    () =>
      snapshot.branches.find((b) => b.branchId === selectedBranch) ||
      snapshot.branches[0],
    [snapshot.branches, selectedBranch]
  );

  const visibleBranchNodes = useMemo(() => {
    const list = activeBranchObj?.nodes || [];
    return onlyActiveNodes ? list.filter((n) => n.incidentCount > 0) : list;
  }, [activeBranchObj, onlyActiveNodes]);

  const statusBadge = (node: CausalNodeStats) => {
    if (node.status === 'recurring_critical') {
      return (
        <span className="rounded border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-800">
          高频复发 · 重点打击
        </span>
      );
    }
    if (node.status === 'immunized') {
      return (
        <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
          已建立免疫
        </span>
      );
    }
    if (node.status === 'watching') {
      return (
        <span className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
          偶发观察中
        </span>
      );
    }
    return (
      <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
        暂未触雷
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* KPI Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-blue-700" />
              <span>错因因果树 & 跨题复发免疫引擎</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              错题本的终点不是攒题，而是消灭会跨科重复犯的同一根因。系统已自动降噪单次偶发手滑，仅针对根因建立免疫卡（不每错 1 题建新卡），连续 {snapshot.cleanStreakTarget ?? 3} 次不再犯即达成免疫。
            </p>
          </div>
          {onOpenStrategyEngine && (
            <button
              type="button"
              onClick={onOpenStrategyEngine}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
            >
              <span>同步到临场考场时间策略</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono-num">
          <div className="rounded-lg border border-slate-200 bg-[#FDFBF7] p-3">
            <div className="text-[11px] text-slate-500">已归因错因事件流</div>
            <div className="mt-1 text-xl font-bold text-slate-900">
              {snapshot.totalIncidents}{' '}
              <span className="text-xs font-normal text-slate-500">次记录</span>
            </div>
          </div>
          <div className="rounded-lg border border-red-200 bg-red-50/40 p-3">
            <div className="text-[11px] text-red-700 font-semibold">
              高频复发根因（重点打击）
            </div>
            <div className="mt-1 text-xl font-bold text-red-700">
              {snapshot.activeRecurringNodesCount}{' '}
              <span className="text-xs font-normal">个根因</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FDFBF7] p-3">
            <div className="text-[11px] text-slate-500">已自动过滤偶发失误</div>
            <div className="mt-1 text-xl font-bold text-slate-700">
              {snapshot.singleOffFilteredCount}{' '}
              <span className="text-xs font-normal text-slate-500">个低优先节点</span>
            </div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
            <div className="text-[11px] text-emerald-800 font-semibold">
              全局根因免疫力 / 风险失分
            </div>
            <div className="mt-1 text-xl font-bold text-emerald-700">
              {snapshot.overallImmunityPct}%{' '}
              <span className="text-xs font-normal text-amber-700">
                (-{snapshot.totalLeakScoreAtRisk}分敞口 · 挂载 {snapshot.kcErrorBank.length} 个 KC)
              </span>
            </div>
          </div>
        </div>

        {snapshot.kcErrorBank.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-[#FDFBF7] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900">
                个人错因库 · KC 锚定聚合（错因挂到知识点编号，而非孤立单题）
              </span>
              <span className="font-mono-num text-[11px] text-slate-500">
                展示前 {Math.min(4, snapshot.kcErrorBank.length)} 个高发 KC
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              {snapshot.kcErrorBank.slice(0, 4).map((entry) => (
                <div
                  key={entry.kcId}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-semibold text-slate-900 truncate">
                      <span className="font-mono-num text-blue-700 mr-1.5">{entry.kcId}</span>
                      <SciText text={entry.kcTitle} />
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-red-700">
                      未消 {entry.unmasteredCount} · 复发根因 {entry.dominantRootLabel}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono-num truncate">
                    教材 {entry.textbookPages} · 求助率 {entry.telemetryFriction.helpRatePct}% · 停顿 {entry.telemetryFriction.avgPauses} 处
                    {entry.prereqWarning ? ` · ${entry.prereqWarning}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Priority Strike List: Only Repeating Root Causes */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Target className="h-4 w-4 text-red-600" />
              <span>靶向免疫清除榜（只打跨题重复犯的根因）</span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              优先攻克前 2~3 个高复发根因，执行下方“考场动作阻断协议”后点接种验证，复发率将显著下降。
            </p>
          </div>
        </div>

        {snapshot.priorityTargets.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-[#FDFBF7] p-6 text-center text-xs text-slate-600">
            暂未检测到重复犯的错因。在真题特训、全真模考或错题本中积累错因后，系统将自动跨题聚类并点亮高频复发根因。
          </div>
        ) : (
          <div className="space-y-3">
            {snapshot.priorityTargets.slice(0, 5).map((node, idx) => {
              const branchMeta = CAUSAL_BRANCH_META[node.def.branchId];
              const isExpanded = expandedRootId === node.def.id;
              return (
                <div
                  key={node.def.id}
                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                    node.status === 'recurring_critical'
                      ? 'border-red-200 bg-red-50/20'
                      : 'border-slate-200 bg-[#FDFBF7]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono-num font-bold text-slate-400">
                          #0{idx + 1}
                        </span>
                        <span
                          className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-bold"
                          style={{ color: BRANCH_ACCENT_COLOR[node.def.branchId] }}
                        >
                          {branchMeta.label}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {node.def.title}
                        </span>
                        {statusBadge(node)}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono-num text-slate-600">
                        <span>
                          触发 <b className="text-slate-900">{node.incidentCount}</b> 次
                          （未消 <b className="text-red-700">{node.unmasteredCount}</b>）
                        </span>
                        <span>
                          跨科传染：
                          <b className="text-slate-900">
                            {getSubjectBadgeList(node.subjectsAffected) || '--'}
                          </b>
                        </span>
                        <span>
                          估算失分敞口：
                          <b className="text-amber-800">{node.leakScoreAtRisk} 分</b>
                        </span>
                      </div>
                    </div>

                    <div className="text-right font-mono-num shrink-0">
                      <div className="text-[11px] text-slate-500">跨题复发率</div>
                      <div
                        className={`text-xl font-bold ${
                          node.recurrenceRatePct >= 45
                            ? 'text-red-700'
                            : node.recurrenceRatePct >= 25
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {node.recurrenceRatePct}%
                      </div>
                    </div>
                  </div>

                  {/* Causal Blocker Prescription */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                      <div className="font-bold text-slate-900">
                        考场物理动作阻断协议（不再盲目重抄原题）
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        {node.def.blockerProtocol}
                      </p>
                    </div>
                    <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 space-y-1">
                      <div className="font-bold text-blue-950 flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                        <span>免疫核验动作（做完新题自我过关一次）</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        {node.def.microDrillPrompt}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRecordImmunityCheck(node.def.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>
                          已按阻断协议连续避坑 · 免疫验证 +1（{node.verifiedCleanCount}/
                          {snapshot.cleanStreakTarget ?? 3} 次达成免疫）
                        </span>
                      </button>
                      {node.incidents.some((i) => i.mistakeId) && (
                        <button
                          type="button"
                          onClick={() => onFilterMistakesByRoot(node.def.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Filter className="h-3 w-3" />
                          <span>筛选同根因错题</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRootId(isExpanded ? null : node.def.id)
                      }
                      className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      {isExpanded
                        ? '收起跨题轨迹'
                        : `展开 ${node.incidents.length} 条关联失误证据 →`}
                    </button>
                  </div>

                  {isExpanded && node.incidents.length > 0 && (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                      <div className="text-[11px] font-bold text-slate-500">
                        跨题归因证据链（按时间倒序）：
                      </div>
                      {node.incidents.slice(0, 6).map((inc) => (
                        <div
                          key={inc.id}
                          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 last:border-b-0 pb-1.5 last:pb-0 text-xs"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="font-semibold text-slate-900 truncate">
                              {inc.kcId && (
                                <span className="font-mono-num text-blue-700 mr-1.5">
                                  {inc.kcId}
                                </span>
                              )}
                              [{inc.sourceLabel}]{' '}
                              <SciText text={inc.questionPreview.slice(0, 72)} />
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {inc.kcTitle ? `${inc.kcTitle} · ` : ''}归因依据：{inc.clueText}
                            </div>
                          </div>
                          <div className="shrink-0 font-mono-num text-[11px]">
                            {inc.mastered ? (
                              <span className="text-emerald-700 font-semibold">
                                原题已消
                              </span>
                            ) : (
                              <span className="text-amber-700 font-semibold">
                                待回炉 · {inc.date}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive 6-Branch x 18-Node Causal Error Tree */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              六大因果根因枝干总览（知识缺口 / 审题 / 计算 / 表达 / 时间 / 心态）
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              点击任意枝干检视下辖 3 个精准行为级叶子节点与免疫状态。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOnlyActiveNodes((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              onlyActiveNodes
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-[#F8F6F1] text-slate-700 hover:bg-slate-100'
            }`}
          >
            {onlyActiveNodes ? '当前仅看有记录节点' : '只看有失误记录节点'}
          </button>
        </div>

        {/* 6 Causal Branch Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {snapshot.branches.map((br) => {
            const active = selectedBranch === br.branchId;
            return (
              <button
                key={br.branchId}
                type="button"
                onClick={() => setSelectedBranch(br.branchId)}
                className={`text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-1.5 ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-[#FDFBF7] text-slate-900 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{br.label}</span>
                  <span
                    className={`font-mono-num text-[11px] ${
                      active ? 'text-amber-300' : 'text-slate-500'
                    }`}
                  >
                    {br.recurrenceSharePct}%
                  </span>
                </div>
                <div
                  className={`font-mono-num text-[11px] ${
                    active ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {br.incidentCount} 次 · 免疫 {br.avgImmunityPct}%
                </div>
                <div className="h-1 w-full rounded bg-slate-200/40 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.max(8, br.avgImmunityPct)}%`,
                      backgroundColor: active ? '#34d399' : BRANCH_ACCENT_COLOR[br.branchId],
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Leaf Nodes for Selected Branch */}
        {activeBranchObj && (
          <div className="space-y-3 pt-1">
            <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3.5 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
              <div>
                <b className="text-slate-900">{activeBranchObj.label}分支：</b>
                {activeBranchObj.desc}
              </div>
              <span className="font-mono-num font-bold text-amber-800">
                本枝干风险敞口：{activeBranchObj.leakScoreAtRisk} 分
              </span>
            </div>

            {visibleBranchNodes.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                本因果枝干下暂无失误记录（免疫率 100%）。
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {visibleBranchNodes.map((n) => (
                  <div
                    key={n.def.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 text-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-900 text-sm">
                          {n.def.title}
                        </span>
                        {statusBadge(n)}
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {n.def.mechanismDesc}
                      </p>
                      <div className="space-y-1 font-mono-num text-[11px] pt-1">
                        <div className="flex justify-between">
                          <span className="text-slate-500">
                            跨题复发率 ({n.incidentCount} 次)
                          </span>
                          <span className="font-bold text-slate-900">
                            {n.recurrenceRatePct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full ${
                              n.recurrenceRatePct >= 45
                                ? 'bg-red-600'
                                : n.recurrenceRatePct >= 25
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-600'
                            }`}
                            style={{ width: `${Math.max(4, n.recurrenceRatePct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-2.5">
                      <div className="text-[11px] text-slate-700 leading-relaxed">
                        <b className="text-slate-900">阻断：</b>
                        {n.def.blockerProtocol}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onRecordImmunityCheck(n.def.id)}
                          className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>
                            免疫打卡 ({n.verifiedCleanCount}/{snapshot.cleanStreakTarget ?? 3})
                          </span>
                        </button>
                        {n.incidents.some((i) => i.mistakeId) && (
                          <button
                            type="button"
                            onClick={() => onFilterMistakesByRoot(n.def.id)}
                            className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                          >
                            关联错题 ({n.incidents.filter((i) => i.mistakeId).length})
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
