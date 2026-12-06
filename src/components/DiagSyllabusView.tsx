import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Filter, FlaskConical, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  ALL_CHAPTERS,
  CHAP_TO_LESSON,
  DEFAULT_ENGINE_CONFIG,
  LESSON_MAP,
  STAGE_TARGET_600,
  SUBJECTS,
  SUBJECT_INK,
  SUBJECT_ORDER,
  TEXTBOOK_MAP,
  baseTotalScore,
  clamp,
  masteryOfChapter,
  rankedChapters,
  stageTargetTotalScore,
  targetTotalScore,
} from '../data/curriculum';
import { EngineConfig, SubjectKey, TRAP_ADVICE, TrapType, WorkbenchState } from '../types/workbench';
import { computeAllPointRoi } from '../utils/roiEngine';
import { SciText } from '../utils/sciText';
import { DigitalTwinPanel } from './DigitalTwinPanel';

interface DiagSyllabusViewProps {
  state: WorkbenchState;
  initialSubTab?: 'diag' | 'syllabus' | 'twin';
  initialSubj?: 'all' | SubjectKey;
  onUpdateScores: (kind: 'base' | 'stageTarget' | 'target', subj: SubjectKey, val: number) => void;
  onTogglePoint: (chapId: string, ptIdx: number) => void;
  onSetPointMastery?: (chapId: string, ptIdx: number, val: 0 | 1 | 2) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenPractice?: (lessonId: string) => void;
  onUpdateEngineConfig?: (patch: Partial<EngineConfig>) => void;
  onResolveTwinAlert?: (alertId: string) => void;
}

export const DiagSyllabusView: React.FC<DiagSyllabusViewProps> = ({
  state,
  initialSubTab = 'diag',
  initialSubj = 'all',
  onUpdateScores,
  onTogglePoint,
  onSetPointMastery,
  onOpenLesson,
  onOpenPractice,
  onUpdateEngineConfig,
  onResolveTwinAlert,
}) => {
  const [subTab, setSubTab] = useState<'diag' | 'syllabus' | 'twin'>(initialSubTab);
  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>(initialSubj);
  const [weakOnly, setWeakOnly] = useState(false);
  const [roiGranularity, setRoiGranularity] = useState<'point' | 'chapter'>('point');
  const [showEngineTune, setShowEngineTune] = useState(false);
  const cfg = { ...DEFAULT_ENGINE_CONFIG, ...(state.engineConfig || {}) };

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    setSubjFilter(initialSubj);
  }, [initialSubj]);

  const ranked = useMemo(
    () => rankedChapters(state, subjFilter === 'all' ? undefined : subjFilter),
    [state, subjFilter]
  );

  const pointRanked = useMemo(
    () => computeAllPointRoi(state, subjFilter === 'all' ? undefined : subjFilter),
    [state, subjFilter]
  );

  const filteredChapters = useMemo(() => {
    return ALL_CHAPTERS.filter((c) => {
      if (subjFilter !== 'all' && c.subj !== subjFilter) return false;
      if (weakOnly && masteryOfChapter(c, state.pts) >= 0.85) return false;
      return true;
    });
  }, [subjFilter, weakOnly, state.pts]);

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

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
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
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div>
              <div className="font-bold text-slate-900">
                全局引擎参数与阈值调校（修改后 1 次重绘实时生效）
              </div>
              <div className="text-[11px] text-slate-500">
                覆盖 ROI 平滑速率 α、边际上限 m_cap、孪生冷启动观察题数 N、蒙对时间比、错因连续不犯免疫线、止损倍数与考前两周模式
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateEngineConfig({ ...DEFAULT_ENGINE_CONFIG })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>恢复默认</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>ROI 校准平滑 α</span>
                <span className="font-mono-num text-blue-700">{cfg.roiEmaAlpha.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.6}
                step={0.05}
                value={cfg.roiEmaAlpha}
                onChange={(e) => onUpdateEngineConfig({ roiEmaAlpha: Number(e.target.value) })}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
            <label className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>KC 边际上限 m_cap</span>
                <span className="font-mono-num text-blue-700">{Math.round(cfg.roiMCap * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.65}
                max={0.95}
                step={0.02}
                value={cfg.roiMCap}
                onChange={(e) => onUpdateEngineConfig({ roiMCap: Number(e.target.value) })}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
            <label className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>孪生冷启动观察线 N</span>
                <span className="font-mono-num text-blue-700">{cfg.twinColdStartN} 题</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={10}
                value={cfg.twinColdStartN}
                onChange={(e) => onUpdateEngineConfig({ twinColdStartN: Number(e.target.value) })}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
            <label className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>蒙对短时比例</span>
                <span className="font-mono-num text-blue-700">×{cfg.twinLuckyGuessRatio.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.15}
                max={0.5}
                step={0.05}
                value={cfg.twinLuckyGuessRatio}
                onChange={(e) => onUpdateEngineConfig({ twinLuckyGuessRatio: Number(e.target.value) })}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
            <label className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>错因免疫连续达标</span>
                <span className="font-mono-num text-blue-700">{cfg.immunityCleanStreakTarget} 次</span>
              </div>
              <input
                type="range"
                min={2}
                max={5}
                step={1}
                value={cfg.immunityCleanStreakTarget}
                onChange={(e) =>
                  onUpdateEngineConfig({ immunityCleanStreakTarget: Number(e.target.value) })
                }
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
            <label className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>考场止损线倍数</span>
                <span className="font-mono-num text-blue-700">×{cfg.strategyStopLossMult.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={1.2}
                max={2.2}
                step={0.1}
                value={cfg.strategyStopLossMult}
                onChange={(e) =>
                  onUpdateEngineConfig({ strategyStopLossMult: Number(e.target.value) })
                }
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
            <label className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
              <div className="flex justify-between font-semibold text-slate-700">
                <span>FSRS 记忆保留目标</span>
                <span className="font-mono-num text-blue-700">{Math.round(cfg.fsrsTargetRetention * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.82}
                max={0.96}
                step={0.02}
                value={cfg.fsrsTargetRetention}
                onChange={(e) =>
                  onUpdateEngineConfig({ fsrsTargetRetention: Number(e.target.value) })
                }
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
              <div className="font-semibold text-slate-700">考前两周减量保底模式</div>
              <div className="grid grid-cols-3 gap-1 pt-0.5">
                {(['auto', 'on', 'off'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateEngineConfig({ preExamTwoWeekMode: mode })}
                    className={`rounded border py-1 text-[11px] font-semibold cursor-pointer ${
                      cfg.preExamTwoWeekMode === mode
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {mode === 'auto' ? '自动(≤14d)' : mode === 'on' ? '强制开启' : '关闭'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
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
          {/* Score Matrix & Raw vs Graded note */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  六科基线 · 阶段计划 {stageSum} 分 · 总计划 {tgtSum} 分拆解（可微调）
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  当前总分 <b className="font-mono-num text-slate-900">{baseSum}</b> → 阶段计划{' '}
                  <b className="font-mono-num text-amber-700">{stageSum}</b> → 总计划{' '}
                  <b className="font-mono-num text-blue-700">{tgtSum}</b>（总冲刺空间{' '}
                  <b className="font-mono-num text-red-600">+{Math.max(0, tgtSum - baseSum)}</b> 分）。
                  先确保阶段 600 底座稳固，再按第 81–98 讲（18 大 750 进阶专题）攻克压轴清零满分 750。
                </p>
              </div>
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
                      阶段缺口 <b className="font-mono-num text-amber-700">+{stageGap}</b> · 满分缺口{' '}
                      <b className="font-mono-num text-slate-900">+{fullGap}</b> 分
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Error Trap Profile + ROI Table */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">八大错因诊断画像</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  自测或专项特训做错后自动统计，精准定位你是概念糊、跳步还是审题漏限定词
                </p>
              </div>
              {trapList.total === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  暂无错因记录。去讲义自测或「真题 · 特训 · 模考」做题，错题会自动在此生成错因分布与纠偏处方。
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
                      ? '知识点 / 题型单位时间提分 ROI 排行'
                      : '章节投入产出比（ROI）排行'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                    {roiGranularity === 'point'
                      ? '提分效率 (分/时) = (考频 × 你的错误率 × 单题分值) ÷ 掌握耗时'
                      : '章节综合指数 = 真题考频^1.5 × (1 − 掌握度) × 分差系数 ÷ 章节耗时'}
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
                              {item.confidencePct}% · 耗时 {item.costMins}分钟 · 预计 +
                              {item.expectedGain.toFixed(2)}分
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
                            +{item.gainPerMin.toFixed(3)} 分/分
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
                              <div className="text-[11px] text-slate-500">
                                考频权 {item.chapter.w} · 耗时 {item.chapter.h}h · 掌握{' '}
                                {Math.round(item.mastery * 100)}%
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-mono-num font-bold text-cyan-700">
                              ROI {item.idx.toFixed(1)}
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
        /* Syllabus + Textbook + Labs Checklist */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-xs">
            <span className="text-slate-600">
              点击每条考点左侧状态标签切换：<b className="text-slate-500">未掌握</b> →{' '}
              <b className="text-amber-700">模糊</b> → <b className="text-emerald-700">已掌握</b>（实时折算到 {tgtSum} 分总计划推进度）
            </span>
            <button
              type="button"
              onClick={() => setWeakOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold cursor-pointer ${
                weakOnly
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>{weakOnly ? '仅看未吃透章节' : '显示全部章节'}</span>
            </button>
          </div>

          <div className="space-y-4">
            {filteredChapters.map((ch) => {
              const sub = SUBJECTS[ch.subj];
              const ink = SUBJECT_INK[ch.subj];
              const m = masteryOfChapter(ch, state.pts);
              const tb = TEXTBOOK_MAP[ch.id];
              const lid = CHAP_TO_LESSON[ch.id];

              return (
                <div
                  key={ch.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold" style={{ color: ink }}>
                          {sub.name}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          <SciText text={ch.name} />
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-blue-700" />
                        <span>{ch.book}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-xs font-bold text-cyan-700">
                        掌握 {Math.round(m * 100)}%
                      </span>
                      {lid && LESSON_MAP[lid] && (
                        <button
                          type="button"
                          onClick={() => onOpenLesson(lid)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                        >
                          <span>第 {LESSON_MAP[lid].no} 讲</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Textbook sections, labs, homework */}
                  {tb && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs space-y-1">
                      {tb.sections && tb.sections.length > 0 && (
                        <div className="text-slate-700">
                          教材节次：<SciText text={tb.sections.join(' ／ ')} />
                        </div>
                      )}
                      {tb.labs && tb.labs.length > 0 && (
                        <div className="text-cyan-800 font-medium flex items-start gap-1.5">
                          <FlaskConical className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          <span>
                            实验：<SciText text={tb.labs.join('；')} />
                          </span>
                        </div>
                      )}
                      {tb.hw && (
                        <div className="text-amber-800 font-medium">
                          必做课后题：<SciText text={tb.hw} />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Interactive mastery checklist points */}
                  <div className="space-y-1.5">
                    {ch.pts.map((pt, pi) => {
                      const val = state.pts[`${ch.id}:${pi}`] || 0;
                      const label = val === 2 ? '已掌握' : val === 1 ? '模糊' : '未掌握';
                      const dotColor =
                        val === 2
                          ? 'bg-emerald-600 text-white'
                          : val === 1
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-200 text-slate-600';
                      return (
                        <button
                          key={pi}
                          type="button"
                          onClick={() => onTogglePoint(ch.id, pi)}
                          className="w-full flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-left text-xs hover:border-blue-300 hover:bg-white cursor-pointer"
                        >
                          <span
                            className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${dotColor}`}
                          >
                            {label}
                          </span>
                          <span className={`leading-relaxed ${val === 2 ? 'text-slate-400 line-through' : 'text-slate-800 font-medium'}`}>
                            <SciText text={pt} />
                          </span>
                          {val === 2 && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 ml-auto mt-0.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
