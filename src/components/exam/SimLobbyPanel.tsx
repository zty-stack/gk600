import React from 'react';
import { ClipboardCheck, Info, Play, Zap } from 'lucide-react';
import { FullSimPresetId, FullSimulationRecord } from '../../types/workbench';
import { FULL_SIM_DISCLAIMER, FULL_SIM_PRESETS } from '../../utils/fullExamEngine';

interface SimLobbyPanelProps {
  selectedPreset: FullSimPresetId;
  clockSpeed: 1 | 10;
  stressTestMode: boolean;
  stuckDrillEnabled: boolean;
  simHistory: FullSimulationRecord[];
  bankLoaded: boolean;
  bankError: string | null;
  onSelectPreset: (id: FullSimPresetId) => void;
  onChangeClockSpeed: (speed: 1 | 10) => void;
  onToggleStressMode: () => void;
  onToggleStuckDrill: () => void;
  onStartSimulation: () => void;
}

export const SimLobbyPanel: React.FC<SimLobbyPanelProps> = ({
  selectedPreset,
  clockSpeed,
  stressTestMode,
  stuckDrillEnabled,
  simHistory,
  bankLoaded,
  bankError,
  onSelectPreset,
  onChangeClockSpeed,
  onToggleStressMode,
  onToggleStuckDrill,
  onStartSimulation,
}) => {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="text-xs font-semibold text-blue-700">
              从「平时练习」到「限时套题训练与考场节奏脱敏」
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              限时套题训练卷 · 真实计时 · 标准机读答题卡 · 自动批改与错因归集
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              还原考场真实压力曲线（限时倒计时、答题卡填涂、节点止损提示），交卷即刻自动阅卷并归集失分根因。
            </p>
          </div>
          <button
            type="button"
            disabled={!bankLoaded}
            onClick={onStartSimulation}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Play className="h-4 w-4" />
            <span>{bankLoaded ? '发卷开始限时训练' : '题库加载中…'}</span>
          </button>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-950">
          <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{FULL_SIM_DISCLAIMER}</span>
        </div>

        {bankError && (
          <div className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs text-rose-900">
            真题库加载失败：{bankError}
          </div>
        )}

        {/* 8 Presets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {FULL_SIM_PRESETS.map((p) => {
            const active = selectedPreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPreset(p.id)}
                className={`rounded-xl border p-4 text-left transition-colors cursor-pointer flex flex-col justify-between ${
                  active
                    ? 'border-blue-600 bg-blue-50/70'
                    : 'border-slate-200 bg-[#F8F6F1]/60 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                    <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-bold text-slate-800">
                      {p.totalMinutes} 分钟
                    </span>
                    <span className="font-bold text-blue-800">
                      映射分制 {p.targetFullScore}
                    </span>
                  </div>
                  <div className="mt-2 text-xs font-bold text-slate-900 leading-snug">
                    {p.title}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
                    {p.subtitle}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px] font-mono-num text-slate-500">
                  <span>{p.targetItemCount} 题组卷</span>
                  <span>节点 {p.checkpointMinutes.join('/')}m</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Simulation Settings Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-900">应激脱敏计时倍速</div>
              <div className="text-[11px] text-slate-500">
                10× 加压模式快速模拟时间流逝与紧迫感脱敏
              </div>
            </div>
            <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-xs shrink-0">
              <button
                type="button"
                onClick={() => onChangeClockSpeed(1)}
                className={`rounded px-2.5 py-1 font-mono-num font-bold cursor-pointer ${
                  clockSpeed === 1 ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                1× 真实
              </button>
              <button
                type="button"
                onClick={() => onChangeClockSpeed(10)}
                className={`rounded px-2.5 py-1 font-mono-num font-bold cursor-pointer ${
                  clockSpeed === 10 ? 'bg-amber-700 text-white' : 'text-slate-600'
                }`}
              >
                10× 加压
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-900">考场应急止损提示</div>
              <div className="text-[11px] text-slate-500">
                单题超 90 秒 / 检查节点 / 8 分钟涂卡红线预警
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleStressMode}
              className={`rounded-md border px-3 py-1.5 text-xs font-bold cursor-pointer shrink-0 ${
                stressTestMode
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-slate-300 bg-white text-slate-600'
              }`}
            >
              {stressTestMode ? '已开启护航' : '纯净考场'}
            </button>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-amber-700" />
                <span>中途「卡题」压力脱敏演练</span>
              </div>
              <div className="text-[11px] text-slate-600">
                滞留自动或手动触发 15s 断片止损决策训练
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleStuckDrill}
              className={`rounded-md border px-3 py-1.5 text-xs font-bold cursor-pointer shrink-0 ${
                stuckDrillEnabled
                  ? 'border-amber-400 bg-amber-100 text-amber-950'
                  : 'border-slate-300 bg-white text-slate-600'
              }`}
            >
              {stuckDrillEnabled ? '演练开启' : '已关闭'}
            </button>
          </div>
        </div>
      </div>

      {/* Simulation History Archive */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <ClipboardCheck className="h-4 w-4 text-blue-700" />
            <span>历次限时套题训练记录与得分率走势</span>
          </h3>
          <span className="font-mono-num text-xs text-slate-500">
            累计训练 {simHistory.length} 场
          </span>
        </div>

        {simHistory.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
            尚未进行限时套题训练。点击上方「发卷开始限时训练」，完成答卷后此处将沉淀每次权重分与卷面得分率走势。
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8F6F1] text-[11px] font-bold text-slate-600">
                  <th className="py-2 px-3">日期</th>
                  <th className="py-2 px-3">训练套卷</th>
                  <th className="py-2 px-2.5 text-right">权重分（≠卷面分）</th>
                  <th className="py-2 px-2.5 text-right">折算科分</th>
                  <th className="py-2 px-2.5 text-right">套题得分率</th>
                  <th className="py-2 px-2.5 text-right">总分进退</th>
                  <th className="py-2 px-2.5 text-right">错题同步</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono-num">
                {simHistory.map((rec) => {
                  const wEarned = rec.weightedEarnedPoints ?? rec.rawEarnedPoints;
                  const wTotal = Math.max(1, rec.weightedTotalPoints ?? rec.rawTotalPoints);
                  const accPct =
                    rec.accuracyPct ?? Math.round((wEarned / wTotal) * 100);
                  const delta = rec.scoreDeltaVsPrev ?? 0;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 text-slate-500">{rec.date}</td>
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                        {rec.title}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-700">
                        {wEarned}/{wTotal}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-blue-800">
                        {rec.scaledSubjectScore}/{rec.scaledSubjectFull}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-slate-900">
                        {accPct}%
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-bold ${
                          delta >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {delta >= 0 ? `+${delta}` : delta} 分
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-amber-800">
                        {rec.wrongQuestionCount} 题
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
