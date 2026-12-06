import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  Eye,
  Flame,
  GitBranch,
  HelpCircle,
  Layers,
  Network,
  PauseCircle,
  PenTool,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_INK, SUBJECT_ORDER } from '../data/curriculum';
import {
  CognitiveMasteryClass,
  SubjectKey,
  TelemetryEventRecord,
  WorkbenchState,
} from '../types/workbench';
import {
  CAUSAL_ROOT_LABELS,
  buildUnifiedKnowledgeTelemetrySnapshot,
} from '../utils/unifiedDataLayer';
import { MASTERY_CLASS_META, ScratchpadMiniPreview } from '../utils/questionTelemetry';
import { SciText } from '../utils/sciText';

type ReviewSubTab = 'graph' | 'stream' | 'error_bank';
type StreamFilter = 'all' | 'paused' | 'helped' | 'explained' | 'scratchpad' | 'risk';

interface ReviewLayerViewProps {
  state: WorkbenchState;
  onOpenLesson: (lessonId: string) => void;
  onOpenGenes: (geneId?: string) => void;
  onOpenRoi: () => void;
  onOpenTwin: (subj?: SubjectKey) => void;
  onOpenImmunity: () => void;
  onReviewMistake: (id: string, markMastered: boolean) => void;
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
}

const PAUSE_PHASE_LABEL: Record<string, string> = {
  reading: '读题停滞',
  option_compare: '选项纠结',
  drafting: '演算卡壳',
};

export const ReviewLayerView: React.FC<ReviewLayerViewProps> = ({
  state,
  onOpenLesson,
  onOpenGenes,
  onOpenRoi,
  onOpenTwin,
  onOpenImmunity,
  onReviewMistake,
  onSetPointMastery,
}) => {
  const snapshot = useMemo(() => buildUnifiedKnowledgeTelemetrySnapshot(state), [state]);

  const [subTab, setSubTab] = useState<ReviewSubTab>('graph');
  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [streamFilter, setStreamFilter] = useState<StreamFilter>('all');

  const defaultKcId = useMemo(() => {
    if (snapshot.kcErrorBank.length > 0) return snapshot.kcErrorBank[0].kcId;
    if (snapshot.events.length > 0) return snapshot.events[0].kcId;
    return snapshot.kcGraph.nodes[0]?.kcId || 'KC-PHY-01';
  }, [snapshot]);

  const [selectedKcId, setSelectedKcId] = useState<string>(defaultKcId);

  const filteredKcs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return snapshot.kcGraph.nodes
      .filter((node) => {
        if (subjFilter !== 'all' && node.subj !== subjFilter) return false;
        if (!q) return true;
        return (
          node.kcId.toLowerCase().includes(q) ||
          node.title.toLowerCase().includes(q) ||
          node.textbookPages.toLowerCase().includes(q) ||
          node.questionTypes.some((qt) => qt.toLowerCase().includes(q)) ||
          node.atomicPoints.some((pt) => pt.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const ma = snapshot.byKcId[a.kcId];
        const mb = snapshot.byKcId[b.kcId];
        const riskA = (ma?.unmasteredWrongs || 0) * 10 + (ma?.attempts || 0);
        const riskB = (mb?.unmasteredWrongs || 0) * 10 + (mb?.attempts || 0);
        if (riskB !== riskA) return riskB - riskA;
        return b.examWeight - a.examWeight;
      });
  }, [snapshot, subjFilter, searchQuery]);

  const activeKcMetric =
    snapshot.byKcId[selectedKcId] ||
    (filteredKcs[0] ? snapshot.byKcId[filteredKcs[0].kcId] : undefined) ||
    snapshot.byKcId[snapshot.kcGraph.nodes[0]?.kcId];

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return snapshot.events.filter((ev) => {
      if (subjFilter !== 'all' && ev.subj !== subjFilter) return false;
      if (streamFilter === 'paused' && ev.pauseCount === 0) return false;
      if (streamFilter === 'helped' && !ev.helpRequested) return false;
      if (streamFilter === 'explained' && !ev.viewedExplanation) return false;
      if (streamFilter === 'scratchpad' && !ev.hasScratchpad) return false;
      if (
        streamFilter === 'risk' &&
        ev.ok &&
        ev.masteryClass === 'true_mastery'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        ev.kcId.toLowerCase().includes(q) ||
        ev.label.toLowerCase().includes(q) ||
        (ev.trap || '').toLowerCase().includes(q) ||
        (ev.scratchpadNote || '').toLowerCase().includes(q)
      );
    });
  }, [snapshot.events, subjFilter, streamFilter, searchQuery]);

  const filteredErrorBank = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return snapshot.kcErrorBank.filter((entry) => {
      if (subjFilter !== 'all' && entry.subj !== subjFilter) return false;
      if (!q) return true;
      return (
        entry.kcId.toLowerCase().includes(q) ||
        entry.kcTitle.toLowerCase().includes(q) ||
        entry.textbookPages.toLowerCase().includes(q) ||
        entry.dominantRootLabel.toLowerCase().includes(q)
      );
    });
  }, [snapshot.kcErrorBank, subjFilter, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Unified Base Architecture Banner: Single Base -> 3 Consumers */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-700" />
              <span>统一复盘底座：一套 KC 图谱 + 遥测事件流 + KC 个人错因库</span>
            </h2>
            <p className="text-xs text-slate-500">
              所有引擎同吃一套底层真实数据，底座建一次，下面三处引擎实时同步受益。
            </p>
          </div>
          <div className="font-mono-num text-xs text-slate-600">
            图谱 {snapshot.summary.coveredKcCount}/{snapshot.summary.totalKcCount} KC 已产生活跃遥测
          </div>
        </div>

        {/* 3 Downstream Consumer Engines Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <button
            type="button"
            onClick={onOpenRoi}
            className="text-left rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 hover:border-blue-400 transition-colors cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-amber-600" />
                <span>① 提分 ROI 排序引擎</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-blue-700" />
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              读取本底座的 KC 错率、假会/求助摩擦与前置依赖断点系数，动态重算分/时。
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenTwin(subjFilter === 'all' ? undefined : subjFilter)}
            className="text-left rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 hover:border-blue-400 transition-colors cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span className="inline-flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-emerald-700" />
                <span>② 学情数字孪生雷达</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-blue-700" />
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              直接消费本底座的用时、停顿点、改选、看解析与求助遥测，识别「假会」水分。
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenImmunity}
            className="text-left rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 hover:border-blue-400 transition-colors cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span className="inline-flex items-center gap-1.5">
                <GitBranch className="h-3.5 w-3.5 text-red-700" />
                <span>③ 错因免疫因果树</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-blue-700" />
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              将每条失误挂到对应 KC 编号，结合长停顿与改错遥测追踪跨题根因复发率。
            </p>
          </button>
        </div>

        {/* 4 Unified Telemetry KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono-num">
          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3">
            <div className="text-[11px] text-slate-500">KC 知识图谱规模</div>
            <div className="mt-1 text-xl font-bold text-slate-900">
              {snapshot.summary.totalKcCount}{' '}
              <span className="text-xs font-normal text-slate-500">个标准编号节点</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3">
            <div className="text-[11px] text-slate-500">标准化遥测事件流</div>
            <div className="mt-1 text-xl font-bold text-blue-700">
              {snapshot.summary.totalEventsCount}{' '}
              <span className="text-xs font-normal text-slate-500">
                条（含停顿 {snapshot.summary.totalPauseCount} 处）
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3">
            <div className="text-[11px] text-slate-500">求助 / 解析 / 草稿覆盖</div>
            <div className="mt-1 text-sm font-bold text-slate-900">
              求助 {snapshot.summary.helpRequestRatePct}% · 解析 {snapshot.summary.explainViewRatePct}% · 草稿 {snapshot.summary.scratchpadRatePct}%
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3">
            <div className="text-[11px] text-slate-500">已挂接 KC 个人错因库</div>
            <div className="mt-1 text-xl font-bold text-rose-700">
              {snapshot.summary.affectedKcCount}{' '}
              <span className="text-xs font-normal text-slate-500">
                个 KC · {snapshot.summary.totalErrorsAttachedToKc} 条错因
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Sub-navigation & Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { id: 'graph', label: `KC 图谱（${snapshot.summary.totalKcCount}）`, icon: Network },
                { id: 'stream', label: `遥测事件流（${snapshot.summary.totalEventsCount}）`, icon: Activity },
                { id: 'error_bank', label: `个人 KC 错因库（${snapshot.summary.affectedKcCount}）`, icon: ShieldAlert },
              ] as { id: ReviewSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜 KC 编号(如 KC-PHY-03)、章节、教材页或草稿备注..."
              className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs pt-1 border-t border-slate-100">
          <span className="text-[11px] font-semibold text-slate-500 mr-1">学科筛选：</span>
          <button
            type="button"
            onClick={() => setSubjFilter('all')}
            className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
              subjFilter === 'all'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            全部 6 科
          </button>
          {SUBJECT_ORDER.map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => setSubjFilter(sk)}
              className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
                subjFilter === sk
                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              {SUBJECTS[sk].name}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: KC Graph View */}
      {subTab === 'graph' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: KC Index List */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">
                KC 知识点索引（按错因风险与考频排序）
              </span>
              <span className="font-mono-num text-[11px] text-slate-500">
                {filteredKcs.length} 个节点
              </span>
            </div>

            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {filteredKcs.map((node) => {
                const metric = snapshot.byKcId[node.kcId];
                const active = activeKcMetric?.node.kcId === node.kcId;
                const ink = SUBJECT_INK[node.subj];
                return (
                  <button
                    key={node.kcId}
                    type="button"
                    onClick={() => setSelectedKcId(node.kcId)}
                    className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-1.5 ${
                      active
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 bg-[#FDFBF7] hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-num font-bold text-blue-700 shrink-0">
                          {node.kcId}
                        </span>
                        <span className="font-bold shrink-0" style={{ color: ink }}>
                          {SUBJECTS[node.subj].short}
                        </span>
                        <span className="font-semibold text-slate-900 truncate">
                          <SciText text={node.title} />
                        </span>
                      </div>
                      <span
                        className={`font-mono-num text-[11px] font-bold shrink-0 ${
                          (metric?.effectiveMasteryPct || 0) >= 80
                            ? 'text-emerald-700'
                            : (metric?.effectiveMasteryPct || 0) >= 50
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        实稳 {metric?.effectiveMasteryPct ?? 0}%
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-mono-num">
                      <span className="truncate">{node.textbookPages}</span>
                      <span className="shrink-0">
                        前置 {node.prereqKcIds.length} · 题型 {node.questionTypes.length} · 错因{' '}
                        <b className={(metric?.unmasteredWrongs || 0) > 0 ? 'text-rose-700' : 'text-slate-700'}>
                          {metric?.unmasteredWrongs || 0}
                        </b>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected KC Dependency, Textbook, Exam & Telemetry Inspector */}
          <div className="lg:col-span-7 space-y-4">
            {activeKcMetric ? (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-num font-bold text-blue-700">
                        {activeKcMetric.node.kcId}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-bold" style={{ color: SUBJECT_INK[activeKcMetric.node.subj] }}>
                        {SUBJECTS[activeKcMetric.node.subj].name}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono-num text-slate-500">
                        考频权 {activeKcMetric.node.examWeight}
                      </span>
                      {activeKcMetric.node.isHard750 && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-rose-700 font-semibold">750 压轴链路</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      <SciText text={activeKcMetric.node.title} />
                    </h3>
                    <div className="text-xs text-slate-600 font-mono-num">
                      教材页映射：{activeKcMetric.node.textbookPages}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeKcMetric.node.lessonId && (
                      <button
                        type="button"
                        onClick={() => onOpenLesson(activeKcMetric.node.lessonId!)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>精讲第 {activeKcMetric.node.lessonNo} 讲</span>
                      </button>
                    )}
                    {onSetPointMastery && (
                      <button
                        type="button"
                        onClick={() =>
                          onSetPointMastery(activeKcMetric.node.chapId, 0, 1)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        <span>标为待巩固</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Prerequisite & Dependent Dependency Graph */}
                <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      知识点前置依赖拓扑（点击任意节点横向跳转诊断）
                    </span>
                    <span className="font-mono-num text-[11px] text-slate-600">
                      前置健康度：{activeKcMetric.prereqHealthPct}%
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs items-stretch">
                    {/* Prerequisites */}
                    <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                      <div className="text-[11px] font-bold text-slate-500">
                        ← 前置依赖 KC ({activeKcMetric.node.prereqKcIds.length})
                      </div>
                      {activeKcMetric.node.prereqKcIds.length === 0 ? (
                        <div className="text-[11px] text-slate-400">学科起始根节点（无前置依赖）</div>
                      ) : (
                        <div className="space-y-1.5">
                          {activeKcMetric.node.prereqKcIds.map((pid) => {
                            const pm = snapshot.byKcId[pid];
                            const isWeak = activeKcMetric.weakPrereqKcIds.includes(pid);
                            return (
                              <button
                                key={pid}
                                type="button"
                                onClick={() => setSelectedKcId(pid)}
                                className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-[11px] cursor-pointer transition-colors ${
                                  isWeak
                                    ? 'border-rose-300 bg-rose-50/70 text-rose-950'
                                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-400'
                                }`}
                              >
                                <div className="flex items-center justify-between font-mono-num font-bold">
                                  <span>{pid}</span>
                                  <span>{pm ? `${pm.effectiveMasteryPct}%` : '--'}</span>
                                </div>
                                <div className="truncate text-slate-600">
                                  {pm?.node.title || pid}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Current KC Core */}
                    <div className="rounded-lg border-2 border-blue-600 bg-blue-50/40 p-3 flex flex-col justify-between space-y-2">
                      <div className="space-y-1">
                        <div className="text-[11px] font-mono-num font-bold text-blue-700">
                          当前锚点 · {activeKcMetric.node.kcId}
                        </div>
                        <div className="font-bold text-slate-900">
                          <SciText text={activeKcMetric.node.title} />
                        </div>
                      </div>
                      <div className="space-y-1 text-[11px] font-mono-num text-slate-700">
                        <div>清单掌握：{activeKcMetric.pointMasteryPct}%</div>
                        <div>真实稳固：{activeKcMetric.effectiveMasteryPct}%</div>
                        <div>作答遥测：{activeKcMetric.attempts} 次 · 错因 {activeKcMetric.unmasteredWrongs}</div>
                      </div>
                    </div>

                    {/* Downstream Dependent KCs */}
                    <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                      <div className="text-[11px] font-bold text-slate-500">
                        后续解锁 KC ({activeKcMetric.node.dependentKcIds.length}) →
                      </div>
                      {activeKcMetric.node.dependentKcIds.length === 0 ? (
                        <div className="text-[11px] text-slate-400">当前链路终局综合考点</div>
                      ) : (
                        <div className="space-y-1.5">
                          {activeKcMetric.node.dependentKcIds.slice(0, 5).map((did) => {
                            const dm = snapshot.byKcId[did];
                            return (
                              <button
                                key={did}
                                type="button"
                                onClick={() => setSelectedKcId(did)}
                                className="w-full text-left rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-800 hover:border-blue-400 cursor-pointer"
                              >
                                <div className="flex items-center justify-between font-mono-num font-bold">
                                  <span>{did}</span>
                                  <span>{dm ? `${dm.effectiveMasteryPct}%` : '--'}</span>
                                </div>
                                <div className="truncate text-slate-600">
                                  {dm?.node.title || did}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Linked Question Types, Real Exams, Genes & Textbook Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2">
                    <div className="font-bold text-slate-900">
                      对应真题 / 题型与母题基因
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-600">
                      关联真题 {activeKcMetric.node.linkedRealIds.length} 题 · 特训 {activeKcMetric.node.linkedDrillIds.length} 题 · 母题基因 {activeKcMetric.node.linkedGeneIds.length} 个
                    </div>
                    <div className="space-y-1">
                      {activeKcMetric.node.questionTypes.slice(0, 6).map((qt) => (
                        <div
                          key={qt}
                          className="rounded border border-slate-100 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700"
                        >
                          <SciText text={qt} />
                        </div>
                      ))}
                    </div>
                    {activeKcMetric.node.linkedGeneIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenGenes(activeKcMetric.node.linkedGeneIds[0])}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        <GitBranch className="h-3 w-3" />
                        <span>直达关联母题三轴变式 →</span>
                      </button>
                    )}
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2">
                    <div className="font-bold text-slate-900">
                      对应教材章节、课标目与实验
                    </div>
                    <div className="text-[11px] font-mono-num text-blue-800 font-semibold">
                      {activeKcMetric.node.textbookPages}
                    </div>
                    {activeKcMetric.node.textbookSections.length > 0 && (
                      <div className="text-[11px] text-slate-600 space-y-0.5">
                        <div className="font-semibold text-slate-700">教材小节：</div>
                        {activeKcMetric.node.textbookSections.map((s) => (
                          <div key={s}>· {s}</div>
                        ))}
                      </div>
                    )}
                    {activeKcMetric.node.textbookLabs.length > 0 && (
                      <div className="text-[11px] text-emerald-800 space-y-0.5 pt-1 border-t border-slate-100">
                        <div className="font-semibold">教材实验 / 探究：</div>
                        {activeKcMetric.node.textbookLabs.map((lb) => (
                          <div key={lb}>· {lb}</div>
                        ))}
                      </div>
                    )}
                    <div className="pt-1 border-t border-slate-100 text-[11px] text-slate-500">
                      原子考点 {activeKcMetric.node.atomicPoints.length} 条 · 遥测平均耗时{' '}
                      <span className="font-mono-num font-semibold text-slate-800">
                        {activeKcMetric.avgTimeSec}s
                      </span>{' '}
                      · 平均停顿{' '}
                      <span className="font-mono-num font-semibold text-slate-800">
                        {activeKcMetric.avgPauses} 处
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                请从左侧选择任意 KC 节点检视依赖关系与教材映射。
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Telemetry Event Stream */}
      {subTab === 'stream' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                7 维答题行为遥测事件流（用时 / 停顿点 / 改答案 / 看解析 / 求助 / 草稿笔迹 / 是否正确）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                在任意随堂自测、对标特训或真题答题卡片中悬停犹豫、停顿思考、点“看解析/求助提示”或用“草稿演算板”画笔均会实时写入此流。
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {(
                [
                  { id: 'all', label: '全部事件' },
                  { id: 'paused', label: '有停顿卡壳' },
                  { id: 'helped', label: '曾求助' },
                  { id: 'explained', label: '曾看解析' },
                  { id: 'scratchpad', label: '有草稿笔迹' },
                  { id: 'risk', label: '假会/错题' },
                ] as { id: StreamFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStreamFilter(f.id)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
                    streamFilter === f.id
                      ? 'border-blue-600 bg-blue-50 text-blue-900'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-[#FDFBF7] p-8 text-center text-xs text-slate-500">
              当前筛选下暂无遥测事件流。去「讲授 · 知识拓扑」或「真题 · 特训 · 模考」做题并尝试使用草稿演算、求助提示或看解析即可立即看到明细。
            </div>
          ) : (
            <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
              {filteredEvents.slice(0, 60).map((ev: TelemetryEventRecord) => {
                const meta = MASTERY_CLASS_META[ev.masteryClass as CognitiveMasteryClass];
                const ink = SUBJECT_INK[ev.subj];
                return (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedKcId(ev.kcId);
                            setSubTab('graph');
                          }}
                          className="font-mono-num font-bold text-blue-700 hover:underline cursor-pointer"
                        >
                          {ev.kcId}
                        </button>
                        <span className="font-bold" style={{ color: ink }}>
                          {SUBJECTS[ev.subj].name}
                        </span>
                        <span className="font-semibold text-slate-900">{ev.label}</span>
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${meta.badgeCls}`}>
                          {meta.short} · {ev.stabilityScore}%
                        </span>
                      </div>

                      <div className="flex items-center gap-2 font-mono-num text-[11px]">
                        <span className={ev.ok ? 'font-bold text-emerald-700' : 'font-bold text-rose-700'}>
                          {ev.ok ? '作答正确' : '作答有误'}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-slate-500">{ev.recordedAt}</span>
                      </div>
                    </div>

                    {/* Explicit 7 Telemetry Dimensions */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 font-mono-num text-[11px]">
                      <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                        <div className="text-slate-400">用时</div>
                        <div className="font-bold text-slate-900 flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-500" />
                          {ev.timeSec}s
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                        <div className="text-slate-400">停顿点</div>
                        <div className="font-bold text-slate-900 flex items-center gap-1">
                          <PauseCircle className="h-3 w-3 text-amber-600" />
                          {ev.pauseCount} 处 (最长{ev.longestPauseSec}s)
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                        <div className="text-slate-400">改答案</div>
                        <div className="font-bold text-slate-900 flex items-center gap-1">
                          <RefreshCw className="h-3 w-3 text-slate-500" />
                          {ev.answerSwitches} 次
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                        <div className="text-slate-400">看解析</div>
                        <div className={`font-bold flex items-center gap-1 ${ev.viewedExplanation ? 'text-cyan-800' : 'text-slate-500'}`}>
                          <Eye className="h-3 w-3" />
                          {ev.viewedExplanation ? `已看(${ev.explanationViewSec}s)` : '未看'}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                        <div className="text-slate-400">求助</div>
                        <div className={`font-bold flex items-center gap-1 ${ev.helpRequested ? 'text-amber-800' : 'text-slate-500'}`}>
                          <HelpCircle className="h-3 w-3" />
                          {ev.helpRequested ? `求助 ${ev.helpCount}次` : '独立'}
                        </div>
                      </div>
                      <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                        <div className="text-slate-400">草稿笔迹</div>
                        <div className={`font-bold flex items-center gap-1 ${ev.hasScratchpad ? 'text-blue-700' : 'text-slate-500'}`}>
                          <PenTool className="h-3 w-3" />
                          {ev.hasScratchpad ? `${ev.scratchpadStrokeCount} 笔` : '无草稿'}
                        </div>
                      </div>
                    </div>

                    {(ev.pausePoints.length > 0 || ev.hasScratchpad || ev.trap) && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-slate-600">
                        <div className="space-y-1">
                          {ev.pausePoints.length > 0 && (
                            <div className="font-mono-num">
                              停顿明细：
                              {ev.pausePoints
                                .map(
                                  (p) =>
                                    `@${p.atSec}s 停 ${p.durationSec}s(${PAUSE_PHASE_LABEL[p.phase] || p.phase})`
                                )
                                .join(' · ')}
                            </div>
                          )}
                          {ev.scratchpadNote && (
                            <div className="text-blue-900 font-medium">
                              草稿批注：{ev.scratchpadNote}
                            </div>
                          )}
                          {ev.trap && (
                            <div className="text-rose-700 font-medium">
                              错因标签：{ev.trap}
                            </div>
                          )}
                        </div>

                        <ScratchpadMiniPreview strokes={ev.scratchpadStrokes} className="h-11 w-28 shrink-0" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Personal KC-Bound Error Bank */}
      {subTab === 'error_bank' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                个人 KC 错因库（错因直接挂在 KC 知识点节点上，而非分散在孤立单题里）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                同一个 KC 下所有错题、遥测摩擦与前置 KC 断点合并计分，直接给出教材页补洞坐标。
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenImmunity}
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>去错因免疫树执行阻断协议 →</span>
            </button>
          </div>

          {filteredErrorBank.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-[#FDFBF7] p-8 text-center text-xs text-slate-500">
              当前筛选下暂无挂接错因的 KC。在随堂测、真题、模考或错题本录入失误后，错因会自动锚定到对应 KC 节点。
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredErrorBank.map((entry) => {
                const ink = SUBJECT_INK[entry.subj];
                const node = snapshot.kcGraph.byKcId[entry.kcId];
                const attachedMistakes = state.wrongs.filter((w) =>
                  entry.linkedMistakeIds.includes(w.id)
                );
                return (
                  <div
                    key={entry.kcId}
                    className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedKcId(entry.kcId);
                              setSubTab('graph');
                            }}
                            className="font-mono-num font-bold text-blue-700 hover:underline cursor-pointer"
                          >
                            {entry.kcId}
                          </button>
                          <span className="font-bold" style={{ color: ink }}>
                            {SUBJECTS[entry.subj].name}
                          </span>
                          <span className="font-bold text-slate-900 text-sm">
                            <SciText text={entry.kcTitle} />
                          </span>
                          <span className="rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-800">
                            主导根因：{entry.dominantRootLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 font-mono-num">
                          教材返修坐标：{entry.textbookPages} · 均题时 {entry.telemetryFriction.avgTimeSec}s · 均停顿 {entry.telemetryFriction.avgPauses} 处
                        </div>
                      </div>

                      <div className="text-right font-mono-num shrink-0">
                        <div className="font-bold text-rose-700 text-sm">
                          未消 {entry.unmasteredCount} / 错因事件 {entry.totalErrorEvents}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          求助率 {entry.telemetryFriction.helpRatePct}% · 草稿率 {entry.telemetryFriction.scratchpadPct}%
                        </div>
                      </div>
                    </div>

                    {entry.prereqWarning && (
                      <div className="rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-950">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                          <span>{entry.prereqWarning}</span>
                        </span>
                        {entry.prereqKcIds[0] && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedKcId(entry.prereqKcIds[0]);
                              setSubTab('graph');
                            }}
                            className="font-semibold text-blue-800 hover:underline cursor-pointer"
                          >
                            检查前置 KC →
                          </button>
                        )}
                      </div>
                    )}

                    {/* Causal Root Distribution within this KC */}
                    {entry.rootBreakdown.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
                        <span className="text-slate-500">本 KC 根因构成：</span>
                        {entry.rootBreakdown.map((rb) => (
                          <span
                            key={rb.rootId}
                            className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-700"
                          >
                            {CAUSAL_ROOT_LABELS[rb.rootId]} ×{rb.count}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Attached Mistake Items */}
                    {attachedMistakes.length > 0 && (
                      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                        <div className="text-[11px] font-bold text-slate-500">
                          挂接在本 KC 下的错题实证（{attachedMistakes.length}）：
                        </div>
                        {attachedMistakes.slice(0, 4).map((m) => (
                          <div
                            key={m.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 last:border-b-0 pb-1.5 last:pb-0"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="font-semibold text-slate-900 truncate">
                                [{m.trap}] <SciText text={m.q} />
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                来源：{m.source} · 解析：<SciText text={m.why} />
                              </div>
                            </div>
                            <div className="shrink-0">
                              {m.mastered ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  已吃透
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onReviewMistake(m.id, true)}
                                  className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                                >
                                  标绿闭环
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                      {entry.lessonId && (
                        <button
                          type="button"
                          onClick={() => onOpenLesson(entry.lessonId!)}
                          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>回第 {node?.lessonNo || ''} 讲重推本 KC →</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
