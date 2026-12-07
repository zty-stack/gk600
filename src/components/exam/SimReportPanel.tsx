import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Info,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_BG, SUBJECT_INK } from '../../data/curriculum';
import {
  FullSimItemGrade,
  FullSimPaper,
  FullSimPresetId,
  FullSimulationRecord,
  PaperStrategyId,
  WorkbenchState,
} from '../../types/workbench';
import { buildExamStrategyPlan } from '../../utils/examStrategyEngine';
import { FULL_SIM_DISCLAIMER } from '../../utils/fullExamEngine';
import { SciText } from '../../utils/sciText';

interface SimReportPanelProps {
  paper: FullSimPaper;
  state: WorkbenchState;
  reportData: {
    itemGrades: FullSimItemGrade[];
    record: FullSimulationRecord;
    mistakeCount: number;
  };
  onOpenLesson: (lessonId: string | null) => void;
  onOpenTwin?: () => void;
  onOpenImmunity: () => void;
  onReturnLobby: () => void;
}

const PRESET_TO_STRATEGY: Record<FullSimPresetId, PaperStrategyId> = {
  'phy-sc2026': 'phy',
  'chem-sc2026': 'chem',
  'bio-sc2026': 'bio',
  'math-sc2025': 'math',
  'lizong-2025': 'lizong150',
  'cd-y1-mix': 'lizong150',
  'chinese-2025': 'chinese',
  'english-2025': 'english',
};

export const SimReportPanel: React.FC<SimReportPanelProps> = ({
  paper,
  state,
  reportData,
  onOpenLesson,
  onOpenTwin,
  onOpenImmunity,
  onReturnLobby,
}) => {
  const [reportFilter, setReportFilter] = useState<'wrong_only' | 'all'>(
    reportData.mistakeCount > 0 ? 'wrong_only' : 'all'
  );

  const wEarned =
    reportData.record.weightedEarnedPoints ?? reportData.record.rawEarnedPoints;
  const wTotal = Math.max(
    1,
    reportData.record.weightedTotalPoints ?? reportData.record.rawTotalPoints
  );
  const accPct =
    reportData.record.accuracyPct ?? Math.round((wEarned / wTotal) * 100);

  const strategyPlan = buildExamStrategyPlan(
    PRESET_TO_STRATEGY[paper.presetId] || 'phy',
    state
  );
  const objGrades = reportData.itemGrades.filter((g) => {
    const q = paper.questions.find((qq) => qq.id === g.questionId);
    return q && q.type !== 'open';
  });
  const openGrades = reportData.itemGrades.filter((g) => {
    const q = paper.questions.find((qq) => qq.id === g.questionId);
    return q && q.type === 'open';
  });
  const objActualMins = Math.max(
    1,
    Math.round(objGrades.reduce((s, g) => s + g.timeSpentSec, 0) / 60)
  );
  const openActualMins = Math.max(
    1,
    Math.round(openGrades.reduce((s, g) => s + g.timeSpentSec, 0) / 60)
  );
  const objPlannedMins =
    strategyPlan.battleSheet.timeByCategory
      .filter((b) => /选择|客观|听力|阅读/.test(b.category))
      .reduce((s, b) => s + b.minutes, 0) ||
    Math.round(strategyPlan.totalMinutes * 0.4);
  const openPlannedMins = Math.max(10, strategyPlan.totalMinutes - objPlannedMins);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2 flex items-start gap-2 text-xs text-amber-950">
        <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <span>{FULL_SIM_DISCLAIMER}</span>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <ClipboardCheck className="h-4 w-4" />
              <span>套题阅卷完毕 · 已归集错题至错因免疫树</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              {reportData.record.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              实际用时 {reportData.record.elapsedMinutes} 分钟 · 系统已将{' '}
              {reportData.mistakeCount} 道失分题自动归入「错题本」与「错因免疫因果树」
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onOpenTwin && (
              <button
                type="button"
                onClick={onOpenTwin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-900 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
              >
                <Activity className="h-3.5 w-3.5 text-blue-700" />
                <span>查看数字孪生预测</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenImmunity}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
              <span>排查本次错因免疫树</span>
            </button>
            <button
              type="button"
              onClick={onReturnLobby}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              返回训练大厅
            </button>
          </div>
        </div>

        {/* 6 Scorecard Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 font-mono-num">
          <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4">
            <div className="text-[11px] font-sans text-slate-500">
              训练权重分（权重分≠卷面分）
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {wEarned}
              <span className="text-xs font-normal text-slate-500">/{wTotal}</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4">
            <div className="text-[11px] font-sans text-slate-500">映射学科分</div>
            <div className="mt-1 text-2xl font-bold text-blue-800">
              {reportData.record.scaledSubjectScore}
              <span className="text-xs font-normal text-slate-500">
                /{reportData.record.scaledSubjectFull}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4">
            <div className="text-[11px] font-sans text-slate-500">参考映射总分</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {reportData.record.projectedTotal750}
              <span className="text-xs font-normal text-slate-500">/750</span>
            </div>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
            <div className="text-[11px] font-sans text-blue-900 font-semibold">
              套题综合得分率
            </div>
            <div className="mt-1 text-2xl font-bold text-blue-950">{accPct}%</div>
            <div className="text-[11px] text-blue-800">客观+主观实得比例</div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="text-[11px] font-sans text-emerald-900 font-semibold">
              总分较上次进退
            </div>
            <div className="mt-1 text-2xl font-bold text-emerald-900">
              {(reportData.record.scoreDeltaVsPrev ?? 0) >= 0
                ? `+${reportData.record.scoreDeltaVsPrev ?? 0}`
                : reportData.record.scoreDeltaVsPrev}
              分
            </div>
            <div className="text-[11px] text-emerald-800">
              距目标满分差 {Math.max(0, 750 - reportData.record.projectedTotal750)} 分
            </div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <div className="text-[11px] font-sans text-amber-900 font-semibold">
              卡题止损脱敏率
            </div>
            <div className="mt-1 text-2xl font-bold text-amber-950">
              {reportData.record.stuckDrillsTriggered
                ? `${reportData.record.stuckDrillsPassed || 0}/${reportData.record.stuckDrillsTriggered}`
                : '未触发'}
            </div>
            <div className="text-[11px] text-amber-800">
              {reportData.record.stuckDrillsTriggered
                ? '中途断片止损达标数'
                : '考中可随时按需触发'}
            </div>
          </div>
        </div>

        {/* Plan vs Actual Comparison against Battle Sheet */}
        <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-4 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900">
              与考场作战表「计划 vs 实际」复盘对比
            </span>
            <span className="font-mono-num text-[11px] text-slate-500">
              止损红线系数 ×{(strategyPlan.stopLossMultiplier ?? 1.5).toFixed(1)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono-num text-[11px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-sans">
                  <th className="py-1.5 pr-3">维度</th>
                  <th className="py-1.5 px-3">作战表计划</th>
                  <th className="py-1.5 px-3">本次训练实际</th>
                  <th className="py-1.5 pl-3">偏差判定</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-1.5 pr-3 font-sans font-semibold text-slate-800">
                    总用时
                  </td>
                  <td className="py-1.5 px-3">{paper.totalMinutes} 分钟</td>
                  <td className="py-1.5 px-3">
                    {reportData.record.elapsedMinutes} 分钟
                  </td>
                  <td className="py-1.5 pl-3 font-sans">
                    {reportData.record.elapsedMinutes <= paper.totalMinutes
                      ? '节奏可控（未超时）'
                      : '超预算，需提速止损'}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 pr-3 font-sans font-semibold text-slate-800">
                    客观选择段
                  </td>
                  <td className="py-1.5 px-3">{objPlannedMins} 分钟</td>
                  <td className="py-1.5 px-3">{objActualMins} 分钟</td>
                  <td className="py-1.5 pl-3 font-sans">
                    {objActualMins > objPlannedMins ? '前段偏慢，挤压大题时间' : '稳健推进'}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 pr-3 font-sans font-semibold text-slate-800">
                    主观大题段
                  </td>
                  <td className="py-1.5 px-3">{openPlannedMins} 分钟</td>
                  <td className="py-1.5 px-3">{openActualMins} 分钟</td>
                  <td className="py-1.5 pl-3 font-sans">
                    {openGrades.some((g) => g.timeSpentSec >= 90)
                      ? '存在单题超时黑洞'
                      : '耗时均衡'}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 pr-3 font-sans font-semibold text-slate-800">
                    映射学科分
                  </td>
                  <td className="py-1.5 px-3">{strategyPlan.simulatedScore} 分</td>
                  <td className="py-1.5 px-3 text-blue-800 font-bold">
                    {reportData.record.scaledSubjectScore} 分
                  </td>
                  <td className="py-1.5 pl-3 font-sans">
                    {reportData.record.scaledSubjectScore >= strategyPlan.simulatedScore
                      ? '达到作战目标'
                      : `差 ${strategyPlan.simulatedScore - reportData.record.scaledSubjectScore} 分`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Item-by-Item Diagnostic Review */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">逐题阅卷详情与失分解析</h3>
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setReportFilter('wrong_only')}
              className={`rounded px-3 py-1 font-semibold cursor-pointer ${
                reportFilter === 'wrong_only'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600'
              }`}
            >
              仅看失分/扣分项
            </button>
            <button
              type="button"
              onClick={() => setReportFilter('all')}
              className={`rounded px-3 py-1 font-semibold cursor-pointer ${
                reportFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              查看全卷 ({reportData.itemGrades.length})
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {reportData.itemGrades
            .filter((g) => (reportFilter === 'wrong_only' ? g.status !== 'full' : true))
            .map((g) => {
              const qObj = paper.questions.find((q) => q.id === g.questionId);
              return (
                <div
                  key={g.questionId}
                  className={`rounded-xl border p-4 space-y-2.5 text-xs ${
                    g.status === 'full'
                      ? 'border-emerald-200 bg-emerald-50/30'
                      : g.status === 'partial'
                        ? 'border-amber-200 bg-amber-50/40'
                        : 'border-red-200 bg-red-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-bold text-slate-900">
                        {g.noLabel}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: SUBJECT_BG[g.subj],
                          color: SUBJECT_INK[g.subj],
                        }}
                      >
                        {SUBJECTS[g.subj].short}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                          g.status === 'full'
                            ? 'bg-emerald-100 text-emerald-900'
                            : g.status === 'partial'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-red-100 text-red-900'
                        }`}
                      >
                        {g.status === 'full'
                          ? '满分'
                          : g.status === 'partial'
                            ? '部分得分'
                            : '未得分'}
                      </span>
                    </div>

                    <div className="font-mono-num text-[11px] text-slate-600 flex items-center gap-3">
                      <span>
                        权重分 <b className="text-slate-900">{g.earnedPoints}</b>/
                        {g.maxPoints}
                      </span>
                      <span className={g.timeSpentSec >= 90 ? 'font-bold text-red-700' : ''}>
                        耗时 {g.timeSpentSec}s
                        {g.timeSpentSec >= 90 ? '（超时黑洞）' : ''}
                      </span>
                      {g.answerSwitches > 0 && (
                        <span className="text-amber-800">改选 {g.answerSwitches} 次</span>
                      )}
                    </div>
                  </div>

                  {qObj && (
                    <div className="text-slate-900 font-medium leading-relaxed">
                      <SciText text={qObj.stem} />
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded border border-slate-200 bg-white p-2.5">
                      <span className="font-bold text-slate-600">你的作答：</span>
                      <span className="text-slate-900">
                        <SciText text={g.userResponseText} />
                      </span>
                    </div>
                    <div className="rounded border border-emerald-200 bg-white p-2.5">
                      <span className="font-bold text-emerald-800">标准参考：</span>
                      <span className="text-slate-900">
                        <SciText text={g.expectedAnswerText} />
                      </span>
                    </div>
                  </div>

                  {(g.matchedKeywords.length > 0 || g.missingKeywords.length > 0) && (
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {g.matchedKeywords.map((k) => (
                        <span
                          key={`m-${k}`}
                          className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-900"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <SciText text={k} />
                        </span>
                      ))}
                      {g.missingKeywords.map((k) => (
                        <span
                          key={`miss-${k}`}
                          className="rounded border border-red-200 bg-red-50 px-2 py-0.5 text-red-800"
                        >
                          漏：{k}
                        </span>
                      ))}
                    </div>
                  )}

                  {qObj && (
                    <div className="rounded border border-slate-200 bg-[#F8F6F1] p-2.5 text-[11px] text-slate-700 leading-relaxed flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <b className="text-slate-900">解析：</b>
                        <SciText text={qObj.why} />
                      </span>
                      {qObj.lessonId && (
                        <button
                          type="button"
                          onClick={() => onOpenLesson(qObj.lessonId || null)}
                          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer shrink-0"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>回看对应讲义</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
