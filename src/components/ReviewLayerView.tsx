import React, { useMemo, useState } from 'react';
import { Activity, ArrowRight, Database, Flame, GitBranch, Network, Search, ShieldAlert } from 'lucide-react';
import { SUBJECTS, SUBJECT_ORDER } from '../data/meta';
import { EngineConfig, FsrsRating, SubjectKey, WorkbenchState } from '../types/workbench';
import { buildUnifiedKnowledgeTelemetrySnapshot } from '../utils/unifiedDataLayer';
import { KcErrorBankPanel } from './review/KcErrorBankPanel';
import { KcGraphPanel } from './review/KcGraphPanel';
import { StreamFilter, TelemetryStreamPanel } from './review/TelemetryStreamPanel';

type ReviewSubTab = 'graph' | 'stream' | 'error_bank';

interface ReviewLayerViewProps {
  state: WorkbenchState;
  initialSubTab?: ReviewSubTab;
  onOpenLesson: (lessonId: string | null) => void;
  onOpenGenes: (geneId?: string) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onUpdateEngineConfig?: (patch: Partial<EngineConfig>) => void;
  onOpenRoi: () => void;
  onOpenTwin: (subj?: SubjectKey) => void;
  onOpenImmunity: () => void;
  onReviewMistake: (id: string, masteredOrRating: boolean | FsrsRating, selfConfirmed?: boolean) => void;
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
}

export const ReviewLayerView: React.FC<ReviewLayerViewProps> = ({
  state,
  initialSubTab = 'graph',
  onOpenLesson,
  onOpenGenes,
  onOpenRoi,
  onOpenTwin,
  onOpenImmunity,
  onReviewMistake,
  onSetPointMastery,
}) => {
  const snapshot = useMemo(() => buildUnifiedKnowledgeTelemetrySnapshot(state), [state]);

  const [subTabOverride, setSubTabOverride] = useState<{
    from: ReviewSubTab;
    val: ReviewSubTab;
  } | null>(null);
  const subTab =
    subTabOverride && subTabOverride.from === initialSubTab ? subTabOverride.val : initialSubTab;
  const setSubTab = (val: ReviewSubTab) => setSubTabOverride({ from: initialSubTab, val });

  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [streamFilter, setStreamFilter] = useState<StreamFilter>('all');

  const defaultKcId = useMemo(() => {
    const firstErrKc = snapshot.kcErrorBank[0]?.kcId;
    if (firstErrKc) return firstErrKc;
    const firstEvtKc = snapshot.events[0]?.kcId;
    if (firstEvtKc) return firstEvtKc;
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

  const firstGraphNodeId = snapshot.kcGraph.nodes[0]?.kcId;
  const activeKcMetric =
    snapshot.byKcId[selectedKcId] ||
    (filteredKcs[0] ? snapshot.byKcId[filteredKcs[0].kcId] : undefined) ||
    (firstGraphNodeId ? snapshot.byKcId[firstGraphNodeId] : undefined);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return snapshot.events.filter((ev) => {
      if (subjFilter !== 'all' && ev.subj !== subjFilter) return false;
      if (streamFilter === 'paused' && ev.pauseCount === 0) return false;
      if (streamFilter === 'helped' && !ev.helpRequested) return false;
      if (streamFilter === 'explained' && !ev.viewedExplanation) return false;
      if (streamFilter === 'scratchpad' && !ev.hasScratchpad) return false;
      if (streamFilter === 'risk' && ev.ok && ev.masteryClass === 'true_mastery') return false;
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
      {/* Unified Base Architecture Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-700" />
              <span>统一复盘底座：一套 KC 图谱 + 遥测事件流 + KC 个人错因库</span>
            </h2>
            <p className="text-xs text-slate-500">
              所有引擎共用同一套真实作答数据，做题遥测与错因闭环实时驱动诊断、ROI 与免疫树更新。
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
              读取本底座的 KC 错率、假会摩擦与前置依赖断点系数，动态重算优先级。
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
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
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
            className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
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
              className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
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

      {subTab === 'graph' && (
        <KcGraphPanel
          snapshot={snapshot}
          filteredKcs={filteredKcs}
          activeKcMetric={activeKcMetric}
          onSelectKc={setSelectedKcId}
          onOpenLesson={onOpenLesson}
          onOpenGenes={onOpenGenes}
          onSetPointMastery={onSetPointMastery}
        />
      )}

      {subTab === 'stream' && (
        <TelemetryStreamPanel
          events={filteredEvents}
          streamFilter={streamFilter}
          onChangeFilter={setStreamFilter}
          onSelectKcAndOpenGraph={(kcId) => {
            setSelectedKcId(kcId);
            setSubTab('graph');
          }}
        />
      )}

      {subTab === 'error_bank' && (
        <KcErrorBankPanel
          state={state}
          snapshot={snapshot}
          entries={filteredErrorBank}
          onSelectKcAndOpenGraph={(kcId) => {
            setSelectedKcId(kcId);
            setSubTab('graph');
          }}
          onOpenImmunity={onOpenImmunity}
          onOpenLesson={onOpenLesson}
          onReviewMistake={onReviewMistake}
        />
      )}
    </div>
  );
};
