import React from 'react';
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

export function getChemBioBespokeFigure(itemId: string): ContextualFigureEntry | null {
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
            <text x="175" y="112" textAnchor="middle" fontSize="10" fontWeight="700" fill="#5b21b6">H₂O</text>
            <line x1="191" y1="108" x2="225" y2="108" stroke="#dc2626" strokeWidth="1.8" markerEnd={`url(#${p}-arr-red)`} />
            <text x="210" y="99" textAnchor="middle" fontSize="10" fontWeight="700" fill="#dc2626">?</text>

            <line x1="358" y1="115" x2="282" y2="115" stroke="#d97706" strokeWidth="1.8" markerEnd={`url(#${p}-arr-amber)`} />
            <text x="348" y="135" textAnchor="middle" fontSize="10" fontWeight="700" fill="#b45309">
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
              <polygon points="75,20 225,20 225,150 75,150" fill="none" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              <line x1="30" y1="55" x2="75" y2="20" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              <line x1="180" y1="55" x2="225" y2="20" stroke="#475569" strokeWidth="1.6" />
              <line x1="30" y1="185" x2="75" y2="150" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
              <line x1="180" y1="185" x2="225" y2="150" stroke="#475569" strokeWidth="1.6" />
              <polygon points="30,55 180,55 180,185 30,185" fill="none" stroke="#1e293b" strokeWidth="2" />
              <line x1="105" y1="55" x2="105" y2="185" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="30" y1="120" x2="180" y2="120" stroke="#cbd5e1" strokeWidth="1" />

              {[
                [30, 55], [180, 55], [180, 185], [30, 185],
                [75, 20], [225, 20], [225, 150], [75, 150],
              ].map(([cx, cy], i) => (
                <circle key={`v-${i}`} cx={cx} cy={cy} r="7" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.6" />
              ))}
              {[
                [105, 120], [150, 85], [127, 37], [127, 167], [52, 102], [202, 102],
              ].map(([cx, cy], i) => (
                <circle key={`f-${i}`} cx={cx} cy={cy} r="6.5" fill="#7dd3fc" stroke="#0284c7" strokeWidth="1.5" />
              ))}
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

              {[
                [30, 55], [175, 55], [175, 180], [30, 180],
                [75, 20], [220, 20], [220, 145], [75, 145],
              ].map(([cx, cy], i) => (
                <circle key={`v-${i}`} cx={cx} cy={cy} r="6.5" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.5" />
              ))}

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
                  <text x="18" y="190" fontSize="10" fontWeight="700" fill="#dc2626">(0,0,0)</text>
                  <text x="178" y="190" fontSize="10" fontWeight="700" fill="#475569">x</text>
                  <text x="16" y="55" fontSize="10" fontWeight="700" fill="#475569">z</text>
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
                <text x={b.x + b.w / 2} y={98} textAnchor="middle" fontSize="10" fill="#475569">
                  <SciSvgText text={b.sub} />
                </text>
              </g>
            ))}

            <line x1="128" y1="84" x2="159" y2="84" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
            <line x1="276" y1="84" x2="307" y2="84" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
            <line x1="428" y1="84" x2="459" y2="84" stroke="#2563eb" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />

            <line x1="370" y1="116" x2="370" y2="140" stroke="#dc2626" strokeWidth="1.6" markerEnd={`url(#${p}-arr-red)`} />
            <text x="370" y="154" textAnchor="middle" fontSize="10" fontWeight="700" fill="#b91c1c">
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
                <text x={b.x + b.w / 2} y={96} textAnchor="middle" fontSize="10" fill="#475569">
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

            <line x1="72" y1="22" x2="72" y2="180" stroke="#1e293b" strokeWidth="1.8" />
            <line x1="72" y1="180" x2="380" y2="180" stroke="#1e293b" strokeWidth="1.8" />
            <text x="58" y="26" textAnchor="end" fontSize="11" fontWeight="700" fill="#0f172a">pH</text>
            <text x="384" y="184" fontSize="10.5" fontWeight="700" fill="#0f172a">V(NaOH)/mL</text>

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

            <path
              d="M 72 152 C 110 144, 172 135, 198 112 C 218 94, 240 89, 285 82 C 308 78, 316 58, 324 46 C 335 34, 355 32, 372 31"
              fill="none"
              stroke="#2563eb"
              strokeWidth="2.6"
            />
            <circle cx="135" cy="139" r="4" fill="#d97706" />
            <circle cx="198" cy="112" r="4.5" fill="#dc2626" />
            <circle cx="324" cy="46" r="4.5" fill="#16a34a" />

            <rect x="415" y="34" width="200" height="142" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="515" y="56" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">关键滴定节点（已知体积）</text>
            <text x="430" y="82" fontSize="10" fill="#b45309">• V = 10 mL：第一半中和点</text>
            <text x="430" y="106" fontSize="10" fill="#dc2626">• V = 20 mL：第一计量点 (NaHA)</text>
            <text x="430" y="130" fontSize="10" fill="#15803d">• V = 40 mL：第二计量点 (Na₂A)</text>
            <text x="430" y="156" fontSize="10" fill="#64748b">结合电荷守恒与物料守恒分析</text>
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
            <text x="108" y="116" textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">CO₂ + H₂</text>
            <text x="278" y="138" fontSize="10" fontWeight="700" fill="#1d4ed8">主反应 (ΔH &lt; 0)</text>
            <text x="280" y="78" fontSize="10" fontWeight="700" fill="#b45309">竞争副反应 (RWGS)</text>

            <rect x="405" y="34" width="210" height="122" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="510" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">多重平衡耦合分析</text>
            <text x="420" y="82" fontSize="10" fill="#334155">• 盖斯定律合并 ΔH_总</text>
            <text x="420" y="104" fontSize="10" fill="#334155">• 温度/压强对主副反应平衡</text>
            <text x="420" y="126" fontSize="10" fill="#334155">• 转化率 vs 产物选择性权衡</text>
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

            <line x1="72" y1="45" x2="385" y2="45" stroke="#dc2626" strokeWidth="1.4" strokeDasharray="5 3" />
            <text x="64" y="49" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#dc2626">K</text>

            <line x1="72" y1="105" x2="225" y2="105" stroke="#d97706" strokeWidth="1.2" strokeDasharray="3 3" />
            <text x="64" y="109" textAnchor="end" fontSize="10" fontWeight="700" fill="#b45309">K/2</text>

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

    default:
      return null;
  }
}
