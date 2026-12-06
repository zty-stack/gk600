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
              <text x="311" y="118" textAnchor="middle" fill="#475569" fontSize="9.5">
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
            <text x="578" y="162" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="600">传递率分母</text>
            <text x="578" y="178" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="600">必须加饲料</text>
            <text x="578" y="194" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="600">同化量!</text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. 遗传系谱图 + PCR 酶切电泳条带联立 + 9:3:3:1 致死/连锁互换矩阵
 * ============================================================================ */
export const BioPedigreeAndLinkageDiagram: React.FC<{
  initialTab?: 'pedigree' | 'ratios' | 'linkage';
}> = ({ initialTab = 'pedigree' }) => {
  const [tab, setTab] = useState<'pedigree' | 'ratios' | 'linkage'>(initialTab);

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="emerald"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'pedigree', label: '1. 系谱图 + PCR 酶切电泳联立判定' },
          { key: 'ratios', label: '2. 9:3:3:1 变式 / 纯合致死 / 雄配子败育' },
          { key: 'linkage', label: '3. 同源染色体连锁与交换（两多两少对称）' },
        ]}
      />

      {tab === 'pedigree' && (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 270" className="w-full h-auto">
            <DiagramSvgDefs prefix="ped" />
            <rect x="0" y="0" width="640" height="270" rx="10" fill="#ffffff" />

            {/* Left Half: Pedigree Tree */}
            <rect x="14" y="14" width="292" height="242" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="160" y="35" textAnchor="middle" fill="#15803d" fontSize="12" fontWeight="700">
              第一步：系谱图定显隐与染色体（对齐电泳泳道）
            </text>

            {/* Legend */}
            <rect x="30" y="46" width="12" height="12" fill="#ffffff" stroke="#334155" strokeWidth="1.4" />
            <text x="48" y="56" fill="#475569" fontSize="10">正常男</text>
            <circle cx="102" cy="52" r="6" fill="#ffffff" stroke="#334155" strokeWidth="1.4" />
            <text x="114" y="56" fill="#475569" fontSize="10">正常女</text>
            <rect x="160" y="46" width="12" height="12" fill="#dc2626" />
            <text x="178" y="56" fill="#dc2626" fontSize="10">患病男</text>
            <circle cx="232" cy="52" r="6" fill="#dc2626" />
            <text x="244" y="56" fill="#dc2626" fontSize="10">患病女</text>

            {/* Generation I */}
            <text x="28" y="95" fill="#64748b" fontSize="11" fontWeight="700">Ⅰ</text>
            <rect x="92" y="78" width="24" height="24" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            <text x="104" y="116" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700">Ⅰ₁ (Aa)</text>
            <line x1="116" y1="90" x2="196" y2="90" stroke="#334155" strokeWidth="1.8" />
            <circle cx="208" cy="90" r="12" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            <text x="208" y="116" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700">Ⅰ₂ (Aa)</text>

            {/* Marriage drop & Sibship bar */}
            <line x1="156" y1="90" x2="156" y2="136" stroke="#334155" strokeWidth="1.8" />
            <line x1="68" y1="136" x2="244" y2="136" stroke="#334155" strokeWidth="1.8" />
            <line x1="68" y1="136" x2="68" y2="158" stroke="#334155" strokeWidth="1.8" />
            <line x1="156" y1="136" x2="156" y2="158" stroke="#334155" strokeWidth="1.8" />
            <line x1="244" y1="136" x2="244" y2="158" stroke="#334155" strokeWidth="1.8" />

            {/* Generation II */}
            <text x="28" y="176" fill="#64748b" fontSize="11" fontWeight="700">Ⅱ</text>
            <circle cx="68" cy="171" r="12" fill="#dc2626" stroke="#991b1b" strokeWidth="1.6" />
            <text x="68" y="198" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">Ⅱ₁ 患女(aa)</text>

            <rect x="144" y="159" width="24" height="24" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            <text x="156" y="198" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700">Ⅱ₂ 正常男(AA)</text>

            <rect x="232" y="159" width="24" height="24" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            <text x="244" y="198" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700">Ⅱ₃ 正常男(Aa)</text>

            <rect x="28" y="212" width="264" height="34" rx="6" fill="#ffffff" stroke="#15803d" strokeWidth="1.2" />
            <text x="160" y="227" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">
              “无中生有 + 女患父正常” ⇒ 锁定常染色体隐性遗传
            </text>
            <text x="160" y="241" textAnchor="middle" fill="#b45309" fontSize="10">
              或有男成员电泳同时见 A 与 a 两条带 ⇒ 非伴 X 非同源区
            </text>

            {/* Right Half: Gel Electrophoresis */}
            <rect x="320" y="14" width="306" height="242" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <text x="473" y="35" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700">
              第二步：PCR + 限制酶切琼脂糖凝胶电泳图谱
            </text>

            {/* Lane labels */}
            {['Maker', 'Ⅰ₁', 'Ⅰ₂', 'Ⅱ₁', 'Ⅱ₂', 'Ⅱ₃'].map((lb, idx) => (
              <text key={lb} x={356 + idx * 45} y="56" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="700">
                {lb}
              </text>
            ))}

            {/* Lane slots */}
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <rect key={idx} x={343 + idx * 45} y="64" width="26" height="7" rx="1.5" fill="#334155" />
            ))}

            {/* Reference horizontal ruler guides */}
            <line x1="336" y1="92" x2="610" y2="92" stroke="#1e293b" strokeDasharray="3 3" />
            <line x1="336" y1="132" x2="610" y2="132" stroke="#1e293b" strokeDasharray="3 3" />
            <line x1="336" y1="176" x2="610" y2="176" stroke="#1e293b" strokeDasharray="3 3" />

            {/* Marker labels & bands */}
            <rect x="342" y="88" width="28" height="6" rx="1" fill="#cbd5e1" />
            <text x="334" y="95" textAnchor="end" fill="#cbd5e1" fontSize="9">800</text>
            <rect x="342" y="128" width="28" height="6" rx="1" fill="#cbd5e1" />
            <text x="334" y="135" textAnchor="end" fill="#cbd5e1" fontSize="9">600</text>
            <rect x="342" y="172" width="28" height="6" rx="1" fill="#cbd5e1" />
            <text x="334" y="179" textAnchor="end" fill="#cbd5e1" fontSize="9">200</text>
            <text x="340" y="198" fill="#64748b" fontSize="9">bp</text>

            {/* Sample Bands: A -> 600+200 (cut), a -> 800 (uncut) */}
            {/* I1 (Aa): 800, 600, 200 */}
            <rect x="387" y="88" width="28" height="6" rx="1" fill="#f87171" />
            <rect x="387" y="128" width="28" height="6" rx="1" fill="#34d399" />
            <rect x="387" y="172" width="28" height="6" rx="1" fill="#34d399" />

            {/* I2 (Aa): 800, 600, 200 */}
            <rect x="432" y="88" width="28" height="6" rx="1" fill="#f87171" />
            <rect x="432" y="128" width="28" height="6" rx="1" fill="#34d399" />
            <rect x="432" y="172" width="28" height="6" rx="1" fill="#34d399" />

            {/* II1 (aa): 800 only */}
            <rect x="477" y="88" width="28" height="6.5" rx="1" fill="#f87171" />

            {/* II2 (AA): 600 + 200 */}
            <rect x="522" y="128" width="28" height="6" rx="1" fill="#34d399" />
            <rect x="522" y="172" width="28" height="6" rx="1" fill="#34d399" />

            {/* II3 (Aa): 800, 600, 200 */}
            <rect x="567" y="88" width="28" height="6" rx="1" fill="#f87171" />
            <rect x="567" y="128" width="28" height="6" rx="1" fill="#34d399" />
            <rect x="567" y="172" width="28" height="6" rx="1" fill="#34d399" />

            {/* Gel reading tip */}
            <rect x="334" y="206" width="278" height="38" rx="6" fill="#1e293b" stroke="#475569" />
            <text x="473" y="222" textAnchor="middle" fill="#34d399" fontSize="10.5" fontWeight="700">
              基因 A 有酶切位点 ⇒ 切为 600+200 bp 两带
            </text>
            <text x="473" y="237" textAnchor="middle" fill="#fca5a5" fontSize="10.5" fontWeight="700">
              基因 a 失去切点 ⇒ 保留完整 800 bp 一条带
            </text>
          </svg>
        </DiagramStage>
      )}

      {tab === 'ratios' && (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 245" className="w-full h-auto">
            <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />
            <text x="20" y="28" fill="#15803d" fontSize="12" fontWeight="700">
              9 : 3 : 3 : 1 变式总判据（F₂ 份数之和 = 16 ⇒ 自由组合；总份数 &lt; 16 ⇒ 显性纯合致死或配子败育）
            </text>

            {/* Bar Rows */}
            {[
              { title: '标准 9 : 3 : 3 : 1', segs: [{ w: 9, c: '#15803d', lb: '9 A_B_' }, { w: 3, c: '#0e7490', lb: '3 A_bb' }, { w: 3, c: '#b45309', lb: '3 aaB_' }, { w: 1, c: '#64748b', lb: '1' }], note: '总 16 份 · 独立遗传' },
              { title: '互补作用 9 : 7', segs: [{ w: 9, c: '#15803d', lb: '9 紫 (A_B_)' }, { w: 7, c: '#94a3b8', lb: '7 白 (A_bb+aaB_+aabb)' }], note: '如水稻紫叶/紫花' },
              { title: '隐性上位 9 : 3 : 4', segs: [{ w: 9, c: '#6d28d9', lb: '9 (A_B_)' }, { w: 3, c: '#b45309', lb: '3 (aaB_)' }, { w: 4, c: '#94a3b8', lb: '4 (_ _bb)' }], note: '如水稻粒色 9:3:4' },
              { title: '显性纯合致死 6:3:2:1', segs: [{ w: 6, c: '#15803d', lb: '6 AaB_' }, { w: 3, c: '#1d4ed8', lb: '3 Aabb?' }, { w: 2, c: '#b45309', lb: '2 AaBb?' }, { w: 1, c: '#64748b', lb: '1' }], note: '总 12 份 (AA致死砍4份)' },
              { title: 'AB 雄配子 50% 不育', segs: [{ w: 7.5, c: '#6d28d9', lb: '7/14 或配子棋盘法算' }, { w: 6.5, c: '#64748b', lb: '♀1/4 AB × ♂1/7 AB!' }], note: '配子乘积分开列！' },
            ].map((row, rIdx) => {
              const y = 46 + rIdx * 38;
              let curX = 165;
              const unit = 20;
              return (
                <g key={row.title}>
                  <text x="18" y={y + 18} fill="#0f172a" fontSize="11" fontWeight="700">
                    {row.title}
                  </text>
                  {row.segs.map((sg, sIdx) => {
                    const width = sg.w * unit;
                    const rx = curX;
                    curX += width;
                    return (
                      <g key={sIdx}>
                        <rect x={rx} y={y + 2} width={width - 2} height="24" rx="4" fill={sg.c} fillOpacity="0.16" stroke={sg.c} strokeWidth="1.4" />
                        <text x={rx + (width - 2) / 2} y={y + 18} textAnchor="middle" fill={sg.c} fontSize="10" fontWeight="700">
                          {sg.lb}
                        </text>
                      </g>
                    );
                  })}
                  <text x="500" y={y + 18} fill="#475569" fontSize="10.5" fontWeight="600">
                    {row.note}
                  </text>
                </g>
              );
            })}
          </svg>
        </DiagramStage>
      )}

      {tab === 'linkage' && (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 245" className="w-full h-auto">
            <DiagramSvgDefs prefix="lnk" />
            <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />
            <text x="20" y="28" fill="#15803d" fontSize="12" fontWeight="700">
              连锁相位判定与测交结果（以水稻 4 号染色体 A/a 与 B/b 同侧 vs 异侧连锁为例）
            </text>

            {/* Phase 1: Coupling AB / ab */}
            <rect x="20" y="44" width="290" height="184" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
            <text x="165" y="64" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              相引相（AB 同链 / ab 同链）
            </text>
            {/* Sister chromatids */}
            <line x1="88" y1="82" x2="88" y2="170" stroke="#0e7490" strokeWidth="5" strokeLinecap="round" />
            <line x1="112" y1="82" x2="112" y2="170" stroke="#b45309" strokeWidth="5" strokeLinecap="round" />
            {/* Gene loci */}
            <circle cx="88" cy="102" r="5" fill="#ffffff" stroke="#0e7490" strokeWidth="2" />
            <text x="72" y="106" textAnchor="end" fill="#0e7490" fontSize="11" fontWeight="700">A</text>
            <circle cx="88" cy="146" r="5" fill="#ffffff" stroke="#0e7490" strokeWidth="2" />
            <text x="72" y="150" textAnchor="end" fill="#0e7490" fontSize="11" fontWeight="700">B</text>

            <circle cx="112" cy="102" r="5" fill="#ffffff" stroke="#b45309" strokeWidth="2" />
            <text x="128" y="106" fill="#b45309" fontSize="11" fontWeight="700">a</text>
            <circle cx="112" cy="146" r="5" fill="#ffffff" stroke="#b45309" strokeWidth="2" />
            <text x="128" y="150" fill="#b45309" fontSize="11" fontWeight="700">b</text>

            <text x="220" y="96" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">不互换自交 F₂：</text>
            <text x="220" y="114" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">A_B_ : aabb = 3 : 1</text>
            <text x="220" y="138" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">发生部分互换：</text>
            <text x="220" y="156" textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">AB = ab（两多）</text>
            <text x="220" y="174" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">Ab = aB（两少）</text>
            <text x="165" y="210" textAnchor="middle" fill="#475569" fontSize="10">
              重组率 = (Ab + aB) / 总配子数
            </text>

            {/* Phase 2: Repulsion Ab / aB */}
            <rect x="330" y="44" width="290" height="184" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
            <text x="475" y="64" textAnchor="middle" fill="#6d28d9" fontSize="11.5" fontWeight="700">
              相斥相（Ab 同链 / aB 同链）
            </text>
            <line x1="398" y1="82" x2="398" y2="170" stroke="#6d28d9" strokeWidth="5" strokeLinecap="round" />
            <line x1="422" y1="82" x2="422" y2="170" stroke="#15803d" strokeWidth="5" strokeLinecap="round" />
            <circle cx="398" cy="102" r="5" fill="#ffffff" stroke="#6d28d9" strokeWidth="2" />
            <text x="382" y="106" textAnchor="end" fill="#6d28d9" fontSize="11" fontWeight="700">A</text>
            <circle cx="398" cy="146" r="5" fill="#ffffff" stroke="#6d28d9" strokeWidth="2" />
            <text x="382" y="150" textAnchor="end" fill="#6d28d9" fontSize="11" fontWeight="700">b</text>

            <circle cx="422" cy="102" r="5" fill="#ffffff" stroke="#15803d" strokeWidth="2" />
            <text x="438" y="106" fill="#15803d" fontSize="11" fontWeight="700">a</text>
            <circle cx="422" cy="146" r="5" fill="#ffffff" stroke="#15803d" strokeWidth="2" />
            <text x="438" y="150" fill="#15803d" fontSize="11" fontWeight="700">B</text>

            <text x="530" y="96" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">不互换自交 F₂：</text>
            <text x="530" y="114" textAnchor="middle" fill="#6d28d9" fontSize="11" fontWeight="700">1 AAbb : 2 AaBb : 1 aaBB</text>
            <text x="530" y="138" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">（如 2025 四川 20 题）</text>
            <text x="530" y="156" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">若含 D/d 独立遗传：</text>
            <text x="530" y="174" textAnchor="middle" fill="#b45309" fontSize="10.5" fontWeight="700">直接按相斥配子算 1/2 概率</text>
            <text x="475" y="210" textAnchor="middle" fill="#475569" fontSize="10">
              “两多对两少”绝对值相等是对称互换铁证
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 3. 神经-体液-免疫复合调节：动作电位 + 电流表/突触剖析 + 负反馈环路
 * ============================================================================ */
export const BioNeuroHormoneDiagram: React.FC<{
  initialTab?: 'potential' | 'synapse' | 'axis';
}> = ({ initialTab = 'potential' }) => {
  const [tab, setTab] = useState<'potential' | 'synapse' | 'axis'>(initialTab);
  const [phase, setPhase] = useState<'rest' | 'depol' | 'repol' | 'pump'>('depol');
  const [stimSide, setStimSide] = useState<'left' | 'right'>('left');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="emerald"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'potential', label: '1. 动作电位曲线 + 离子通道开关' },
          { key: 'synapse', label: '2. 突触超微结构 + 电流表偏转方向' },
          { key: 'axis', label: '3. 下丘脑—垂体—靶腺负反馈 & 反射弧' },
        ]}
      />

      {tab === 'potential' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {([
              { k: 'rest', label: 'a 静息电位 (−70mV · K⁺外流)' },
              { k: 'depol', label: 'b 去极化至 +30mV (Na⁺内流)' },
              { k: 'repol', label: 'c 复极化恢复 (K⁺外流)' },
              { k: 'pump', label: 'd 钠钾泵复位 (主动运输耗 ATP)' },
            ] as const).map((p) => (
              <button
                key={p.k}
                type="button"
                onClick={() => setPhase(p.k)}
                className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  phase === p.k
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <SciText text={p.label} bold={false} />
              </button>
            ))}
          </div>

          <DiagramStage maxWidthClass="max-w-[760px]">
            <svg viewBox="0 0 640 245" className="w-full h-auto">
              <DiagramSvgDefs prefix="nrp" />
              <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />

              {/* Left: Action Potential Waveform */}
              <line x1="56" y1="24" x2="56" y2="210" stroke="#475569" strokeWidth="1.4" markerStart="url(#nrp-arr-slate)" />
              <line x1="56" y1="92" x2="340" y2="92" stroke="#cbd5e1" strokeDasharray="4 3" strokeWidth="1.2" />
              <text x="50" y="96" textAnchor="end" fill="#64748b" fontSize="10" fontWeight="700">0 mV</text>
              <line x1="56" y1="168" x2="340" y2="168" stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.2" />
              <text x="50" y="172" textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">−70</text>
              <text x="50" y="44" textAnchor="end" fill="#b45309" fontSize="10" fontWeight="700">+30</text>

              <polyline
                points="62,168 118,168 142,148 168,40 206,184 238,168 326,168"
                fill="none"
                stroke="#15803d"
                strokeWidth="2.8"
              />

              {/* Highlight marker */}
              {phase === 'rest' && <circle cx="92" cy="168" r="6" fill="#0e7490" />}
              {phase === 'depol' && <circle cx="155" cy="94" r="6" fill="#dc2626" />}
              {phase === 'repol' && <circle cx="187" cy="112" r="6" fill="#b45309" />}
              {phase === 'pump' && <circle cx="275" cy="168" r="6" fill="#6d28d9" />}

              <text x="168" y="28" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">
                <SciSvgText text="峰值 +30mV (内正外负)" />
              </text>
              <text x="206" y="202" textAnchor="middle" fill="#b45309" fontSize="10">超射负后电位</text>

              {/* Right: Phospholipid Membrane Channel Inspector */}
              <rect x="358" y="20" width="266" height="205" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
              <text x="491" y="42" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">
                膜外 (高 Na⁺) ⇅ 磷脂双分子层 ⇅ 膜内 (高 K⁺)
              </text>

              {/* Membrane bands */}
              <rect x="372" y="96" width="238" height="36" rx="4" fill="#fde68a" stroke="#d97706" strokeWidth="1.2" />
              <text x="491" y="118" textAnchor="middle" fill="#78350f" fontSize="10" fontWeight="700">细胞膜</text>

              {/* Channel proteins */}
              <rect x="404" y="88" width="26" height="52" rx="4" fill={phase === 'depol' ? '#fee2e2' : '#ffffff'} stroke="#dc2626" strokeWidth="1.6" />
              <text x="417" y="154" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="700"><SciSvgText text="Na⁺通道" /></text>

              <rect x="478" y="88" width="26" height="52" rx="4" fill={phase === 'rest' || phase === 'repol' ? '#ecfeff' : '#ffffff'} stroke="#0e7490" strokeWidth="1.6" />
              <text x="491" y="154" textAnchor="middle" fill="#0e7490" fontSize="9.5" fontWeight="700"><SciSvgText text="K⁺通道" /></text>

              <rect x="552" y="88" width="32" height="52" rx="4" fill={phase === 'pump' ? '#ede9fe' : '#ffffff'} stroke="#6d28d9" strokeWidth="1.6" />
              <text x="568" y="154" textAnchor="middle" fill="#6d28d9" fontSize="9.5" fontWeight="700">钠钾泵</text>

              {/* Dynamic Arrows */}
              {phase === 'depol' && (
                <line x1="417" y1="62" x2="417" y2="140" stroke="#dc2626" strokeWidth="2.4" markerEnd="url(#nrp-arr-red)" />
              )}
              {(phase === 'rest' || phase === 'repol') && (
                <line x1="491" y1="140" x2="491" y2="62" stroke="#0e7490" strokeWidth="2.4" markerEnd="url(#nrp-arr-cyan)" />
              )}
              {phase === 'pump' && (
                <>
                  <line x1="560" y1="140" x2="560" y2="62" stroke="#6d28d9" strokeWidth="2" markerEnd="url(#nrp-arr-violet)" />
                  <line x1="576" y1="62" x2="576" y2="140" stroke="#6d28d9" strokeWidth="2" markerEnd="url(#nrp-arr-violet)" />
                </>
              )}

              <text x="491" y="182" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">
                <SciSvgText
                  text={
                    phase === 'depol'
                      ? '协助扩散 (不耗能)：Na⁺ 顺浓度大量内流'
                      : phase === 'rest' || phase === 'repol'
                      ? '协助扩散 (不耗能)：K⁺ 顺浓度外流'
                      : '主动运输 (耗 ATP)：吸 2K⁺ 排 3Na⁺ 维持梯度'
                  }
                />
              </text>
              <text x="491" y="204" textAnchor="middle" fill="#475569" fontSize="10">
                <SciSvgText text="增加胞外 Na⁺ → 动作电位峰值升高；降胞外 K⁺ → 静息电位绝对值增大" />
              </text>
            </svg>
          </DiagramStage>
        </div>
      )}

      {tab === 'synapse' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">点击施加电刺激位置：</span>
            <button
              type="button"
              onClick={() => setStimSide('left')}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                stimSide === 'left'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              刺激突触前左侧 → 电流表偏转 2 次
            </button>
            <button
              type="button"
              onClick={() => setStimSide('right')}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                stimSide === 'right'
                  ? 'border-red-600 bg-red-50 text-red-900'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              刺激突触后右侧 → 电流表只偏转 1 次
            </button>
          </div>

          <DiagramStage maxWidthClass="max-w-[760px]">
            <svg viewBox="0 0 640 245" className="w-full h-auto">
              <DiagramSvgDefs prefix="syn" />
              <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />

              {/* Left: Two-electrode Galvanometer */}
              <rect x="16" y="16" width="308" height="212" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
              <text x="170" y="36" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">
                双电极电流表（跨突触）偏转规律
              </text>

              {/* Galvanometer */}
              <circle cx="170" cy="78" r="20" fill="#ffffff" stroke="#0e7490" strokeWidth="2" />
              <text x="170" y="83" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">G</text>
              <polyline points="150,78 96,78 96,128" fill="none" stroke="#334155" strokeWidth="1.6" />
              <polyline points="190,78 248,78 248,128" fill="none" stroke="#334155" strokeWidth="1.6" />
              <text x="90" y="122" textAnchor="end" fill="#0e7490" fontSize="11" fontWeight="700">a</text>
              <text x="255" y="122" fill="#0e7490" fontSize="11" fontWeight="700">b</text>

              {/* Axon + Synapse + Post-neuron */}
              <rect x="34" y="130" width="136" height="16" rx="6" fill="#bbf7d0" stroke="#15803d" strokeWidth="1.5" />
              <circle cx="176" cy="138" r="10" fill="#bbf7d0" stroke="#15803d" strokeWidth="1.5" />
              {/* Synaptic gap */}
              <path d="M 192,124 Q 186,138 192,152" fill="none" stroke="#dc2626" strokeWidth="2.2" />
              <rect x="194" y="130" width="114" height="16" rx="4" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.5" />

              {/* Stimulus bolt */}
              {stimSide === 'left' ? (
                <>
                  <text x="58" y="168" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">⚡ 刺激点</text>
                  <path d="M 66,138 L 288,138" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#syn-arr-red)" />
                  <text x="170" y="196" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">
                    先后传过 a 与 b ⇒ 指针发生 2 次方向相反偏转
                  </text>
                </>
              ) : (
                <>
                  <text x="282" y="168" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">⚡ 刺激点</text>
                  <path d="M 272,138 L 198,138" stroke="#dc2626" strokeWidth="2" markerEnd="url(#syn-arr-red)" />
                  <line x1="184" y1="126" x2="194" y2="150" stroke="#dc2626" strokeWidth="2.2" />
                  <text x="170" y="196" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">
                    突触单向阻断，兴奋无法逆传至 a ⇒ 只偏转 1 次
                  </text>
                </>
              )}
              <text x="170" y="216" textAnchor="middle" fill="#64748b" fontSize="10">
                单神经纤维上双向传导，神经元间只能轴突末梢 → 胞体/树突
              </text>

              {/* Right: Zoomed Synapse Cleft */}
              <rect x="338" y="16" width="288" height="212" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
              <text x="482" y="36" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">
                突触放大剖析：电信号 → 化学信号 → 电信号
              </text>

              {/* Presynaptic bulb */}
              <path d="M 380,54 L 380,82 Q 380,118 482,118 Q 584,118 584,82 L 584,54" fill="#ffffff" stroke="#15803d" strokeWidth="2" />
              <ellipse cx="422" cy="74" rx="18" ry="8" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
              <text x="422" y="77" textAnchor="middle" fill="#92400e" fontSize="8.5" fontWeight="700">线粒体</text>
              {/* Synaptic vesicles */}
              <circle cx="482" cy="80" r="10" fill="#bbf7d0" stroke="#15803d" strokeWidth="1.4" />
              <circle cx="516" cy="90" r="9" fill="#bbf7d0" stroke="#15803d" strokeWidth="1.4" />
              <text x="536" y="72" fill="#15803d" fontSize="9.5" fontWeight="700">突触小泡</text>
              <text x="536" y="84" fill="#0e7490" fontSize="9">(胞吐递质)</text>

              {/* Synaptic cleft */}
              <text x="482" y="136" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="700">
                突触间隙（组织液 · 扩散不耗能）
              </text>
              <circle cx="468" cy="126" r="2.5" fill="#dc2626" />
              <circle cx="484" cy="124" r="2.5" fill="#dc2626" />
              <circle cx="498" cy="127" r="2.5" fill="#dc2626" />

              {/* Postsynaptic membrane + receptors */}
              <path d="M 372,154 L 592,154 L 592,190 L 372,190 Z" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.8" />
              <rect x="448" y="148" width="16" height="10" rx="2" fill="#dc2626" />
              <rect x="502" y="148" width="16" height="10" rx="2" fill="#dc2626" />
              <text x="482" y="175" textAnchor="middle" fill="#1d4ed8" fontSize="10.5" fontWeight="700">
                <SciSvgText text="特异性受体 → 开 Na⁺ 兴奋 / Cl⁻ 抑制" />
              </text>
              <text x="482" y="212" textAnchor="middle" fill="#475569" fontSize="10">
                递质作用后立即被酶降解或回收，防持续兴奋
              </text>
            </svg>
          </DiagramStage>
        </div>
      )}

      {tab === 'axis' && (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 245" className="w-full h-auto">
            <DiagramSvgDefs prefix="ax" />
            <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />

            {/* Left: Cold Reflex Arc */}
            <rect x="14" y="16" width="290" height="214" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
            <text x="159" y="36" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              寒冷刺激完整反射弧（泸州/四川高频大题）
            </text>
            {[
              { lb: '冷觉感受器 (皮肤等)', y: 50, c: '#0e7490' },
              { lb: '传入神经 (有神经节)', y: 84, c: '#15803d' },
              { lb: '下丘脑体温调节中枢', y: 118, c: '#1d4ed8' },
              { lb: '传出神经', y: 152, c: '#b45309' },
              { lb: '效应器 (骨骼肌战栗/毛细血管收缩)', y: 186, c: '#dc2626' },
            ].map((node, idx, arr) => (
              <g key={node.lb}>
                <rect x="34" y={node.y} width="250" height="24" rx="6" fill="#ffffff" stroke={node.c} strokeWidth="1.5" />
                <text x="159" y={node.y + 16} textAnchor="middle" fill={node.c} fontSize="10.5" fontWeight="700">
                  {node.lb}
                </text>
                {idx < arr.length - 1 && (
                  <line x1="159" y1={node.y + 24} x2="159" y2={node.y + 34} stroke="#475569" strokeWidth="1.5" markerEnd="url(#ax-arr-slate)" />
                )}
              </g>
            ))}

            {/* Right: Hierarchical & Negative Feedback Loop */}
            <rect x="320" y="16" width="306" height="214" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
            <text x="473" y="36" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">
              分级调节与负反馈闭环（避免激素无限升高）
            </text>

            <rect x="366" y="50" width="160" height="32" rx="7" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.6" />
            <text x="446" y="70" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">下丘脑（分泌 TRH）</text>

            <line x1="446" y1="82" x2="446" y2="106" stroke="#15803d" strokeWidth="2" markerEnd="url(#ax-arr-emerald)" />
            <text x="454" y="98" fill="#15803d" fontSize="10" fontWeight="700">(+) 促进</text>

            <rect x="366" y="108" width="160" height="32" rx="7" fill="#ffffff" stroke="#0e7490" strokeWidth="1.6" />
            <text x="446" y="128" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">垂体（分泌 TSH）</text>

            <line x1="446" y1="140" x2="446" y2="164" stroke="#15803d" strokeWidth="2" markerEnd="url(#ax-arr-emerald)" />
            <text x="454" y="156" fill="#15803d" fontSize="10" fontWeight="700">(+) 促进</text>

            <rect x="344" y="166" width="204" height="46" rx="7" fill="#ffffff" stroke="#b45309" strokeWidth="1.8" />
            <text x="446" y="185" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700">甲状腺 → 甲状腺激素</text>
            <text x="446" y="202" textAnchor="middle" fill="#475569" fontSize="10">提高神经兴奋性 + 加速代谢产热</text>

            {/* Negative feedback dashed lines */}
            <path d="M 548,186 L 598,186 L 598,124 L 530,124" fill="none" stroke="#dc2626" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#ax-arr-red)" />
            <path d="M 598,124 L 598,66 L 530,66" fill="none" stroke="#dc2626" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#ax-arr-red)" />
            <text x="606" y="128" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700" transform="rotate(-90 606 128)">
              (−) 负反馈抑制
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 4. 体液免疫 + 细胞免疫双通路协同 & 二次免疫/CAR-T 示意图
 * ============================================================================ */
export const BioImmuneDiagram: React.FC = () => {
  const [tab, setTab] = useState<'dual' | 'memory'>('dual');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="emerald"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'dual', label: '1. 体液免疫 & 细胞免疫双通路协同图' },
          { key: 'memory', label: '2. 二次免疫抗体滴度 & CAR-T 靶向机制' },
        ]}
      />

      {tab === 'dual' ? (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 275" className="w-full h-auto">
            <DiagramSvgDefs prefix="imm" />
            <rect x="0" y="0" width="640" height="275" rx="10" fill="#ffffff" />

            {/* Top Center: Pathogen & APC & Helper T */}
            <rect x="20" y="20" width="110" height="44" rx="8" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.6" />
            <text x="75" y="40" textAnchor="middle" fill="#dc2626" fontSize="11.5" fontWeight="700">抗原 / 病原体</text>
            <text x="75" y="55" textAnchor="middle" fill="#7f1d1d" fontSize="9.5">(病毒 / 细菌蛋白A)</text>

            <path d="M 130,42 L 166,42" stroke="#475569" strokeWidth="1.8" markerEnd="url(#imm-arr-slate)" />
            <rect x="170" y="16" width="136" height="52" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="1.6" />
            <text x="238" y="37" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700">APC 抗原呈递细胞</text>
            <text x="238" y="54" textAnchor="middle" fill="#78350f" fontSize="9.5">吞噬处理 · 溶酶体酶解呈递</text>

            <path d="M 306,42 L 344,42" stroke="#b45309" strokeWidth="1.8" markerEnd="url(#imm-arr-amber)" />
            <rect x="348" y="16" width="144" height="52" rx="8" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.8" />
            <text x="420" y="37" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">辅助性 T 细胞</text>
            <text x="420" y="54" textAnchor="middle" fill="#166534" fontSize="10" fontWeight="600">分裂分化 + 分泌细胞因子</text>

            {/* Cytokine branches down left (Humoral) and right (Cellular) */}
            <path d="M 380,68 L 220,104" stroke="#15803d" strokeWidth="1.8" strokeDasharray="4 2" markerEnd="url(#imm-arr-emerald)" />
            <text x="275" y="88" fill="#15803d" fontSize="10" fontWeight="700">细胞因子刺激 B</text>
            <path d="M 460,68 L 490,104" stroke="#0e7490" strokeWidth="1.8" strokeDasharray="4 2" markerEnd="url(#imm-arr-cyan)" />
            <text x="502" y="88" fill="#0e7490" fontSize="10" fontWeight="700">加速 T 细胞活化</text>

            {/* Left Column: Humoral Immunity */}
            <rect x="20" y="106" width="296" height="152" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
            <text x="168" y="126" textAnchor="middle" fill="#15803d" fontSize="12" fontWeight="700">
              体液免疫（清除内环境游离抗原）
            </text>
            <rect x="34" y="138" width="96" height="44" rx="7" fill="#ffffff" stroke="#15803d" strokeWidth="1.5" />
            <text x="82" y="157" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700">B 细胞</text>
            <text x="82" y="173" textAnchor="middle" fill="#475569" fontSize="9.5">需双信号激活</text>

            <path d="M 130,152 L 158,144" stroke="#15803d" strokeWidth="1.6" markerEnd="url(#imm-arr-emerald)" />
            <path d="M 130,168 L 158,186" stroke="#15803d" strokeWidth="1.6" markerEnd="url(#imm-arr-emerald)" />

            <rect x="162" y="134" width="138" height="30" rx="6" fill="#ffffff" stroke="#059669" strokeWidth="1.4" />
            <text x="231" y="153" textAnchor="middle" fill="#065f46" fontSize="10.5" fontWeight="700">记忆 B 细胞（持久记忆）</text>

            <rect x="162" y="174" width="138" height="42" rx="6" fill="#ffffff" stroke="#15803d" strokeWidth="1.6" />
            <text x="231" y="191" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">浆细胞 → 分泌抗体</text>
            <text x="231" y="207" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="600">唯一无抗原识别能力!</text>

            <text x="168" y="242" textAnchor="middle" fill="#334155" fontSize="10">
              抗体与抗原特异性结合 → 抑制增殖 / 形成沉淀被吞噬
            </text>

            {/* Right Column: Cellular Immunity */}
            <rect x="330" y="106" width="294" height="152" rx="10" fill="#ecfeff" stroke="#a5f3fc" strokeWidth="1.4" />
            <text x="477" y="126" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">
              细胞免疫（清除被感染的靶细胞/癌细胞）
            </text>

            <rect x="344" y="138" width="110" height="44" rx="7" fill="#ffffff" stroke="#0e7490" strokeWidth="1.5" />
            <text x="399" y="157" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">细胞毒性 T 细胞</text>
            <text x="399" y="173" textAnchor="middle" fill="#475569" fontSize="9.5">识别靶细胞膜表面</text>

            <path d="M 454,160 L 484,160" stroke="#0e7490" strokeWidth="1.8" markerEnd="url(#imm-arr-cyan)" />

            <rect x="488" y="138" width="122" height="44" rx="7" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
            <text x="549" y="157" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">新细胞毒性 T 细胞</text>
            <text x="549" y="173" textAnchor="middle" fill="#991b1b" fontSize="9.5">裂解靶细胞 (细胞凋亡)</text>

            <rect x="344" y="196" width="266" height="48" rx="6" fill="#ffffff" stroke="#cbd5e1" />
            <text x="477" y="215" textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">
              靶细胞裂解释放胞内病原体 → 交回左路抗体彻底清除
            </text>
            <text x="477" y="233" textAnchor="middle" fill="#b45309" fontSize="10">
              细胞毒性 T 细胞也能在二次免疫中迅速由记忆 T 增殖产生
            </text>
          </svg>
        </DiagramStage>
      ) : (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 240" className="w-full h-auto">
            <DiagramSvgDefs prefix="im2" />
            <rect x="0" y="0" width="640" height="240" rx="10" fill="#ffffff" />

            {/* Left: Primary vs Secondary Response */}
            <line x1="56" y1="26" x2="56" y2="195" stroke="#475569" strokeWidth="1.4" markerStart="url(#im2-arr-slate)" />
            <line x1="56" y1="195" x2="345" y2="195" stroke="#475569" strokeWidth="1.4" markerEnd="url(#im2-arr-slate)" />
            <text x="52" y="22" fill="#334155" fontSize="10.5" fontWeight="700">抗体浓度</text>
            <text x="340" y="212" textAnchor="end" fill="#334155" fontSize="10.5" fontWeight="700">时间</text>

            <polyline points="62,193 90,192 118,142 152,188 188,191" fill="none" stroke="#0e7490" strokeWidth="2.4" />
            <polyline points="188,191 200,190 222,36 258,108 320,174" fill="none" stroke="#15803d" strokeWidth="2.8" />

            <text x="80" y="212" fill="#0e7490" fontSize="10" fontWeight="700">↑ 初次免疫</text>
            <text x="195" y="212" fill="#15803d" fontSize="10" fontWeight="700">↑ 二次同种抗原入侵</text>
            <text x="118" y="132" textAnchor="middle" fill="#0e7490" fontSize="10" fontWeight="700">慢 · 弱 · 短</text>
            <text x="260" y="54" fill="#15803d" fontSize="11" fontWeight="700">更快 · 更强 · 更持久</text>
            <text x="260" y="72" fill="#475569" fontSize="9.5">记忆 B 细胞迅速分化大量浆细胞</text>

            {/* Right: CAR-T Mechanism (2025 Sichuan b25-11) */}
            <rect x="364" y="20" width="260" height="198" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
            <text x="494" y="40" textAnchor="middle" fill="#6d28d9" fontSize="11.5" fontWeight="700">
              CAR-T 细胞靶向疗法示意图（2025四川）
            </text>
            <circle cx="432" cy="112" r="34" fill="#ede9fe" stroke="#6d28d9" strokeWidth="2" />
            <text x="432" y="110" textAnchor="middle" fill="#5b21b6" fontSize="10.5" fontWeight="700">CD19</text>
            <text x="432" y="124" textAnchor="middle" fill="#5b21b6" fontSize="10" fontWeight="700">CAR-T 细胞</text>
            {/* Receptor */}
            <path d="M 466,112 L 492,112 M 492,102 L 492,122" stroke="#6d28d9" strokeWidth="3" />

            <circle cx="556" cy="112" r="32" fill="#fee2e2" stroke="#dc2626" strokeWidth="2" />
            <text x="556" y="109" textAnchor="middle" fill="#991b1b" fontSize="10.5" fontWeight="700">B 细胞</text>
            <text x="556" y="124" textAnchor="middle" fill="#b91c1c" fontSize="9.5">(含 CD19 抗原)</text>
            <circle cx="523" cy="112" r="5" fill="#dc2626" />

            <text x="494" y="174" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">
              缺点警醒：正常 B 细胞也有 CD19 → 误伤正常 B!
            </text>
            <text x="494" y="194" textAnchor="middle" fill="#475569" fontSize="10">
              不会直接分泌抗体，靠直接接触裂解靶细胞
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 5. 基因工程：PCR 3轮循环 + 引物 5′ 端修饰双酶切定向克隆
 * ============================================================================ */
export const BioGeneEngineeringDiagram: React.FC<{
  initialTab?: 'pcr' | 'ligation';
}> = ({ initialTab = 'pcr' }) => {
  const [tab, setTab] = useState<'pcr' | 'ligation'>(initialTab);

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="emerald"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'pcr', label: '1. PCR 三步循环 & 引物 5′ 加酶切位点' },
          { key: 'ligation', label: '2. 双酶切防自身环化 & 定向插入原理' },
        ]}
      />

      {tab === 'pcr' ? (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 265" className="w-full h-auto">
            <DiagramSvgDefs prefix="pcr" />
            <rect x="0" y="0" width="640" height="265" rx="10" fill="#ffffff" />
            <text x="20" y="26" fill="#15803d" fontSize="12" fontWeight="700">
              PCR 引物设计铁律：DNA 聚合酶只能从引物 3′ 端延伸，故限制酶位点必须加在引物 5′ 端！
            </text>

            {/* Template top strand 5' -> 3' */}
            <rect x="20" y="42" width="600" height="122" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="34" y="66" fill="#1d4ed8" fontSize="11" fontWeight="700">5′</text>
            <line x1="54" y1="62" x2="582" y2="62" stroke="#1d4ed8" strokeWidth="3" />
            <text x="590" y="66" fill="#1d4ed8" fontSize="11" fontWeight="700">3′ (母链①)</text>

            {/* Target gene region */}
            <rect x="190" y="54" width="260" height="62" rx="4" fill="#15803d" fillOpacity="0.06" stroke="#15803d" strokeDasharray="4 3" />
            <text x="320" y="88" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">目的基因核心编码区</text>

            {/* Reverse primer annealing to top strand (5'->3' right to left) */}
            <rect x="406" y="68" width="44" height="11" rx="2" fill="#0e7490" />
            <rect x="450" y="68" width="38" height="11" rx="2" fill="#dc2626" />
            <text x="488" y="82" fill="#dc2626" fontSize="9.5" fontWeight="700">← 5′含酶切位点(不配对)</text>
            <path d="M 404,74 L 340,74" stroke="#0e7490" strokeWidth="2.2" markerEnd="url(#pcr-arr-cyan)" />
            <text x="364" y="69" fill="#0e7490" fontSize="9.5" fontWeight="700">3′-OH延伸</text>

            {/* Forward primer annealing to bottom strand (5'->3' left to right) */}
            <rect x="152" y="96" width="38" height="11" rx="2" fill="#dc2626" />
            <rect x="190" y="96" width="44" height="11" rx="2" fill="#b45309" />
            <text x="148" y="104" textAnchor="end" fill="#dc2626" fontSize="9.5" fontWeight="700">5′酶切位点 →</text>
            <path d="M 236,102 L 300,102" stroke="#b45309" strokeWidth="2.2" markerEnd="url(#pcr-arr-amber)" />
            <text x="275" y="114" fill="#b45309" fontSize="9.5" fontWeight="700">3′-OH延伸</text>

            {/* Template bottom strand 3' -> 5' */}
            <text x="34" y="122" fill="#6d28d9" fontSize="11" fontWeight="700">3′</text>
            <line x1="54" y1="118" x2="582" y2="118" stroke="#6d28d9" strokeWidth="3" />
            <text x="590" y="122" fill="#6d28d9" fontSize="11" fontWeight="700">5′ (母链②)</text>

            <text x="320" y="150" textAnchor="middle" fill="#334155" fontSize="10.5" fontWeight="600">
              若误将酶切位点加在 3′ 端 → 与模板无法碱基互补配对 → Taq DNA 聚合酶无法从 3′ 延伸!
            </text>

            {/* Bottom row: 3 Temp steps + cycle formula */}
            <rect x="20" y="176" width="184" height="72" rx="8" fill="#fef2f2" stroke="#fca5a5" />
            <text x="112" y="196" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">① 高温变性 (90℃+)</text>
            <text x="112" y="216" textAnchor="middle" fill="#475569" fontSize="10">双链氢键断裂解旋成单链</text>
            <text x="112" y="234" textAnchor="middle" fill="#475569" fontSize="10">（不需解旋酶！）</text>

            <rect x="228" y="176" width="184" height="72" rx="8" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="320" y="196" textAnchor="middle" fill="#0e7490" fontSize="11" fontWeight="700">② 低温复性/退火 (~55℃)</text>
            <text x="320" y="216" textAnchor="middle" fill="#475569" fontSize="10">两种引物按碱基互补结合</text>
            <text x="320" y="234" textAnchor="middle" fill="#475569" fontSize="10">（防引物自身互补成发夹）</text>

            <rect x="436" y="176" width="184" height="72" rx="8" fill="#f0fdf4" stroke="#86efac" />
            <text x="528" y="196" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">③ 中温延伸 (~72℃)</text>
            <text x="528" y="216" textAnchor="middle" fill="#475569" fontSize="10">耐高温 Taq 酶以 dNTP 合成</text>
            <text x="528" y="234" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="700">
              <SciSvgText text="第 3 轮首次得 2 个等长片段; 消耗 2^{n+1}−2 引物" />
            </text>
          </svg>
        </DiagramStage>
      ) : (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 245" className="w-full h-auto">
            <DiagramSvgDefs prefix="lig" />
            <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />

            {/* Left: Single enzyme pitfall */}
            <rect x="16" y="16" width="276" height="212" rx="10" fill="#fef2f2" stroke="#fca5a5" strokeWidth="1.4" />
            <text x="154" y="36" textAnchor="middle" fill="#dc2626" fontSize="11.5" fontWeight="700">
              单酶切缺陷：相同黏性末端导致 3 种乱接
            </text>
            <circle cx="96" cy="112" r="46" fill="#ffffff" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="115 24" />
            <text x="96" y="110" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">质粒载体</text>
            <text x="96" y="125" textAnchor="middle" fill="#dc2626" fontSize="9.5">两端末端完全相同</text>
            <rect x="172" y="96" width="96" height="28" rx="6" fill="#ffffff" stroke="#b45309" strokeWidth="1.8" />
            <text x="220" y="114" textAnchor="middle" fill="#b45309" fontSize="10.5" fontWeight="700">目的基因</text>
            <text x="154" y="182" textAnchor="middle" fill="#991b1b" fontSize="10.5" fontWeight="700">
              ① 质粒自身环化  ② 目的基因自连
            </text>
            <text x="154" y="202" textAnchor="middle" fill="#991b1b" fontSize="10.5" fontWeight="700">
              ③ 目的基因反向插入（启动子读反无法表达!）
            </text>

            {/* Right: Double enzyme directional cloning */}
            <rect x="308" y="16" width="316" height="212" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
            <text x="466" y="36" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">
              双酶切优势（如 EcoRI + BamHI）：唯一方向定向连接
            </text>

            {/* Plasmid vector with two colored ends */}
            <circle cx="404" cy="112" r="48" fill="#ffffff" stroke="#15803d" strokeWidth="2.4" strokeDasharray="240 60" />
            <text x="404" y="106" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">表达载体</text>
            <text x="404" y="122" textAnchor="middle" fill="#0e7490" fontSize="9.5" fontWeight="700"><SciSvgText text="启动子 + 标记基因" /></text>
            <circle cx="442" cy="82" r="5.5" fill="#1d4ed8" />
            <text x="454" y="78" fill="#1d4ed8" fontSize="9.5" fontWeight="700">EcoRI 端</text>
            <rect x="436" y="138" width="11" height="11" fill="#b45309" />
            <text x="454" y="148" fill="#b45309" fontSize="9.5" fontWeight="700">BamHI 端</text>

            {/* Target gene matching ends */}
            <rect x="524" y="88" width="84" height="44" rx="6" fill="#ffffff" stroke="#15803d" strokeWidth="1.6" />
            <circle cx="524" cy="96" r="5" fill="#1d4ed8" />
            <rect x="519" y="118" width="10" height="10" fill="#b45309" />
            <text x="568" y="114" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">目的基因</text>

            <text x="466" y="182" textAnchor="middle" fill="#065f46" fontSize="10.5" fontWeight="700">
              必须用 DNA 连接酶催化磷酸二酯键重新拼接（绝非省去连接酶）
            </text>
            <text x="466" y="202" textAnchor="middle" fill="#b45309" fontSize="10">
              防雷：若选 BamHI + BglII 同尾酶 → 产生相同 GATC 末端会失去定向性!
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 6. 细胞周期与减数分裂同步曲线 + 分裂期行为图
 * ============================================================================ */
export const BioCellDivDiagram: React.FC = () => {
  const [mode, setMode] = useState<'meiosis' | 'mitosis'>('meiosis');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="emerald"
        active={mode}
        onChange={(k) => setMode(k as typeof mode)}
        tabs={[
          { key: 'meiosis', label: '减数分裂：核 DNA vs 染色体双曲线对比' },
          { key: 'mitosis', label: '有丝分裂：间期复制与后期着丝粒分裂' },
        ]}
      />

      <DiagramStage maxWidthClass="max-w-[760px]">
        <svg viewBox="0 0 640 245" className="w-full h-auto">
          <DiagramSvgDefs prefix="cdv" />
          <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />
          <rect x="54" y="24" width="366" height="176" fill="url(#cdv-grid)" />

          {/* Axes */}
          <line x1="54" y1="22" x2="54" y2="202" stroke="#475569" strokeWidth="1.5" markerStart="url(#cdv-arr-slate)" />
          <line x1="54" y1="202" x2="430" y2="202" stroke="#475569" strokeWidth="1.5" markerEnd="url(#cdv-arr-slate)" />
          <text x="46" y="42" textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">4n</text>
          <text x="46" y="102" textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">2n</text>
          <text x="46" y="156" textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">n</text>

          {mode === 'meiosis' ? (
            <>
              {/* Nuclear DNA: 2n -> 4n -> 2n -> n */}
              <polyline
                points="62,100 105,100 142,40 232,40 232,100 322,100 322,154 404,154"
                fill="none"
                stroke="#15803d"
                strokeWidth="2.8"
              />
              {/* Chromosome count: 2n -> n -> 2n -> n */}
              <polyline
                points="62,106 232,106 232,158 292,158 292,106 322,106 322,158 404,158"
                fill="none"
                stroke="#b45309"
                strokeWidth="2.2"
                strokeDasharray="6 3"
              />

              {/* Key annotations */}
              <text x="122" y="64" fill="#15803d" fontSize="10" fontWeight="700">间期 DNA 复制(斜线)</text>
              <line x1="232" y1="26" x2="232" y2="202" stroke="#cbd5e1" strokeDasharray="3 3" />
              <text x="232" y="218" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">减Ⅰ末减半</text>
              <line x1="292" y1="26" x2="292" y2="202" stroke="#cbd5e1" strokeDasharray="3 3" />
              <text x="292" y="218" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="700">减Ⅱ后陡增</text>
              <line x1="322" y1="26" x2="322" y2="202" stroke="#cbd5e1" strokeDasharray="3 3" />
              <text x="356" y="218" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="700">减Ⅱ末减半</text>
            </>
          ) : (
            <>
              {/* Mitosis Nuclear DNA: 2n -> 4n -> 2n */}
              <polyline
                points="62,100 116,100 158,40 330,40 330,100 404,100"
                fill="none"
                stroke="#15803d"
                strokeWidth="2.8"
              />
              {/* Mitosis Chromosome: 2n -> 4n (anaphase) -> 2n */}
              <polyline
                points="62,106 266,106 266,44 330,44 330,106 404,106"
                fill="none"
                stroke="#b45309"
                strokeWidth="2.2"
                strokeDasharray="6 3"
              />
              <line x1="266" y1="26" x2="266" y2="202" stroke="#cbd5e1" strokeDasharray="3 3" />
              <text x="266" y="218" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="700">有丝后着丝粒分裂</text>
              <line x1="330" y1="26" x2="330" y2="202" stroke="#cbd5e1" strokeDasharray="3 3" />
              <text x="348" y="218" textAnchor="middle" fill="#15803d" fontSize="10" fontWeight="700">末期均分 2n</text>
            </>
          )}

          {/* Legend & Rule Box */}
          <rect x="444" y="24" width="182" height="196" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
          <line x1="458" y1="46" x2="486" y2="46" stroke="#15803d" strokeWidth="2.8" />
          <text x="494" y="50" fill="#15803d" fontSize="11" fontWeight="700">核 DNA 总量</text>
          <line x1="458" y1="70" x2="486" y2="70" stroke="#b45309" strokeWidth="2.2" strokeDasharray="5 3" />
          <text x="494" y="74" fill="#b45309" fontSize="11" fontWeight="700">染色体数目</text>

          <text x="456" y="104" fill="#0f172a" fontSize="10.5" fontWeight="700">三步判图必杀技：</text>
          <text x="456" y="124" fill="#334155" fontSize="10">1. 先看斜线加倍 → 间期复制</text>
          <text x="456" y="144" fill="#334155" fontSize="10">2. 陡增 1 倍 → 着丝粒分裂</text>
          <text x="456" y="164" fill="#dc2626" fontSize="10" fontWeight="600">（无同源染色体陡增=减Ⅱ后）</text>
          <text x="456" y="186" fill="#0e7490" fontSize="10" fontWeight="600">3. 每条染色体 DNA 1→2→1</text>
          <text x="456" y="204" fill="#0e7490" fontSize="10">降半只发生在后期着丝粒分裂!</text>
        </svg>
      </DiagramStage>
    </div>
  );
};

/* ============================================================================
 * 7. 其余高频生物专题清晰流程与结构图（取代纯文字盒占位）
 * ============================================================================ */
export const BioTopicDiagram: React.FC<{ kind: string }> = ({ kind }) => {
  switch (kind) {
    case 'organelle':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="org" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />
            <text x="20" y="28" fill="#15803d" fontSize="12" fontWeight="700">
              <SciSvgText text="分泌蛋白合成流水线 + ³H-亮氨酸同位素脉冲追踪时间顺序" />
            </text>
            {[
              { x: 24, t: '① 核糖体', s: '无膜 · 脱水缩合肽链', c: '#0e7490' },
              { x: 174, t: '② 粗面内质网', s: '折叠加工 + 囊泡出芽', c: '#15803d' },
              { x: 324, t: '③ 高尔基体', s: '膜面积先增后减再恢复', c: '#b45309' },
              { x: 474, t: '④ 细胞膜胞吐', s: '膜面积增大 · 线粒体供能', c: '#6d28d9' },
            ].map((b, idx) => (
              <g key={b.t}>
                <rect x={b.x} y="46" width="136" height="62" rx="8" fill="#f8fafc" stroke={b.c} strokeWidth="1.6" />
                <text x={b.x + 68} y="70" textAnchor="middle" fill={b.c} fontSize="11.5" fontWeight="700">{b.t}</text>
                <text x={b.x + 68} y="92" textAnchor="middle" fill="#475569" fontSize="9.5">{b.s}</text>
                {idx < 3 && (
                  <line x1={b.x + 136} y1="77" x2={b.x + 150} y2="77" stroke="#475569" strokeWidth="1.8" markerEnd="url(#org-arr-slate)" />
                )}
              </g>
            ))}

            {/* Membrane area change summary */}
            <rect x="24" y="128" width="586" height="84" rx="8" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.3" />
            <text x="38" y="152" fill="#15803d" fontSize="11" fontWeight="700">
              膜面积变化对比：内质网膜面积 净减小 ↓  |  高尔基体膜面积 几乎不变 ↔  |  细胞膜面积 净增大 ↑
            </text>
            <text x="38" y="176" fill="#0f172a" fontSize="10.5">
              • 双层膜：线粒体、叶绿体、核膜（核孔有选择性）；无膜结构：核糖体 + 中心体
            </text>
            <text x="38" y="198" fill="#b45309" fontSize="10.5" fontWeight="600">
              • 植物体液调节渗水看液泡；原核细胞仅有唯一细胞器：核糖体
            </text>
          </svg>
        </DiagramStage>
      );

    case 'membrane':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="mem" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />
            <text x="20" y="26" fill="#15803d" fontSize="12" fontWeight="700">
              物质跨膜运输方式全景对比（顺浓度被动运输 vs 逆浓度主动耗能）
            </text>
            <rect x="20" y="88" width="600" height="44" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
            <text x="320" y="114" textAnchor="middle" fill="#92400e" fontSize="10.5" fontWeight="700">
              磷脂双分子层（流动性 + 选择透过性 · 温度与缺氧均影响膜运输速率）
            </text>

            {/* 1. Simple Diffusion */}
            <rect x="44" y="42" width="120" height="32" rx="6" fill="#ecfeff" stroke="#0e7490" />
            <text x="104" y="62" textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">自由扩散 (O₂/CO₂)</text>
            <line x1="104" y1="74" x2="104" y2="152" stroke="#0e7490" strokeWidth="2.2" markerEnd="url(#mem-arr-cyan)" />
            <text x="104" y="172" textAnchor="middle" fill="#475569" fontSize="10">高→低 · 无蛋白不耗能</text>

            {/* 2. Facilitated Diffusion */}
            <rect x="196" y="42" width="132" height="32" rx="6" fill="#f0fdf4" stroke="#15803d" />
            <text x="262" y="62" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">协助扩散 (Na⁺/K⁺/水通道)</text>
            <rect x="248" y="82" width="28" height="56" rx="4" fill="#ffffff" stroke="#15803d" strokeWidth="1.8" />
            <line x1="262" y1="74" x2="262" y2="152" stroke="#15803d" strokeWidth="2.2" markerEnd="url(#mem-arr-emerald)" />
            <text x="262" y="172" textAnchor="middle" fill="#475569" fontSize="10">高→低 · 需转运蛋白不耗能</text>

            {/* 3. Active Transport */}
            <rect x="356" y="42" width="132" height="32" rx="6" fill="#fef2f2" stroke="#dc2626" />
            <text x="422" y="62" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">主动运输 (逆浓度梯度)</text>
            <rect x="408" y="82" width="28" height="56" rx="4" fill="#ffffff" stroke="#dc2626" strokeWidth="1.8" />
            <line x1="422" y1="152" x2="422" y2="74" stroke="#dc2626" strokeWidth="2.2" markerEnd="url(#mem-arr-red)" />
            <text x="422" y="172" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">低→高 · 载体 + 耗 ATP</text>

            {/* 4. Endocytosis / Exocytosis */}
            <rect x="510" y="42" width="102" height="32" rx="6" fill="#ede9fe" stroke="#6d28d9" />
            <text x="561" y="62" textAnchor="middle" fill="#6d28d9" fontSize="10.5" fontWeight="700">胞吞 / 胞吐</text>
            <path d="M 561,148 Q 542,110 561,76" fill="none" stroke="#6d28d9" strokeWidth="2.2" strokeDasharray="3 2" markerEnd="url(#mem-arr-violet)" />
            <text x="561" y="172" textAnchor="middle" fill="#6d28d9" fontSize="10" fontWeight="600">耗 ATP + 膜蛋白识别</text>

            <text x="320" y="206" textAnchor="middle" fill="#334155" fontSize="10.5" fontWeight="600">
              考场防雷：通道蛋白不与被转运物结合，载体蛋白每次转运构象改变！胞吞胞吐同样消耗 ATP!
            </text>
          </svg>
        </DiagramStage>
      );

    case 'enzyme':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="enz" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />

            {/* Left: Activation Energy Curve */}
            <rect x="16" y="16" width="298" height="198" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="165" y="36" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">
              酶降低反应活化能原理（不改平衡点与 ΔH）
            </text>
            <line x1="48" y1="48" x2="48" y2="188" stroke="#475569" strokeWidth="1.4" markerStart="url(#enz-arr-slate)" />
            <line x1="48" y1="188" x2="296" y2="188" stroke="#475569" strokeWidth="1.4" markerEnd="url(#enz-arr-slate)" />
            <path d="M 60,126 Q 130,36 196,112 T 274,160" fill="none" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="5 3" />
            <path d="M 60,126 Q 130,82 196,126 T 274,160" fill="none" stroke="#15803d" strokeWidth="2.6" />
            <line x1="128" y1="74" x2="128" y2="97" stroke="#0e7490" strokeWidth="2" markerStart="url(#enz-arr-cyan)" markerEnd="url(#enz-arr-cyan)" />
            <text x="142" y="72" fill="#dc2626" fontSize="10" fontWeight="700">无酶活化能高</text>
            <text x="146" y="102" fill="#0e7490" fontSize="10" fontWeight="700">酶降低的活化能</text>
            <text x="172" y="204" textAnchor="middle" fill="#475569" fontSize="10">终产物总能量相同 → 不改变化学平衡</text>

            {/* Right: Temp / pH curve + ATP coupling */}
            <rect x="330" y="16" width="294" height="198" rx="10" fill="#f0fdf4" stroke="#86efac" />
            <text x="477" y="36" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              温度 / pH 曲线 &amp; ATP 高能磷酸键
            </text>
            <path d="M 358,132 Q 408,52 448,132" fill="none" stroke="#b45309" strokeWidth="2.2" />
            <text x="366" y="146" fill="#0e7490" fontSize="9.5" fontWeight="700">低温抑制(可恢复)</text>
            <text x="454" y="146" fill="#dc2626" fontSize="9.5" fontWeight="700">高温/过酸碱失活</text>

            <rect x="346" y="156" width="262" height="46" rx="6" fill="#ffffff" stroke="#15803d" />
            <text x="477" y="175" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">
              A—P ~ P ~ P ：腺苷 + 2 个高能磷酸键
            </text>
            <text x="477" y="193" textAnchor="middle" fill="#475569" fontSize="9.5">
              末端 ~ 断供能；脱 2 分子磷酸生成 AMP 参与 RNA 合成
            </text>
          </svg>
        </DiagramStage>
      );

    case 'dna':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="dna" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />
            <text x="20" y="26" fill="#15803d" fontSize="12" fontWeight="700">
              中心法则全链条（DNA 半保留复制 → 转录 → 核糖体沿 mRNA 5′→3′ 翻译）
            </text>

            {/* Replication -> Transcription -> Translation */}
            <rect x="24" y="48" width="160" height="74" rx="8" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.6" />
            <text x="104" y="70" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">DNA 半保留复制</text>
            <text x="104" y="88" textAnchor="middle" fill="#334155" fontSize="9.5">解旋酶 + DNA 聚合酶</text>
            <text x="104" y="106" textAnchor="middle" fill="#b45309" fontSize="9.5" fontWeight="700">子链严格 5′→3′ 延伸</text>

            <path d="M 184,85 L 222,85" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#dna-arr-blue)" />
            <text x="203" y="76" textAnchor="middle" fill="#1d4ed8" fontSize="9.5" fontWeight="700">转录</text>

            <rect x="226" y="48" width="170" height="74" rx="8" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.6" />
            <text x="311" y="70" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">mRNA 单链（A-U）</text>
            <text x="311" y="88" textAnchor="middle" fill="#334155" fontSize="9.5">RNA 聚合酶自带解旋</text>
            <text x="311" y="106" textAnchor="middle" fill="#0e7490" fontSize="9.5" fontWeight="700">原料：4 种核糖核苷酸</text>

            <path d="M 396,85 L 434,85" stroke="#15803d" strokeWidth="2" markerEnd="url(#dna-arr-emerald)" />
            <text x="415" y="76" textAnchor="middle" fill="#15803d" fontSize="9.5" fontWeight="700">翻译</text>

            <rect x="438" y="48" width="178" height="74" rx="8" fill="#fff7ed" stroke="#c2410c" strokeWidth="1.6" />
            <text x="527" y="70" textAnchor="middle" fill="#c2410c" fontSize="11.5" fontWeight="700">多肽链 / 蛋白质</text>
            <text x="527" y="88" textAnchor="middle" fill="#334155" fontSize="9.5">核糖体 + tRNA 反密码子</text>
            <text x="527" y="106" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="700">核糖体读 5′→3′ 看肽链长短</text>

            {/* Bottom RNA virus loops */}
            <rect x="24" y="140" width="592" height="72" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="320" y="164" textAnchor="middle" fill="#6d28d9" fontSize="11" fontWeight="700">
              RNA 病毒特殊路径：逆转录（RNA → DNA，需逆转录酶，如 HIV） |  RNA 复制（RNA → RNA）
            </text>
            <text x="320" y="188" textAnchor="middle" fill="#334155" fontSize="10.5">
              防错：一个 mRNA 上可结合多个核糖体同时翻译多条相同多肽；密码子兼并性增强容错
            </text>
          </svg>
        </DiagramStage>
      );

    case 'hormone':
      return <BioNeuroHormoneDiagram initialTab="axis" />;

    case 'ecology':
      return <BioPhotoMetabolismDiagram initialTab="eco" />;

    case 'biotech':
      return <BioGeneEngineeringDiagram initialTab="ligation" />;

    case 'celleng':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="ce" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />

            {/* Left: Plant Tissue Culture */}
            <rect x="16" y="16" width="296" height="198" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
            <text x="164" y="38" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">
              植物组织培养 &amp; 体细胞杂交（2025四川第6题）
            </text>
            <rect x="30" y="54" width="120" height="30" rx="6" fill="#ffffff" stroke="#15803d" />
            <text x="90" y="73" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">外植体（已分化）</text>
            <path d="M 150,69 L 176,69" stroke="#15803d" strokeWidth="1.6" markerEnd="url(#ce-arr-emerald)" />
            <rect x="180" y="54" width="118" height="30" rx="6" fill="#ffffff" stroke="#b45309" />
            <text x="239" y="73" textAnchor="middle" fill="#b45309" fontSize="10.5" fontWeight="700">脱分化 → 愈伤组织</text>

            <path d="M 239,84 L 239,108" stroke="#15803d" strokeWidth="1.6" markerEnd="url(#ce-arr-emerald)" />
            <rect x="44" y="112" width="242" height="32" rx="6" fill="#ffffff" stroke="#15803d" />
            <text x="165" y="132" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">
              再分化（生长素/细胞分裂素比例调控根芽）→ 胚状体/试管苗
            </text>
            <text x="164" y="166" textAnchor="middle" fill="#475569" fontSize="10">
              脱分化需避光，再分化需光照；体细胞融合前用纤维素酶/果胶酶去壁
            </text>
            <text x="164" y="186" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="600">
              原理：植物细胞全能性（形成完整植株才体现全能性）
            </text>

            {/* Right: Monoclonal Antibody */}
            <rect x="328" y="16" width="296" height="198" rx="10" fill="#ecfeff" stroke="#a5f3fc" strokeWidth="1.4" />
            <text x="476" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              单克隆抗体制备（两次筛选 + 细胞融合）
            </text>
            <rect x="342" y="54" width="124" height="34" rx="6" fill="#ffffff" stroke="#0e7490" />
            <text x="404" y="75" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700">已免疫 B + 骨髓瘤</text>
            <path d="M 466,71 L 490,71" stroke="#0e7490" strokeWidth="1.6" markerEnd="url(#ce-arr-cyan)" />
            <rect x="494" y="54" width="116" height="34" rx="6" fill="#ffffff" stroke="#b45309" />
            <text x="552" y="75" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="700">PEG / 灭活病毒融合</text>

            <rect x="342" y="106" width="268" height="38" rx="6" fill="#ffffff" stroke="#0e7490" />
            <text x="476" y="123" textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">第一次：HAT 选择培养基（淘汰同种融合与未融合）</text>
            <text x="476" y="138" textAnchor="middle" fill="#475569" fontSize="9.5">只留下既能无限增殖又能存活的杂交瘤细胞</text>

            <rect x="342" y="156" width="268" height="42" rx="6" fill="#ffffff" stroke="#15803d" />
            <text x="476" y="174" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">第二次：克隆化培养 + 抗原-抗体阳性检测</text>
            <text x="476" y="190" textAnchor="middle" fill="#475569" fontSize="9.5">选出分泌唯一特异性单克隆抗体的纯系</text>
          </svg>
        </DiagramStage>
      );

    case 'biomol':
    case 'microscope':
    case 'evolution':
    case 'bio_lab':
    default: {
      const configs: Record<
        string,
        { title: string; cards: { h: string; p1: string; p2: string; c: string }[]; footer: string }
      > = {
        biomol: {
          title: '生物大分子碳链骨架与三大显色鉴定管',
          cards: [
            { h: '还原糖 (斐林试剂)', p1: '现配现用 · 50–65℃ 水浴', p2: '结果：砖红色沉淀', c: '#dc2626' },
            { h: '蛋白质 (双缩脲)', p1: '先加 A 液 NaOH 再 3–4 滴 B 液', p2: '结果：紫色（常温，无需水浴）', c: '#6d28d9' },
            { h: '脂肪 (苏丹Ⅲ) / 核酸', p1: '50% 酒精洗浮色 → 橘黄色颗粒', p2: '多糖/蛋白/DNA 均以碳链为骨架', c: '#b45309' },
          ],
          footer: '注意：蔗糖不是还原糖；蛋白变性肽键未断仍显紫色；自由水/结合水比值高则代谢旺盛、抗逆降。',
        },
        microscope: {
          title: '原核 vs 真核细胞界线与高倍显微镜操作流程',
          cards: [
            { h: '原核细胞 (细菌/蓝细菌)', p1: '无核膜包被细胞核 · 环状裸露 DNA', p2: '唯一细胞器：核糖体（蓝细菌有叶绿素/藻蓝素）', c: '#0e7490' },
            { h: '真核细胞 (酵母/水绵)', p1: '有核膜染色质 · 线粒体/叶绿体等', p2: '病毒（如 HIV/新冠/噬菌体）无细胞结构', c: '#15803d' },
            { h: '显微镜转换原则', p1: '低倍找清移中央 → 转高倍物镜', p2: '只调细准焦螺旋 + 调大光圈/凹面镜', c: '#b45309' },
          ],
          footer: '物像呈倒像（偏哪往哪移）；物镜越长放大倍数越大（目镜相反）；放大倍数按长度算，面积按平方算。',
        },
        evolution: {
          title: '现代生物进化理论：突变选择与物种形成闭环',
          cards: [
            { h: '原材料（不定向）', p1: '基因突变 + 基因重组 + 染色体变异', p2: '细菌等原核生物无染色体变异与基因重组', c: '#0e7490' },
            { h: '自然选择（定向）', p1: '直接作用于表型，决定进化方向', p2: '实质：种群基因频率定向改变', c: '#15803d' },
            { h: '隔离（必要条件）', p1: '地理隔离阻断基因交流 → 各自分化', p2: '生殖隔离形成 = 新物种诞生标志', c: '#dc2626' },
          ],
          footer: '防雷：物种形成不一定都要先经地理隔离（如多倍体植物一步形成生殖隔离）；协同进化涵盖物种间及生物与无机环境。',
        },
        bio_lab: {
          title: '四川生物实验设计铁律：变量控制 + 假手术/减法/加法闭环',
          cards: [
            { h: '单一变量 + 等量对照', p1: '自变量唯一且可观测', p2: '无关变量（温度/pH/体积/生理状态）等量且适宜', c: '#15803d' },
            { h: '空白 / 自身 / 假手术', p1: '手术切除设“假手术组”排除创伤干扰', p2: '酶/液滴实验设失活/死体空白组消物理误差', c: '#0e7490' },
            { h: '因果长句采分句式', p1: '因变量变化先答实验条件改变', p2: '按“因为…所以…导致…”逐环扣教材黑体词', c: '#b45309' },
          ],
          footer: '“减法”验证缺失表型，“加法”回补恢复正常，两者构成体内生理因果证明的完整闭环。',
        },
      };
      const cfg = configs[kind] || configs.bio_lab;
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 215" className="w-full h-auto">
            <rect x="0" y="0" width="640" height="215" rx="10" fill="#ffffff" />
            <text x="20" y="28" fill="#15803d" fontSize="12" fontWeight="700">{cfg.title}</text>
            {cfg.cards.map((card, i) => (
              <g key={card.h}>
                <rect x={20 + i * 204} y="44" width="192" height="106" rx="8" fill="#f8fafc" stroke={card.c} strokeWidth="1.5" />
                <text x={116 + i * 204} y="68" textAnchor="middle" fill={card.c} fontSize="11" fontWeight="700">
                  <SciSvgText text={card.h} />
                </text>
                <text x={116 + i * 204} y="96" textAnchor="middle" fill="#334155" fontSize="10">
                  <SciSvgText text={card.p1} />
                </text>
                <text x={116 + i * 204} y="122" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="600">
                  <SciSvgText text={card.p2} />
                </text>
              </g>
            ))}
            <rect x="20" y="164" width="600" height="36" rx="7" fill="#f0fdf4" stroke="#86efac" />
            <text x="320" y="186" textAnchor="middle" fill="#065f46" fontSize="10.5" fontWeight="600">
              <SciSvgText text={cfg.footer} />
            </text>
          </svg>
        </DiagramStage>
      );
    }
  }
};
