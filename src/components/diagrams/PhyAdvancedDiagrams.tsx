import React, { useState } from 'react';
import { SciSvgText } from '../../utils/sciText';
import { DiagramModeTabs, DiagramStage, DiagramSvgDefs } from './DiagramShell';

/* ============================================================================
 * 1. 750进阶物理：板块/传送带临界共速 v-t 生热 & 弹簧分离模型
 * ============================================================================ */
export const PhyCriticalMechDiagram: React.FC = () => {
  const [tab, setTab] = useState<'conveyor' | 'spring'>('conveyor');
  const [mu, setMu] = useState(0.4);
  const vBelt = 4;
  const aBlock = mu * 10;
  const tSync = vBelt / aBlock;
  const relDist = 0.5 * vBelt * tSync;

  const W = 620;
  const H = 235;
  const ox = 64;
  const oy = 186;
  const px = (t: number) => ox + (t / 2.2) * 260;
  const py = (v: number) => oy - (v / 6) * 140;

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="cyan"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'conveyor', label: '1. 传送带/板块 v-t 相对位移面积生热' },
          { key: 'spring', label: '2. 弹簧分离双判据 (N=0 且 a₁=a₂)' },
        ]}
      />

      {tab === 'conveyor' ? (
        <div className="space-y-2.5">
          <label className="block text-xs text-slate-600">
            动摩擦因数 μ：<span className="font-mono-num font-bold text-slate-900">{mu.toFixed(1)}</span>
            <span className="ml-2 text-slate-500">
              （a = μg = {(aBlock).toFixed(1)} m/s²，共速时间 t共 = {tSync.toFixed(2)} s，相对位移 Δx = {relDist.toFixed(2)} m）
            </span>
            <input
              type="range"
              min={0.2}
              max={0.8}
              step={0.1}
              value={mu}
              onChange={(e) => setMu(Number(e.target.value))}
              className="mt-1 w-full max-w-md accent-cyan-700"
            />
          </label>

          <DiagramStage maxWidthClass="max-w-[760px]">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
              <DiagramSvgDefs prefix="cm" />
              <rect x="0" y="0" width={W} height={H} rx="10" fill="#ffffff" />
              <rect x={ox} y="24" width="270" height={oy - 24} fill="url(#cm-grid)" />

              <line x1={ox} y1="22" x2={ox} y2={oy} stroke="#475569" strokeWidth="1.5" markerStart="url(#cm-arr-slate)" />
              <line x1={ox} y1={oy} x2="346" y2={oy} stroke="#475569" strokeWidth="1.5" markerEnd="url(#cm-arr-slate)" />
              <text x={ox - 10} y="26" textAnchor="end" fill="#334155" fontSize="11" fontWeight="700">v (m/s)</text>
              <text x="346" y={oy + 16} textAnchor="end" fill="#334155" fontSize="11" fontWeight="700">t (s)</text>

              <polygon
                points={`${ox},${py(vBelt)} ${px(tSync)},${py(vBelt)} ${ox},${oy}`}
                fill="#0e7490"
                fillOpacity="0.16"
              />
              <line x1={ox} y1={py(vBelt)} x2="330" y2={py(vBelt)} stroke="#b45309" strokeWidth="2.4" strokeDasharray="5 3" />
              <text x="56" y={py(vBelt) + 4} textAnchor="end" fill="#b45309" fontSize="10.5" fontWeight="700">v带={vBelt}</text>

              <polyline
                points={`${ox},${oy} ${px(tSync)},${py(vBelt)} 330,${py(vBelt)}`}
                fill="none"
                stroke="#0e7490"
                strokeWidth="2.8"
              />
              <line x1={px(tSync)} y1={py(vBelt)} x2={px(tSync)} y2={oy} stroke="#64748b" strokeDasharray="3 3" />
              <circle cx={px(tSync)} cy={py(vBelt)} r="4.5" fill="#dc2626" />
              <text x={px(tSync)} y={oy + 16} textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">
                t共={tSync.toFixed(2)}s
              </text>
              <text x={(ox + px(tSync)) / 2 - 4} y={py(vBelt * 0.65)} textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">
                面积=Δx相对
              </text>

              <rect x="364" y="22" width="240" height="192" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
              <text x="484" y="44" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
                共速瞬间双重校验规则
              </text>
              <text x="378" y="70" fill="#0f172a" fontSize="10.5" fontWeight="700">
                <SciSvgText text="1. 共速后是否二次滑动：" />
              </text>
              <text x="378" y="88" fill="#475569" fontSize="10">
                <SciSvgText text="倾角θ传送带：比 μ 与 tanθ" />
              </text>
              <text x="378" y="106" fill="#475569" fontSize="10">
                <SciSvgText text="板块叠加：算整体 a共，验 f静 ≤ μmg" />
              </text>
              <text x="378" y="132" fill="#dc2626" fontSize="10.5" fontWeight="700">
                <SciSvgText text="2. 摩擦生热铁律：Q = f滑 · Δx相对" />
              </text>
              <text x="378" y="152" fill="#475569" fontSize="10">
                <SciSvgText text="本次 Q = μmg·Δx = " />
                {(0.5 * 1 * vBelt * vBelt).toFixed(1)} J (=½mv带²)
              </text>
              <text x="378" y="176" fill="#15803d" fontSize="10" fontWeight="600">
                电动势/电机多耗能 ΔE = Q + ΔEk = mv带²
              </text>
              <text x="378" y="198" fill="#b45309" fontSize="10">
                折返时各段封闭面积绝对值相加！
              </text>
            </svg>
          </DiagramStage>
        </div>
      ) : (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 220" className="w-full h-auto">
            <DiagramSvgDefs prefix="spr" />
            <rect x="0" y="0" width="640" height="220" rx="10" fill="#ffffff" />
            <text x="20" y="28" fill="#0e7490" fontSize="12" fontWeight="700">
              弹簧连接体分离临界：接触面弹力 N = 0 且下一瞬加速度分叉 (a₁ = a₂ 临界态)
            </text>

            <rect x="24" y="46" width="320" height="154" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <line x1="48" y1="68" x2="48" y2="152" stroke="#475569" strokeWidth="4" />
            <line x1="36" y1="152" x2="324" y2="152" stroke="#64748b" strokeWidth="2" />
            <polyline points="48,128 66,118 78,138 90,118 102,138 114,118 126,128" fill="none" stroke="#0e7490" strokeWidth="2.2" />
            <rect x="126" y="104" width="54" height="46" rx="4" fill="#ecfeff" stroke="#0e7490" strokeWidth="1.8" />
            <text x="153" y="131" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">m₁</text>
            <rect x="180" y="104" width="54" height="46" rx="4" fill="#fffbeb" stroke="#b45309" strokeWidth="1.8" />
            <text x="207" y="131" textAnchor="middle" fill="#b45309" fontSize="12" fontWeight="700">m₂</text>
            <line x1="234" y1="127" x2="292" y2="127" stroke="#dc2626" strokeWidth="2.2" markerEnd="url(#spr-arr-red)" />
            <text x="266" y="118" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">F外</text>
            <text x="180" y="178" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">
              <SciSvgText text="N_{12} = 0 瞬间即恰分离（非刚加速时，常在原长处！）" />
            </text>

            <rect x="360" y="46" width="264" height="154" rx="10" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="376" y="74" fill="#0e7490" fontSize="11" fontWeight="700">
              1. 光滑水平无外力：弹簧恢复原长时 N=0 分离
            </text>
            <text x="376" y="102" fill="#b45309" fontSize="11" fontWeight="700">
              2. 斜面/恒力拉离：令 N=0 且 a₁=a₂ 联立解 x
            </text>
            <text x="376" y="130" fill="#15803d" fontSize="11" fontWeight="700">
              3. 不分离求最大势能：共速 v₁=v₂ ⇒ Ep_max
            </text>
            <text x="376" y="158" fill="#475569" fontSize="10">
              <SciSvgText text="Ep_max = ½·[m₁m₂/(m₁+m₂)]·(v₁₀−v₂₀)²" />
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. 750进阶物理：复合场配速摆线 + 磁聚焦圆 + 不等距双导轨动量定理
 * ============================================================================ */
export const PhyCompoundFieldDiagram: React.FC = () => {
  const [tab, setTab] = useState<'cycloid' | 'focus' | 'rails'>('cycloid');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="cyan"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'cycloid', label: '1. 复合场配速法摆线分解' },
          { key: 'focus', label: '2. 磁聚焦/磁发散 (r = R)' },
          { key: 'rails', label: '3. 不等距双棒动量比 L₁:L₂' },
        ]}
      />

      {tab === 'cycloid' && (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 235" className="w-full h-auto">
            <DiagramSvgDefs prefix="cyc" />
            <rect x="0" y="0" width="640" height="235" rx="10" fill="#ffffff" />
            <rect x="16" y="18" width="338" height="198" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="32" y="38" fill="#0e7490" fontSize="11.5" fontWeight="700">
              静止释放 (qE, mg 向下 + 磁场 × B 垂直向里)
            </text>
            <text x="292" y="54" fill="#1d4ed8" fontSize="11" fontWeight="700">↓ E, g</text>
            <text x="292" y="72" fill="#475569" fontSize="10.5" fontWeight="700">× B</text>

            <path
              d="M 44,72 Q 112,188 180,72 Q 248,188 316,72"
              fill="none"
              stroke="#0e7490"
              strokeWidth="2.8"
            />
            <circle cx="44" cy="72" r="4.5" fill="#dc2626" />
            <text x="44" y="60" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">O 静止(v=0)</text>
            <circle cx="112" cy="130" r="4.5" fill="#15803d" />
            <text x="112" y="152" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">
              最低点 v_max = 2v₁ = 2(qE+mg)/(qB)
            </text>

            <line x1="44" y1="72" x2="106" y2="72" stroke="#15803d" strokeWidth="2.2" markerEnd="url(#cyc-arr-emerald)" />
            <text x="98" y="64" fill="#15803d" fontSize="10" fontWeight="700">+v₁</text>
            <line x1="44" y1="80" x2="18" y2="80" stroke="#b45309" strokeWidth="2" markerEnd="url(#cyc-arr-amber)" />
            <text x="24" y="96" fill="#b45309" fontSize="10" fontWeight="700">v₂=-v₁</text>

            <rect x="370" y="18" width="254" height="198" rx="10" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="497" y="42" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">配速法 3 步秒杀</text>
            <text x="386" y="72" fill="#0f172a" fontSize="10.5" fontWeight="700">
              <SciSvgText text="① 配水平匀速分量 v₁ 使洛伦兹力平衡：" />
            </text>
            <text x="386" y="92" fill="#15803d" fontSize="11" fontWeight="700">
              q·v₁·B = mg + qE  ⇒  v₁ = F恒/(qB)
            </text>
            <text x="386" y="120" fill="#0f172a" fontSize="10.5" fontWeight="700">
              ② 剩余初速 v₂ 与 v₁ 抵消，做纯圆周：
            </text>
            <text x="386" y="140" fill="#b45309" fontSize="11" fontWeight="700">
              r = m·v₂/(qB)  (圆周半径即半最大落差!)
            </text>
            <text x="386" y="168" fill="#dc2626" fontSize="10.5" fontWeight="700">
              ③ 最低点两速度同向：v_max = v₁ + v₂
            </text>
            <text x="386" y="192" fill="#475569" fontSize="10">
              最小曲率半径在最高/最低点按 R = mv²/F向算
            </text>
          </svg>
        </DiagramStage>
      )}

      {tab === 'focus' && (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 225" className="w-full h-auto">
            <DiagramSvgDefs prefix="foc" />
            <rect x="0" y="0" width="640" height="225" rx="10" fill="#ffffff" />
            <circle cx="150" cy="112" r="76" fill="#f0f9ff" stroke="#0e7490" strokeWidth="2" />
            <text x="150" y="54" textAnchor="middle" fill="#0e7490" fontSize="11" fontWeight="700">圆形磁场 B (半径 R = 轨迹 r)</text>
            <circle cx="150" cy="188" r="5" fill="#dc2626" />
            <text x="150" y="206" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">入射点 A</text>
            <path d="M 150,188 A 76,76 0 0,0 226,112" fill="none" stroke="#15803d" strokeWidth="2" markerEnd="url(#foc-arr-emerald)" />
            <path d="M 150,188 A 76,76 0 0,0 215,74" fill="none" stroke="#b45309" strokeWidth="2" markerEnd="url(#foc-arr-amber)" />
            <path d="M 150,188 A 76,76 0 0,0 215,150" fill="none" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#foc-arr-blue)" />
            <line x1="226" y1="112" x2="296" y2="112" stroke="#15803d" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#foc-arr-emerald)" />
            <line x1="215" y1="74" x2="296" y2="74" stroke="#b45309" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#foc-arr-amber)" />
            <line x1="215" y1="150" x2="296" y2="150" stroke="#1d4ed8" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#foc-arr-blue)" />

            <rect x="326" y="26" width="298" height="174" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="475" y="52" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">菱形几何不变结论（考场秒选）</text>
            <text x="342" y="82" fill="#0f172a" fontSize="10.5" fontWeight="600">
              • 从圆边界同一点 A 沿不同方向以 r = R 射入：
            </text>
            <text x="342" y="102" fill="#15803d" fontSize="11" fontWeight="700">
              ⇒ 四边形 OAO′P 为菱形 ⇒ 全部平行射出!
            </text>
            <text x="342" y="132" fill="#0f172a" fontSize="10.5" fontWeight="600">
              • 逆过程（磁聚焦）：平行入射（r = R）：
            </text>
            <text x="342" y="152" fill="#dc2626" fontSize="11" fontWeight="700">
              ⇒ 全部汇聚于圆边界同一出射点!
            </text>
            <text x="342" y="180" fill="#475569" fontSize="10">
              （常与 2016/2020 四川圆磁场极值大题联考）
            </text>
          </svg>
        </DiagramStage>
      )}

      {tab === 'rails' && (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 225" className="w-full h-auto">
            <DiagramSvgDefs prefix="rl" />
            <rect x="0" y="0" width="640" height="225" rx="10" fill="#ffffff" />

            <rect x="20" y="22" width="330" height="180" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <line x1="38" y1="54" x2="195" y2="54" stroke="#475569" strokeWidth="2.5" />
            <line x1="38" y1="168" x2="195" y2="168" stroke="#475569" strokeWidth="2.5" />
            <line x1="195" y1="54" x2="195" y2="84" stroke="#475569" strokeWidth="2.5" />
            <line x1="195" y1="168" x2="195" y2="138" stroke="#475569" strokeWidth="2.5" />
            <line x1="195" y1="84" x2="332" y2="84" stroke="#475569" strokeWidth="2.5" />
            <line x1="195" y1="138" x2="332" y2="138" stroke="#475569" strokeWidth="2.5" />

            <rect x="96" y="48" width="9" height="126" rx="2" fill="#0e7490" />
            <line x1="108" y1="111" x2="146" y2="111" stroke="#dc2626" strokeWidth="2" markerEnd="url(#rl-arr-red)" />
            <text x="128" y="102" fill="#dc2626" fontSize="11" fontWeight="700">v₀</text>
            <text x="78" y="115" textAnchor="end" fill="#0e7490" fontSize="10.5" fontWeight="700">L₁=2L</text>

            <rect x="256" y="78" width="9" height="66" rx="2" fill="#b45309" />
            <text x="274" y="115" fill="#b45309" fontSize="10.5" fontWeight="700">L₂=L</text>

            <rect x="366" y="22" width="258" height="180" rx="10" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="495" y="48" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              不等距双棒禁止直接写动量守恒!
            </text>
            <text x="380" y="78" fill="#dc2626" fontSize="10.5" fontWeight="700">
              1. 最终稳定 I = 0 条件：E₁ = E₂
            </text>
            <text x="380" y="98" fill="#0f172a" fontSize="11" fontWeight="700">
              ⇒ B·L₁·v₁ = B·L₂·v₂ (即 2v₁ = v₂)
            </text>
            <text x="380" y="126" fill="#15803d" fontSize="10.5" fontWeight="700">
              2. 两棒流过相同电荷量 q，分列动量定理：
            </text>
            <text x="380" y="146" fill="#0f172a" fontSize="10.5">
              −B·L₁·q = m₁v₁ − m₁v₀ ;  +B·L₂·q = m₂v₂
            </text>
            <text x="380" y="174" fill="#b45309" fontSize="10.5" fontWeight="700">
              ⇒ I冲量比 = L₁ : L₂，联立 3 秒解出 v₁, v₂!
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 3. 750进阶物理：非线性灯泡交点 + 水下全反射光斑
 * ============================================================================ */
export const PhyExpOptThermoProDiagram: React.FC = () => {
  const [tab, setTab] = useState<'ui' | 'tir'>('ui');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="cyan"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'ui', label: '1. 非线性灯泡 I-U 等效电源交点图' },
          { key: 'tir', label: '2. 全反射圆光斑 R=h/√(n²−1) + 等温充放气' },
        ]}
      />

      {tab === 'ui' ? (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 235" className="w-full h-auto">
            <DiagramSvgDefs prefix="ui" />
            <rect x="0" y="0" width="640" height="235" rx="10" fill="#ffffff" />
            <rect x="54" y="24" width="278" height="176" fill="url(#ui-grid)" />
            <line x1="54" y1="22" x2="54" y2="200" stroke="#475569" strokeWidth="1.5" markerStart="url(#ui-arr-slate)" />
            <line x1="54" y1="200" x2="342" y2="200" stroke="#475569" strokeWidth="1.5" markerEnd="url(#ui-arr-slate)" />
            <text x="48" y="26" textAnchor="end" fill="#334155" fontSize="11" fontWeight="700">I (A)</text>
            <text x="342" y="216" textAnchor="end" fill="#334155" fontSize="11" fontWeight="700">U (V)</text>

            <path d="M 54,200 Q 110,92 315,54" fill="none" stroke="#0e7490" strokeWidth="2.8" />
            <text x="278" y="48" fill="#0e7490" fontSize="10.5" fontWeight="700">小灯泡伏安特性</text>

            <line x1="54" y1="42" x2="318" y2="200" stroke="#b45309" strokeWidth="2" strokeDasharray="5 3" />
            <text x="282" y="182" fill="#b45309" fontSize="10" fontWeight="700">1灯 U=E−Ir</text>
            <circle cx="136" cy="91" r="4.5" fill="#b45309" />

            <line x1="54" y1="42" x2="186" y2="200" stroke="#dc2626" strokeWidth="2.2" />
            <text x="150" y="190" fill="#dc2626" fontSize="10" fontWeight="700">2灯串联 U=½(E−Ir)</text>
            <circle cx="107" cy="106" r="4.5" fill="#dc2626" />

            <rect x="358" y="22" width="266" height="184" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="491" y="46" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              串并联两灯写“单灯表达式”口诀
            </text>
            <text x="372" y="76" fill="#dc2626" fontSize="10.5" fontWeight="700">
              • 两相同灯串联：U灯 = ½(E − I灯·r)
            </text>
            <text x="372" y="96" fill="#475569" fontSize="10">
              纵轴短路电流 E/r 不变，横轴截距折半 E/2
            </text>
            <text x="372" y="124" fill="#15803d" fontSize="10.5" fontWeight="700">
              • 两相同灯并联：U灯 = E − 2I灯·r
            </text>
            <text x="372" y="144" fill="#475569" fontSize="10">
              横轴电动势 E 不变，纵轴截距减半为 E/(2r)
            </text>
            <text x="372" y="176" fill="#b45309" fontSize="10.5" fontWeight="700">
              交点 (U灯, I灯) 面积即单只实际功率 P = U·I
            </text>
          </svg>
        </DiagramStage>
      ) : (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 225" className="w-full h-auto">
            <DiagramSvgDefs prefix="tir" />
            <rect x="0" y="0" width="640" height="225" rx="10" fill="#ffffff" />

            <rect x="16" y="16" width="320" height="194" rx="10" fill="#f0f9ff" stroke="#bae6fd" />
            <line x1="26" y1="74" x2="326" y2="74" stroke="#0284c7" strokeWidth="2" />
            <line x1="88" y1="74" x2="264" y2="74" stroke="#f59e0b" strokeWidth="4.5" />
            <circle cx="176" cy="164" r="5" fill="#dc2626" />
            <text x="176" y="182" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">水下点光源 (深 h)</text>

            <line x1="176" y1="164" x2="176" y2="74" stroke="#475569" strokeDasharray="3 3" />
            <line x1="176" y1="164" x2="88" y2="74" stroke="#dc2626" strokeWidth="2" />
            <line x1="176" y1="164" x2="264" y2="74" stroke="#dc2626" strokeWidth="2" />
            <line x1="88" y1="74" x2="36" y2="74" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="3 2" />
            <line x1="264" y1="74" x2="316" y2="74" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="3 2" />

            <text x="150" y="116" fill="#0f172a" fontSize="10.5" fontWeight="700">C</text>
            <text x="176" y="62" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700">
              临界亮斑半径 R = h·tan C = h / √(n²−1)
            </text>

            <rect x="352" y="16" width="272" height="194" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="488" y="44" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              全反射极值 &amp; 等温变质量气体公式
            </text>
            <text x="368" y="76" fill="#dc2626" fontSize="10.5" fontWeight="700">
              • 亮斑面积 S = πR² = πh² / (n²−1)
            </text>
            <text x="368" y="98" fill="#475569" fontSize="10">
              红光 n 最小 → C 最大 → 红光圈比紫光圈大!
            </text>
            <text x="368" y="130" fill="#15803d" fontSize="10.5" fontWeight="700">
              • 等温充放气叠加（克拉珀龙态数相加）：
            </text>
            <text x="368" y="152" fill="#0f172a" fontSize="11" fontWeight="700">
              p₁V₁ + p₂V₂ = p末V末 (T 不变直接求和)
            </text>
            <text x="368" y="180" fill="#b45309" fontSize="10">
              或以全部分子终态总体积为基准用 pV=C
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};
