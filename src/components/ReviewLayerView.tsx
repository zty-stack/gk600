import React, { useEffect, useMemo, useState } from 'react';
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
  History,
  Layers,
  Lock,
  MessageSquare,
  Network,
  Pause,
  PauseCircle,
  PenTool,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DEFAULT_PRIVACY_CONFIG, SUBJECTS, SUBJECT_INK, SUBJECT_ORDER, todayIso } from '../data/curriculum';
import {
  AssignedTaskRecord,
  CoachCheckInRecord,
  CognitiveMasteryClass,
  PrivacySharingConfig,
  SubjectKey,
  TelemetryEventRecord,
  WorkbenchState,
} from '../types/workbench';
import {
  CAUSAL_ROOT_LABELS,
  buildUnifiedKnowledgeTelemetrySnapshot,
} from '../utils/unifiedDataLayer';
import { computeDigitalTwinSnapshot } from '../utils/digitalTwinEngine';
import { MASTERY_CLASS_META, ScratchpadMiniPreview } from '../utils/questionTelemetry';
import { SciText } from '../utils/sciText';

type ReviewSubTab = 'graph' | 'stream' | 'error_bank' | 'playback' | 'network';
type StreamFilter = 'all' | 'paused' | 'helped' | 'explained' | 'scratchpad' | 'risk';

interface ReviewLayerViewProps {
  state: WorkbenchState;
  initialSubTab?: ReviewSubTab;
  onOpenLesson: (lessonId: string) => void;
  onOpenGenes: (geneId?: string) => void;
  onOpenRoi: () => void;
  onOpenTwin: (subj?: SubjectKey) => void;
  onOpenImmunity: () => void;
  onReviewMistake: (id: string, markMastered: boolean) => void;
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
  onSaveCoachCheckIn?: (record: CoachCheckInRecord) => void;
  onAssignTask?: (task: AssignedTaskRecord) => void;
  onToggleAssignedTask?: (taskId: string) => void;
  onUpdatePrivacyConfig?: (patch: Partial<PrivacySharingConfig>) => void;
  onExtractCausalRoot?: (payload: {
    subj: SubjectKey;
    chapId?: string;
    lessonId?: string;
    source: string;
    q: string;
    correctChoice: string;
    why: string;
    trap: string;
  }) => void;
}

const PAUSE_PHASE_LABEL: Record<string, string> = {
  reading: '读题停滞',
  option_compare: '选项纠结',
  drafting: '演算卡壳',
};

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
  onSaveCoachCheckIn,
  onAssignTask,
  onToggleAssignedTask,
  onUpdatePrivacyConfig,
  onExtractCausalRoot,
}) => {
  const snapshot = useMemo(() => buildUnifiedKnowledgeTelemetrySnapshot(state), [state]);
  const twinSnapshot = useMemo(() => computeDigitalTwinSnapshot(state), [state]);
  const privacy: PrivacySharingConfig = {
    ...DEFAULT_PRIVACY_CONFIG,
    ...(state.privacyConfig || {}),
  };

  const [subTab, setSubTab] = useState<ReviewSubTab>(initialSubTab);
  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [streamFilter, setStreamFilter] = useState<StreamFilter>('all');

  // Module 18: Time Machine state
  const playbackPool: TelemetryEventRecord[] = useMemo(() => {
    if (snapshot.events.length > 0) return snapshot.events;
    return [
      {
        id: 'demo-pb-1',
        qKey: 'demo:phy:p4',
        kcId: 'KC-PHY-04',
        subj: 'phy',
        chapId: 'phy4',
        lessonId: 'p4',
        sourceKind: 'drill',
        label: '动量守恒临界碰撞示例回放（待真实做题后自动替换为你的过程流）',
        ok: false,
        timeSec: 78,
        pausePoints: [
          { atSec: 22, durationSec: 9, phase: 'reading' },
          { atSec: 51, durationSec: 12, phase: 'option_compare' },
        ],
        pauseCount: 2,
        longestPauseSec: 12,
        hesitationCount: 2,
        answerSwitches: 2,
        viewedExplanation: true,
        explanationViewSec: 18,
        helpRequested: true,
        helpCount: 1,
        helpTypes: ['step_hint'],
        hasScratchpad: true,
        scratchpadStrokeCount: 3,
        scratchpadNote: '先列 m1v1=m1v1\'+m2v2\'，卡在是否弹性碰撞能量守恒',
        confidence: 'unsure',
        trap: '隐含条件漏掉',
        masteryClass: 'pseudo_mastery',
        stabilityScore: 44,
        reasonText: '读题第 22s 与对比选项第 51s 两次长停顿并改选 2 次',
        recordedAt: todayIso(),
      },
    ];
  }, [snapshot.events]);

  const [selectedPlaybackId, setSelectedPlaybackId] = useState<string>(playbackPool[0].id);
  const activePlaybackEv =
    playbackPool.find((e) => e.id === selectedPlaybackId) || playbackPool[0];
  const [replayPct, setReplayPct] = useState<number>(100);
  const [replayPlaying, setReplayPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (!replayPlaying) return;
    const id = window.setInterval(() => {
      setReplayPct((prev) => {
        if (prev >= 100) {
          setReplayPlaying(false);
          return 100;
        }
        return Math.min(100, prev + 5);
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [replayPlaying]);

  // Module 16: Relationship & Collaboration state
  const [roleTab, setRoleTab] = useState<'coach' | 'peer' | 'teacher' | 'parent'>('coach');
  const today = todayIso();
  const existingCoach = state.coachCheckIns?.[today];
  const [coachFocus, setCoachFocus] = useState(existingCoach?.focusAnswer || '');
  const [coachBlock, setCoachBlock] = useState(existingCoach?.blockAnswer || '');
  const [coachCommit, setCoachCommit] = useState(existingCoach?.commitmentAnswer || '');

  const [assignTitle, setAssignTitle] = useState('');
  const [assignSubj, setAssignSubj] = useState<SubjectKey>('phy');
  const [assignDue, setAssignDue] = useState('今晚 21:00 前');
  const [assignNote, setAssignNote] = useState('');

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
                { id: 'playback', label: '18 学习时间机器', icon: History },
                { id: 'network', label: '16 关系与协同层', icon: Users },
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

      {/* TAB 4: MODULE 18 LEARNING TIME MACHINE */}
      {subTab === 'playback' && activePlaybackEv && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Attempt selector */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">做题过程回放档案（点击进入过程回放）</span>
              <span className="font-mono-num text-[11px] text-slate-500">
                {playbackPool.length} 条可回放
              </span>
            </div>
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {playbackPool.slice(0, 30).map((ev) => {
                const active = activePlaybackEv.id === ev.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlaybackId(ev.id);
                      setReplayPct(100);
                      setReplayPlaying(false);
                    }}
                    className={`w-full text-left rounded-xl border p-3 text-xs cursor-pointer transition-colors space-y-1 ${
                      active
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 bg-[#FDFBF7] hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num font-bold text-blue-700">{ev.kcId}</span>
                      <span className={`font-mono-num font-bold ${ev.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {ev.ok ? '对' : '错'} · {ev.timeSec}s · 停 {ev.pauseCount} 处
                      </span>
                    </div>
                    <div className="font-semibold text-slate-900 truncate">{ev.label}</div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      {ev.recordedAt} · 改选 {ev.answerSwitches} 次 · 草稿 {ev.scratchpadStrokeCount} 笔
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Timeline Scrubber + Past vs Now + Extract Root */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs font-bold text-blue-700">
                    18 学习时间机器 · 还原「当时怎么想的、在哪卡住、怎么改对的」
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900">
                    {activePlaybackEv.label}
                  </h3>
                </div>
                <span className="font-mono-num text-xs font-bold text-slate-700">
                  {activePlaybackEv.kcId} · 总用时 {activePlaybackEv.timeSec}s
                </span>
              </div>

              {/* Scrubber Controls */}
              {(() => {
                const virtualSec = Math.round((replayPct / 100) * activePlaybackEv.timeSec);
                const visiblePauses = activePlaybackEv.pausePoints.filter(
                  (p) => p.atSec <= virtualSec
                );
                const strokesTotal = activePlaybackEv.scratchpadStrokes?.length || 0;
                const strokesSlice =
                  strokesTotal > 0
                    ? activePlaybackEv.scratchpadStrokes!.slice(
                        0,
                        Math.max(1, Math.ceil((replayPct / 100) * strokesTotal))
                      )
                    : undefined;
                const kcCur = snapshot.byKcId[activePlaybackEv.kcId];
                const curEffMastery = kcCur?.effectiveMasteryPct ?? 50;
                const deltaMastery = curEffMastery - activePlaybackEv.stabilityScore;

                return (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (!replayPlaying && replayPct >= 100) setReplayPct(0);
                              setReplayPlaying((p) => !p);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                          >
                            {replayPlaying ? (
                              <>
                                <Pause className="h-3.5 w-3.5" />
                                <span>暂停回放</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5" />
                                <span>过程重放</span>
                              </>
                            )}
                          </button>
                          <span className="font-mono-num font-bold text-slate-900">
                            时间轴 T = {virtualSec}s / {activePlaybackEv.timeSec}s ({replayPct}%)
                          </span>
                        </div>
                        <span className="font-mono-num text-[11px] text-slate-500">
                          拖滑块重看卡壳停顿节点
                        </span>
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={replayPct}
                        onChange={(e) => {
                          setReplayPlaying(false);
                          setReplayPct(Number(e.target.value));
                        }}
                        aria-label="答题时间机器回放进度"
                        className="w-full accent-blue-700 cursor-pointer"
                      />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                          <div className="font-bold text-slate-900">
                            已触发心智停顿与犹豫节点 ({visiblePauses.length}/
                            {activePlaybackEv.pausePoints.length})
                          </div>
                          {visiblePauses.length === 0 ? (
                            <div className="text-[11px] text-slate-500">
                              {replayPct < 20
                                ? '处于初读题干阶段，尚未出现长停顿。'
                                : '该时段内未检测到 >5s 犹豫停顿。'}
                            </div>
                          ) : (
                            <div className="space-y-1">
                              {visiblePauses.map((p, i) => (
                                <div
                                  key={i}
                                  className="rounded border border-amber-200 bg-amber-50/70 px-2 py-1 text-[11px] text-amber-950 font-mono-num"
                                >
                                  @{p.atSec}s 停顿 {p.durationSec}s ·{' '}
                                  {PAUSE_PHASE_LABEL[p.phase] || p.phase}
                                </div>
                              ))}
                            </div>
                          )}
                          {replayPct >= 65 && activePlaybackEv.answerSwitches > 0 && (
                            <div className="text-[11px] text-blue-800 font-semibold">
                              发生改选 {activePlaybackEv.answerSwitches} 次 ·{' '}
                              {activePlaybackEv.helpRequested ? '曾求助提示' : '独立完成'}
                            </div>
                          )}
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                          <div className="font-bold text-slate-900">草稿笔迹重构还原</div>
                          {strokesSlice ? (
                            <ScratchpadMiniPreview strokes={strokesSlice} className="h-16 w-full" />
                          ) : (
                            <div className="text-[11px] text-slate-500">
                              本次作答未启用画板轨迹（口算/直接选填）
                            </div>
                          )}
                          {activePlaybackEv.scratchpadNote && (
                            <div className="text-[11px] text-blue-900">
                              批注：{activePlaybackEv.scratchpadNote}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Past Me vs Present Me Comparison */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
                      <div className="font-bold text-slate-900">
                        「过去的我」vs「现在的我」成长差值面板
                      </div>
                      <div className="grid grid-cols-3 gap-2.5 font-mono-num text-center">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                          <div className="text-[10px] font-sans text-slate-500">当时该题稳度</div>
                          <div className="text-base font-bold text-slate-700">
                            {activePlaybackEv.stabilityScore}%
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                          <div className="text-[10px] font-sans text-slate-500">当前本 KC 实稳</div>
                          <div className="text-base font-bold text-blue-800">{curEffMastery}%</div>
                        </div>
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5">
                          <div className="text-[10px] font-sans text-emerald-900">演化净增量</div>
                          <div className="text-base font-bold text-emerald-800">
                            {deltaMastery >= 0 ? `+${deltaMastery}%` : `${deltaMastery}%`}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Extract Causal Root into Module 10 */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-500">
                        错因定位：{activePlaybackEv.reasonText}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {onExtractCausalRoot && (
                          <button
                            type="button"
                            onClick={() =>
                              onExtractCausalRoot({
                                subj: activePlaybackEv.subj,
                                chapId: activePlaybackEv.chapId,
                                lessonId: activePlaybackEv.lessonId,
                                source: `时间机器回放 · ${activePlaybackEv.label}`,
                                q: `[回放提炼] ${activePlaybackEv.label}（${activePlaybackEv.reasonText}）`,
                                correctChoice: '按原始定律/条件清单先核验边界再列式',
                                why: activePlaybackEv.scratchpadNote || activePlaybackEv.reasonText,
                                trap: String(activePlaybackEv.trap || '思路卡壳断链'),
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                          >
                            <GitBranch className="h-3.5 w-3.5 text-amber-700" />
                            <span>提取新根因写入 10 免疫树</span>
                          </button>
                        )}
                        {activePlaybackEv.lessonId && (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(activePlaybackEv.lessonId!)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                          >
                            <span>回对应讲义重推</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: MODULE 16 RELATIONSHIP & COLLABORATION LAYER */}
      {subTab === 'network' && (
        <div className="space-y-5">
          {/* Student-controlled Granular Privacy Panel */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <span>学生自主可控分级权限闸门（默认保护错题隐私，随时一键收回可见度）</span>
              </div>
              <span className="font-mono-num text-[11px] text-slate-500">
                家长默认模式：仅看宏观趋势（不露错题与排名）
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="font-bold text-slate-800">家长看板共享粒度：</div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { k: 'trend_only', label: '仅看趋势（默认保密）' },
                      { k: 'trend_plus_focus', label: '趋势 + 本周重点方向' },
                      { k: 'full_readonly', label: '全量只读进度' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.k}
                      type="button"
                      onClick={() => onUpdatePrivacyConfig?.({ parentMode: m.k })}
                      className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                        privacy.parentMode === m.k
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-[#FDFBF7] text-slate-700 hover:bg-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-slate-800">老师与同伴协同权限开关：</div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: 'teacherCanViewScoreBand', label: '老师看区间' },
                      { key: 'teacherCanViewErrors', label: '老师看错因诊断' },
                      { key: 'teacherCanAssign', label: '允许老师派单' },
                      { key: 'peerShowRank', label: '同伴显示分数段' },
                    ] as const
                  ).map((item) => {
                    const active = privacy[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          onUpdatePrivacyConfig?.({ [item.key]: !active })
                        }
                        className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                          active
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-500'
                        }`}
                      >
                        {active ? '✓ ' : '已关闭 · '}
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 4-Role Switcher */}
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                { id: 'coach', label: '① AI 教练每日三问' },
                { id: 'peer', label: '② 同伴匿名分段竞技' },
                { id: 'teacher', label: '③ 老师只读看板 + 派单' },
                { id: 'parent', label: '④ 家长极简趋势看板' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRoleTab(r.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
                  roleTab === r.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* ROLE 1: AI COACH 3 QUESTIONS */}
          {roleTab === 'coach' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <MessageSquare className="h-4 w-4 text-blue-700" />
                    <span>每日三问（2 分钟结构化收口复盘）</span>
                  </h3>
                  <span className="font-mono-num text-[11px] text-slate-500">{today}</span>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Q1. 今天哪一个专题/题型真正从“模糊”打穿到了“能自己推出来”？
                    </label>
                    <input
                      type="text"
                      value={coachFocus}
                      onChange={(e) => setCoachFocus(e.target.value)}
                      placeholder="例：电磁感应单双杆动量守恒电荷量公式推导通了"
                      className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Q2. 今天卡壳超过 3 分钟或潜意识逃避的是哪一步？
                    </label>
                    <input
                      type="text"
                      value={coachBlock}
                      onChange={(e) => setCoachBlock(e.target.value)}
                      placeholder="例：化学Ksp沉淀先后计算总是漏掉电荷守恒配平"
                      className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Q3. 明天早上 25 分钟黄金块第一件只做哪一个闭环动作？
                    </label>
                    <input
                      type="text"
                      value={coachCommit}
                      onChange={(e) => setCoachCommit(e.target.value)}
                      placeholder="例：先做2道Ksp变式并过阅卷采分点核对"
                      className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!coachFocus.trim() && !coachBlock.trim()}
                  onClick={() => {
                    const feedback = `教练诊断：已锁定你今日攻克「${coachFocus || '核心主干'}」的确定性正反馈；针对卡壳点「${coachBlock || '中档薄弱步'}」，明日按你的「${coachCommit || '25 分钟第一动作'}」先做 2 题同类变式校验再扩张。`;
                    onSaveCoachCheckIn?.({
                      date: today,
                      focusAnswer: coachFocus,
                      blockAnswer: coachBlock,
                      commitmentAnswer: coachCommit,
                      coachFeedback: feedback,
                    });
                  }}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  生成教练行动批注并存档
                </button>

                {existingCoach && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-950 leading-relaxed">
                    <b>今日教练处方：</b>
                    {existingCoach.coachFeedback}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
                <div className="font-bold text-slate-900">近期教练复盘存档</div>
                {Object.values(state.coachCheckIns || {}).length === 0 ? (
                  <div className="text-slate-500 py-4">暂无存档。填写左侧每日三问后将按日期保留。</div>
                ) : (
                  <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                    {Object.values(state.coachCheckIns || {})
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .slice(0, 7)
                      .map((rec) => (
                        <div
                          key={rec.date}
                          className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3 space-y-1"
                        >
                          <div className="font-mono-num font-bold text-slate-700">{rec.date}</div>
                          <div className="text-slate-900 font-semibold">攻克：{rec.focusAnswer}</div>
                          <div className="text-slate-600">卡点：{rec.blockAnswer}</div>
                          <div className="text-blue-800">{rec.coachFeedback}</div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ROLE 2: PEER ANONYMOUS BRACKET */}
          {roleTab === 'peer' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    同伴匿名同分段冲刺组（拒绝跨档无效内卷）
                  </h3>
                  <p className="text-slate-500 mt-0.5">
                    自动匹配当前真实实力区间的四川理科同伴（匿名代号，不泄露个人姓名或学校）。
                  </p>
                </div>
                <span className="font-mono-num font-bold text-blue-800">
                  你的当前真实分段：{twinSnapshot.effectiveBandNow[0]}–{twinSnapshot.effectiveBandNow[1]} 分段
                </span>
              </div>

              {(() => {
                const myBandMid = Math.round(
                  (twinSnapshot.effectiveBandNow[0] + twinSnapshot.effectiveBandNow[1]) / 2
                );
                const myPomoCount = Object.values(state.pomo).reduce((a, b) => a + b, 0);
                const myResolved = (state.resolvedTwinAlerts || []).length;
                const peers = [
                  { alias: '同分段匿名同伴 #A14', band: `${myBandMid - 8}–${myBandMid + 12}`, streak: 9, focusMins: 280, closurePct: 72 },
                  { alias: '你 (本机当前档案)', band: `${twinSnapshot.effectiveBandNow[0]}–${twinSnapshot.effectiveBandNow[1]}`, streak: Math.max(1, Object.keys(state.done).length), focusMins: myPomoCount * 25, closurePct: twinSnapshot.closureRatePct, isMe: true },
                  { alias: '同分段匿名同伴 #M08', band: `${myBandMid - 12}–${myBandMid + 6}`, streak: 6, focusMins: 215, closurePct: 58 },
                  { alias: '同分段匿名同伴 #S22', band: `${myBandMid - 15}–${myBandMid + 3}`, streak: 5, focusMins: 190, closurePct: 51 },
                ];
                return (
                  <div className="space-y-2">
                    {peers.map((p, idx) => (
                      <div
                        key={p.alias}
                        className={`rounded-lg border p-3 flex flex-wrap items-center justify-between gap-3 ${
                          p.isMe
                            ? 'border-blue-400 bg-blue-50/50'
                            : 'border-slate-200 bg-[#FDFBF7]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-num font-bold text-slate-500">
                            {privacy.peerShowRank ? `#${idx + 1}` : '同组'}
                          </span>
                          <span className="font-bold text-slate-900">{p.alias}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 font-mono-num text-[11px] text-slate-700">
                          {privacy.peerShowRank && <span>分段 {p.band}</span>}
                          <span>连续打卡 {p.streak} 天</span>
                          <span>深度心流 {p.focusMins}m</span>
                          <span className="font-bold text-emerald-700">
                            漏洞闭环 {p.isMe ? `${p.closurePct}% (已消${myResolved})` : `${p.closurePct}%`}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ROLE 3: TEACHER READONLY DASHBOARD + TASK ASSIGNMENT */}
          {roleTab === 'teacher' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
              <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="font-bold text-sm text-slate-900">老师端只读学情摘要</div>
                <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">当前真实分数区间：</span>
                    {privacy.teacherCanViewScoreBand ? (
                      <span className="font-mono-num font-bold text-blue-800">
                        {twinSnapshot.effectiveBandNow[0]}–{twinSnapshot.effectiveBandNow[1]} 分
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Lock className="h-3 w-3" /> 学生已隐藏分数区间
                      </span>
                    )}
                  </div>

                  <div className="border-t border-slate-200 pt-2 space-y-1">
                    <div className="font-semibold text-slate-700">高频失分与假会警报摘要：</div>
                    {privacy.teacherCanViewErrors ? (
                      snapshot.kcErrorBank.length > 0 ? (
                        snapshot.kcErrorBank.slice(0, 4).map((e) => (
                          <div key={e.kcId} className="text-[11px] text-slate-700 flex justify-between">
                            <span>{e.kcId} {e.kcTitle}</span>
                            <span className="font-mono-num text-rose-700">
                              主导根因：{e.dominantRootLabel} (未消 {e.unmasteredCount})
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="text-[11px] text-slate-500">当前无待处理高频 KC 警报。</div>
                      )
                    ) : (
                      <div className="inline-flex items-center gap-1 text-slate-500">
                        <Lock className="h-3 w-3" /> 学生已关闭错因明细共享权限
                      </div>
                    )}
                  </div>
                </div>

                {/* Assigned Tasks Status List */}
                <div className="space-y-2">
                  <div className="font-bold text-slate-800">
                    已布置到学生「今日作战」的作业清单 ({(state.assignedTasks || []).length})
                  </div>
                  {(state.assignedTasks || []).length === 0 ? (
                    <div className="text-slate-500">暂无派单任务，可在右侧一键布置。</div>
                  ) : (
                    <div className="space-y-1.5">
                      {(state.assignedTasks || []).map((task) => (
                        <div
                          key={task.id}
                          className="rounded-lg border border-slate-200 bg-[#FDFBF7] px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              [{SUBJECTS[task.subj].short}] {task.title}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {task.dueLabel} · {task.note}
                            </div>
                          </div>
                          {onToggleAssignedTask && (
                            <button
                              type="button"
                              onClick={() => onToggleAssignedTask(task.id)}
                              className={`shrink-0 rounded px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                                task.completed
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-white text-slate-700 border border-slate-300'
                              }`}
                            >
                              {task.completed ? '已完成 ✓' : '待完成'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="font-bold text-sm text-slate-900">
                  老师一键布置定向任务（实时直达「今日作战」）
                </div>
                {!privacy.teacherCanAssign ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-600 flex items-center gap-2">
                    <Lock className="h-4 w-4 text-slate-500" />
                    <span>学生已关闭「允许老师派单」权限，需学生在上方开启后方可布置。</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">任务标题</label>
                      <input
                        type="text"
                        value={assignTitle}
                        onChange={(e) => setAssignTitle(e.target.value)}
                        placeholder="例：补做第4讲动量守恒3道变式题并口述30秒"
                        className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">学科</label>
                        <select
                          value={assignSubj}
                          onChange={(e) => setAssignSubj(e.target.value as SubjectKey)}
                          className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] px-2.5 py-2 text-xs"
                        >
                          {SUBJECT_ORDER.map((sk) => (
                            <option key={sk} value={sk}>
                              {SUBJECTS[sk].name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">截止节拍</label>
                        <input
                          type="text"
                          value={assignDue}
                          onChange={(e) => setAssignDue(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] px-2.5 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">老师批注要求</label>
                      <input
                        type="text"
                        value={assignNote}
                        onChange={(e) => setAssignNote(e.target.value)}
                        placeholder="例：务必先列原始公式再代入，不准跳步"
                        className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!assignTitle.trim()}
                      onClick={() => {
                        if (!onAssignTask) return;
                        onAssignTask({
                          id: `task-${Date.now()}`,
                          title: assignTitle.trim(),
                          subj: assignSubj,
                          assignedBy: '任课老师定向派单',
                          dueLabel: assignDue.trim() || '本周内',
                          note: assignNote.trim() || '按步骤稳拿采分点',
                          completed: false,
                          createdAt: today,
                        });
                        setAssignTitle('');
                        setAssignNote('');
                      }}
                      className="w-full rounded-lg bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                    >
                      派单写入学生「今日作战」
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ROLE 4: PARENT MINIMAL TREND VIEW (PRIVACY-CONTROLLED) */}
          {roleTab === 'parent' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    家长极简陪伴看板（防焦虑设计 · 不展示碎题扣分与排名内耗）
                  </h3>
                  <p className="text-slate-500 mt-0.5">
                    当前学生端授权级别：<b>
                      {privacy.parentMode === 'trend_only'
                        ? '仅看宏观趋势（默认）'
                        : privacy.parentMode === 'trend_plus_focus'
                          ? '趋势 + 本周重点方向'
                          : '全量只读'}
                    </b>
                  </p>
                </div>
                <span className="rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono-num font-bold text-emerald-900">
                  有效把握趋势 {twinSnapshot.netDelta7Day >= 0 ? '↗ 上行' : '→ 盘整'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono-num">
                <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4">
                  <div className="text-[11px] font-sans text-slate-500">近 7 日稳态走势</div>
                  <div className="mt-1 text-xl font-bold text-emerald-700">
                    {twinSnapshot.netDelta7Day >= 0
                      ? `+${twinSnapshot.netDelta7Day} 分/周 稳步抬升`
                      : '平台巩固期'}
                  </div>
                  <div className="mt-1 text-[11px] font-sans text-slate-600">
                    保持每天充足睡眠与情绪平稳即是最优提分加速度
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4">
                  <div className="text-[11px] font-sans text-slate-500">专注投入节律</div>
                  <div className="mt-1 text-xl font-bold text-slate-900">
                    {Object.keys(state.done).length} 天连续推进
                  </div>
                  <div className="mt-1 text-[11px] font-sans text-slate-600">
                    建议家长做好后勤与作息陪伴，不追问单次刷题对错
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4">
                  <div className="text-[11px] font-sans text-slate-500">单题明细与错因权限</div>
                  <div className="mt-1 text-sm font-bold text-slate-800">
                    {privacy.parentMode === 'trend_only'
                      ? '已脱敏隐藏（保护自主空间）'
                      : privacy.parentMode === 'trend_plus_focus'
                        ? '已开放本周主攻方向'
                        : `已开放全量（漏洞闭环 ${twinSnapshot.closureRatePct}%）`}
                  </div>
                </div>
              </div>

              {privacy.parentMode === 'trend_only' && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3 text-blue-950 flex items-center gap-2">
                  <Lock className="h-4 w-4 text-blue-700 shrink-0" />
                  <span>
                    根据学生自主设置的「仅看趋势」默认隐私规则，本视图不展示具体错题与单科扣分明细。
                  </span>
                </div>
              )}

              {privacy.parentMode !== 'trend_only' && (
                <div className="rounded-lg border border-slate-200 bg-[#FDFBF7] p-3.5 space-y-1.5">
                  <div className="font-bold text-slate-900">本周主攻方向摘要：</div>
                  <div className="text-slate-700">
                    当前优先稳住 {SUBJECTS[twinSnapshot.vulnerabilities[0]?.subj || 'phy'].name} 与{' '}
                    {SUBJECTS[twinSnapshot.vulnerabilities[1]?.subj || 'math'].name}{' '}
                    中档确定性板块。
                  </div>
                  {privacy.parentMode === 'full_readonly' && (
                    <div className="text-slate-600 font-mono-num">
                      真实实力区间：{twinSnapshot.effectiveBandNow[0]}–{twinSnapshot.effectiveBandNow[1]} 分 · 未消错题 {state.wrongs.filter((w) => !w.mastered).length} 道
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
