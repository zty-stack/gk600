import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Atom,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Layers,
  XCircle,
} from 'lucide-react';
import { LESSON_MAP, SUBJECTS, SUBJECT_BG, SUBJECT_INK } from '../data/curriculum';
import {
  FIRST_PRINCIPLES,
  computeFirstPrincipleNetworkStats,
  getCrossLinksForPrinciple,
  getGenesForPrinciple,
} from '../data/firstPrinciples';
import { FirstPrincipleId, WorkbenchState } from '../types/workbench';
import { SciText } from '../utils/sciText';

interface FirstPrinciplesViewProps {
  state: WorkbenchState;
  onOpenLesson: (lessonId: string) => void;
  onOpenGenes: (geneId?: string) => void;
  onOpenSolver: () => void;
}

const PRINCIPLE_NODE_COORDS: Record<FirstPrincipleId, { x: number; y: number }> = {
  conservation: { x: 112, y: 52 },
  extremum: { x: 112, y: 112 },
  rate: { x: 112, y: 172 },
  equilibrium: { x: 112, y: 232 },
  projection: { x: 112, y: 292 },
};

const SUBJ_HUB_COORDS: Record<'phy' | 'math' | 'chem' | 'bio', { x: number; y: number; label: string }> = {
  phy: { x: 408, y: 62, label: '物理 Physics' },
  math: { x: 408, y: 136, label: '数学 Math' },
  chem: { x: 408, y: 210, label: '化学 Chem' },
  bio: { x: 408, y: 284, label: '生物 Bio' },
};

export const FirstPrinciplesView: React.FC<FirstPrinciplesViewProps> = ({
  state,
  onOpenLesson,
  onOpenGenes,
  onOpenSolver,
}) => {
  const [selectedId, setSelectedId] = useState<FirstPrincipleId>('conservation');
  const [focusedSubj, setFocusedSubj] = useState<'all' | 'phy' | 'math' | 'chem' | 'bio'>('all');
  const [drillPicked, setDrillPicked] = useState<Record<string, number>>({});

  const stats = useMemo(() => computeFirstPrincipleNetworkStats(state), [state]);
  const activeStat = useMemo(
    () => stats.find((s) => s.principle.id === selectedId) || stats[0],
    [stats, selectedId]
  );
  const activeFp = activeStat?.principle;
  const activeCrossLinks = useMemo(
    () => (activeFp ? getCrossLinksForPrinciple(activeFp) : []),
    [activeFp]
  );
  const activeGenes = useMemo(
    () => (activeFp ? getGenesForPrinciple(activeFp) : []),
    [activeFp]
  );

  const getClearedSubjectsCount = (fp: NonNullable<typeof activeFp>) => {
    return fp.subjectNodes.filter((n) => {
      const lessonCleared = n.linkedLessonIds.some(
        (lid) => Boolean(state.lessons[lid]) || (state.recallScores[lid]?.score || 0) >= 70
      );
      const chapCleared = n.linkedChapIds.some((cid) =>
        Object.entries(state.pts).some(([k, v]) => k.startsWith(`${cid}:`) && v >= 1)
      );
      return lessonCleared || chapCleared;
    }).length;
  };
  const activeClearedSubjs = activeFp ? getClearedSubjectsCount(activeFp) : 0;

  const totalUniqueRealCovered = useMemo(
    () => stats.reduce((acc, s) => acc + s.realExamHits, 0),
    [stats]
  );
  const totalGenesCovered = useMemo(() => {
    const ids = new Set<string>();
    FIRST_PRINCIPLES.forEach((fp) =>
      fp.subjectNodes.forEach((n) => n.linkedGeneIds.forEach((gid) => ids.add(gid)))
    );
    return ids.size;
  }, []);

  const visibleNodes = useMemo(
    () =>
      activeFp
        ? activeFp.subjectNodes.filter((n) =>
            focusedSubj === 'all' ? true : n.subj === focusedSubj
          )
        : [],
    [activeFp, focusedSubj]
  );

  if (!activeStat || !activeFp) return null;
  const pickedChoice = drillPicked[activeFp.transferDrill.id];

  return (
    <div className="space-y-6">
      {/* Top Framing Banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <div className="text-xs font-semibold text-blue-700">
            从「死记零散知识点」到「少而通的第一性原理」
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex flex-wrap items-center gap-2">
            <span>物 ↔ 数 ↔ 化 ↔ 生 · 跨学科第一性原理同构模型网络</span>
            <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
              启发式跨科同构类比 · 非数学严格等价
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            顶尖高分从不靠背 500 条孤立结论，而是用 5 套底层守恒、极值、变化率、平衡、正交原理打穿四科题目外壳。点击左侧网络任意公理节点，立即查看统一方程、跨科变量映射与迁移实战。
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono-num shrink-0">
          <div>
            <div className="text-[11px] font-sans text-slate-500">底层元模型</div>
            <div className="text-xl font-bold text-slate-900">{FIRST_PRINCIPLES.length} 套</div>
          </div>
          <div>
            <div className="text-[11px] font-sans text-slate-500">统摄母题基因</div>
            <div className="text-xl font-bold text-blue-700">{totalGenesCovered} 组</div>
          </div>
          <div>
            <div className="text-[11px] font-sans text-slate-500">覆盖考题人次</div>
            <div className="text-xl font-bold text-emerald-700">{totalUniqueRealCovered}+</div>
          </div>
        </div>
      </div>

      {/* Main Split Interactive Stage (2-Zone Sandbox) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT ZONE: Interactive Cross-Subject Isomorphism Graph */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Atom className="h-4 w-4 text-blue-700" />
                <span>模型覆盖网络图</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                点击左侧原理或右侧学科枢纽，高亮查看同构映射
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFocusedSubj('all')}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                focusedSubj === 'all'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
              }`}
            >
              全部四科
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
            <svg
              viewBox="0 0 520 344"
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto select-none"
              role="img"
              aria-label="跨学科第一性原理同构网络图"
            >
              {/* Column Labels */}
              <text x="112" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
                第一性公理 (少而通)
              </text>
              <text x="408" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
                四科具体考法分支
              </text>

              {/* Edges between principles & subjects */}
              {FIRST_PRINCIPLES.map((fp) => {
                const pCoord = PRINCIPLE_NODE_COORDS[fp.id];
                const isFpActive = fp.id === selectedId;
                return fp.subjectNodes.map((node) => {
                  const sCoord = SUBJ_HUB_COORDS[node.subj];
                  const isEdgeHighlighted =
                    isFpActive && (focusedSubj === 'all' || focusedSubj === node.subj);
                  const mx = (pCoord.x + sCoord.x) / 2;
                  return (
                    <path
                      key={`${fp.id}-${node.subj}`}
                      d={`M ${pCoord.x + 82},${pCoord.y} C ${mx},${pCoord.y} ${mx},${sCoord.y} ${sCoord.x - 68},${sCoord.y}`}
                      fill="none"
                      stroke={isEdgeHighlighted ? SUBJECT_INK[node.subj] : '#cbd5e1'}
                      strokeWidth={isEdgeHighlighted ? 2.4 : 0.9}
                      strokeOpacity={isEdgeHighlighted ? 0.9 : 0.35}
                      className="transition-all duration-200"
                    />
                  );
                });
              })}

              {/* Left Nodes: 5 Meta-Principles */}
              {stats.map(({ principle: fp, masteryPct }) => {
                const pos = PRINCIPLE_NODE_COORDS[fp.id];
                const active = fp.id === selectedId;
                const shortLabel = `${fp.orderNo}. ${fp.title.slice(0, 5)}`;
                return (
                  <g
                    key={fp.id}
                    onClick={() => setSelectedId(fp.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={pos.x - 86}
                      y={pos.y - 20}
                      width={172}
                      height={40}
                      rx={8}
                      fill={active ? '#0f172a' : '#ffffff'}
                      stroke={active ? '#0f172a' : '#cbd5e1'}
                      strokeWidth={active ? 2 : 1.2}
                    />
                    <text
                      x={pos.x - 74}
                      y={pos.y + 4}
                      fontSize="12"
                      fontWeight="700"
                      fill={active ? '#ffffff' : '#0f172a'}
                    >
                      {shortLabel}
                    </text>
                    <text
                      x={pos.x + 76}
                      y={pos.y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fontWeight="600"
                      fill={active ? '#93c5fd' : '#64748b'}
                    >
                      {masteryPct}%
                    </text>
                  </g>
                );
              })}

              {/* Right Hubs: Phy, Math, Chem, Bio */}
              {(['phy', 'math', 'chem', 'bio'] as const).map((sk) => {
                const hub = SUBJ_HUB_COORDS[sk];
                const active = focusedSubj === sk || focusedSubj === 'all';
                const highlighted = focusedSubj === sk;
                return (
                  <g
                    key={sk}
                    onClick={() =>
                      setFocusedSubj((prev) => (prev === sk ? 'all' : sk))
                    }
                    className="cursor-pointer"
                  >
                    <rect
                      x={hub.x - 68}
                      y={hub.y - 22}
                      width={136}
                      height={44}
                      rx={8}
                      fill={highlighted ? SUBJECT_BG[sk] : '#ffffff'}
                      stroke={highlighted ? SUBJECT_INK[sk] : '#cbd5e1'}
                      strokeWidth={highlighted ? 2.2 : 1.2}
                      opacity={active ? 1 : 0.65}
                    />
                    <text
                      x={hub.x}
                      y={hub.y + 4}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill={SUBJECT_INK[sk]}
                    >
                      {hub.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* 5 Principle Selector List for quick touch switching */}
          <div className="space-y-1.5">
            {stats.map(({ principle: fp, chapterHits, realExamHits, masteryPct }) => {
              const active = fp.id === selectedId;
              return (
                <button
                  key={fp.id}
                  type="button"
                  onClick={() => setSelectedId(fp.id)}
                  className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white hover:border-blue-400 text-slate-900'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {fp.orderNo}. {fp.title}
                    </div>
                    <div
                      className={`text-[11px] font-mono-num mt-0.5 ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      覆盖 {chapterHits} 章 · {realExamHits} 道真题
                    </div>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-bold shrink-0 ${
                      active ? 'text-emerald-300' : 'text-blue-700'
                    }`}
                  >
                    掌握 {masteryPct}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT ZONE: Selected Principle Deep-Dive & Isomorphism Matrix */}
        <div className="lg:col-span-7 space-y-5">
          {/* Axiom Hero Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-2 font-mono-num">
                <span className="font-bold text-blue-700">原理 {activeFp.orderNo}</span>
                <span aria-hidden="true">·</span>
                <span>{activeStat.compressionRatioText}</span>
              </div>
              <div className="flex items-center gap-2 font-mono-num">
                <span
                  className={`rounded border px-2 py-0.5 text-[11px] font-bold ${
                    activeClearedSubjs >= 3
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  {activeClearedSubjs >= 3
                    ? `跨科已通 (${activeClearedSubjs}/4 科)`
                    : `已连通 ${activeClearedSubjs}/4 科 (≥3 科标已通)`}
                </span>
                <span className="font-bold text-slate-900">
                  当前掌握度 {activeStat.masteryPct}%
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">{activeFp.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600">{activeFp.subtitle}</p>
            </div>

            {/* Unified Formula Bar */}
            <div className="rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3 space-y-1">
              <div className="text-[11px] font-bold text-blue-900">大一统第一性方程</div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-slate-900">
                <SciText text={activeFp.universalAxiomFormula} />
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">{activeFp.axiomaticEssence}</p>

            {/* Subject Filter Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <span className="text-xs font-bold text-slate-800">
                四科同构翻译对照表（同一套公理在不同考场的马甲）
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px]">
                {(['all', 'phy', 'math', 'chem', 'bio'] as const).map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => setFocusedSubj(sk)}
                    className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
                      focusedSubj === sk
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sk === 'all' ? '全四科' : SUBJECTS[sk].name}
                  </button>
                ))}
              </div>
            </div>

            {/* 4-Discipline Isomorphism Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {visibleNodes.map((node) => {
                const firstLesson = node.linkedLessonIds[0];
                const lessonTitle = firstLesson ? LESSON_MAP[firstLesson]?.title : undefined;
                const firstGene = node.linkedGeneIds[0];

                return (
                  <div
                    key={node.subj}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className="font-bold"
                          style={{ color: SUBJECT_INK[node.subj] }}
                        >
                          {SUBJECTS[node.subj].name} · {node.domainTitle}
                        </span>
                      </div>

                      <div className="rounded border border-slate-200 bg-white px-2.5 py-2 font-mono-num text-xs font-semibold text-slate-900">
                        <SciText text={node.canonicalEquation} />
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        <b className="text-slate-900">变量映射：</b>
                        <SciText text={node.variableMapping} />
                      </p>

                      <p className="text-[11px] text-red-900 leading-relaxed">
                        <b>共同易错点：</b>
                        <SciText text={node.commonExamTrap} />
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-2 text-[11px]">
                      {firstLesson && (
                        <button
                          type="button"
                          onClick={() => onOpenLesson(firstLesson)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-800 hover:border-blue-500 cursor-pointer"
                        >
                          <BookOpen className="h-3 w-3 text-blue-700" />
                          <span>{lessonTitle ? lessonTitle.slice(0, 9) : '对应精讲'}</span>
                        </button>
                      )}
                      {firstGene && (
                        <button
                          type="button"
                          onClick={() => onOpenGenes(firstGene)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-800 hover:border-blue-500 cursor-pointer"
                        >
                          <GitBranch className="h-3 w-3 text-emerald-700" />
                          <span>母题变式</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Cross-Subject Transfer Drill */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="text-xs font-bold text-slate-900">
                跨学科同构迁移校验（{SUBJECTS[activeFp.transferDrill.fromSubj].name} 思想 →{' '}
                {SUBJECTS[activeFp.transferDrill.toSubj].name} 考场秒杀）
              </div>
              <span className="text-[11px] text-slate-500">认出马甲底下的同一条方程</span>
            </div>

            <p className="text-xs sm:text-sm text-slate-900 leading-relaxed font-medium">
              <SciText text={activeFp.transferDrill.prompt} />
            </p>
            <p className="text-[11px] text-blue-800">
              同构提示：<SciText text={activeFp.transferDrill.isomorphismHint} />
            </p>

            <div className="space-y-2">
              {activeFp.transferDrill.options.map((opt, idx) => {
                const answered = pickedChoice !== undefined;
                const isThis = pickedChoice === idx;
                const isCorr = idx === activeFp.transferDrill.correctIdx;
                let cls =
                  'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-white';
                if (answered) {
                  if (isCorr) cls = 'border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold';
                  else if (isThis) cls = 'border-red-300 bg-red-50 text-red-900';
                  else cls = 'border-slate-200 bg-slate-50/40 text-slate-500';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setDrillPicked((prev) => ({
                        ...prev,
                        [activeFp.transferDrill.id]: idx,
                      }))
                    }
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs leading-relaxed transition-colors cursor-pointer flex items-start gap-2.5 ${cls}`}
                  >
                    <span className="font-mono-num font-bold shrink-0 mt-0.5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="flex-1">
                      <SciText text={opt} />
                    </span>
                    {answered && isCorr && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    )}
                    {answered && isThis && !isCorr && (
                      <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {pickedChoice !== undefined && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-emerald-950 leading-relaxed">
                <b>同构解析：</b>
                <SciText text={activeFp.transferDrill.explanation} />
              </div>
            )}
          </div>

          {/* Linked Cross-Subject Formula Bridges & Question Genes */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-blue-700" />
                <span>本原理直连跨科同构桥与母题基因（共 {activeGenes.length} 组）</span>
              </h4>
              <button
                type="button"
                onClick={onOpenSolver}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                <span>去可验证学科推理台验算公式</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {activeCrossLinks.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeCrossLinks.map((cl) => (
                  <div
                    key={cl.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1.5 text-xs"
                  >
                    <div className="font-bold text-slate-900">{cl.concept}</div>
                    <div className="font-mono-num text-[11px] text-blue-900">
                      <SciText text={`${cl.formulaMap.leftLabel}: ${cl.formulaMap.leftExpr}`} />
                      {'  ⟺  '}
                      <SciText text={`${cl.formulaMap.rightLabel}: ${cl.formulaMap.rightExpr}`} />
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      <SciText text={cl.examTransfer} />
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {activeGenes.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onOpenGenes(g.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-blue-500 cursor-pointer"
                >
                  <span
                    className="font-bold"
                    style={{ color: SUBJECT_INK[g.subj] }}
                  >
                    {SUBJECTS[g.subj].short}
                  </span>
                  <span>{g.title}</span>
                  <ArrowRight className="h-3 w-3 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
