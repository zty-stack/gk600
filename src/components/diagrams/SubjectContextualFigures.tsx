import React from 'react';
import { SubjectKey } from '../../types/workbench';
import { SciSvgText } from '../../utils/sciText';
import { DiagramSvgDefs } from './DiagramShell';

export interface ContextualFigureEntry {
  title: string;
  caption?: string;
  render: (prefix: string) => React.ReactNode;
}

export interface QuestionFigureContext {
  q?: string;
  subType?: string;
  knowledgeTags?: string[];
  type?: 'single' | 'multi' | 'open';
}

const ORIGINAL_SUPPLEMENT_FIGURE_IDS = new Set(['nc-2025-lk-c-open', 'my-2025-y1-c-open']);

export function getOriginalSupplementFigure(
  itemId: string,
  ctx?: QuestionFigureContext
): ContextualFigureEntry | null {
  if (!ORIGINAL_SUPPLEMENT_FIGURE_IDS.has(itemId)) return null;
  return getAdditionalBespokeFigure(itemId, ctx);
}

/* ============================================================================
 * 1. BESPOKE SVG FIGURES FOR SPECIFIC HIGH-YIELD REAL / DRILL / MOCK ITEMS
 * ============================================================================ */
export function getAdditionalBespokeFigure(
  itemId: string,
  ctx?: QuestionFigureContext
): ContextualFigureEntry | null {
  switch (itemId) {
    /* -------------------- CHEMISTRY BESPOKE -------------------- */
    case 'nc-2025-lk-c-open':
      return {
        title: '双极膜电渗析处理含 Na₂SO₄ 废水装置示意图',
        caption: '图仅标注各膜室边界与电源极性，请判断双极膜内 H⁺/OH⁻ 解离迁移及电极反应。',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            {/* Cell body */}
            <rect x="38" y="34" width="564" height="142" rx="10" fill="#f8fafc" stroke="#334155" strokeWidth="2" />

            {/* Electrodes */}
            <rect x="52" y="52" width="16" height="106" rx="3" fill="#dc2626" />
            <text x="60" y="25" textAnchor="middle" fontSize="11" fontWeight="700" fill="#dc2626">阳极 (+)</text>

            <rect x="572" y="52" width="16" height="106" rx="3" fill="#2563eb" />
            <text x="580" y="25" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1d4ed8">阴极 (−)</text>

            {/* Bipolar membrane left & right or A/C membranes */}
            <line x1="175" y1="34" x2="175" y2="176" stroke="#7c3aed" strokeWidth="3" />
            <text x="175" y="192" textAnchor="middle" fontSize="10" fontWeight="700" fill="#6d28d9">双极膜 (BP)</text>

            <line x1="315" y1="34" x2="315" y2="176" stroke="#d97706" strokeWidth="2.4" strokeDasharray="5 3" />
            <text x="315" y="192" textAnchor="middle" fontSize="10" fontWeight="700" fill="#b45309">阴离子膜 (A)</text>

            <line x1="455" y1="34" x2="455" y2="176" stroke="#15803d" strokeWidth="2.4" strokeDasharray="5 3" />
            <text x="455" y="192" textAnchor="middle" fontSize="10" fontWeight="700" fill="#15803d">阳离子膜 (C)</text>

            <text x="118" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#991b1b">阳极室</text>
            <text x="245" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b45309">酸室 (得 H₂SO₄)</text>
            <text x="385" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#334155">
              <SciSvgText text="原料室 (Na2SO4)" />
            </text>
            <text x="515" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e40af">阴极室 (得 NaOH)</text>

            {/* Unspoiled migration cues */}
            <circle cx="175" cy="108" r="14" fill="#f3e8ff" stroke="#7c3aed" strokeWidth="1.3" />
            <text x="175" y="112" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5b21b6">H₂O</text>
            <line x1="191" y1="108" x2="225" y2="108" stroke="#dc2626" strokeWidth="1.8" markerEnd={`url(#${p}-arr-red)`} />
            <text x="210" y="99" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#dc2626">?</text>

            <line x1="358" y1="115" x2="282" y2="115" stroke="#d97706" strokeWidth="1.8" markerEnd={`url(#${p}-arr-amber)`} />
            <text x="348" y="135" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b45309">
              <SciSvgText text="SO4^2- / Na^+ 迁移?" />
            </text>
            <line x1="418" y1="115" x2="488" y2="115" stroke="#15803d" strokeWidth="1.8" markerEnd={`url(#${p}-arr-emerald)`} />
          </svg>
        ),
      };

    case 'sc-chem-3':
      return {
        title: '酸性氢氧燃料电池工作装置示意图',
        caption: '电解质为稀硫酸（含大量 H⁺），电极 a 通入 H₂，电极 b 通入 O₂，请判断正负极及离子移动方向。',
        render: (p) => (
          <svg viewBox="0 0 640 200" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="200" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="200" fill={`url(#${p}-grid)`} />

            {/* External load */}
            <path d="M 185 52 L 185 24 L 455 24 L 455 52" fill="none" stroke="#334155" strokeWidth="2.2" />
            <rect x="286" y="12" width="68" height="24" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
            <text x="320" y="28" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">外电路用电器</text>
            <text x="235" y="18" fontSize="10" fontWeight="700" fill="#dc2626">e⁻ 流向 ?</text>

            {/* Electrolyte chamber */}
            <rect x="130" y="52" width="380" height="122" rx="10" fill="#eff6ff" stroke="#334155" strokeWidth="2" />
            <rect x="172" y="64" width="24" height="96" rx="4" fill="#475569" />
            <text x="184" y="188" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e293b">电极 a</text>

            <rect x="444" y="64" width="24" height="96" rx="4" fill="#475569" />
            <text x="456" y="188" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e293b">电极 b</text>

            {/* PEM */}
            <line x1="320" y1="52" x2="320" y2="174" stroke="#16a34a" strokeWidth="2.8" strokeDasharray="5 3" />
            <text x="320" y="189" textAnchor="middle" fontSize="10" fontWeight="700" fill="#15803d">质子交换膜（仅允许 H⁺ 通过）</text>

            {/* Gas inlets */}
            <line x1="70" y1="95" x2="124" y2="95" stroke="#2563eb" strokeWidth="2.2" markerEnd={`url(#${p}-arr-blue)`} />
            <text x="64" y="99" textAnchor="end" fontSize="11" fontWeight="700" fill="#1d4ed8">H₂</text>

            <line x1="570" y1="95" x2="516" y2="95" stroke="#dc2626" strokeWidth="2.2" markerEnd={`url(#${p}-arr-red)`} />
            <text x="576" y="99" textAnchor="start" fontSize="11" fontWeight="700" fill="#dc2626">O₂</text>

            <rect x="234" y="96" width="172" height="44" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="320" y="114" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">酸性电解质溶液</text>
            <text x="320" y="131" textAnchor="middle" fontSize="10" fill="#475569">H⁺ 在内电路向哪极迁移？</text>
          </svg>
        ),
      };

    case 'sc-750-chem-2':
      return {
        title: '萤石（CaF₂）立方晶胞结构几何示意图',
        caption: '图中浅蓝大球 Ca²⁺ 位于立方晶胞的 8 个顶点和 6 个面心；8 个 1/8 小立方体的体心均填充 1 个 F⁻（橙球）。',
        render: (p) => (
          <svg viewBox="0 0 640 225" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="225" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="225" fill={`url(#${p}-grid)`} />

            {/* Cube projection */}
            <g transform="translate(80, 22)">
              {/* Back face */}
              <polygon points="75,20 225,20 225,150 75,150" fill="none" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              {/* Connective edges */}
              <line x1="30" y1="55" x2="75" y2="20" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              <line x1="180" y1="55" x2="225" y2="20" stroke="#475569" strokeWidth="1.6" />
              <line x1="30" y1="185" x2="75" y2="150" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              <line x1="180" y1="185" x2="225" y2="150" stroke="#475569" strokeWidth="1.6" />
              {/* Front face */}
              <polygon points="30,55 180,55 180,185 30,185" fill="none" stroke="#1e293b" strokeWidth="2" />
              {/* Mid divider indicating 1/8 subcubes */}
              <line x1="105" y1="55" x2="105" y2="185" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="30" y1="120" x2="180" y2="120" stroke="#cbd5e1" strokeWidth="1" />

              {/* Vertices Ca2+ */}
              {[
                [30, 55], [180, 55], [180, 185], [30, 185],
                [75, 20], [225, 20], [225, 150], [75, 150],
              ].map(([cx, cy], i) => (
                <circle key={`v-${i}`} cx={cx} cy={cy} r="7" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.6" />
              ))}
              {/* Face centers Ca2+ */}
              {[
                [105, 120], [150, 85], [127, 37], [127, 167], [52, 102], [202, 102],
              ].map(([cx, cy], i) => (
                <circle key={`f-${i}`} cx={cx} cy={cy} r="6.5" fill="#7dd3fc" stroke="#0284c7" strokeWidth="1.5" />
              ))}
              {/* 8 F- inside subcube centers */}
              {[
                [76, 80], [151, 80], [76, 145], [151, 145],
                [99, 63], [174, 63], [99, 128], [174, 128],
              ].map(([cx, cy], i) => (
                <circle key={`t-${i}`} cx={cx} cy={cy} r="4.8" fill="#f97316" stroke="#c2410c" strokeWidth="1.3" />
              ))}

              <text x="128" y="200" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#334155">晶胞边长 a</text>
            </g>

            {/* Right legend & geometric hint */}
            <rect x="360" y="34" width="250" height="156" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="485" y="58" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0f172a">
              萤石晶胞配位与空间参数
            </text>
            <circle cx="384" cy="86" r="7" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />
            <text x="400" y="90" fontSize="10.5" fill="#1e293b">
              <SciSvgText text="Ca^2+：8个顶点 + 6个面心" />
            </text>
            <circle cx="384" cy="116" r="5" fill="#f97316" stroke="#c2410c" strokeWidth="1.4" />
            <text x="400" y="120" fontSize="10.5" fill="#1e293b">
              <SciSvgText text="F^-：8个 1/8 小立方体体心" />
            </text>
            <line x1="376" y1="138" x2="592" y2="138" stroke="#e2e8f0" strokeWidth="1" />
            <text x="380" y="158" fontSize="10" fill="#475569">提示：F⁻ 位于小立方体体心，最近</text>
            <text x="380" y="175" fontSize="10" fill="#475569">邻 Ca²⁺ 与体对角线比例关系是？</text>
          </svg>
        ),
      };

    case 'c22-12':
    case 'gk1-22-chem-1':
    case 'gk1x-23-ch-2':
    case 'sc24x-ch-1':
    case 'gk1-26-chem-1': {
      const hasBodyCenter = itemId === 'gk1-22-chem-1';
      const hasTetraInner = itemId === 'sc24x-ch-1';
      const isFccMetal = itemId === 'gk1x-23-ch-2';
      return {
        title: isFccMetal
          ? '面心立方（FCC）晶胞坐标与晶格示意'
          : '立方晶胞顶点 / 面心 / 内部粒子空间位置示意',
        caption: '仅呈现题干给出的晶胞几何结构位置，请结合均摊法（顶点1/8、面心1/2、棱1/4、体心1）计算。',
        render: (p) => (
          <svg viewBox="0 0 640 215" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="215" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="215" fill={`url(#${p}-grid)`} />

            <g transform="translate(82, 22)">
              <polygon points="75,20 220,20 220,145 75,145" fill="none" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              <line x1="30" y1="55" x2="75" y2="20" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              <line x1="175" y1="55" x2="220" y2="20" stroke="#475569" strokeWidth="1.6" />
              <line x1="30" y1="180" x2="75" y2="145" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              <line x1="175" y1="180" x2="220" y2="145" stroke="#475569" strokeWidth="1.6" />
              <polygon points="30,55 175,55 175,180 30,180" fill="none" stroke="#1e293b" strokeWidth="2" />

              {/* Vertices */}
              {[
                [30, 55], [175, 55], [175, 180], [30, 180],
                [75, 20], [220, 20], [220, 145], [75, 145],
              ].map(([cx, cy], i) => (
                <circle key={`v-${i}`} cx={cx} cy={cy} r="6.5" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.5" />
              ))}

              {/* Face centers */}
              {[
                [102, 117], [147, 82], [125, 37], [125, 162], [52, 100], [197, 100],
              ].map(([cx, cy], i) => (
                <circle
                  key={`f-${i}`}
                  cx={cx}
                  cy={cy}
                  r="6"
                  fill={hasBodyCenter ? '#16a34a' : '#60a5fa'}
                  stroke={hasBodyCenter ? '#14532d' : '#1d4ed8'}
                  strokeWidth="1.4"
                />
              ))}

              {hasBodyCenter && (
                <circle cx="125" cy="100" r="7.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.6" />
              )}

              {hasTetraInner &&
                [
                  [80, 82], [150, 82], [98, 128], [168, 128],
                ].map(([cx, cy], i) => (
                  <circle key={`in-${i}`} cx={cx} cy={cy} r="5.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.4" />
                ))}

              {isFccMetal && (
                <>
                  <text x="18" y="190" fontSize="9.5" fontWeight="700" fill="#dc2626">(0,0,0)</text>
                  <text x="178" y="190" fontSize="9.5" fontWeight="700" fill="#475569">x</text>
                  <text x="16" y="55" fontSize="9.5" fontWeight="700" fill="#475569">z</text>
                </>
              )}
            </g>

            <rect x="362" y="34" width="248" height="148" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="486" y="58" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0f172a">立方晶胞几何参数</text>
            <text x="380" y="84" fontSize="10.5" fill="#334155">• 晶胞边长：a（注意 pm → cm 换算）</text>
            <text x="380" y="108" fontSize="10.5" fill="#334155">• 均摊权重：顶 1/8 · 棱 1/4 · 面 1/2 · 体 1</text>
            <text x="380" y="132" fontSize="10.5" fill="#334155">• 密度模型：ρ = (Z · M) / (N_A · V)</text>
            <text x="380" y="156" fontSize="10" fill="#b45309">提示：依据图中粒子所处位置自行求 Z</text>
          </svg>
        ),
      };
    }

    case 'my-2025-y1-c-open':
      return {
        title: '废旧正极材料（LiCoO₂）酸浸制备 CoCO₃ 工艺流程图',
        caption: '流程图仅展示核心工序与加入试剂顺序，请写出酸浸氧化还原离子方程式及调 pH 除杂依据。',
        render: (p) => (
          <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />

            {/* Flow boxes */}
            {[
              { x: 20, w: 108, title: '废旧正极粉', sub: 'LiCoO2 + Fe/Al' },
              { x: 164, w: 112, title: '酸浸还原', sub: 'H2SO4 + H2O2' },
              { x: 312, w: 116, title: '调 pH 除杂', sub: '除 Fe^3+、Al^3+' },
              { x: 464, w: 146, title: '沉钴过滤洗涤', sub: 'NH4HCO3 → CoCO3↓' },
            ].map((b, i) => (
              <g key={b.title}>
                <rect
                  x={b.x}
                  y={52}
                  width={b.w}
                  height={64}
                  rx="8"
                  fill={i === 3 ? '#ecfdf5' : '#f8fafc'}
                  stroke={i === 3 ? '#16a34a' : '#334155'}
                  strokeWidth="1.6"
                />
                <text x={b.x + b.w / 2} y={78} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                  {b.title}
                </text>
                <text x={b.x + b.w / 2} y={98} textAnchor="middle" fontSize="9.8" fill="#475569">
                  <SciSvgText text={b.sub} />
                </text>
              </g>
            ))}

            <line x1="128" y1="84" x2="159" y2="84" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
            <line x1="276" y1="84" x2="307" y2="84" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
            <line x1="428" y1="84" x2="459" y2="84" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />

            {/* Side outputs */}
            <line x1="370" y1="116" x2="370" y2="140" stroke="#dc2626" strokeWidth="1.6" markerEnd={`url(#${p}-arr-red)`} />
            <text x="370" y="154" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#b91c1c">
              滤渣：Fe(OH)₃、Al(OH)₃
            </text>
          </svg>
        ),
      };

    case 'cd-2025-y2-c-open':
      return {
        title: '铜阳极泥（Cu/Ag/Au/Fe₂O₃）浸出提取工艺流程框图',
        render: (p) => (
          <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />

            {[
              { x: 20, w: 118, title: '铜阳极泥', sub: 'Cu, Ag, Au, Fe2O3' },
              { x: 174, w: 122, title: '稀硫酸预处理', sub: '溶解 Fe2O3、Cu' },
              { x: 332, w: 128, title: 'NaCl + HNO3 混酸', sub: '浸出 Au/Ag 络合' },
              { x: 496, w: 124, title: '还原分步提纯', sub: '分得 AgCl 与 Au' },
            ].map((b, i) => (
              <g key={b.title}>
                <rect
                  x={b.x}
                  y={50}
                  width={b.w}
                  height={64}
                  rx="8"
                  fill={i === 3 ? '#fffbeb' : '#f8fafc'}
                  stroke={i === 3 ? '#d97706' : '#334155'}
                  strokeWidth="1.6"
                />
                <text x={b.x + b.w / 2} y={76} textAnchor="middle" fontSize="10.8" fontWeight="700" fill="#0f172a">
                  {b.title}
                </text>
                <text x={b.x + b.w / 2} y={96} textAnchor="middle" fontSize="9.5" fill="#475569">
                  <SciSvgText text={b.sub} />
                </text>
              </g>
            ))}

            <line x1="138" y1="82" x2="169" y2="82" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
            <line x1="296" y1="82" x2="327" y2="82" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
            <line x1="460" y1="82" x2="491" y2="82" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
            <text x="320" y="142" textAnchor="middle" fontSize="10" fill="#64748b">
              提示：关注每步反应控制氧化性、Cl⁻ 络合及溶解度平衡
            </text>
          </svg>
        ),
      };

    case 'my-2025-y2-c-open':
      return {
        title: '0.1000 mol/L NaOH 滴定 20.00 mL 二元弱酸 H₂A 滴定曲线示意',
        caption: '横坐标为滴入 NaOH 体积 V(NaOH) / mL；图仅给出计量体积节点（10、20、40 mL），请独立推导微粒浓度关系。',
        render: (p) => (
          <svg viewBox="0 0 640 215" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="215" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="215" fill={`url(#${p}-grid)`} />

            {/* Axes */}
            <line x1="72" y1="22" x2="72" y2="180" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="72" y1="180" x2="380" y2="180" stroke="#1e293b" strokeWidth="1.8" />
            <text x="58" y="26" textAnchor="end" fontSize="11" fontWeight="700" fill="#0f172a">pH</text>
            <text x="384" y="184" fontSize="10.5" fontWeight="700" fill="#0f172a">V(NaOH)/mL</text>

            {/* Ticks */}
            {[
              { x: 135, label: '10' },
              { x: 198, label: '20' },
              { x: 261, label: '30' },
              { x: 324, label: '40' },
            ].map((t) => (
              <g key={t.label}>
                <line x1={t.x} y1="30" x2={t.x} y2="180" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
                <text x={t.x} y="196" textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">{t.label}</text>
              </g>
            ))}

            {/* Titration S-curve with 2 equivalence jumps */}
            <path
              d="M 72 152 C 110 144, 172 135, 198 112 C 218 94, 240 89, 285 82 C 308 78, 316 58, 324 46 C 335 34, 355 32, 372 31"
              fill="none"
              stroke="#2563eb"
              strokeWidth="2.6"
            />
            <circle cx="135" cy="139" r="4" fill="#d97706" />
            <circle cx="198" cy="112" r="4.5" fill="#dc2626" />
            <circle cx="324" cy="46" r="4.5" fill="#16a34a" />

            {/* Right legend */}
            <rect x="415" y="34" width="200" height="142" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="515" y="56" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">关键滴定节点（已知体积）</text>
            <text x="430" y="82" fontSize="10" fill="#b45309">• V = 10 mL：第一半中和点</text>
            <text x="430" y="106" fontSize="10" fill="#dc2626">• V = 20 mL：第一计量点 (NaHA)</text>
            <text x="430" y="130" fontSize="10" fill="#15803d">• V = 40 mL：第二计量点 (Na₂A)</text>
            <text x="430" y="156" fontSize="9.5" fill="#64748b">结合电荷守恒与物料守恒分析</text>
          </svg>
        ),
      };

    case 'cd-2025-y1-c2-open':
      return {
        title: 'CO₂ 催化加氢多反应能垒与主副反应路径示意',
        render: (p) => (
          <svg viewBox="0 0 640 195" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="195" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="195" fill={`url(#${p}-grid)`} />

            <line x1="70" y1="24" x2="70" y2="165" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="70" y1="165" x2="365" y2="165" stroke="#1e293b" strokeWidth="1.8" />
            <text x="64" y="28" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0f172a">能量</text>
            <text x="368" y="169" fontSize="10" fontWeight="700" fill="#0f172a">反应历程</text>

            <path d="M 88 100 Q 175 26 245 128" fill="none" stroke="#2563eb" strokeWidth="2.4" />
            <path d="M 88 100 Q 175 56 275 82" fill="none" stroke="#d97706" strokeWidth="2.2" strokeDasharray="5 3" />

            <line x1="88" y1="100" x2="132" y2="100" stroke="#334155" strokeWidth="2" />
            <text x="108" y="116" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#334155">CO₂ + H₂</text>
            <text x="278" y="138" fontSize="9.5" fontWeight="700" fill="#1d4ed8">主反应 (ΔH &lt; 0)</text>
            <text x="280" y="78" fontSize="9.5" fontWeight="700" fill="#b45309">竞争副反应 (RWGS)</text>

            <rect x="405" y="34" width="210" height="122" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="510" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">多重平衡耦合分析</text>
            <text x="420" y="82" fontSize="10" fill="#334155">• 盖斯定律合并 ΔH_总</text>
            <text x="420" y="104" fontSize="10" fill="#334155">• 温度/压强对主副反应平衡</text>
            <text x="420" y="126" fontSize="10" fill="#334155">• 转化率 vs 产物选择性权衡</text>
          </svg>
        ),
      };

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

            {/* Glass slab */}
            <rect x="135" y="68" width="370" height="72" fill="#e0f2fe" fillOpacity="0.65" stroke="#0284c7" strokeWidth="2" />
            <text x="490" y="108" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0369a1">平行玻璃砖</text>

            {/* Normal */}
            <line x1="250" y1="22" x2="250" y2="180" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />

            {/* Incident ray */}
            <line x1="175" y1="22" x2="250" y2="68" stroke="#0f172a" strokeWidth="2.4" markerEnd={`url(#${p}-arr-slate)`} />
            <text x="172" y="34" fontSize="10" fontWeight="700" fill="#0f172a">复色光</text>

            {/* Ray a (stronger bend) */}
            <line x1="250" y1="68" x2="282" y2="140" stroke="#7c3aed" strokeWidth="2.2" />
            <line x1="282" y1="140" x2="342" y2="177" stroke="#7c3aed" strokeWidth="2.2" markerEnd={`url(#${p}-arr-violet)`} />
            <text x="348" y="182" fontSize="10.5" fontWeight="700" fill="#6d28d9">a 光</text>

            {/* Ray b (weaker bend) */}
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

            {/* Magnetic region y >= 0 */}
            <rect x="85" y="24" width="380" height="126" fill="#eff6ff" fillOpacity="0.6" />
            <line x1="65" y1="150" x2="485" y2="150" stroke="#0f172a" strokeWidth="2" />
            <text x="490" y="154" fontSize="11" fontWeight="700" fill="#0f172a">x 轴</text>

            {/* B field dots */}
            {[120, 190, 260, 330, 400].map((bx) =>
              [48, 88, 126].map((by) => (
                <g key={`${bx}-${by}`}>
                  <circle cx={bx} cy={by} r="6" fill="none" stroke="#60a5fa" strokeWidth="1.1" />
                  <circle cx={bx} cy={by} r="1.8" fill="#2563eb" />
                </g>
              ))
            )}
            <text x="415" y="42" fontSize="10.5" fontWeight="700" fill="#1d4ed8">B (⊙ 向外)</text>

            {/* Trajectory */}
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

            {/* Left Circuit */}
            <rect x="46" y="34" width="265" height="138" fill="none" stroke="#1e293b" strokeWidth="2" />
            {/* Battery + r */}
            <rect x="92" y="160" width="58" height="24" rx="4" fill="#ffffff" stroke="#cbd5e1" />
            <line x1="112" y1="162" x2="112" y2="182" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="126" y1="166" x2="126" y2="178" stroke="#0f172a" strokeWidth="3.5" />
            <text x="121" y="196" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">E, r</text>

            {/* Ammeter */}
            <circle cx="230" cy="172" r="14" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
            <text x="230" y="176" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d4ed8">A</text>

            {/* Rheostat R */}
            <rect x="148" y="24" width="64" height="20" rx="3" fill="#fffbeb" stroke="#d97706" strokeWidth="1.8" />
            <text x="180" y="38" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">R (滑变)</text>

            {/* Voltmeter across battery */}
            <line x1="78" y1="104" x2="78" y2="172" stroke="#16a34a" strokeWidth="1.6" />
            <line x1="168" y1="104" x2="168" y2="172" stroke="#16a34a" strokeWidth="1.6" />
            <line x1="78" y1="104" x2="168" y2="104" stroke="#16a34a" strokeWidth="1.6" />
            <circle cx="123" cy="104" r="14" fill="#ffffff" stroke="#16a34a" strokeWidth="2" />
            <text x="123" y="108" textAnchor="middle" fontSize="11" fontWeight="800" fill="#15803d">V</text>

            {/* Right U-I Graph */}
            <line x1="395" y1="28" x2="395" y2="172" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="395" y1="172" x2="595" y2="172" stroke="#1e293b" strokeWidth="1.8" />
            <text x="388" y="34" textAnchor="end" fontSize="11" fontWeight="700" fill="#0f172a">U</text>
            <text x="600" y="176" fontSize="11" fontWeight="700" fill="#0f172a">I</text>
            <line x1="395" y1="54" x2="555" y2="172" stroke="#dc2626" strokeWidth="2.4" />
            <line x1="395" y1="42" x2="578" y2="172" stroke="#94a3b8" strokeWidth="1.6" strokeDasharray="4 3" />
            <text x="404" y="42" fontSize="9.5" fill="#64748b">真实 vs 测量图线（思考大小关系）</text>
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

            {/* Outer circle III */}
            <circle cx="235" cy="108" r="88" fill="none" stroke="#16a34a" strokeWidth="1.8" />
            {/* Inner circle I */}
            <circle cx="235" cy="108" r="42" fill="none" stroke="#2563eb" strokeWidth="1.8" />
            {/* Transfer ellipse II: touches left (235-42=193) and right (235+88=323) */}
            <ellipse cx="258" cy="108" rx="65" ry="58" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="5 3" />

            <circle cx="235" cy="108" r="12" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />
            <text x="235" y="112" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0f172a">地</text>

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

            {/* Left x-t */}
            <line x1="48" y1="95" x2="292" y2="95" stroke="#1e293b" strokeWidth="1.6" />
            <line x1="48" y1="26" x2="48" y2="164" stroke="#1e293b" strokeWidth="1.6" />
            <path d="M 48 95 Q 88 25 128 95 T 208 95 T 288 95" fill="none" stroke="#2563eb" strokeWidth="2.4" />
            <text x="44" y="30" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#1d4ed8">x</text>
            <text x="296" y="99" fontSize="10.5" fontWeight="700" fill="#1d4ed8">t</text>
            <text x="170" y="176" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e293b">振动图像（同一质点 · 周期 T）</text>

            {/* Right y-x */}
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

            {/* Floor & wall */}
            <line x1="70" y1="32" x2="70" y2="132" stroke="#334155" strokeWidth="4" />
            <line x1="70" y1="132" x2="565" y2="132" stroke="#334155" strokeWidth="2.2" />
            <text x="320" y="150" textAnchor="middle" fontSize="10" fill="#475569">光滑水平地面（分离临界条件：N_AB = 0 且 a_A = a_B）</text>

            {/* Spring */}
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

            {/* Left Series Circuit */}
            <rect x="44" y="34" width="220" height="132" fill="none" stroke="#1e293b" strokeWidth="2" />
            <circle cx="110" cy="34" r="15" fill="#fef3c7" stroke="#d97706" strokeWidth="1.8" />
            <text x="110" y="38" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">L₁</text>
            <circle cx="198" cy="34" r="15" fill="#fef3c7" stroke="#d97706" strokeWidth="1.8" />
            <text x="198" y="38" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">L₂</text>
            <text x="154" y="184" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">电源 E = 6 V, r = 2 Ω</text>
            <text x="154" y="106" textAnchor="middle" fontSize="10" fill="#475569">闭合欧姆式：2U_灯 + I·r = E</text>

            {/* Right I-U intersection */}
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

    /* -------------------- BIOLOGY BESPOKE -------------------- */
    case 'gk1-18-bio-1':
      return {
        title: '自然环境中种群数量“S”形增长曲线（Logistic）示意图',
        render: (p) => (
          <svg viewBox="0 0 640 195" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="195" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="195" fill={`url(#${p}-grid)`} />

            <line x1="72" y1="22" x2="72" y2="165" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="72" y1="165" x2="395" y2="165" stroke="#1e293b" strokeWidth="1.8" />
            <text x="66" y="28" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0f172a">种群数量 N</text>
            <text x="400" y="169" fontSize="10.5" fontWeight="700" fill="#0f172a">时间 t</text>

            {/* K line */}
            <line x1="72" y1="45" x2="385" y2="45" stroke="#dc2626" strokeWidth="1.4" strokeDasharray="5 3" />
            <text x="64" y="49" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#dc2626">K</text>

            {/* K/2 line */}
            <line x1="72" y1="105" x2="225" y2="105" stroke="#d97706" strokeWidth="1.2" strokeDasharray="3 3" />
            <text x="64" y="109" textAnchor="end" fontSize="10" fontWeight="700" fill="#b45309">K/2</text>

            {/* S-curve */}
            <path d="M 72 158 C 145 154, 175 130, 225 105 C 275 80, 305 49, 385 47" fill="none" stroke="#16a34a" strokeWidth="2.6" />
            <circle cx="225" cy="105" r="4.5" fill="#d97706" />

            <rect x="435" y="34" width="180" height="126" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="525" y="56" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">曲线特征思考点</text>
            <text x="450" y="82" fontSize="10" fill="#334155">• K 值（环境容纳量）随环境变吗？</text>
            <text x="450" y="106" fontSize="10" fill="#334155">• K/2 处增长速率 vs 增长率？</text>
            <text x="450" y="130" fontSize="10" fill="#334155">• 渔业捕捞与灭鼠最佳时点差异</text>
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

            {/* Axes */}
            <line x1="70" y1="103" x2="380" y2="103" stroke="#334155" strokeWidth="1.4" />
            <line x1="225" y1="20" x2="225" y2="188" stroke="#334155" strokeWidth="1.4" />
            <text x="385" y="107" fontSize="10.5" fontWeight="700" fill="#334155">x</text>
            <text x="231" y="26" fontSize="10.5" fontWeight="700" fill="#334155">y</text>

            {/* Asymptotes */}
            <line x1="95" y1="175" x2="355" y2="31" stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="95" y1="31" x2="355" y2="175" stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />

            {/* Hyperbola branches */}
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

/* ============================================================================
 * 2. SUBJECT-AWARE CONTEXTUAL SVG DIAGRAMS (ALL 6 SUBJECTS)
 * ============================================================================ */
export function getSubjectContextualFigure(
  subject: SubjectKey,
  ctx?: QuestionFigureContext
): ContextualFigureEntry {
  const text = `${ctx?.subType || ''} ${(ctx?.knowledgeTags || []).join(' ')} ${ctx?.q || ''}`;

  /* ========================= CHEMISTRY ========================= */
  if (subject === 'chem') {
    if (/晶胞|晶体|配位|面心|体心|均摊|密度/.test(text)) {
      return {
        title: '晶体结构与立方晶胞均摊模型示意',
        render: (p) => (
          <svg viewBox="0 0 640 175" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="175" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="175" fill={`url(#${p}-grid)`} />
            <g transform="translate(80, 14)">
              <polygon points="62,16 178,16 178,122 62,122" fill="none" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
              <line x1="28" y1="42" x2="62" y2="16" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
              <line x1="144" y1="42" x2="178" y2="16" stroke="#475569" strokeWidth="1.5" />
              <line x1="28" y1="148" x2="62" y2="122" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
              <line x1="144" y1="148" x2="178" y2="122" stroke="#475569" strokeWidth="1.5" />
              <polygon points="28,42 144,42 144,148 28,148" fill="none" stroke="#1e293b" strokeWidth="1.9" />
              {[
                [28, 42], [144, 42], [144, 148], [28, 148],
                [62, 16], [178, 16], [178, 122], [62, 122],
              ].map(([cx, cy], i) => (
                <circle key={i} cx={cx} cy={cy} r="5.5" fill="#2563eb" />
              ))}
              <circle cx="103" cy="82" r="6" fill="#dc2626" />
              <circle cx="86" cy="95" r="5" fill="#16a34a" />
            </g>
            <rect x="330" y="24" width="280" height="126" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="470" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">晶胞计算核心几何框架</text>
            <text x="348" y="74" fontSize="10" fill="#334155">• 均摊权重：顶 1/8 · 棱 1/4 · 面 1/2 · 体 1</text>
            <text x="348" y="98" fontSize="10" fill="#334155">• 密度公式：ρ = (Z · M) / (N_A · a³)</text>
            <text x="348" y="122" fontSize="10" fill="#334155">• 堆积缝隙：正四面体 vs 正八面体空隙</text>
          </svg>
        ),
      };
    }

    if (/电极|原电池|电解|电池|阳极|阴极|电渗析|交换膜/.test(text)) {
      return {
        title: '电化学装置与离子定向迁移通用模型图',
        render: (p) => (
          <svg viewBox="0 0 640 175" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="175" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="175" fill={`url(#${p}-grid)`} />
            <path d="M 155 50 L 155 24 L 485 24 L 485 50" fill="none" stroke="#334155" strokeWidth="2" />
            <rect x="275" y="12" width="90" height="24" rx="6" fill="#fef3c7" stroke="#d97706" />
            <text x="320" y="28" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">外电路 (e⁻ 流向?)</text>

            <rect x="100" y="50" width="440" height="106" rx="8" fill="#eff6ff" stroke="#334155" strokeWidth="1.8" />
            <rect x="145" y="64" width="18" height="78" rx="3" fill="#dc2626" />
            <rect x="477" y="64" width="18" height="78" rx="3" fill="#2563eb" />
            <line x1="320" y1="50" x2="320" y2="156" stroke="#16a34a" strokeWidth="2.4" strokeDasharray="5 3" />
            <text x="235" y="102" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#991b1b">室 I（氧化/失 e⁻ ?）</text>
            <text x="405" y="102" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e40af">室 II（还原/得 e⁻ ?）</text>
            <text x="320" y="142" textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#15803d">离子交换膜（阴/阳离子移动方向自判）</text>
          </svg>
        ),
      };
    }

    if (/流程|酸浸|浸出|滤渣|除杂|焙烧|煅烧|矿|工艺/.test(text)) {
      return {
        title: '化工工艺流程四段式分析结构框图',
        render: (p) => (
          <svg viewBox="0 0 640 155" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="155" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="155" fill={`url(#${p}-grid)`} />
            {[
              { x: 24, t: '1. 原料预处理', s: '粉碎 / 焙烧 / 酸碱浸出' },
              { x: 178, t: '2. 转化与除杂', s: '氧化还原 / 调 pH 沉淀' },
              { x: 332, t: '3. 核心分离', s: '萃取 / 过滤 / 蒸发结晶' },
              { x: 486, t: '4. 循环与产率', s: '绿色利用 / 滤液去向' },
            ].map((b, i) => (
              <g key={b.t}>
                <rect x={b.x} y="44" width="130" height="64" rx="8" fill={i === 2 ? '#ecfdf5' : '#f8fafc'} stroke="#334155" strokeWidth="1.5" />
                <text x={b.x + 65} y="70" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">{b.t}</text>
                <text x={b.x + 65} y="90" textAnchor="middle" fontSize="9" fill="#475569">{b.s}</text>
                {i < 3 && (
                  <line x1={b.x + 130} y1="76" x2={b.x + 150} y2="76" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
                )}
              </g>
            ))}
          </svg>
        ),
      };
    }

    if (/滴定|pH|Ksp|电离|水解|弱酸|弱碱|守恒/.test(text)) {
      return {
        title: '水溶液离子平衡与滴定曲线分析示意',
        render: (p) => (
          <svg viewBox="0 0 640 170" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="170" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="170" fill={`url(#${p}-grid)`} />
            <line x1="65" y1="20" x2="65" y2="145" stroke="#1e293b" strokeWidth="1.7" />
            <line x1="65" y1="145" x2="320" y2="145" stroke="#1e293b" strokeWidth="1.7" />
            <text x="58" y="26" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0f172a">pH</text>
            <text x="326" y="149" fontSize="10" fontWeight="700" fill="#0f172a">V(滴定剂)</text>
            <path d="M 65 128 C 145 124, 175 112, 185 82 C 195 52, 215 34, 305 28" fill="none" stroke="#2563eb" strokeWidth="2.4" />
            <line x1="65" y1="82" x2="305" y2="82" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
            <text x="58" y="86" textAnchor="end" fontSize="9.5" fill="#64748b">7</text>

            <rect x="385" y="24" width="225" height="122" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="497" y="46" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">三大守恒与常数工具</text>
            <text x="402" y="72" fontSize="10" fill="#334155">1. 电荷守恒：Σ(+) = Σ(−) 乘价态</text>
            <text x="402" y="94" fontSize="10" fill="#334155">2. 物料守恒：核心原子投料比不变</text>
            <text x="402" y="116" fontSize="10" fill="#334155">3. 质子守恒与 Ka·Kb = Kw</text>
          </svg>
        ),
      };
    }

    if (/平衡|转化率|ΔH|速率|活化能|容器|压强/.test(text)) {
      return {
        title: '化学反应能量壁垒与平衡移动图像示意',
        render: (p) => (
          <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />
            <line x1="65" y1="20" x2="65" y2="142" stroke="#1e293b" strokeWidth="1.7" />
            <line x1="65" y1="142" x2="315" y2="142" stroke="#1e293b" strokeWidth="1.7" />
            <path d="M 85 82 Q 160 20 250 112" fill="none" stroke="#dc2626" strokeWidth="2.3" />
            <path d="M 85 82 Q 160 48 250 112" fill="none" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="4 3" />
            <text x="160" y="28" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#dc2626">无催化 Ea</text>
            <text x="160" y="68" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#15803d">加催化 Ea′</text>
            <rect x="375" y="24" width="235" height="118" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="492" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">速率与平衡判据</text>
            <text x="392" y="74" fontSize="10" fill="#334155">• 催化剂只降 Ea，不改变 ΔH 与 K</text>
            <text x="392" y="96" fontSize="10" fill="#334155">• Q vs K 判断平衡移动方向</text>
            <text x="392" y="118" fontSize="10" fill="#334155">• 恒容充惰性气体：分压不变 v 不变</text>
          </svg>
        ),
      };
    }

    return {
      title: '化学实验 / 物质转化结构示意框架',
      render: (p) => (
        <svg viewBox="0 0 640 145" className="w-full h-auto block select-none">
          <DiagramSvgDefs prefix={p} />
          <rect x="0" y="0" width="640" height="145" fill="#ffffff" />
          <rect x="0" y="0" width="640" height="145" fill={`url(#${p}-grid)`} />
          {[
            { x: 32, t: '试剂 / 反应物', s: '条件・用量・状态(s/l/g)' },
            { x: 242, t: '反应发生 / 除杂', s: '氧化还原・配平・守恒' },
            { x: 452, t: '现象检验 / 尾气', s: '目标产物与防倒吸处理' },
          ].map((b, i) => (
            <g key={b.t}>
              <rect x={b.x} y="38" width="160" height="68" rx="8" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
              <text x={b.x + 80} y="65" textAnchor="middle" fontSize="10.8" fontWeight="700" fill="#0f172a">{b.t}</text>
              <text x={b.x + 80} y="86" textAnchor="middle" fontSize="9.5" fill="#475569">{b.s}</text>
              {i < 2 && (
                <line x1={b.x + 160} y1="72" x2={b.x + 204} y2="72" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
              )}
            </g>
          ))}
        </svg>
      ),
    };
  }

  /* ========================= PHYSICS ========================= */
  if (subject === 'phy') {
    if (/磁场|洛伦兹|质谱|回旋|偏转/.test(text)) {
      return {
        title: '带电粒子在匀强磁场中圆周偏转几何图',
        render: (p) => (
          <svg viewBox="0 0 640 175" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="175" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="175" fill={`url(#${p}-grid)`} />
            <rect x="52" y="20" width="280" height="135" rx="8" fill="#eff6ff" stroke="#60a5fa" />
            <text x="68" y="38" fontSize="10.5" fontWeight="700" fill="#1d4ed8">B (匀强磁场)</text>
            <path d="M 105 155 A 78 78 0 0 1 261 155" fill="none" stroke="#dc2626" strokeWidth="2.4" strokeDasharray="5 3" />
            <line x1="105" y1="155" x2="105" y2="108" stroke="#16a34a" strokeWidth="2" markerEnd={`url(#${p}-arr-emerald)`} />
            <text x="96" y="114" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#15803d">v</text>
            <circle cx="183" cy="155" r="3.5" fill="#0f172a" />
            <text x="183" y="147" textAnchor="middle" fontSize="9.5" fill="#334155">O (找圆心)</text>

            <rect x="372" y="24" width="238" height="126" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="491" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">磁场圆弧“找心定角”法</text>
            <text x="388" y="74" fontSize="10" fill="#334155">1. R = mv / (qB)，T = 2πm / (qB)</text>
            <text x="388" y="96" fontSize="10" fill="#334155">2. 垂直速度画垂线定圆心 O</text>
            <text x="388" y="118" fontSize="10" fill="#334155">3. 偏转角 = 圆心角 θ，t = (θ/2π)T</text>
          </svg>
        ),
      };
    }

    if (/电路|电阻|电动势|内阻|电流表|电压表|交变|变压器/.test(text)) {
      return {
        title: '电路动态分析 / 闭合电路等效示意图',
        render: (p) => (
          <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />
            <rect x="64" y="26" width="235" height="114" fill="none" stroke="#1e293b" strokeWidth="2" />
            <rect x="135" y="16" width="90" height="20" rx="3" fill="#fffbeb" stroke="#d97706" strokeWidth="1.6" />
            <text x="180" y="30" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">R_外（负载）</text>
            <text x="180" y="156" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">电源 E, r</text>
            <circle cx="299" cy="82" r="13" fill="#ffffff" stroke="#2563eb" strokeWidth="1.8" />
            <text x="299" y="86" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1d4ed8">A</text>

            <rect x="368" y="24" width="240" height="118" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="488" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">电路分析与电表规律</text>
            <text x="384" y="74" fontSize="10" fill="#334155">• 串反并同 / 闭合欧姆 I = E/(R+r)</text>
            <text x="384" y="96" fontSize="10" fill="#334155">• 交变电流算电表/热功看有效值</text>
            <text x="384" y="118" fontSize="10" fill="#334155">• 算电荷量 q 必须用平均值 nΔΦ/R总</text>
          </svg>
        ),
      };
    }

    return {
      title: '物理受力过程与矢量边界分析示意图',
      render: (p) => (
        <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
          <DiagramSvgDefs prefix={p} />
          <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
          <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />

          <line x1="65" y1="126" x2="320" y2="126" stroke="#334155" strokeWidth="2.2" />
          <rect x="148" y="84" width="62" height="42" rx="4" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.8" />
          <text x="179" y="109" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e3a8a">研究对象</text>
          <line x1="179" y1="84" x2="179" y2="42" stroke="#16a34a" strokeWidth="2" markerEnd={`url(#${p}-arr-emerald)`} />
          <line x1="179" y1="126" x2="179" y2="152" stroke="#dc2626" strokeWidth="2" markerEnd={`url(#${p}-arr-red)`} />
          <line x1="210" y1="105" x2="275" y2="105" stroke="#d97706" strokeWidth="2" markerEnd={`url(#${p}-arr-amber)`} />
          <text x="282" y="109" fontSize="10" fontWeight="700" fill="#b45309">v / a 方向</text>

          <rect x="368" y="24" width="242" height="118" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
          <text x="489" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">物理建模三步校验</text>
          <text x="384" y="74" fontSize="10" fill="#334155">1. 定研究对象 + 画受力/运动草图</text>
          <text x="384" y="96" fontSize="10" fill="#334155">2. 列原始公式（牛二 / 动能 / 动量）</text>
          <text x="384" y="118" fontSize="10" fill="#334155">3. 查矢量正负、刹车/临界时间边界</text>
        </svg>
      ),
    };
  }

  /* ========================= MATH ========================= */
  if (subject === 'math') {
    if (/双曲线|椭圆|抛物线|渐近线|离心率|焦点|圆锥曲线/.test(text)) {
      return {
        title: '圆锥曲线几何性质与焦点连线示意',
        render: (p) => (
          <svg viewBox="0 0 640 175" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="175" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="175" fill={`url(#${p}-grid)`} />
            <line x1="65" y1="88" x2="345" y2="88" stroke="#475569" strokeWidth="1.4" />
            <line x1="205" y1="18" x2="205" y2="158" stroke="#475569" strokeWidth="1.4" />
            <ellipse cx="205" cy="88" rx="112" ry="54" fill="none" stroke="#2563eb" strokeWidth="2.3" />
            <circle cx="122" cy="88" r="4" fill="#dc2626" />
            <circle cx="288" cy="88" r="4" fill="#dc2626" />
            <circle cx="255" cy="40" r="4" fill="#16a34a" />
            <line x1="122" y1="88" x2="255" y2="40" stroke="#16a34a" strokeWidth="1.4" strokeDasharray="3 3" />
            <line x1="288" y1="88" x2="255" y2="40" stroke="#16a34a" strokeWidth="1.4" strokeDasharray="3 3" />
            <text x="260" y="34" fontSize="10.5" fontWeight="700" fill="#15803d">P</text>
            <text x="122" y="105" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#dc2626">F₁</text>
            <text x="288" y="105" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#dc2626">F₂</text>

            <rect x="385" y="24" width="225" height="126" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="497" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">曲线定义与韦达联立点</text>
            <text x="402" y="74" fontSize="10" fill="#334155">• 第一定义：|PF₁| ± |PF₂| = 2a</text>
            <text x="402" y="96" fontSize="10" fill="#334155">• 焦半径 / 准线第二定义转化</text>
            <text x="402" y="118" fontSize="10" fill="#334155">• 直线联立：先判 Δ &gt; 0 再算弦长</text>
          </svg>
        ),
      };
    }

    if (/sin|cos|tan|三角|向量|角|正弦|余弦/.test(text)) {
      return {
        title: '三角函数相位波形与单位圆映射示意',
        render: (p) => (
          <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />
            <line x1="55" y1="84" x2="345" y2="84" stroke="#334155" strokeWidth="1.5" />
            <line x1="85" y1="22" x2="85" y2="148" stroke="#334155" strokeWidth="1.5" />
            <path d="M 85 84 Q 125 22 165 84 T 245 84 T 325 84" fill="none" stroke="#2563eb" strokeWidth="2.4" />
            <path d="M 85 45 Q 145 45 185 84 T 285 123" fill="none" stroke="#d97706" strokeWidth="1.8" strokeDasharray="4 3" />
            <rect x="385" y="24" width="225" height="118" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="497" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">三角相位平移判别要点</text>
            <text x="402" y="74" fontSize="10" fill="#334155">• 统一定角：左加右减仅对 x 生效</text>
            <text x="402" y="96" fontSize="10" fill="#334155">• 整体代换 u = ωx + φ 求区间最值</text>
            <text x="402" y="118" fontSize="10" fill="#334155">• 辅助角化一：a sin x + b cos x</text>
          </svg>
        ),
      };
    }

    return {
      title: '函数图像走势、导数极值与边界几何示意',
      render: (p) => (
        <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
          <DiagramSvgDefs prefix={p} />
          <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
          <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />
          <line x1="65" y1="125" x2="345" y2="125" stroke="#334155" strokeWidth="1.5" />
          <line x1="105" y1="22" x2="105" y2="148" stroke="#334155" strokeWidth="1.5" />
          <path d="M 80 120 C 125 32, 165 32, 200 84 C 235 135, 275 112, 325 35" fill="none" stroke="#2563eb" strokeWidth="2.4" />
          <circle cx="144" cy="54" r="4" fill="#dc2626" />
          <circle cx="250" cy="112" r="4" fill="#16a34a" />
          <line x1="115" y1="54" x2="175" y2="54" stroke="#dc2626" strokeWidth="1.4" strokeDasharray="3 3" />

          <rect x="385" y="24" width="225" height="118" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
          <text x="497" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">代数与几何联动排查</text>
          <text x="402" y="74" fontSize="10" fill="#334155">1. 先查定义域（对数真数/分母/根号）</text>
          <text x="402" y="96" fontSize="10" fill="#334155">2. 空集 / 端值等号 / 参数分类讨论</text>
          <text x="402" y="118" fontSize="10" fill="#334155">3. 极值点需检验 f′(x) 两侧变号</text>
        </svg>
      ),
    };
  }

  /* ========================= BIOLOGY ========================= */
  if (subject === 'bio') {
    if (/遗传|系谱|基因|配子|自由组合|分离|伴X|患病/.test(text)) {
      return {
        title: '单/双基因遗传分析与系谱逻辑示意',
        render: (p) => (
          <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />
            {/* Pedigree */}
            <rect x="112" y="34" width="24" height="24" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
            <circle cx="224" cy="46" r="13" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
            <line x1="136" y1="46" x2="211" y2="46" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="173" y1="46" x2="173" y2="82" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="135" y1="82" x2="212" y2="82" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="135" y1="82" x2="135" y2="104" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="212" y1="82" x2="212" y2="104" stroke="#1e293b" strokeWidth="1.8" />
            <rect x="123" y="104" width="24" height="24" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
            <circle cx="212" cy="116" r="13" fill="#1e293b" stroke="#1e293b" strokeWidth="2" />
            <text x="174" y="148" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">系谱特征先定显隐再定常/伴</text>

            <rect x="335" y="24" width="275" height="118" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="472" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">遗传推导核心口诀</text>
            <text x="352" y="74" fontSize="10" fill="#334155">• 无中生有为隐性；有中生无为显性</text>
            <text x="352" y="96" fontSize="10" fill="#334155">• 多对独立遗传：拆成单对再概率相乘</text>
            <text x="352" y="118" fontSize="10" fill="#334155">• 留意致死比例与雄配子部分不育</text>
          </svg>
        ),
      };
    }

    if (/光合|呼吸|CO2|C3|C5|ATP|NADPH|叶绿体|线粒体/.test(text)) {
      return {
        title: '细胞光合与呼吸代谢耦合路径示意',
        render: (p) => (
          <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />
            <rect x="42" y="34" width="175" height="96" rx="10" fill="#ecfeff" stroke="#0891b2" strokeWidth="1.5" />
            <text x="129" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#155e75">光反应（类囊体膜）</text>
            <text x="129" y="82" textAnchor="middle" fontSize="9.8" fill="#334155">水的光解 → O₂ + H⁺</text>
            <text x="129" y="102" textAnchor="middle" fontSize="9.8" fill="#334155">生成 ATP、NADPH</text>

            <line x1="217" y1="82" x2="262" y2="82" stroke="#0284c7" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />

            <rect x="268" y="34" width="215" height="96" rx="10" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
            <text x="375" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e">暗反应（叶绿体基质）</text>
            <text x="375" y="82" textAnchor="middle" fontSize="9.8" fill="#334155">
              <SciSvgText text="CO2 固定：CO2 + C5 → 2 C3" />
            </text>
            <text x="375" y="102" textAnchor="middle" fontSize="9.8" fill="#334155">
              <SciSvgText text="C3 还原 → (CH2O) + C5" />
            </text>

            <rect x="502" y="34" width="114" height="96" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="559" y="64" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">动态变化口诀</text>
            <text x="559" y="86" textAnchor="middle" fontSize="9.5" fill="#475569">查“生成速率”</text>
            <text x="559" y="104" textAnchor="middle" fontSize="9.5" fill="#475569">vs“消耗速率”</text>
          </svg>
        ),
      };
    }

    return {
      title: '生物体稳态调控与因果长句推导模型图',
      render: (p) => (
        <svg viewBox="0 0 640 150" className="w-full h-auto block select-none">
          <DiagramSvgDefs prefix={p} />
          <rect x="0" y="0" width="640" height="150" fill="#ffffff" />
          <rect x="0" y="0" width="640" height="150" fill={`url(#${p}-grid)`} />
          {[
            { x: 32, t: '刺激 / 处理变量', s: '内环境或实验干预变化' },
            { x: 242, t: '细胞 / 激素响应', s: '靶器官或酶活性直接改变' },
            { x: 452, t: '宏观稳态结果', s: '负反馈纠偏或表型指标' },
          ].map((b, i) => (
            <g key={b.t}>
              <rect x={b.x} y="38" width="160" height="68" rx="8" fill="#f0fdf4" stroke="#16a34a" strokeWidth="1.5" />
              <text x={b.x + 80} y="65" textAnchor="middle" fontSize="10.8" fontWeight="700" fill="#14532d">{b.t}</text>
              <text x={b.x + 80} y="86" textAnchor="middle" fontSize="9.5" fill="#334155">{b.s}</text>
              {i < 2 && (
                <line x1={b.x + 160} y1="72" x2={b.x + 204} y2="72" stroke="#16a34a" strokeWidth="2" markerEnd={`url(#${p}-arr-emerald)`} />
              )}
            </g>
          ))}
        </svg>
      ),
    };
  }

  /* ========================= CHINESE ========================= */
  if (subject === 'chinese') {
    if (/诗|词|赋|默写|意象|典故|情感|蜀道|赤壁/.test(text)) {
      return {
        title: '古诗文意象—手法—情感三层鉴赏结构图',
        render: (p) => (
          <svg viewBox="0 0 640 155" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="155" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="155" fill={`url(#${p}-grid)`} />
            {[
              { x: 30, t: '意象与典故锚点', s: '景物特点 / 化用典故原意' },
              { x: 240, t: '艺术表现手法', s: '借景抒情・动静・用典衬托' },
              { x: 450, t: '情感主旨落点', s: '羁旅・忧国・怀才・旷达 ?' },
            ].map((b, i) => (
              <g key={b.t}>
                <rect x={b.x} y="40" width="162" height="70" rx="8" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.4" />
                <text x={b.x + 81} y="68" textAnchor="middle" fontSize="10.8" fontWeight="700" fill="#991b1b">{b.t}</text>
                <text x={b.x + 81} y="89" textAnchor="middle" fontSize="9.5" fill="#475569">{b.s}</text>
                {i < 2 && (
                  <line x1={b.x + 162} y1="75" x2={b.x + 206} y2="75" stroke="#dc2626" strokeWidth="2" markerEnd={`url(#${p}-arr-red)`} />
                )}
              </g>
            ))}
          </svg>
        ),
      };
    }

    if (/信息|论证|原文|逻辑|文本|材料/.test(text)) {
      return {
        title: '信息类文本逻辑关系与选项四维排错图',
        render: (p) => (
          <svg viewBox="0 0 640 165" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="165" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="165" fill={`url(#${p}-grid)`} />

            <rect x="34" y="34" width="180" height="96" rx="10" fill="#fff7ed" stroke="#ea580c" strokeWidth="1.5" />
            <text x="124" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#9a3412">原文命题范围集合</text>
            <circle cx="124" cy="94" r="28" fill="#fed7aa" stroke="#ea580c" strokeDasharray="3 2" />
            <text x="124" y="98" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#7c2d12">限制条件子集</text>

            <line x1="214" y1="82" x2="262" y2="82" stroke="#ea580c" strokeWidth="2" markerEnd={`url(#${p}-arr-amber)`} />

            <rect x="268" y="24" width="340" height="116" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="438" y="46" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">比对选项四大高频设错陷阱</text>
            <text x="286" y="70" fontSize="10" fill="#334155">1. 范围偷换：把“部分/有时”偷换为“凡是/必然”</text>
            <text x="286" y="92" fontSize="10" fill="#334155">2. 因果/条件倒置：把必要条件写为“只要…就…”</text>
            <text x="286" y="114" fontSize="10" fill="#334155">3. 已然未然混淆 / 4. 论据与论点张冠李戴</text>
          </svg>
        ),
      };
    }

    return {
      title: '语言文字与文本句法主干剖析框架图',
      render: (p) => (
        <svg viewBox="0 0 640 150" className="w-full h-auto block select-none">
          <DiagramSvgDefs prefix={p} />
          <rect x="0" y="0" width="640" height="150" fill="#ffffff" />
          <rect x="0" y="0" width="640" height="150" fill={`url(#${p}-grid)`} />
          {[
            { x: 30, t: '提取主干成分', s: '主语—谓语—宾语搭配' },
            { x: 240, t: '核对修饰与关联', s: '介词残缺・语序・一面对两面' },
            { x: 450, t: '语境衔接落点', s: '话题一致・情感色彩吻合' },
          ].map((b, i) => (
            <g key={b.t}>
              <rect x={b.x} y="38" width="162" height="68" rx="8" fill="#f8fafc" stroke="#475569" strokeWidth="1.5" />
              <text x={b.x + 81} y="65" textAnchor="middle" fontSize="10.8" fontWeight="700" fill="#0f172a">{b.t}</text>
              <text x={b.x + 81} y="86" textAnchor="middle" fontSize="9.5" fill="#475569">{b.s}</text>
              {i < 2 && (
                <line x1={b.x + 162} y1="72" x2={b.x + 206} y2="72" stroke="#dc2626" strokeWidth="2" markerEnd={`url(#${p}-arr-red)`} />
              )}
            </g>
          ))}
        </svg>
      ),
    };
  }

  /* ========================= ENGLISH ========================= */
  if (/写作|作文|邮件|应用文|续写|letter|write|email|润色/i.test(text)) {
    return {
      title: '高考英语应用文 / 读后续写情绪动作链结构图',
      render: (p) => (
        <svg viewBox="0 0 640 155" className="w-full h-auto block select-none">
          <DiagramSvgDefs prefix={p} />
          <rect x="0" y="0" width="640" height="155" fill="#ffffff" />
          <rect x="0" y="0" width="640" height="155" fill={`url(#${p}-grid)`} />
          {[
            { x: 26, t: 'Para 1 开篇点题', s: '写信目的 / 前情情绪承接' },
            { x: 235, t: 'Para 2 细节推进', s: '2–3 要点或 Show-don’t-tell 动作链' },
            { x: 444, t: 'Para 3 升华收尾', s: '期待回复 / 主题回扣' },
          ].map((b, i) => (
            <g key={b.t}>
              <rect x={b.x} y="40" width="170" height="70" rx="8" fill="#faf5ff" stroke="#7c3aed" strokeWidth="1.4" />
              <text x={b.x + 85} y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#5b21b6">{b.t}</text>
              <text x={b.x + 85} y="89" textAnchor="middle" fontSize="9.2" fill="#475569">{b.s}</text>
              {i < 2 && (
                <line x1={b.x + 170} y1="75" x2={b.x + 205} y2="75" stroke="#7c3aed" strokeWidth="2" markerEnd={`url(#${p}-arr-violet)`} />
              )}
            </g>
          ))}
        </svg>
      ),
    };
  }

  if (/paragraph|infer|title|refer|mean|heading|阅读|原文|定位/i.test(text)) {
    return {
      title: 'English Reading Discourse & Paraphrase Locator',
      render: (p) => (
        <svg viewBox="0 0 640 155" className="w-full h-auto block select-none">
          <DiagramSvgDefs prefix={p} />
          <rect x="0" y="0" width="640" height="155" fill="#ffffff" />
          <rect x="0" y="0" width="640" height="155" fill={`url(#${p}-grid)`} />
          {[
            { x: 26, t: '1. 题干定位词', s: '专有名词 / 转折词 / 指代前句' },
            { x: 235, t: '2. 原文语义比对', s: 'Paraphrase 同义替换核验' },
            { x: 444, t: '3. 排除干扰模板', s: '无中生有・绝对化・过度推断' },
          ].map((b, i) => (
            <g key={b.t}>
              <rect x={b.x} y="40" width="170" height="70" rx="8" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.4" />
              <text x={b.x + 85} y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e3a8a">{b.t}</text>
              <text x={b.x + 85} y="89" textAnchor="middle" fontSize="9.2" fill="#475569">{b.s}</text>
              {i < 2 && (
                <line x1={b.x + 170} y1="75" x2={b.x + 205} y2="75" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
              )}
            </g>
          ))}
        </svg>
      ),
    };
  }

  return {
    title: '英语句法结构与语境填空判定树（Syntax Tree）',
    render: (p) => (
      <svg viewBox="0 0 640 155" className="w-full h-auto block select-none">
        <DiagramSvgDefs prefix={p} />
        <rect x="0" y="0" width="640" height="155" fill="#ffffff" />
        <rect x="0" y="0" width="640" height="155" fill={`url(#${p}-grid)`} />
        {[
          { x: 26, t: 'Step 1 辨句中谓语', s: '已有谓语且无连词 → 考虑非谓语' },
          { x: 235, t: 'Step 2 定逻辑主被动', s: 'doing 主动/进行 vs done 被动/完成' },
          { x: 444, t: 'Step 3 查从句/情态', s: '关系词缺成分? 时态/虚拟倒装?' },
        ].map((b, i) => (
          <g key={b.t}>
            <rect x={b.x} y="40" width="170" height="70" rx="8" fill="#f8fafc" stroke="#475569" strokeWidth="1.4" />
            <text x={b.x + 85} y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">{b.t}</text>
            <text x={b.x + 85} y="89" textAnchor="middle" fontSize="9.2" fill="#475569">{b.s}</text>
            {i < 2 && (
              <line x1={b.x + 170} y1="75" x2={b.x + 205} y2="75" stroke="#7c3aed" strokeWidth="2" markerEnd={`url(#${p}-arr-violet)`} />
            )}
          </g>
        ))}
      </svg>
    ),
  };
}
