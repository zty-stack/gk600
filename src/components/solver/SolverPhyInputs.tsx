import React from 'react';
import { CheckCircle2, Ruler, XCircle } from 'lucide-react';
import {
  PhysicsModelId,
  PhysicsSolveInput,
  TARGET_DIMENSIONS,
  verifyUnitFormula,
} from '../../utils/verifiableSolver';

const UNIT_PRESETS: {
  label: string;
  target: keyof typeof TARGET_DIMENSIONS;
  expr: string;
}[] = [
  { label: '磁偏转半径 mv/(qB)', target: 'length', expr: 'm*v/(q*B)' },
  { label: '常见误背错式 qB/(mv)', target: 'length', expr: 'q*B/(m*v)' },
  { label: '单杆冲量电荷 BLx/R', target: 'charge', expr: 'B*L*x/R_ohm' },
  { label: '板块相对最小长 v0^2/(2*mu*g)', target: 'length', expr: 'v0^2/(2*mu*g)' },
  { label: '圆周临界线速度 sqrt(g*R)', target: 'velocity', expr: 'sqrt(g*R)' },
  { label: '单杆焦耳热 0.5*m*v0^2', target: 'energy', expr: '0.5*m*v0^2' },
];

const NumField: React.FC<{
  label: string;
  val: number;
  step: number;
  min?: number;
  onChange: (v: number) => void;
}> = ({ label, val, step, min = 0, onChange }) => (
  <label className="text-[11px] font-medium text-slate-600 block">
    {label}
    <input
      type="number"
      value={Number.isFinite(val) ? val : 0}
      step={step}
      min={min}
      onChange={(e) => {
        const parsed = parseFloat(e.target.value);
        if (Number.isFinite(parsed) && parsed >= min) onChange(parsed);
      }}
      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono-num text-xs text-slate-900"
    />
  </label>
);

interface SolverPhyInputsProps {
  phyInput: PhysicsSolveInput;
  onChangePhyInput: React.Dispatch<React.SetStateAction<PhysicsSolveInput>>;
  unitTarget: keyof typeof TARGET_DIMENSIONS;
  unitExpr: string;
  unitAudit: ReturnType<typeof verifyUnitFormula>;
  onChangeUnitTarget: (t: keyof typeof TARGET_DIMENSIONS) => void;
  onChangeUnitExpr: (expr: string) => void;
}

export const SolverPhyInputs: React.FC<SolverPhyInputsProps> = ({
  phyInput,
  onChangePhyInput,
  unitTarget,
  unitExpr,
  unitAudit,
  onChangeUnitTarget,
  onChangeUnitExpr,
}) => {
  const updatePhyField = <K extends keyof PhysicsSolveInput>(
    k: K,
    val: PhysicsSolveInput[K]
  ) => {
    onChangePhyInput((prev) => ({ ...prev, [k]: val }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-slate-100">
      <div className="lg:col-span-7 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'plate', label: '板块相对运动与生热' },
              { id: 'mag_field', label: '有界磁场圆弧临界' },
              { id: 'em_rod', label: '单杆导轨冲量焦耳热' },
              { id: 'vertical_circle', label: '竖直圆周轻绳 vs 轻杆' },
            ] as { id: PhysicsModelId; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => updatePhyField('model', m.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                phyInput.model === m.id
                  ? 'border-blue-700 bg-blue-50 text-blue-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {phyInput.model === 'plate' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  onChangePhyInput((p) => ({
                    ...p,
                    model: 'plate',
                    m: 2,
                    M: 4,
                    mu1: 0.1,
                    mu2: 0.4,
                    v0: 6,
                  }))
                }
                className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                预设：双启动板块 (μ1=0.1, μ2=0.4)
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangePhyInput((p) => ({
                    ...p,
                    model: 'plate',
                    m: 2,
                    M: 4,
                    mu1: 0.25,
                    mu2: 0.3,
                    v0: 6,
                  }))
                }
                className="rounded border border-amber-300 bg-amber-50 px-2 py-1 font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                预设：触发木板不启动陷阱 (f12≤f地max)
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <NumField label="物块 m(kg)" val={phyInput.m} step={0.5} min={0.1} onChange={(v) => updatePhyField('m', v)} />
              <NumField label="木板 M(kg)" val={phyInput.M} step={0.5} min={0.1} onChange={(v) => updatePhyField('M', v)} />
              <NumField label="板地 μ1" val={phyInput.mu1} step={0.05} min={0} onChange={(v) => updatePhyField('mu1', v)} />
              <NumField label="块板 μ2" val={phyInput.mu2} step={0.05} min={0.05} onChange={(v) => updatePhyField('mu2', v)} />
              <NumField label="初速 v0(m/s)" val={phyInput.v0} step={1} min={0.5} onChange={(v) => updatePhyField('v0', v)} />
            </div>
          </div>
        )}

        {phyInput.model === 'mag_field' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  onChangePhyInput((p) => ({
                    ...p,
                    model: 'mag_field',
                    m: 2e-4,
                    q: 1e-3,
                    B: 0.5,
                    v0: 3,
                    d: 0.8,
                  }))
                }
                className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                预设：穿出右边界 (r=1.2m &gt; d=0.8m)
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangePhyInput((p) => ({
                    ...p,
                    model: 'mag_field',
                    m: 2e-4,
                    q: 1e-3,
                    B: 0.5,
                    v0: 1.5,
                    d: 0.8,
                  }))
                }
                className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                预设：半圆折返左边界 (r=0.6m ≤ d=0.8m)
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <NumField label="质量 m(kg)" val={phyInput.m} step={0.0001} min={1e-8} onChange={(v) => updatePhyField('m', v)} />
              <NumField label="电荷 q(C)" val={phyInput.q} step={0.0005} min={1e-8} onChange={(v) => updatePhyField('q', v)} />
              <NumField label="磁感应 B(T)" val={phyInput.B} step={0.1} min={0.01} onChange={(v) => updatePhyField('B', v)} />
              <NumField label="初速 v0(m/s)" val={phyInput.v0} step={0.5} min={0.1} onChange={(v) => updatePhyField('v0', v)} />
              <NumField label="板宽 d(m)" val={phyInput.d} step={0.1} min={0.05} onChange={(v) => updatePhyField('d', v)} />
            </div>
          </div>
        )}

        {phyInput.model === 'em_rod' && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <NumField label="杆质量 m(kg)" val={phyInput.m} step={0.5} min={0.05} onChange={(v) => updatePhyField('m', v)} />
            <NumField label="磁感应 B(T)" val={phyInput.B} step={0.1} min={0.05} onChange={(v) => updatePhyField('B', v)} />
            <NumField label="轨距 L(m)" val={phyInput.L} step={0.2} min={0.1} onChange={(v) => updatePhyField('L', v)} />
            <NumField label="总阻 R(Ω)" val={phyInput.R_ohm} step={0.5} min={0.1} onChange={(v) => updatePhyField('R_ohm', v)} />
            <NumField label="初速 v0(m/s)" val={phyInput.v0} step={1} min={0.5} onChange={(v) => updatePhyField('v0', v)} />
          </div>
        )}

        {phyInput.model === 'vertical_circle' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => updatePhyField('circleType', 'rope')}
                className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
                  phyInput.circleType === 'rope'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                轻绳模型（v_min = √gR）
              </button>
              <button
                type="button"
                onClick={() => updatePhyField('circleType', 'rod')}
                className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
                  phyInput.circleType === 'rod'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                轻杆模型（v_min = 0）
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <NumField label="小球 m(kg)" val={phyInput.m} step={0.5} min={0.1} onChange={(v) => updatePhyField('m', v)} />
              <NumField label="半径 R(m)" val={phyInput.radius} step={0.1} min={0.1} onChange={(v) => updatePhyField('radius', v)} />
              <NumField label="最高点 v0(m/s)" val={phyInput.v0} step={0.5} min={0} onChange={(v) => updatePhyField('v0', v)} />
              <NumField label="重力 g(m/s^2)" val={phyInput.g} step={0.2} min={1} onChange={(v) => updatePhyField('g', v)} />
            </div>
          </div>
        )}
      </div>

      {/* SI Dimensional Verification Sandbox */}
      <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
            <Ruler className="h-3.5 w-3.5 text-blue-700" />
            <span>SI 量纲与符号公式实时排查器</span>
          </span>
          <span className="font-mono-num text-[11px] text-slate-500">
            [M, L, T, I]
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <select
            value={unitTarget}
            onChange={(e) =>
              onChangeUnitTarget(e.target.value as keyof typeof TARGET_DIMENSIONS)
            }
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
          >
            {Object.entries(TARGET_DIMENSIONS).map(([k, v]) => (
              <option key={k} value={k}>
                目标：{v.label} ({v.unit})
              </option>
            ))}
          </select>
          <input
            type="text"
            value={unitExpr}
            onChange={(e) => onChangeUnitExpr(e.target.value)}
            placeholder="例：m*v/(q*B)"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-xs text-slate-900"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {UNIT_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                onChangeUnitTarget(p.target);
                onChangeUnitExpr(p.expr);
              }}
              className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
        <div
          className={`rounded-lg border p-2.5 text-[11px] leading-relaxed ${
            unitAudit.dimMatched
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-red-300 bg-red-50 text-red-900'
          }`}
        >
          <div className="font-bold flex items-center gap-1.5">
            {unitAudit.dimMatched ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
            ) : (
              <XCircle className="h-3.5 w-3.5 text-red-700 shrink-0" />
            )}
            <span>{unitAudit.message}</span>
          </div>
          <div className="mt-1 font-mono-num text-[11px] opacity-85">
            实测：{unitAudit.actualDimStr} ｜ 预期：{unitAudit.expectedDimStr}
          </div>
        </div>
      </div>
    </div>
  );
};
