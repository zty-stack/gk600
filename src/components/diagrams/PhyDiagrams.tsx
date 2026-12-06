import React, { useState } from 'react';
import { SciSvgText, SciText } from '../../utils/sciText';
import { DiagramModeTabs, DiagramStage, DiagramSvgDefs } from './DiagramShell';

/* ============================================================================
 * 1. 750进阶物理：板块/传送带临界共速 v-t 生热 & 弹簧分离模型
 * ============================================================================ */
export const PhyCriticalMechDiagram: React.FC = () => {
  const [tab, setTab] = useState<'conveyor' | 'spring'>('conveyor');
  const [mu, setMu] = useState(0.4);
  const vBelt = 4;
  const aBlock = mu * 10;
  const tSync = vBelt / aBlock; // time to match speed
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

              {/* Axes */}
              <line x1={ox} y1="22" x2={ox} y2={oy} stroke="#475569" strokeWidth="1.5" markerStart="url(#cm-arr-slate)" />
              <line x1={ox} y1={oy} x2="346" y2={oy} stroke="#475569" strokeWidth="1.5" markerEnd="url(#cm-arr-slate)" />
              <text x={ox - 10} y="26" textAnchor="end" fill="#334155" fontSize="11" fontWeight="700">v (m/s)</text>
              <text x="346" y={oy + 16} textAnchor="end" fill="#334155" fontSize="11" fontWeight="700">t (s)</text>

              {/* Shaded relative displacement triangle */}
              <polygon
                points={`${ox},${py(vBelt)} ${px(tSync)},${py(vBelt)} ${ox},${oy}`}
                fill="#0e7490"
                fillOpacity="0.16"
              />
              {/* Belt v line */}
              <line x1={ox} y1={py(vBelt)} x2="330" y2={py(vBelt)} stroke="#b45309" strokeWidth="2.4" strokeDasharray="5 3" />
              <text x="56" y={py(vBelt) + 4} textAnchor="end" fill="#b45309" fontSize="10.5" fontWeight="700">v带={vBelt}</text>

              {/* Block v line */}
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

              {/* Right Analysis Card */}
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

            {/* Diagram left: wall + spring + A + B */}
            <rect x="24" y="46" width="320" height="154" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <line x1="48" y1="68" x2="48" y2="152" stroke="#475569" strokeWidth="4" />
            <line x1="36" y1="152" x2="324" y2="152" stroke="#64748b" strokeWidth="2" />
            {/* Spring zigzag */}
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

            {/* Right notes */}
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

            {/* Cycloid curve */}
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

            {/* Velocity decomposition vectors at O */}
            <line x1="44" y1="72" x2="106" y2="72" stroke="#15803d" strokeWidth="2.2" markerEnd="url(#cyc-arr-emerald)" />
            <text x="98" y="64" fill="#15803d" fontSize="10" fontWeight="700">+v₁</text>
            <line x1="44" y1="80" x2="18" y2="80" stroke="#b45309" strokeWidth="2" markerEnd="url(#cyc-arr-amber)" />
            <text x="24" y="96" fill="#b45309" fontSize="10" fontWeight="700">v₂=-v₁</text>

            {/* Right Equations */}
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
            {/* Entry A on bottom */}
            <circle cx="150" cy="188" r="5" fill="#dc2626" />
            <text x="150" y="206" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">入射点 A</text>
            {/* Three diverging rays becoming horizontal rightwards */}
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

            {/* Wide Left Rails (L1 = 2L) + Narrow Right Rails (L2 = L) */}
            <rect x="20" y="22" width="330" height="180" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <line x1="38" y1="54" x2="195" y2="54" stroke="#475569" strokeWidth="2.5" />
            <line x1="38" y1="168" x2="195" y2="168" stroke="#475569" strokeWidth="2.5" />
            <line x1="195" y1="54" x2="195" y2="84" stroke="#475569" strokeWidth="2.5" />
            <line x1="195" y1="168" x2="195" y2="138" stroke="#475569" strokeWidth="2.5" />
            <line x1="195" y1="84" x2="332" y2="84" stroke="#475569" strokeWidth="2.5" />
            <line x1="195" y1="138" x2="332" y2="138" stroke="#475569" strokeWidth="2.5" />

            {/* Bar 1 */}
            <rect x="96" y="48" width="9" height="126" rx="2" fill="#0e7490" />
            <line x1="108" y1="111" x2="146" y2="111" stroke="#dc2626" strokeWidth="2" markerEnd="url(#rl-arr-red)" />
            <text x="128" y="102" fill="#dc2626" fontSize="11" fontWeight="700">v₀</text>
            <text x="78" y="115" textAnchor="end" fill="#0e7490" fontSize="10.5" fontWeight="700">L₁=2L</text>

            {/* Bar 2 */}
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

            {/* Nonlinear bulb curve (bent concave down) */}
            <path d="M 54,200 Q 110,92 315,54" fill="none" stroke="#0e7490" strokeWidth="2.8" />
            <text x="278" y="48" fill="#0e7490" fontSize="10.5" fontWeight="700">小灯泡伏安特性</text>

            {/* Load line 1: single bulb U = E - Ir */}
            <line x1="54" y1="42" x2="318" y2="200" stroke="#b45309" strokeWidth="2" strokeDasharray="5 3" />
            <text x="282" y="182" fill="#b45309" fontSize="10" fontWeight="700">1灯 U=E−Ir</text>
            <circle cx="136" cy="91" r="4.5" fill="#b45309" />

            {/* Load line 2: two bulbs in series U_bulb = 1/2(E - Ir) -> half U-intercept, same I-intercept! */}
            <line x1="54" y1="42" x2="186" y2="200" stroke="#dc2626" strokeWidth="2.2" />
            <text x="150" y="190" fill="#dc2626" fontSize="10" fontWeight="700">2灯串联 U=½(E−Ir)</text>
            <circle cx="107" cy="106" r="4.5" fill="#dc2626" />

            {/* Right notes */}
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

            {/* Left: Underwater point source circle */}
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

            {/* Right notes */}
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

/* ============================================================================
 * 4. 其余高频物理图形升级版（带完整坐标轴/电路符号/双波形/能级与实验读数）
 * ============================================================================ */
export const PhyTopicDiagram: React.FC<{ kind: string }> = ({ kind }) => {
  const [labTab, setLabTab] = useState<'caliper' | 'meter'>('caliper');

  switch (kind) {
    case 'critical_mech':
      return <PhyCriticalMechDiagram />;
    case 'compound_field':
      return <PhyCompoundFieldDiagram />;
    case 'exp_opt_thermo_pro':
      return <PhyExpOptThermoProDiagram />;

    case 'circuits':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="cir" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />

            {/* Left: Inner vs Outer Ammeter */}
            <rect x="16" y="16" width="298" height="198" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="165" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              内接法（大内偏大） vs 外接法（小外偏小）
            </text>
            {/* Circuit schematic */}
            <rect x="70" y="74" width="64" height="24" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
            <text x="102" y="90" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700"><SciSvgText text="Rx" /></text>
            <circle cx="184" cy="86" r="14" fill="#ecfeff" stroke="#0e7490" strokeWidth="1.6" />
            <text x="184" y="90" textAnchor="middle" fill="#0e7490" fontSize="11" fontWeight="700">A</text>
            <line x1="134" y1="86" x2="170" y2="86" stroke="#334155" strokeWidth="1.6" />
            <line x1="46" y1="86" x2="70" y2="86" stroke="#334155" strokeWidth="1.6" />
            <line x1="198" y1="86" x2="236" y2="86" stroke="#334155" strokeWidth="1.6" />
            {/* Voltmeter bridging Rx + A (inner) */}
            <polyline points="54,86 54,132 114,132" fill="none" stroke="#b45309" strokeWidth="1.4" />
            <circle cx="128" cy="132" r="13" fill="#fffbeb" stroke="#b45309" strokeWidth="1.6" />
            <text x="128" y="136" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700">V</text>
            <polyline points="141,132 216,132 216,86" fill="none" stroke="#b45309" strokeWidth="1.4" />

            <text x="165" y="168" textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">
              <SciSvgText text="Rx ≫ RA (如 Rx>√(RA·RV)) → 内接, R测 = Rx + RA" />
            </text>
            <text x="165" y="188" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">
              <SciSvgText text="Rx ≪ RV (如 Rx ≈ 5Ω) → 外接, 测得偏小" />
            </text>

            {/* Right: Voltage Divider Schematic */}
            <rect x="330" y="16" width="294" height="198" rx="10" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="477" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              滑变分压式（电压从 0 起调 / 以小控大必选）
            </text>
            {/* Battery */}
            <line x1="366" y1="74" x2="366" y2="96" stroke="#334155" strokeWidth="2.5" />
            <line x1="376" y1="80" x2="376" y2="90" stroke="#334155" strokeWidth="3.5" />
            <polyline points="376,85 456,85 456,120" fill="none" stroke="#334155" strokeWidth="1.5" />
            <polyline points="366,85 352,85 352,158 564,158" fill="none" stroke="#334155" strokeWidth="1.5" />
            {/* Slide resistor */}
            <rect x="424" y="120" width="90" height="16" fill="#ffffff" stroke="#b45309" strokeWidth="1.6" />
            <line x1="424" y1="128" x2="404" y2="158" stroke="#334155" strokeWidth="1.5" />
            <line x1="514" y1="128" x2="564" y2="128" stroke="#334155" strokeWidth="1.5" />
            {/* Slider P */}
            <path d="M 468,94 L 468,120" stroke="#dc2626" strokeWidth="2" markerEnd="url(#cir-arr-red)" />
            <rect x="536" y="88" width="52" height="22" fill="#ffffff" stroke="#15803d" strokeWidth="1.6" />
            <text x="562" y="103" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700"><SciSvgText text="Rx" /></text>
            <polyline points="468,99 536,99" fill="none" stroke="#15803d" strokeWidth="1.5" />
            <polyline points="588,99 600,99 600,158 564,158" fill="none" stroke="#15803d" strokeWidth="1.5" />

            <text x="477" y="186" textAnchor="middle" fill="#b45309" fontSize="10.5" fontWeight="700">
              分压闭合前滑片 P 置于左端 (Rx 电压=0 保护!)
            </text>
          </svg>
        </DiagramStage>
      );

    case 'wave':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 225" className="w-full h-auto">
            <DiagramSvgDefs prefix="wv" />
            <rect x="0" y="0" width="640" height="225" rx="10" fill="#ffffff" />

            {/* Left: y-x waveform */}
            <rect x="16" y="16" width="296" height="194" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="164" y="38" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">
              y-x 波形图（某时刻众质点）→ 读波长 λ
            </text>
            <line x1="42" y1="112" x2="294" y2="112" stroke="#64748b" strokeWidth="1.3" markerEnd="url(#wv-arr-slate)" />
            <line x1="42" y1="54" x2="42" y2="168" stroke="#64748b" strokeWidth="1.3" markerStart="url(#wv-arr-slate)" />
            <path d="M 42,112 Q 72,56 102,112 T 162,112 T 222,112 T 282,112" fill="none" stroke="#1d4ed8" strokeWidth="2.5" />
            {/* Propagation arrow & same-side vibration arrow */}
            <line x1="210" y1="62" x2="262" y2="62" stroke="#dc2626" strokeWidth="2" markerEnd="url(#wv-arr-red)" />
            <text x="236" y="54" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">波速 v</text>
            <circle cx="147" cy="136" r="4" fill="#15803d" />
            <line x1="147" y1="136" x2="147" y2="108" stroke="#15803d" strokeWidth="2" markerEnd="url(#wv-arr-emerald)" />
            <text x="162" y="148" fill="#15803d" fontSize="10" fontWeight="700">P 向上(同侧法)</text>
            <text x="164" y="192" textAnchor="middle" fill="#475569" fontSize="10.5" fontWeight="600">
              “同侧法”：波传箭头与质点振动箭头在波形同一侧
            </text>

            {/* Right: y-t oscillation */}
            <rect x="328" y="16" width="296" height="194" rx="10" fill="#fffbeb" stroke="#fde68a" />
            <text x="476" y="38" textAnchor="middle" fill="#b45309" fontSize="11.5" fontWeight="700">
              y-t 振动图像（同一质点）→ 读周期 T
            </text>
            <line x1="354" y1="112" x2="606" y2="112" stroke="#64748b" strokeWidth="1.3" markerEnd="url(#wv-arr-slate)" />
            <line x1="354" y1="54" x2="354" y2="168" stroke="#64748b" strokeWidth="1.3" markerStart="url(#wv-arr-slate)" />
            <path d="M 354,112 Q 384,56 414,112 T 474,112 T 534,112 T 594,112" fill="none" stroke="#b45309" strokeWidth="2.5" />
            <line x1="354" y1="162" x2="474" y2="162" stroke="#0e7490" strokeWidth="1.8" markerStart="url(#wv-arr-cyan)" markerEnd="url(#wv-arr-cyan)" />
            <text x="414" y="176" textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">T</text>
            <text x="476" y="192" textAnchor="middle" fill="#475569" fontSize="10.5" fontWeight="600">
              v = λ / T = λf ；波速由介质决定，频率由波源决定
            </text>
          </svg>
        </DiagramStage>
      );

    case 'ac':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 220" className="w-full h-auto">
            <DiagramSvgDefs prefix="ac" />
            <rect x="0" y="0" width="640" height="220" rx="10" fill="#ffffff" />

            {/* Left: Coil / e(t) */}
            <rect x="16" y="16" width="286" height="188" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="159" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              交变电流四值辨析（中性面 Φ最大, e=0）
            </text>
            <line x1="40" y1="106" x2="286" y2="106" stroke="#64748b" strokeWidth="1.2" markerEnd="url(#ac-arr-slate)" />
            <path d="M 40,106 Q 74,46 108,106 T 176,106 T 244,106" fill="none" stroke="#0e7490" strokeWidth="2.5" />
            <line x1="74" y1="76" x2="74" y2="106" stroke="#dc2626" strokeDasharray="3 2" />
            <text x="74" y="66" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">
              <SciSvgText text="Em = NBSω" />
            </text>
            <text x="159" y="154" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">
              <SciSvgText text="有效值 E = Em/√2 → 算电热 Q、电表读数、耐压找 Em" />
            </text>
            <text x="159" y="176" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">
              <SciSvgText text="平均值 Ē = NΔΦ/Δt → 算电量 q = NΔΦ/R总 唯一合法" />
            </text>

            {/* Right: Ideal Transformer */}
            <rect x="318" y="16" width="306" height="188" rx="10" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="471" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              理想变压器：原决定副电压，副决定原电流与功率
            </text>
            {/* Iron core */}
            <rect x="424" y="56" width="84" height="82" fill="none" stroke="#475569" strokeWidth="6" />
            {/* Primary coil */}
            <line x1="364" y1="72" x2="424" y2="72" stroke="#0e7490" strokeWidth="2" />
            <line x1="364" y1="122" x2="424" y2="122" stroke="#0e7490" strokeWidth="2" />
            <text x="382" y="102" textAnchor="middle" fill="#0e7490" fontSize="11" fontWeight="700"><SciSvgText text="U₁, n₁" /></text>
            {/* Secondary coil */}
            <line x1="508" y1="72" x2="572" y2="72" stroke="#b45309" strokeWidth="2" />
            <line x1="508" y1="122" x2="572" y2="122" stroke="#b45309" strokeWidth="2" />
            <rect x="572" y="80" width="24" height="34" fill="#ffffff" stroke="#b45309" strokeWidth="1.6" />
            <text x="546" y="102" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700"><SciSvgText text="U₂, n₂" /></text>

            <text x="471" y="166" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700">
              <SciSvgText text="U1/U2 = n1/n2  |  I1/I2 = n2/n1 (单副线圈)  |  P入 = P出" />
            </text>
            <text x="471" y="186" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="600">
              远距离输电降损：P损 = (P输/U输)² R线（提高输电电压最关键）
            </text>
          </svg>
        </DiagramStage>
      );

    case 'thermo':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 225" className="w-full h-auto">
            <DiagramSvgDefs prefix="thm" />
            <rect x="0" y="0" width="640" height="225" rx="10" fill="#ffffff" />

            {/* Left: p-V curves */}
            <rect x="16" y="16" width="290" height="192" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="161" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              p-V 图像（面积 = 气体做功 W）
            </text>
            <line x1="50" y1="48" x2="50" y2="186" stroke="#475569" strokeWidth="1.4" markerStart="url(#thm-arr-slate)" />
            <line x1="50" y1="186" x2="288" y2="186" stroke="#475569" strokeWidth="1.4" markerEnd="url(#thm-arr-slate)" />
            <text x="42" y="54" textAnchor="end" fill="#475569" fontSize="10.5" fontWeight="700">p</text>
            <text x="288" y="200" textAnchor="end" fill="#475569" fontSize="10.5" fontWeight="700">V</text>

            {/* Two isotherms T2 > T1 */}
            <path d="M 76,58 Q 112,116 250,148" fill="none" stroke="#dc2626" strokeWidth="2.4" />
            <text x="236" y="138" fill="#dc2626" fontSize="10" fontWeight="700">T₂ (高温)</text>
            <path d="M 68,88 Q 100,144 242,172" fill="none" stroke="#0e7490" strokeWidth="2.2" strokeDasharray="4 2" />
            <text x="236" y="165" fill="#0e7490" fontSize="10" fontWeight="700">T₁</text>
            <text x="165" y="198" textAnchor="middle" fill="#15803d" fontSize="10" fontWeight="600">
              等温压缩(降温)放热、膨胀吸热；绝热压缩 T 必升!
            </text>

            {/* Right: Piston Cylinder + Laws */}
            <rect x="322" y="16" width="302" height="192" rx="10" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="473" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              导热汽缸活塞受力平衡 + 热力学第一定律
            </text>
            {/* Cylinder */}
            <path d="M 356,56 L 356,164 L 424,164 L 424,56" fill="#ffffff" stroke="#475569" strokeWidth="2.5" />
            <rect x="358" y="88" width="64" height="14" fill="#94a3b8" stroke="#334155" />
            <text x="390" y="132" textAnchor="middle" fill="#0e7490" fontSize="10" fontWeight="700">气体 p</text>
            <line x1="390" y1="62" x2="390" y2="85" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#thm-arr-red)" />
            <text x="434" y="76" fill="#dc2626" fontSize="9.5" fontWeight="700">p₀S + mg</text>
            <line x1="390" y1="120" x2="390" y2="104" stroke="#15803d" strokeWidth="1.8" markerEnd="url(#thm-arr-emerald)" />

            <text x="442" y="112" fill="#0f172a" fontSize="10.5" fontWeight="700">pS = p₀S + mg</text>
            <text x="442" y="136" fill="#15803d" fontSize="10.5" fontWeight="700">ΔU = W + Q</text>
            <text x="442" y="158" fill="#b45309" fontSize="10">导热缓慢 → T不变 → ΔU=0</text>
            <text x="442" y="180" fill="#475569" fontSize="10">理想气体状态方程：pV/T = C</text>
          </svg>
        </DiagramStage>
      );

    case 'atom':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 225" className="w-full h-auto">
            <DiagramSvgDefs prefix="atm" />
            <rect x="0" y="0" width="640" height="225" rx="10" fill="#ffffff" />

            {/* Left: Bohr energy levels */}
            <rect x="16" y="16" width="290" height="192" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="161" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              氢原子玻尔能级跃迁（Eₙ = −13.6/n² eV）
            </text>
            {[
              { n: '∞', e: '0 eV (电离)', y: 56 },
              { n: '4', e: '−0.85', y: 78 },
              { n: '3', e: '−1.51', y: 102 },
              { n: '2', e: '−3.40', y: 134 },
              { n: '1', e: '−13.60 eV', y: 176 },
            ].map((lv) => (
              <g key={lv.n}>
                <line x1="68" y1={lv.y} x2="210" y2={lv.y} stroke="#0e7490" strokeWidth="1.6" />
                <text x="62" y={lv.y + 4} textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">n={lv.n}</text>
                <text x="218" y={lv.y + 4} fill="#334155" fontSize="9.5">{lv.e}</text>
              </g>
            ))}
            <line x1="120" y1="78" x2="120" y2="174" stroke="#dc2626" strokeWidth="2" markerEnd="url(#atm-arr-red)" />
            <line x1="150" y1="78" x2="150" y2="132" stroke="#15803d" strokeWidth="2" markerEnd="url(#atm-arr-emerald)" />
            <text x="161" y="198" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">
              一群 n=4 跃迁辐射 C₄²=6 种；单个最多 3 种光子
            </text>

            {/* Right: Photoelectric Ek - nu */}
            <rect x="322" y="16" width="302" height="192" rx="10" fill="#fffbeb" stroke="#fde68a" />
            <text x="473" y="38" textAnchor="middle" fill="#b45309" fontSize="11.5" fontWeight="700">
              <SciSvgText text="光电效应 Ek-ν 图像：Ek = hν − W₀" />
            </text>
            <line x1="364" y1="54" x2="364" y2="180" stroke="#475569" strokeWidth="1.3" markerStart="url(#atm-arr-slate)" />
            <line x1="352" y1="130" x2="588" y2="130" stroke="#475569" strokeWidth="1.3" markerEnd="url(#atm-arr-slate)" />
            <line x1="364" y1="168" x2="554" y2="62" stroke="#b45309" strokeWidth="2.5" />
            <line x1="364" y1="168" x2="432" y2="130" stroke="#b45309" strokeWidth="1.8" strokeDasharray="3 3" />
            <circle cx="432" cy="130" r="4" fill="#dc2626" />
            <text x="436" y="144" fill="#dc2626" fontSize="10" fontWeight="700"><SciSvgText text="ν_c (极限频率)" /></text>
            <text x="372" y="176" fill="#0e7490" fontSize="10" fontWeight="700">−W₀ (逸出功)</text>
            <text x="530" y="92" fill="#b45309" fontSize="10.5" fontWeight="700">斜率 = h</text>
            <text x="473" y="196" textAnchor="middle" fill="#475569" fontSize="10">
              <SciSvgText text="遏止电压 eU_c = E_km；饱和光电流只正比于光强" />
            </text>
          </svg>
        </DiagramStage>
      );

    case 'lab_phy':
      return (
        <div className="space-y-3">
          <DiagramModeTabs
            tone="cyan"
            active={labTab}
            onChange={(k) => setLabTab(k as typeof labTab)}
            tabs={[
              { key: 'caliper', label: '1. 游标卡尺(不估读) & 螺旋测微器(必须估读)' },
              { key: 'meter', label: '2. 纸带逐差法 Δx=aT² & 测电源 E、r 图像' },
            ]}
          />
          {labTab === 'caliper' ? (
            <DiagramStage maxWidthClass="max-w-[740px]">
              <svg viewBox="0 0 640 220" className="w-full h-auto">
                <rect x="0" y="0" width="640" height="220" rx="10" fill="#ffffff" />

                {/* Top: Vernier Caliper Scale */}
                <rect x="16" y="16" width="608" height="90" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
                <text x="28" y="34" fill="#0e7490" fontSize="11" fontWeight="700">
                  游标卡尺读数规则：主尺整毫米 + 对齐格数 × 精度 (10分度0.1 / 20分度0.05 / 50分度0.02mm) · 不估读!
                </text>
                <line x1="40" y1="62" x2="460" y2="62" stroke="#334155" strokeWidth="1.5" />
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((mm) => (
                  <g key={mm}>
                    <line x1={60 + mm * 28} y1="62" x2={60 + mm * 28} y2={mm % 5 === 0 ? 46 : 54} stroke="#334155" strokeWidth="1.3" />
                    {mm % 5 === 0 && (
                      <text x={60 + mm * 28} y="44" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="700">
                        {mm / 10} cm
                      </text>
                    )}
                  </g>
                ))}
                {/* Vernier zero between 2 and 3mm -> 2 + 4*0.1 = 2.4mm */}
                <rect x="128" y="66" width="160" height="26" fill="#ecfeff" stroke="#0e7490" strokeWidth="1.2" />
                <text x="480" y="74" fill="#15803d" fontSize="11" fontWeight="700">例：主尺 2 mm + 第 4 格对齐</text>
                <text x="480" y="92" fill="#0e7490" fontSize="11" fontWeight="700">= 2.4 mm（10分度不补0）</text>

                {/* Bottom: Micrometer Screw Gauge */}
                <rect x="16" y="116" width="608" height="90" rx="8" fill="#fffbeb" stroke="#fde68a" />
                <text x="28" y="136" fill="#b45309" fontSize="11" fontWeight="700">
                  螺旋测微器：固定刻度(含0.5mm半刻度) + 可动刻度 × 0.01 mm · 必须估读到千分位 (×.××× mm)!
                </text>
                <rect x="40" y="148" width="180" height="44" fill="#ffffff" stroke="#475569" strokeWidth="1.3" />
                <line x1="40" y1="170" x2="220" y2="170" stroke="#334155" strokeWidth="1.4" />
                {[0, 1, 2, 3].map((v) => (
                  <g key={v}>
                    <line x1={65 + v * 36} y1="170" x2={65 + v * 36} y2="155" stroke="#0f172a" strokeWidth="1.4" />
                    <line x1={83 + v * 36} y1="170" x2={83 + v * 36} y2="180" stroke="#dc2626" strokeWidth="1.4" />
                  </g>
                ))}
                <text x="240" y="168" fill="#dc2626" fontSize="11" fontWeight="700">最易丢分点：漏看下方 0.5 mm 半刻度线!</text>
                <text x="240" y="188" fill="#0f172a" fontSize="10.5">如：3.5 mm + 24.5×0.01 = 3.745 mm</text>
              </svg>
            </DiagramStage>
          ) : (
            <DiagramStage maxWidthClass="max-w-[740px]">
              <svg viewBox="0 0 640 215" className="w-full h-auto">
                <DiagramSvgDefs prefix="lbm" />
                <rect x="0" y="0" width="640" height="215" rx="10" fill="#ffffff" />
                <rect x="16" y="16" width="608" height="72" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
                <text x="320" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
                  打点纸带 6 段逐差法：a = [(x₄+x₅+x₆) − (x₁+x₂+x₃)] / (9T²)  (防只用首尾丢数据!)
                </text>
                <text x="320" y="64" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700">
                  <SciSvgText text="某计数点瞬时速度：v_n = (x_n + x_{n+1}) / (2T)（每隔 4 个点取计数点时 T = 0.1 s）" />
                </text>

                <rect x="16" y="102" width="608" height="96" rx="8" fill="#ecfeff" stroke="#a5f3fc" />
                <text x="320" y="128" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
                  测电源电动势 E 与内阻 r：纵轴截距 = E，斜率绝对值 |k| = r (或 r + R₀)
                </text>
                <text x="320" y="154" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">
                  误差：电压表接在电源两端(相对电源外接) → 测得 E偏小, r偏小；电流表串联干路(内接) → E准, r测 = r真 + RA
                </text>
                <text x="320" y="178" textAnchor="middle" fill="#475569" fontSize="10">
                  U 轴不从 0 开始截断时，斜率仍等于 r，但算 ΔU/ΔI 不可直接用截距比纵坐标值!
                </text>
              </svg>
            </DiagramStage>
          )}
        </div>
      );

    /* Core Physics Diagrams upgraded from 440x120 to crisp vector diagrams */
    case 'incline':
    case 'energy':
    case 'collide':
    case 'centripetal':
    case 'efield':
    case 'lorentz':
    case 'emind':
    case 'optics':
    case 'sensor':
    case 'relativity': {
      // Dedicated crystal-clear vector graphics per kind
      if (kind === 'incline') {
        return (
          <DiagramStage maxWidthClass="max-w-[700px]">
            <svg viewBox="0 0 600 220" className="w-full h-auto">
              <DiagramSvgDefs prefix="inc" />
              <rect x="0" y="0" width="600" height="220" rx="10" fill="#ffffff" />
              <polygon points="48,185 330,185 330,62" fill="#e2e8f0" stroke="#475569" strokeWidth="1.8" />
              <text x="96" y="176" fill="#334155" fontSize="11.5" fontWeight="700">θ</text>
              <g transform="translate(198,118) rotate(-23.5)">
                <rect x="-26" y="-18" width="52" height="32" rx="4" fill="#ecfeff" stroke="#0e7490" strokeWidth="2" />
                <line x1="0" y1="0" x2="0" y2="-66" stroke="#15803d" strokeWidth="2.4" markerEnd="url(#inc-arr-emerald)" />
                <text x="8" y="-54" fill="#15803d" fontSize="12" fontWeight="700">
                  <SciSvgText text="F_N" />
                </text>
                <line x1="0" y1="0" x2="64" y2="0" stroke="#b45309" strokeWidth="2.4" markerEnd="url(#inc-arr-amber)" />
                <text x="50" y="-8" fill="#b45309" fontSize="12" fontWeight="700">f</text>
              </g>
              <line x1="198" y1="118" x2="198" y2="198" stroke="#dc2626" strokeWidth="2.4" markerEnd="url(#inc-arr-red)" />
              <text x="206" y="196" fill="#dc2626" fontSize="12" fontWeight="700">mg</text>

              <rect x="354" y="24" width="228" height="170" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
              <text x="468" y="48" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">正交分解黄金坐标系</text>
              <text x="368" y="78" fill="#0f172a" fontSize="11" fontWeight="700">1. 沿斜面向下：mg sinθ − f = ma</text>
              <text x="368" y="104" fill="#15803d" fontSize="11" fontWeight="700">
                <SciSvgText text="2. 垂直斜面：F_N = mg cosθ" />
              </text>
              <text x="368" y="130" fill="#b45309" fontSize="10.5" fontWeight="700">3. 匀速/静止判定：μ ≥ tanθ 锁死</text>
              <text x="368" y="156" fill="#dc2626" fontSize="10.5">
                <SciSvgText text="防雷：有外斜拉力 F 时，F_N ≠ mg cosθ!" />
              </text>
            </svg>
          </DiagramStage>
        );
      }

      if (kind === 'efield' || kind === 'lorentz' || kind === 'emind' || kind === 'optics') {
        const meta: Record<string, { title: string; r1: string; r2: string; r3: string; visual: React.ReactNode }> = {
          efield: {
            title: '电场力(E)与电势(φ)双维对比',
            r1: '实线 E（力）：顺电场线电势必定降低',
            r2: '虚线 φ（能）：电场线处处 ⊥ 等势面',
            r3: 'W_AB = qU_AB = E_pA − E_pB（正负号全代）',
            visual: (
              <g>
                <circle cx="110" cy="112" r="16" fill="#fee2e2" stroke="#dc2626" strokeWidth="2" />
                <text x="110" y="117" textAnchor="middle" fill="#dc2626" fontSize="12" fontWeight="700">+Q</text>
                <circle cx="110" cy="112" r="46" fill="none" stroke="#1d4ed8" strokeDasharray="4 3" strokeWidth="1.6" />
                <circle cx="110" cy="112" r="78" fill="none" stroke="#1d4ed8" strokeDasharray="4 3" strokeWidth="1.6" />
                <line x1="126" y1="112" x2="232" y2="112" stroke="#b45309" strokeWidth="2" markerEnd="url(#gen-arr-amber)" />
                <line x1="122" y1="100" x2="205" y2="48" stroke="#b45309" strokeWidth="1.8" markerEnd="url(#gen-arr-amber)" />
                <line x1="122" y1="124" x2="205" y2="176" stroke="#b45309" strokeWidth="1.8" markerEnd="url(#gen-arr-amber)" />
              </g>
            ),
          },
          lorentz: {
            title: '洛伦兹力匀速圆周“找圆心、定半径、算圆心角”',
            r1: '半径 r = mv / (qB)（洛伦兹力永不做功）',
            r2: '周期 T = 2πm / (qB)（与速率 v 无关！）',
            r3: 't = (θ / 2π)·T（入射出射速度垂线交点=圆心）',
            visual: (
              <g>
                <rect x="28" y="34" width="218" height="156" rx="8" fill="#f0f9ff" stroke="#bae6fd" />
                <text x="44" y="54" fill="#1d4ed8" fontSize="11" fontWeight="700">× B (垂直纸面向里)</text>
                <path d="M 54,162 A 90,90 0 0,1 196,68" fill="none" stroke="#0e7490" strokeWidth="2.8" />
                <circle cx="144" cy="162" r="4" fill="#b45309" />
                <text x="150" y="176" fill="#b45309" fontSize="10.5" fontWeight="700">圆心 O</text>
                <line x1="144" y1="162" x2="54" y2="162" stroke="#b45309" strokeDasharray="3 3" strokeWidth="1.5" />
                <line x1="144" y1="162" x2="196" y2="68" stroke="#b45309" strokeDasharray="3 3" strokeWidth="1.5" />
              </g>
            ),
          },
          emind: {
            title: '电磁感应“动生/感生 + 动量/焦耳热”总枢纽',
            r1: '动生电动势 E = BLv（右手定则判电流指向）',
            r2: '过截面电荷量 q = nΔΦ / R总（独立于速度过程）',
            r3: '焦耳热 Q：动能定理/能量守恒（匀速时 Q=W外）',
            visual: (
              <g>
                <line x1="36" y1="68" x2="250" y2="68" stroke="#475569" strokeWidth="2.4" />
                <line x1="36" y1="154" x2="250" y2="154" stroke="#475569" strokeWidth="2.4" />
                <rect x="28" y="92" width="16" height="38" fill="#fff7ed" stroke="#c2410c" strokeWidth="2" />
                <text x="52" y="115" fill="#c2410c" fontSize="11" fontWeight="700">R</text>
                <line x1="36" y1="68" x2="36" y2="92" stroke="#475569" strokeWidth="2.4" />
                <line x1="36" y1="130" x2="36" y2="154" stroke="#475569" strokeWidth="2.4" />
                <rect x="172" y="58" width="10" height="106" rx="2" fill="#0e7490" />
                <line x1="184" y1="111" x2="236" y2="111" stroke="#15803d" strokeWidth="2.2" markerEnd="url(#gen-arr-emerald)" />
                <text x="210" y="102" fill="#15803d" fontSize="11" fontWeight="700">v</text>
              </g>
            ),
          },
          optics: {
            title: '几何光学折射定律与全反射临界角',
            r1: '光密 → 光疏 且 入射角 θ ≥ C 才发生全反射',
            r2: '临界角公式：sin C = 1 / n（只看折射率）',
            r3: '红光 f小 n小 C大偏折小；紫光 n大 C小偏折大',
            visual: (
              <g>
                <rect x="28" y="112" width="220" height="72" fill="#ecfeff" />
                <line x1="28" y1="112" x2="248" y2="112" stroke="#0284c7" strokeWidth="2" />
                <text x="40" y="100" fill="#475569" fontSize="10.5">空气 (n=1)</text>
                <text x="40" y="132" fill="#0e7490" fontSize="10.5" fontWeight="700">介质 (n＞1)</text>
                <line x1="138" y1="42" x2="138" y2="180" stroke="#94a3b8" strokeDasharray="3 3" />
                <line x1="68" y1="176" x2="138" y2="112" stroke="#dc2626" strokeWidth="2.2" markerEnd="url(#gen-arr-red)" />
                <line x1="138" y1="112" x2="208" y2="176" stroke="#dc2626" strokeWidth="2.2" markerEnd="url(#gen-arr-red)" />
              </g>
            ),
          },
        };
        const m = meta[kind];
        return (
          <DiagramStage maxWidthClass="max-w-[700px]">
            <svg viewBox="0 0 600 220" className="w-full h-auto">
              <DiagramSvgDefs prefix="gen" />
              <rect x="0" y="0" width="600" height="220" rx="10" fill="#ffffff" />
              {m.visual}
              <rect x="272" y="24" width="310" height="172" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
              <text x="427" y="50" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">{m.title}</text>
              <text x="288" y="84" fill="#0f172a" fontSize="10.5" fontWeight="700"><SciSvgText text={`1. ${m.r1}`} /></text>
              <text x="288" y="116" fill="#b45309" fontSize="10.5" fontWeight="700"><SciSvgText text={`2. ${m.r2}`} /></text>
              <text x="288" y="148" fill="#15803d" fontSize="10.5" fontWeight="700"><SciSvgText text={`3. ${m.r3}`} /></text>
            </svg>
          </DiagramStage>
        );
      }

      // Default remaining physics cards (`energy`, `collide`, `centripetal`, `sensor`, `relativity`)
      const boxes: Record<string, { title: string; lines: string[]; c: string }> = {
        energy: {
          title: '功与能量转换双定理网络',
          c: '#0e7490',
          lines: [
            '1. 动能定理：W总 = W_G + W弹 + W其它 = ΔEk（所有过程通用，不用管中间曲线细节）',
            '2. 机械能守恒：只有重力/系统内弹力做功（或 W其它 = 0）⇒ ΔEp + ΔEk = 0',
            '3. 除重弹外其它力做功：W其它 = ΔE机；摩擦力生热 Q = f·Δx相对',
          ],
        },
        collide: {
          title: '动量守恒与三类碰撞极值模型',
          c: '#b45309',
          lines: [
            '1. 系统合外力为零（或内力远大于外力）⇒ m₁v₁ + m₂v₂ = m₁v₁′ + m₂v₂′',
            '2. 弹性碰撞 (e=1)：v₁′ = [(m₁−m₂)v₁ + 2m₂v₂]/(m₁+m₂)，等质量交换速度',
            '3. 完全非弹性碰撞：共速 v共 ⇒ 动能损失 ΔEk 最大，等效为弹簧最大压缩/最短高度!',
          ],
        },
        centripetal: {
          title: '圆周临界 & 天体“高轨低速大周期”规律',
          c: '#1d4ed8',
          lines: [
            '1. 竖直圆最高点：绳/外轨道临界 v_min = √(gR)；杆/双轨临界 v_min = 0（可支撑）',
            '2. 卫星参数口诀：GMm/r² = mv²/r ⇒ v = √(GM/r), ω = √(GM/r³), T = 2π√(r³/GM)',
            '3. 卫星变轨：近地点加速做离心进高轨；高轨半径大机械能大但速度小，同一点加速度只看 r!',
          ],
        },
        sensor: {
          title: '传感器与闭合电路“串反并同”动态判据',
          c: '#0e7490',
          lines: [
            '1. 核心转化链路：非电学量（力/热/光/磁）→ R/C 参数变化 → 闭合电路电流电压变化',
            '2. 高频敏感元件：NTC 热敏电阻 T↑ → R↓ | 光敏电阻光照↑ → R↓ | 金属热电阻 T↑ → R↑',
            '3. 串反并同快速判断：某传感器 R↑ 时，与其串联的电表读数↓，与其并联的电表读数↑',
          ],
        },
        relativity: {
          title: '狭义相对论时空观 & 电磁波谱',
          c: '#6d28d9',
          lines: [
            '1. 两条基本假设：物理规律在所有惯性系等效 + 真空中光速 c 恒定不变（与光源观察者无关）',
            '2. 动钟变慢 Δt = Δτ/√(1−v²/c²) | 动尺缩短 l = l₀√(1−v²/c²)（只沿相对运动方向缩短）',
            '3. 质能方程 ΔE = Δmc² ；电磁波为横波可在真空传播：无线电 → 红外 → 可见 → 紫外 → X → γ',
          ],
        },
      };
      const bx = boxes[kind] || boxes.energy;
      return (
        <DiagramStage maxWidthClass="max-w-[720px]">
          <svg viewBox="0 0 600 185" className="w-full h-auto">
            <rect x="0" y="0" width="600" height="185" rx="10" fill="#ffffff" />
            <rect x="16" y="16" width="568" height="153" rx="10" fill="#f8fafc" stroke={bx.c} strokeWidth="1.5" />
            <text x="32" y="44" fill={bx.c} fontSize="12.5" fontWeight="700">{bx.title}</text>
            {bx.lines.map((ln, idx) => (
              <text key={idx} x="32" y={76 + idx * 32} fill="#1e293b" fontSize="11" fontWeight="600">
                <SciSvgText text={ln} />
              </text>
            ))}
          </svg>
        </DiagramStage>
      );
    }
  }
};
