import React, { useState } from 'react';
import { SciSvgText, SciText } from '../../utils/sciText';
import { DiagramModeTabs, DiagramStage, DiagramSvgDefs } from './DiagramShell';

/* ============================================================================
 * 3. 神经-体液-免疫复合调节：动作电位 + 电流表/突触剖析 + 负反馈环路
 * ============================================================================ */
export const BioNeuroHormoneDiagram: React.FC<{
  initialTab?: 'potential' | 'synapse' | 'axis';
}> = ({ initialTab = 'potential' }) => {
  const [tab, setTab] = useState<'potential' | 'synapse' | 'axis'>(initialTab);
  const [phase, setPhase] = useState<'rest' | 'depol' | 'repol' | 'pump'>('depol');
  const [stimSide, setStimSide] = useState<'left' | 'right'>('left');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="emerald"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'potential', label: '1. 动作电位曲线 + 离子通道开关' },
          { key: 'synapse', label: '2. 突触超微结构 + 电流表偏转方向' },
          { key: 'axis', label: '3. 下丘脑—垂体—靶腺负反馈 & 反射弧' },
        ]}
      />

      {tab === 'potential' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {([
              { k: 'rest', label: 'a 静息电位 (−70mV · K⁺外流)' },
              { k: 'depol', label: 'b 去极化至 +30mV (Na⁺内流)' },
              { k: 'repol', label: 'c 复极化恢复 (K⁺外流)' },
              { k: 'pump', label: 'd 钠钾泵复位 (主动运输耗 ATP)' },
            ] as const).map((p) => (
              <button
                key={p.k}
                type="button"
                onClick={() => setPhase(p.k)}
                className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  phase === p.k
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <SciText text={p.label} bold={false} />
              </button>
            ))}
          </div>

          <DiagramStage maxWidthClass="max-w-[760px]">
            <svg viewBox="0 0 640 245" className="w-full h-auto">
              <DiagramSvgDefs prefix="nrp" />
              <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />

              {/* Left: Action Potential Waveform */}
              <line x1="56" y1="24" x2="56" y2="210" stroke="#475569" strokeWidth="1.4" markerStart="url(#nrp-arr-slate)" />
              <line x1="56" y1="92" x2="340" y2="92" stroke="#cbd5e1" strokeDasharray="4 3" strokeWidth="1.2" />
              <text x="50" y="96" textAnchor="end" fill="#64748b" fontSize="10" fontWeight="700">0 mV</text>
              <line x1="56" y1="168" x2="340" y2="168" stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.2" />
              <text x="50" y="172" textAnchor="end" fill="#475569" fontSize="10" fontWeight="700">−70</text>
              <text x="50" y="44" textAnchor="end" fill="#b45309" fontSize="10" fontWeight="700">+30</text>

              <polyline
                points="62,168 118,168 142,148 168,40 206,184 238,168 326,168"
                fill="none"
                stroke="#15803d"
                strokeWidth="2.8"
              />

              {/* Highlight marker */}
              {phase === 'rest' && <circle cx="92" cy="168" r="6" fill="#0e7490" />}
              {phase === 'depol' && <circle cx="155" cy="94" r="6" fill="#dc2626" />}
              {phase === 'repol' && <circle cx="187" cy="112" r="6" fill="#b45309" />}
              {phase === 'pump' && <circle cx="275" cy="168" r="6" fill="#6d28d9" />}

              <text x="168" y="28" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">
                <SciSvgText text="峰值 +30mV (内正外负)" />
              </text>
              <text x="206" y="202" textAnchor="middle" fill="#b45309" fontSize="10">超射负后电位</text>

              {/* Right: Phospholipid Membrane Channel Inspector */}
              <rect x="358" y="20" width="266" height="205" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
              <text x="491" y="42" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">
                膜外 (高 Na⁺) ⇅ 磷脂双分子层 ⇅ 膜内 (高 K⁺)
              </text>

              {/* Membrane bands */}
              <rect x="372" y="96" width="238" height="36" rx="4" fill="#fde68a" stroke="#d97706" strokeWidth="1.2" />
              <text x="491" y="118" textAnchor="middle" fill="#78350f" fontSize="10" fontWeight="700">细胞膜</text>

              {/* Channel proteins */}
              <rect x="404" y="88" width="26" height="52" rx="4" fill={phase === 'depol' ? '#fee2e2' : '#ffffff'} stroke="#dc2626" strokeWidth="1.6" />
              <text x="417" y="154" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700"><SciSvgText text="Na⁺通道" /></text>

              <rect x="478" y="88" width="26" height="52" rx="4" fill={phase === 'rest' || phase === 'repol' ? '#ecfeff' : '#ffffff'} stroke="#0e7490" strokeWidth="1.6" />
              <text x="491" y="154" textAnchor="middle" fill="#0e7490" fontSize="10" fontWeight="700"><SciSvgText text="K⁺通道" /></text>

              <rect x="552" y="88" width="32" height="52" rx="4" fill={phase === 'pump' ? '#ede9fe' : '#ffffff'} stroke="#6d28d9" strokeWidth="1.6" />
              <text x="568" y="154" textAnchor="middle" fill="#6d28d9" fontSize="10" fontWeight="700">钠钾泵</text>

              {/* Dynamic Arrows */}
              {phase === 'depol' && (
                <line x1="417" y1="62" x2="417" y2="140" stroke="#dc2626" strokeWidth="2.4" markerEnd="url(#nrp-arr-red)" />
              )}
              {(phase === 'rest' || phase === 'repol') && (
                <line x1="491" y1="140" x2="491" y2="62" stroke="#0e7490" strokeWidth="2.4" markerEnd="url(#nrp-arr-cyan)" />
              )}
              {phase === 'pump' && (
                <>
                  <line x1="560" y1="140" x2="560" y2="62" stroke="#6d28d9" strokeWidth="2" markerEnd="url(#nrp-arr-violet)" />
                  <line x1="576" y1="62" x2="576" y2="140" stroke="#6d28d9" strokeWidth="2" markerEnd="url(#nrp-arr-violet)" />
                </>
              )}

              <text x="491" y="182" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">
                <SciSvgText
                  text={
                    phase === 'depol'
                      ? '协助扩散 (不耗能)：Na⁺ 顺浓度大量内流'
                      : phase === 'rest' || phase === 'repol'
                      ? '协助扩散 (不耗能)：K⁺ 顺浓度外流'
                      : '主动运输 (耗 ATP)：吸 2K⁺ 排 3Na⁺ 维持梯度'
                  }
                />
              </text>
              <text x="491" y="204" textAnchor="middle" fill="#475569" fontSize="10">
                <SciSvgText text="增加胞外 Na⁺ → 动作电位峰值升高；降胞外 K⁺ → 静息电位绝对值增大" />
              </text>
            </svg>
          </DiagramStage>
        </div>
      )}

      {tab === 'synapse' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">点击施加电刺激位置：</span>
            <button
              type="button"
              onClick={() => setStimSide('left')}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                stimSide === 'left'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              刺激突触前左侧 → 电流表偏转 2 次
            </button>
            <button
              type="button"
              onClick={() => setStimSide('right')}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                stimSide === 'right'
                  ? 'border-red-600 bg-red-50 text-red-900'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              刺激突触后右侧 → 电流表只偏转 1 次
            </button>
          </div>

          <DiagramStage maxWidthClass="max-w-[760px]">
            <svg viewBox="0 0 640 245" className="w-full h-auto">
              <DiagramSvgDefs prefix="syn" />
              <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />

              {/* Left: Two-electrode Galvanometer */}
              <rect x="16" y="16" width="308" height="212" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
              <text x="170" y="36" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">
                双电极电流表（跨突触）偏转规律
              </text>

              {/* Galvanometer */}
              <circle cx="170" cy="78" r="20" fill="#ffffff" stroke="#0e7490" strokeWidth="2" />
              <text x="170" y="83" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">G</text>
              <polyline points="150,78 96,78 96,128" fill="none" stroke="#334155" strokeWidth="1.6" />
              <polyline points="190,78 248,78 248,128" fill="none" stroke="#334155" strokeWidth="1.6" />
              <text x="90" y="122" textAnchor="end" fill="#0e7490" fontSize="11" fontWeight="700">a</text>
              <text x="255" y="122" fill="#0e7490" fontSize="11" fontWeight="700">b</text>

              {/* Axon + Synapse + Post-neuron */}
              <rect x="34" y="130" width="136" height="16" rx="6" fill="#bbf7d0" stroke="#15803d" strokeWidth="1.5" />
              <circle cx="176" cy="138" r="10" fill="#bbf7d0" stroke="#15803d" strokeWidth="1.5" />
              {/* Synaptic gap */}
              <path d="M 192,124 Q 186,138 192,152" fill="none" stroke="#dc2626" strokeWidth="2.2" />
              <rect x="194" y="130" width="114" height="16" rx="4" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.5" />

              {/* Stimulus bolt */}
              {stimSide === 'left' ? (
                <>
                  <text x="58" y="168" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">⚡ 刺激点</text>
                  <path d="M 66,138 L 288,138" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#syn-arr-red)" />
                  <text x="170" y="196" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">
                    先后传过 a 与 b ⇒ 指针发生 2 次方向相反偏转
                  </text>
                </>
              ) : (
                <>
                  <text x="282" y="168" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">⚡ 刺激点</text>
                  <path d="M 272,138 L 198,138" stroke="#dc2626" strokeWidth="2" markerEnd="url(#syn-arr-red)" />
                  <line x1="184" y1="126" x2="194" y2="150" stroke="#dc2626" strokeWidth="2.2" />
                  <text x="170" y="196" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="700">
                    突触单向阻断，兴奋无法逆传至 a ⇒ 只偏转 1 次
                  </text>
                </>
              )}
              <text x="170" y="216" textAnchor="middle" fill="#64748b" fontSize="10">
                单神经纤维上双向传导，神经元间只能轴突末梢 → 胞体/树突
              </text>

              {/* Right: Zoomed Synapse Cleft */}
              <rect x="338" y="16" width="288" height="212" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
              <text x="482" y="36" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">
                突触放大剖析：电信号 → 化学信号 → 电信号
              </text>

              {/* Presynaptic bulb */}
              <path d="M 380,54 L 380,82 Q 380,118 482,118 Q 584,118 584,82 L 584,54" fill="#ffffff" stroke="#15803d" strokeWidth="2" />
              <ellipse cx="422" cy="74" rx="18" ry="8" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
              <text x="422" y="77" textAnchor="middle" fill="#92400e" fontSize="10" fontWeight="700">线粒体</text>
              {/* Synaptic vesicles */}
              <circle cx="482" cy="80" r="10" fill="#bbf7d0" stroke="#15803d" strokeWidth="1.4" />
              <circle cx="516" cy="90" r="9" fill="#bbf7d0" stroke="#15803d" strokeWidth="1.4" />
              <text x="536" y="72" fill="#15803d" fontSize="10" fontWeight="700">突触小泡</text>
              <text x="536" y="84" fill="#0e7490" fontSize="10">(胞吐递质)</text>

              {/* Synaptic cleft */}
              <text x="482" y="136" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="700">
                突触间隙（组织液 · 扩散不耗能）
              </text>
              <circle cx="468" cy="126" r="2.5" fill="#dc2626" />
              <circle cx="484" cy="124" r="2.5" fill="#dc2626" />
              <circle cx="498" cy="127" r="2.5" fill="#dc2626" />

              {/* Postsynaptic membrane + receptors */}
              <path d="M 372,154 L 592,154 L 592,190 L 372,190 Z" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.8" />
              <rect x="448" y="148" width="16" height="10" rx="2" fill="#dc2626" />
              <rect x="502" y="148" width="16" height="10" rx="2" fill="#dc2626" />
              <text x="482" y="175" textAnchor="middle" fill="#1d4ed8" fontSize="10.5" fontWeight="700">
                <SciSvgText text="特异性受体 → 开 Na⁺ 兴奋 / Cl⁻ 抑制" />
              </text>
              <text x="482" y="212" textAnchor="middle" fill="#475569" fontSize="10">
                递质作用后立即被酶降解或回收，防持续兴奋
              </text>
            </svg>
          </DiagramStage>
        </div>
      )}

      {tab === 'axis' && (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 245" className="w-full h-auto">
            <DiagramSvgDefs prefix="ax" />
            <rect x="0" y="0" width="640" height="245" rx="10" fill="#ffffff" />

            {/* Left: Cold Reflex Arc */}
            <rect x="14" y="16" width="290" height="214" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
            <text x="159" y="36" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              寒冷刺激完整反射弧（泸州/四川高频大题）
            </text>
            {[
              { lb: '冷觉感受器 (皮肤等)', y: 50, c: '#0e7490' },
              { lb: '传入神经 (有神经节)', y: 84, c: '#15803d' },
              { lb: '下丘脑体温调节中枢', y: 118, c: '#1d4ed8' },
              { lb: '传出神经', y: 152, c: '#b45309' },
              { lb: '效应器 (骨骼肌战栗/毛细血管收缩)', y: 186, c: '#dc2626' },
            ].map((node, idx, arr) => (
              <g key={node.lb}>
                <rect x="34" y={node.y} width="250" height="24" rx="6" fill="#ffffff" stroke={node.c} strokeWidth="1.5" />
                <text x="159" y={node.y + 16} textAnchor="middle" fill={node.c} fontSize="10.5" fontWeight="700">
                  {node.lb}
                </text>
                {idx < arr.length - 1 && (
                  <line x1="159" y1={node.y + 24} x2="159" y2={node.y + 34} stroke="#475569" strokeWidth="1.5" markerEnd="url(#ax-arr-slate)" />
                )}
              </g>
            ))}

            {/* Right: Hierarchical & Negative Feedback Loop */}
            <rect x="320" y="16" width="306" height="214" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
            <text x="473" y="36" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">
              分级调节与负反馈闭环（避免激素无限升高）
            </text>

            <rect x="366" y="50" width="160" height="32" rx="7" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.6" />
            <text x="446" y="70" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">下丘脑（分泌 TRH）</text>

            <line x1="446" y1="82" x2="446" y2="106" stroke="#15803d" strokeWidth="2" markerEnd="url(#ax-arr-emerald)" />
            <text x="454" y="98" fill="#15803d" fontSize="10" fontWeight="700">(+) 促进</text>

            <rect x="366" y="108" width="160" height="32" rx="7" fill="#ffffff" stroke="#0e7490" strokeWidth="1.6" />
            <text x="446" y="128" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">垂体（分泌 TSH）</text>

            <line x1="446" y1="140" x2="446" y2="164" stroke="#15803d" strokeWidth="2" markerEnd="url(#ax-arr-emerald)" />
            <text x="454" y="156" fill="#15803d" fontSize="10" fontWeight="700">(+) 促进</text>

            <rect x="344" y="166" width="204" height="46" rx="7" fill="#ffffff" stroke="#b45309" strokeWidth="1.8" />
            <text x="446" y="185" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700">甲状腺 → 甲状腺激素</text>
            <text x="446" y="202" textAnchor="middle" fill="#475569" fontSize="10">提高神经兴奋性 + 加速代谢产热</text>

            {/* Negative feedback dashed lines */}
            <path d="M 548,186 L 598,186 L 598,124 L 530,124" fill="none" stroke="#dc2626" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#ax-arr-red)" />
            <path d="M 598,124 L 598,66 L 530,66" fill="none" stroke="#dc2626" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#ax-arr-red)" />
            <text x="606" y="128" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700" transform="rotate(-90 606 128)">
              (−) 负反馈抑制
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};

/* ============================================================================
 * 4. 体液免疫 + 细胞免疫双通路协同 & 二次免疫/CAR-T 示意图
 * ============================================================================ */
export const BioImmuneDiagram: React.FC = () => {
  const [tab, setTab] = useState<'dual' | 'memory'>('dual');

  return (
    <div className="space-y-3">
      <DiagramModeTabs
        tone="emerald"
        active={tab}
        onChange={(k) => setTab(k as typeof tab)}
        tabs={[
          { key: 'dual', label: '1. 体液免疫 & 细胞免疫双通路协同图' },
          { key: 'memory', label: '2. 二次免疫抗体滴度 & CAR-T 靶向机制' },
        ]}
      />

      {tab === 'dual' ? (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 275" className="w-full h-auto">
            <DiagramSvgDefs prefix="imm" />
            <rect x="0" y="0" width="640" height="275" rx="10" fill="#ffffff" />

            {/* Top Center: Pathogen & APC & Helper T */}
            <rect x="20" y="20" width="110" height="44" rx="8" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.6" />
            <text x="75" y="40" textAnchor="middle" fill="#dc2626" fontSize="11.5" fontWeight="700">抗原 / 病原体</text>
            <text x="75" y="55" textAnchor="middle" fill="#7f1d1d" fontSize="10">(病毒 / 细菌蛋白A)</text>

            <path d="M 130,42 L 166,42" stroke="#475569" strokeWidth="1.8" markerEnd="url(#imm-arr-slate)" />
            <rect x="170" y="16" width="136" height="52" rx="8" fill="#fffbeb" stroke="#d97706" strokeWidth="1.6" />
            <text x="238" y="37" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="700">APC 抗原呈递细胞</text>
            <text x="238" y="54" textAnchor="middle" fill="#78350f" fontSize="10">吞噬处理 · 溶酶体酶解呈递</text>

            <path d="M 306,42 L 344,42" stroke="#b45309" strokeWidth="1.8" markerEnd="url(#imm-arr-amber)" />
            <rect x="348" y="16" width="144" height="52" rx="8" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.8" />
            <text x="420" y="37" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">辅助性 T 细胞</text>
            <text x="420" y="54" textAnchor="middle" fill="#166534" fontSize="10" fontWeight="600">分裂分化 + 分泌细胞因子</text>

            {/* Cytokine branches down left (Humoral) and right (Cellular) */}
            <path d="M 380,68 L 220,104" stroke="#15803d" strokeWidth="1.8" strokeDasharray="4 2" markerEnd="url(#imm-arr-emerald)" />
            <text x="275" y="88" fill="#15803d" fontSize="10" fontWeight="700">细胞因子刺激 B</text>
            <path d="M 460,68 L 490,104" stroke="#0e7490" strokeWidth="1.8" strokeDasharray="4 2" markerEnd="url(#imm-arr-cyan)" />
            <text x="502" y="88" fill="#0e7490" fontSize="10" fontWeight="700">加速 T 细胞活化</text>

            {/* Left Column: Humoral Immunity */}
            <rect x="20" y="106" width="296" height="152" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
            <text x="168" y="126" textAnchor="middle" fill="#15803d" fontSize="12" fontWeight="700">
              体液免疫（清除内环境游离抗原）
            </text>
            <rect x="34" y="138" width="96" height="44" rx="7" fill="#ffffff" stroke="#15803d" strokeWidth="1.5" />
            <text x="82" y="157" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700">B 细胞</text>
            <text x="82" y="173" textAnchor="middle" fill="#475569" fontSize="10">需双信号激活</text>

            <path d="M 130,152 L 158,144" stroke="#15803d" strokeWidth="1.6" markerEnd="url(#imm-arr-emerald)" />
            <path d="M 130,168 L 158,186" stroke="#15803d" strokeWidth="1.6" markerEnd="url(#imm-arr-emerald)" />

            <rect x="162" y="134" width="138" height="30" rx="6" fill="#ffffff" stroke="#059669" strokeWidth="1.4" />
            <text x="231" y="153" textAnchor="middle" fill="#065f46" fontSize="10.5" fontWeight="700">记忆 B 细胞（持久记忆）</text>

            <rect x="162" y="174" width="138" height="42" rx="6" fill="#ffffff" stroke="#15803d" strokeWidth="1.6" />
            <text x="231" y="191" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">浆细胞 → 分泌抗体</text>
            <text x="231" y="207" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="600">唯一无抗原识别能力!</text>

            <text x="168" y="242" textAnchor="middle" fill="#334155" fontSize="10">
              抗体与抗原特异性结合 → 抑制增殖 / 形成沉淀被吞噬
            </text>

            {/* Right Column: Cellular Immunity */}
            <rect x="330" y="106" width="294" height="152" rx="10" fill="#ecfeff" stroke="#a5f3fc" strokeWidth="1.4" />
            <text x="477" y="126" textAnchor="middle" fill="#0e7490" fontSize="12" fontWeight="700">
              细胞免疫（清除被感染的靶细胞/癌细胞）
            </text>

            <rect x="344" y="138" width="110" height="44" rx="7" fill="#ffffff" stroke="#0e7490" strokeWidth="1.5" />
            <text x="399" y="157" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">细胞毒性 T 细胞</text>
            <text x="399" y="173" textAnchor="middle" fill="#475569" fontSize="10">识别靶细胞膜表面</text>

            <path d="M 454,160 L 484,160" stroke="#0e7490" strokeWidth="1.8" markerEnd="url(#imm-arr-cyan)" />

            <rect x="488" y="138" width="122" height="44" rx="7" fill="#ffffff" stroke="#dc2626" strokeWidth="1.5" />
            <text x="549" y="157" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">新细胞毒性 T 细胞</text>
            <text x="549" y="173" textAnchor="middle" fill="#991b1b" fontSize="10">裂解靶细胞 (细胞凋亡)</text>

            <rect x="344" y="196" width="266" height="48" rx="6" fill="#ffffff" stroke="#cbd5e1" />
            <text x="477" y="215" textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">
              靶细胞裂解释放胞内病原体 → 交回左路抗体彻底清除
            </text>
            <text x="477" y="233" textAnchor="middle" fill="#b45309" fontSize="10">
              细胞毒性 T 细胞也能在二次免疫中迅速由记忆 T 增殖产生
            </text>
          </svg>
        </DiagramStage>
      ) : (
        <DiagramStage maxWidthClass="max-w-[760px]">
          <svg viewBox="0 0 640 240" className="w-full h-auto">
            <DiagramSvgDefs prefix="im2" />
            <rect x="0" y="0" width="640" height="240" rx="10" fill="#ffffff" />

            {/* Left: Primary vs Secondary Response */}
            <line x1="56" y1="26" x2="56" y2="195" stroke="#475569" strokeWidth="1.4" markerStart="url(#im2-arr-slate)" />
            <line x1="56" y1="195" x2="345" y2="195" stroke="#475569" strokeWidth="1.4" markerEnd="url(#im2-arr-slate)" />
            <text x="52" y="22" fill="#334155" fontSize="10.5" fontWeight="700">抗体浓度</text>
            <text x="340" y="212" textAnchor="end" fill="#334155" fontSize="10.5" fontWeight="700">时间</text>

            <polyline points="62,193 90,192 118,142 152,188 188,191" fill="none" stroke="#0e7490" strokeWidth="2.4" />
            <polyline points="188,191 200,190 222,36 258,108 320,174" fill="none" stroke="#15803d" strokeWidth="2.8" />

            <text x="80" y="212" fill="#0e7490" fontSize="10" fontWeight="700">↑ 初次免疫</text>
            <text x="195" y="212" fill="#15803d" fontSize="10" fontWeight="700">↑ 二次同种抗原入侵</text>
            <text x="118" y="132" textAnchor="middle" fill="#0e7490" fontSize="10" fontWeight="700">慢 · 弱 · 短</text>
            <text x="260" y="54" fill="#15803d" fontSize="11" fontWeight="700">更快 · 更强 · 更持久</text>
            <text x="260" y="72" fill="#475569" fontSize="10">记忆 B 细胞迅速分化大量浆细胞</text>

            {/* Right: CAR-T Mechanism (2025 Sichuan b25-11) */}
            <rect x="364" y="20" width="260" height="198" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.4" />
            <text x="494" y="40" textAnchor="middle" fill="#6d28d9" fontSize="11.5" fontWeight="700">
              CAR-T 细胞靶向疗法示意图（2025四川）
            </text>
            <circle cx="432" cy="112" r="34" fill="#ede9fe" stroke="#6d28d9" strokeWidth="2" />
            <text x="432" y="110" textAnchor="middle" fill="#5b21b6" fontSize="10.5" fontWeight="700">CD19</text>
            <text x="432" y="124" textAnchor="middle" fill="#5b21b6" fontSize="10" fontWeight="700">CAR-T 细胞</text>
            {/* Receptor */}
            <path d="M 466,112 L 492,112 M 492,102 L 492,122" stroke="#6d28d9" strokeWidth="3" />

            <circle cx="556" cy="112" r="32" fill="#fee2e2" stroke="#dc2626" strokeWidth="2" />
            <text x="556" y="109" textAnchor="middle" fill="#991b1b" fontSize="10.5" fontWeight="700">B 细胞</text>
            <text x="556" y="124" textAnchor="middle" fill="#b91c1c" fontSize="10">(含 CD19 抗原)</text>
            <circle cx="523" cy="112" r="5" fill="#dc2626" />

            <text x="494" y="174" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">
              缺点警醒：正常 B 细胞也有 CD19 → 误伤正常 B!
            </text>
            <text x="494" y="194" textAnchor="middle" fill="#475569" fontSize="10">
              不会直接分泌抗体，靠直接接触裂解靶细胞
            </text>
          </svg>
        </DiagramStage>
      )}
    </div>
  );
};
