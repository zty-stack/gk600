import React from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_ENGINE_CONFIG } from '../../data/meta';
import { EngineConfig } from '../../types/workbench';

interface EngineTunePanelProps {
  cfg: EngineConfig;
  onUpdateEngineConfig: (patch: Partial<EngineConfig>) => void;
}

export const EngineTunePanel: React.FC<EngineTunePanelProps> = ({
  cfg,
  onUpdateEngineConfig,
}) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 text-xs">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
      <div>
        <div className="font-bold text-slate-900">
          全局引擎参数与阈值调校（修改后实时重算生效）
        </div>
        <div className="text-[11px] text-slate-500">
          覆盖 ROI 平滑速率 α、边际上限 m_cap、孪生冷启动观察题数 N、蒙对时间比、错因连续达标线、止损倍数与考前两周模式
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
);
