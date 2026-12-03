import React, { useState } from 'react';
import { ExtendedDiagramSvg } from './SubjectDiagrams';

interface VisualProps {
  kind: string;
  title?: string;
  caption?: string;
}

export const LessonVisual: React.FC<VisualProps> = ({ kind, title, caption }) => {
  return (
    <div className="my-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
      {title && (
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <span className="text-xs font-bold tracking-wide text-blue-700">{title}</span>
        </div>
      )}
      <VisualContent kind={kind} />
      {caption && <p className="mt-3 text-xs leading-relaxed text-slate-600">{caption}</p>}
    </div>
  );
};

const VisualContent: React.FC<{ kind: string }> = ({ kind }) => {
  switch (kind) {
    case 'vt':
      return <InteractiveVtSim />;
    case 'proj':
      return <InteractiveProjSim />;
    case 'trig':
      return <InteractiveTrigSim />;
    case 'eq':
      return <InteractiveEqSim />;
    case 'photocurve':
      return <InteractivePhotoSim />;
    case 'incline':
      return <InclineSvg />;
    case 'energy':
      return <EnergySvg />;
    case 'collide':
      return <CollideSvg />;
    case 'centripetal':
      return <CentripetalSvg />;
    case 'efield':
      return <EfieldSvg />;
    case 'circuits':
      return <CircuitsSvg />;
    case 'lorentz':
      return <LorentzSvg />;
    case 'emind':
      return <EmindSvg />;
    case 'ac':
      return <AcSvg />;
    case 'wave':
      return <WaveSvg />;
    case 'optics':
      return <OpticsSvg />;
    case 'redox':
      return <RedoxSvg />;
    case 'titration':
      return <TitrationSvg />;
    case 'electrochem':
      return <ElectrochemSvg />;
    case 'vsepr':
      return <VseprSvg />;
    case 'crystal':
      return <CrystalSvg />;
    case 'organicnet':
      return <OrganicNetSvg />;
    case 'flow':
      return <FlowSvg />;
    case 'celldiv':
      return <CellDivSvg />;
    case 'pedigree':
      return <PedigreeSvg />;
    case 'neuro':
      return <NeuroSvg />;
    case 'immune':
      return <ImmuneSvg />;
    case 'loop':
      return <LoopSvg />;
    case 'deriv':
      return <DerivSvg />;
    case 'conic':
      return <ConicSvg />;
    case 'normal':
      return <NormalSvg />;
    default:
      return <ExtendedDiagramSvg kind={kind} />;
  }
};

/* ---------------- 1. 交互微实验：v-t 图像与刹车边界 ---------------- */
const InteractiveVtSim: React.FC = () => {
  const [v0, setV0] = useState(20);
  const [acc, setAcc] = useState(-5);
  const [t, setT] = useState(6);

  const stopT = acc < 0 ? v0 / Math.abs(acc) : Infinity;
  const braked = acc < 0 && t > stopT;
  const effT = braked ? stopT : t;
  const vt = braked ? 0 : v0 + acc * t;
  const disp = v0 * effT + 0.5 * acc * effT * effT;
  const naiveDisp = v0 * t + 0.5 * acc * t * t;

  const W = 460;
  const H = 190;
  const ox = 46;
  const oy = 152;
  const maxT = 10;
  const maxV = 45;
  const px = (ti: number) => ox + (ti / maxT) * (W - 76);
  const py = (vi: number) => oy - (Math.max(0, Math.min(maxV, vi)) / maxV) * 124;

  const endX = px(effT);
  const endY = py(vt);
  const fullEndX = px(t);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500 mr-1">一键考场场景：</span>
        <button
          type="button"
          onClick={() => { setV0(20); setAcc(-5); setT(6); }}
          className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
        >
          刹车陷阱 (4s停稳问6s)
        </button>
        <button
          type="button"
          onClick={() => { setV0(12); setAcc(-4); setT(3); }}
          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          临界停下 (恰好3s归零)
        </button>
        <button
          type="button"
          onClick={() => { setV0(8); setAcc(3); setT(6); }}
          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          匀加速爬坡 (面积=梯形)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs text-slate-600">
          初速度 v₀：<span className="font-mono-num font-bold text-slate-900">{v0} m/s</span>
          <input
            type="range"
            min={4}
            max={30}
            step={2}
            value={v0}
            onChange={(e) => setV0(Number(e.target.value))}
            className="mt-1 w-full accent-cyan-700"
          />
        </label>
        <label className="block text-xs text-slate-600">
          加速度 a：<span className="font-mono-num font-bold text-slate-900">{acc} m/s²</span>
          <input
            type="range"
            min={-10}
            max={4}
            step={1}
            value={acc}
            onChange={(e) => setAcc(Number(e.target.value))}
            className="mt-1 w-full accent-cyan-700"
          />
        </label>
        <label className="block text-xs text-slate-600">
          观察时间 t：<span className="font-mono-num font-bold text-slate-900">{t} s</span>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={t}
            onChange={(e) => setT(Number(e.target.value))}
            className="mt-1 w-full accent-cyan-700"
          />
        </label>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[540px]">
          <defs>
            <linearGradient id="vtGradLight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e7490" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0e7490" stopOpacity="0.03" />
            </linearGradient>
          </defs>
          <line x1={ox} y1={18} x2={ox} y2={oy} stroke="#94a3b8" strokeWidth="1.2" />
          <line x1={ox} y1={oy} x2={W - 18} y2={oy} stroke="#94a3b8" strokeWidth="1.2" />
          <text x={ox - 12} y={24} fill="#475569" fontSize="11" fontWeight="600">v</text>
          <text x={W - 14} y={oy + 4} fill="#475569" fontSize="11" fontWeight="600">t</text>

          <polygon points={`${ox},${oy} ${ox},${py(v0)} ${endX},${endY} ${endX},${oy}`} fill="url(#vtGradLight)" />
          <line x1={ox} y1={py(v0)} x2={endX} y2={endY} stroke="#0e7490" strokeWidth="2.5" />
          {braked && (
            <line x1={endX} y1={oy} x2={fullEndX} y2={oy} stroke="#b45309" strokeWidth="2.5" strokeDasharray="4 3" />
          )}
          <circle cx={ox} cy={py(v0)} r="3.5" fill="#0e7490" />
          <circle cx={endX} cy={endY} r="3.5" fill={braked ? '#b45309' : '#0e7490'} />

          <text x={ox - 28} y={py(v0) + 4} fill="#334155" fontSize="10" fontWeight="600">{v0}</text>
          <text x={endX - 10} y={oy + 15} fill="#334155" fontSize="10" fontWeight="600">{effT.toFixed(1)}s</text>
          {braked && (
            <text x={endX + 6} y={oy - 10} fill="#b45309" fontSize="10" fontWeight="600">
              {stopT.toFixed(1)}s 已停稳，后{(t - stopT).toFixed(1)}s 静止
            </text>
          )}
        </svg>
      </div>

      <div className="flex flex-wrap gap-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono-num text-slate-700">
        <span>真实末速度：<b className="text-cyan-700">{vt.toFixed(1)} m/s</b></span>
        <span>面积位移 x：<b className="text-emerald-700">{disp.toFixed(1)} m</b></span>
        {braked && (
          <span className="text-red-600 font-semibold">
            若直接硬代公式：x = {naiveDisp.toFixed(1)} m（已出错：倒车！）
          </span>
        )}
      </div>
    </div>
  );
};

/* ---------------- 2. 交互微实验：平抛运动分解 ---------------- */
const InteractiveProjSim: React.FC = () => {
  const [h, setH] = useState(45);
  const [v0, setV0] = useState(12);
  const g = 10;
  const totalT = Math.sqrt((2 * h) / g);
  const range = v0 * totalT;

  const W = 460;
  const H = 190;
  const ox = 48;
  const oy = 24;
  const scaleY = 135 / 80;
  const scaleX = 360 / 100;

  const pts: string[] = [];
  const dots: { x: number; y: number; fy: number }[] = [];
  for (let i = 0; i <= 20; i++) {
    const ti = (i / 20) * totalT;
    const xi = ox + v0 * ti * scaleX;
    const yi = oy + 0.5 * g * ti * ti * scaleY;
    pts.push(`${xi.toFixed(1)},${yi.toFixed(1)}`);
    if (i % 4 === 0) dots.push({ x: xi, y: yi, fy: yi });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500 mr-1">对比实验：</span>
        <button
          type="button"
          onClick={() => { setH(45); setV0(8); }}
          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          固定高度 · 小初速 (v₀=8)
        </button>
        <button
          type="button"
          onClick={() => { setH(45); setV0(22); }}
          className="rounded-md border border-cyan-200 bg-cyan-50 px-2 py-1 text-[11px] font-medium text-cyan-800 hover:bg-cyan-100 cursor-pointer"
        >
          固定高度 · 大初速 (v₀=22, 落地时间仍为3s!)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-600">
          抛出高度 h：<span className="font-mono-num font-bold text-slate-900">{h} m</span>
          <input type="range" min={10} max={80} step={5} value={h} onChange={(e) => setH(Number(e.target.value))} className="mt-1 w-full accent-cyan-700" />
        </label>
        <label className="block text-xs text-slate-600">
          水平初速度 v₀：<span className="font-mono-num font-bold text-slate-900">{v0} m/s</span>
          <input type="range" min={5} max={25} step={1} value={v0} onChange={(e) => setV0(Number(e.target.value))} className="mt-1 w-full accent-cyan-700" />
        </label>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[540px]">
          <line x1={ox} y1={oy} x2={ox} y2={oy + h * scaleY} stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1={ox} y1={oy + h * scaleY} x2={W - 20} y2={oy + h * scaleY} stroke="#64748b" strokeWidth="1.5" />
          <polyline points={pts.join(' ')} fill="none" stroke="#0e7490" strokeWidth="2.4" />
          {dots.map((d, idx) => (
            <g key={idx}>
              <line x1={ox} y1={d.fy} x2={d.x} y2={d.y} stroke="#b45309" strokeOpacity="0.5" strokeDasharray="3 3" />
              <circle cx={ox} cy={d.fy} r="3" fill="#b45309" />
              <circle cx={d.x} cy={d.y} r="3.2" fill="#0e7490" />
            </g>
          ))}
          <text x={14} y={oy + (h * scaleY) / 2} fill="#b45309" fontSize="10" fontWeight="600">自由落体</text>
          <text x={ox + (range * scaleX) / 2 - 20} y={oy + h * scaleY + 14} fill="#0e7490" fontSize="10" fontWeight="600">
            水平射程 x = {range.toFixed(1)} m
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap gap-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono-num text-slate-700">
        <span>落地时间 t = √(2h/g)：<b className="text-amber-700">{totalT.toFixed(2)} s</b>（只与 h 有关）</span>
        <span>水平射程 x = v₀t：<b className="text-cyan-700">{range.toFixed(1)} m</b></span>
      </div>
    </div>
  );
};

/* ---------------- 3. 交互微实验：三角函数 y = A sin(ωx + φ) ---------------- */
const InteractiveTrigSim: React.FC = () => {
  const [amp, setAmp] = useState(1.5);
  const [omega, setOmega] = useState(2);
  const [phiDeg, setPhiDeg] = useState(60);

  const phiRad = (phiDeg * Math.PI) / 180;
  const W = 460;
  const H = 175;
  const oy = H / 2;
  const ox = 36;
  const spanX = W - 56;
  const maxX = 2 * Math.PI;

  const pts: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const xVal = (i / 120) * maxX;
    const yVal = amp * Math.sin(omega * xVal + phiRad);
    const sx = ox + (xVal / maxX) * spanX;
    const sy = oy - yVal * 26;
    pts.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
  }

  const period = (2 * Math.PI) / omega;
  const shift = -(phiDeg / omega);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500 mr-1">高频平移陷阱：</span>
        <button
          type="button"
          onClick={() => { setAmp(1.5); setOmega(2); setPhiDeg(60); }}
          className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100 cursor-pointer"
        >
          左移 π/6 (sin(2x+π/3) 实为左移30°!)
        </button>
        <button
          type="button"
          onClick={() => { setAmp(2); setOmega(1); setPhiDeg(-90); }}
          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          sin(x − π/2) = −cosx
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs text-slate-600">
          振幅 A：<span className="font-mono-num font-bold text-slate-900">{amp}</span>
          <input type="range" min={0.5} max={2.5} step={0.5} value={amp} onChange={(e) => setAmp(Number(e.target.value))} className="mt-1 w-full accent-blue-700" />
        </label>
        <label className="block text-xs text-slate-600">
          角频率 ω：<span className="font-mono-num font-bold text-slate-900">{omega}</span>
          <input type="range" min={0.5} max={3} step={0.5} value={omega} onChange={(e) => setOmega(Number(e.target.value))} className="mt-1 w-full accent-blue-700" />
        </label>
        <label className="block text-xs text-slate-600">
          初相 φ：<span className="font-mono-num font-bold text-slate-900">{phiDeg}°</span>
          <input type="range" min={-180} max={180} step={30} value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))} className="mt-1 w-full accent-blue-700" />
        </label>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[540px]">
          <line x1={ox} y1={14} x2={ox} y2={H - 14} stroke="#94a3b8" strokeWidth="1.1" />
          <line x1={ox} y1={oy} x2={W - 16} y2={oy} stroke="#94a3b8" strokeWidth="1.1" />
          <polyline points={pts.join(' ')} fill="none" stroke="#1d4ed8" strokeWidth="2.4" />
          <text x={ox + 4} y={24} fill="#475569" fontSize="10" fontWeight="600">y (max={amp})</text>
          <text x={W - 30} y={oy - 6} fill="#475569" fontSize="10" fontWeight="600">2π</text>
        </svg>
      </div>

      <div className="flex flex-wrap gap-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono-num text-slate-700">
        <span>周期 T = 2π/ω：<b className="text-blue-700">{(period / Math.PI).toFixed(2)}π</b></span>
        <span>
          提取 ω 后：<b className="text-amber-700">y = {amp}sin[{omega}(x {shift >= 0 ? `− ${shift.toFixed(0)}°` : `+ ${Math.abs(shift).toFixed(0)}°`})]</b>
        </span>
      </div>
    </div>
  );
};

/* ---------------- 4. 交互微实验：勒夏特列化学平衡 ---------------- */
const InteractiveEqSim: React.FC = () => {
  const [mode, setMode] = useState<'conc' | 'heat' | 'press' | 'inert'>('conc');
  const desc: Record<typeof mode, { label: string; vF: string; vR: string; dir: string; note: string }> = {
    conc: {
      label: '增大反应物 N₂ 浓度',
      vF: 'M 40,95 L 150,95 L 150,35 Q 240,68 380,72',
      vR: 'M 40,95 L 150,95 Q 240,76 380,72',
      dir: 'v正 突增，v逆 渐变 → 平衡正向移动',
      note: '只有反应物浓度突变那一方速率瞬间跳升，新平衡速率整体高于原平衡。',
    },
    heat: {
      label: '升高温度（N₂+3H₂⇌2NH₃ 放热）',
      vF: 'M 40,95 L 150,95 L 150,55 Q 240,58 380,60',
      vR: 'M 40,95 L 150,95 L 150,30 Q 240,54 380,60',
      dir: 'v逆、v正 都突增，但吸热方向（逆反应）增得更多 → 平衡逆向移动',
      note: '升温永远使吸/放热两个方向速率都增大，只是吸热方向增长幅度更大。',
    },
    press: {
      label: '缩小体积增大压强（4 mol 气 → 2 mol 气）',
      vF: 'M 40,95 L 150,95 L 150,28 Q 240,52 380,56',
      vR: 'M 40,95 L 150,95 L 150,62 Q 240,57 380,56',
      dir: '气体分子数减小的正方向增得更多 → 平衡正向移动',
      note: '压强通过改变所有气体浓度起作用；若反应前后气体化学计量数相等，则同倍增大不移动。',
    },
    inert: {
      label: '恒温恒容充入惰性气体 Ar',
      vF: 'M 40,95 L 380,95',
      vR: 'M 40,95 L 380,95',
      dir: '各反应物浓度不变 → v正 = v逆 不变 → 平衡不移动',
      note: '恒容充惰性气体，总压升但各组分分压/浓度不变；若是恒压充惰气才等效减压！',
    },
  };

  const cur = desc[mode];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(desc) as (keyof typeof desc)[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setMode(k)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              mode === k
                ? 'border-orange-500 bg-orange-50 text-orange-800'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
            }`}
          >
            {desc[k].label}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
        <svg viewBox="0 0 420 140" className="w-full max-w-[500px]">
          <line x1="40" y1="18" x2="40" y2="120" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="40" y1="120" x2="400" y2="120" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="150" y1="18" x2="150" y2="120" stroke="#cbd5e1" strokeDasharray="3 3" />
          <path d={cur.vF} fill="none" stroke="#c2410c" strokeWidth="2.4" />
          <path d={cur.vR} fill="none" stroke="#0e7490" strokeWidth="2.2" strokeDasharray={mode === 'inert' ? '5 4' : undefined} />
          <text x="154" y="28" fill="#64748b" fontSize="10" fontWeight="600">施加条件时刻 t₁</text>
          <text x="315" y="30" fill="#c2410c" fontSize="10" fontWeight="600">— v正</text>
          <text x="358" y="30" fill="#0e7490" fontSize="10" fontWeight="600">— v逆</text>
        </svg>
      </div>

      <div className="rounded-lg border border-orange-200 bg-orange-50/70 px-3 py-2 text-xs">
        <div className="font-semibold text-orange-800">{cur.dir}</div>
        <div className="mt-1 text-slate-700">{cur.note}</div>
      </div>
    </div>
  );
};

/* ---------------- 5. 交互微实验：光合-呼吸净速率曲线 ---------------- */
const InteractivePhotoSim: React.FC = () => {
  const [resp, setResp] = useState(4);
  const [pMax, setPMax] = useState(14);
  const compI = (3 * resp) / Math.max(0.5, pMax - resp);

  const W = 450;
  const H = 180;
  const ox = 46;
  const oy = 115;
  const maxI = 12;
  const px = (i: number) => ox + (i / maxI) * (W - 76);
  const py = (y: number) => oy - y * 7.2;

  const pts: string[] = [];
  for (let k = 0; k <= 48; k++) {
    const I = (k / 48) * maxI;
    const net = (pMax * I) / (I + 3) - resp;
    pts.push(`${px(I).toFixed(1)},${py(net).toFixed(1)}`);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500 mr-1">一键考场场景：</span>
        <button
          type="button"
          onClick={() => { setResp(4); setPMax(14); }}
          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          正常对照组
        </button>
        <button
          type="button"
          onClick={() => { setResp(6.5); setPMax(14); }}
          className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 cursor-pointer"
        >
          呼吸增强(光补偿点右移)
        </button>
        <button
          type="button"
          onClick={() => { setResp(4); setPMax(10); }}
          className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
        >
          缺Mg叶绿素降(光饱和下移)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-600">
          呼吸消耗速率 R：<span className="font-mono-num font-bold text-slate-900">{resp}</span>
          <input type="range" min={2} max={7} step={0.5} value={resp} onChange={(e) => setResp(Number(e.target.value))} className="mt-1 w-full accent-emerald-700" />
        </label>
        <label className="block text-xs text-slate-600">
          最大总光合潜力 P_max：<span className="font-mono-num font-bold text-slate-900">{pMax}</span>
          <input type="range" min={10} max={18} step={1} value={pMax} onChange={(e) => setPMax(Number(e.target.value))} className="mt-1 w-full accent-emerald-700" />
        </label>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[540px]">
          <line x1={ox} y1={16} x2={ox} y2={H - 12} stroke="#94a3b8" strokeWidth="1.1" />
          <line x1={ox} y1={oy} x2={W - 18} y2={oy} stroke="#94a3b8" strokeWidth="1.2" />
          <polyline points={pts.join(' ')} fill="none" stroke="#15803d" strokeWidth="2.4" />
          <circle cx={ox} cy={py(-resp)} r="3.5" fill="#dc2626" />
          <text x={ox + 6} y={py(-resp) + 4} fill="#dc2626" fontSize="10" fontWeight="600">A 只呼吸 (-{resp})</text>
          {compI <= maxI && (
            <>
              <circle cx={px(compI)} cy={oy} r="4" fill="#b45309" />
              <text x={px(compI) - 18} y={oy - 9} fill="#b45309" fontSize="10" fontWeight="600">B 光补偿点 ({compI.toFixed(1)})</text>
            </>
          )}
          <text x={W - 62} y={oy + 14} fill="#64748b" fontSize="10">光照强度</text>
        </svg>
      </div>

      <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-slate-700">
        <b className="text-emerald-800">记住一条总账：净光合 = 总（真）光合 − 呼吸消耗。</b>
        <span className="ml-2">
          若呼吸速率 R 升高（比如升温至呼吸酶更适温度），光补偿点 B 必定右移（需要更强光才能抵消呼吸）。
        </span>
      </div>
    </div>
  );
};

/* ---------------- 静态高清矢量教学图集（纯净白底高对比版） ---------------- */
const InclineSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 420 170" className="w-full max-w-[480px]">
      <polygon points="50,145 350,145 350,55" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
      <g transform="translate(205,98) rotate(-16.7)">
        <rect x="-22" y="-16" width="44" height="28" rx="3" fill="#0e7490" fillOpacity="0.16" stroke="#0e7490" strokeWidth="1.6" />
        <line x1="0" y1="0" x2="0" y2="-52" stroke="#15803d" strokeWidth="2" />
        <text x="5" y="-44" fill="#15803d" fontSize="11" fontWeight="600">N</text>
        <line x1="0" y1="0" x2="52" y2="0" stroke="#b45309" strokeWidth="2" />
        <text x="42" y="-7" fill="#b45309" fontSize="11" fontWeight="600">f</text>
      </g>
      <line x1="205" y1="98" x2="205" y2="156" stroke="#dc2626" strokeWidth="2.2" />
      <text x="210" y="156" fill="#dc2626" fontSize="11" fontWeight="600">mg</text>
      <text x="90" y="138" fill="#475569" fontSize="11">θ</text>
      <text x="20" y="28" fill="#1e293b" fontSize="11" fontWeight="600">沿斜面方向：mg sinθ vs f　|　垂直斜面：N = mg cosθ</text>
    </svg>
  </div>
);

const EnergySvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 120" className="w-full max-w-[500px]">
      <rect x="18" y="34" width="110" height="48" rx="8" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.5" />
      <text x="73" y="55" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="600">外力总功 W总</text>
      <text x="73" y="71" textAnchor="middle" fill="#64748b" fontSize="10">W_G + W_f + W_F</text>
      <path d="M 134,58 L 178,58" stroke="#0e7490" strokeWidth="2" />
      <rect x="182" y="34" width="106" height="48" rx="8" fill="#ffffff" stroke="#0e7490" strokeWidth="1.5" />
      <text x="235" y="55" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">= ΔEk</text>
      <text x="235" y="71" textAnchor="middle" fill="#64748b" fontSize="10">½mv₂² − ½mv₁²</text>
      <path d="M 294,58 L 326,58" stroke="#15803d" strokeWidth="2" />
      <rect x="330" y="34" width="96" height="48" rx="8" fill="#ffffff" stroke="#15803d" strokeWidth="1.5" />
      <text x="378" y="55" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="600">除重弹外功</text>
      <text x="378" y="71" textAnchor="middle" fill="#64748b" fontSize="10">= ΔE机</text>
    </svg>
  </div>
);

const CollideSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 120" className="w-full max-w-[500px]">
      <circle cx="70" cy="60" r="18" fill="#0e7490" fillOpacity="0.16" stroke="#0e7490" strokeWidth="2" />
      <text x="70" y="64" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="600">m₁</text>
      <line x1="94" y1="60" x2="140" y2="60" stroke="#0e7490" strokeWidth="2" />
      <text x="115" y="50" fill="#0e7490" fontSize="10" fontWeight="600">v₁</text>
      <circle cx="170" cy="60" r="18" fill="#b45309" fillOpacity="0.16" stroke="#b45309" strokeWidth="2" />
      <text x="170" y="64" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="600">m₂</text>
      <text x="235" y="45" fill="#15803d" fontSize="11" fontWeight="600">动量守恒：m₁v₁+m₂v₂ = m₁v₁′+m₂v₂′</text>
      <text x="235" y="68" fill="#b45309" fontSize="11" fontWeight="600">弹性碰撞：动能也守恒 (e=1)</text>
      <text x="235" y="91" fill="#dc2626" fontSize="11" fontWeight="600">完全非弹性：共速 v共，动能损失最大</text>
    </svg>
  </div>
);

const CentripetalSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 140" className="w-full max-w-[500px]">
      <circle cx="110" cy="70" r="32" fill="none" stroke="#1d4ed8" strokeDasharray="4 3" strokeWidth="1.4" />
      <ellipse cx="135" cy="70" rx="58" ry="38" fill="none" stroke="#b45309" strokeWidth="1.6" />
      <circle cx="110" cy="70" r="10" fill="#0e7490" />
      <circle cx="78" cy="70" r="4.5" fill="#dc2626" />
      <text x="58" y="64" fill="#dc2626" fontSize="10" fontWeight="600">P点火</text>
      <text x="215" y="42" fill="#0e7490" fontSize="11" fontWeight="600">1. 高轨低速大周期：v=√(GM/r)</text>
      <text x="215" y="66" fill="#b45309" fontSize="11" fontWeight="600">2. 变轨：加速离心(进高轨)，减速向心</text>
      <text x="215" y="90" fill="#15803d" fontSize="11" fontWeight="600">3. 同一点加速度只看 r：a = GM/r²</text>
    </svg>
  </div>
);

const EfieldSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 140" className="w-full max-w-[500px]">
      <circle cx="75" cy="70" r="12" fill="#dc2626" fillOpacity="0.14" stroke="#dc2626" strokeWidth="1.8" />
      <text x="75" y="74" textAnchor="middle" fill="#dc2626" fontSize="12" fontWeight="700">+Q</text>
      <circle cx="75" cy="70" r="36" fill="none" stroke="#1d4ed8" strokeDasharray="4 3" />
      <circle cx="75" cy="70" r="60" fill="none" stroke="#1d4ed8" strokeDasharray="4 3" />
      <line x1="89" y1="70" x2="165" y2="70" stroke="#b45309" strokeWidth="1.8" />
      <line x1="85" y1="60" x2="150" y2="25" stroke="#b45309" strokeWidth="1.5" />
      <line x1="85" y1="80" x2="150" y2="115" stroke="#b45309" strokeWidth="1.5" />
      <text x="195" y="42" fill="#b45309" fontSize="11" fontWeight="600">实线 E（力）：顺电场线电势必定降低</text>
      <text x="195" y="68" fill="#1d4ed8" fontSize="11" fontWeight="600">虚线 φ（能）：电场线 ⊥ 等势面</text>
      <text x="195" y="94" fill="#15803d" fontSize="11" fontWeight="600">W_AB = qU_AB = E_pA − E_pB（正负通用）</text>
    </svg>
  </div>
);

const CircuitsSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 130" className="w-full max-w-[500px]">
      <rect x="20" y="18" width="190" height="94" rx="8" fill="#ffffff" stroke="#cbd5e1" />
      <text x="34" y="42" fill="#0e7490" fontSize="12" fontWeight="700">内接 vs 外接</text>
      <text x="34" y="64" fill="#334155" fontSize="11">Rx ≫ RA → 大内偏大 (电流表分压)</text>
      <text x="34" y="84" fill="#334155" fontSize="11">Rx ≪ RV → 小外偏小 (电压表分流)</text>
      <rect x="230" y="18" width="190" height="94" rx="8" fill="#ffffff" stroke="#cbd5e1" />
      <text x="244" y="42" fill="#b45309" fontSize="12" fontWeight="700">分压 vs 限流</text>
      <text x="244" y="64" fill="#334155" fontSize="11">1. 要求电压从 0 起调 → 必分压</text>
      <text x="244" y="84" fill="#334155" fontSize="11">2. 滑变总阻远小于 Rx → 必分压</text>
    </svg>
  </div>
);

const LorentzSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 140" className="w-full max-w-[500px]">
      <rect x="20" y="16" width="145" height="108" rx="6" fill="#ffffff" stroke="#cbd5e1" />
      <text x="35" y="34" fill="#1d4ed8" fontSize="10" fontWeight="600">× B (垂直向里)</text>
      <path d="M 35,105 A 60,60 0 0,1 135,42" fill="none" stroke="#0e7490" strokeWidth="2.4" />
      <circle cx="95" cy="105" r="3" fill="#b45309" />
      <line x1="95" y1="105" x2="35" y2="105" stroke="#b45309" strokeDasharray="3 3" />
      <line x1="95" y1="105" x2="135" y2="42" stroke="#b45309" strokeDasharray="3 3" />
      <text x="190" y="42" fill="#0e7490" fontSize="11" fontWeight="600">1. 半径：r = mv / (qB)（洛伦兹力永不做功）</text>
      <text x="190" y="68" fill="#b45309" fontSize="11" fontWeight="600">2. 周期：T = 2πm / (qB)（与速率 v 无关）</text>
      <text x="190" y="94" fill="#15803d" fontSize="11" fontWeight="600">3. 运动时间：t = (θ / 2π) · T（先找圆心角 θ）</text>
    </svg>
  </div>
);

const EmindSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 120" className="w-full max-w-[500px]">
      <line x1="30" y1="30" x2="210" y2="30" stroke="#64748b" strokeWidth="2" />
      <line x1="30" y1="90" x2="210" y2="90" stroke="#64748b" strokeWidth="2" />
      <line x1="30" y1="30" x2="30" y2="90" stroke="#c2410c" strokeWidth="3" />
      <line x1="145" y1="24" x2="145" y2="96" stroke="#0e7490" strokeWidth="4" />
      <line x1="150" y1="60" x2="188" y2="60" stroke="#15803d" strokeWidth="2" />
      <text x="172" y="54" fill="#15803d" fontSize="11" fontWeight="600">v</text>
      <text x="235" y="42" fill="#0e7490" fontSize="11" fontWeight="600">动生电动势：E = BLv（右手定则）</text>
      <text x="235" y="66" fill="#b45309" fontSize="11" fontWeight="600">过截面电荷量：q = nΔΦ / R总</text>
      <text x="235" y="90" fill="#dc2626" fontSize="11" fontWeight="600">焦耳热 Q：动能定理 / 能量守恒求</text>
    </svg>
  </div>
);

const AcSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 120" className="w-full max-w-[500px]">
      <path d="M 25,60 Q 55,15 85,60 T 145,60 T 205,60" fill="none" stroke="#0e7490" strokeWidth="2.2" />
      <line x1="20" y1="60" x2="215" y2="60" stroke="#94a3b8" />
      <text x="235" y="38" fill="#0e7490" fontSize="11" fontWeight="600">1. 正弦有效值：E = Em / √2</text>
      <text x="235" y="62" fill="#b45309" fontSize="11" fontWeight="600">2. 算焦耳热、电表读数全用有效值</text>
      <text x="235" y="86" fill="#15803d" fontSize="11" fontWeight="600">3. 算电荷量 q 必须用平均值 Ē</text>
    </svg>
  </div>
);

const WaveSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 120" className="w-full max-w-[500px]">
      <path d="M 25,60 Q 55,20 85,60 T 145,60 T 205,60" fill="none" stroke="#1d4ed8" strokeWidth="2.3" />
      <line x1="20" y1="60" x2="215" y2="60" stroke="#94a3b8" />
      <text x="235" y="38" fill="#1d4ed8" fontSize="11" fontWeight="600">y-x 波形图 → 直接读出波长 λ</text>
      <text x="235" y="62" fill="#b45309" fontSize="11" fontWeight="600">x-t 振动图 → 直接读出周期 T</text>
      <text x="235" y="86" fill="#15803d" fontSize="11" fontWeight="600">v 只看介质，f 只看波源，质点不随波走</text>
    </svg>
  </div>
);

const OpticsSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 120" className="w-full max-w-[500px]">
      <line x1="20" y1="60" x2="210" y2="60" stroke="#1d4ed8" strokeWidth="1.5" />
      <line x1="115" y1="16" x2="115" y2="108" stroke="#94a3b8" strokeDasharray="3 3" />
      <line x1="60" y1="100" x2="115" y2="60" stroke="#b45309" strokeWidth="2" />
      <line x1="115" y1="60" x2="170" y2="100" stroke="#b45309" strokeWidth="2" />
      <text x="230" y="38" fill="#b45309" fontSize="11" fontWeight="600">全反射条件：光密 → 光疏 且 θ ≥ C</text>
      <text x="230" y="62" fill="#0e7490" fontSize="11" fontWeight="600">临界角公式：sin C = 1 / n</text>
      <text x="230" y="86" fill="#dc2626" fontSize="11" fontWeight="600">红光 n 最小/λ 最大；紫光 n 最大/C 最小</text>
    </svg>
  </div>
);

const RedoxSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 120" className="w-full max-w-[500px]">
      <rect x="20" y="25" width="180" height="72" rx="8" fill="#ffffff" stroke="#c2410c" strokeWidth="1.5" />
      <text x="110" y="52" textAnchor="middle" fill="#c2410c" fontSize="12" fontWeight="700">升 · 失 · 氧（还原剂）</text>
      <text x="110" y="76" textAnchor="middle" fill="#475569" fontSize="11">化合价升高 → 失电子 → 被氧化</text>
      <rect x="230" y="25" width="190" height="72" rx="8" fill="#ffffff" stroke="#0e7490" strokeWidth="1.5" />
      <text x="325" y="52" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">降 · 得 · 还（氧化剂）</text>
      <text x="325" y="76" textAnchor="middle" fill="#475569" fontSize="11">化合价降低 → 得电子 → 被还原</text>
    </svg>
  </div>
);

const TitrationSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 130" className="w-full max-w-[500px]">
      <line x1="36" y1="15" x2="36" y2="112" stroke="#94a3b8" />
      <line x1="36" y1="112" x2="210" y2="112" stroke="#94a3b8" />
      <path d="M 40,98 Q 105,94 115,62 T 195,22" fill="none" stroke="#c2410c" strokeWidth="2.4" />
      <circle cx="115" cy="62" r="4" fill="#15803d" />
      <text x="125" y="65" fill="#15803d" fontSize="10" fontWeight="600">滴定突变终点</text>
      <text x="230" y="40" fill="#c2410c" fontSize="11" fontWeight="600">1. 强碱滴弱酸终点 pH＞7 → 选酚酞</text>
      <text x="230" y="64" fill="#0e7490" fontSize="11" fontWeight="600">2. 强酸滴弱碱终点 pH＜7 → 选甲基橙</text>
      <text x="230" y="88" fill="#334155" fontSize="11" fontWeight="600">3. 电荷守恒 + 物料守恒 = 质子守恒</text>
    </svg>
  </div>
);

const ElectrochemSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 125" className="w-full max-w-[500px]">
      <rect x="20" y="18" width="190" height="90" rx="8" fill="#ffffff" stroke="#15803d" strokeWidth="1.5" />
      <text x="34" y="40" fill="#15803d" fontSize="12" fontWeight="700">原电池（自发化学→电）</text>
      <text x="34" y="62" fill="#334155" fontSize="11">负极：失电子氧化 | 正极：得电子还原</text>
      <text x="34" y="84" fill="#b45309" fontSize="11" fontWeight="600">溶液阳离子 → 正极（正正相引）</text>
      <rect x="230" y="18" width="190" height="90" rx="8" fill="#ffffff" stroke="#c2410c" strokeWidth="1.5" />
      <text x="244" y="40" fill="#c2410c" fontSize="12" fontWeight="700">电解池（外加电→化学）</text>
      <text x="244" y="62" fill="#334155" fontSize="11">阳极（接正极）：失电子氧化</text>
      <text x="244" y="84" fill="#0e7490" fontSize="11" fontWeight="600">溶液阳离子 → 阴极（阴阳相吸）</text>
    </svg>
  </div>
);

const VseprSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 115" className="w-full max-w-[500px]">
      <rect x="20" y="20" width="400" height="75" rx="8" fill="#ffffff" stroke="#cbd5e1" />
      <text x="36" y="45" fill="#c2410c" fontSize="12" fontWeight="700">VSEPR 两步法：价层电子对 = σ键数 + 孤电子对数 (a−xb)/2</text>
      <text x="36" y="68" fill="#334155" fontSize="11">• 2对→sp(直线 180°) | 3对→sp²(平面三角) | 4对→sp³(四面体)</text>
      <text x="36" y="86" fill="#0e7490" fontSize="11" fontWeight="600">• 算“分子构型”时必须扣掉孤对：NH₃ 三角锥(107°)，H₂O V形(105°)</text>
    </svg>
  </div>
);

const CrystalSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 135" className="w-full max-w-[500px]">
      <rect x="42" y="34" width="68" height="68" fill="none" stroke="#c2410c" strokeWidth="1.6" />
      <rect x="66" y="18" width="68" height="68" fill="none" stroke="#c2410c" strokeWidth="1.4" strokeOpacity="0.65" />
      <line x1="42" y1="34" x2="66" y2="18" stroke="#c2410c" />
      <line x1="110" y1="34" x2="134" y2="18" stroke="#c2410c" />
      <line x1="42" y1="102" x2="66" y2="86" stroke="#c2410c" />
      <line x1="110" y1="102" x2="134" y2="86" stroke="#c2410c" />
      <circle cx="42" cy="34" r="4" fill="#0e7490" />
      <circle cx="88" cy="60" r="4.5" fill="#15803d" />
      <text x="165" y="40" fill="#0e7490" fontSize="11" fontWeight="600">均摊法则：顶点 ×1/8 · 棱 ×1/4 · 面心 ×1/2 · 体心 ×1</text>
      <text x="165" y="65" fill="#15803d" fontSize="11" fontWeight="600">晶胞密度：ρ = (Z · M) / (N_A · a³)</text>
      <text x="165" y="90" fill="#b45309" fontSize="11" fontWeight="600">单位坑：1 nm = 10⁻⁷ cm，1 pm = 10⁻¹⁰ cm</text>
    </svg>
  </div>
);

const OrganicNetSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 115" className="w-full max-w-[500px]">
      <rect x="18" y="20" width="404" height="75" rx="8" fill="#ffffff" stroke="#cbd5e1" />
      <text x="34" y="45" fill="#15803d" fontSize="12" fontWeight="700">核心转化链：烯烃 ⇌ 卤代烃 → 醇 ⇌ 醛 → 羧酸 ⇌ 酯</text>
      <text x="34" y="68" fill="#334155" fontSize="11">• NaOH 水溶液Δ → 水解变醇 | NaOH 醇溶液Δ → 消去变烯</text>
      <text x="34" y="86" fill="#b45309" fontSize="11" fontWeight="600">• 醛基检出：银氨溶液水浴 / 新制 Cu(OH)₂ 加热砖红沉淀</text>
    </svg>
  </div>
);

const FlowSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 115" className="w-full max-w-[500px]">
      {['1. 酸浸预处理', '2. 氧化调pH除杂', '3. 结晶与过滤', '4. 循环与产率'].map((t, i) => (
        <g key={t}>
          <rect x={16 + i * 106} y="34" width="96" height="44" rx="6" fill="#ffffff" stroke="#c2410c" strokeWidth="1.4" />
          <text x={64 + i * 106} y="60" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="600">{t}</text>
        </g>
      ))}
    </svg>
  </div>
);

const CellDivSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 125" className="w-full max-w-[500px]">
      <line x1="36" y1="18" x2="36" y2="105" stroke="#94a3b8" />
      <line x1="36" y1="105" x2="215" y2="105" stroke="#94a3b8" />
      <polyline points="42,78 72,78 96,38 145,38 145,78 182,78 182,95 210,95" fill="none" stroke="#15803d" strokeWidth="2.2" />
      <text x="230" y="38" fill="#15803d" fontSize="11" fontWeight="600">斜线加倍 → 间期 DNA 复制</text>
      <text x="230" y="62" fill="#b45309" fontSize="11" fontWeight="600">减Ⅰ末减半 → 同源染色体分离</text>
      <text x="230" y="86" fill="#0e7490" fontSize="11" fontWeight="600">染色体陡增 → 着丝粒分裂(有丝后/减Ⅱ后)</text>
    </svg>
  </div>
);

const PedigreeSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 115" className="w-full max-w-[500px]">
      <rect x="18" y="18" width="404" height="78" rx="8" fill="#ffffff" stroke="#cbd5e1" />
      <text x="34" y="42" fill="#15803d" fontSize="12" fontWeight="700">遗传系谱图三步法：定显隐 → 排伴X → 算概率</text>
      <text x="34" y="64" fill="#334155" fontSize="11">• 无中生有 = 隐性（女病父/子正常 ⇒ 必常隐）</text>
      <text x="34" y="82" fill="#b45309" fontSize="11" fontWeight="600">• 有中生无 = 显性（男病母/女正常 ⇒ 必常显）</text>
    </svg>
  </div>
);

const NeuroSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 125" className="w-full max-w-[500px]">
      <line x1="36" y1="88" x2="215" y2="88" stroke="#94a3b8" strokeDasharray="3 3" />
      <polyline points="40,88 75,88 92,24 115,98 142,88 210,88" fill="none" stroke="#15803d" strokeWidth="2.4" />
      <text x="95" y="22" fill="#b45309" fontSize="10" fontWeight="600">+30mV 动作电位 (Na⁺内流)</text>
      <text x="42" y="104" fill="#475569" fontSize="10">-70mV 静息 (K⁺外流)</text>
      <text x="230" y="46" fill="#0e7490" fontSize="11" fontWeight="600">Na⁺内流、K⁺外流 = 协助扩散</text>
      <text x="230" y="72" fill="#c2410c" fontSize="11" fontWeight="600">恢复泵(Na⁺-K⁺泵) = 主动运输</text>
      <text x="230" y="98" fill="#15803d" fontSize="11" fontWeight="600">突触只能轴突末梢 → 胞体/树突</text>
    </svg>
  </div>
);

const ImmuneSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 115" className="w-full max-w-[500px]">
      <rect x="18" y="18" width="192" height="78" rx="8" fill="#ffffff" stroke="#15803d" strokeWidth="1.4" />
      <text x="32" y="42" fill="#15803d" fontSize="11.5" fontWeight="700">体液免疫（抗胞外抗原）</text>
      <text x="32" y="64" fill="#334155" fontSize="10.5">B 细胞 + 辅助T细胞因子 → 浆细胞 → 抗体</text>
      <text x="32" y="82" fill="#64748b" fontSize="10">浆细胞无识别能力，只分泌抗体</text>
      <rect x="230" y="18" width="192" height="78" rx="8" fill="#ffffff" stroke="#0e7490" strokeWidth="1.4" />
      <text x="244" y="42" fill="#0e7490" fontSize="11.5" fontWeight="700">细胞免疫（清靶细胞）</text>
      <text x="244" y="64" fill="#334155" fontSize="10.5">细胞毒性 T 细胞识别裂解靶细胞</text>
      <text x="244" y="82" fill="#64748b" fontSize="10">释放出抗原后再由抗体结合清除</text>
    </svg>
  </div>
);

const LoopSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 115" className="w-full max-w-[500px]">
      <rect x="28" y="34" width="120" height="44" rx="8" fill="#ffffff" stroke="#b45309" strokeWidth="1.4" />
      <text x="88" y="60" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="600">偏离设定值（如血糖升）</text>
      <path d="M 152,44 Q 220,20 284,44" fill="none" stroke="#15803d" strokeWidth="2" />
      <path d="M 284,68 Q 220,94 152,68" fill="none" stroke="#0e7490" strokeWidth="2" />
      <rect x="288" y="34" width="124" height="44" rx="8" fill="#ffffff" stroke="#15803d" strokeWidth="1.4" />
      <text x="350" y="60" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="600">胰岛素反向拉回稳态</text>
    </svg>
  </div>
);

const DerivSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 125" className="w-full max-w-[500px]">
      <path d="M 30,96 Q 80,22 125,65 T 205,28" fill="none" stroke="#1d4ed8" strokeWidth="2.3" />
      <circle cx="80" cy="48" r="4" fill="#b45309" />
      <line x1="55" y1="48" x2="105" y2="48" stroke="#b45309" strokeDasharray="3 3" />
      <text x="230" y="38" fill="#1d4ed8" fontSize="11" fontWeight="600">1. f′(x)＞0 增，f′(x)＜0 减（先看定义域）</text>
      <text x="230" y="62" fill="#b45309" fontSize="11" fontWeight="600">2. 极值点必须 f′(x₀)=0 且左右变号</text>
      <text x="230" y="86" fill="#15803d" fontSize="11" fontWeight="600">3. “过点”切线要设切点，不直接代坐标</text>
    </svg>
  </div>
);

const ConicSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 120" className="w-full max-w-[500px]">
      <ellipse cx="105" cy="60" rx="68" ry="38" fill="none" stroke="#1d4ed8" strokeWidth="2" />
      <circle cx="62" cy="60" r="3" fill="#b45309" />
      <circle cx="148" cy="60" r="3" fill="#b45309" />
      <text x="200" y="38" fill="#1d4ed8" fontSize="11" fontWeight="600">椭圆：a² = b² + c² (e = c/a ＜ 1)</text>
      <text x="200" y="62" fill="#b45309" fontSize="11" fontWeight="600">双曲线：c² = a² + b² (e ＞ 1，渐近线 ±b/a)</text>
      <text x="200" y="86" fill="#15803d" fontSize="11" fontWeight="600">抛物线 y²=2px：PF = x₀ + p/2</text>
    </svg>
  </div>
);

const NormalSvg = () => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
    <svg viewBox="0 0 440 125" className="w-full max-w-[500px]">
      <path d="M 28,100 Q 75,98 92,65 Q 112,20 125,20 Q 138,20 158,65 Q 175,98 222,100" fill="#1d4ed8" fillOpacity="0.14" stroke="#1d4ed8" strokeWidth="2.2" />
      <line x1="125" y1="16" x2="125" y2="105" stroke="#b45309" strokeDasharray="3 3" />
      <text x="118" y="116" fill="#b45309" fontSize="10" fontWeight="600">μ</text>
      <text x="242" y="42" fill="#1d4ed8" fontSize="11" fontWeight="600">1. 对称轴 x = μ，均值左右各 0.5</text>
      <text x="242" y="66" fill="#b45309" fontSize="11" fontWeight="600">2. σ 越小曲线越瘦高（数据越集中）</text>
      <text x="242" y="90" fill="#15803d" fontSize="11" fontWeight="600">3. P(|X−μ|≤σ)≈0.683，2σ≈0.955</text>
    </svg>
  </div>
);
