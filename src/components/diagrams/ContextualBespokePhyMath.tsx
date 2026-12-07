import React from 'react';
import { DiagramSvgDefs } from './DiagramShell';
import type { ContextualFigureEntry } from './ContextualBespokeChemBio';

export function getPhyMathBespokeFigure(itemId: string): ContextualFigureEntry | null {
  switch (itemId) {
    /* -------------------- PHYSICS BESPOKE -------------------- */
    case 'sc16x-phy-2':
      return {
        title: '复色光斜射平行玻璃砖双光束折射光路图',
        caption: 'a 光在玻璃砖内的偏折程度大于 b 光（折射角 r_a < r_b），两光束均平行射出。',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            <rect x="135" y="68" width="370" height="72" fill="#e0f2fe" fillOpacity="0.65" stroke="#0284c7" strokeWidth="2" />
            <text x="490" y="108" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0369a1">平行玻璃砖</text>

            <line x1="250" y1="22" x2="250" y2="180" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />

            <line x1="175" y1="22" x2="250" y2="68" stroke="#0f172a" strokeWidth="2.4" markerEnd={`url(#${p}-arr-slate)`} />
            <text x="172" y="34" fontSize="10" fontWeight="700" fill="#0f172a">复色光</text>

            <line x1="250" y1="68" x2="282" y2="140" stroke="#7c3aed" strokeWidth="2.2" />
            <line x1="282" y1="140" x2="342" y2="177" stroke="#7c3aed" strokeWidth="2.2" markerEnd={`url(#${p}-arr-violet)`} />
            <text x="348" y="182" fontSize="10.5" fontWeight="700" fill="#6d28d9">a 光</text>

            <line x1="250" y1="68" x2="312" y2="140" stroke="#dc2626" strokeWidth="2.2" />
            <line x1="312" y1="140" x2="372" y2="177" stroke="#dc2626" strokeWidth="2.2" markerEnd={`url(#${p}-arr-red)`} />
            <text x="378" y="176" fontSize="10.5" fontWeight="700" fill="#dc2626">b 光</text>
          </svg>
        ),
      };

    case 'sc11x-phy-open':
      return {
        title: '半无界匀强磁场（y ≥ 0）内带电粒子圆弧偏转示意',
        caption: '已知粒子质量 m、电荷量 +q、初速 v₀ 沿 +y 轴，磁场 B 垂直纸面向外（⊙）。',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            <rect x="85" y="24" width="380" height="126" fill="#eff6ff" fillOpacity="0.6" />
            <line x1="65" y1="150" x2="485" y2="150" stroke="#0f172a" strokeWidth="2" />
            <text x="490" y="154" fontSize="11" fontWeight="700" fill="#0f172a">x 轴</text>

            {[120, 190, 260, 330, 400].map((bx) =>
              [48, 88, 126].map((by) => (
                <g key={`${bx}-${by}`}>
                  <circle cx={bx} cy={by} r="6" fill="none" stroke="#60a5fa" strokeWidth="1.1" />
                  <circle cx={bx} cy={by} r="1.8" fill="#2563eb" />
                </g>
              ))
            )}
            <text x="415" y="42" fontSize="10.5" fontWeight="700" fill="#1d4ed8">B (⊙ 向外)</text>

            <path d="M 190 150 A 70 70 0 0 1 330 150" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="5 3" />
            <line x1="190" y1="150" x2="190" y2="95" stroke="#16a34a" strokeWidth="2.2" markerEnd={`url(#${p}-arr-emerald)`} />
            <text x="180" y="102" textAnchor="end" fontSize="11" fontWeight="700" fill="#15803d">v₀</text>
            <circle cx="190" cy="150" r="4.5" fill="#0f172a" />
            <text x="186" y="168" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">O</text>
            <circle cx="260" cy="150" r="3" fill="#475569" />
            <text x="260" y="168" textAnchor="middle" fontSize="10" fill="#475569">圆心</text>
          </svg>
        ),
      };

    case 'sc12-phy-open':
      return {
        title: '伏安法测电源电动势 E 和内阻 r 电路及 U–I 图线示意',
        caption: '注意：电压表直接并联在电源两端（相对于电源，电流表处于外接位置）。',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            <rect x="46" y="34" width="265" height="138" fill="none" stroke="#1e293b" strokeWidth="2" />
            <rect x="92" y="160" width="58" height="24" rx="4" fill="#ffffff" stroke="#cbd5e1" />
            <line x1="112" y1="162" x2="112" y2="182" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="126" y1="166" x2="126" y2="178" stroke="#0f172a" strokeWidth="3.5" />
            <text x="121" y="196" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">E, r</text>

            <circle cx="230" cy="172" r="14" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
            <text x="230" y="176" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d4ed8">A</text>

            <rect x="148" y="24" width="64" height="20" rx="3" fill="#fffbeb" stroke="#d97706" strokeWidth="1.8" />
            <text x="180" y="38" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">R (滑变)</text>

            <line x1="78" y1="104" x2="78" y2="172" stroke="#16a34a" strokeWidth="1.6" />
            <line x1="168" y1="104" x2="168" y2="172" stroke="#16a34a" strokeWidth="1.6" />
            <line x1="78" y1="104" x2="168" y2="104" stroke="#16a34a" strokeWidth="1.6" />
            <circle cx="123" cy="104" r="14" fill="#ffffff" stroke="#16a34a" strokeWidth="2" />
            <text x="123" y="108" textAnchor="middle" fontSize="11" fontWeight="800" fill="#15803d">V</text>

            <line x1="395" y1="28" x2="395" y2="172" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="395" y1="172" x2="595" y2="172" stroke="#1e293b" strokeWidth="1.8" />
            <text x="388" y="34" textAnchor="end" fontSize="11" fontWeight="700" fill="#0f172a">U</text>
            <text x="600" y="176" fontSize="11" fontWeight="700" fill="#0f172a">I</text>
            <line x1="395" y1="54" x2="555" y2="172" stroke="#dc2626" strokeWidth="2.4" />
            <line x1="395" y1="42" x2="578" y2="172" stroke="#94a3b8" strokeWidth="1.6" strokeDasharray="4 3" />
            <text x="404" y="42" fontSize="10" fill="#64748b">真实 vs 测量图线（思考大小关系）</text>
          </svg>
        ),
      };

    case 'sc-phy-2':
      return {
        title: '航天器圆轨道 Ⅰ → 椭圆转移轨道 Ⅱ → 圆轨道 Ⅲ 变轨图',
        render: (p) => (
          <svg viewBox="0 0 640 215" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="215" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="215" fill={`url(#${p}-grid)`} />

            <circle cx="235" cy="108" r="88" fill="none" stroke="#16a34a" strokeWidth="1.8" />
            <circle cx="235" cy="108" r="42" fill="none" stroke="#2563eb" strokeWidth="1.8" />
            <ellipse cx="258" cy="108" rx="65" ry="58" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="5 3" />

            <circle cx="235" cy="108" r="12" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />
            <text x="235" y="112" textAnchor="middle" fontSize="10" fontWeight="800" fill="#0f172a">地</text>

            <circle cx="193" cy="108" r="4.5" fill="#dc2626" />
            <text x="184" y="103" textAnchor="end" fontSize="11" fontWeight="800" fill="#dc2626">P (近地点)</text>

            <circle cx="323" cy="108" r="4.5" fill="#15803d" />
            <text x="331" y="112" fontSize="11" fontWeight="800" fill="#15803d">Q (远地点)</text>

            <text x="235" y="60" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1d4ed8">轨道 Ⅰ</text>
            <text x="275" y="42" fontSize="10" fontWeight="700" fill="#dc2626">转移轨道 Ⅱ</text>
            <text x="155" y="34" fontSize="10" fontWeight="700" fill="#15803d">轨道 Ⅲ</text>

            <rect x="415" y="38" width="198" height="136" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="514" y="60" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">变轨分析锚点</text>
            <text x="428" y="84" fontSize="10" fill="#334155">• P 点切点：比较 I 与 II 加速度/速度</text>
            <text x="428" y="106" fontSize="10" fill="#334155">• Q 点切点：比较 II 与 III 加速度/速度</text>
            <text x="428" y="128" fontSize="10" fill="#334155">• 周期 T 排序：开普勒第三定律</text>
          </svg>
        ),
      };

    case 'sc-phy-7':
      return {
        title: '简谐振动图像（x–t）与机械波波形图（y–x）结构对比',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            <line x1="48" y1="95" x2="292" y2="95" stroke="#1e293b" strokeWidth="1.6" />
            <line x1="48" y1="26" x2="48" y2="164" stroke="#1e293b" strokeWidth="1.6" />
            <path d="M 48 95 Q 88 25 128 95 T 208 95 T 288 95" fill="none" stroke="#2563eb" strokeWidth="2.4" />
            <text x="44" y="30" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#1d4ed8">x</text>
            <text x="296" y="99" fontSize="10.5" fontWeight="700" fill="#1d4ed8">t</text>
            <text x="170" y="176" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e293b">振动图像（同一质点 · 周期 T）</text>

            <line x1="358" y1="95" x2="602" y2="95" stroke="#1e293b" strokeWidth="1.6" />
            <line x1="358" y1="26" x2="358" y2="164" stroke="#1e293b" strokeWidth="1.6" />
            <path d="M 358 95 Q 398 25 438 95 T 518 95 T 598 95" fill="none" stroke="#dc2626" strokeWidth="2.4" />
            <text x="354" y="30" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#dc2626">y</text>
            <text x="606" y="99" fontSize="10.5" fontWeight="700" fill="#dc2626">x</text>
            <text x="480" y="176" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e293b">波形图像（某时刻多质点 · 波长 λ）</text>
          </svg>
        ),
      };

    case 'sc-750-phy-1':
      return {
        title: '弹簧与双物块 A(m)、B(2m) 分离临界物理模型',
        render: (p) => (
          <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />

            <line x1="70" y1="32" x2="70" y2="132" stroke="#334155" strokeWidth="4" />
            <line x1="70" y1="132" x2="565" y2="132" stroke="#334155" strokeWidth="2.2" />
            <text x="320" y="150" textAnchor="middle" fontSize="10" fill="#475569">光滑水平地面（分离临界条件：N_AB = 0 且 a_A = a_B）</text>

            <polyline
              points="70,104 92,104 100,90 112,118 124,90 136,118 148,90 160,118 168,104 190,104"
              fill="none"
              stroke="#64748b"
              strokeWidth="2.2"
            />
            <rect x="190" y="76" width="64" height="54" rx="4" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.8" />
            <text x="222" y="107" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1e3a8a">A (m)</text>

            <rect x="255" y="70" width="90" height="60" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1.8" />
            <text x="300" y="105" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#92400e">B (2m)</text>

            <line x1="362" y1="100" x2="435" y2="100" stroke="#16a34a" strokeWidth="2" markerEnd={`url(#${p}-arr-emerald)`} />
            <text x="444" y="104" fontSize="10.5" fontWeight="700" fill="#15803d">释放向右运动，原长处是否分离？</text>
          </svg>
        ),
      };

    case 'sc-750-phy-3':
      return {
        title: '非线性灯泡 I–U 曲线与串联等效电源交点法示意图',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            <rect x="44" y="34" width="220" height="132" fill="none" stroke="#1e293b" strokeWidth="2" />
            <circle cx="110" cy="34" r="15" fill="#fef3c7" stroke="#d97706" strokeWidth="1.8" />
            <text x="110" y="38" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">L₁</text>
            <circle cx="198" cy="34" r="15" fill="#fef3c7" stroke="#d97706" strokeWidth="1.8" />
            <text x="198" y="38" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">L₂</text>
            <text x="154" y="184" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">电源 E = 6 V, r = 2 Ω</text>
            <text x="154" y="106" textAnchor="middle" fontSize="10" fill="#475569">闭合欧姆式：2U_灯 + I·r = E</text>

            <line x1="340" y1="24" x2="340" y2="172" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="340" y1="172" x2="585" y2="172" stroke="#1e293b" strokeWidth="1.8" />
            <text x="334" y="28" textAnchor="end" fontSize="11" fontWeight="700" fill="#0f172a">I</text>
            <text x="590" y="176" fontSize="11" fontWeight="700" fill="#0f172a">U_灯</text>

            <path d="M 340 172 Q 395 75 545 48" fill="none" stroke="#2563eb" strokeWidth="2.5" />
            <line x1="340" y1="54" x2="520" y2="172" stroke="#dc2626" strokeWidth="2" strokeDasharray="5 3" />
            <circle cx="422" cy="108" r="4.5" fill="#16a34a" />
            <text x="432" y="104" fontSize="10" fontWeight="700" fill="#15803d">工作点 (U_灯, I)</text>
          </svg>
        ),
      };

    /* -------------------- MATH BESPOKE -------------------- */
    case 'sc-ma-9':
    case 'sc15x-ma-4':
    case 'sc16-ma-2':
    case 'sc18x-ma-4':
    case 'gk1-18-ma-2':
    case 'gk1x-18-ma-2':
    case 'm23-7':
    case 'sc24x-ma-2':
    case 'gk1x-26-ma-2':
      return {
        title: '双曲线标准几何结构与渐近线 / 焦点三角形示意图',
        caption: '仅绘制双曲线基本渐近线与焦点位置，请结合题干条件计算离心率或三角形量。',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            <line x1="70" y1="103" x2="380" y2="103" stroke="#334155" strokeWidth="1.4" />
            <line x1="225" y1="20" x2="225" y2="188" stroke="#334155" strokeWidth="1.4" />
            <text x="385" y="107" fontSize="10.5" fontWeight="700" fill="#334155">x</text>
            <text x="231" y="26" fontSize="10.5" fontWeight="700" fill="#334155">y</text>

            <line x1="95" y1="175" x2="355" y2="31" stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="95" y1="31" x2="355" y2="175" stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />

            <path d="M 335 32 Q 268 103 335 174" fill="none" stroke="#2563eb" strokeWidth="2.4" />
            <path d="M 115 32 Q 182 103 115 174" fill="none" stroke="#2563eb" strokeWidth="2.4" />

            <circle cx="145" cy="103" r="4" fill="#dc2626" />
            <text x="145" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#dc2626">F₁(−c,0)</text>
            <circle cx="305" cy="103" r="4" fill="#dc2626" />
            <text x="305" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#dc2626">F₂(c,0)</text>

            <rect x="425" y="36" width="190" height="132" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="520" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">双曲线常用几何性质</text>
            <text x="440" y="84" fontSize="10" fill="#334155">• 渐近线斜率：±b/a</text>
            <text x="440" y="108" fontSize="10" fill="#334155">• c² = a² + b²，e = c/a &gt; 1</text>
            <text x="440" y="132" fontSize="10" fill="#334155">• 焦点到渐近线距离 = b</text>
          </svg>
        ),
      };

    case 'm20-10':
    case 'sc-ma-6':
    case 'cd-2025-y1-m1':
    case 'sc19-ma-2':
    case 'm24-5':
      return {
        title: '曲线切线斜率与函数局部几何位置示意图',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            <line x1="70" y1="150" x2="365" y2="150" stroke="#334155" strokeWidth="1.5" />
            <line x1="120" y1="22" x2="120" y2="170" stroke="#334155" strokeWidth="1.5" />
            <path d="M 95 148 Q 185 130 285 40" fill="none" stroke="#2563eb" strokeWidth="2.5" />
            <line x1="130" y1="156" x2="305" y2="45" stroke="#dc2626" strokeWidth="2" strokeDasharray="5 3" />
            <circle cx="212" cy="104" r="4.5" fill="#dc2626" />
            <text x="218" y="118" fontSize="10.5" fontWeight="700" fill="#dc2626">切点 (x₀, f(x₀))</text>

            <rect x="405" y="34" width="210" height="120" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="510" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">导数切线两步法</text>
            <text x="420" y="84" fontSize="10" fill="#334155">1. 区分“在某点处”与“过某点”</text>
            <text x="420" y="106" fontSize="10" fill="#334155">2. 设切点 x₀，列 k = f′(x₀)</text>
            <text x="420" y="128" fontSize="10" fill="#334155">3. 联立点斜式验证多解/公切</text>
          </svg>
        ),
      };

    default:
      return null;
  }
}
