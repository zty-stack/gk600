import React, { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  ALL_CHAPTERS,
  CHAP_TO_LESSON,
  DEFAULT_ENGINE_CONFIG,
  LESSON_MAP,
  STAGE_TARGET_600,
  SUBJECTS,
  SUBJECT_INK,
  SUBJECT_ORDER,
  baseTotalScore,
  clamp,
  masteryOfChapter,
  rankedChapters,
  stageTargetTotalScore,
  targetTotalScore,
} from '../data/curriculum';
import { EngineConfig, SubjectKey, TRAP_ADVICE, TrapType, WorkbenchState } from '../types/workbench';
import { RoiMicroQuizQuestion, RoiTargetItem, computeAllPointRoi } from '../utils/roiEngine';
import { SciText } from '../utils/sciText';
import { DigitalTwinPanel } from './DigitalTwinPanel';
import { EngineTunePanel } from './diag/EngineTunePanel';
import { SyllabusListSection } from './diag/SyllabusListSection';

interface DiagSyllabusViewProps {
  state: WorkbenchState;
  initialSubTab?: 'diag' | 'syllabus' | 'twin';
  initialSubj?: 'all' | SubjectKey;
  navTarget?: { subTab?: 'diag' | 'syllabus' | 'twin'; subj?: SubjectKey } | null;
  onClearNavTarget?: () => void;
  onUpdateScores: (kind: 'base' | 'stageTarget' | 'target', subj: SubjectKey, val: number) => void;
  onTogglePoint: (chapId: string, ptIdx: number) => void;
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenPractice?: (lessonId: string) => void;
  onUpdateEngineConfig?: (patch: Partial<EngineConfig>) => void;
  onResolveTwinAlert?: (alertId: string) => void;
  onSubmitRoiCalibration?: (payload: {
    target: RoiTargetItem;
    quizTotal: number;
    quizCorrect: number;
    elapsedMins: number;
    missedItems?: { question: RoiMicroQuizQuestion; pickedIdx: number }[];
  }) => void;
  onOpenCalibration?: () => void;
}

export const DiagSyllabusView: React.FC<DiagSyllabusViewProps> = ({
  state,
  initialSubTab = 'diag',
  initialSubj = 'all',
  navTarget,
  onClearNavTarget,
  onUpdateScores,
  onTogglePoint,
  onSetPointMastery,
  onOpenLesson,
  onOpenPractice,
  onUpdateEngineConfig,
  onResolveTwinAlert,
  onOpenCalibration,
}) => {
  const [subTabOverride, setSubTabOverride] = useState<{
    from: 'diag' | 'syllabus' | 'twin';
    val: 'diag' | 'syllabus' | 'twin';
  } | null>(null);
  const [subjOverride, setSubjOverride] = useState<{
    from: 'all' | SubjectKey;
    val: 'all' | SubjectKey;
  } | null>(null);
  const subTab =
    subTabOverride && subTabOverride.from === initialSubTab ? subTabOverride.val : initialSubTab;
  const subjFilter =
    subjOverride && subjOverride.from === initialSubj ? subjOverride.val : initialSubj;
  const setSubTab = (val: 'diag' | 'syllabus' | 'twin') =>
    setSubTabOverride({ from: initialSubTab, val });
  const setSubjFilter = (val: 'all' | SubjectKey) =>
    setSubjOverride({ from: initialSubj, val });

  const [weakOnly, setWeakOnly] = useState(false);
  const [roiGranularity, setRoiGranularity] = useState<'point' | 'chapter'>('point');
  const [showEngineTune, setShowEngineTune] = useState(false);
  const cfg = { ...DEFAULT_ENGINE_CONFIG, ...(state.engineConfig || {}) };

  useEffect(() => {
    if (!navTarget) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      if (navTarget.subTab) {
        setSubTabOverride({ from: initialSubTab, val: navTarget.subTab });
      }
      if (navTarget.subj) {
        setSubjOverride({ from: initialSubj, val: navTarget.subj });
      }
      onClearNavTarget?.();
    });
    return () => {
      active = false;
    };
  }, [navTarget, onClearNavTarget, initialSubTab, initialSubj]);

  const ranked = useMemo(
    () => rankedChapters(state, subjFilter === 'all' ? undefined : subjFilter),
    [state, subjFilter]
  );

  const pointRanked = useMemo(
    () => computeAllPointRoi(state, subjFilter === 'all' ? undefined : subjFilter),
    [state, subjFilter]
  );

  const filteredChapters = useMemo(
    () =>
      ALL_CHAPTERS.filter((c) => {
        if (subjFilter !== 'all' && c.subj !== subjFilter) return false;
        if (weakOnly && masteryOfChapter(c, state.pts) >= 0.85) return false;
        return true;
      }),
    [subjFilter, weakOnly, state.pts]
  );

  const trapList = useMemo(() => {
    const keys = Object.keys(TRAP_ADVICE) as TrapType[];
    const total = keys.reduce((acc, k) => acc + (state.trapStat[k] || 0), 0);
    return {
      total,
      rows: keys
        .map((k) => ({ trap: k, count: state.trapStat[k] || 0 }))
        .filter((x) => x.count > 0)
        .sort((a, b) => b.count - a.count),
    };
  }, [state.trapStat]);

  const baseSum = baseTotalScore(state);
  const stageSum = stageTargetTotalScore(state);
  const tgtSum = targetTotalScore(state);
  const isCalibrated = Boolean(state.calibration?.calibrated);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setSubTab('diag')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'diag' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            提分诊断与 ROI 排序
          </button>
          <button
            type="button"
            onClick={() => setSubTab('twin')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'twin' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            学情数字孪生 · 假会识别
          </button>
          <button
            type="button"
            onClick={() => setSubTab('syllabus')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'syllabus' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            全 {ALL_CHAPTERS.length} 章考纲与四川教材清单
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onUpdateEngineConfig && (
            <button
              type="button"
              onClick={() => setShowEngineTune((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                showEngineTune
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>引擎阈值调校</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSubjFilter('all')}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
              subjFilter === 'all'
                ? 'bg-cyan-50 text-cyan-800 border border-cyan-300'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            全部 6 科
          </button>
          {SUBJECT_ORDER.map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => setSubjFilter(sk)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                subjFilter === sk
                  ? 'bg-blue-50 text-blue-800 border border-blue-300'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              {SUBJECTS[sk].name}
            </button>
          ))}
        </div>
      </div>

      {showEngineTune && onUpdateEngineConfig && (
        <EngineTunePanel cfg={cfg} onUpdateEngineConfig={onUpdateEngineConfig} />
      )}

      {subTab === 'twin' ? (
        <DigitalTwinPanel
          state={state}
          subjFilter={subjFilter}
          onSetPointMastery={onSetPointMastery}
          onOpenLesson={onOpenLesson}
          onOpenPractice={onOpenPractice}
          onResolveAlert={onResolveTwinAlert}
        />
      ) : subTab === 'diag' ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                六科基线 · 阶段目标 {stageSum} 分 · 总冲刺计划 {tgtSum} 分拆解
              </h2>
              {isCalibrated ? (
                <p className="text-xs text-slate-600 mt-0.5">
                  当前基线 <b className="font-mono-num text-slate-900">{baseSum}</b> → 阶段目标{' '}
                  <b className="font-mono-num text-amber-700">{stageSum}</b> → 总计划{' '}
                  <b className="font-mono-num text-blue-700">{tgtSum}</b>（总冲刺空间{' '}
                  <b className="font-mono-num text-red-600">+{Math.max(0, tgtSum - baseSum)}</b> 分）。
                  先稳住基础题型底座，再通过第 81–98 讲压轴专题冲刺 750 高分目标。
                </p>
              ) : (
                <p className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2">
                  <span>完成开场校准后显示（约 1 分钟）</span>
                  {onOpenCalibration && (
                    <button
                      type="button"
                      onClick={onOpenCalibration}
                      className="rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700 cursor-pointer"
                    >
                      去校准
                    </button>
                  )}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SUBJECT_ORDER.map((sk) => {
                const sub = SUBJECTS[sk];
                const ink = SUBJECT_INK[sk];
                const cur = state.base[sk];
                const stg = (state.stageTarget || STAGE_TARGET_600)[sk];
                const tgt = state.target[sk];
                const stageGap = Math.max(0, stg - cur);
                const fullGap = Math.max(0, tgt - cur);
                return (
                  <div
                    key={sk}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold" style={{ color: ink }}>
                        {sub.name}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {sub.kind === 'raw' ? '原始分' : '等级赋分'} · 满分 {sub.full}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <label className="text-slate-600 font-medium">
                        当前分
                        <input
                          type="number"
                          min={0}
                          max={sub.full}
                          value={cur}
                          onChange={(e) =>
                            onUpdateScores('base', sk, clamp(Number(e.target.value) || 0, 0, sub.full))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono-num font-bold text-slate-900"
                        />
                      </label>
                      <label className="text-slate-600 font-medium">
                        阶段计划
                        <input
                          type="number"
                          min={0}
                          max={sub.full}
                          value={stg}
                          onChange={(e) =>
                            onUpdateScores('stageTarget', sk, clamp(Number(e.target.value) || 0, 0, sub.full))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono-num font-bold text-amber-700"
                        />
                      </label>
                      <label className="text-slate-600 font-medium">
                        总计划
                        <input
                          type="number"
                          min={0}
                          max={sub.full}
                          value={tgt}
                          onChange={(e) =>
                            onUpdateScores('target', sk, clamp(Number(e.target.value) || 0, 0, sub.full))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono-num font-bold text-blue-700"
                        />
                      </label>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isCalibrated ? (
                        <>
                          阶段缺口 <b className="font-mono-num text-amber-700">+{stageGap}</b> · 总计划缺口{' '}
                          <b className="font-mono-num text-slate-900">+{fullGap}</b> 分
                        </>
                      ) : (
                        <span>完成开场校准后显示差距</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">六类错因诊断画像</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  自测或专项特训做错后自动统计，精准定位你是概念糊、跳步还是审题漏限定词
                </p>
              </div>
              {trapList.total === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  暂无错因记录。去讲义自测或「演练 · 题根 · 推理」做题，错题会自动在此生成错因分布与纠偏处方。
                </p>
              ) : (
                <div className="space-y-3">
                  {trapList.rows.map((r) => {
                    const pct = Math.round((r.count / trapList.total) * 100);
                    return (
                      <div key={r.trap} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-slate-900">{r.trap}</span>
                          <span className="font-mono-num text-slate-600">
                            {r.count} 次 · {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: pct > 30 ? '#dc2626' : pct > 15 ? '#d97706' : '#2563eb',
                            }}
                          />
                        </div>
                        <SciText as="p" className="text-[11px] text-slate-500" text={TRAP_ADVICE[r.trap]} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {roiGranularity === 'point'
                      ? '知识点 / 题型提分性价比分位排行'
                      : '章节投入产出排序'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                    {roiGranularity === 'point'
                      ? '排序逻辑：考频 × 错误率 × 分值权重 × (1 − 掌握度) ÷ 耗时 · 按档位展示避免伪精确'
                      : '综合排序因子：真题考频、未掌握度、分差系数与章节耗时'}
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setRoiGranularity('point')}
                    className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                      roiGranularity === 'point'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    按知识点 / 题型
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoiGranularity('chapter')}
                    className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                      roiGranularity === 'chapter'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    按章节汇总
                  </button>
                </div>
              </div>

              <div className="max-h-[440px] overflow-y-auto pr-1 space-y-2">
                {roiGranularity === 'point'
                  ? pointRanked.slice(0, 35).map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <span className="font-mono-num font-bold text-slate-500 w-5 pt-0.5">
                            {idx + 1}
                          </span>
                          <span
                            className="shrink-0 font-bold pt-0.5"
                            style={{ color: SUBJECT_INK[item.subj] }}
                          >
                            {item.subjShort}
                          </span>
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold text-slate-900 truncate">
                              <SciText text={`${item.chapName} · ${item.questionTypeLabel}`} />
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono-num">
                              f={item.examFreq.toFixed(2)} · e={Math.round(item.errorRate * 100)}%
                              {item.isColdStart ? '(同龄先验)' : ''} · s={item.itemScore}分 · 把握度{' '}
                              {item.confidencePct}% · 耗时 {item.costMins}分钟
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onTogglePoint(item.chapId, item.ptIdx)}
                            className={`rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                              item.masteryLevel === 2
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : item.masteryLevel === 1
                                ? 'border-amber-300 bg-amber-50 text-amber-800'
                                : 'border-slate-300 bg-white text-slate-600'
                            }`}
                          >
                            {item.masteryLabel}
                          </button>
                          <span className="font-mono-num font-bold text-blue-700">
                            {item.expectedGainTier || '中'}回报 · {item.roiPercentileLabel || '前 50%'}
                          </span>
                          {item.lessonId && (
                            <button
                              type="button"
                              onClick={() => onOpenLesson(item.lessonId!)}
                              className="font-semibold text-blue-700 hover:underline cursor-pointer"
                            >
                              第 {item.lessonNo} 讲 →
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  : ranked.slice(0, 24).map((item, idx) => {
                      const sub = SUBJECTS[item.chapter.subj];
                      const ink = SUBJECT_INK[item.chapter.subj];
                      const lid = CHAP_TO_LESSON[item.chapter.id];
                      const tier = idx < 6 ? '高优先' : idx < 15 ? '中优先' : '常规';
                      return (
                        <div
                          key={item.chapter.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span className="font-mono-num font-bold text-slate-500 w-5">
                              {idx + 1}
                            </span>
                            <span className="shrink-0 font-bold" style={{ color: ink }}>
                              {sub.short}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-slate-900">
                                <SciText text={item.chapter.name} />
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono-num">
                                考频权 {item.chapter.w} · 耗时 {item.chapter.h}h · 掌握{' '}
                                {Math.round(item.mastery * 100)}%
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-mono-num font-bold text-cyan-700">
                              {tier}
                            </span>
                            {lid && LESSON_MAP[lid] && (
                              <button
                                type="button"
                                onClick={() => onOpenLesson(lid)}
                                className="font-semibold text-blue-700 hover:underline cursor-pointer"
                              >
                                去听第 {LESSON_MAP[lid].no} 讲 →
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <SyllabusListSection
          chapters={filteredChapters}
          state={state}
          tgtSum={tgtSum}
          weakOnly={weakOnly}
          onToggleWeakOnly={() => setWeakOnly((v) => !v)}
          onTogglePoint={onTogglePoint}
          onOpenLesson={onOpenLesson}
        />
      )}
    </div>
  );
};
