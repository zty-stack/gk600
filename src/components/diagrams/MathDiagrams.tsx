import React, { useState } from 'react';
import { SciSvgText } from '../../utils/sciText';
import { DiagramModeTabs, DiagramStage, DiagramSvgDefs } from './DiagramShell';

/* ============================================================================
 * 1. 750进阶数学：指对同构切线放缩 + 极值点偏移 F(x)=f(x)−f(2x₀−x)
 * ============================================================================ */
export const MathDerivHomomorphDiagram: React.FC = () => {
  const [tab, setTab] = useState<'tangent' | 'offset'>('tangent');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="blue"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'tangent', label: '1. 切线放缩母式 eˣ ≥ x+1 & ln x ≤ x−1' },
          { key: 'offset', label: '2. 极值点偏移对称构造 F(x)=f(x)−f(2x₀−x)' },
        ]}
      />

      {tab === 'tangent' ? (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 235" className="w-full h-auto">
            <DiagramSvgDefs prefix="mtn" />
            <rect x="0" y="0" width="640" height="235" rx="10" fill="#ffffff" />
            <rect x="44" y="20" width="290" height="190" fill="url(#mtn-grid)" />

            {/* Coordinate axes (origin around (130, 145)) */}
            <line x1="130" y1="22" x2="130" y2="210" stroke="#475569" strokeWidth="1.4" markerStart="url(#mtn-arr-slate)" />
            <line x1="48" y1="145" x2="332" y2="145" stroke="#475569" strokeWidth="1.4" markerEnd="url(#mtn-arr-slate)" />
            <text x="122" y="158" textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">O</text>

            {/* y = x + 1 and y = x - 1 dashed symmetry y = x */}
            <line x1="70" y1="205" x2="255" y2="20" stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.2" />
            <text x="252" y="34" fill="#64748b" fontSize="10">y=x</text>

            {/* e^x curve (passes through (130, 115) tangent to y=x+1) */}
            <path d="M 55,141 Q 106,136 130,115 T 185,30" fill="none" stroke="#1d4ed8" strokeWidth="2.6" />
            <line x1="65" y1="180" x2="215" y2="30" stroke="#dc2626" strokeWidth="1.8" />
            <circle cx="130" cy="115" r="4" fill="#dc2626" />
            <text x="190" y="42" fill="#1d4ed8" fontSize="10.5" fontWeight="700">y = eˣ</text>
            <text x="218" y="64" fill="#dc2626" fontSize="10" fontWeight="700">y = x + 1</text>

            {/* ln x curve (passes through (160, 145) tangent to y=x-1) */}
            <path d="M 146,204 Q 152,155 160,145 T 288,92" fill="none" stroke="#15803d" strokeWidth="2.6" />
            <line x1="104" y1="201" x2="256" y2="49" stroke="#b45309" strokeWidth="1.8" />
            <circle cx="160" cy="145" r="4" fill="#b45309" />
            <text x="286" y="88" fill="#15803d" fontSize="10.5" fontWeight="700">y = ln x</text>
            <text x="252" y="132" fill="#b45309" fontSize="10" fontWeight="700">y = x − 1</text>

            {/* Right Rule Card */}
            <rect x="352" y="20" width="272" height="190" rx="10" fill="#eff6ff" stroke="#bfdbfe" />
            <text x="488" y="46" textAnchor="middle" fill="#1d4ed8" fontSize="12" fontWeight="700">
              指对跨界同构三大核心母式
            </text>
            <text x="368" y="76" fill="#0f172a" fontSize="11" fontWeight="700">
              <SciSvgText text="1. eˣ ≥ x + 1 (x=0 取等) ⇒ 压轴必背放缩" />
            </text>
            <text x="368" y="102" fill="#15803d" fontSize="11" fontWeight="700">
              2. ln x ≤ x − 1 (x=1 取等) ⇒ 上界切线放缩
            </text>
            <text x="368" y="130" fill="#dc2626" fontSize="10.5" fontWeight="700">
              <SciSvgText text="3. 跨界同构母式：x·eˣ = e^{x+ln x}" />
            </text>
            <text x="368" y="156" fill="#475569" fontSize="10">
              化为 f(A) ≥ f(B) 且证单调性去壳；隐零点必须
            </text>
            <text x="368" y="176" fill="#475569" fontSize="10">
              <SciSvgText text="用 e^{x₀} = g(x₀) 消指变多项式再求最值!" />
            </text>
          </svg>
        </DiagramStage>
      ) : (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="mof" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />
            <line x1="56" y1="24" x2="56" y2="196" stroke="#475569" strokeWidth="1.4" markerStart="url(#mof-arr-slate)" />
            <line x1="46" y1="184" x2="346" y2="184" stroke="#475569" strokeWidth="1.4" markerEnd="url(#mof-arr-slate)" />

            {/* Asymmetric curve steeper on left, flatter on right */}
            <path d="M 74,40 Q 124,185 162,158 Q 212,126 324,84" fill="none" stroke="#1d4ed8" strokeWidth="2.8" />
            {/* Extremum x0 */}
            <line x1="138" y1="36" x2="138" y2="184" stroke="#b45309" strokeDasharray="4 3" strokeWidth="1.6" />
            <text x="138" y="198" textAnchor="middle" fill="#b45309" fontSize="10.5" fontWeight="700">x₀</text>

            {/* Horizontal level line y = y0 */}
            <line x1="56" y1="114" x2="290" y2="114" stroke="#15803d" strokeDasharray="4 2" strokeWidth="1.5" />
            <circle cx="94" cy="114" r="4" fill="#dc2626" />
            <text x="94" y="198" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">x₁</text>
            <circle cx="244" cy="114" r="4" fill="#dc2626" />
            <text x="244" y="198" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">x₂</text>

            {/* Symmetric mirror point 2x0 - x1 */}
            <circle cx="182" cy="114" r="3.5" fill="#64748b" />
            <text x="182" y="104" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="700">2x₀−x₁</text>

            <rect x="364" y="24" width="260" height="182" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="494" y="48" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">
              对称构造证明 x₁ + x₂ ＞ 2x₀ 标准四步
            </text>
            <text x="378" y="78" fill="#0f172a" fontSize="10.5" fontWeight="700">
              1. 令对称差函数 F(x) = f(x) − f(2x₀ − x)
            </text>
            <text x="378" y="104" fill="#15803d" fontSize="10.5" fontWeight="700">
              2. 求导判 F′(x) = f′(x) + f′(2x₀−x) 符号
            </text>
            <text x="378" y="130" fill="#b45309" fontSize="10.5" fontWeight="700">
              3. 得 F(x₁) ＞ F(x₀) = 0 ⇒ f(x₂) ＞ f(2x₀−x₁)
            </text>
            <text x="378" y="158" fill="#dc2626" fontSize="10.5" fontWeight="700">
              4. 结合右侧单调性直接推出 x₂ ＞ 2x₀ − x₁!
            </text>
            <text x="378" y="184" fill="#475569" fontSize="10">
              比值换元 t=x₂/x₁ 或 ALG 不等式需先 3 行证出再代
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. 750进阶数学：平移齐次化定点 + 新课标 19 题全概率马尔可夫状态转移
 * ============================================================================ */
export const MathConicNew19Diagram: React.FC = () => {
  const [tab, setTab] = useState<'homog' | 'markov'>('homog');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="blue"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'homog', label: '1. 平移齐次化 mx′+ny′=1 秒求定点 (2026预测)' },
          { key: 'markov', label: '2. 新课标第 19 题全概率递推 P_{n+1}=aPₙ+b' },
        ]}
      />

      {tab === 'homog' ? (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="mhg" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />

            {/* Ellipse & translated origin at right vertex A(2, 0) */}
            <line x1="28" y1="115" x2="338" y2="115" stroke="#64748b" strokeWidth="1.3" markerEnd="url(#mhg-arr-slate)" />
            <line x1="168" y1="24" x2="168" y2="206" stroke="#64748b" strokeWidth="1.3" markerStart="url(#mhg-arr-slate)" />
            {/* Shifted y'-axis at A(2, 0) */}
            <line x1="268" y1="24" x2="268" y2="206" stroke="#dc2626" strokeDasharray="4 3" strokeWidth="1.4" />
            <ellipse cx="168" cy="115" rx="100" ry="68" fill="#eff6ff" fillOpacity="0.45" stroke="#1d4ed8" strokeWidth="2.4" />

            {/* Vertex A and perpendicular chords AM, AN */}
            <circle cx="268" cy="115" r="4.5" fill="#dc2626" />
            <text x="276" y="130" fill="#dc2626" fontSize="10.5" fontWeight="700">A(2,0)→新原点O′</text>
            <circle cx="132" cy="51" r="4" fill="#15803d" />
            <text x="124" y="44" fill="#15803d" fontSize="10.5" fontWeight="700">M</text>
            <circle cx="114" cy="171" r="4" fill="#15803d" />
            <text x="104" y="186" fill="#15803d" fontSize="10.5" fontWeight="700">N</text>
            <line x1="268" y1="115" x2="132" y2="51" stroke="#0e7490" strokeWidth="1.8" />
            <line x1="268" y1="115" x2="114" y2="171" stroke="#0e7490" strokeWidth="1.8" />
            <line x1="138" y1="40" x2="108" y2="184" stroke="#b45309" strokeWidth="2.2" />
            <circle cx="122" cy="115" r="4.5" fill="#b45309" />
            <text x="122" y="106" textAnchor="end" fill="#b45309" fontSize="10" fontWeight="700">定点(2/7,0)</text>

            {/* Right Steps */}
            <rect x="356" y="20" width="268" height="190" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="490" y="44" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">平移齐次化 3 步通法</text>
            <text x="370" y="72" fill="#0f172a" fontSize="10.5" fontWeight="700">① 平移：x′=x−2, y′=y 把 A 移到新原点</text>
            <text x="370" y="96" fill="#15803d" fontSize="10.5" fontWeight="700">② 设弦：M′N′ 为 mx′ + ny′ = 1（“1”代换）</text>
            <text x="370" y="120" fill="#0e7490" fontSize="10.5" fontWeight="700">③ 齐次：除以 x′² 得 k₁·k₂ 或 k₁+k₂ 方程</text>
            <text x="370" y="144" fill="#b45309" fontSize="10.5" fontWeight="700">⇒ 直解 m=−7/12 ⇒ x′=−12/7</text>
            <text x="370" y="172" fill="#dc2626" fontSize="10.5" fontWeight="700">切记还原原坐标！x = x′+2 = 2/7</text>
          </svg>
        </DiagramStage>
      ) : (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 220" className="w-full h-auto">
            <DiagramSvgDefs prefix="mkv" />
            <rect x="0" y="0" width="640" height="220" rx="10" fill="#ffffff" />
            <text x="20" y="28" fill="#1d4ed8" fontSize="12" fontWeight="700">
              新课标第 19 题马尔可夫状态转移（如 2025 四川二卷：乒乓领先局数 / 传球递推）
            </text>

            {[
              { x: 42, lb: '甲落后 1 局 (−1)', sub: '设胜率 P₋₁ = ?', c: '#64748b' },
              { x: 236, lb: '平局 (0)', sub: 'P₀', c: '#0e7490' },
              { x: 430, lb: '甲领先 1 局 (+1)', sub: 'P₊₁ = p·1 + q·P₀', c: '#1d4ed8' },
            ].map((st) => (
              <g key={st.lb}>
                <rect x={st.x} y="62" width="166" height="62" rx="10" fill="#f8fafc" stroke={st.c} strokeWidth="1.8" />
                <text x={st.x + 83} y="88" textAnchor="middle" fill={st.c} fontSize="11.5" fontWeight="700">{st.lb}</text>
                <text x={st.x + 83} y="108" textAnchor="middle" fill="#334155" fontSize="10.5">{st.sub}</text>
              </g>
            ))}

            {/* Transitions */}
            <path d="M 208,80 L 234,80" stroke="#15803d" strokeWidth="2" markerEnd="url(#mkv-arr-emerald)" />
            <path d="M 402,80 L 428,80" stroke="#15803d" strokeWidth="2" markerEnd="url(#mkv-arr-emerald)" />
            <text x="415" y="72" textAnchor="middle" fill="#15803d" fontSize="10" fontWeight="700">p</text>
            <path d="M 428,108 L 402,108" stroke="#dc2626" strokeWidth="2" markerEnd="url(#mkv-arr-red)" />
            <text x="415" y="122" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">1−p</text>

            <rect x="42" y="144" width="554" height="58" rx="8" fill="#eff6ff" stroke="#bfdbfe" />
            <text x="319" y="166" textAnchor="middle" fill="#1d4ed8" fontSize="11" fontWeight="700">
              <SciSvgText text="通解策略：找步转移全概率关系 P_{n+1} = a·Pₙ + b → 待定系数构造等比数列 {Pₙ − c}" />
            </text>
            <text x="319" y="188" textAnchor="middle" fill="#b45309" fontSize="10.5" fontWeight="600">
              吸收态（如赢 2 局获胜结束）概率直接设为 1 或 0；同余/组合新定义必须先写 n=1,2,3 验证猜想再归纳!
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 3. 750进阶数学：极化恒等式 + 外接球补形 + 双对称周期与数论模 4
 * ============================================================================ */
export const MathGeoCombProDiagram: React.FC = () => {
  const [tab, setTab] = useState<'polar' | 'symmetry'>('polar');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="blue"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'polar', label: '1. 向量极化恒等式 PA·PB = PM² − ¼AB²' },
          { key: 'symmetry', label: '2. 导数双对称对偶周期 T=4|b−a| & 同余 mod 4' },
        ]}
      />

      {tab === 'polar' ? (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 220" className="w-full h-auto">
            <DiagramSvgDefs prefix="pol" />
            <rect x="0" y="0" width="640" height="220" rx="10" fill="#ffffff" />

            {/* Triangle PAB with midpoint M */}
            <polygon points="150,42 54,178 246,178" fill="#eff6ff" fillOpacity="0.6" stroke="#1d4ed8" strokeWidth="2" />
            <line x1="150" y1="42" x2="150" y2="178" stroke="#dc2626" strokeWidth="2.4" strokeDasharray="4 2" />
            <circle cx="150" cy="42" r="4.5" fill="#1d4ed8" />
            <text x="150" y="32" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">动点 P</text>
            <circle cx="54" cy="178" r="4" fill="#0f172a" />
            <text x="42" y="192" fill="#0f172a" fontSize="11" fontWeight="700">A</text>
            <circle cx="246" cy="178" r="4" fill="#0f172a" />
            <text x="252" y="192" fill="#0f172a" fontSize="11" fontWeight="700">B</text>
            <circle cx="150" cy="178" r="4.5" fill="#dc2626" />
            <text x="150" y="196" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">中点 M</text>
            <text x="158" y="120" fill="#dc2626" fontSize="10.5" fontWeight="700">|PM|</text>

            <rect x="282" y="24" width="340" height="172" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="452" y="50" textAnchor="middle" fill="#1d4ed8" fontSize="12" fontWeight="700">
              极化恒等式秒算动点数量积最值
            </text>
            <text x="298" y="80" fill="#dc2626" fontSize="12" fontWeight="700">
              PA · PB = |PM|² − ¼ |AB|²
            </text>
            <text x="298" y="108" fill="#0f172a" fontSize="10.5" fontWeight="600">
              • 当 AB 为定长弦时，只需求动点 P 到中点 M 最值!
            </text>
            <text x="298" y="134" fill="#15803d" fontSize="10.5" fontWeight="700">
              • 外接球口诀：三垂棱补长方体 2R = √(a²+b²+c²)
            </text>
            <text x="298" y="160" fill="#b45309" fontSize="10.5" fontWeight="600">
              • 正棱锥垂心在底心：R² = (h−R)² + r_底²
            </text>
          </svg>
        </DiagramStage>
      ) : (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 215" className="w-full h-auto">
            <rect x="0" y="0" width="640" height="215" rx="10" fill="#ffffff" />
            <rect x="20" y="20" width="290" height="175" rx="10" fill="#eff6ff" stroke="#bfdbfe" />
            <text x="165" y="46" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">
              轴对称 ⇄ 中心对称求导互换与周期
            </text>
            <text x="36" y="78" fill="#0f172a" fontSize="10.5" fontWeight="700">• f(a+x)=f(a−x) (轴) ⇒ f′ 中心对称 (a,0)</text>
            <text x="36" y="104" fill="#15803d" fontSize="10.5" fontWeight="700">• f(b+x)+f(b−x)=2c (心) ⇒ f′ 轴对称 x=b</text>
            <text x="36" y="134" fill="#dc2626" fontSize="11" fontWeight="700">• 一轴 + 一中心 ⇒ 周期 T = 4|b − a|</text>
            <text x="36" y="162" fill="#475569" fontSize="10">双轴 T = 2|b − a|；双中心 T = 2|b − a|</text>

            <rect x="330" y="20" width="290" height="175" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="475" y="46" textAnchor="middle" fill="#6d28d9" fontSize="11.5" fontWeight="700">
              新高考压轴数论不变量（mod 4）
            </text>
            <text x="346" y="78" fill="#0f172a" fontSize="10.5" fontWeight="700">• 任意偶数 (2k)² = 4k² ≡ 0 (mod 4)</text>
            <text x="346" y="104" fill="#15803d" fontSize="10.5" fontWeight="700">• 任意奇数 (2k+1)² = 4k(k+1)+1 ≡ 1 (mod 4)</text>
            <text x="346" y="134" fill="#dc2626" fontSize="11" fontWeight="700">⇒ 两平方之和模 4 不可能余 3!</text>
            <text x="346" y="162" fill="#475569" fontSize="10">配奇偶配对消除 (k(k+1) 永为偶数)</text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 4. 其余数学图像（立体几何 / 圆锥曲线 / 导数 / 正态分布 / 函数 / 数列 / 向量 / 集合）
 * ============================================================================ */
export const MathTopicDiagram: React.FC<{ kind: string }> = ({ kind }) => {
  switch (kind) {
    case 'deriv_homomorph':
      return <MathDerivHomomorphDiagram />;
    case 'conic_new19':
      return <MathConicNew19Diagram />;
    case 'geo_comb_pro':
      return <MathGeoCombProDiagram />;

    case 'solid3d':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="s3d" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />

            {/* Left: Cube ABCD-A1B1C1D1 with XYZ axes */}
            <rect x="16" y="16" width="290" height="198" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="161" y="36" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">
              正方体/四棱锥“建系 D-xyz &amp; 截面延拓”
            </text>
            {/* Isometric cube */}
            <polygon points="94,82 174,82 174,162 94,162" fill="none" stroke="#1d4ed8" strokeWidth="1.6" />
            <polygon points="128,58 208,58 208,138 128,138" fill="none" stroke="#94a3b8" strokeDasharray="4 3" strokeWidth="1.3" />
            <line x1="94" y1="82" x2="128" y2="58" stroke="#1d4ed8" strokeWidth="1.5" />
            <line x1="174" y1="82" x2="208" y2="58" stroke="#1d4ed8" strokeWidth="1.5" />
            <line x1="94" y1="162" x2="128" y2="138" stroke="#94a3b8" strokeDasharray="4 3" />
            <line x1="174" y1="162" x2="208" y2="138" stroke="#1d4ed8" strokeWidth="1.5" />
            {/* Axes from back-left D */}
            <line x1="128" y1="138" x2="128" y2="38" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#s3d-arr-red)" />
            <text x="122" y="44" textAnchor="end" fill="#dc2626" fontSize="10" fontWeight="700">z</text>
            <line x1="128" y1="138" x2="72" y2="178" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#s3d-arr-red)" />
            <text x="64" y="186" fill="#dc2626" fontSize="10" fontWeight="700">x</text>
            <line x1="128" y1="138" x2="246" y2="138" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#s3d-arr-red)" />
            <text x="252" y="142" fill="#dc2626" fontSize="10" fontWeight="700">y</text>
            <text x="161" y="202" textAnchor="middle" fill="#475569" fontSize="10">找三条两两垂直交线即建空间坐标系</text>

            {/* Right rules */}
            <rect x="322" y="16" width="302" height="198" rx="10" fill="#eff6ff" stroke="#bfdbfe" />
            <text x="473" y="44" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">
              大题第(1)问证明与第(2)问空间向量求角
            </text>
            <text x="338" y="74" fill="#0f172a" fontSize="10.5" fontWeight="700">
              1. 线面平行：找中位线或平行四边形构造线线平行
            </text>
            <text x="338" y="100" fill="#15803d" fontSize="10.5" fontWeight="700">
              2. 线面垂直：两条相交直线同时垂直 ⇒ 面⊥面
            </text>
            <text x="338" y="128" fill="#dc2626" fontSize="10.5" fontWeight="700">
              3. 二面角法向量：cosθ = ±(n₁·n₂)/(|n₁||n₂|)
            </text>
            <text x="338" y="154" fill="#b45309" fontSize="10.5" fontWeight="700">
              4. 线面角正弦：sinα = |cos&lt;l, n&gt;|（注意不是 cos!）
            </text>
            <text x="338" y="182" fill="#475569" fontSize="10">
              补形法外接球：长方体 2R=√(a²+b²+c²)；棱柱 R²=(h/2)²+r²
            </text>
          </svg>
        </DiagramStage>
      );

    case 'conic':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 220" className="w-full h-auto">
            <DiagramSvgDefs prefix="cnc" />
            <rect x="0" y="0" width="640" height="220" rx="10" fill="#ffffff" />

            {/* Ellipse */}
            <rect x="16" y="16" width="194" height="188" rx="10" fill="#eff6ff" stroke="#bfdbfe" />
            <text x="113" y="36" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">椭圆：PF₁+PF₂ = 2a</text>
            <ellipse cx="113" cy="100" rx="74" ry="42" fill="#ffffff" stroke="#1d4ed8" strokeWidth="2" />
            <circle cx="62" cy="100" r="3.5" fill="#dc2626" />
            <circle cx="164" cy="100" r="3.5" fill="#dc2626" />
            <polyline points="62,100 132,61 164,100" fill="none" stroke="#b45309" strokeWidth="1.6" />
            <text x="113" y="164" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">a² = b² + c² (e = c/a ＜ 1)</text>
            <text x="113" y="184" textAnchor="middle" fill="#15803d" fontSize="10">焦点三角形面积 b² tan(θ/2)</text>

            {/* Hyperbola */}
            <rect x="223" y="16" width="194" height="188" rx="10" fill="#fffbeb" stroke="#fde68a" />
            <text x="320" y="36" textAnchor="middle" fill="#b45309" fontSize="11.5" fontWeight="700">双曲线：|PF₁−PF₂| = 2a</text>
            <line x1="244" y1="146" x2="396" y2="54" stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.4" />
            <line x1="244" y1="54" x2="396" y2="146" stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.4" />
            <path d="M 278,56 Q 304,100 278,144" fill="none" stroke="#b45309" strokeWidth="2.2" />
            <path d="M 362,56 Q 336,100 362,144" fill="none" stroke="#b45309" strokeWidth="2.2" />
            <text x="320" y="164" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">c² = a² + b² (e ＞ 1)</text>
            <text x="320" y="184" textAnchor="middle" fill="#dc2626" fontSize="10">焦点到渐近线距离恒等于 b!</text>

            {/* Parabola */}
            <rect x="430" y="16" width="194" height="188" rx="10" fill="#f0fdf4" stroke="#86efac" />
            <text x="527" y="36" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">抛物线：y² = 2px (PF = PM)</text>
            <line x1="462" y1="52" x2="462" y2="148" stroke="#dc2626" strokeDasharray="3 2" strokeWidth="1.8" />
            <text x="454" y="64" textAnchor="end" fill="#dc2626" fontSize="10" fontWeight="700">准线</text>
            <path d="M 578,56 Q 444,100 578,144" fill="none" stroke="#15803d" strokeWidth="2.2" />
            <circle cx="526" cy="100" r="3.5" fill="#dc2626" />
            <text x="534" y="104" fill="#dc2626" fontSize="10" fontWeight="700">F</text>
            <text x="527" y="164" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">焦点弦 AB = x₁ + x₂ + p</text>
            <text x="527" y="184" textAnchor="middle" fill="#0e7490" fontSize="10">y₁y₂ = −p²；通径最短 = 2p</text>
          </svg>
        </DiagramStage>
      );

    case 'normal':
      return (
        <DiagramStage maxWidthClass="max-w-[700px]">
          <svg viewBox="0 0 600 220" className="w-full h-auto">
            <DiagramSvgDefs prefix="nrm" />
            <rect x="0" y="0" width="600" height="220" rx="10" fill="#ffffff" />
            <line x1="36" y1="176" x2="340" y2="176" stroke="#475569" strokeWidth="1.5" />
            {/* Outer 2-sigma shade */}
            <path
              d="M 52,174 Q 108,170 132,118 Q 162,38 188,38 Q 214,38 244,118 Q 268,170 324,174 Z"
              fill="#1d4ed8"
              fillOpacity="0.10"
            />
            {/* Inner 1-sigma shade */}
            <path
              d="M 140,176 L 140,100 Q 164,38 188,38 Q 212,38 236,100 L 236,176 Z"
              fill="#1d4ed8"
              fillOpacity="0.22"
            />
            <path
              d="M 52,174 Q 108,170 132,118 Q 162,38 188,38 Q 214,38 244,118 Q 268,170 324,174"
              fill="none"
              stroke="#1d4ed8"
              strokeWidth="2.6"
            />
            <line x1="188" y1="32" x2="188" y2="180" stroke="#b45309" strokeDasharray="4 3" strokeWidth="1.6" />
            <text x="188" y="196" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700">μ</text>
            <text x="140" y="196" textAnchor="middle" fill="#1d4ed8" fontSize="10">μ−σ</text>
            <text x="236" y="196" textAnchor="middle" fill="#1d4ed8" fontSize="10">μ+σ</text>
            <text x="188" y="138" textAnchor="middle" fill="#1e3a8a" fontSize="11" fontWeight="700">68.3%</text>

            <rect x="358" y="24" width="224" height="172" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="470" y="50" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">正态分布三大对称心法</text>
            <text x="372" y="80" fill="#0f172a" fontSize="10.5" fontWeight="700">1. 对称轴 x = μ，左右面积各 0.5</text>
            <text x="372" y="106" fill="#b45309" fontSize="10.5" fontWeight="700">2. σ 越小曲线越瘦高（更集中）</text>
            <text x="372" y="132" fill="#15803d" fontSize="10.5" fontWeight="700">3. 1σ≈0.683 | 2σ≈0.955 | 3σ≈0.997</text>
            <text x="372" y="160" fill="#dc2626" fontSize="10">例：P(X＞90)=0.2 ⇒ P(70≤X≤80)=0.3</text>
          </svg>
        </DiagramStage>
      );

    case 'deriv':
    case 'func':
    case 'vector':
    case 'sequence':
    case 'setlogic':
    case 'counting':
    default: {
      const m: Record<string, { title: string; cards: { h: string; b1: string; b2: string; c: string }[]; footer: string }> = {
        deriv: {
          title: '导数研究函数单调性、极值与切线核心模型',
          cards: [
            { h: '1. 定义域优先', b1: '含 ln x / 分式先锁 x＞0', b2: 'f′(x)＞0 增，f′(x)＜0 减', c: '#1d4ed8' },
            { h: '2. 极值与零点', b1: '极值点须 f′(x₀)=0', b2: '且左右变号（x³ 非极值）', c: '#b45309' },
            { h: '3. “在点” vs “过点”', b1: '过外部点 P 求切线：', b2: '先设切点 (x₀, f(x₀)) 再代 P', c: '#dc2626' },
          ],
          footer: '含参分类讨论导数根：先看能否因式分解，再按两根大小与区间端点比对，不可漏掉二次项系数 a=0 退化情况！',
        },
        func: {
          title: '函数四性图像矩阵：定义域 → 单调性 → 奇偶对称 → 周期',
          cards: [
            { h: '奇偶与对称性', b1: '奇函数 x=0 有定义必 f(0)=0', b2: 'f(a+x)=f(a−x) 对称轴 x=a', c: '#1d4ed8' },
            { h: '对勾函数 y=x+a/x', b1: 'a＞0 时在 (0,√a) 减', b2: '(√a,+∞) 增，最小值 2√a', c: '#15803d' },
            { h: '指对幂比大小', b1: '先判正负与 0/1 边界', b2: '再用中间量或单调函数', c: '#b45309' },
          ],
          footer: '抽象函数不等式或零点个数问题，一律先画简图（草图定交点）再严谨代数验证！',
        },
        vector: {
          title: '平面向量：基底分解 vs 建系坐标双路径',
          cards: [
            { h: '三点共线定比定理', b1: 'OP = λOA + μOB', b2: 'P,A,B 共线 ⇔ λ + μ = 1', c: '#1d4ed8' },
            { h: '坐标化降维打击', b1: '矩形/菱形/特殊角建系', b2: 'a·b = x₁x₂ + y₁y₂', c: '#0e7490' },
            { h: '极化与投影模型', b1: '投影向量 |a|cosθ·e_b', b2: '模长平方 |a+b|² 拆开算', c: '#15803d' },
          ],
          footer: '注意向量夹角区间为 [0, π]：a·b ＜ 0 含钝角与反向共线 180° 两种情况，求钝角必剔除共线反向！',
        },
        sequence: {
          title: '数列通项与求和 5 大经典模型',
          cards: [
            { h: '知 Sₙ 求 aₙ 必验首项', b1: 'aₙ = Sₙ − Sₙ₋₁ (n≥2)', b2: '再验 n=1 是否合一', c: '#dc2626' },
            { h: '递推构造等比/等差', b1: 'a_{n+1} = paₙ + q', b2: '构造 a_{n+1}+c = p(aₙ+c)', c: '#1d4ed8' },
            { h: '裂项相消 vs 错位相减', b1: '1/[n(n+k)] 裂项相消', b2: '等差×等比用错位相减', c: '#15803d' },
          ],
          footer: '数列错位相减务必乘公比 q 错位后检查首末两项系数，并用 n=1 和 n=2 反代检验答案！',
        },
        setlogic: {
          title: '集合、逻辑量词与基本不等式三步验',
          cards: [
            { h: '集合先查空集 ∅', b1: 'A ⊆ B 或 A∩B=A 含参时', b2: '第一步单独列出 A = ∅', c: '#dc2626' },
            { h: '充分必要 & 否定', b1: '“小推大”（子集推母集）', b2: '否定改量词不改大前提', c: '#1d4ed8' },
            { h: '基本不等式三查', b1: '一正二定三相等', b2: '多次放缩须同点取等!', c: '#15803d' },
          ],
          footer: '分式齐次化或常值代换（“1”的妙用：如 (1/a + 4/b)(a+b)）确保展开后积为定值。',
        },
        counting: {
          title: '计数原理、排列组合与二项式赋值',
          cards: [
            { h: '捆绑法 & 插空法', b1: '相邻先捆绑再内排', b2: '不相邻先排其余再插空', c: '#1d4ed8' },
            { h: '先分组后分配', b1: '平均分成 k 堆必除以 k!', b2: '消除顺序重复后再分配', c: '#dc2626' },
            { h: '二项式展开通项', b1: 'T_{r+1} = C_n^r a^{n-r} b^r', b2: '求系数和赋值 x=1 / −1', c: '#15803d' },
          ],
          footer: '注意区别“二项式系数（只看 C_n^r）”与“某项系数（含正负号与底数常数）”！',
        },
      };
      const cur = m[kind] || m.deriv;
      if (!cur) return null;
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 205" className="w-full h-auto">
            <rect x="0" y="0" width="640" height="205" rx="10" fill="#ffffff" />
            <text x="20" y="28" fill="#1d4ed8" fontSize="12" fontWeight="700">{cur.title}</text>
            {cur.cards.map((c, idx) => (
              <g key={c.h}>
                <rect x={20 + idx * 204} y="44" width="192" height="100" rx="8" fill="#f8fafc" stroke={c.c} strokeWidth="1.5" />
                <text x={116 + idx * 204} y="68" textAnchor="middle" fill={c.c} fontSize="11" fontWeight="700">
                  <SciSvgText text={c.h} />
                </text>
                <text x={116 + idx * 204} y="98" textAnchor="middle" fill="#334155" fontSize="10">
                  <SciSvgText text={c.b1} />
                </text>
                <text x={116 + idx * 204} y="120" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="600">
                  <SciSvgText text={c.b2} />
                </text>
              </g>
            ))}
            <rect x="20" y="156" width="600" height="34" rx="7" fill="#eff6ff" stroke="#bfdbfe" />
            <text x="320" y="177" textAnchor="middle" fill="#1e40af" fontSize="10.5" fontWeight="600">
              <SciSvgText text={cur.footer} />
            </text>
          </svg>
        </DiagramStage>
      );
    }
  }
};
