import React from 'react';
import { SciSvgText } from '../../utils/sciText';
import { DiagramSvgDefs } from '../diagrams/DiagramShell';

export interface FigureEntry {
  title: string;
  caption?: string;
  render: (prefix: string) => React.ReactNode;
}

export function getBioQuestionFigureEntry(itemId: string): FigureEntry | null {
  switch (itemId) {
    case 'gk1x-25-bio-2':
      return {
        title: 'PCR 扩增与酶切电泳图谱（已知条件示意）',
        caption: '图谱仅展示已知基因型片段大小及该男性个体的电泳条带分布，请据此独立判断遗传方式。',
        render: (p) => (
          <svg viewBox="0 0 640 230" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="230" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="230" fill={`url(#${p}-grid)`} />

            {/* Dark agarose gel chamber */}
            <rect x="44" y="28" width="350" height="176" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
            <text x="219" y="20" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0f172a">
              琼脂糖凝胶电泳条带图（bp）
            </text>

            {/* Wells */}
            <rect x="92" y="42" width="46" height="8" rx="2" fill="#475569" />
            <rect x="196" y="42" width="46" height="8" rx="2" fill="#475569" />
            <rect x="300" y="42" width="46" height="8" rx="2" fill="#475569" />

            <text x="115" y="64" textAnchor="middle" fontSize="10.5" fill="#cbd5e1" fontWeight="600">Marker</text>
            <text x="219" y="64" textAnchor="middle" fontSize="10.5" fill="#93c5fd" fontWeight="600">正常参考 A</text>
            <text x="323" y="64" textAnchor="middle" fontSize="10.5" fill="#fde68a" fontWeight="700">某男性成员</text>

            {/* Size guide lines */}
            {[
              { y: 92, label: '800 bp' },
              { y: 126, label: '600 bp' },
              { y: 168, label: '200 bp' },
            ].map((g) => (
              <g key={g.label}>
                <line x1="56" y1={g.y} x2="380" y2={g.y} stroke="#334155" strokeWidth="0.8" strokeDasharray="3 3" />
                <text x="37" y={g.y + 4} textAnchor="end" fontSize="10.5" fontWeight="700" fill="#334155">
                  {g.label}
                </text>
                {/* Marker band */}
                <rect x="95" y={g.y - 3} width="40" height="6" rx="2" fill="#94a3b8" />
              </g>
            ))}

            {/* Reference A: 600 + 200 */}
            <rect x="199" y="123" width="40" height="6" rx="2" fill="#38bdf8" />
            <rect x="199" y="165" width="40" height="6" rx="2" fill="#38bdf8" />

            {/* Sample male: 800 + 600 + 200 */}
            <rect x="303" y="89" width="40" height="6.5" rx="2" fill="#fbbf24" />
            <rect x="303" y="123" width="40" height="6.5" rx="2" fill="#fbbf24" />
            <rect x="303" y="165" width="40" height="6.5" rx="2" fill="#fbbf24" />

            {/* Right restriction schematic */}
            <g transform="translate(418, 34)">
              <rect x="0" y="0" width="198" height="168" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
              <text x="99" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1e293b">
                等位基因酶切位点对比
              </text>

              <text x="16" y="48" fontSize="10.5" fontWeight="700" fill="#0369a1">正常基因 A（有酶切位点）</text>
              <line x1="16" y1="62" x2="180" y2="62" stroke="#0284c7" strokeWidth="3.5" />
              <line x1="138" y1="50" x2="138" y2="74" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="2 2" />
              <text x="76" y="78" textAnchor="middle" fontSize="10" fill="#475569">600 bp</text>
              <text x="160" y="78" textAnchor="middle" fontSize="10" fill="#475569">200 bp</text>

              <text x="16" y="108" fontSize="10.5" fontWeight="700" fill="#b45309">致病基因 a（位点丢失）</text>
              <line x1="16" y1="122" x2="180" y2="122" stroke="#d97706" strokeWidth="3.5" />
              <text x="98" y="139" textAnchor="middle" fontSize="10" fill="#475569">800 bp（完整单带）</text>

              <text x="99" y="158" textAnchor="middle" fontSize="10" fill="#64748b">
                提示：考虑体细胞内该基因的拷贝数
              </text>
            </g>
          </svg>
        ),
      };

    case 'b24-2':
      return {
        title: 'ATP 分子结构简式图（含化学键标注）',
        caption: '图中“—”表示普通磷酸键/连接，“～”表示高能磷酸键（特殊化学键）。',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            {/* Adenosine A */}
            <rect x="34" y="54" width="124" height="62" rx="10" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.6" />
            <text x="96" y="82" textAnchor="middle" fontSize="20" fontWeight="800" fill="#1e3a8a">A</text>
            <text x="96" y="104" textAnchor="middle" fontSize="10.5" fill="#1d4ed8">腺苷（腺嘌呤 + 核糖）</text>

            {/* Ordinary bond */}
            <line x1="158" y1="85" x2="210" y2="85" stroke="#475569" strokeWidth="3" />
            <text x="184" y="72" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">普通键 —</text>

            {/* P alpha */}
            <circle cx="242" cy="85" r="28" fill="#f0fdf4" stroke="#16a34a" strokeWidth="1.8" />
            <text x="242" y="88" textAnchor="middle" fontSize="18" fontWeight="800" fill="#14532d">P</text>
            <text x="242" y="105" textAnchor="middle" fontSize="10" fill="#15803d">α 位</text>

            {/* High-energy bond 1 */}
            <path d="M 272 85 Q 285 73 298 85 T 324 85" fill="none" stroke="#dc2626" strokeWidth="3.2" />
            <text x="298" y="68" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#dc2626">～</text>

            {/* P beta */}
            <circle cx="356" cy="85" r="28" fill="#fffbeb" stroke="#d97706" strokeWidth="1.8" />
            <text x="356" y="88" textAnchor="middle" fontSize="18" fontWeight="800" fill="#78350f">P</text>
            <text x="356" y="105" textAnchor="middle" fontSize="10" fill="#b45309">β 位</text>

            {/* High-energy bond 2 */}
            <path d="M 386 85 Q 399 73 412 85 T 438 85" fill="none" stroke="#dc2626" strokeWidth="3.2" />
            <text x="412" y="68" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#dc2626">～</text>

            {/* P gamma */}
            <circle cx="470" cy="85" r="28" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.8" />
            <text x="470" y="88" textAnchor="middle" fontSize="18" fontWeight="800" fill="#7f1d1d">P</text>
            <text x="470" y="105" textAnchor="middle" fontSize="10" fill="#b91c1c">γ 位（末端）</text>

            {/* Bracket for AMP */}
            <path d="M 36 126 L 36 136 L 268 136 L 268 126" fill="none" stroke="#2563eb" strokeWidth="1.5" />
            <text x="152" y="156" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1d4ed8">
              腺嘌呤核糖核苷酸（RNA 基本单位之一）
            </text>

            <text x="562" y="76" textAnchor="middle" fontSize="11" fontWeight="700" fill="#b91c1c">P：磷酸基团</text>
            <text x="562" y="96" textAnchor="middle" fontSize="10" fill="#475569">1 个 A + 3 个 P</text>
            <text x="562" y="114" textAnchor="middle" fontSize="10" fill="#dc2626">共含 2 个 “～”</text>
          </svg>
        ),
      };

    case 'b25-16':
      return {
        title: '温室番茄四组补光与增施 CO₂ 生理指标对比图',
        caption: '依据题干实测表绘制四组净光合速率柱状图（对照 7.5、甲 14.0、乙 10.0、丙 17.5 μmol·m⁻²·s⁻¹）及光/暗反应耦合示意图。',
        render: (p) => {
          const bars = [
            { name: '对照', cond: '200 / 400', val: 7.5, chla: '42.8', color: '#94a3b8' },
            { name: '甲（仅补光）', cond: '400 / 400', val: 14.0, chla: '59.1', color: '#f59e0b' },
            { name: '乙（仅加CO₂）', cond: '200 / 800', val: 10.0, chla: '55.3', color: '#06b6d4' },
            { name: '丙（双强化）', cond: '400 / 800', val: 17.5, chla: '65.0', color: '#10b981' },
          ];
          return (
            <svg viewBox="0 0 640 245" className="w-full h-auto block select-none">
              <DiagramSvgDefs prefix={p} />
              <rect x="0" y="0" width="640" height="245" fill="#ffffff" />
              <rect x="0" y="0" width="640" height="245" fill={`url(#${p}-grid)`} />

              {/* Left Bar Chart */}
              <line x1="56" y1="30" x2="56" y2="190" stroke="#334155" strokeWidth="1.5" markerStart={`url(#${p}-arr-slate)`} />
              <line x1="56" y1="190" x2="365" y2="190" stroke="#334155" strokeWidth="1.5" />
              <text x="52" y="22" fontSize="10.5" fontWeight="700" fill="#1e293b">净光合速率</text>

              {[5, 10, 15, 20].map((tick) => {
                const y = 190 - (tick / 20) * 144;
                return (
                  <g key={tick}>
                    <line x1="52" y1={y} x2="360" y2={y} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
                    <text x="48" y={y + 3.5} textAnchor="end" fontSize="10" fill="#64748b">{tick}</text>
                  </g>
                );
              })}

              {bars.map((b, i) => {
                const bx = 74 + i * 72;
                const bh = (b.val / 20) * 144;
                const by = 190 - bh;
                return (
                  <g key={b.name}>
                    <rect x={bx} y={by} width="42" height={bh} rx="4" fill={b.color} />
                    <text x={bx + 21} y={by - 5} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0f172a">
                      {b.val.toFixed(1)}
                    </text>
                    <text x={bx + 21} y="206" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e293b">
                      {b.name}
                    </text>
                    <text x={bx + 21} y="220" textAnchor="middle" fontSize="10" fill="#64748b">
                      {b.cond}
                    </text>
                    <text x={bx + 21} y="233" textAnchor="middle" fontSize="10" fill="#0f766e">
                      Chl:{b.chla}
                    </text>
                  </g>
                );
              })}

              {/* Right Chloroplast coupling */}
              <g transform="translate(388, 26)">
                <rect x="0" y="0" width="232" height="196" rx="14" fill="#f0fdf4" stroke="#16a34a" strokeWidth="1.6" />
                <text x="116" y="20" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#14532d">
                  叶绿体光—暗反应耦合框图
                </text>
                <rect x="16" y="34" width="90" height="84" rx="8" fill="#ecfeff" stroke="#0891b2" strokeWidth="1.2" />
                <text x="61" y="54" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#155e75">类囊体薄膜</text>
                <text x="61" y="72" textAnchor="middle" fontSize="10" fill="#0e7490">光反应阶段</text>
                <text x="61" y="90" textAnchor="middle" fontSize="10" fill="#334155">色素吸收光能</text>
                <text x="61" y="106" textAnchor="middle" fontSize="10" fill="#334155">（红光/蓝紫光）</text>

                <rect x="128" y="34" width="88" height="84" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="1.2" />
                <text x="172" y="54" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">叶绿体基质</text>
                <text x="172" y="72" textAnchor="middle" fontSize="10" fill="#b45309">暗反应阶段</text>
                <text x="172" y="90" textAnchor="middle" fontSize="10" fill="#334155">
                  <SciSvgText text="CO2 + C5 → 2C3" />
                </text>
                <text x="172" y="106" textAnchor="middle" fontSize="10" fill="#334155">
                  <SciSvgText text="C3 还原 → (CH2O)" />
                </text>

                <line x1="106" y1="68" x2="125" y2="68" stroke="#0284c7" strokeWidth="1.8" markerEnd={`url(#${p}-arr-blue)`} />
                <text x="116" y="61" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1d4ed8">?</text>

                <rect x="16" y="132" width="200" height="50" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
                <text x="116" y="150" textAnchor="middle" fontSize="10" fill="#334155">气孔导度：甲 0.15 vs 丙 0.13</text>
                <text x="116" y="168" textAnchor="middle" fontSize="10" fill="#334155">胞间 CO₂ = 供给吸收差 / 细胞呼吸平衡</text>
              </g>
            </svg>
          );
        },
      };

    case 'b25-20':
      return {
        title: '水稻叶色与粒色双性状调控网络 & 4号染色体基因位置示意',
        caption: '仅呈现两对性状共有基因 D/d 与 A/a、B/b 同位于 4 号染色体的已知结构，供推导组合概率。',
        render: (p) => (
          <svg viewBox="0 0 640 220" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="220" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="220" fill={`url(#${p}-grid)`} />

            {/* Left Genetic Control Diagram */}
            <rect x="20" y="20" width="330" height="180" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="185" y="42" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0f172a">
              共用位点 D/d 的双性状调控关系
            </text>

            <rect x="36" y="60" width="124" height="54" rx="8" fill="#faf5ff" stroke="#7c3aed" strokeWidth="1.3" />
            <text x="98" y="80" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#5b21b6">叶色（9∶7）</text>
            <text x="98" y="99" textAnchor="middle" fontSize="10" fill="#334155">A_D_ 紫叶 / 其余绿叶</text>

            <rect x="190" y="60" width="144" height="54" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="1.3" />
            <text x="262" y="80" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">粒色（9∶3∶4）</text>
            <text x="262" y="99" textAnchor="middle" fontSize="10" fill="#334155">B_D_紫 / bbD_棕 / _ _dd白</text>

            <rect x="86" y="136" width="198" height="48" rx="8" fill="#ecfdf5" stroke="#16a34a" strokeWidth="1.3" />
            <text x="185" y="156" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#166534">
              关键交集基因：D / d
            </text>
            <text x="185" y="174" textAnchor="middle" fontSize="10" fill="#334155">
              紫叶植株必含 D_（即 DD 或 Dd）
            </text>
            <line x1="150" y1="136" x2="112" y2="116" stroke="#16a34a" strokeWidth="1.5" markerEnd={`url(#${p}-arr-emerald)`} />
            <line x1="220" y1="136" x2="255" y2="116" stroke="#16a34a" strokeWidth="1.5" markerEnd={`url(#${p}-arr-emerald)`} />

            {/* Right Chromosome 4 schematic */}
            <rect x="370" y="20" width="250" height="180" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="495" y="42" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0f172a">
              植株 M（AaBbDD）基因位置
            </text>
            <text x="495" y="62" textAnchor="middle" fontSize="10" fill="#64748b">
              4 号同源染色体（A/a 与 B/b 同链）
            </text>

            {/* Homologous Chr 4 pair */}
            <rect x="444" y="80" width="16" height="96" rx="8" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.6" />
            <rect x="530" y="80" width="16" height="96" rx="8" fill="#fef3c7" stroke="#d97706" strokeWidth="1.6" />

            <line x1="444" y1="106" x2="460" y2="106" stroke="#1d4ed8" strokeWidth="2.5" />
            <line x1="530" y1="106" x2="546" y2="106" stroke="#b45309" strokeWidth="2.5" />
            <text x="434" y="110" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#dc2626">A (红)</text>
            <text x="556" y="110" fontSize="10.5" fontWeight="700" fill="#475569">a</text>

            <line x1="444" y1="146" x2="460" y2="146" stroke="#1d4ed8" strokeWidth="2.5" />
            <line x1="530" y1="146" x2="546" y2="146" stroke="#b45309" strokeWidth="2.5" />
            <text x="434" y="150" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#ca8a04">B/b (黄)</text>
            <text x="556" y="150" fontSize="10.5" fontWeight="700" fill="#475569">b/B</text>

            <text x="495" y="191" textAnchor="middle" fontSize="10" fill="#64748b">
              思考：两条连锁相位不同会如何影响 F₂？
            </text>
          </svg>
        ),
      };

    case 'b24-30':
      return {
        title: '吞噬细胞摄入病原体蛋白 A 诱导免疫流程示意',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            {/* Pathogen + Protein A */}
            <circle cx="58" cy="95" r="24" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.6" />
            <text x="58" y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#991b1b">病原体</text>
            <text x="58" y="107" textAnchor="middle" fontSize="10" fill="#dc2626">蛋白 A</text>

            <line x1="84" y1="95" x2="122" y2="95" stroke="#475569" strokeWidth="1.6" markerEnd={`url(#${p}-arr-slate)`} />
            <text x="103" y="85" textAnchor="middle" fontSize="10" fill="#475569">胞吞</text>

            {/* Phagocyte cell */}
            <rect x="128" y="30" width="246" height="132" rx="22" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.8" />
            <text x="251" y="50" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e3a8a">吞噬细胞（APC）</text>

            {/* Lysosome */}
            <circle cx="204" cy="100" r="36" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
            <text x="204" y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">溶酶体</text>
            <text x="204" y="107" textAnchor="middle" fontSize="10" fill="#b45309">蛋白酶水解</text>
            <text x="204" y="121" textAnchor="middle" fontSize="10" fill="#334155">→ 多肽片段</text>

            <line x1="242" y1="100" x2="278" y2="100" stroke="#1d4ed8" strokeWidth="1.6" markerEnd={`url(#${p}-arr-blue)`} />

            {/* Surface MHC presentation */}
            <rect x="284" y="72" width="76" height="56" rx="8" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.3" />
            <text x="322" y="95" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e40af">抗原肽段</text>
            <text x="322" y="112" textAnchor="middle" fontSize="10" fill="#334155">呈递到细胞表面</text>

            <line x1="376" y1="95" x2="416" y2="95" stroke="#15803d" strokeWidth="1.8" markerEnd={`url(#${p}-arr-emerald)`} />

            {/* T / B -> Plasma cell */}
            <rect x="422" y="52" width="90" height="86" rx="10" fill="#f0fdf4" stroke="#16a34a" strokeWidth="1.5" />
            <text x="467" y="77" textAnchor="middle" fontSize="10" fontWeight="700" fill="#166534">辅助性 T 细胞</text>
            <text x="467" y="95" textAnchor="middle" fontSize="10" fill="#334155">激活 B 细胞</text>
            <text x="467" y="113" textAnchor="middle" fontSize="10" fill="#15803d">增殖分化</text>

            <line x1="514" y1="95" x2="542" y2="95" stroke="#6d28d9" strokeWidth="1.8" markerEnd={`url(#${p}-arr-violet)`} />

            <rect x="546" y="64" width="74" height="62" rx="10" fill="#faf5ff" stroke="#7c3aed" strokeWidth="1.5" />
            <text x="583" y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#5b21b6">浆细胞</text>
            <text x="583" y="110" textAnchor="middle" fontSize="10" fill="#6d28d9">分泌抗体</text>
          </svg>
        ),
      };

    case 'b24-32':
      return {
        title: '杂交水稻细胞质雄性不育系（乙）与恢复系（丙）杂交流程图',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            {/* Step 1: 回交 */}
            <rect x="24" y="28" width="278" height="152" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="163" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
              （1）连续回交选育不育系乙
            </text>
            <rect x="38" y="62" width="110" height="36" rx="7" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.2" />
            <text x="93" y="84" textAnchor="middle" fontSize="10" fontWeight="700" fill="#991b1b">♀ 雄性不育（含 A）</text>

            <rect x="178" y="62" width="110" height="36" rx="7" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.2" />
            <text x="233" y="84" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e40af">♂ 优良纯合体甲</text>

            <line x1="163" y1="98" x2="163" y2="122" stroke="#475569" strokeWidth="1.5" markerEnd={`url(#${p}-arr-slate)`} />
            <text x="220" y="114" fontSize="10" fill="#475569">× 甲 连续回交</text>

            <rect x="52" y="126" width="222" height="40" rx="8" fill="#fff1f2" stroke="#e11d48" strokeWidth="1.3" />
            <text x="163" y="144" textAnchor="middle" fontSize="10" fontWeight="700" fill="#9f1239">优良雄性不育系 乙</text>
            <text x="163" y="159" textAnchor="middle" fontSize="10" fill="#be123c">子代始终全部雄性不育</text>

            {/* Step 2: 恢复系丙杂交 */}
            <rect x="328" y="28" width="288" height="152" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.3" />
            <text x="472" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#14532d">
              （2）与恢复系丙杂交恢复育性
            </text>

            <rect x="344" y="62" width="112" height="36" rx="7" fill="#fff1f2" stroke="#e11d48" strokeWidth="1.2" />
            <text x="400" y="84" textAnchor="middle" fontSize="10" fontWeight="700" fill="#9f1239">♀ 不育系 乙</text>

            <rect x="488" y="62" width="112" height="36" rx="7" fill="#ecfdf5" stroke="#16a34a" strokeWidth="1.2" />
            <text x="544" y="84" textAnchor="middle" fontSize="10" fontWeight="700" fill="#166534">♂ 恢复系 丙（R）</text>

            <line x1="472" y1="98" x2="472" y2="122" stroke="#15803d" strokeWidth="1.5" markerEnd={`url(#${p}-arr-emerald)`} />

            <rect x="358" y="126" width="228" height="40" rx="8" fill="#ffffff" stroke="#16a34a" strokeWidth="1.5" />
            <text x="472" y="144" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#15803d">
              <SciSvgText text="F1 杂交稻（均雄性可育）" />
            </text>
            <text x="472" y="159" textAnchor="middle" fontSize="10" fill="#334155">
              基因 R 产物抑制基因 A 表达 → 杂种优势
            </text>
          </svg>
        ),
      };

    case 'cd-2025-y2-b-open':
    case 'sc-bio-1':
    case 'sc-750-bio-3':
      return {
        title: '水稻光合作用类囊体光反应与基质卡尔文循环耦合示意图',
        caption: '图中“?”处待填物质及其瞬时变化请结合供能关系与 CO₂ 固定消耗过程推演。',
        render: (p) => (
          <svg viewBox="0 0 640 220" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="220" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="220" fill={`url(#${p}-grid)`} />

            {/* Outer chloroplast envelope */}
            <rect x="20" y="18" width="600" height="184" rx="18" fill="#f0fdf4" stroke="#16a34a" strokeWidth="1.8" />
            <text x="320" y="38" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#14532d">
              叶肉细胞叶绿体光合生理过程框架图
            </text>

            {/* Thylakoid */}
            <rect x="42" y="54" width="218" height="128" rx="12" fill="#ecfeff" stroke="#0891b2" strokeWidth="1.5" />
            <text x="151" y="75" textAnchor="middle" fontSize="11" fontWeight="700" fill="#155e75">类囊体薄膜（光反应）</text>
            <text x="151" y="98" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0f172a">
              <SciSvgText text="光能 + H2O → O2↑ + H+ + e-" />
            </text>
            <rect x="64" y="114" width="174" height="50" rx="8" fill="#ffffff" stroke="#06b6d4" strokeWidth="1" />
            <text x="151" y="135" textAnchor="middle" fontSize="10" fill="#0e7490">跨膜 H⁺ 梯度 → ATP 合成酶</text>
            <text x="151" y="153" textAnchor="middle" fontSize="10" fill="#334155">NADP⁺ 接受去向 [ ? ]</text>

            {/* Middle coupling arrows */}
            <line x1="262" y1="98" x2="318" y2="98" stroke="#1d4ed8" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
            <text x="290" y="88" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1d4ed8">ATP / NADPH</text>

            <line x1="318" y1="138" x2="262" y2="138" stroke="#64748b" strokeWidth="1.6" strokeDasharray="3 3" markerEnd={`url(#${p}-arr-slate)`} />
            <text x="290" y="154" textAnchor="middle" fontSize="10" fill="#64748b">ADP+Pi / NADP⁺</text>

            {/* Stroma Calvin */}
            <rect x="322" y="54" width="276" height="128" rx="12" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
            <text x="460" y="75" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e">叶绿体基质（暗反应）</text>

            <circle cx="385" cy="128" r="24" fill="#ffffff" stroke="#d97706" strokeWidth="1.4" />
            <text x="385" y="132" textAnchor="middle" fontSize="12" fontWeight="800" fill="#92400e">
              <SciSvgText text="C5" />
            </text>

            <circle cx="532" cy="128" r="24" fill="#ffffff" stroke="#dc2626" strokeWidth="1.4" />
            <text x="532" y="132" textAnchor="middle" fontSize="12" fontWeight="800" fill="#991b1b">
              <SciSvgText text="C3" />
            </text>

            <path d="M 412 114 Q 460 94 506 114" fill="none" stroke="#15803d" strokeWidth="1.8" markerEnd={`url(#${p}-arr-emerald)`} />
            <text x="460" y="96" textAnchor="middle" fontSize="10" fontWeight="700" fill="#166534">
              <SciSvgText text="CO2 固定（中断点!）" />
            </text>

            <path d="M 506 146 Q 460 166 412 146" fill="none" stroke="#1d4ed8" strokeWidth="1.8" markerEnd={`url(#${p}-arr-blue)`} />
            <text x="460" y="172" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e40af">还原再生（耗能）</text>
          </svg>
        ),
      };

    case 'lz-2025-y1-b-open':
      return {
        title: '寒冷刺激体温调节反射弧与下丘脑—垂体—甲状腺调控框图',
        render: (p) => (
          <svg viewBox="0 0 640 210" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="210" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="210" fill={`url(#${p}-grid)`} />

            {/* Left Reflex Arc */}
            <rect x="18" y="20" width="286" height="170" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="161" y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
              神经调节基本路径（反射弧）
            </text>
            {[
              { x: 28, y: 60, w: 94, txt: '冷觉感受器', tone: '#eff6ff', bd: '#2563eb' },
              { x: 168, y: 60, w: 124, txt: '下丘脑体温中枢', tone: '#fef2f2', bd: '#dc2626' },
              { x: 28, y: 126, w: 132, txt: '骨骼肌/汗腺/血管', tone: '#f0fdf4', bd: '#16a34a' },
            ].map((b) => (
              <g key={b.txt}>
                <rect x={b.x} y={b.y} width={b.w} height="38" rx="8" fill={b.tone} stroke={b.bd} strokeWidth="1.3" />
                <text x={b.x + b.w / 2} y={b.y + 23} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">{b.txt}</text>
              </g>
            ))}
            <line x1="124" y1="79" x2="165" y2="79" stroke="#1d4ed8" strokeWidth="1.6" markerEnd={`url(#${p}-arr-blue)`} />
            <text x="145" y="71" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1d4ed8">传入</text>
            <path d="M 230 98 L 230 145 L 163 145" fill="none" stroke="#15803d" strokeWidth="1.6" markerEnd={`url(#${p}-arr-emerald)`} />
            <text x="230" y="160" textAnchor="middle" fontSize="10" fontWeight="700" fill="#15803d">传出效应</text>
            <text x="160" y="114" textAnchor="middle" fontSize="10" fill="#475569">感受器 → 中枢整合 → 效应器</text>

            {/* Right Endocrine Axis */}
            <rect x="322" y="20" width="298" height="170" rx="10" fill="#fffbeb" stroke="#fcd34d" strokeWidth="1.3" />
            <text x="471" y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e">
              分级调节与稳态自稳回路
            </text>

            <rect x="344" y="58" width="96" height="36" rx="8" fill="#ffffff" stroke="#d97706" strokeWidth="1.4" />
            <text x="392" y="80" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">下丘脑</text>

            <line x1="440" y1="76" x2="482" y2="76" stroke="#b45309" strokeWidth="1.6" markerEnd={`url(#${p}-arr-amber)`} />
            <text x="461" y="68" textAnchor="middle" fontSize="10" fontWeight="700" fill="#b45309">TRH</text>

            <rect x="486" y="58" width="112" height="36" rx="8" fill="#ffffff" stroke="#d97706" strokeWidth="1.4" />
            <text x="542" y="80" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">垂体</text>

            <line x1="542" y1="94" x2="542" y2="128" stroke="#b45309" strokeWidth="1.6" markerEnd={`url(#${p}-arr-amber)`} />
            <text x="562" y="115" fontSize="10" fontWeight="700" fill="#b45309">TSH</text>

            <rect x="462" y="132" width="136" height="40" rx="8" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
            <text x="530" y="150" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#991b1b">甲状腺</text>
            <text x="530" y="164" textAnchor="middle" fontSize="10" fill="#dc2626">分泌甲状腺激素</text>

            <path d="M 462 152 Q 380 152 380 98" fill="none" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="4 3" markerEnd={`url(#${p}-arr-red)`} />
            <text x="392" y="142" textAnchor="middle" fontSize="10" fontWeight="700" fill="#dc2626">激素作用于靶器官（?）</text>
          </svg>
        ),
      };

    case 'my-2025-y1-b-open':
      return {
        title: '果蝇体色（常染色体 A/a）与眼色（X 染色体 B/b）杂交图解',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            <rect x="46" y="28" width="220" height="52" rx="10" fill="#fdf2f8" stroke="#db2777" strokeWidth="1.5" />
            <text x="156" y="51" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#9d174d">P ♀：灰身红眼雌果蝇</text>
            <text x="156" y="69" textAnchor="middle" fontSize="10" fill="#be185d">
              <SciSvgText text="基因型（A_ X^B X^?）" />
            </text>

            <text x="320" y="60" textAnchor="middle" fontSize="18" fontWeight="800" fill="#334155">×</text>

            <rect x="374" y="28" width="220" height="52" rx="10" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.5" />
            <text x="484" y="51" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1e40af">P ♂：灰身红眼雄果蝇</text>
            <text x="484" y="69" textAnchor="middle" fontSize="10" fill="#1d4ed8">
              <SciSvgText text="基因型（A_ X^B Y）" />
            </text>

            <line x1="320" y1="74" x2="320" y2="112" stroke="#475569" strokeWidth="1.8" markerEnd={`url(#${p}-arr-slate)`} />

            <rect x="148" y="116" width="344" height="52" rx="10" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
            <text x="320" y="139" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0f172a">
              F₁ 关键突破口：出现「黑身白眼雄果蝇」
            </text>
            <text x="320" y="157" textAnchor="middle" fontSize="10.2" fill="#dc2626">
              隐性基因纯合/半合回推双亲配子构成
            </text>
          </svg>
        ),
      };

    case 'gk1x-24-bio-2':
      return {
        title: '单一限制酶切 vs 双限制酶定向切割对比示意',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            <rect x="20" y="24" width="286" height="142" rx="10" fill="#fef2f2" stroke="#fca5a5" strokeWidth="1.3" />
            <text x="163" y="46" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991b1b">单一酶切（相同黏性末端）</text>
            <circle cx="96" cy="108" r="36" fill="none" stroke="#dc2626" strokeWidth="4" strokeDasharray="165 30" />
            <text x="96" y="112" textAnchor="middle" fontSize="10" fill="#7f1d1d">质粒易自身环化</text>
            <line x1="170" y1="98" x2="276" y2="98" stroke="#dc2626" strokeWidth="4" />
            <text x="170" y="88" fontSize="10" fontWeight="700" fill="#991b1b">5′-AATT</text>
            <text x="276" y="88" textAnchor="end" fontSize="10" fontWeight="700" fill="#991b1b">TTAA-5′</text>
            <text x="223" y="124" textAnchor="middle" fontSize="10" fill="#7f1d1d">正接 / 反向插入均可连</text>

            <rect x="334" y="24" width="286" height="142" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.3" />
            <text x="477" y="46" textAnchor="middle" fontSize="11" fontWeight="700" fill="#166534">双酶切（不同黏性末端）</text>
            <circle cx="410" cy="108" r="36" fill="none" stroke="#16a34a" strokeWidth="4" strokeDasharray="165 30" />
            <text x="410" y="106" textAnchor="middle" fontSize="10" fontWeight="700" fill="#15803d">EcoRI 端</text>
            <text x="410" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0284c7">BamHI 端</text>
            <line x1="484" y1="98" x2="594" y2="98" stroke="#16a34a" strokeWidth="4" />
            <text x="484" y="88" fontSize="10" fontWeight="700" fill="#15803d">AATT</text>
            <text x="594" y="88" textAnchor="end" fontSize="10" fontWeight="700" fill="#0284c7">CTAG</text>
            <text x="539" y="124" textAnchor="middle" fontSize="10" fill="#166534">防环化 + 定向连接</text>
          </svg>
        ),
      };

    case 'sc-750-bio-2':
      return {
        title: '同尾酶 BamHI 与 BglII 切割并连接后形成的新杂合序列',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            <rect x="28" y="24" width="264" height="62" rx="8" fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.2" />
            <text x="160" y="45" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e40af">BamHI 切质粒左端</text>
            <text x="160" y="68" textAnchor="middle" fontSize="11" fontFamily="monospace" fill="#0f172a">
              5′-G↓GATCC-3′ → 5′-G + GATC
            </text>

            <rect x="348" y="24" width="264" height="62" rx="8" fill="#ecfdf5" stroke="#10b981" strokeWidth="1.2" />
            <text x="480" y="45" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#065f46">BglII 切目的基因</text>
            <text x="480" y="68" textAnchor="middle" fontSize="11" fontFamily="monospace" fill="#0f172a">
              5′-A↓GATCT-3′ → GATC + T-3′
            </text>

            <line x1="160" y1="88" x2="260" y2="118" stroke="#1d4ed8" strokeWidth="1.6" markerEnd={`url(#${p}-arr-blue)`} />
            <line x1="480" y1="88" x2="380" y2="118" stroke="#15803d" strokeWidth="1.6" markerEnd={`url(#${p}-arr-emerald)`} />

            <rect x="132" y="120" width="376" height="50" rx="10" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
            <text x="320" y="142" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e">
              连接酶缝合后的重组连接区序列：
            </text>
            <text x="320" y="160" textAnchor="middle" fontSize="12.5" fontFamily="monospace" fontWeight="800" fill="#b45309">
              5′-G G A T C T-3′  （对照两种酶识别位点！）
            </text>
          </svg>
        ),
      };

    case 'sc-bio-3':
      return {
        title: '单基因遗传病典型家系系谱图',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            {/* I1 normal male, I2 normal female */}
            <rect x="200" y="34" width="38" height="38" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
            <text x="219" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">I₁</text>
            <line x1="238" y1="53" x2="342" y2="53" stroke="#1e293b" strokeWidth="2.2" />
            <circle cx="361" cy="53" r="19" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
            <text x="361" y="57" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">I₂</text>

            {/* Descent */}
            <line x1="290" y1="53" x2="290" y2="112" stroke="#1e293b" strokeWidth="2.2" />
            <circle cx="290" cy="133" r="20" fill="#1e293b" stroke="#1e293b" strokeWidth="2.2" />
            <text x="290" y="137" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">II₁</text>
            <text x="330" y="138" fontSize="11" fontWeight="700" fill="#dc2626">患病女儿</text>

            {/* Legend */}
            <g transform="translate(456, 40)">
              <rect x="0" y="0" width="152" height="106" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
              <rect x="14" y="16" width="14" height="14" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
              <text x="36" y="27" fontSize="10" fill="#334155">正常男性</text>
              <circle cx="21" cy="50" r="7" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
              <text x="36" y="54" fontSize="10" fill="#334155">正常女性</text>
              <circle cx="21" cy="78" r="7" fill="#1e293b" stroke="#1e293b" strokeWidth="1.6" />
              <text x="36" y="82" fontSize="10" fill="#dc2626" fontWeight="700">患病女性</text>
            </g>
          </svg>
        ),
      };

    default:
      return null;
  }
}
