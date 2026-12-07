import React, { useState } from 'react';
import { SciSvgText, SciText } from '../../utils/sciText';
import { DiagramModeTabs, DiagramStage, DiagramSvgDefs } from './DiagramShell';

/* ============================================================================
 * 1. 光合-呼吸动态模型 + 叶绿体类囊体/基质偶联骤变示踪 + 液滴空白校正与生态能量流
 * ============================================================================ */
export const BioPhotoMetabolismDiagram: React.FC<{
  initialTab?: 'curve' | 'chloroplast' | 'eco';
}> = ({ initialTab = 'curve' }) => {
  const [tab, setTab] = useState<'curve' | 'chloroplast' | 'eco'>(initialTab);
  const [resp, setResp] = useState(4);
  const [pMax, setPMax] = useState(14);
  const [shock, setShock] = useState<'normal' | 'stopCO2' | 'dark'>('normal');

  const compI = (3 * resp) / Math.max(0.5, pMax - resp);
  const W = 620;
  const H = 250;
  const ox = 72;
  const oy = 160;
  const maxI = 12;
  const px = (i: number) => ox + (i / maxI) * (W - 140);
  const py = (y: number) => oy - y * 8.2;

  const pts: string[] = [];
  for (let k = 0; k <= 60; k++) {
    const I = (k / 60) * maxI;
    const net = (pMax * I) / (I + 3) - resp;
    pts.push(`${px(I).toFixed(1)},${py(net).toFixed(1)}`);
  }
  const satI = 10;
  const satNet = (pMax * satI) / (satI + 3) - resp;

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="emerald"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'curve', label: '1. 光合-呼吸净速率曲线（可调）' },
          { key: 'chloroplast', label: '2. 叶绿体类囊体⇄暗反应骤变示踪图' },
          { key: 'eco', label: '3. 液滴空白校正 + 生态能量金字塔闭环' },
        ]}
      />

      {tab === 'curve' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">高考场景：</span>
            <button
              type="button"
              onClick={() => {
                setResp(4);
                setPMax(14);
              }}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              正常对照组
            </button>
            <button
              type="button"
              onClick={() => {
                setResp(6.5);
                setPMax(14);
              }}
              className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-900 hover:bg-emerald-100 cursor-pointer"
            >
              呼吸增强（光补偿点右移）
            </button>
            <button
              type="button"
              onClick={() => {
                setResp(4);
                setPMax(10);
              }}
              className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              缺 Mg²⁺ 叶绿素降（光饱和下移）
            </button>
            <button
              type="button"
              onClick={() => {
                setResp(4);
                setPMax(17.5);
              }}
              className="rounded-md border border-cyan-200 bg-cyan-50 px-2 py-1 text-[11px] font-medium text-cyan-900 hover:bg-cyan-100 cursor-pointer"
            >
              增施 CO₂（光饱和点上移）
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs text-slate-600">
              呼吸消耗速率 R：<span className="font-mono-num font-bold text-slate-900">{resp}</span>
              <input
                type="range"
                min={2}
                max={7}
                step={0.5}
                value={resp}
                onChange={(e) => setResp(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-700"
              />
            </label>
            <label className="block text-xs text-slate-600">
              <SciText text="最大总光合潜力 P_max：" />
              <span className="font-mono-num font-bold text-slate-900">{pMax}</span>
              <input
                type="range"
                min={10}
                max={18}
                step={0.5}
                value={pMax}
                onChange={(e) => setPMax(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-700"
              />
            </label>
          </div>

          <DiagramStage maxWidthClass="max-w-[740px]">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
              <DiagramSvgDefs prefix="phc" />
              <rect x="0" y="0" width={W} height={H} rx="10" fill="#ffffff" />
              <rect x={ox} y="22" width={W - ox - 36} height={H - 52} fill="url(#phc-grid)" />

              {/* Axes */}
              <line x1={ox} y1={22} x2={ox} y2={H - 22} stroke="#475569" strokeWidth="1.5" markerStart="url(#phc-arr-slate)" />
              <line x1={ox} y1={oy} x2={W - 32} y2={oy} stroke="#475569" strokeWidth="1.5" markerEnd="url(#phc-arr-slate)" />
              <text x={ox - 10} y={18} textAnchor="end" fill="#334155" fontSize="11" fontWeight="700">
                <SciSvgText text="CO₂ 吸收速率" />
              </text>
              <text x={W - 32} y={oy + 16} textAnchor="end" fill="#334155" fontSize="11" fontWeight="700">
                光照强度 I
              </text>

              {/* Dashed reference for respiration level */}
              <line x1={ox} y1={py(-resp)} x2={px(satI)} y2={py(-resp)} stroke="#dc2626" strokeDasharray="4 3" strokeWidth="1.1" opacity="0.55" />

              {/* Curve */}
              <polyline points={pts.join(' ')} fill="none" stroke="#15803d" strokeWidth="2.8" />

              {/* Key Points */}
              <circle cx={ox} cy={py(-resp)} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
              <text x={ox + 10} y={py(-resp) + 4} fill="#dc2626" fontSize="11" fontWeight="700">
                A 只呼吸 (−{resp})
              </text>

              {compI <= maxI && (
                <>
                  <circle cx={px(compI)} cy={oy} r="4.8" fill="#b45309" stroke="#ffffff" strokeWidth="1.5" />
                  <text x={px(compI)} y={oy - 12} textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700">
                    B 光补偿点 ({compI.toFixed(1)})
                  </text>
                  <text x={px(compI)} y={oy + 16} textAnchor="middle" fill="#b45309" fontSize="10">
                    净光合=0 (真光合=呼吸)
                  </text>
                </>
              )}

              {/* Saturation & Gross vs Net brace */}
              <line x1={px(satI)} y1={py(satNet)} x2={px(satI)} y2={oy} stroke="#0e7490" strokeDasharray="3 3" strokeWidth="1.4" />
              <line x1={px(satI) + 16} y1={py(satNet)} x2={px(satI) + 16} y2={py(-resp)} stroke="#1d4ed8" strokeWidth="2" markerStart="url(#phc-arr-blue)" markerEnd="url(#phc-arr-blue)" />
              <circle cx={px(satI)} cy={py(satNet)} r="4.5" fill="#0e7490" stroke="#ffffff" strokeWidth="1.5" />
              <text x={px(satI) - 6} y={py(satNet) - 10} textAnchor="end" fill="#0e7490" fontSize="11" fontWeight="700">
                C 光饱和点 (净={satNet.toFixed(1)})
              </text>
              <text x={px(satI) + 22} y={(py(satNet) + py(-resp)) / 2 + 4} fill="#1d4ed8" fontSize="11" fontWeight="700">
                总={((pMax * satI) / (satI + 3)).toFixed(1)}
              </text>
            </svg>
          </DiagramStage>
        </div>
      )}

      {tab === 'chloroplast' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">骤变条件模拟：</span>
            {([
              { k: 'normal', label: '正常光照 + 充足 CO₂' },
              { k: 'stopCO2', label: '突然停止 CO₂（光照不变）' },
              { k: 'dark', label: '突然遮光（CO₂ 不变）' },
            ] as const).map((b) => (
              <button
                key={b.k}
                type="button"
                onClick={() => setShock(b.k)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  shock === b.k
                    ? b.k === 'stopCO2'
                      ? 'border-amber-500 bg-amber-50 text-amber-900'
                      : b.k === 'dark'
                      ? 'border-red-500 bg-red-50 text-red-900'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <SciText text={b.label} bold={false} />
              </button>
            ))}
          </div>

          <DiagramStage maxWidthClass="max-w-[760px]">
            <svg viewBox="0 0 640 275" className="w-full h-auto">
              <DiagramSvgDefs prefix="chl" />
              <rect x="0" y="0" width="640" height="275" rx="10" fill="#ffffff" />

              {/* Outer chloroplast envelope */}
              <rect x="14" y="14" width="612" height="247" rx="22" fill="#f0fdf4" stroke="#15803d" strokeWidth="2.2" />
              <rect x="20" y="20" width="600" height="235" rx="18" fill="#ffffff" stroke="#86efac" strokeWidth="1.2" />
              <text x="32" y="38" fill="#15803d" fontSize="11.5" fontWeight="700">
                叶绿体双层膜 · 光反应（类囊体薄膜）⇄ 暗反应（叶绿体基质 Calvin 循环）
              </text>

              {/* Left: Thylakoid Compartment */}
              <rect
                x="32"
                y="52"
                width="244"
                height="188"
                rx="14"
                fill={shock === 'dark' ? '#fef2f2' : '#ecfdf5'}
                stroke={shock === 'dark' ? '#dc2626' : '#059669'}
                strokeWidth="1.8"
              />
              <text x="154" y="72" textAnchor="middle" fill="#065f46" fontSize="12" fontWeight="700">
                类囊体薄膜（光反应）
              </text>

              {/* Light photon rays */}
              <path
                d="M 48,92 L 94,106"
                stroke={shock === 'dark' ? '#94a3b8' : '#d97706'}
                strokeWidth="2.2"
                strokeDasharray={shock === 'dark' ? '4 4' : undefined}
                markerEnd="url(#chl-arr-amber)"
              />
              <text x="48" y="88" fill={shock === 'dark' ? '#dc2626' : '#b45309'} fontSize="10.5" fontWeight="700">
                {shock === 'dark' ? '× 光照中断' : '光能 (红/蓝紫光)'}
              </text>

              {/* Water photolysis */}
              <rect x="44" y="114" width="220" height="44" rx="8" fill="#ffffff" stroke="#a7f3d0" strokeWidth="1.2" />
              <text x="154" y="132" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="600">
                <SciSvgText text="2H₂O → O₂↑ + 4H⁺(腔内梯度) + 4e⁻" />
              </text>
              <text x="154" y="149" textAnchor="middle" fill="#0e7490" fontSize="10">
                <SciSvgText text="H⁺ 顺梯度经 ATP 合酶外流合成 ATP" />
              </text>

              {/* Outputs of light reaction */}
              <rect x="44" y="172" width="102" height="52" rx="7" fill="#ffffff" stroke="#0e7490" strokeWidth="1.4" />
              <text x="95" y="193" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">
                ATP
              </text>
              <text x="95" y="212" textAnchor="middle" fill={shock === 'stopCO2' ? '#15803d' : shock === 'dark' ? '#dc2626' : '#475569'} fontSize="10.5" fontWeight="700">
                {shock === 'stopCO2' ? '积累上升 ↑' : shock === 'dark' ? '迅速下降 ↓' : '供能给 C₃ 还原'}
              </text>

              <rect x="162" y="172" width="102" height="52" rx="7" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.4" />
              <text x="213" y="193" textAnchor="middle" fill="#1d4ed8" fontSize="12" fontWeight="700">
                NADPH
              </text>
              <text x="213" y="212" textAnchor="middle" fill={shock === 'stopCO2' ? '#15803d' : shock === 'dark' ? '#dc2626' : '#475569'} fontSize="10.5" fontWeight="700">
                {shock === 'stopCO2' ? '积累上升 ↑' : shock === 'dark' ? '迅速下降 ↓' : '供能 + 还原剂'}
              </text>

              {/* Coupling Arrows Center */}
              <path
                d="M 278,186 L 344,186"
                stroke={shock === 'dark' ? '#dc2626' : '#0e7490'}
                strokeWidth="2.2"
                strokeDasharray={shock === 'dark' ? '4 3' : undefined}
                markerEnd={shock === 'dark' ? 'url(#chl-arr-red)' : 'url(#chl-arr-cyan)'}
              />
              <text x="311" y="178" textAnchor="middle" fill="#0e7490" fontSize="10" fontWeight="700">
                {shock === 'dark' ? '供给中断' : '供能+H'}
              </text>
              <path
                d="M 344,126 L 278,126"
                stroke="#64748b"
                strokeWidth="1.6"
                strokeDasharray="3 2"
                markerEnd="url(#chl-arr-slate)"
              />
              <text x="311" y="118" textAnchor="middle" fill="#475569" fontSize="10">
                <SciSvgText text="ADP+Pi / NADP⁺" />
              </text>

              {/* Right: Calvin Cycle in Stroma */}
              <rect x="348" y="52" width="260" height="188" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.6" />
              <text x="478" y="72" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="700">
                叶绿体基质（Calvin 暗反应循环）
              </text>

              {/* CO2 entry */}
              <rect
                x="362"
                y="84"
                width="104"
                height="32"
                rx="6"
                fill={shock === 'stopCO2' ? '#fef2f2' : '#ffffff'}
                stroke={shock === 'stopCO2' ? '#dc2626' : '#475569'}
                strokeWidth="1.4"
              />
              <text x="414" y="104" textAnchor="middle" fill={shock === 'stopCO2' ? '#dc2626' : '#0f172a'} fontSize="11" fontWeight="700">
                <SciSvgText text={shock === 'stopCO2' ? '× CO₂ 突然断供' : 'CO₂ 固定 (Rubisco)'} />
              </text>

              {/* C5 box */}
              <rect x="362" y="138" width="96" height="46" rx="8" fill="#ffffff" stroke="#b45309" strokeWidth="1.8" />
              <text x="410" y="158" textAnchor="middle" fill="#b45309" fontSize="13" fontWeight="700">
                <SciSvgText text="C₅" />
              </text>
              <text x="410" y="175" textAnchor="middle" fill={shock === 'stopCO2' ? '#15803d' : shock === 'dark' ? '#dc2626' : '#475569'} fontSize="10.5" fontWeight="700">
                {shock === 'stopCO2' ? '生成不断消耗减 ↑' : shock === 'dark' ? '再生受阻 ↓' : '固定受体'}
              </text>

              {/* C3 box */}
              <rect x="498" y="138" width="96" height="46" rx="8" fill="#ffffff" stroke="#15803d" strokeWidth="1.8" />
              <text x="546" y="158" textAnchor="middle" fill="#15803d" fontSize="13" fontWeight="700">
                <SciSvgText text="2C₃" />
              </text>
              <text x="546" y="175" textAnchor="middle" fill={shock === 'stopCO2' ? '#dc2626' : shock === 'dark' ? '#15803d' : '#475569'} fontSize="10.5" fontWeight="700">
                {shock === 'stopCO2' ? '来源中断剧降 ↓' : shock === 'dark' ? '还原卡壳堆积 ↑' : '被还原产物'}
              </text>

              {/* Fixation arrow C5 -> C3 */}
              <path
                d="M 458,154 L 496,154"
                stroke={shock === 'stopCO2' ? '#dc2626' : '#b45309'}
                strokeWidth="2"
                strokeDasharray={shock === 'stopCO2' ? '3 3' : undefined}
                markerEnd={shock === 'stopCO2' ? 'url(#chl-arr-red)' : 'url(#chl-arr-amber)'}
              />
              {/* Reduction / regeneration arrow C3 -> C5 + Sugar */}
              <path
                d="M 546,186 Q 478,224 410,186"
                fill="none"
                stroke={shock === 'dark' ? '#dc2626' : '#15803d'}
                strokeWidth="2"
                strokeDasharray={shock === 'dark' ? '3 3' : undefined}
                markerEnd={shock === 'dark' ? 'url(#chl-arr-red)' : 'url(#chl-arr-emerald)'}
              />
              <rect x="480" y="204" width="114" height="26" rx="6" fill="#ffffff" stroke="#15803d" strokeWidth="1.2" />
              <text x="537" y="221" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">
                <SciSvgText text="(CH₂O) 有机物" />
              </text>
            </svg>
          </DiagramStage>
        </div>
      )}

      {tab === 'eco' && (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 250" className="w-full h-auto">
            <DiagramSvgDefs prefix="eco" />
            <rect x="0" y="0" width="640" height="250" rx="10" fill="#ffffff" />

            {/* Left: Droplet Blank Correction */}
            <rect x="16" y="16" width="236" height="218" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
            <text x="134" y="37" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">
              液滴呼吸/光合装置 + 物理空白校正
            </text>

            {/* Experimental flask */}
            <rect x="30" y="54" width="92" height="74" rx="8" fill="#ffffff" stroke="#15803d" strokeWidth="1.5" />
            <text x="76" y="74" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">实验组 (活体)</text>
            <text x="76" y="92" textAnchor="middle" fill="#334155" fontSize="10"><SciSvgText text="NaHCO₃ 稳 CO₂" /></text>
            <text x="76" y="110" textAnchor="middle" fill="#0e7490" fontSize="10" fontWeight="600"><SciSvgText text="测表观 O₂ 移动" /></text>

            {/* Control dead flask */}
            <rect x="142" y="54" width="96" height="74" rx="8" fill="#ffffff" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 2" />
            <text x="190" y="74" textAnchor="middle" fill="#475569" fontSize="10.5" fontWeight="700">空白对照 (死体)</text>
            <text x="190" y="92" textAnchor="middle" fill="#334155" fontSize="10">消除室温/气压</text>
            <text x="190" y="110" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="600">物理误差 ΔL空</text>

            <rect x="30" y="142" width="208" height="78" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="42" y="164" fill="#0f172a" fontSize="11" fontWeight="700">
              • 真净光合 = 实验组变化 − 空白物理漂移
            </text>
            <text x="42" y="186" fill="#15803d" fontSize="11" fontWeight="700">
              • 总光合 = 净光合 + 黑暗呼吸消耗
            </text>
            <text x="42" y="206" fill="#b45309" fontSize="10.5">
              • NaOH 测耗 O₂；NaHCO₃ 测净释 O₂
            </text>

            {/* Right: Trophic Energy Partition Flow */}
            <rect x="268" y="16" width="356" height="218" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
            <text x="446" y="37" textAnchor="middle" fill="#15803d" fontSize="12" fontWeight="700">
              营养级能量分流账本（严格划清摄入 vs 同化边界）
            </text>

            <rect x="282" y="58" width="92" height="44" rx="7" fill="#ffffff" stroke="#15803d" strokeWidth="1.6" />
            <text x="328" y="77" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700">摄入量</text>
            <text x="328" y="93" textAnchor="middle" fill="#64748b" fontSize="10">(+ 人工饲料)</text>

            <path d="M 328,104 L 328,148" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#eco-arr-red)" />
            <rect x="280" y="152" width="112" height="58" rx="7" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.4" />
            <text x="336" y="172" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">粪便量（未同化）</text>
            <text x="336" y="190" textAnchor="middle" fill="#991b1b" fontSize="10" fontWeight="600">归上一营养级流向分解者!</text>

            <path d="M 376,80 L 410,80" stroke="#15803d" strokeWidth="2" markerEnd="url(#eco-arr-emerald)" />
            <rect x="414" y="54" width="96" height="52" rx="7" fill="#ffffff" stroke="#0e7490" strokeWidth="1.8" />
            <text x="462" y="75" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">同化量</text>
            <text x="462" y="93" textAnchor="middle" fill="#475569" fontSize="10">呼吸 + 生长发育繁殖</text>

            <path d="M 462,108 L 462,144" stroke="#b45309" strokeWidth="1.8" markerEnd="url(#eco-arr-amber)" />
            <rect x="406" y="148" width="114" height="62" rx="7" fill="#ffffff" stroke="#b45309" strokeWidth="1.3" />
            <text x="463" y="167" textAnchor="middle" fill="#b45309" fontSize="10.5" fontWeight="700">呼吸热能散失</text>
            <text x="463" y="185" textAnchor="middle" fill="#475569" fontSize="10">其余用于生长繁殖</text>
            <text x="463" y="201" textAnchor="middle" fill="#475569" fontSize="10">(分解者 + 未利用)</text>

            <path d="M 512,80 L 538,80" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#eco-arr-blue)" />
            <rect x="542" y="54" width="72" height="156" rx="8" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.5" />
            <text x="578" y="84" textAnchor="middle" fill="#1d4ed8" fontSize="11" fontWeight="700">下一级</text>
            <text x="578" y="104" textAnchor="middle" fill="#1d4ed8" fontSize="11" fontWeight="700">同化量</text>
            <text x="578" y="136" textAnchor="middle" fill="#1e3a8a" fontSize="10.5" fontWeight="700">10%–20%</text>
            <text x="578" y="162" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="600">传递率分母</text>
            <text x="578" y="178" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="600">必须加饲料</text>
            <text x="578" y="194" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="600">同化量!</text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};
