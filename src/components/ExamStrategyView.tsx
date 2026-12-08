import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, GitBranch, ShieldAlert, Zap } from 'lucide-react';
import {
  ExamStrategyPlan,
  PaperStrategyId,
  WorkbenchState,
} from '../types/workbench';
import {
  buildExamStrategyPlan,
  getLatestSubjectBaseline,
} from '../utils/examStrategyEngine';
import { SciText } from '../utils/sciText';
import { StrategyBattleSheet } from './exam/StrategyBattleSheet';
import { StrategyPrintModal } from './exam/StrategyPrintModal';
import { StrategySpeedCurve } from './exam/StrategySpeedCurve';
import { StrategyTimelineSection } from './exam/StrategyTimelineSection';

interface ExamStrategyViewProps {
  state: WorkbenchState;
  onToggleStrategyChecklist: (paperId: string, ruleId: string) => void;
  onNavigate: (target: string) => void;
}

const PAPER_TABS: {
  id: PaperStrategyId;
  short: string;
}[] = [
  { id: 'math', short: '数学 (120m)' },
  { id: 'phy', short: '物理 (75m)' },
  { id: 'chem', short: '化学 (75m)' },
  { id: 'bio', short: '生物 (75m)' },
  { id: 'lizong150', short: '理综合卷 (150m)' },
  { id: 'chinese', short: '语文 (150m)' },
  { id: 'english', short: '英语 (120m)' },
];

export const ExamStrategyView: React.FC<ExamStrategyViewProps> = ({
  state,
  onToggleStrategyChecklist,
  onNavigate,
}) => {
  const [paperId, setPaperId] = useState<PaperStrategyId>('lizong150');
  const baseline = useMemo(
    () => getLatestSubjectBaseline(paperId, state),
    [paperId, state]
  );
  const [simScoreOverride, setSimScoreOverride] = useState<number | null>(null);
  const [selectedSegIdx, setSelectedSegIdx] = useState<number>(0);

  const [simRunning, setSimRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 60>(60);
  const [elapsedMinutesFloat, setElapsedMinutesFloat] = useState(0);
  const [printSheetOpen, setPrintSheetOpen] = useState(false);

  const simScore = simScoreOverride ?? baseline;

  const plan: ExamStrategyPlan = useMemo(
    () => buildExamStrategyPlan(paperId, state, simScore),
    [paperId, state, simScore]
  );

  const handleSelectPaper = (nextId: PaperStrategyId) => {
    setPaperId(nextId);
    setSimScoreOverride(null);
    setSelectedSegIdx(0);
    setSimRunning(false);
    setElapsedMinutesFloat(0);
  };

  useEffect(() => {
    if (!simRunning) return;
    const stepMs = 500;
    const timer = window.setInterval(() => {
      setElapsedMinutesFloat((prev) => {
        const deltaMin = (stepMs / 60000) * simSpeed;
        const next = prev + deltaMin;
        if (next >= plan.totalMinutes) {
          setSimRunning(false);
          return plan.totalMinutes;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [simRunning, simSpeed, plan.totalMinutes]);

  const currentLiveSegIdx = useMemo(() => {
    if (elapsedMinutesFloat <= 0) return -1;
    const found = plan.segments.findIndex(
      (s) => elapsedMinutesFloat <= s.cumulativeEndMinute
    );
    return found === -1 ? plan.segments.length - 1 : found;
  }, [elapsedMinutesFloat, plan.segments]);

  const activeSeg =
    plan.segments[
      currentLiveSegIdx >= 0 && simRunning ? currentLiveSegIdx : selectedSegIdx
    ] || plan.segments[0];

  const doneChecklist = state.strategyChecklistDone?.[paperId] || [];

  const segmentTimeElapsedWithin = useMemo(() => {
    if (!activeSeg) return 0;
    const segStart = activeSeg.cumulativeEndMinute - activeSeg.allocatedMinutes;
    return Math.max(0, elapsedMinutesFloat - segStart);
  }, [activeSeg, elapsedMinutesFloat]);

  const isOverStopLoss =
    simRunning &&
    activeSeg !== undefined &&
    segmentTimeElapsedWithin >= activeSeg.stopLossMinutes &&
    activeSeg.stopLossMinutes < activeSeg.allocatedMinutes;

  return (
    <div className="space-y-5">
      {/* Header + Paper Switcher + Baseline Score Tuner */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              考场执行引擎 · 细到分钟的得分效率、黑洞诊断与单卷作战表
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              聚合全国二卷真题库题型耗时基线、个人每分钟得分曲线与「超时黑洞」，动态生成题序、止损线、检查优先级及涂卡时点。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('review:immunity')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              <GitBranch className="h-3.5 w-3.5 text-blue-700" />
              <span>错因免疫因果树</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('exam:sim')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              <span>进入本卷限时套题训练 + 中途卡题脱敏</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {PAPER_TABS.map((t) => {
            const active = paperId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectPaper(t.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-[#F8F6F1] text-slate-700 hover:bg-white'
                }`}
              >
                {t.short}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center rounded-xl border border-slate-200 bg-[#FDFBF7] p-4">
          <div className="lg:col-span-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">当前套卷目标分结构调节</span>
              <span className="font-mono-num font-bold text-blue-700 text-base">
                {plan.simulatedScore}{' '}
                <span className="text-xs font-normal text-slate-500">
                  / {plan.fullScore}（实测基准 {plan.currentBaselineScore} 分）
                </span>
              </span>
            </div>
            <input
              type="range"
              min={Math.round(plan.fullScore * 0.4)}
              max={plan.fullScore - 3}
              value={simScore}
              onChange={(e) => setSimScoreOverride(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="text-[11px] font-semibold text-slate-700">
              定位档位：{plan.targetBracketLabel}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-num">
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="text-[11px] font-sans text-slate-500">全国二卷时长</div>
              <div className="mt-0.5 text-lg font-bold text-slate-900">
                {plan.totalMinutes} <span className="text-xs font-normal">min</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="text-[11px] font-sans text-slate-500">个人均得效率</div>
              <div className="mt-0.5 text-lg font-bold text-blue-700">
                {plan.speedProfile.avgPersonalRate}{' '}
                <span className="text-xs font-normal">分/m</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="text-[11px] font-sans text-slate-500">止损预计抢回</div>
              <div className="mt-0.5 text-lg font-bold text-emerald-700">
                +{plan.predictedExecutionBonus}{' '}
                <span className="text-xs font-normal">分</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="text-[11px] font-sans text-slate-500">首个涂卡红线</div>
              <div className="mt-0.5 text-lg font-bold text-amber-700">
                {plan.battleSheet.cardFillMarks[0]?.minuteMark || '--'}
              </div>
            </div>
          </div>
        </div>

        {plan.personalizedAlerts.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5 space-y-1.5 text-xs text-amber-950">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
              <span>基于你遥测习惯与高频复发错因生成的考场前置红警</span>
            </div>
            <ul className="space-y-1 pl-5 list-disc text-slate-800">
              {plan.personalizedAlerts.map((al, idx) => (
                <li key={idx}>
                  <SciText text={al} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <StrategyBattleSheet
        plan={plan}
        paperId={paperId}
        onOpenPrintSheet={() => setPrintSheetOpen(true)}
        onOpenSimulator={() => onNavigate('exam:sim')}
      />

      <StrategySpeedCurve plan={plan} />

      <StrategyTimelineSection
        plan={plan}
        paperId={paperId}
        doneChecklist={doneChecklist}
        simRunning={simRunning}
        simSpeed={simSpeed}
        elapsedMinutesFloat={elapsedMinutesFloat}
        selectedSegIdx={selectedSegIdx}
        currentLiveSegIdx={currentLiveSegIdx}
        activeSeg={activeSeg}
        isOverStopLoss={isOverStopLoss}
        onToggleSimRunning={() => setSimRunning((r) => !r)}
        onToggleSimSpeed={() => setSimSpeed((s) => (s === 60 ? 1 : 60))}
        onResetSim={() => {
          setSimRunning(false);
          setElapsedMinutesFloat(0);
        }}
        onSelectSeg={(idx, jumpMin) => {
          setSelectedSegIdx(idx);
          if (jumpMin !== undefined) setElapsedMinutesFloat(jumpMin);
        }}
        onToggleStrategyChecklist={onToggleStrategyChecklist}
      />

      {printSheetOpen && (
        <StrategyPrintModal
          plan={plan}
          onClose={() => setPrintSheetOpen(false)}
        />
      )}
    </div>
  );
};
