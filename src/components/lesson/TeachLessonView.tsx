import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  GitBranch,
  Layers,
  Lightbulb,
} from 'lucide-react';
import {
  LESSON_MAP,
  LESSON_VISUAL_MAP,
  MASTERY_750_LESSON_IDS,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  type LessonConnections,
  type MappedChapterInfo,
} from '../../data/curriculum';
import { getLessonDeepBranches } from '../../data/deepTopology';
import { getDistilledLessonMethod } from '../../data/eliteSchoolResources';
import { getLessonDeepGuide } from '../../data/lessonEnrichment';
import { Lesson, SubjectKey, WorkbenchState } from '../../types/workbench';
import { SciText, renderSciText } from '../../utils/sciText';
import { LessonVisual } from '../InteractiveVisuals';
import { TeachLessonLineagePanel } from './TeachLessonLineagePanel';

const TEACH_STAGE_STORAGE_KEY = 'gk750_teach_stage_v1';
type TeachStage = 'read' | 'check' | 'practice';

function readStoredTeachStage(): TeachStage {
  try {
    const raw = window.localStorage.getItem(TEACH_STAGE_STORAGE_KEY);
    if (raw === 'read' || raw === 'check' || raw === 'practice') return raw;
  } catch {
    // ignore storage errors
  }
  return 'read';
}

function writeStoredTeachStage(stage: TeachStage): void {
  try {
    window.localStorage.setItem(TEACH_STAGE_STORAGE_KEY, stage);
  } catch {
    // ignore storage errors
  }
}

const CONDITIONAL_FRAMING_NOTES: Record<string, { title: string; body: string }> = {
  p1: {
    title: '物理力学总起点定位',
    body: '40–60 分起点建议逐字手推 v-t 图像斜率与面积及匀变速位移公式；若模考已稳定 >70 分，可直接核对核心结论与避坑句后进入牛顿/功能联动练习。',
  },
  ch1: {
    title: '化学分类与物质转化总纲',
    body: '40–60 分起点务必先过强弱电解质与氧化物分类规则再写离子方程式；若化学已 >70 分，可快速核对拆写例外并直接跳至流程题转化应用。',
  },
  c1: {
    title: '氧化还原电子转移总纲',
    body: '基础偏弱（40–60 分）请盯死“升失氧、降得还”与双线桥配平；>70 分可直接略过常规配平推演，重点练陌生情境半反应与电荷守恒。',
  },
  phy8: {
    title: '场路结合过渡定位',
    body: '物理 50–65 分重点打通电势、电势能与动能定理对应关系；>75 分可跳过基础定义推演，直接切入带电粒子偏转临界与示波器综合题。',
  },
  ch5: {
    title: '金属化合物价类二维框架',
    body: '45–65 分建议完整熟记铁铝铜价类二维图主干；>75 分可直接跳转工业流程调 pH 除杂与 Ksp 沉淀转化专题。',
  },
  ch11: {
    title: '电化学空间拆分视角',
    body: '基础档（45–65 分）先按“判极性→写半反应→电子守恒配平”过基础池型；>75 分直接攻克双极膜与串联电解池定量计算。',
  },
};

function renderBoldText(text: string): React.ReactNode {
  return renderSciText(text, { bold: true, strongClassName: 'font-semibold text-slate-900' });
}

interface TeachLessonViewProps {
  state: WorkbenchState;
  curLesson: Lesson;
  connections: LessonConnections | null;
  mappedChapterInfos: MappedChapterInfo[];
  onSelectLesson: (id: string | null) => void;
  onFocusTreeLesson: (lessonId: string) => void;
  onToggleLessonDone: (id: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onOpenSyllabus?: (subj: SubjectKey) => void;
}

export const TeachLessonView: React.FC<TeachLessonViewProps> = ({
  state,
  curLesson,
  connections,
  mappedChapterInfos,
  onSelectLesson,
  onFocusTreeLesson,
  onToggleLessonDone,
  onTogglePoint,
  onOpenSyllabus,
}) => {
  const [openHookTip, setOpenHookTip] = useState(false);
  const [openExamples, setOpenExamples] = useState<Record<number, boolean>>({});
  const [stepRevealCount, setStepRevealCount] = useState<Record<number, number>>({});
  const [activeTopologyBranchIdx, setActiveTopologyBranchIdx] = useState(0);
  const [showAllTopologyBranches, setShowAllTopologyBranches] = useState(false);
  const [eliteDigestChecks, setEliteDigestChecks] = useState<Record<string, boolean>>({});
  const [showAdvancedPanels, setShowAdvancedPanels] = useState(false);
  const [activeStage, setActiveStage] = useState<TeachStage>(() => readStoredTeachStage());

  const deepGuide = useMemo(
    () => getLessonDeepGuide(curLesson.id, curLesson.chain),
    [curLesson]
  );

  const curLessonBranches = useMemo(
    () => getLessonDeepBranches(curLesson),
    [curLesson]
  );

  const internalSpine = useMemo(
    () =>
      curLesson.blocks
        .filter((b) => b.t === 'h' || b.t === 'key')
        .slice(0, 6)
        .map((b) => ({
          kind: b.t === 'h' ? '阶段' : '结论',
          text: ('x' in b ? b.x : '').replace(/\*\*/g, ''),
        })),
    [curLesson]
  );

  const methodGuide = useMemo(() => getDistilledLessonMethod(curLesson), [curLesson]);
  const framingNote = CONDITIONAL_FRAMING_NOTES[curLesson.id];

  return (
    <>
      {/* 3-Stage Sticky Navigation Rail: 读懂 / 自查 / 练透 */}
      <div className="sticky top-14 z-10 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xs px-3 py-2 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              { key: 'read' as const, id: 'sec-read', label: '① 读懂' },
              { key: 'check' as const, id: 'sec-check', label: '② 自查' },
              { key: 'practice' as const, id: 'sec-practice', label: '③ 练透' },
            ] as const
          ).map((nav) => {
            const active = activeStage === nav.key;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => {
                  setActiveStage(nav.key);
                  writeStoredTeachStage(nav.key);
                  document
                    .getElementById(nav.id)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`whitespace-nowrap rounded-lg border px-3 py-1 font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 hover:text-blue-700'
                }`}
              >
                {nav.label}
              </button>
            );
          })}
        </div>
        <span className="font-mono-num text-[11px] text-slate-500 whitespace-nowrap">
          第 {curLesson.no} 讲 · 预计 {curLesson.mins} 分钟
        </span>
      </div>

      {/* Stage 1: 读懂 — Lesson Header Card */}
      <div id="sec-read" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs scroll-mt-28">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span
              className="rounded-md px-2 py-0.5 font-mono-num font-bold whitespace-nowrap"
              style={{
                backgroundColor: SUBJECT_BG[curLesson.chain],
                color: SUBJECT_INK[curLesson.chain],
              }}
            >
              第 {curLesson.no} 讲 · {SUBJECTS[curLesson.chain].name}
            </span>
            {MASTERY_750_LESSON_IDS.has(curLesson.id) && (
              <span className="font-semibold text-indigo-700 whitespace-nowrap">· 高分冲刺进阶</span>
            )}
            <span className="text-slate-500 whitespace-nowrap">· 预计 {curLesson.mins} 分钟</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onFocusTreeLesson(curLesson.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              <GitBranch className="h-3.5 w-3.5 text-blue-700" />
              <span>在 D3 知识拓扑定位</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLessonDone(curLesson.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                state.lessons[curLesson.id]
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{state.lessons[curLesson.id] ? '已学完打卡' : '标记学完'}</span>
            </button>
          </div>
        </div>

        <h2 className="mt-3 text-xl sm:text-2xl font-bold text-slate-900">
          <SciText text={curLesson.title} />
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          <SciText text={curLesson.sub} />
        </p>

        {/* Inline Onepager Warning folded into TeachView */}
        {curLesson.warn && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/75 px-4 py-3 text-xs leading-relaxed text-amber-950 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-900 mr-1.5">本讲高危易错警戒：</span>
              <SciText text={curLesson.warn} />
            </div>
          </div>
        )}

        {/* Conditional Framing for Core Anchor Lessons */}
        {framingNote && (
          <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/45 px-4 py-3 text-xs leading-relaxed text-indigo-950 flex items-start gap-2.5">
            <Compass className="h-4 w-4 text-indigo-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-indigo-900 mr-1.5">{framingNote.title}：</span>
              <span>{framingNote.body}</span>
            </div>
          </div>
        )}

        {/* Hook Question */}
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <Lightbulb className="h-4 w-4" /> 先想一个具体问题（别直接翻结论）
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900">
            <SciText text={curLesson.hook.q} />
          </p>
          <button
            type="button"
            onClick={() => setOpenHookTip((v) => !v)}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
          >
            {openHookTip ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <span>{openHookTip ? '收起直觉提示' : '先对照一下我的直觉哪里容易骗人'}</span>
          </button>
          {openHookTip && (
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              <SciText text={curLesson.hook.tip} />
            </p>
          )}
        </div>
      </div>

      {/* Collapsed-by-default Advanced Reference Accordion */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 bg-[#FDFBF7]">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-indigo-700" />
            <span>进阶资料（四川教材映射 · 思维消化卡 · 谱系关联 · 交互图谱）</span>
          </div>
          <button
            type="button"
            aria-expanded={showAdvancedPanels}
            onClick={() => setShowAdvancedPanels((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            {showAdvancedPanels ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <span>{showAdvancedPanels ? '收起进阶资料' : '展开进阶资料'}</span>
          </button>
        </div>

        {showAdvancedPanels && (
          <div className="border-t border-slate-200 p-4 sm:p-5 space-y-4">
            {/* Linked Sichuan Textbook Details */}
            {mappedChapterInfos.length > 0 && (
              <div className="rounded-xl border border-cyan-200 bg-cyan-50/35 p-4 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-cyan-900 flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-cyan-700" /> 四川教材精确映射与考点掌握度打卡（{mappedChapterInfos.length} 章）
                  </div>
                  {onOpenSyllabus && (
                    <button
                      type="button"
                      onClick={() => onOpenSyllabus(curLesson.chain)}
                      className="font-semibold text-cyan-800 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      前往考纲清单 →
                    </button>
                  )}
                </div>
                {mappedChapterInfos.map(({ chapter: ch, textbook: tb }) => (
                  <div key={ch.id} className="rounded-lg border border-cyan-200/80 bg-white p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-900 font-bold">
                        <SciText text={ch.name} />
                      </span>
                      <span className="text-[11px] font-medium text-cyan-800">{ch.book}</span>
                    </div>
                    {tb?.sections?.length ? (
                      <div className="text-[11px] text-slate-600">
                        对应节次：<SciText text={tb.sections.join(' ／ ')} />
                      </div>
                    ) : null}
                    {tb?.labs?.length ? (
                      <div className="text-[11px] text-cyan-800 font-medium">
                        必做实验：<SciText text={tb.labs.join('；')} />
                      </div>
                    ) : null}
                    {tb?.hw && (
                      <div className="text-[11px] text-amber-800 font-medium">
                        必做课后题：<SciText text={tb.hw} />
                      </div>
                    )}
                    {onTogglePoint && ch.pts.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {ch.pts.map((pt, pi) => {
                          const val = state.pts[`${ch.id}:${pi}`] || 0;
                          const label = val === 2 ? '熟' : val === 1 ? '糊' : '未';
                          const cls =
                            val === 2
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : val === 1
                              ? 'border-amber-300 bg-amber-50 text-amber-800'
                              : 'border-slate-200 bg-slate-50 text-slate-700';
                          return (
                            <button
                              key={pi}
                              type="button"
                              onClick={() => onTogglePoint(ch.id, pi)}
                              className={`rounded border px-2 py-0.5 text-[11px] font-medium cursor-pointer ${cls}`}
                            >
                              [{label}] <SciText text={pt} />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Distilled Pedagogical Execution Card */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/35 p-4 text-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-indigo-950 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-indigo-700" />
                  <span>备考方法论提纯 · 本讲三阶执行卡</span>
                </div>
                <span className="rounded bg-white border border-indigo-200 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                  {methodGuide.diagTier} · {methodGuide.bookRef}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-indigo-200/80 bg-white p-3 space-y-1.5">
                  <div className="font-bold text-blue-800">思维消化三步法（学懂 → 会推 → 写对）</div>
                  <p className="text-[11px] text-slate-700 leading-relaxed">
                    <b>① 课前前置台阶：</b>
                    <SciText text={methodGuide.preStepCompensate} />
                  </p>
                  <p className="text-[11px] text-slate-700 leading-relaxed">
                    <b>② 拐点独立手推：</b>
                    <SciText text={methodGuide.pauseDeriveNode} />
                  </p>
                  <p className="text-[11px] text-slate-700 leading-relaxed">
                    <b>③ 课后合书消化：</b>
                    <SciText text={methodGuide.secondDigest} />
                  </p>
                </div>

                <div className="rounded-lg border border-indigo-200/80 bg-white p-3 space-y-1.5">
                  <div className="font-bold text-cyan-900">母题拆壳建模 & 错因周清</div>
                  <p className="text-[11px] text-slate-700 leading-relaxed">
                    <SciText text={methodGuide.modelSummary} />
                  </p>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    <b>周清铁律：</b>
                    <SciText text={methodGuide.weeklyClearRule} />
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {methodGuide.takeVsDiscard.map((item, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 bg-white/95 px-2.5 py-2 space-y-1">
                    <div className="text-[11px] font-bold text-slate-900">
                      <SciText text={item.label} />
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      <b>取精华：</b>
                      <SciText text={item.keep} />
                    </p>
                    <p className="text-[11px] text-rose-700 leading-relaxed">
                      <b>去糟粕：</b>
                      <SciText text={item.drop} />
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-0.5">
                {methodGuide.digestChecklist.map((step, idx) => {
                  const key = `${curLesson.id}:${idx}`;
                  const checked = !!eliteDigestChecks[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setEliteDigestChecks((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                        checked
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 ${checked ? 'text-emerald-600' : 'text-slate-300'}`}
                      />
                      <span>
                        <SciText text={step} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <TeachLessonLineagePanel
              state={state}
              curLesson={curLesson}
              curLessonBranches={curLessonBranches}
              deepGuide={deepGuide}
              connections={connections}
              internalSpine={internalSpine}
              activeTopologyBranchIdx={activeTopologyBranchIdx}
              showAllTopologyBranches={showAllTopologyBranches}
              onChangeBranchIdx={setActiveTopologyBranchIdx}
              onToggleShowAllBranches={() => setShowAllTopologyBranches((v) => !v)}
              onSelectLesson={onSelectLesson}
              onTogglePoint={onTogglePoint}
            />

            {/* Interactive Visual / Micro-Simulation if mapped */}
            {(() => {
              const lessonVisual = LESSON_VISUAL_MAP[curLesson.id];
              if (!lessonVisual) return null;
              return (
                <LessonVisual
                  kind={lessonVisual.kind}
                  title={lessonVisual.title}
                  caption={lessonVisual.cap}
                />
              );
            })()}
          </div>
        )}
      </div>

      {/* Lesson Body Blocks with Interactive Step-by-Step Reveal */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xs space-y-4">
        {curLesson.blocks.map((b, idx) => {
          if (b.t === 'h') {
            return (
              <h3
                key={idx}
                className="pt-4 text-base font-bold text-slate-900 border-t border-slate-100 first:border-t-0 first:pt-0"
              >
                <SciText text={b.x} />
              </h3>
            );
          }
          if (b.t === 'p') {
            return (
              <p key={idx} className="text-sm leading-7 text-slate-700">
                {renderBoldText(b.x)}
              </p>
            );
          }
          if (b.t === 'key') {
            return (
              <div
                key={idx}
                className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm leading-relaxed text-slate-800"
              >
                <span className="mr-2 font-bold text-blue-700">核心结论</span>
                {renderBoldText(b.x)}
              </div>
            );
          }
          if (b.t === 'warn') {
            return (
              <div
                key={idx}
                className="rounded-xl border border-amber-200 bg-amber-50/75 px-4 py-3 text-sm leading-relaxed text-slate-800"
              >
                <span className="mr-2 font-bold text-amber-800">考场避坑</span>
                {renderBoldText(b.x)}
              </div>
            );
          }
          if (b.t === 'back') {
            return (
              <div
                key={idx}
                className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 text-sm leading-relaxed text-slate-800"
              >
                <span className="mr-2 font-bold text-emerald-700">回扣开篇问题</span>
                {renderBoldText(b.x)}
              </div>
            );
          }
          if (b.t === 'steps') {
            const total = b.items.length;
            const shown = stepRevealCount[idx] ?? 1;
            const visibleItems = b.items.slice(0, shown);
            return (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-cyan-800">
                    <SciText text={b.title} />
                  </div>
                  <span className="font-mono-num text-[11px] text-slate-500">
                    推导步进 {Math.min(shown, total)}/{total}
                  </span>
                </div>
                <ol className="space-y-2">
                  {visibleItems.map((st, si) => (
                    <li key={si} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
                      <span className="font-mono-num text-xs font-bold text-blue-700 mt-1">
                        0{si + 1}
                      </span>
                      <span>{renderBoldText(st)}</span>
                    </li>
                  ))}
                </ol>
                {total > 1 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {shown < total ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setStepRevealCount((p) => ({
                              ...p,
                              [idx]: Math.min(total, (p[idx] ?? 1) + 1),
                            }))
                          }
                          className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                          先自己想下一步，再点展开第 0{shown + 1} 步
                        </button>
                        <button
                          type="button"
                          onClick={() => setStepRevealCount((p) => ({ ...p, [idx]: total }))}
                          className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          一键展开全部 {total} 步
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setStepRevealCount((p) => ({ ...p, [idx]: 1 }))}
                        className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        折叠回第 1 步（重新自推一遍）
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          }
          if (b.t === 'ex') {
            const isOpen = !!openExamples[idx];
            return (
              <div
                key={idx}
                className="rounded-xl border border-violet-200 bg-violet-50/40 p-4 space-y-2"
              >
                <div className="text-xs font-bold text-violet-800">例题拆解</div>
                <p className="text-sm leading-relaxed text-slate-900 font-medium">
                  {renderBoldText(b.q)}
                </p>
                <button
                  type="button"
                  onClick={() => setOpenExamples((p) => ({ ...p, [idx]: !p[idx] }))}
                  className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  {isOpen ? '收起标准解析' : '自己想完后，点开看标准推导'}
                </button>
                {isOpen && (
                  <div className="pt-2 border-t border-violet-200/60 space-y-2 text-sm leading-relaxed text-slate-700">
                    {b.steps && b.steps.length > 0 && (
                      <ol className="space-y-1.5">
                        {b.steps.map((st, si) => (
                          <li key={si} className="flex gap-2">
                            <span className="font-mono-num text-xs font-bold text-violet-700 mt-0.5">
                              ({si + 1})
                            </span>
                            <span>{renderBoldText(st)}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                      结论：{renderBoldText(b.ans)}
                    </div>
                  </div>
                )}
              </div>
            );
          }
          if (b.t === 'svg') {
            if (LESSON_VISUAL_MAP[curLesson.id]?.kind === b.k) return null;
            return <LessonVisual key={idx} kind={b.k} caption={b.cap} />;
          }
          return null;
        })}

        {curLesson.nail && (
          <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50/60 p-4 space-y-1.5">
            <div className="text-xs font-bold text-cyan-800">合书前钉死这一句</div>
            <p className="text-sm leading-relaxed font-medium text-slate-900">
              {renderBoldText(curLesson.nail)}
            </p>
          </div>
        )}

        {curLesson.links.length > 0 && (
          <div className="pt-2 flex flex-wrap gap-2">
            {curLesson.links.map((lk) => {
              const target = LESSON_MAP[lk.id];
              if (!target) return null;
              return (
                <button
                  key={lk.id}
                  type="button"
                  onClick={() => onSelectLesson(lk.id)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-blue-400 cursor-pointer"
                >
                  <div className="font-bold text-blue-700">
                    串联 → 第 {target.no} 讲 <SciText text={target.title} />
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    <SciText text={lk.why} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};
