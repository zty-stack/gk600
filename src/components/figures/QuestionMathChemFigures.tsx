import React from 'react';
import { SciSvgText } from '../../utils/sciText';
import { DiagramSvgDefs } from '../diagrams/DiagramShell';
import type { FigureEntry } from './QuestionBioFigures';

export function getMathChemQuestionFigureEntry(itemId: string): FigureEntry | null {
  switch (itemId) {
    /* ========================= MATH ========================= */
    case 'gk1-26-ma-1':
      return {
        title: '正方体 ABCD-A₁B₁C₁D₁ 中三点 E, F, C 位置示意图',
        caption: '仅标出已知中点 E(AA₁)、F(A₁D₁) 与顶点 C，不预设截面多边形边数以免干扰判断。',
        render: (p) => (
          <svg viewBox="0 0 640 235" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="235" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="235" fill={`url(#${p}-grid)`} />

            {/* Isometric Cube */}
            <line x1="220" y1="160" x2="168" y2="195" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="220" y1="160" x2="370" y2="160" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="220" y1="160" x2="220" y2="50" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />

            <polygon points="168,195 318,195 318,85 168,85" fill="#f8fafc" fillOpacity="0.45" stroke="#1e293b" strokeWidth="2" />
            <polygon points="168,85 318,85 370,50 220,50" fill="#eff6ff" fillOpacity="0.45" stroke="#1e293b" strokeWidth="2" />
            <polygon points="318,195 370,160 370,50 318,85" fill="#f8fafc" fillOpacity="0.35" stroke="#1e293b" strokeWidth="2" />

            {/* Labels */}
            <text x="156" y="206" fontSize="11.5" fontWeight="700" fill="#0f172a">A</text>
            <text x="322" y="210" fontSize="11.5" fontWeight="700" fill="#0f172a">B</text>
            <text x="378" y="164" fontSize="11.5" fontWeight="700" fill="#dc2626">C</text>
            <text x="206" y="156" fontSize="11.5" fontWeight="700" fill="#475569">D</text>

            <text x="150" y="88" fontSize="11.5" fontWeight="700" fill="#0f172a">
              <SciSvgText text="A1" />
            </text>
            <text x="322" y="96" fontSize="11.5" fontWeight="700" fill="#0f172a">
              <SciSvgText text="B1" />
            </text>
            <text x="376" y="52" fontSize="11.5" fontWeight="700" fill="#0f172a">
              <SciSvgText text="C1" />
            </text>
            <text x="212" y="42" fontSize="11.5" fontWeight="700" fill="#0f172a">
              <SciSvgText text="D1" />
            </text>

            {/* Given points E, F, C */}
            <circle cx="168" cy="140" r="5.5" fill="#dc2626" />
            <text x="154" y="144" textAnchor="end" fontSize="12" fontWeight="800" fill="#dc2626">E</text>

            <circle cx="194" cy="67.5" r="5.5" fill="#dc2626" />
            <text x="184" y="60" textAnchor="end" fontSize="12" fontWeight="800" fill="#dc2626">F</text>

            <circle cx="370" cy="160" r="5.5" fill="#dc2626" />

            {/* Helper note */}
            <rect x="424" y="56" width="194" height="114" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="521" y="79" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">截面作图思考线</text>
            <text x="438" y="103" fontSize="10" fill="#334155">棱长 a = 2</text>
            <text x="438" y="124" fontSize="10" fill="#334155">方法：平行面性质 / 延长线</text>
            <text x="438" y="145" fontSize="10" fill="#1d4ed8">延长 EF 交顶面或棱线求交</text>
          </svg>
        ),
      };

    case 'sc25x-ma-2':
      return {
        title: '正方体 ABCD-A₁B₁C₁D₁ 与动点 P 所在侧面 BCC₁B₁ 示意',
        render: (p) => (
          <svg viewBox="0 0 640 235" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="235" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="235" fill={`url(#${p}-grid)`} />

            {/* Highlighted face BCC1B1 */}
            <polygon points="318,195 370,160 370,50 318,85" fill="#dbeafe" fillOpacity="0.65" stroke="#2563eb" strokeWidth="2.2" />

            <line x1="220" y1="160" x2="168" y2="195" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="220" y1="160" x2="370" y2="160" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="220" y1="160" x2="220" y2="50" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <polygon points="168,195 318,195 318,85 168,85" fill="none" stroke="#1e293b" strokeWidth="2" />
            <polygon points="168,85 318,85 370,50 220,50" fill="none" stroke="#1e293b" strokeWidth="2" />

            {/* Diagonal A1C */}
            <line x1="168" y1="85" x2="370" y2="160" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="4 3" />
            <text x="275" y="114" fontSize="11" fontWeight="700" fill="#dc2626">
              <SciSvgText text="A1C" />
            </text>

            {/* E, F */}
            <circle cx="243" cy="195" r="5" fill="#15803d" />
            <text x="243" y="212" textAnchor="middle" fontSize="11" fontWeight="700" fill="#15803d">E</text>
            <circle cx="194" cy="177.5" r="5" fill="#15803d" />
            <text x="178" y="176" textAnchor="end" fontSize="11" fontWeight="700" fill="#15803d">F</text>

            <text x="156" y="206" fontSize="11" fontWeight="700" fill="#0f172a">A</text>
            <text x="322" y="210" fontSize="11" fontWeight="700" fill="#0f172a">B</text>
            <text x="378" y="164" fontSize="11" fontWeight="700" fill="#0f172a">C</text>
            <text x="206" y="156" fontSize="11" fontWeight="700" fill="#475569">D</text>
            <text x="152" y="88" fontSize="11" fontWeight="700" fill="#0f172a">
              <SciSvgText text="A1" />
            </text>
            <text x="324" y="86" fontSize="11" fontWeight="700" fill="#0f172a">
              <SciSvgText text="B1" />
            </text>
            <text x="376" y="52" fontSize="11" fontWeight="700" fill="#0f172a">
              <SciSvgText text="C1" />
            </text>

            <rect x="424" y="56" width="194" height="114" rx="10" fill="#eff6ff" stroke="#93c5fd" strokeWidth="1.2" />
            <text x="521" y="82" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e3a8a">法平面转化条件</text>
            <text x="438" y="106" fontSize="10" fill="#1e40af">
              <SciSvgText text="P 在侧面 BCC1B1 内" />
            </text>
            <text x="438" y="128" fontSize="10" fill="#dc2626">
              <SciSvgText text="且满足 PE ⊥ A1C" />
            </text>
            <text x="438" y="150" fontSize="10" fill="#334155">求 P 的轨迹与截面交线</text>
          </svg>
        ),
      };

    case 'my-2025-y2-m-open':
      return {
        title: '斜三棱柱 ABC-A₁B₁C₁ 与射影中点 O 建系示意图',
        render: (p) => (
          <svg viewBox="0 0 640 230" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="230" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="230" fill={`url(#${p}-grid)`} />

            {/* Base ABC */}
            <polygon points="120,185 310,185 390,140" fill="#f8fafc" stroke="#1e293b" strokeWidth="2" />
            <line x1="120" y1="185" x2="390" y2="140" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <polygon points="215,73 405,73 485,28" fill="#eff6ff" fillOpacity="0.5" stroke="#1e293b" strokeWidth="2" />
            <line x1="120" y1="185" x2="215" y2="73" stroke="#1e293b" strokeWidth="2" />
            <line x1="310" y1="185" x2="405" y2="73" stroke="#1e293b" strokeWidth="2" />
            <line x1="390" y1="140" x2="485" y2="28" stroke="#1e293b" strokeWidth="2" />

            {/* Projection A1O */}
            <line x1="215" y1="73" x2="215" y2="185" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 3" />
            <circle cx="215" cy="185" r="4.5" fill="#dc2626" />
            <text x="215" y="203" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#dc2626">O (AB中点)</text>

            <polyline points="215,172 228,172 228,185" fill="none" stroke="#dc2626" strokeWidth="1.5" />

            <text x="106" y="190" fontSize="11.5" fontWeight="700" fill="#0f172a">A</text>
            <text x="314" y="198" fontSize="11.5" fontWeight="700" fill="#0f172a">B</text>
            <text x="398" y="144" fontSize="11.5" fontWeight="700" fill="#0f172a">C</text>
            <text x="200" y="69" fontSize="11.5" fontWeight="700" fill="#0f172a">
              <SciSvgText text="A1" />
            </text>
            <text x="412" y="73" fontSize="11.5" fontWeight="700" fill="#0f172a">
              <SciSvgText text="B1" />
            </text>
            <text x="492" y="32" fontSize="11.5" fontWeight="700" fill="#0f172a">
              <SciSvgText text="C1" />
            </text>

            <text x="148" y="174" fontSize="10.5" fontWeight="700" fill="#1d4ed8">60°</text>
            <text x="320" y="220" textAnchor="middle" fontSize="10.5" fill="#475569">
              已知：AB = 4，BC = 2，AB ⊥ BC，侧面菱形 ∠A₁AB = 60°
            </text>
          </svg>
        ),
      };

    case 'dy-2025-y1-m-open':
      return {
        title: '四棱锥 P-ABCD（PD ⊥ 底面正方形，E 为 PC 中点）',
        render: (p) => (
          <svg viewBox="0 0 640 230" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="230" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="230" fill={`url(#${p}-grid)`} />

            {/* Base square */}
            <line x1="200" y1="152" x2="144" y2="194" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="200" y1="152" x2="366" y2="152" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="200" y1="152" x2="200" y2="40" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="4 3" />
            <polyline points="200,138 214,138 214,152" fill="none" stroke="#dc2626" strokeWidth="1.4" />

            <polyline points="144,194 310,194 366,152" fill="none" stroke="#1e293b" strokeWidth="2" />
            <line x1="200" y1="40" x2="144" y2="194" stroke="#1e293b" strokeWidth="2" />
            <line x1="200" y1="40" x2="310" y2="194" stroke="#1e293b" strokeWidth="2" />
            <line x1="200" y1="40" x2="366" y2="152" stroke="#1e293b" strokeWidth="2" />

            {/* E midpoint of PC */}
            <circle cx="283" cy="96" r="5" fill="#1d4ed8" />
            <text x="294" y="92" fontSize="11.5" fontWeight="800" fill="#1d4ed8">E</text>

            {/* Plane BDE preview lines */}
            <line x1="283" y1="96" x2="310" y2="194" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="3 3" />
            <line x1="283" y1="96" x2="200" y2="152" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="3 3" />

            <text x="196" y="30" textAnchor="middle" fontSize="12" fontWeight="700" fill="#dc2626">P</text>
            <text x="188" y="148" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#475569">D（建系原点）</text>
            <text x="132" y="200" fontSize="11.5" fontWeight="700" fill="#0f172a">A</text>
            <text x="316" y="208" fontSize="11.5" fontWeight="700" fill="#0f172a">B</text>
            <text x="374" y="156" fontSize="11.5" fontWeight="700" fill="#0f172a">C</text>

            <rect x="430" y="54" width="186" height="110" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="523" y="78" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">已知几何条件</text>
            <text x="444" y="102" fontSize="10" fill="#334155">PD ⊥ 底面正方形 ABCD</text>
            <text x="444" y="122" fontSize="10" fill="#334155">PD = AD = 2</text>
            <text x="444" y="142" fontSize="10" fill="#1d4ed8">E 为侧棱 PC 中点</text>
          </svg>
        ),
      };

    case 'sc13x-ma-4':
      return {
        title: '几何体三视图（正视图 / 侧视图 / 俯视图）',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            {/* Front view */}
            <polygon points="74,142 162,142 118,52" fill="#eff6ff" stroke="#1e293b" strokeWidth="2" />
            <line x1="118" y1="52" x2="118" y2="142" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
            <text x="118" y="164" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">正视图（底4 高3）</text>

            {/* Side view */}
            <polygon points="274,142 362,142 318,52" fill="#eff6ff" stroke="#1e293b" strokeWidth="2" />
            <line x1="318" y1="52" x2="318" y2="142" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
            <text x="318" y="164" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">侧视图（底4 高3）</text>

            {/* Top view */}
            <circle cx="518" cy="96" r="44" fill="#ecfdf5" stroke="#1e293b" strokeWidth="2" />
            <circle cx="518" cy="96" r="3" fill="#dc2626" />
            <text x="518" y="164" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">俯视图（直径 4 + 圆心）</text>
          </svg>
        ),
      };

    case 'gk1-24-ma-2':
      return {
        title: '伯努利双纽线 C（|PF₁|·|PF₂| = 4，F₁(−2,0), F₂(2,0)）',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            {/* Axes */}
            <line x1="76" y1="104" x2="564" y2="104" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#${p}-arr-slate)`} />
            <line x1="320" y1="190" x2="320" y2="20" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#${p}-arr-slate)`} />
            <text x="556" y="120" fontSize="11.5" fontWeight="700" fill="#0f172a">x</text>
            <text x="306" y="28" fontSize="11.5" fontWeight="700" fill="#0f172a">y</text>

            {/* Figure-eight lemniscate */}
            <path
              d="M 320 104 C 384 36 488 46 488 104 C 488 162 384 172 320 104 C 256 36 152 46 152 104 C 152 162 256 172 320 104 Z"
              fill="#eff6ff"
              fillOpacity="0.4"
              stroke="#2563eb"
              strokeWidth="2.5"
            />
            <circle cx="204" cy="104" r="4.5" fill="#dc2626" />
            <text x="204" y="122" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626">
              <SciSvgText text="F1(−2,0)" />
            </text>
            <circle cx="436" cy="104" r="4.5" fill="#dc2626" />
            <text x="436" y="122" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626">
              <SciSvgText text="F2(2,0)" />
            </text>
            <circle cx="320" cy="104" r="3.5" fill="#0f172a" />

            <text x="128" y="34" fontSize="10.5" fontWeight="700" fill="#1d4ed8">
              <SciSvgText text="C: (x^2+y^2)^2 = 8(x^2−y^2)" />
            </text>
          </svg>
        ),
      };

    case 'sc26x-ma-3':
      return {
        title: '椭圆右顶点 A(2, 0) 与两垂直弦 AM ⊥ AN 示意',
        render: (p) => (
          <svg viewBox="0 0 640 210" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="210" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="210" fill={`url(#${p}-grid)`} />

            {/* Axes */}
            <line x1="90" y1="108" x2="520" y2="108" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#${p}-arr-slate)`} />
            <line x1="270" y1="194" x2="270" y2="20" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#${p}-arr-slate)`} />

            {/* Ellipse */}
            <ellipse cx="270" cy="108" rx="130" ry="74" fill="none" stroke="#2563eb" strokeWidth="2.3" />
            <circle cx="400" cy="108" r="5" fill="#dc2626" />
            <text x="412" y="124" fontSize="11.5" fontWeight="700" fill="#dc2626">A(2, 0)</text>

            {/* M, N points */}
            <circle cx="240" cy="36" r="4.5" fill="#15803d" />
            <text x="234" y="28" fontSize="11.5" fontWeight="700" fill="#15803d">M</text>
            <circle cx="294" cy="180" r="4.5" fill="#15803d" />
            <text x="294" y="196" fontSize="11.5" fontWeight="700" fill="#15803d">N</text>

            <line x1="400" y1="108" x2="240" y2="36" stroke="#16a34a" strokeWidth="1.8" />
            <line x1="400" y1="108" x2="294" y2="180" stroke="#16a34a" strokeWidth="1.8" />
            <line x1="240" y1="36" x2="294" y2="180" stroke="#d97706" strokeWidth="2" />

            <text x="530" y="64" fontSize="11" fontWeight="700" fill="#b45309">AM ⊥ AN</text>
            <text x="530" y="86" fontSize="10" fill="#334155">弦 MN 过定点</text>
            <text x="530" y="106" fontSize="10" fill="#1d4ed8">（平移 A 至原点齐次化）</text>
          </svg>
        ),
      };

    case 'cd-2025-y2-m-open':
      return {
        title: '抛物线 y² = 4x 焦点弦 AB 及准线垂足 A′ 示意图',
        render: (p) => (
          <svg viewBox="0 0 640 210" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="210" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="210" fill={`url(#${p}-grid)`} />

            {/* Axes */}
            <line x1="120" y1="108" x2="540" y2="108" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#${p}-arr-slate)`} />
            <line x1="260" y1="196" x2="260" y2="18" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#${p}-arr-slate)`} />
            <line x1="210" y1="22" x2="210" y2="192" stroke="#0891b2" strokeWidth="1.8" strokeDasharray="5 3" />
            <text x="200" y="34" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0e7490">准线 x = −1</text>

            {/* Parabola */}
            <path d="M 430 22 Q 90 108 430 194" fill="none" stroke="#2563eb" strokeWidth="2.4" />
            <circle cx="310" cy="108" r="4.5" fill="#dc2626" />
            <text x="314" y="124" fontSize="11" fontWeight="700" fill="#dc2626">F(1, 0)</text>
            <text x="268" y="122" fontSize="11" fontWeight="700" fill="#0f172a">O</text>

            {/* A, B, A' */}
            <line x1="364" y1="54" x2="280" y2="138" stroke="#15803d" strokeWidth="2" />
            <circle cx="364" cy="54" r="4.5" fill="#15803d" />
            <text x="372" y="52" fontSize="11.5" fontWeight="700" fill="#15803d">A</text>
            <circle cx="280" cy="138" r="4.5" fill="#15803d" />
            <text x="284" y="152" fontSize="11.5" fontWeight="700" fill="#15803d">B</text>

            <line x1="210" y1="54" x2="364" y2="54" stroke="#d97706" strokeWidth="1.6" strokeDasharray="3 3" />
            <circle cx="210" cy="54" r="4.5" fill="#d97706" />
            <text x="198" y="58" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#b45309">A′</text>

            <line x1="210" y1="54" x2="280" y2="138" stroke="#7c3aed" strokeWidth="1.5" strokeDasharray="4 3" />
          </svg>
        ),
      };

    /* ========================= CHEMISTRY ========================= */
    case 'c20-10':
      return {
        title: '喷泉实验标准装置示意图',
        render: (p) => (
          <svg viewBox="0 0 640 220" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="220" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="220" fill={`url(#${p}-grid)`} />

            {/* Round bottom flask */}
            <circle cx="240" cy="68" r="46" fill="#f0f9ff" stroke="#334155" strokeWidth="2.2" />
            <rect x="231" y="110" width="18" height="24" fill="#f0f9ff" stroke="#334155" strokeWidth="2" />
            <text x="240" y="64" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369a1">干燥气体</text>

            {/* Jet inside */}
            <line x1="240" y1="74" x2="240" y2="180" stroke="#2563eb" strokeWidth="2.5" />
            <line x1="240" y1="74" x2="224" y2="88" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
            <line x1="240" y1="74" x2="256" y2="88" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />

            {/* Dropper */}
            <line x1="247" y1="106" x2="276" y2="130" stroke="#475569" strokeWidth="2" />
            <ellipse cx="282" cy="134" rx="9" ry="6" transform="rotate(35 282 134)" fill="#dc2626" />
            <text x="296" y="138" fontSize="10" fontWeight="700" fill="#dc2626">胶头滴管（挤入少量水/碱液）</text>

            {/* Pinch clamp */}
            <rect x="228" y="142" width="24" height="8" rx="2" fill="#d97706" />
            <text x="262" y="150" fontSize="10" fontWeight="700" fill="#b45309">止水夹</text>

            {/* Bottom beaker */}
            <polyline points="196,158 196,204 284,204 284,158" fill="none" stroke="#334155" strokeWidth="2.2" />
            <rect x="198" y="172" width="84" height="30" fill="#bae6fd" fillOpacity="0.7" />
            <text x="240" y="192" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0c4a6e">烧杯内溶液</text>

            <rect x="404" y="54" width="206" height="114" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="507" y="78" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">喷泉形成核心判据</text>
            <text x="418" y="102" fontSize="10" fill="#334155">气体极易溶于该溶液，或与</text>
            <text x="418" y="122" fontSize="10" fill="#334155">溶液快速反应 → 瓶内气压</text>
            <text x="418" y="142" fontSize="10" fill="#dc2626" fontWeight="700">骤降形成足够压强差！</text>
          </svg>
        ),
      };

    case 'nc-2025-y1-c-open':
      return {
        title: '双极膜电渗析法处理含 Na₂SO₄ 废水装置原理图',
        render: (p) => (
          <svg viewBox="0 0 640 200" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="200" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="200" fill={`url(#${p}-grid)`} />

            {/* Cell tank */}
            <rect x="48" y="34" width="544" height="142" rx="10" fill="#f8fafc" stroke="#334155" strokeWidth="2" />

            {/* Anode left & Cathode right */}
            <rect x="64" y="54" width="16" height="106" rx="3" fill="#dc2626" />
            <text x="72" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="#dc2626">阳极 (+)</text>

            <rect x="560" y="54" width="16" height="106" rx="3" fill="#2563eb" />
            <text x="568" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1d4ed8">阴极 (−)</text>

            {/* Membranes */}
            <line x1="210" y1="34" x2="210" y2="176" stroke="#d97706" strokeWidth="2.5" strokeDasharray="5 3" />
            <text x="210" y="191" textAnchor="middle" fontSize="10" fontWeight="700" fill="#b45309">阴离子交换膜</text>

            <line x1="430" y1="34" x2="430" y2="176" stroke="#15803d" strokeWidth="2.5" strokeDasharray="5 3" />
            <text x="430" y="191" textAnchor="middle" fontSize="10" fontWeight="700" fill="#15803d">阳离子交换膜</text>

            {/* Labels inside compartments */}
            <text x="142" y="72" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991b1b">
              <SciSvgText text="阳极室（得 H2SO4）" />
            </text>
            <text x="320" y="72" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
              <SciSvgText text="原料室（Na2SO4 废水）" />
            </text>
            <text x="500" y="72" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e40af">
              <SciSvgText text="阴极室（得 NaOH）" />
            </text>

            {/* Ion migration arrows */}
            <line x1="256" y1="112" x2="174" y2="112" stroke="#d97706" strokeWidth="2" markerEnd={`url(#${p}-arr-amber)`} />
            <text x="256" y="132" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b45309">
              <SciSvgText text="SO4^2-" />
            </text>

            <line x1="384" y1="112" x2="466" y2="112" stroke="#15803d" strokeWidth="2" markerEnd={`url(#${p}-arr-emerald)`} />
            <text x="384" y="132" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#15803d">
              <SciSvgText text="Na^+" />
            </text>
          </svg>
        ),
      };

    default:
      return null;
  }
}
