import React, { useId, useState } from 'react';
import { ChevronDown, ChevronRight, Maximize2 } from 'lucide-react';
import { SubjectKey } from '../types/workbench';
import { SciSvgText, SciText } from '../utils/sciText';
import { DiagramLightboxModal, DiagramSvgDefs } from './diagrams/DiagramShell';
import {
  getAdditionalBespokeFigure,
  getOriginalSupplementFigure,
  getSubjectContextualFigure,
  QuestionFigureContext,
} from './diagrams/SubjectContextualFigures';

interface FigureEntry {
  title: string;
  caption?: string;
  render: (prefix: string) => React.ReactNode;
}

function getFigureEntry(itemId: string): FigureEntry | null {
  switch (itemId) {
    /* ========================= BIOLOGY ========================= */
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
              <text x="76" y="78" textAnchor="middle" fontSize="9.5" fill="#475569">600 bp</text>
              <text x="160" y="78" textAnchor="middle" fontSize="9.5" fill="#475569">200 bp</text>

              <text x="16" y="108" fontSize="10.5" fontWeight="700" fill="#b45309">致病基因 a（位点丢失）</text>
              <line x1="16" y1="122" x2="180" y2="122" stroke="#d97706" strokeWidth="3.5" />
              <text x="98" y="139" textAnchor="middle" fontSize="9.5" fill="#475569">800 bp（完整单带）</text>

              <text x="99" y="158" textAnchor="middle" fontSize="9.5" fill="#64748b">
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
                    <text x="48" y={y + 3.5} textAnchor="end" fontSize="9.5" fill="#64748b">{tick}</text>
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
                    <text x={bx + 21} y="220" textAnchor="middle" fontSize="8.8" fill="#64748b">
                      {b.cond}
                    </text>
                    <text x={bx + 21} y="233" textAnchor="middle" fontSize="8.5" fill="#0f766e">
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
                <text x="61" y="72" textAnchor="middle" fontSize="9.5" fill="#0e7490">光反应阶段</text>
                <text x="61" y="90" textAnchor="middle" fontSize="9.5" fill="#334155">色素吸收光能</text>
                <text x="61" y="106" textAnchor="middle" fontSize="9.5" fill="#334155">（红光/蓝紫光）</text>

                <rect x="128" y="34" width="88" height="84" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="1.2" />
                <text x="172" y="54" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">叶绿体基质</text>
                <text x="172" y="72" textAnchor="middle" fontSize="9.5" fill="#b45309">暗反应阶段</text>
                <text x="172" y="90" textAnchor="middle" fontSize="9.5" fill="#334155">
                  <SciSvgText text="CO2 + C5 → 2C3" />
                </text>
                <text x="172" y="106" textAnchor="middle" fontSize="9.5" fill="#334155">
                  <SciSvgText text="C3 还原 → (CH2O)" />
                </text>

                <line x1="106" y1="68" x2="125" y2="68" stroke="#0284c7" strokeWidth="1.8" markerEnd={`url(#${p}-arr-blue)`} />
                <text x="116" y="61" textAnchor="middle" fontSize="9" fontWeight="700" fill="#1d4ed8">?</text>

                <rect x="16" y="132" width="200" height="50" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
                <text x="116" y="150" textAnchor="middle" fontSize="9.5" fill="#334155">气孔导度：甲 0.15 vs 丙 0.13</text>
                <text x="116" y="168" textAnchor="middle" fontSize="9.5" fill="#334155">胞间 CO₂ = 供给吸收差 / 细胞呼吸平衡</text>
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
            <text x="98" y="99" textAnchor="middle" fontSize="9.8" fill="#334155">A_D_ 紫叶 / 其余绿叶</text>

            <rect x="190" y="60" width="144" height="54" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="1.3" />
            <text x="262" y="80" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">粒色（9∶3∶4）</text>
            <text x="262" y="99" textAnchor="middle" fontSize="9.8" fill="#334155">B_D_紫 / bbD_棕 / _ _dd白</text>

            <rect x="86" y="136" width="198" height="48" rx="8" fill="#ecfdf5" stroke="#16a34a" strokeWidth="1.3" />
            <text x="185" y="156" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#166534">
              关键交集基因：D / d
            </text>
            <text x="185" y="174" textAnchor="middle" fontSize="9.5" fill="#334155">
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

            <text x="495" y="191" textAnchor="middle" fontSize="9.5" fill="#64748b">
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
            <text x="58" y="107" textAnchor="middle" fontSize="9.5" fill="#dc2626">蛋白 A</text>

            <line x1="84" y1="95" x2="122" y2="95" stroke="#475569" strokeWidth="1.6" markerEnd={`url(#${p}-arr-slate)`} />
            <text x="103" y="85" textAnchor="middle" fontSize="9" fill="#475569">胞吞</text>

            {/* Phagocyte cell */}
            <rect x="128" y="30" width="246" height="132" rx="22" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.8" />
            <text x="251" y="50" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e3a8a">吞噬细胞（APC）</text>

            {/* Lysosome */}
            <circle cx="204" cy="100" r="36" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
            <text x="204" y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">溶酶体</text>
            <text x="204" y="107" textAnchor="middle" fontSize="9.2" fill="#b45309">蛋白酶水解</text>
            <text x="204" y="121" textAnchor="middle" fontSize="9.2" fill="#334155">→ 多肽片段</text>

            <line x1="242" y1="100" x2="278" y2="100" stroke="#1d4ed8" strokeWidth="1.6" markerEnd={`url(#${p}-arr-blue)`} />

            {/* Surface MHC presentation */}
            <rect x="284" y="72" width="76" height="56" rx="8" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.3" />
            <text x="322" y="95" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e40af">抗原肽段</text>
            <text x="322" y="112" textAnchor="middle" fontSize="9.2" fill="#334155">呈递到细胞表面</text>

            <line x1="376" y1="95" x2="416" y2="95" stroke="#15803d" strokeWidth="1.8" markerEnd={`url(#${p}-arr-emerald)`} />

            {/* T / B -> Plasma cell */}
            <rect x="422" y="52" width="90" height="86" rx="10" fill="#f0fdf4" stroke="#16a34a" strokeWidth="1.5" />
            <text x="467" y="77" textAnchor="middle" fontSize="10" fontWeight="700" fill="#166534">辅助性 T 细胞</text>
            <text x="467" y="95" textAnchor="middle" fontSize="9.5" fill="#334155">激活 B 细胞</text>
            <text x="467" y="113" textAnchor="middle" fontSize="9.5" fill="#15803d">增殖分化</text>

            <line x1="514" y1="95" x2="542" y2="95" stroke="#6d28d9" strokeWidth="1.8" markerEnd={`url(#${p}-arr-violet)`} />

            <rect x="546" y="64" width="74" height="62" rx="10" fill="#faf5ff" stroke="#7c3aed" strokeWidth="1.5" />
            <text x="583" y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#5b21b6">浆细胞</text>
            <text x="583" y="110" textAnchor="middle" fontSize="9.2" fill="#6d28d9">分泌抗体</text>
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
            <text x="220" y="114" fontSize="9.2" fill="#475569">× 甲 连续回交</text>

            <rect x="52" y="126" width="222" height="40" rx="8" fill="#fff1f2" stroke="#e11d48" strokeWidth="1.3" />
            <text x="163" y="144" textAnchor="middle" fontSize="10" fontWeight="700" fill="#9f1239">优良雄性不育系 乙</text>
            <text x="163" y="159" textAnchor="middle" fontSize="9.2" fill="#be123c">子代始终全部雄性不育</text>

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
            <text x="472" y="159" textAnchor="middle" fontSize="9.2" fill="#334155">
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
            <text x="151" y="135" textAnchor="middle" fontSize="9.8" fill="#0e7490">跨膜 H⁺ 梯度 → ATP 合成酶</text>
            <text x="151" y="153" textAnchor="middle" fontSize="9.8" fill="#334155">NADP⁺ 接受去向 [ ? ]</text>

            {/* Middle coupling arrows */}
            <line x1="262" y1="98" x2="318" y2="98" stroke="#1d4ed8" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />
            <text x="290" y="88" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1d4ed8">ATP / NADPH</text>

            <line x1="318" y1="138" x2="262" y2="138" stroke="#64748b" strokeWidth="1.6" strokeDasharray="3 3" markerEnd={`url(#${p}-arr-slate)`} />
            <text x="290" y="154" textAnchor="middle" fontSize="9" fill="#64748b">ADP+Pi / NADP⁺</text>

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
            <text x="460" y="96" textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#166534">
              <SciSvgText text="CO2 固定（中断点!）" />
            </text>

            <path d="M 506 146 Q 460 166 412 146" fill="none" stroke="#1d4ed8" strokeWidth="1.8" markerEnd={`url(#${p}-arr-blue)`} />
            <text x="460" y="172" textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#1e40af">还原再生（耗能）</text>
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
            <text x="145" y="71" textAnchor="middle" fontSize="9" fontWeight="700" fill="#1d4ed8">传入</text>
            <path d="M 230 98 L 230 145 L 163 145" fill="none" stroke="#15803d" strokeWidth="1.6" markerEnd={`url(#${p}-arr-emerald)`} />
            <text x="230" y="160" textAnchor="middle" fontSize="9" fontWeight="700" fill="#15803d">传出效应</text>
            <text x="160" y="114" textAnchor="middle" fontSize="9.2" fill="#475569">感受器 → 中枢整合 → 效应器</text>

            {/* Right Endocrine Axis */}
            <rect x="322" y="20" width="298" height="170" rx="10" fill="#fffbeb" stroke="#fcd34d" strokeWidth="1.3" />
            <text x="471" y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e">
              分级调节与稳态自稳回路
            </text>

            <rect x="344" y="58" width="96" height="36" rx="8" fill="#ffffff" stroke="#d97706" strokeWidth="1.4" />
            <text x="392" y="80" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">下丘脑</text>

            <line x1="440" y1="76" x2="482" y2="76" stroke="#b45309" strokeWidth="1.6" markerEnd={`url(#${p}-arr-amber)`} />
            <text x="461" y="68" textAnchor="middle" fontSize="9.2" fontWeight="700" fill="#b45309">TRH</text>

            <rect x="486" y="58" width="112" height="36" rx="8" fill="#ffffff" stroke="#d97706" strokeWidth="1.4" />
            <text x="542" y="80" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400e">垂体</text>

            <line x1="542" y1="94" x2="542" y2="128" stroke="#b45309" strokeWidth="1.6" markerEnd={`url(#${p}-arr-amber)`} />
            <text x="562" y="115" fontSize="9.2" fontWeight="700" fill="#b45309">TSH</text>

            <rect x="462" y="132" width="136" height="40" rx="8" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
            <text x="530" y="150" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#991b1b">甲状腺</text>
            <text x="530" y="164" textAnchor="middle" fontSize="9.2" fill="#dc2626">分泌甲状腺激素</text>

            <path d="M 462 152 Q 380 152 380 98" fill="none" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="4 3" markerEnd={`url(#${p}-arr-red)`} />
            <text x="392" y="142" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#dc2626">激素作用于靶器官（?）</text>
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
            <text x="96" y="112" textAnchor="middle" fontSize="9.5" fill="#7f1d1d">质粒易自身环化</text>
            <line x1="170" y1="98" x2="276" y2="98" stroke="#dc2626" strokeWidth="4" />
            <text x="170" y="88" fontSize="9" fontWeight="700" fill="#991b1b">5′-AATT</text>
            <text x="276" y="88" textAnchor="end" fontSize="9" fontWeight="700" fill="#991b1b">TTAA-5′</text>
            <text x="223" y="124" textAnchor="middle" fontSize="9.5" fill="#7f1d1d">正接 / 反向插入均可连</text>

            <rect x="334" y="24" width="286" height="142" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.3" />
            <text x="477" y="46" textAnchor="middle" fontSize="11" fontWeight="700" fill="#166534">双酶切（不同黏性末端）</text>
            <circle cx="410" cy="108" r="36" fill="none" stroke="#16a34a" strokeWidth="4" strokeDasharray="165 30" />
            <text x="410" y="106" textAnchor="middle" fontSize="9" fontWeight="700" fill="#15803d">EcoRI 端</text>
            <text x="410" y="120" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0284c7">BamHI 端</text>
            <line x1="484" y1="98" x2="594" y2="98" stroke="#16a34a" strokeWidth="4" />
            <text x="484" y="88" fontSize="9" fontWeight="700" fill="#15803d">AATT</text>
            <text x="594" y="88" textAnchor="end" fontSize="9" fontWeight="700" fill="#0284c7">CTAG</text>
            <text x="539" y="124" textAnchor="middle" fontSize="9.5" fill="#166534">防环化 + 定向连接</text>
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

    /* ========================= PHYSICS ========================= */
    case 'p24-17':
      return {
        title: '竖直平面内固定光滑大圆环与小环下滑示意图',
        render: (p) => (
          <svg viewBox="0 0 640 220" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="220" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="220" fill={`url(#${p}-grid)`} />

            {/* Large ring */}
            <circle cx="240" cy="112" r="76" fill="none" stroke="#334155" strokeWidth="5" />
            <circle cx="240" cy="112" r="76" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
            <circle cx="240" cy="112" r="3" fill="#0f172a" />
            <text x="230" y="116" textAnchor="end" fontSize="11" fontWeight="700" fill="#334155">O</text>

            {/* Vertical tangent line at Q */}
            <line x1="316" y1="26" x2="316" y2="196" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 4" />
            <circle cx="316" cy="112" r="5" fill="#0284c7" />
            <text x="328" y="116" fontSize="11.5" fontWeight="700" fill="#0369a1">Q（右侧切点）</text>

            {/* Small bead at top */}
            <rect x="233" y="28" width="14" height="14" rx="4" fill="#dc2626" />
            <text x="240" y="20" textAnchor="middle" fontSize="11" fontWeight="700" fill="#dc2626">顶端释放（v₀ = 0）</text>

            {/* Bottom mark */}
            <circle cx="240" cy="188" r="4" fill="#15803d" />
            <text x="240" y="206" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#15803d">底部（最高速率）</text>

            {/* Hint box (no answer spoiler) */}
            <rect x="422" y="42" width="190" height="132" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="517" y="64" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">动力学分析提示</text>
            <text x="436" y="88" fontSize="10" fill="#334155">1. 套环约束可向外或向内施力</text>
            <text x="436" y="110" fontSize="10" fill="#334155">2. 顶端附近重力分力向心</text>
            <text x="436" y="132" fontSize="10" fill="#334155">3. Q 点处支持力即全部向心力</text>
            <text x="436" y="154" fontSize="10" fill="#334155">4. 过零点后向心需求继续增大</text>
          </svg>
        ),
      };

    case 'p25-4':
      return {
        title: '导热汽缸冷却压缩（a → b）及等温拉回（b → a）示意图',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            {/* Fig 1 */}
            <text x="160" y="24" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0f172a">图 1：常温平衡（a 处）</text>
            <path d="M 108 44 L 108 170 L 212 170 L 212 44" fill="none" stroke="#334155" strokeWidth="3.5" />
            <rect x="110" y="76" width="100" height="16" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
            <line x1="160" y1="40" x2="160" y2="76" stroke="#475569" strokeWidth="4" />
            <text x="222" y="88" fontSize="11" fontWeight="700" fill="#1d4ed8">a 处</text>
            <rect x="110" y="92" width="100" height="76" fill="#fef3c7" fillOpacity="0.6" />
            <text x="160" y="136" textAnchor="middle" fontSize="10.5" fill="#92400e">理想气体（T₁）</text>

            {/* Arrow between */}
            <line x1="256" y1="112" x2="334" y2="112" stroke="#0891b2" strokeWidth="2" markerEnd={`url(#${p}-arr-cyan)`} />
            <text x="295" y="102" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0e7490">置于恒温冷水</text>

            {/* Fig 2 */}
            <text x="470" y="24" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0f172a">图 2：降温至 b 再拉回 a</text>
            {/* Cold water bath */}
            <rect x="384" y="94" width="172" height="92" rx="8" fill="#cffafe" fillOpacity="0.55" stroke="#06b6d4" strokeWidth="1.4" />
            <text x="548" y="176" textAnchor="end" fontSize="9.5" fill="#0e7490">恒温冷水（T₂ &lt; T₁）</text>
            <path d="M 418 44 L 418 170 L 522 170 L 522 44" fill="none" stroke="#334155" strokeWidth="3.5" />
            {/* dashed a line */}
            <line x1="420" y1="84" x2="520" y2="84" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
            <text x="532" y="88" fontSize="10.5" fontWeight="700" fill="#64748b">a 处</text>
            {/* piston at b */}
            <rect x="420" y="114" width="100" height="16" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
            <line x1="470" y1="44" x2="470" y2="114" stroke="#475569" strokeWidth="4" />
            <line x1="470" y1="44" x2="470" y2="26" stroke="#dc2626" strokeWidth="2" markerEnd={`url(#${p}-arr-red)`} />
            <text x="482" y="38" fontSize="10" fontWeight="700" fill="#dc2626">外力缓慢拉回</text>
            <text x="532" y="126" fontSize="11" fontWeight="700" fill="#0284c7">b 处</text>
          </svg>
        ),
      };

    case 'p25-13':
      return {
        title: '接地平行板间正电微粒碰撞往返模型图',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            {/* Top plate */}
            <line x1="110" y1="38" x2="430" y2="38" stroke="#1e293b" strokeWidth="5" />
            <text x="98" y="42" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#334155">上极板</text>

            {/* Bottom plate grounded */}
            <line x1="110" y1="166" x2="430" y2="166" stroke="#1e293b" strokeWidth="5" />
            <text x="98" y="170" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#334155">下极板 (0 V)</text>
            {/* Ground symbol */}
            <line x1="430" y1="166" x2="454" y2="166" stroke="#334155" strokeWidth="1.6" />
            <line x1="454" y1="166" x2="454" y2="178" stroke="#334155" strokeWidth="1.6" />
            <line x1="442" y1="178" x2="466" y2="178" stroke="#334155" strokeWidth="1.6" />
            <line x1="446" y1="183" x2="462" y2="183" stroke="#334155" strokeWidth="1.4" />
            <line x1="450" y1="188" x2="458" y2="188" stroke="#334155" strokeWidth="1.2" />

            {/* E field arrows */}
            {[160, 220, 340, 395].map((ex) => (
              <line key={ex} x1={ex} y1="50" x2={ex} y2="152" stroke="#0891b2" strokeWidth="1.4" strokeDasharray="4 3" markerEnd={`url(#${p}-arr-cyan)`} />
            ))}
            <text x="172" y="106" fontSize="12" fontWeight="800" fill="#0e7490">E（匀强）</text>

            {/* Center O particle +q */}
            <line x1="115" y1="102" x2="425" y2="102" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx="275" cy="102" r="9" fill="#dc2626" />
            <text x="275" y="106" textAnchor="middle" fontSize="10" fontWeight="800" fill="#ffffff">+</text>
            <text x="292" y="96" fontSize="11" fontWeight="700" fill="#dc2626">O 点：m, +q（静止释放）</text>

            {/* Distance d dimension */}
            <line x1="485" y1="40" x2="485" y2="164" stroke="#475569" strokeWidth="1.4" markerStart={`url(#${p}-arr-slate)`} markerEnd={`url(#${p}-arr-slate)`} />
            <text x="496" y="106" fontSize="11.5" fontWeight="700" fill="#334155">板间距 d</text>
            <text x="496" y="124" fontSize="9.5" fill="#64748b">O 距下板 d/2</text>
          </svg>
        ),
      };

    case 'p26-3':
      return {
        title: '两端开口圆柱形长管活塞简谐波传播示意图',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            {/* Open cylinder walls */}
            <line x1="46" y1="58" x2="594" y2="58" stroke="#1e293b" strokeWidth="3.5" />
            <line x1="46" y1="126" x2="594" y2="126" stroke="#1e293b" strokeWidth="3.5" />

            {/* Markers a, b, c */}
            <line x1="140" y1="44" x2="140" y2="140" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
            <text x="140" y="156" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">a</text>

            <line x1="226" y1="44" x2="226" y2="140" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
            <text x="226" y="156" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">b</text>

            {/* Distance 1cm */}
            <line x1="142" y1="36" x2="224" y2="36" stroke="#dc2626" strokeWidth="1.5" markerStart={`url(#${p}-arr-red)`} markerEnd={`url(#${p}-arr-red)`} />
            <text x="183" y="27" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626">1 cm（振幅 0.5 cm）</text>

            {/* Piston oscillating */}
            <rect x="172" y="61" width="22" height="62" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="1.5" />
            <line x1="42" y1="92" x2="172" y2="92" stroke="#475569" strokeWidth="4" />
            <text x="183" y="174" textAnchor="middle" fontSize="10" fill="#1d4ed8">活塞 T = 0.1 s</text>

            {/* Point c & wave propagation */}
            <circle cx="450" cy="92" r="4.5" fill="#15803d" />
            <text x="450" y="156" textAnchor="middle" fontSize="12" fontWeight="700" fill="#15803d">c（空气质点）</text>

            <line x1="276" y1="92" x2="404" y2="92" stroke="#0891b2" strokeWidth="2" markerEnd={`url(#${p}-arr-cyan)`} />
            <text x="340" y="82" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0e7490">纵波传播 v = 340 m/s</text>
          </svg>
        ),
      };

    case 'p26-5':
      return {
        title: 'RC 串并联含容电路（S 闭合稳定后断开）电路图',
        render: (p) => (
          <svg viewBox="0 0 640 215" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="215" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="215" fill={`url(#${p}-grid)`} />

            {/* Outer loop */}
            <polyline points="116,158 116,44 210,44" fill="none" stroke="#1e293b" strokeWidth="2" />
            <line x1="254" y1="44" x2="360" y2="44" stroke="#1e293b" strokeWidth="2" />
            <polyline points="424,44 510,44 510,158 116,158" fill="none" stroke="#1e293b" strokeWidth="2" />

            {/* Battery left side */}
            <rect x="100" y="88" width="32" height="28" fill="#ffffff" />
            <line x1="94" y1="96" x2="138" y2="96" stroke="#dc2626" strokeWidth="2.8" />
            <line x1="106" y1="108" x2="126" y2="108" stroke="#1e293b" strokeWidth="4" />
            <text x="86" y="106" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#dc2626">E = 6 V (r=0)</text>

            {/* Switch S */}
            <circle cx="210" cy="44" r="3.5" fill="#1e293b" />
            <circle cx="254" cy="44" r="3.5" fill="#1e293b" />
            <line x1="210" y1="44" x2="248" y2="26" stroke="#1e293b" strokeWidth="2.2" />
            <text x="232" y="64" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1d4ed8">开关 S</text>

            {/* R1 */}
            <rect x="360" y="30" width="64" height="28" fill="#eff6ff" stroke="#2563eb" strokeWidth="2" />
            <text x="392" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e3a8a">R₁ = 2 Ω</text>

            {/* Right branch split for R2 and C */}
            <circle cx="340" cy="158" r="3.5" fill="#1e293b" />
            {/* Put R2 on right vertical, C in parallel to its left */}
            <rect x="478" y="84" width="64" height="34" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
            <text x="510" y="105" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e">R₂ = 4 Ω</text>

            {/* Parallel capacitor branch across R2 nodes (340,44 to 340,158 — wait: R1 is after 424! Let's connect C from x=450,y=44 down to x=450,y=158!) */}
            <circle cx="448" cy="44" r="3.5" fill="#1e293b" />
            <circle cx="448" cy="158" r="3.5" fill="#1e293b" />
            <line x1="448" y1="44" x2="448" y2="92" stroke="#1e293b" strokeWidth="2" />
            <line x1="448" y1="110" x2="448" y2="158" stroke="#1e293b" strokeWidth="2" />
            <line x1="428" y1="92" x2="468" y2="92" stroke="#0891b2" strokeWidth="3" />
            <line x1="428" y1="110" x2="468" y2="110" stroke="#0891b2" strokeWidth="3" />
            <text x="418" y="105" textAnchor="end" fontSize="11" fontWeight="700" fill="#0e7490">C = 10 μF</text>
          </svg>
        ),
      };

    case 'p26-13':
      return {
        title: '无人机自动返航空间分段运动轨迹示意图',
        render: (p) => (
          <svg viewBox="0 0 640 215" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="215" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="215" fill={`url(#${p}-grid)`} />

            {/* Ground */}
            <line x1="48" y1="180" x2="590" y2="180" stroke="#334155" strokeWidth="2.5" />
            {/* Landing pad at right x=510 */}
            <circle cx="510" cy="180" r="6" fill="#16a34a" />
            <text x="510" y="198" textAnchor="middle" fontSize="11" fontWeight="700" fill="#15803d">降落点</text>

            {/* Start point at (110, 52) => 120m horizontal = 400px, so 1px = 0.3m; 50m = 166.7px => x=343.3 */}
            <circle cx="110" cy="52" r="6" fill="#dc2626" />
            <text x="110" y="38" textAnchor="middle" fontSize="11" fontWeight="700" fill="#dc2626">开始返航点</text>

            {/* Segment 1: Uniform 10 m/s */}
            <line x1="116" y1="52" x2="340" y2="52" stroke="#2563eb" strokeWidth="2.8" markerEnd={`url(#${p}-arr-blue)`} />
            <text x="228" y="42" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1d4ed8">
              ① 匀速 10 m/s（70 m）
            </text>

            {/* Midpoint at 50m */}
            <circle cx="343" cy="52" r="4.5" fill="#d97706" />
            <line x1="343" y1="52" x2="343" y2="180" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />

            {/* Segment 2: Decelerate horizontally */}
            <line x1="348" y1="52" x2="504" y2="52" stroke="#d97706" strokeWidth="2.8" markerEnd={`url(#${p}-arr-amber)`} />
            <text x="426" y="42" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b45309">
              ② 匀减速至 v=0（50 m）
            </text>

            {/* Segment 3: Vertical descent 33s */}
            <circle cx="510" cy="52" r="4.5" fill="#15803d" />
            <line x1="510" y1="58" x2="510" y2="172" stroke="#16a34a" strokeWidth="2.8" markerEnd={`url(#${p}-arr-emerald)`} />
            <text x="522" y="118" fontSize="10.5" fontWeight="700" fill="#15803d">③ 竖直下降 90 m</text>
            <text x="522" y="135" fontSize="10" fill="#166534">历时 t₃ = 33 s</text>

            {/* Height indicator left */}
            <line x1="84" y1="52" x2="84" y2="180" stroke="#64748b" strokeWidth="1.3" strokeDasharray="3 3" />
            <text x="76" y="120" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#475569">90 m</text>

            {/* Horizontal total indicator */}
            <line x1="110" y1="164" x2="510" y2="164" stroke="#64748b" strokeWidth="1.3" strokeDasharray="3 3" />
            <text x="310" y="156" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#475569">总水平距离 120 m</text>
          </svg>
        ),
      };

    case 'gk1x-26-phy-1':
      return {
        title: '水平宽窄双导轨双棒切割感应（俯视图）',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            {/* Wide section left */}
            <line x1="56" y1="44" x2="320" y2="44" stroke="#1e293b" strokeWidth="3.5" />
            <line x1="56" y1="164" x2="320" y2="164" stroke="#1e293b" strokeWidth="3.5" />
            <line x1="320" y1="44" x2="320" y2="74" stroke="#1e293b" strokeWidth="3" />
            <line x1="320" y1="164" x2="320" y2="134" stroke="#1e293b" strokeWidth="3" />
            {/* Narrow section right */}
            <line x1="320" y1="74" x2="584" y2="74" stroke="#1e293b" strokeWidth="3.5" />
            <line x1="320" y1="134" x2="584" y2="134" stroke="#1e293b" strokeWidth="3.5" />

            {/* Magnetic field crosses */}
            {[95, 225, 365, 515].map((x) =>
              [65, 104, 143].map((y) => (
                <text key={`${x}-${y}`} x={x} y={y} textAnchor="middle" fontSize="12" fill="#94a3b8">×</text>
              ))
            )}
            <text x="562" y="42" textAnchor="end" fontSize="11" fontWeight="700" fill="#0e7490">× B 竖直向下</text>

            {/* Rod 1 */}
            <rect x="148" y="40" width="12" height="128" rx="3" fill="#2563eb" />
            <text x="154" y="28" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1d4ed8">左棒（m, r）</text>
            <line x1="162" y1="104" x2="210" y2="104" stroke="#dc2626" strokeWidth="2.2" markerEnd={`url(#${p}-arr-red)`} />
            <text x="218" y="108" fontSize="11" fontWeight="700" fill="#dc2626">v₀</text>
            <text x="86" y="108" fontSize="11" fontWeight="700" fill="#334155">L₁ = 2L</text>

            {/* Rod 2 */}
            <rect x="424" y="70" width="12" height="68" rx="3" fill="#d97706" />
            <text x="430" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#b45309">右棒（m, r, 静止）</text>
            <text x="530" y="108" fontSize="11" fontWeight="700" fill="#334155">L₂ = L</text>
          </svg>
        ),
      };

    case 'gk1-18-phy-1':
      return {
        title: '斜向上抛运动轨迹与最高点示意图',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            {/* Ground */}
            <line x1="40" y1="176" x2="600" y2="176" stroke="#334155" strokeWidth="2.5" />
            <text x="580" y="192" textAnchor="end" fontSize="10.5" fill="#64748b">水平地面</text>

            {/* Parabola path */}
            <path d="M 110 130 Q 290 -10 510 176" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeDasharray="5 4" />

            {/* Launch point */}
            <circle cx="110" cy="130" r="6" fill="#dc2626" />
            <line x1="110" y1="130" x2="210" y2="130" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
            <line x1="110" y1="130" x2="156" y2="54" stroke="#dc2626" strokeWidth="2.5" markerEnd={`url(#${p}-arr-red)`} />
            <text x="164" y="64" fontSize="12" fontWeight="700" fill="#dc2626">v₀</text>
            <text x="148" y="122" fontSize="11" fontWeight="700" fill="#334155">60°</text>

            {/* Apex */}
            <circle cx="298" cy="60" r="6" fill="#15803d" />
            <text x="298" y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#15803d">运动最高点（速度? 加速度?）</text>
          </svg>
        ),
      };

    case 'p20-14':
      return {
        title: '高频焊接原理：高频交变电流与工件焊缝涡流示意',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            {/* Pipe workpiece with weld seam */}
            <ellipse cx="320" cy="95" rx="146" ry="52" fill="#f1f5f9" stroke="#475569" strokeWidth="4" />
            <ellipse cx="320" cy="95" rx="116" ry="34" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
            {/* Weld gap on right */}
            <rect x="434" y="88" width="38" height="14" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.6" />
            <text x="482" y="99" fontSize="11" fontWeight="700" fill="#dc2626">焊缝处（电阻较大 → 迅速熔化）</text>

            {/* Coil wrapping around left */}
            <path d="M 118 66 Q 178 46 184 95 Q 178 144 118 124" fill="none" stroke="#d97706" strokeWidth="4.5" />
            <path d="M 136 62 Q 196 42 202 95 Q 196 148 136 128" fill="none" stroke="#d97706" strokeWidth="4.5" />
            <text x="64" y="98" textAnchor="middle" fontSize="11" fontWeight="700" fill="#b45309">高频交流电</text>
            <text x="64" y="114" textAnchor="middle" fontSize="10" fill="#92400e">激励线圈</text>
          </svg>
        ),
      };

    case 'p21-14':
      return {
        title: '固定底座挡板 P 与可调竖直杆横梁 Q 处斜面几何示意图',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            {/* Retort stand base */}
            <line x1="90" y1="176" x2="420" y2="176" stroke="#334155" strokeWidth="4" />
            {/* Vertical rod */}
            <line x1="330" y1="26" x2="330" y2="176" stroke="#475569" strokeWidth="4.5" />
            <text x="342" y="42" fontSize="10.5" fontWeight="700" fill="#475569">竖直杆（横杆可上下调）</text>

            {/* Stopper P */}
            <rect x="128" y="160" width="10" height="16" fill="#0f172a" />
            <text x="128" y="193" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0f172a">挡板 P</text>

            {/* Crossbar Q */}
            <circle cx="330" cy="86" r="6" fill="#dc2626" />
            <text x="342" y="90" fontSize="11.5" fontWeight="700" fill="#dc2626">交点 Q（横杆）</text>

            {/* Smooth board PQ */}
            <line x1="138" y1="174" x2="365" y2="70" stroke="#2563eb" strokeWidth="5" />
            {/* Block at Q */}
            <rect x="316" y="70" width="16" height="12" transform="rotate(-24 324 76)" fill="#f59e0b" stroke="#92400e" strokeWidth="1.3" />

            {/* Theta label */}
            <path d="M 188 176 A 48 48 0 0 0 180 155" fill="none" stroke="#15803d" strokeWidth="1.8" />
            <text x="200" y="168" fontSize="11.5" fontWeight="700" fill="#15803d">θ（30°→60°）</text>

            {/* Key geometric note */}
            <rect x="444" y="48" width="176" height="104" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="532" y="72" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">几何不变定量</text>
            <text x="532" y="96" textAnchor="middle" fontSize="10" fill="#334155">水平直角边 d（P 到杆）恒定！</text>
            <text x="532" y="118" textAnchor="middle" fontSize="10" fill="#1d4ed8">斜面长 L = d / cosθ</text>
            <text x="532" y="138" textAnchor="middle" fontSize="10" fill="#0e7490">a = g sinθ，L = ½ a t²</text>
          </svg>
        ),
      };

    case 'gk1x-23-phy-1':
      return {
        title: '竖直轻弹簧静平衡（x₀）与压至总压缩 3x₀ 对比图',
        render: (p) => (
          <svg viewBox="0 0 640 205" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="205" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="205" fill={`url(#${p}-grid)`} />

            {/* Ground */}
            <line x1="60" y1="180" x2="580" y2="180" stroke="#334155" strokeWidth="3" />
            {/* Natural length dashed line */}
            <line x1="76" y1="48" x2="540" y2="48" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 4" />
            <text x="546" y="52" fontSize="10.5" fontWeight="700" fill="#64748b">原长位置</text>

            {/* State 1: compressed x0 */}
            <text x="190" y="28" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">① 静止平衡（压缩 x₀）</text>
            <rect x="166" y="72" width="48" height="26" rx="4" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.6" />
            <text x="190" y="89" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e40af">m</text>
            <path d="M 190 98 L 178 108 L 202 120 L 178 132 L 202 144 L 178 156 L 202 168 L 190 180" fill="none" stroke="#475569" strokeWidth="2.2" />
            <line x1="234" y1="48" x2="234" y2="98" stroke="#2563eb" strokeWidth="1.4" markerStart={`url(#${p}-arr-blue)`} markerEnd={`url(#${p}-arr-blue)`} />
            <text x="244" y="76" fontSize="10.5" fontWeight="700" fill="#1d4ed8">x₀</text>

            {/* State 2: compressed 3x0 */}
            <text x="415" y="28" textAnchor="middle" fontSize="11" fontWeight="700" fill="#dc2626">② 下压释放点（总压缩 3x₀）</text>
            <rect x="391" y="122" width="48" height="26" rx="4" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.6" />
            <text x="415" y="139" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991b1b">m</text>
            <path d="M 415 148 L 403 154 L 427 160 L 403 166 L 427 172 L 415 180" fill="none" stroke="#dc2626" strokeWidth="2.4" />
            <line x1="460" y1="48" x2="460" y2="148" stroke="#dc2626" strokeWidth="1.4" markerStart={`url(#${p}-arr-red)`} markerEnd={`url(#${p}-arr-red)`} />
            <text x="470" y="102" fontSize="10.5" fontWeight="700" fill="#dc2626">3x₀</text>
          </svg>
        ),
      };

    case 'cd-2025-y1-p2-open':
      return {
        title: '水平导轨单杆恒力加速与定值电阻回路示意图',
        render: (p) => (
          <svg viewBox="0 0 640 190" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="190" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="190" fill={`url(#${p}-grid)`} />

            {/* Rails */}
            <polyline points="86,48 530,48 530,148 86,148" fill="none" stroke="#1e293b" strokeWidth="3.5" />
            {/* R at right */}
            <rect x="514" y="76" width="32" height="44" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
            <text x="556" y="102" fontSize="11.5" fontWeight="700" fill="#b45309">R = 1 Ω</text>

            {/* B crosses */}
            {[140, 220, 360, 450].map((x) =>
              [70, 128].map((y) => (
                <text key={`${x}-${y}`} x={x} y={y} textAnchor="middle" fontSize="12" fill="#94a3b8">×</text>
              ))
            )}
            <text x="100" y="34" fontSize="11" fontWeight="700" fill="#0e7490">× B = 2 T（竖直向下）</text>

            {/* Rod */}
            <rect x="278" y="42" width="12" height="112" rx="3" fill="#2563eb" />
            <text x="284" y="32" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1d4ed8">金属杆 m = 0.2 kg</text>
            <line x1="292" y1="98" x2="364" y2="98" stroke="#dc2626" strokeWidth="2.5" markerEnd={`url(#${p}-arr-red)`} />
            <text x="372" y="102" fontSize="11.5" fontWeight="700" fill="#dc2626">F = 3 N</text>

            <text x="110" y="102" fontSize="11.5" fontWeight="700" fill="#334155">L = 1 m</text>
          </svg>
        ),
      };

    case 'cd-2025-y2-p-open':
      return {
        title: '大容量电容器放电驱动电磁弹射滑块原理图',
        render: (p) => (
          <svg viewBox="0 0 640 195" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="195" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="195" fill={`url(#${p}-grid)`} />

            {/* Left Capacitor + Switch */}
            <polyline points="164,52 104,52 104,88" fill="none" stroke="#1e293b" strokeWidth="2.5" />
            <polyline points="104,108 104,148 550,148" fill="none" stroke="#1e293b" strokeWidth="3" />
            <line x1="210" y1="52" x2="550" y2="52" stroke="#1e293b" strokeWidth="3" />

            <line x1="82" y1="88" x2="126" y2="88" stroke="#0891b2" strokeWidth="3.5" />
            <line x1="82" y1="108" x2="126" y2="108" stroke="#0891b2" strokeWidth="3.5" />
            <text x="72" y="96" textAnchor="end" fontSize="11" fontWeight="700" fill="#0e7490">C = 0.1 F</text>
            <text x="72" y="114" textAnchor="end" fontSize="10.5" fill="#0369a1">U₀ = 100 V</text>

            {/* Switch */}
            <circle cx="164" cy="52" r="3.5" fill="#1e293b" />
            <circle cx="210" cy="52" r="3.5" fill="#1e293b" />
            <line x1="164" y1="52" x2="202" y2="34" stroke="#1e293b" strokeWidth="2.2" />
            <text x="187" y="72" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626">S</text>

            {/* Magnetic dots (upward B) */}
            {[260, 340, 420, 500].map((x) =>
              [78, 124].map((y) => (
                <text key={`${x}-${y}`} x={x} y={y} textAnchor="middle" fontSize="14" fill="#64748b">·</text>
              ))
            )}
            <text x="550" y="34" textAnchor="end" fontSize="11" fontWeight="700" fill="#0e7490">· B = 1.0 T（竖直向上）</text>

            {/* Slider rod */}
            <rect x="294" y="46" width="14" height="108" rx="3" fill="#2563eb" />
            <text x="301" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1d4ed8">滑块杆 m = 0.1 kg</text>
            <line x1="312" y1="100" x2="376" y2="100" stroke="#15803d" strokeWidth="2.2" markerEnd={`url(#${p}-arr-emerald)`} />
            <text x="384" y="104" fontSize="11" fontWeight="700" fill="#15803d">弹射加速</text>
            <text x="234" y="104" fontSize="10.5" fontWeight="700" fill="#334155">L = 1.0 m</text>
          </svg>
        ),
      };

    case 'dy-2025-y1-p-open':
      return {
        title: '第一象限匀强电场 E 与第四象限匀强磁场 B 偏转轨道示意图',
        render: (p) => (
          <svg viewBox="0 0 640 245" className="w-full h-auto block select-none">
            <DiagramSvgDefs prefix={p} />
            <rect x="0" y="0" width="640" height="245" fill="#ffffff" />
            <rect x="0" y="0" width="640" height="245" fill={`url(#${p}-grid)`} />

            {/* Axes: Origin at (190, 122) */}
            <line x1="56" y1="122" x2="584" y2="122" stroke="#1e293b" strokeWidth="1.8" markerEnd={`url(#${p}-arr-slate)`} />
            <line x1="190" y1="232" x2="190" y2="18" stroke="#1e293b" strokeWidth="1.8" markerEnd={`url(#${p}-arr-slate)`} />
            <text x="576" y="140" fontSize="12" fontWeight="700" fill="#0f172a">x</text>
            <text x="174" y="26" fontSize="12" fontWeight="700" fill="#0f172a">y</text>
            <text x="176" y="138" fontSize="11.5" fontWeight="700" fill="#0f172a">O</text>

            {/* Q1 E field */}
            {[250, 320, 390, 460].map((ex) => (
              <line key={ex} x1={ex} y1="30" x2={ex} y2="112" stroke="#d97706" strokeWidth="1.3" strokeDasharray="3 3" markerEnd={`url(#${p}-arr-amber)`} />
            ))}
            <text x="520" y="44" fontSize="11.5" fontWeight="700" fill="#b45309">第一象限：E（向下）</text>

            {/* Q4 B field dots */}
            {[240, 310, 380, 450].map((bx) =>
              [150, 185, 215].map((by) => (
                <text key={`${bx}-${by}`} x={bx} y={by} textAnchor="middle" fontSize="13" fill="#0891b2">·</text>
              ))
            )}
            <text x="520" y="168" fontSize="11.5" fontWeight="700" fill="#0e7490">第四象限：· B（向外）</text>

            {/* P(0,h) -> Q(2h,0) parabolic curve in Q1, let h=68 -> P(190,54), Q(326,122) */}
            <circle cx="190" cy="54" r="5" fill="#dc2626" />
            <text x="180" y="54" textAnchor="end" fontSize="11" fontWeight="700" fill="#dc2626">P(0, h)</text>
            <line x1="195" y1="54" x2="246" y2="54" stroke="#dc2626" strokeWidth="2" markerEnd={`url(#${p}-arr-red)`} />
            <text x="252" y="58" fontSize="11" fontWeight="700" fill="#dc2626">v₀</text>

            <path d="M 190 54 Q 258 54 326 122" fill="none" stroke="#2563eb" strokeWidth="2.5" />
            <circle cx="326" cy="122" r="5" fill="#1d4ed8" />
            <text x="336" y="114" fontSize="11" fontWeight="700" fill="#1d4ed8">Q(2h, 0)</text>

            {/* Q4 circular arc perpendicular to -y axis! Radius center on -y axis?Wait: incoming slope at Q is -1 (45 deg), perpendicular to -y axis at bottom! */}
            <path d="M 326 122 A 110 110 0 0 1 190 202" fill="none" stroke="#15803d" strokeWidth="2.5" strokeDasharray="4 3" />
            <circle cx="190" cy="202" r="4.5" fill="#15803d" />
            <text x="178" y="206" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#15803d">垂直穿出 −y 轴</text>
          </svg>
        ),
      };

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

            {/* Isometric Cube (back-left D=(220,160), A=(168,195), B=(318,195), C=(370,160); up -110 -> D1=(220,50), A1=(168,85), B1=(318,85), C1=(370,50)) */}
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

            {/* Given points E (mid AA1 = (168, 140)), F (mid A1D1 = (194, 67.5)), C=(370, 160) */}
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

            {/* E mid AB=(243,195), F mid AD=(194,177.5) */}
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

            {/* Base ABC: A=(120,185), B=(310,185), C=(390,140), mid O=(215,185); vector OA1=(0,-112) */}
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

            {/* Right angle mark at O */}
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

            {/* Base square D=(200,152), A=(144,194), B=(310,194), C=(366,152); P=(200,40) */}
            <line x1="200" y1="152" x2="144" y2="194" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="200" y1="152" x2="366" y2="152" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="200" y1="152" x2="200" y2="40" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="4 3" />
            <polyline points="200,138 214,138 214,152" fill="none" stroke="#dc2626" strokeWidth="1.4" />

            <polyline points="144,194 310,194 366,152" fill="none" stroke="#1e293b" strokeWidth="2" />
            <line x1="200" y1="40" x2="144" y2="194" stroke="#1e293b" strokeWidth="2" />
            <line x1="200" y1="40" x2="310" y2="194" stroke="#1e293b" strokeWidth="2" />
            <line x1="200" y1="40" x2="366" y2="152" stroke="#1e293b" strokeWidth="2" />

            {/* E midpoint of PC: ((200+366)/2, (40+152)/2) = (283, 96) */}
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

            {/* Figure-eight lemniscate around O(320,104) */}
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

            {/* Ellipse center (270, 108), rx=130, ry=80 -> A=(400, 108) */}
            <ellipse cx="270" cy="108" rx="130" ry="74" fill="none" stroke="#2563eb" strokeWidth="2.3" />
            <circle cx="400" cy="108" r="5" fill="#dc2626" />
            <text x="412" y="124" fontSize="11.5" fontWeight="700" fill="#dc2626">A(2, 0)</text>

            {/* M, N points on ellipse */}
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

            {/* Axes: O(260, 108), directrix x=-1 at x=210, F(1,0) at x=310 */}
            <line x1="120" y1="108" x2="540" y2="108" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#${p}-arr-slate)`} />
            <line x1="260" y1="196" x2="260" y2="18" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#${p}-arr-slate)`} />
            <line x1="210" y1="22" x2="210" y2="192" stroke="#0891b2" strokeWidth="1.8" strokeDasharray="5 3" />
            <text x="200" y="34" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0e7490">准线 x = −1</text>

            {/* Parabola y^2 = 4x */}
            <path d="M 430 22 Q 90 108 430 194" fill="none" stroke="#2563eb" strokeWidth="2.4" />
            <circle cx="310" cy="108" r="4.5" fill="#dc2626" />
            <text x="314" y="124" fontSize="11" fontWeight="700" fill="#dc2626">F(1, 0)</text>
            <text x="268" y="122" fontSize="11" fontWeight="700" fill="#0f172a">O</text>

            {/* A(370, 50?), B, and A' */}
            <line x1="364" y1="54" x2="280" y2="138" stroke="#15803d" strokeWidth="2" />
            <circle cx="364" cy="54" r="4.5" fill="#15803d" />
            <text x="372" y="52" fontSize="11.5" fontWeight="700" fill="#15803d">A</text>
            <circle cx="280" cy="138" r="4.5" fill="#15803d" />
            <text x="284" y="152" fontSize="11.5" fontWeight="700" fill="#15803d">B</text>

            {/* AA' perpendicular to directrix */}
            <line x1="210" y1="54" x2="364" y2="54" stroke="#d97706" strokeWidth="1.6" strokeDasharray="3 3" />
            <circle cx="210" cy="54" r="4.5" fill="#d97706" />
            <text x="198" y="58" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#b45309">A′</text>

            {/* Collinear A', O, B line */}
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

            {/* Membranes separating Acid, Feed, Base compartments */}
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

export function hasQuestionFigure(
  itemId: string,
  _subject?: SubjectKey,
  item?: QuestionFigureContext
): boolean {
  return (
    getFigureEntry(itemId) !== null ||
    getOriginalSupplementFigure(itemId, item) !== null
  );
}

const FigureCardShell: React.FC<{
  badgeLabel: string;
  entry: FigureEntry;
  defaultOpen?: boolean;
  variant?: 'stem' | 'explanation';
}> = ({ badgeLabel, entry, defaultOpen = true, variant = 'stem' }) => {
  const rawId = useId().replace(/:/g, '');
  const prefix = `qf-${rawId}`;
  const [open, setOpen] = useState(defaultOpen);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const shellCls =
    variant === 'explanation'
      ? 'rounded-lg border border-blue-200/80 bg-white/90 p-2.5 space-y-2'
      : 'rounded-xl border border-slate-200 bg-slate-50/75 p-2.5 sm:p-3 space-y-2';

  return (
    <>
      <div className={shellCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-blue-700 cursor-pointer"
          >
            {open ? (
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>
              {badgeLabel} · <SciText text={entry.title} bold={false} />
            </span>
          </button>

          {open && (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
              <span>放大看大图</span>
            </button>
          )}
        </div>

        {open && (
          <div className="mx-auto w-full max-w-[680px] rounded-lg border border-slate-200 bg-white p-1.5 sm:p-2">
            {entry.render(prefix)}
          </div>
        )}

        {open && entry.caption && (
          <p className="text-[11px] leading-relaxed text-slate-500 px-0.5">
            <SciText text={entry.caption} bold={false} />
          </p>
        )}
      </div>

      <DiagramLightboxModal
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={entry.title}
        caption={entry.caption}
      >
        <div className="mx-auto w-full max-w-[920px]">{entry.render(`${prefix}-zoom`)}</div>
      </DiagramLightboxModal>
    </>
  );
};

export const QuestionFigure: React.FC<{
  itemId: string;
  subject?: SubjectKey;
  item?: QuestionFigureContext;
  defaultOpen?: boolean;
}> = ({ itemId, item, defaultOpen = true }) => {
  const entry = getFigureEntry(itemId) || getOriginalSupplementFigure(itemId, item);
  if (!entry) return null;
  return <FigureCardShell badgeLabel="题目原图" entry={entry} defaultOpen={defaultOpen} variant="stem" />;
};

export const QuestionExplanationFigure: React.FC<{
  itemId: string;
  subject?: SubjectKey;
  item?: QuestionFigureContext;
  defaultOpen?: boolean;
}> = ({ itemId, subject, item, defaultOpen = true }) => {
  if (getFigureEntry(itemId) || getOriginalSupplementFigure(itemId, item)) {
    return null;
  }
  const entry =
    getAdditionalBespokeFigure(itemId, item) ||
    (subject ? getSubjectContextualFigure(subject, item) : null);
  if (!entry) return null;
  return (
    <FigureCardShell
      badgeLabel="解析图解"
      entry={entry}
      defaultOpen={defaultOpen}
      variant="explanation"
    />
  );
};
