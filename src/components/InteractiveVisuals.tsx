import React, { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { ExtendedDiagramSvg } from './SubjectDiagrams';
import { SciSvgText, SciText } from '../utils/sciText';
import { DiagramLightboxModal, DiagramStage, DiagramSvgDefs } from './diagrams/DiagramShell';
import {
  BioCellDivDiagram,
  BioGeneEngineeringDiagram,
  BioImmuneDiagram,
  BioNeuroHormoneDiagram,
  BioPedigreeAndLinkageDiagram,
  BioPhotoMetabolismDiagram,
  BioTopicDiagram,
} from './diagrams/BioDiagrams';
import { PhyTopicDiagram } from './diagrams/PhyDiagrams';
import { MathTopicDiagram } from './diagrams/MathDiagrams';

interface VisualProps {
  kind: string;
  title?: string;
  caption?: string;
}

export const LessonVisual: React.FC<VisualProps> = ({ kind, title, caption }) => {
  const [zoomOpen, setZoomOpen] = useState(false);

  return (
    <>
      <div className="my-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <span className="text-xs sm:text-sm font-bold tracking-wide text-blue-700">
            {title ? <SciText text={title} /> : '专题高清矢量图解'}
          </span>
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
          >
            <Maximize2 className="h-3 w-3" />
            <span>放大看大图</span>
          </button>
        </div>

        <VisualContent kind={kind} />

        {caption && (
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            <SciText text={caption} />
          </p>
        )}
      </div>

      <DiagramLightboxModal
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={title || '专题高清矢量图解'}
        caption={caption}
      >
        <VisualContent kind={kind} />
      </DiagramLightboxModal>
    </>
  );
};

export const VisualContent: React.FC<{ kind: string }> = ({ kind }) => {
  switch (kind) {
    // 交互微实验 (4 + 光合交互集成在 BioPhotoMetabolismDiagram 内)
    case 'vt':
      return <InteractiveVtSim />;
    case 'proj':
      return <InteractiveProjSim />;
    case 'trig':
      return <InteractiveTrigSim />;
    case 'eq':
      return <InteractiveEqSim />;

    // 复杂生物专题与 750 压轴大图
    case 'photocurve':
      return <BioPhotoMetabolismDiagram initialTab="curve" />;
    case 'metabolic_eco_pro':
      return <BioPhotoMetabolismDiagram initialTab="chloroplast" />;
    case 'pedigree':
      return <BioPedigreeAndLinkageDiagram initialTab="pedigree" />;
    case 'linkage_pedigree':
      return <BioPedigreeAndLinkageDiagram initialTab="linkage" />;
    case 'neuro':
      return <BioNeuroHormoneDiagram initialTab="potential" />;
    case 'loop':
      return <BioNeuroHormoneDiagram initialTab="synapse" />;
    case 'hormone':
      return <BioNeuroHormoneDiagram initialTab="axis" />;
    case 'immune':
      return <BioImmuneDiagram />;
    case 'biotech':
      return <BioGeneEngineeringDiagram initialTab="ligation" />;
    case 'pcr_mutagenesis':
      return <BioGeneEngineeringDiagram initialTab="pcr" />;
    case 'celldiv':
      return <BioCellDivDiagram />;
    case 'organelle':
    case 'membrane':
    case 'enzyme':
    case 'dna':
    case 'ecology':
    case 'celleng':
    case 'biomol':
    case 'microscope':
    case 'evolution':
    case 'bio_lab':
      return <BioTopicDiagram kind={kind} />;

    // 物理核心与 750 进阶大图
    case 'critical_mech':
    case 'compound_field':
    case 'exp_opt_thermo_pro':
    case 'incline':
    case 'energy':
    case 'collide':
    case 'centripetal':
    case 'efield':
    case 'circuits':
    case 'lorentz':
    case 'emind':
    case 'ac':
    case 'wave':
    case 'optics':
    case 'thermo':
    case 'atom':
    case 'lab_phy':
    case 'sensor':
    case 'relativity':
      return <PhyTopicDiagram kind={kind} />;

    // 数学核心与 750 进阶大图
    case 'deriv_homomorph':
    case 'conic_new19':
    case 'geo_comb_pro':
    case 'deriv':
    case 'conic':
    case 'normal':
    case 'solid3d':
    case 'vector':
    case 'func':
    case 'sequence':
    case 'setlogic':
    case 'counting':
      return <MathTopicDiagram kind={kind} />;

    // 化学核心图谱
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

  const W = 580;
  const H = 220;
  const ox = 60;
  const oy = 178;
  const maxT = 10;
  const maxV = 45;
  const px = (ti: number) => ox + (ti / maxT) * (W - 96);
  const py = (vi: number) => oy - (Math.max(0, Math.min(maxV, vi)) / maxV) * 142;

  const endX = px(effT);
  const endY = py(vt);
  const fullEndX = px(t);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500 mr-1">考场情景：</span>
        <button
          type="button"
          onClick={() => { setV0(20); setAcc(-5); setT(6); }}
          className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
        >
          刹车陷阱 (4s停稳问6s)
        </button>
        <button
          type="button"
          onClick={() => { setV0(12); setAcc(-4); setT(3); }}
          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          临界停下 (恰好3s归零)
        </button>
        <button
          type="button"
          onClick={() => { setV0(8); setAcc(3); setT(6); }}
          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          匀加速爬坡 (面积=梯形)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs text-slate-600">
          初速度 v₀：<span className="font-mono-num font-bold text-slate-900">{v0} m/s</span>
          <input type="range" min={4} max={30} step={2} value={v0} onChange={(e) => setV0(Number(e.target.value))} className="mt-1 w-full accent-cyan-700" />
        </label>
        <label className="block text-xs text-slate-600">
          加速度 a：<span className="font-mono-num font-bold text-slate-900">{acc} m/s²</span>
          <input type="range" min={-10} max={4} step={1} value={acc} onChange={(e) => setAcc(Number(e.target.value))} className="mt-1 w-full accent-cyan-700" />
        </label>
        <label className="block text-xs text-slate-600">
          观察时间 t：<span className="font-mono-num font-bold text-slate-900">{t} s</span>
          <input type="range" min={1} max={10} step={1} value={t} onChange={(e) => setT(Number(e.target.value))} className="mt-1 w-full accent-cyan-700" />
        </label>
      </div>

      <DiagramStage maxWidthClass="max-w-[740px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          <DiagramSvgDefs prefix="vt" />
          <rect x="0" y="0" width={W} height={H} rx="10" fill="#ffffff" />
          <rect x={ox} y="22" width={W - ox - 36} height={oy - 22} fill="url(#vt-grid)" />
          <defs>
            <linearGradient id="vtGradLight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0e7490" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#0e7490" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <line x1={ox} y1={20} x2={ox} y2={oy} stroke="#475569" strokeWidth="1.5" markerStart="url(#vt-arr-slate)" />
          <line x1={ox} y1={oy} x2={W - 22} y2={oy} stroke="#475569" strokeWidth="1.5" markerEnd="url(#vt-arr-slate)" />
          <text x={ox - 10} y={28} textAnchor="end" fill="#334155" fontSize="11.5" fontWeight="700">v (m/s)</text>
          <text x={W - 22} y={oy + 16} textAnchor="end" fill="#334155" fontSize="11.5" fontWeight="700">t (s)</text>

          <polygon points={`${ox},${oy} ${ox},${py(v0)} ${endX},${endY} ${endX},${oy}`} fill="url(#vtGradLight)" />
          <line x1={ox} y1={py(v0)} x2={endX} y2={endY} stroke="#0e7490" strokeWidth="2.8" />
          {braked && (
            <line x1={endX} y1={oy} x2={fullEndX} y2={oy} stroke="#b45309" strokeWidth="2.8" strokeDasharray="5 3" />
          )}
          <circle cx={ox} cy={py(v0)} r="4" fill="#0e7490" />
          <circle cx={endX} cy={endY} r="4.5" fill={braked ? '#b45309' : '#0e7490'} />

          <text x={ox - 10} y={py(v0) + 4} textAnchor="end" fill="#0e7490" fontSize="11" fontWeight="700">{v0}</text>
          <text x={endX} y={oy + 16} textAnchor="middle" fill="#334155" fontSize="11" fontWeight="700">{effT.toFixed(1)}s</text>
          <text x={(ox + endX) / 2} y={(oy + py(v0 * 0.45))} textAnchor="middle" fill="#0e7490" fontSize="11" fontWeight="700">
            位移 x = {disp.toFixed(1)} m
          </text>
          {braked && (
            <text x={Math.min(W - 32, endX + 12)} y={oy - 14} fill="#b45309" fontSize="11" fontWeight="700">
              {stopT.toFixed(1)}s 已停稳，后{(t - stopT).toFixed(1)}s 静止 (勿倒车!)
            </text>
          )}
        </svg>
      </DiagramStage>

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

  const W = 580;
  const H = 225;
  const ox = 72;
  const oy = 32;
  const scaleY = 152 / 80;
  const scaleX = 440 / 95;

  const pts: string[] = [];
  const dots: { x: number; y: number; fy: number; t: number }[] = [];
  for (let i = 0; i <= 24; i++) {
    const ti = (i / 24) * totalT;
    const xi = ox + v0 * ti * scaleX;
    const yi = oy + 0.5 * g * ti * ti * scaleY;
    pts.push(`${xi.toFixed(1)},${yi.toFixed(1)}`);
    if (i > 0 && i % 6 === 0) dots.push({ x: xi, y: yi, fy: yi, t: ti });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500 mr-1">对比实验：</span>
        <button
          type="button"
          onClick={() => { setH(45); setV0(8); }}
          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          固定高度 · 小初速 (v₀=8)
        </button>
        <button
          type="button"
          onClick={() => { setH(45); setV0(22); }}
          className="rounded-md border border-cyan-200 bg-cyan-50 px-2 py-1 text-[11px] font-medium text-cyan-900 hover:bg-cyan-100 cursor-pointer"
        >
          固定高度 · 大初速 (v₀=22, 落地时间仍为 3s!)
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

      <DiagramStage maxWidthClass="max-w-[740px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          <DiagramSvgDefs prefix="prj" />
          <rect x="0" y="0" width={W} height={H} rx="10" fill="#ffffff" />
          <rect x={ox} y={oy} width={W - ox - 36} height={h * scaleY} fill="url(#prj-grid)" />

          <line x1={ox} y1={oy} x2={ox} y2={oy + h * scaleY} stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1={ox - 16} y1={oy + h * scaleY} x2={W - 24} y2={oy + h * scaleY} stroke="#475569" strokeWidth="2" />

          {/* Initial v0 vector */}
          <line x1={ox} y1={oy} x2={ox + 54} y2={oy} stroke="#dc2626" strokeWidth="2.2" markerEnd="url(#prj-arr-red)" />
          <text x={ox + 58} y={oy + 4} fill="#dc2626" fontSize="11" fontWeight="700">v₀={v0}</text>

          <polyline points={pts.join(' ')} fill="none" stroke="#0e7490" strokeWidth="2.8" />
          {dots.map((d, idx) => (
            <g key={idx}>
              <line x1={ox} y1={d.fy} x2={d.x} y2={d.y} stroke="#b45309" strokeOpacity="0.55" strokeDasharray="3 3" />
              <circle cx={ox} cy={d.fy} r="3.5" fill="#b45309" />
              <circle cx={d.x} cy={d.y} r="4" fill="#0e7490" />
            </g>
          ))}
          <text x={ox - 10} y={oy + (h * scaleY) / 2} textAnchor="end" fill="#b45309" fontSize="10.5" fontWeight="700">
            竖直自由落体
          </text>
          <text x={ox + Math.min(360, (range * scaleX) / 2)} y={oy + h * scaleY + 18} textAnchor="middle" fill="#0e7490" fontSize="11" fontWeight="700">
            水平射程 x = {range.toFixed(1)} m (匀速 vₓ=v₀)
          </text>
        </svg>
      </DiagramStage>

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
  const W = 580;
  const H = 215;
  const oy = H / 2;
  const ox = 56;
  const spanX = W - 92;
  const maxX = 2 * Math.PI;

  const pts: string[] = [];
  for (let i = 0; i <= 160; i++) {
    const xVal = (i / 160) * maxX;
    const yVal = amp * Math.sin(omega * xVal + phiRad);
    const sx = ox + (xVal / maxX) * spanX;
    const sy = oy - yVal * 32;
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
          className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
        >
          左移 π/6 (sin(2x+π/3) 实为左移 30°!)
        </button>
        <button
          type="button"
          onClick={() => { setAmp(2); setOmega(1); setPhiDeg(-90); }}
          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          sin(x − π/2) = −cos x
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

      <DiagramStage maxWidthClass="max-w-[740px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          <DiagramSvgDefs prefix="trg" />
          <rect x="0" y="0" width={W} height={H} rx="10" fill="#ffffff" />
          <rect x={ox} y="20" width={spanX} height={H - 40} fill="url(#trg-grid)" />
          <line x1={ox} y1={18} x2={ox} y2={H - 18} stroke="#475569" strokeWidth="1.4" markerStart="url(#trg-arr-slate)" />
          <line x1={ox} y1={oy} x2={W - 22} y2={oy} stroke="#475569" strokeWidth="1.4" markerEnd="url(#trg-arr-slate)" />
          <line x1={ox} y1={oy - amp * 32} x2={W - 36} y2={oy - amp * 32} stroke="#cbd5e1" strokeDasharray="3 3" />
          <line x1={ox} y1={oy + amp * 32} x2={W - 36} y2={oy + amp * 32} stroke="#cbd5e1" strokeDasharray="3 3" />
          {[0.25, 0.5, 0.75, 1].map((f, i) => (
            <g key={f}>
              <line x1={ox + f * spanX} y1={oy - 4} x2={ox + f * spanX} y2={oy + 4} stroke="#475569" strokeWidth="1.2" />
              <text x={ox + f * spanX} y={oy + 16} textAnchor="middle" fill="#64748b" fontSize="10">
                {['π/2', 'π', '3π/2', '2π'][i]}
              </text>
            </g>
          ))}
          <polyline points={pts.join(' ')} fill="none" stroke="#1d4ed8" strokeWidth="2.8" />
          <text x={ox - 8} y={oy - amp * 32 + 4} textAnchor="end" fill="#1d4ed8" fontSize="10.5" fontWeight="700">+{amp}</text>
          <text x={ox - 8} y={oy + amp * 32 + 4} textAnchor="end" fill="#1d4ed8" fontSize="10.5" fontWeight="700">−{amp}</text>
        </svg>
      </DiagramStage>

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
      vF: 'M 60,126 L 200,126 L 200,44 Q 320,88 500,94',
      vR: 'M 60,126 L 200,126 Q 320,100 500,94',
      dir: 'v正 突增，v逆 渐变 → 平衡正向移动',
      note: '只有反应物浓度突变那一方速率瞬间跳升，新平衡速率整体高于原平衡。',
    },
    heat: {
      label: '升高温度（N₂+3H₂⇌2NH₃ 放热）',
      vF: 'M 60,126 L 200,126 L 200,72 Q 320,76 500,80',
      vR: 'M 60,126 L 200,126 L 200,36 Q 320,70 500,80',
      dir: 'v逆、v正 都突增，但吸热方向（逆反应）增得更多 → 平衡逆向移动',
      note: '升温永远使吸/放热两个方向速率都增大，只是吸热方向增长幅度更大。',
    },
    press: {
      label: '缩小体积增大压强（4 mol 气 → 2 mol 气）',
      vF: 'M 60,126 L 200,126 L 200,34 Q 320,68 500,74',
      vR: 'M 60,126 L 200,126 L 200,82 Q 320,76 500,74',
      dir: '气体分子数减小的正方向增得更多 → 平衡正向移动',
      note: '压强通过改变所有气体浓度起作用；若反应前后气体化学计量数相等，则同倍增大不移动。',
    },
    inert: {
      label: '恒温恒容充入惰性气体 Ar',
      vF: 'M 60,126 L 500,126',
      vR: 'M 60,126 L 500,126',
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
                ? 'border-orange-500 bg-orange-50 text-orange-900 font-bold'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            <SciText text={desc[k].label} />
          </button>
        ))}
      </div>

      <DiagramStage maxWidthClass="max-w-[740px]">
        <svg viewBox="0 0 560 185" className="w-full h-auto">
          <DiagramSvgDefs prefix="eqs" />
          <rect x="0" y="0" width="560" height="185" rx="10" fill="#ffffff" />
          <rect x="60" y="22" width="465" height="135" fill="url(#eqs-grid)" />
          <line x1="60" y1="20" x2="60" y2="158" stroke="#475569" strokeWidth="1.4" markerStart="url(#eqs-arr-slate)" />
          <line x1="60" y1="158" x2="532" y2="158" stroke="#475569" strokeWidth="1.4" markerEnd="url(#eqs-arr-slate)" />
          <line x1="200" y1="22" x2="200" y2="158" stroke="#94a3b8" strokeDasharray="4 3" />
          <path d={cur.vF} fill="none" stroke="#c2410c" strokeWidth="2.8" />
          <path d={cur.vR} fill="none" stroke="#0e7490" strokeWidth="2.4" strokeDasharray={mode === 'inert' ? '6 4' : undefined} />
          <text x="52" y="28" textAnchor="end" fill="#475569" fontSize="11" fontWeight="700">v</text>
          <text x="530" y="174" textAnchor="end" fill="#475569" fontSize="11" fontWeight="700">t</text>
          <text x="206" y="34" fill="#64748b" fontSize="10.5" fontWeight="700"><SciSvgText text="施加条件时刻 t₁" /></text>
          <text x="410" y="34" fill="#c2410c" fontSize="11" fontWeight="700"><SciSvgText text="— v正" /></text>
          <text x="468" y="34" fill="#0e7490" fontSize="11" fontWeight="700"><SciSvgText text="— v逆" /></text>
        </svg>
      </DiagramStage>

      <div className="rounded-lg border border-orange-200 bg-orange-50/70 px-3 py-2 text-xs">
        <div className="font-semibold text-orange-800"><SciText text={cur.dir} /></div>
        <div className="mt-1 text-slate-700"><SciText text={cur.note} /></div>
      </div>
    </div>
  );
};

/* ---------------- 化学高频高清矢量图集 ---------------- */
const RedoxSvg = () => (
  <DiagramStage maxWidthClass="max-w-[700px]">
    <svg viewBox="0 0 560 155" className="w-full h-auto">
      <rect x="0" y="0" width="560" height="155" rx="10" fill="#ffffff" />
      <rect x="22" y="28" width="244" height="98" rx="10" fill="#fff7ed" stroke="#c2410c" strokeWidth="1.6" />
      <text x="144" y="64" textAnchor="middle" fill="#c2410c" fontSize="13.5" fontWeight="700">升 · 失 · 氧（还原剂）</text>
      <text x="144" y="96" textAnchor="middle" fill="#475569" fontSize="11.5">化合价升高 → 失电子 → 被氧化</text>
      <rect x="294" y="28" width="244" height="98" rx="10" fill="#ecfeff" stroke="#0e7490" strokeWidth="1.6" />
      <text x="416" y="64" textAnchor="middle" fill="#0e7490" fontSize="13.5" fontWeight="700">降 · 得 · 还（氧化剂）</text>
      <text x="416" y="96" textAnchor="middle" fill="#475569" fontSize="11.5">化合价降低 → 得电子 → 被还原</text>
    </svg>
  </DiagramStage>
);

const TitrationSvg = () => (
  <DiagramStage maxWidthClass="max-w-[700px]">
    <svg viewBox="0 0 580 185" className="w-full h-auto">
      <DiagramSvgDefs prefix="ttr" />
      <rect x="0" y="0" width="580" height="185" rx="10" fill="#ffffff" />
      <line x1="54" y1="22" x2="54" y2="156" stroke="#475569" strokeWidth="1.4" markerStart="url(#ttr-arr-slate)" />
      <line x1="54" y1="156" x2="264" y2="156" stroke="#475569" strokeWidth="1.4" markerEnd="url(#ttr-arr-slate)" />
      <path d="M 60,136 Q 138,132 152,86 T 250,32" fill="none" stroke="#c2410c" strokeWidth="2.6" />
      <circle cx="152" cy="86" r="4.5" fill="#15803d" />
      <text x="164" y="88" fill="#15803d" fontSize="10.5" fontWeight="700">滴定突变终点</text>
      <rect x="284" y="24" width="276" height="136" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
      <text x="300" y="54" fill="#c2410c" fontSize="11" fontWeight="700">1. 强碱滴弱酸终点 pH＞7 → 选酚酞</text>
      <text x="300" y="84" fill="#0e7490" fontSize="11" fontWeight="700">2. 强酸滴弱碱终点 pH＜7 → 选甲基橙</text>
      <text x="300" y="114" fill="#334155" fontSize="11" fontWeight="700">3. 电荷守恒 + 物料守恒 = 质子守恒</text>
      <text x="300" y="140" fill="#b45309" fontSize="10.5">pH=7 中性点≠化学计量点（注意盐水解）</text>
    </svg>
  </DiagramStage>
);

const ElectrochemSvg = () => (
  <DiagramStage maxWidthClass="max-w-[700px]">
    <svg viewBox="0 0 580 165" className="w-full h-auto">
      <rect x="0" y="0" width="580" height="165" rx="10" fill="#ffffff" />
      <rect x="20" y="20" width="260" height="124" rx="10" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.6" />
      <text x="36" y="48" fill="#15803d" fontSize="12.5" fontWeight="700">原电池（自发化学 → 电）</text>
      <text x="36" y="78" fill="#334155" fontSize="11">负极：失电子氧化 | 正极：得电子还原</text>
      <text x="36" y="106" fill="#b45309" fontSize="11" fontWeight="700">溶液阳离子 → 正极（外电路 e⁻ 负→正）</text>
      <rect x="300" y="20" width="260" height="124" rx="10" fill="#fff7ed" stroke="#c2410c" strokeWidth="1.6" />
      <text x="316" y="48" fill="#c2410c" fontSize="12.5" fontWeight="700">电解池（外加电 → 化学）</text>
      <text x="316" y="78" fill="#334155" fontSize="11">阳极（接电源正极）：失电子氧化</text>
      <text x="316" y="106" fill="#0e7490" fontSize="11" fontWeight="700">溶液阳离子 → 阴极（先考阳极材料是否活性）</text>
    </svg>
  </DiagramStage>
);

const VseprSvg = () => (
  <DiagramStage maxWidthClass="max-w-[700px]">
    <svg viewBox="0 0 580 155" className="w-full h-auto">
      <rect x="0" y="0" width="580" height="155" rx="10" fill="#ffffff" />
      <rect x="20" y="20" width="540" height="115" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
      <text x="38" y="52" fill="#c2410c" fontSize="12.5" fontWeight="700">
        VSEPR 两步法：价层电子对 = σ 键数 + 孤电子对数 (a−xb)/2
      </text>
      <text x="38" y="84" fill="#334155" fontSize="11.5">
        • 2对→sp (直线 180°) | 3对→sp² (平面三角) | 4对→sp³ (四面体)
      </text>
      <text x="38" y="114" fill="#0e7490" fontSize="11.5" fontWeight="700">
        • 算“分子空间构型”必扣孤对：NH₃ 三角锥 (107°)，H₂O V形 (105°)
      </text>
    </svg>
  </DiagramStage>
);

const CrystalSvg = () => (
  <DiagramStage maxWidthClass="max-w-[700px]">
    <svg viewBox="0 0 580 185" className="w-full h-auto">
      <rect x="0" y="0" width="580" height="185" rx="10" fill="#ffffff" />
      <rect x="46" y="48" width="90" height="90" fill="none" stroke="#c2410c" strokeWidth="1.8" />
      <rect x="78" y="26" width="90" height="90" fill="none" stroke="#c2410c" strokeWidth="1.4" strokeOpacity="0.6" />
      <line x1="46" y1="48" x2="78" y2="26" stroke="#c2410c" />
      <line x1="136" y1="48" x2="168" y2="26" stroke="#c2410c" />
      <line x1="46" y1="138" x2="78" y2="116" stroke="#c2410c" />
      <line x1="136" y1="138" x2="168" y2="116" stroke="#c2410c" />
      <circle cx="46" cy="48" r="5" fill="#0e7490" />
      <circle cx="107" cy="82" r="5.5" fill="#15803d" />
      <rect x="200" y="24" width="360" height="136" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
      <text x="218" y="54" fill="#0e7490" fontSize="11.5" fontWeight="700">均摊法则：顶点 ×1/8 · 棱 ×1/4 · 面心 ×1/2 · 体心 ×1</text>
      <text x="218" y="88" fill="#15803d" fontSize="11.5" fontWeight="700"><SciSvgText text="晶胞密度：ρ = (Z · M) / (N_A · a³)" /></text>
      <text x="218" y="122" fill="#b45309" fontSize="11" fontWeight="700">单位坑：1 nm = 10⁻⁷ cm，1 pm = 10⁻¹⁰ cm</text>
    </svg>
  </DiagramStage>
);

const OrganicNetSvg = () => (
  <DiagramStage maxWidthClass="max-w-[700px]">
    <svg viewBox="0 0 580 155" className="w-full h-auto">
      <rect x="0" y="0" width="580" height="155" rx="10" fill="#ffffff" />
      <rect x="20" y="20" width="540" height="115" rx="10" fill="#f0fdf4" stroke="#86efac" />
      <text x="38" y="52" fill="#15803d" fontSize="12.5" fontWeight="700">
        核心转化链：烯烃 ⇌ 卤代烃 → 醇 ⇌ 醛 → 羧酸 ⇌ 酯
      </text>
      <text x="38" y="84" fill="#334155" fontSize="11.5">
        • NaOH 水溶液 Δ → 水解变醇 | NaOH 醇溶液 Δ → 消去变烯
      </text>
      <text x="38" y="114" fill="#b45309" fontSize="11.5" fontWeight="700">
        • 醛基检出：银氨溶液水浴银镜 / 新制 Cu(OH)₂ 加热砖红色沉淀
      </text>
    </svg>
  </DiagramStage>
);

const FlowSvg = () => (
  <DiagramStage maxWidthClass="max-w-[700px]">
    <svg viewBox="0 0 580 145" className="w-full h-auto">
      <DiagramSvgDefs prefix="flw" />
      <rect x="0" y="0" width="580" height="145" rx="10" fill="#ffffff" />
      {['1. 酸浸预处理', '2. 氧化调pH除杂', '3. 结晶与过滤', '4. 循环与产率'].map((t, i) => (
        <g key={t}>
          <rect x={20 + i * 140} y="42" width="120" height="54" rx="8" fill="#fff7ed" stroke="#c2410c" strokeWidth="1.5" />
          <text x={80 + i * 140} y="73" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700">{t}</text>
          {i < 3 && (
            <line x1={140 + i * 140} y1="69" x2={158 + i * 140} y2="69" stroke="#c2410c" strokeWidth="1.8" markerEnd="url(#flw-arr-orange)" />
          )}
        </g>
      ))}
    </svg>
  </DiagramStage>
);
