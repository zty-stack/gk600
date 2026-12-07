import React from 'react';
import { DiagramSvgDefs } from '../diagrams/DiagramShell';
import type { FigureEntry } from './QuestionBioFigures';

export function getPhyQuestionFigureEntry(itemId: string): FigureEntry | null {
  switch (itemId) {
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
            <text x="548" y="176" textAnchor="end" fontSize="10" fill="#0e7490">恒温冷水（T₂ &lt; T₁）</text>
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
            <text x="496" y="124" fontSize="10" fill="#64748b">O 距下板 d/2</text>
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
            <rect x="478" y="84" width="64" height="34" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
            <text x="510" y="105" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e">R₂ = 4 Ω</text>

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
            <circle cx="510" cy="180" r="6" fill="#16a34a" />
            <text x="510" y="198" textAnchor="middle" fontSize="11" fontWeight="700" fill="#15803d">降落点</text>

            {/* Start point */}
            <circle cx="110" cy="52" r="6" fill="#dc2626" />
            <text x="110" y="38" textAnchor="middle" fontSize="11" fontWeight="700" fill="#dc2626">开始返航点</text>

            {/* Segment 1 */}
            <line x1="116" y1="52" x2="340" y2="52" stroke="#2563eb" strokeWidth="2.8" markerEnd={`url(#${p}-arr-blue)`} />
            <text x="228" y="42" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1d4ed8">
              ① 匀速 10 m/s（70 m）
            </text>

            {/* Midpoint */}
            <circle cx="343" cy="52" r="4.5" fill="#d97706" />
            <line x1="343" y1="52" x2="343" y2="180" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />

            {/* Segment 2 */}
            <line x1="348" y1="52" x2="504" y2="52" stroke="#d97706" strokeWidth="2.8" markerEnd={`url(#${p}-arr-amber)`} />
            <text x="426" y="42" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b45309">
              ② 匀减速至 v=0（50 m）
            </text>

            {/* Segment 3 */}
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

            {/* Axes */}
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

            {/* Parabolic curve */}
            <circle cx="190" cy="54" r="5" fill="#dc2626" />
            <text x="180" y="54" textAnchor="end" fontSize="11" fontWeight="700" fill="#dc2626">P(0, h)</text>
            <line x1="195" y1="54" x2="246" y2="54" stroke="#dc2626" strokeWidth="2" markerEnd={`url(#${p}-arr-red)`} />
            <text x="252" y="58" fontSize="11" fontWeight="700" fill="#dc2626">v₀</text>

            <path d="M 190 54 Q 258 54 326 122" fill="none" stroke="#2563eb" strokeWidth="2.5" />
            <circle cx="326" cy="122" r="5" fill="#1d4ed8" />
            <text x="336" y="114" fontSize="11" fontWeight="700" fill="#1d4ed8">Q(2h, 0)</text>

            <path d="M 326 122 A 110 110 0 0 1 190 202" fill="none" stroke="#15803d" strokeWidth="2.5" strokeDasharray="4 3" />
            <circle cx="190" cy="202" r="4.5" fill="#15803d" />
            <text x="178" y="206" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#15803d">垂直穿出 −y 轴</text>
          </svg>
        ),
      };

    default:
      return null;
  }
}
