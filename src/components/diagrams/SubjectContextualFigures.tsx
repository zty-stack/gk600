import React from 'react';
import { SubjectKey } from '../../types/workbench';
import { SciSvgText } from '../../utils/sciText';
import { DiagramSvgDefs } from './DiagramShell';
import {
  ContextualFigureEntry,
  QuestionFigureContext,
  getChemBioBespokeFigure,
} from './ContextualBespokeChemBio';
import { getPhyMathBespokeFigure } from './ContextualBespokePhyMath';

export type { ContextualFigureEntry, QuestionFigureContext };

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
  _ctx?: QuestionFigureContext
): ContextualFigureEntry | null {
  return getChemBioBespokeFigure(itemId) ?? getPhyMathBespokeFigure(itemId);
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
            <text x="320" y="142" textAnchor="middle" fontSize="10" fontWeight="700" fill="#15803d">离子交换膜（阴/阳离子移动方向自判）</text>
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
                <text x={b.x + 65} y="90" textAnchor="middle" fontSize="10" fill="#475569">{b.s}</text>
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
            <text x="58" y="86" textAnchor="end" fontSize="10" fill="#64748b">7</text>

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
            <text x="160" y="28" textAnchor="middle" fontSize="10" fontWeight="700" fill="#dc2626">无催化 Ea</text>
            <text x="160" y="68" textAnchor="middle" fontSize="10" fontWeight="700" fill="#15803d">加催化 Ea′</text>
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
              <text x={b.x + 80} y="86" textAnchor="middle" fontSize="10" fill="#475569">{b.s}</text>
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
            <text x="183" y="147" textAnchor="middle" fontSize="10" fill="#334155">O (找圆心)</text>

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
            <text x="122" y="105" textAnchor="middle" fontSize="10" fontWeight="700" fill="#dc2626">F₁</text>
            <text x="288" y="105" textAnchor="middle" fontSize="10" fontWeight="700" fill="#dc2626">F₂</text>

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
            <text x="129" y="82" textAnchor="middle" fontSize="10" fill="#334155">水的光解 → O₂ + H⁺</text>
            <text x="129" y="102" textAnchor="middle" fontSize="10" fill="#334155">生成 ATP、NADPH</text>

            <line x1="217" y1="82" x2="262" y2="82" stroke="#0284c7" strokeWidth="2" markerEnd={`url(#${p}-arr-blue)`} />

            <rect x="268" y="34" width="215" height="96" rx="10" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
            <text x="375" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e">暗反应（叶绿体基质）</text>
            <text x="375" y="82" textAnchor="middle" fontSize="10" fill="#334155">
              <SciSvgText text="CO2 固定：CO2 + C5 → 2 C3" />
            </text>
            <text x="375" y="102" textAnchor="middle" fontSize="10" fill="#334155">
              <SciSvgText text="C3 还原 → (CH2O) + C5" />
            </text>

            <rect x="502" y="34" width="114" height="96" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="559" y="64" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">动态变化口诀</text>
            <text x="559" y="86" textAnchor="middle" fontSize="10" fill="#475569">查“生成速率”</text>
            <text x="559" y="104" textAnchor="middle" fontSize="10" fill="#475569">vs“消耗速率”</text>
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
              <text x={b.x + 80} y="86" textAnchor="middle" fontSize="10" fill="#334155">{b.s}</text>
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
                <text x={b.x + 81} y="89" textAnchor="middle" fontSize="10" fill="#475569">{b.s}</text>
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
            <text x="124" y="98" textAnchor="middle" fontSize="10" fontWeight="700" fill="#7c2d12">限制条件子集</text>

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
              <text x={b.x + 81} y="86" textAnchor="middle" fontSize="10" fill="#475569">{b.s}</text>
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
              <text x={b.x + 85} y="89" textAnchor="middle" fontSize="10" fill="#475569">{b.s}</text>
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
              <text x={b.x + 85} y="89" textAnchor="middle" fontSize="10" fill="#475569">{b.s}</text>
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
            <text x={b.x + 85} y="89" textAnchor="middle" fontSize="10" fill="#475569">{b.s}</text>
            {i < 2 && (
              <line x1={b.x + 170} y1="75" x2={b.x + 205} y2="75" stroke="#7c3aed" strokeWidth="2" markerEnd={`url(#${p}-arr-violet)`} />
            )}
          </g>
        ))}
      </svg>
    ),
  };
}
