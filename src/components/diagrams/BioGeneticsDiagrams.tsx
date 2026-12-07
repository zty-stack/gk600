import React, { useState } from 'react';
import { SciSvgText } from '../../utils/sciText';
import { DiagramModeTabs, DiagramStage, DiagramSvgDefs } from './DiagramShell';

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
            <text x="334" y="95" textAnchor="end" fill="#cbd5e1" fontSize="10">800</text>
            <rect x="342" y="128" width="28" height="6" rx="1" fill="#cbd5e1" />
            <text x="334" y="135" textAnchor="end" fill="#cbd5e1" fontSize="10">600</text>
            <rect x="342" y="172" width="28" height="6" rx="1" fill="#cbd5e1" />
            <text x="334" y="179" textAnchor="end" fill="#cbd5e1" fontSize="10">200</text>
            <text x="340" y="198" fill="#64748b" fontSize="10">bp</text>

            {/* Sample Bands: A -> 600+200 (cut), a -> 800 (uncut) */}
            <rect x="387" y="88" width="28" height="6" rx="1" fill="#f87171" />
            <rect x="387" y="128" width="28" height="6" rx="1" fill="#34d399" />
            <rect x="387" y="172" width="28" height="6" rx="1" fill="#34d399" />

            <rect x="432" y="88" width="28" height="6" rx="1" fill="#f87171" />
            <rect x="432" y="128" width="28" height="6" rx="1" fill="#34d399" />
            <rect x="432" y="172" width="28" height="6" rx="1" fill="#34d399" />

            <rect x="477" y="88" width="28" height="6.5" rx="1" fill="#f87171" />

            <rect x="522" y="128" width="28" height="6" rx="1" fill="#34d399" />
            <rect x="522" y="172" width="28" height="6" rx="1" fill="#34d399" />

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
            <line x1="88" y1="82" x2="88" y2="170" stroke="#0e7490" strokeWidth="5" strokeLinecap="round" />
            <line x1="112" y1="82" x2="112" y2="170" stroke="#b45309" strokeWidth="5" strokeLinecap="round" />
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

            <rect x="20" y="42" width="600" height="122" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="34" y="66" fill="#1d4ed8" fontSize="11" fontWeight="700">5′</text>
            <line x1="54" y1="62" x2="582" y2="62" stroke="#1d4ed8" strokeWidth="3" />
            <text x="590" y="66" fill="#1d4ed8" fontSize="11" fontWeight="700">3′ (母链①)</text>

            <rect x="190" y="54" width="260" height="62" rx="4" fill="#15803d" fillOpacity="0.06" stroke="#15803d" strokeDasharray="4 3" />
            <text x="320" y="88" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">目的基因核心编码区</text>

            <rect x="406" y="68" width="44" height="11" rx="2" fill="#0e7490" />
            <rect x="450" y="68" width="38" height="11" rx="2" fill="#dc2626" />
            <text x="488" y="82" fill="#dc2626" fontSize="10" fontWeight="700">← 5′含酶切位点(不配对)</text>
            <path d="M 404,74 L 340,74" stroke="#0e7490" strokeWidth="2.2" markerEnd="url(#pcr-arr-cyan)" />
            <text x="364" y="69" fill="#0e7490" fontSize="10" fontWeight="700">3′-OH延伸</text>

            <rect x="152" y="96" width="38" height="11" rx="2" fill="#dc2626" />
            <rect x="190" y="96" width="44" height="11" rx="2" fill="#b45309" />
            <text x="148" y="104" textAnchor="end" fill="#dc2626" fontSize="10" fontWeight="700">5′酶切位点 →</text>
            <path d="M 236,102 L 300,102" stroke="#b45309" strokeWidth="2.2" markerEnd="url(#pcr-arr-amber)" />
            <text x="275" y="114" fill="#b45309" fontSize="10" fontWeight="700">3′-OH延伸</text>

            <text x="34" y="122" fill="#6d28d9" fontSize="11" fontWeight="700">3′</text>
            <line x1="54" y1="118" x2="582" y2="118" stroke="#6d28d9" strokeWidth="3" />
            <text x="590" y="122" fill="#6d28d9" fontSize="11" fontWeight="700">5′ (母链②)</text>

            <text x="320" y="150" textAnchor="middle" fill="#334155" fontSize="10.5" fontWeight="600">
              若误将酶切位点加在 3′ 端 → 与模板无法碱基互补配对 → Taq DNA 聚合酶无法从 3′ 延伸!
            </text>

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
            <text x="96" y="125" textAnchor="middle" fill="#dc2626" fontSize="10">两端末端完全相同</text>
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

            <circle cx="404" cy="112" r="48" fill="#ffffff" stroke="#15803d" strokeWidth="2.4" strokeDasharray="240 60" />
            <text x="404" y="106" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">表达载体</text>
            <text x="404" y="122" textAnchor="middle" fill="#0e7490" fontSize="10" fontWeight="700"><SciSvgText text="启动子 + 标记基因" /></text>
            <circle cx="442" cy="82" r="5.5" fill="#1d4ed8" />
            <text x="454" y="78" fill="#1d4ed8" fontSize="10" fontWeight="700">EcoRI 端</text>
            <rect x="436" y="138" width="11" height="11" fill="#b45309" />
            <text x="454" y="148" fill="#b45309" fontSize="10" fontWeight="700">BamHI 端</text>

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

          <line x1="54" y1="22" x2="54" y2="202" stroke="#475569" strokeWidth="1.5" markerStart="url(#cdv-arr-slate)" />
          <line x1="54" y1="202" x2="430" y2="202" stroke="#475569" strokeWidth="1.5" markerEnd="url(#cdv-arr-slate)" />
          <text x="46" y="42" textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">4n</text>
          <text x="46" y="102" textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">2n</text>
          <text x="46" y="156" textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">n</text>

          {mode === 'meiosis' ? (
            <>
              <polyline
                points="62,100 105,100 142,40 232,40 232,100 322,100 322,154 404,154"
                fill="none"
                stroke="#15803d"
                strokeWidth="2.8"
              />
              <polyline
                points="62,106 232,106 232,158 292,158 292,106 322,106 322,158 404,158"
                fill="none"
                stroke="#b45309"
                strokeWidth="2.2"
                strokeDasharray="6 3"
              />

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
              <polyline
                points="62,100 116,100 158,40 330,40 330,100 404,100"
                fill="none"
                stroke="#15803d"
                strokeWidth="2.8"
              />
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
