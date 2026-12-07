import React, { useState } from 'react';
import { SciSvgText } from '../../utils/sciText';
import { DiagramModeTabs, DiagramStage, DiagramSvgDefs } from './DiagramShell';
import {
  PhyCompoundFieldDiagram,
  PhyCriticalMechDiagram,
  PhyExpOptThermoProDiagram,
} from './PhyAdvancedDiagrams';

export {
  PhyCompoundFieldDiagram,
  PhyCriticalMechDiagram,
  PhyExpOptThermoProDiagram,
};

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

            <rect x="16" y="16" width="298" height="198" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="165" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              内接法（大内偏大） vs 外接法（小外偏小）
            </text>
            <rect x="70" y="74" width="64" height="24" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
            <text x="102" y="90" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700"><SciSvgText text="Rx" /></text>
            <circle cx="184" cy="86" r="14" fill="#ecfeff" stroke="#0e7490" strokeWidth="1.6" />
            <text x="184" y="90" textAnchor="middle" fill="#0e7490" fontSize="11" fontWeight="700">A</text>
            <line x1="134" y1="86" x2="170" y2="86" stroke="#334155" strokeWidth="1.6" />
            <line x1="46" y1="86" x2="70" y2="86" stroke="#334155" strokeWidth="1.6" />
            <line x1="198" y1="86" x2="236" y2="86" stroke="#334155" strokeWidth="1.6" />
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

            <rect x="330" y="16" width="294" height="198" rx="10" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="477" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              滑变分压式（电压从 0 起调 / 以小控大必选）
            </text>
            <line x1="366" y1="74" x2="366" y2="96" stroke="#334155" strokeWidth="2.5" />
            <line x1="376" y1="80" x2="376" y2="90" stroke="#334155" strokeWidth="3.5" />
            <polyline points="376,85 456,85 456,120" fill="none" stroke="#334155" strokeWidth="1.5" />
            <polyline points="366,85 352,85 352,158 564,158" fill="none" stroke="#334155" strokeWidth="1.5" />
            <rect x="424" y="120" width="90" height="16" fill="#ffffff" stroke="#b45309" strokeWidth="1.6" />
            <line x1="424" y1="128" x2="404" y2="158" stroke="#334155" strokeWidth="1.5" />
            <line x1="514" y1="128" x2="564" y2="128" stroke="#334155" strokeWidth="1.5" />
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

            <rect x="16" y="16" width="296" height="194" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="164" y="38" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">
              y-x 波形图（某时刻众质点）→ 读波长 λ
            </text>
            <line x1="42" y1="112" x2="294" y2="112" stroke="#64748b" strokeWidth="1.3" markerEnd="url(#wv-arr-slate)" />
            <line x1="42" y1="54" x2="42" y2="168" stroke="#64748b" strokeWidth="1.3" markerStart="url(#wv-arr-slate)" />
            <path d="M 42,112 Q 72,56 102,112 T 162,112 T 222,112 T 282,112" fill="none" stroke="#1d4ed8" strokeWidth="2.5" />
            <line x1="210" y1="62" x2="262" y2="62" stroke="#dc2626" strokeWidth="2" markerEnd="url(#wv-arr-red)" />
            <text x="236" y="54" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">波速 v</text>
            <circle cx="147" cy="136" r="4" fill="#15803d" />
            <line x1="147" y1="136" x2="147" y2="108" stroke="#15803d" strokeWidth="2" markerEnd="url(#wv-arr-emerald)" />
            <text x="162" y="148" fill="#15803d" fontSize="10" fontWeight="700">P 向上(同侧法)</text>
            <text x="164" y="192" textAnchor="middle" fill="#475569" fontSize="10.5" fontWeight="600">
              “同侧法”：波传箭头与质点振动箭头在波形同一侧
            </text>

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

            <rect x="318" y="16" width="306" height="188" rx="10" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="471" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              理想变压器：原决定副电压，副决定原电流与功率
            </text>
            <rect x="424" y="56" width="84" height="82" fill="none" stroke="#475569" strokeWidth="6" />
            <line x1="364" y1="72" x2="424" y2="72" stroke="#0e7490" strokeWidth="2" />
            <line x1="364" y1="122" x2="424" y2="122" stroke="#0e7490" strokeWidth="2" />
            <text x="382" y="102" textAnchor="middle" fill="#0e7490" fontSize="11" fontWeight="700"><SciSvgText text="U₁, n₁" /></text>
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

            <rect x="16" y="16" width="290" height="192" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="161" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              p-V 图像（面积 = 气体做功 W）
            </text>
            <line x1="50" y1="48" x2="50" y2="186" stroke="#475569" strokeWidth="1.4" markerStart="url(#thm-arr-slate)" />
            <line x1="50" y1="186" x2="288" y2="186" stroke="#475569" strokeWidth="1.4" markerEnd="url(#thm-arr-slate)" />
            <text x="42" y="54" textAnchor="end" fill="#475569" fontSize="10.5" fontWeight="700">p</text>
            <text x="288" y="200" textAnchor="end" fill="#475569" fontSize="10.5" fontWeight="700">V</text>

            <path d="M 76,58 Q 112,116 250,148" fill="none" stroke="#dc2626" strokeWidth="2.4" />
            <text x="236" y="138" fill="#dc2626" fontSize="10" fontWeight="700">T₂ (高温)</text>
            <path d="M 68,88 Q 100,144 242,172" fill="none" stroke="#0e7490" strokeWidth="2.2" strokeDasharray="4 2" />
            <text x="236" y="165" fill="#0e7490" fontSize="10" fontWeight="700">T₁</text>
            <text x="165" y="198" textAnchor="middle" fill="#15803d" fontSize="10" fontWeight="600">
              等温压缩(降温)放热、膨胀吸热；绝热压缩 T 必升!
            </text>

            <rect x="322" y="16" width="302" height="192" rx="10" fill="#ecfeff" stroke="#a5f3fc" />
            <text x="473" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              导热汽缸活塞受力平衡 + 热力学第一定律
            </text>
            <path d="M 356,56 L 356,164 L 424,164 L 424,56" fill="#ffffff" stroke="#475569" strokeWidth="2.5" />
            <rect x="358" y="88" width="64" height="14" fill="#94a3b8" stroke="#334155" />
            <text x="390" y="132" textAnchor="middle" fill="#0e7490" fontSize="10" fontWeight="700">气体 p</text>
            <line x1="390" y1="62" x2="390" y2="85" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#thm-arr-red)" />
            <text x="434" y="76" fill="#dc2626" fontSize="10" fontWeight="700">p₀S + mg</text>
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
                <text x="218" y={lv.y + 4} fill="#334155" fontSize="10">{lv.e}</text>
              </g>
            ))}
            <line x1="120" y1="78" x2="120" y2="174" stroke="#dc2626" strokeWidth="2" markerEnd="url(#atm-arr-red)" />
            <line x1="150" y1="78" x2="150" y2="132" stroke="#15803d" strokeWidth="2" markerEnd="url(#atm-arr-emerald)" />
            <text x="161" y="198" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">
              一群 n=4 跃迁辐射 C₄²=6 种；单个最多 3 种光子
            </text>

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

                <rect x="16" y="16" width="608" height="90" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
                <text x="28" y="34" fill="#0e7490" fontSize="11" fontWeight="700">
                  游标卡尺读数规则：主尺整毫米 + 对齐格数 × 精度 (10分度0.1 / 20分度0.05 / 50分度0.02mm) · 不估读!
                </text>
                <line x1="40" y1="62" x2="460" y2="62" stroke="#334155" strokeWidth="1.5" />
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((mm) => (
                  <g key={mm}>
                    <line x1={60 + mm * 28} y1="62" x2={60 + mm * 28} y2={mm % 5 === 0 ? 46 : 54} stroke="#334155" strokeWidth="1.3" />
                    {mm % 5 === 0 && (
                      <text x={60 + mm * 28} y="44" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700">
                        {mm / 10} cm
                      </text>
                    )}
                  </g>
                ))}
                <rect x="128" y="66" width="160" height="26" fill="#ecfeff" stroke="#0e7490" strokeWidth="1.2" />
                <text x="480" y="74" fill="#15803d" fontSize="11" fontWeight="700">例：主尺 2 mm + 第 4 格对齐</text>
                <text x="480" y="92" fill="#0e7490" fontSize="11" fontWeight="700">= 2.4 mm（10分度不补0）</text>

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
        if (!m) return null;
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
      const bx = boxes[kind] ?? boxes.energy!;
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
