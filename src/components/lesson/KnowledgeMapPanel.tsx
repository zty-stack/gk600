import React, { useCallback, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  CHAINS,
  CROSS_LINKS,
  LESSONS,
  LESSON_MAP,
  MASTERY_750_LESSON_IDS,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  getLessonConnections,
} from '../../data/curriculum';
import {
  getLessonDeepBranches,
  getScienceJsonExpansionStats,
  getSubjectTopologyStats,
} from '../../data/deepTopology';
import {
  Lesson,
  RealExamItem,
  SichuanDrillItem,
  SubjectKey,
  WorkbenchState,
} from '../../types/workbench';
import { SciText } from '../../utils/sciText';
import { KnowledgeTopologyTree } from '../KnowledgeTopologyTree';
import { LessonDiagramThumb } from '../SubjectDiagrams';
import { SubjectPriorityPanel } from '../SubjectPriorityPanel';
import { TopologyErrorBoundary } from '../TopologyErrorBoundary';

const NODE_POS: Record<SubjectKey, { x: number; y: number }> = {
  math: { x: 260, y: 46 },
  phy: { x: 420, y: 105 },
  chem: { x: 375, y: 208 },
  bio: { x: 145, y: 208 },
  chinese: { x: 96, y: 105 },
  english: { x: 150, y: 46 },
};

interface KnowledgeMapPanelProps {
  state: WorkbenchState;
  initialTreeLessonId?: string | null;
  activeSubject: SubjectKey;
  onChangeActiveSubject: (subj: SubjectKey) => void;
  activeCrossIdx: number | null;
  onSelectCross: (idx: number | null) => void;
  onSelectLesson: (id: string) => void;
  onToggleLessonDone: (id: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onAnswerDrill: (item: SichuanDrillItem, pickedIdx: number) => void;
  onAnswerRealMcq: (item: RealExamItem, year: number, picked: number | number[]) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onOpenSyllabus?: (subj: SubjectKey) => void;
  onOpenPrinciples?: () => void;
}

export const KnowledgeMapPanel: React.FC<KnowledgeMapPanelProps> = ({
  state,
  initialTreeLessonId,
  activeSubject,
  onChangeActiveSubject,
  activeCrossIdx,
  onSelectCross,
  onSelectLesson,
  onToggleLessonDone,
  onTogglePoint,
  onAnswerDrill,
  onAnswerRealMcq,
  onOpenRealExam,
  onOpenSyllabus,
  onOpenPrinciples,
}) => {
  const [mapMode, setMapMode] = useState<'tree' | 'cross' | 'chain'>('tree');
  const [chainSubj, setChainSubj] = useState<SubjectKey>(activeSubject);

  const scienceJsonStats = useMemo(() => getScienceJsonExpansionStats(), []);
  const allSubjectStats = useMemo(() => getSubjectTopologyStats(), []);
  const lessonsByChain = useMemo(() => {
    const map: Record<SubjectKey, Lesson[]> = {
      phy: [],
      chem: [],
      bio: [],
      math: [],
      chinese: [],
      english: [],
    };
    LESSONS.forEach((l) => {
      map[l.chain]?.push(l);
    });
    return map;
  }, []);

  const lessonBranchSummary = useMemo(() => {
    const map: Record<string, { branches: ReturnType<typeof getLessonDeepBranches>; leafCount: number }> = {};
    LESSONS.forEach((l) => {
      const branches = getLessonDeepBranches(l);
      const leafCount = branches.reduce((acc, b) => acc + b.atoms.length, 0);
      map[l.id] = { branches, leafCount };
    });
    return map;
  }, []);

  const activeCross = activeCrossIdx !== null ? CROSS_LINKS[activeCrossIdx] : null;
  const activeFromSubj = activeCross ? LESSON_MAP[activeCross.from]?.chain : null;
  const activeToSubj = activeCross ? LESSON_MAP[activeCross.to]?.chain : null;

  const chainLessons = useMemo(
    () => lessonsByChain[chainSubj] || [],
    [lessonsByChain, chainSubj]
  );

  const handleTopologyScopeChange = useCallback(
    (sc: 'all' | SubjectKey) => {
      if (sc !== 'all') onChangeActiveSubject(sc);
    },
    [onChangeActiveSubject]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              六科 {LESSONS.length} 讲四层超细分知识拓扑 · 二级原子与三级公式图谱
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              0层学科枢纽 → 1层{LESSONS.length}讲（含高分冲刺进阶{MASTERY_750_LESSON_IDS.size}讲） → 2层二级原子知识点 → 3层三级应用公式点{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono-num font-semibold text-slate-800">
                物理+{scienceJsonStats.phy.tertiaryFormulas} / 化学+{scienceJsonStats.chem.tertiaryFormulas} / 生物+{scienceJsonStats.bio.tertiaryFormulas}
              </span>{' '}
              底层公式节点
            </p>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <div className="shrink-0 inline-flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMapMode('tree')}
                className={`whitespace-nowrap rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation ${
                  mapMode === 'tree'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                D3 拓扑图
              </button>
              <button
                type="button"
                onClick={() => setMapMode('cross')}
                className={`whitespace-nowrap rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation ${
                  mapMode === 'cross'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                跨科 {CROSS_LINKS.length} 桥
              </button>
              <button
                type="button"
                onClick={() => setMapMode('chain')}
                className={`whitespace-nowrap rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation ${
                  mapMode === 'chain'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                单科因果链
              </button>
            </div>
          </div>
        </div>

        {mapMode === 'tree' ? (
          <TopologyErrorBoundary onFallbackAction={() => setMapMode('tree')}>
            <KnowledgeTopologyTree
              state={state}
              initialLessonId={initialTreeLessonId}
              onSelectLesson={onSelectLesson}
              onToggleLessonDone={onToggleLessonDone}
              onTogglePoint={onTogglePoint}
              onAnswerDrill={onAnswerDrill}
              onAnswerRealMcq={onAnswerRealMcq}
              onOpenRealExam={onOpenRealExam}
              onOpenSyllabus={onOpenSyllabus}
              onScopeChange={handleTopologyScopeChange}
              onActiveSubjectChange={onChangeActiveSubject}
            />
          </TopologyErrorBoundary>
        ) : mapMode === 'cross' ? (
          <div className="space-y-4">
            {onOpenPrinciples && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-indigo-950">
                    少而通 · 5 条第一性原理统一理化生数
                  </div>
                  <p className="text-[11px] text-indigo-800">
                    把分散在 16 条跨科桥与数十个章节中的规律压缩为「守恒 / 极值相切 / 变化率 / 动态平衡 / 正交投影」五大公理模型与跨科迁移训练。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenPrinciples}
                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <span>打开「第一性原理跨科模型网络」全景图</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-center">
              <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <svg viewBox="0 0 520 250" preserveAspectRatio="xMidYMid meet" className="w-full h-auto touch-manipulation">
                  {CROSS_LINKS.map((cl, idx) => {
                    const s1 = LESSON_MAP[cl.from]?.chain;
                    const s2 = LESSON_MAP[cl.to]?.chain;
                    if (!s1 || !s2) return null;
                    const p1 = NODE_POS[s1];
                    const p2 = NODE_POS[s2];
                    const isSel = activeCrossIdx === idx;
                    if (s1 === s2) {
                      return (
                        <g key={cl.id} onClick={() => onSelectCross(idx)} className="cursor-pointer">
                          <circle cx={p1.x + 26} cy={p1.y - 16} r={16} fill="none" stroke="transparent" strokeWidth={14} />
                          <circle
                            cx={p1.x + 26}
                            cy={p1.y - 16}
                            r={16}
                            fill="none"
                            stroke={isSel ? '#b45309' : '#cbd5e1'}
                            strokeWidth={isSel ? 2.5 : 1.1}
                          />
                        </g>
                      );
                    }
                    const mx = (p1.x + p2.x) / 2;
                    const my = (p1.y + p2.y) / 2 - 18;
                    return (
                      <g key={cl.id} onClick={() => onSelectCross(idx)} className="cursor-pointer">
                        <path
                          d={`M ${p1.x},${p1.y} Q ${mx},${my} ${p2.x},${p2.y}`}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={16}
                        />
                        <path
                          d={`M ${p1.x},${p1.y} Q ${mx},${my} ${p2.x},${p2.y}`}
                          fill="none"
                          stroke={isSel ? '#b45309' : '#cbd5e1'}
                          strokeWidth={isSel ? 3 : 1.2}
                          strokeOpacity={isSel ? 1 : 0.75}
                          className="transition-all"
                        />
                      </g>
                    );
                  })}

                  {(Object.keys(NODE_POS) as SubjectKey[]).map((sk) => {
                    const pos = NODE_POS[sk];
                    const highlighted = activeFromSubj === sk || activeToSubj === sk;
                    return (
                      <g key={sk}>
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={highlighted ? 24 : 20}
                          fill={highlighted ? SUBJECT_BG[sk] : '#ffffff'}
                          stroke={highlighted ? SUBJECT_INK[sk] : '#94a3b8'}
                          strokeWidth={highlighted ? 2.5 : 1.4}
                        />
                        <text
                          x={pos.x}
                          y={pos.y + 4}
                          textAnchor="middle"
                          fill={SUBJECT_INK[sk]}
                          fontSize="12"
                          fontWeight="700"
                        >
                          {SUBJECTS[sk].name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <p className="mt-1 text-center text-[11px] text-slate-500">
                  点击图中连线或右侧桥梁标签，查看两科的底层共同方程与考场迁移术
                </p>
              </div>

              <div className="xl:col-span-7 flex flex-wrap gap-1.5">
                {CROSS_LINKS.map((cl, idx) => {
                  const on = activeCrossIdx === idx;
                  return (
                    <button
                      key={cl.id}
                      type="button"
                      onClick={() => onSelectCross(on ? null : idx)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        on
                          ? 'border-amber-500 bg-amber-50 text-amber-900 font-semibold'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      {cl.concept}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeCross && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[240px]">
                    <div className="text-xs font-bold text-amber-900">
                      跨科底层同构 · <SciText text={activeCross.concept} />
                    </div>
                    <div className="text-xs font-semibold text-slate-800">
                      第一性原理：<SciText text={activeCross.principle} />
                    </div>
                    <p className="text-xs leading-relaxed text-slate-700">
                      <SciText text={activeCross.insight} />
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[activeCross.from, activeCross.to].map((lid) => {
                      const les = LESSON_MAP[lid];
                      if (!les) return null;
                      return (
                        <button
                          key={lid}
                          type="button"
                          onClick={() => onSelectLesson(lid)}
                          className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                        >
                          第 {les.no} 讲 {les.short || les.title.slice(0, 6)} →
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-amber-200/70 bg-white p-3 text-xs">
                    <div className="font-bold text-blue-700">{activeCross.formulaMap.leftLabel}</div>
                    <div className="mt-1 font-mono-num text-slate-800">
                      <SciText text={activeCross.formulaMap.leftExpr} />
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-200/70 bg-white p-3 text-xs">
                    <div className="font-bold text-emerald-700">{activeCross.formulaMap.rightLabel}</div>
                    <div className="mt-1 font-mono-num text-slate-800">
                      <SciText text={activeCross.formulaMap.rightExpr} />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-emerald-200 bg-white px-3.5 py-2.5 text-xs text-slate-800">
                  <span className="font-bold text-emerald-700 mr-1.5">考场迁移破题术：</span>
                  <SciText text={activeCross.examTransfer} />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CHAINS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setChainSubj(c.id);
                    onChangeActiveSubject(c.id);
                  }}
                  className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation ${
                    chainSubj === c.id
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {chainLessons.map((les) => {
                const conn = getLessonConnections(les.id);
                const isDone = !!state.lessons[les.id];
                const { branches, leafCount: atomCnt } = lessonBranchSummary[les.id] || {
                  branches: [],
                  leafCount: 0,
                };
                return (
                  <div
                    key={les.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectLesson(les.id)}
                        className="text-left text-sm font-bold text-slate-900 hover:text-blue-700 cursor-pointer flex items-center gap-2.5"
                      >
                        <LessonDiagramThumb lessonId={les.id} subject={les.chain} size="md" />
                        <span className="font-mono-num text-xs px-1.5 py-0.5 rounded bg-white border border-slate-200 text-blue-700">
                          {les.no}
                        </span>
                        <span>
                          <SciText text={les.title} />
                        </span>
                        {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectLesson(les.id)}
                        className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        进入精讲与图解 ({branches.length}二级原子/{atomCnt}三级公式) →
                      </button>
                    </div>
                    <p className="text-xs text-slate-600">
                      <SciText text={les.sub} />
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {branches.map((br) => (
                        <span
                          key={br.id}
                          className="rounded bg-white border border-slate-200 px-2 py-0.5 text-slate-700 font-medium"
                        >
                          ❖ <SciText text={br.label} /> · {br.textbookRef.pages} ({br.atoms.length}式)
                        </span>
                      ))}
                      {conn.outgoing.map((out) => (
                        <span
                          key={out.lesson.id}
                          className="rounded bg-blue-50 border border-blue-200 px-2 py-0.5 text-blue-800"
                        >
                          → 延伸第{out.lesson.no}讲：<SciText text={out.why} />
                        </span>
                      ))}
                      {conn.crossLinks.map((cl) => (
                        <span
                          key={cl.id}
                          className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-amber-800 font-medium"
                        >
                          跨科同构：<SciText text={cl.concept} />
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <SubjectPriorityPanel
        state={state}
        activeSubject={activeSubject}
        onChangeSubject={onChangeActiveSubject}
        onSelectLesson={onSelectLesson}
        onTogglePoint={onTogglePoint}
        onOpenSyllabus={onOpenSyllabus}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CHAINS.map((c) => {
          const ls = lessonsByChain[c.id] || [];
          const doneN = ls.filter((l) => state.lessons[l.id]).length;
          const ink = SUBJECT_INK[c.id];
          const subjStats = allSubjectStats[c.id];
          return (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <div className="text-sm font-bold" style={{ color: ink }}>
                    {c.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {c.sub} · {subjStats.secondaryAtoms}二级原子 / {subjStats.tertiaryFormulas}三级公式
                  </div>
                </div>
                <span className="font-mono-num text-xs font-semibold text-slate-600 shrink-0">
                  {doneN}/{ls.length} 讲
                </span>
              </div>
              <div className="space-y-1.5">
                {ls.map((l) => {
                  const isDone = !!state.lessons[l.id];
                  const isHighlighted =
                    activeCross && (activeCross.from === l.id || activeCross.to === l.id);
                  const summary = lessonBranchSummary[l.id];
                  const brLen = summary ? summary.branches.length : 0;
                  const leafCount = summary ? summary.leafCount : 0;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onSelectLesson(l.id)}
                      className={`w-full flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors cursor-pointer touch-manipulation ${
                        isHighlighted
                          ? 'border-amber-500 bg-amber-50 text-amber-950 font-semibold'
                          : isDone
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                          : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-blue-300 hover:bg-white'
                      }`}
                    >
                      <LessonDiagramThumb lessonId={l.id} subject={l.chain} size="sm" />
                      <span
                        className="font-mono-num text-[11px] font-bold shrink-0"
                        style={{ color: ink }}
                      >
                        {l.no}
                      </span>
                      <span className="flex-1 truncate font-medium">
                        <SciText text={l.title} />
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-500 shrink-0">
                        {brLen}原·{leafCount}式
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
