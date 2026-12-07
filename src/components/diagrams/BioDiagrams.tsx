import React from 'react';
import { SciSvgText } from '../../utils/sciText';
import { DiagramStage, DiagramSvgDefs } from './DiagramShell';
import { BioPhotoMetabolismDiagram } from './BioPhotoDiagrams';
import { BioNeuroHormoneDiagram, BioImmuneDiagram } from './BioRegImmuneDiagrams';
import {
  BioCellDivDiagram,
  BioGeneEngineeringDiagram,
  BioPedigreeAndLinkageDiagram,
} from './BioGeneticsDiagrams';

export {
  BioPhotoMetabolismDiagram,
  BioPedigreeAndLinkageDiagram,
  BioNeuroHormoneDiagram,
  BioImmuneDiagram,
  BioGeneEngineeringDiagram,
  BioCellDivDiagram,
};

/* ============================================================================
 * 7. 其余高频生物专题清晰流程与结构图（取代纯文字盒占位）
 * ============================================================================ */
export const BioTopicDiagram: React.FC<{ kind: string }> = ({ kind }) => {
  switch (kind) {
    case 'organelle':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="org" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />
            <text x="20" y="28" fill="#15803d" fontSize="12" fontWeight="700">
              <SciSvgText text="分泌蛋白合成流水线 + ³H-亮氨酸同位素脉冲追踪时间顺序" />
            </text>
            {[
              { x: 24, t: '① 核糖体', s: '无膜 · 脱水缩合肽链', c: '#0e7490' },
              { x: 174, t: '② 粗面内质网', s: '折叠加工 + 囊泡出芽', c: '#15803d' },
              { x: 324, t: '③ 高尔基体', s: '膜面积先增后减再恢复', c: '#b45309' },
              { x: 474, t: '④ 细胞膜胞吐', s: '膜面积增大 · 线粒体供能', c: '#6d28d9' },
            ].map((b, idx) => (
              <g key={b.t}>
                <rect x={b.x} y="46" width="136" height="62" rx="8" fill="#f8fafc" stroke={b.c} strokeWidth="1.6" />
                <text x={b.x + 68} y="70" textAnchor="middle" fill={b.c} fontSize="11.5" fontWeight="700">{b.t}</text>
                <text x={b.x + 68} y="92" textAnchor="middle" fill="#475569" fontSize="10">{b.s}</text>
                {idx < 3 && (
                  <line x1={b.x + 136} y1="77" x2={b.x + 150} y2="77" stroke="#475569" strokeWidth="1.8" markerEnd="url(#org-arr-slate)" />
                )}
              </g>
            ))}

            {/* Membrane area change summary */}
            <rect x="24" y="128" width="586" height="84" rx="8" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.3" />
            <text x="38" y="152" fill="#15803d" fontSize="11" fontWeight="700">
              膜面积变化对比：内质网膜面积 净减小 ↓  |  高尔基体膜面积 几乎不变 ↔  |  细胞膜面积 净增大 ↑
            </text>
            <text x="38" y="176" fill="#0f172a" fontSize="10.5">
              • 双层膜：线粒体、叶绿体、核膜（核孔有选择性）；无膜结构：核糖体 + 中心体
            </text>
            <text x="38" y="198" fill="#b45309" fontSize="10.5" fontWeight="600">
              • 植物体液调节渗水看液泡；原核细胞仅有唯一细胞器：核糖体
            </text>
          </svg>
        </DiagramStage>
      );

    case 'membrane':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="mem" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />
            <text x="20" y="26" fill="#15803d" fontSize="12" fontWeight="700">
              物质跨膜运输方式全景对比（顺浓度被动运输 vs 逆浓度主动耗能）
            </text>
            <rect x="20" y="88" width="600" height="44" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
            <text x="320" y="114" textAnchor="middle" fill="#92400e" fontSize="10.5" fontWeight="700">
              磷脂双分子层（流动性 + 选择透过性 · 温度与缺氧均影响膜运输速率）
            </text>

            {/* 1. Simple Diffusion */}
            <rect x="44" y="42" width="120" height="32" rx="6" fill="#ecfeff" stroke="#0e7490" />
            <text x="104" y="62" textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">自由扩散 (O₂/CO₂)</text>
            <line x1="104" y1="74" x2="104" y2="152" stroke="#0e7490" strokeWidth="2.2" markerEnd="url(#mem-arr-cyan)" />
            <text x="104" y="172" textAnchor="middle" fill="#475569" fontSize="10">高→低 · 无蛋白不耗能</text>

            {/* 2. Facilitated Diffusion */}
            <rect x="196" y="42" width="132" height="32" rx="6" fill="#f0fdf4" stroke="#15803d" />
            <text x="262" y="62" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">协助扩散 (Na⁺/K⁺/水通道)</text>
            <rect x="248" y="82" width="28" height="56" rx="4" fill="#ffffff" stroke="#15803d" strokeWidth="1.8" />
            <line x1="262" y1="74" x2="262" y2="152" stroke="#15803d" strokeWidth="2.2" markerEnd="url(#mem-arr-emerald)" />
            <text x="262" y="172" textAnchor="middle" fill="#475569" fontSize="10">高→低 · 需转运蛋白不耗能</text>

            {/* 3. Active Transport */}
            <rect x="356" y="42" width="132" height="32" rx="6" fill="#fef2f2" stroke="#dc2626" />
            <text x="422" y="62" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="700">主动运输 (逆浓度梯度)</text>
            <rect x="408" y="82" width="28" height="56" rx="4" fill="#ffffff" stroke="#dc2626" strokeWidth="1.8" />
            <line x1="422" y1="152" x2="422" y2="74" stroke="#dc2626" strokeWidth="2.2" markerEnd="url(#mem-arr-red)" />
            <text x="422" y="172" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">低→高 · 载体 + 耗 ATP</text>

            {/* 4. Endocytosis / Exocytosis */}
            <rect x="510" y="42" width="102" height="32" rx="6" fill="#ede9fe" stroke="#6d28d9" />
            <text x="561" y="62" textAnchor="middle" fill="#6d28d9" fontSize="10.5" fontWeight="700">胞吞 / 胞吐</text>
            <path d="M 561,148 Q 542,110 561,76" fill="none" stroke="#6d28d9" strokeWidth="2.2" strokeDasharray="3 2" markerEnd="url(#mem-arr-violet)" />
            <text x="561" y="172" textAnchor="middle" fill="#6d28d9" fontSize="10" fontWeight="600">耗 ATP + 膜蛋白识别</text>

            <text x="320" y="206" textAnchor="middle" fill="#334155" fontSize="10.5" fontWeight="600">
              考场防雷：通道蛋白不与被转运物结合，载体蛋白每次转运构象改变！胞吞胞吐同样消耗 ATP!
            </text>
          </svg>
        </DiagramStage>
      );

    case 'enzyme':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="enz" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />

            {/* Left: Activation Energy Curve */}
            <rect x="16" y="16" width="298" height="198" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="165" y="36" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">
              酶降低反应活化能原理（不改平衡点与 ΔH）
            </text>
            <line x1="48" y1="48" x2="48" y2="188" stroke="#475569" strokeWidth="1.4" markerStart="url(#enz-arr-slate)" />
            <line x1="48" y1="188" x2="296" y2="188" stroke="#475569" strokeWidth="1.4" markerEnd="url(#enz-arr-slate)" />
            <path d="M 60,126 Q 130,36 196,112 T 274,160" fill="none" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="5 3" />
            <path d="M 60,126 Q 130,82 196,126 T 274,160" fill="none" stroke="#15803d" strokeWidth="2.6" />
            <line x1="128" y1="74" x2="128" y2="97" stroke="#0e7490" strokeWidth="2" markerStart="url(#enz-arr-cyan)" markerEnd="url(#enz-arr-cyan)" />
            <text x="142" y="72" fill="#dc2626" fontSize="10" fontWeight="700">无酶活化能高</text>
            <text x="146" y="102" fill="#0e7490" fontSize="10" fontWeight="700">酶降低的活化能</text>
            <text x="172" y="204" textAnchor="middle" fill="#475569" fontSize="10">终产物总能量相同 → 不改变化学平衡</text>

            {/* Right: Temp / pH curve + ATP coupling */}
            <rect x="330" y="16" width="294" height="198" rx="10" fill="#f0fdf4" stroke="#86efac" />
            <text x="477" y="36" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              温度 / pH 曲线 &amp; ATP 高能磷酸键
            </text>
            <path d="M 358,132 Q 408,52 448,132" fill="none" stroke="#b45309" strokeWidth="2.2" />
            <text x="366" y="146" fill="#0e7490" fontSize="10" fontWeight="700">低温抑制(可恢复)</text>
            <text x="454" y="146" fill="#dc2626" fontSize="10" fontWeight="700">高温/过酸碱失活</text>

            <rect x="346" y="156" width="262" height="46" rx="6" fill="#ffffff" stroke="#15803d" />
            <text x="477" y="175" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">
              A—P ~ P ~ P ：腺苷 + 2 个高能磷酸键
            </text>
            <text x="477" y="193" textAnchor="middle" fill="#475569" fontSize="10">
              末端 ~ 断供能；脱 2 分子磷酸生成 AMP 参与 RNA 合成
            </text>
          </svg>
        </DiagramStage>
      );

    case 'dna':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="dna" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />
            <text x="20" y="26" fill="#15803d" fontSize="12" fontWeight="700">
              中心法则全链条（DNA 半保留复制 → 转录 → 核糖体沿 mRNA 5′→3′ 翻译）
            </text>

            {/* Replication -> Transcription -> Translation */}
            <rect x="24" y="48" width="160" height="74" rx="8" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.6" />
            <text x="104" y="70" textAnchor="middle" fill="#1d4ed8" fontSize="11.5" fontWeight="700">DNA 半保留复制</text>
            <text x="104" y="88" textAnchor="middle" fill="#334155" fontSize="10">解旋酶 + DNA 聚合酶</text>
            <text x="104" y="106" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="700">子链严格 5′→3′ 延伸</text>

            <path d="M 184,85 L 222,85" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#dna-arr-blue)" />
            <text x="203" y="76" textAnchor="middle" fill="#1d4ed8" fontSize="10" fontWeight="700">转录</text>

            <rect x="226" y="48" width="170" height="74" rx="8" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.6" />
            <text x="311" y="70" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">mRNA 单链（A-U）</text>
            <text x="311" y="88" textAnchor="middle" fill="#334155" fontSize="10">RNA 聚合酶自带解旋</text>
            <text x="311" y="106" textAnchor="middle" fill="#0e7490" fontSize="10" fontWeight="700">原料：4 种核糖核苷酸</text>

            <path d="M 396,85 L 434,85" stroke="#15803d" strokeWidth="2" markerEnd="url(#dna-arr-emerald)" />
            <text x="415" y="76" textAnchor="middle" fill="#15803d" fontSize="10" fontWeight="700">翻译</text>

            <rect x="438" y="48" width="178" height="74" rx="8" fill="#fff7ed" stroke="#c2410c" strokeWidth="1.6" />
            <text x="527" y="70" textAnchor="middle" fill="#c2410c" fontSize="11.5" fontWeight="700">多肽链 / 蛋白质</text>
            <text x="527" y="88" textAnchor="middle" fill="#334155" fontSize="10">核糖体 + tRNA 反密码子</text>
            <text x="527" y="106" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="700">核糖体读 5′→3′ 看肽链长短</text>

            {/* Bottom RNA virus loops */}
            <rect x="24" y="140" width="592" height="72" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
            <text x="320" y="164" textAnchor="middle" fill="#6d28d9" fontSize="11" fontWeight="700">
              RNA 病毒特殊路径：逆转录（RNA → DNA，需逆转录酶，如 HIV） |  RNA 复制（RNA → RNA）
            </text>
            <text x="320" y="188" textAnchor="middle" fill="#334155" fontSize="10.5">
              防错：一个 mRNA 上可结合多个核糖体同时翻译多条相同多肽；密码子兼并性增强容错
            </text>
          </svg>
        </DiagramStage>
      );

    case 'hormone':
      return <BioNeuroHormoneDiagram initialTab="axis" />;

    case 'ecology':
      return <BioPhotoMetabolismDiagram initialTab="eco" />;

    case 'biotech':
      return <BioGeneEngineeringDiagram initialTab="ligation" />;

    case 'celleng':
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 230" className="w-full h-auto">
            <DiagramSvgDefs prefix="ce" />
            <rect x="0" y="0" width="640" height="230" rx="10" fill="#ffffff" />

            {/* Left: Plant Tissue Culture */}
            <rect x="16" y="16" width="296" height="198" rx="10" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.4" />
            <text x="164" y="38" textAnchor="middle" fill="#15803d" fontSize="11.5" fontWeight="700">
              植物组织培养 &amp; 体细胞杂交（2025四川第6题）
            </text>
            <rect x="30" y="54" width="120" height="30" rx="6" fill="#ffffff" stroke="#15803d" />
            <text x="90" y="73" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">外植体（已分化）</text>
            <path d="M 150,69 L 176,69" stroke="#15803d" strokeWidth="1.6" markerEnd="url(#ce-arr-emerald)" />
            <rect x="180" y="54" width="118" height="30" rx="6" fill="#ffffff" stroke="#b45309" />
            <text x="239" y="73" textAnchor="middle" fill="#b45309" fontSize="10.5" fontWeight="700">脱分化 → 愈伤组织</text>

            <path d="M 239,84 L 239,108" stroke="#15803d" strokeWidth="1.6" markerEnd="url(#ce-arr-emerald)" />
            <rect x="44" y="112" width="242" height="32" rx="6" fill="#ffffff" stroke="#15803d" />
            <text x="165" y="132" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">
              再分化（生长素/细胞分裂素比例调控根芽）→ 胚状体/试管苗
            </text>
            <text x="164" y="166" textAnchor="middle" fill="#475569" fontSize="10">
              脱分化需避光，再分化需光照；体细胞融合前用纤维素酶/果胶酶去壁
            </text>
            <text x="164" y="186" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="600">
              原理：植物细胞全能性（形成完整植株才体现全能性）
            </text>

            {/* Right: Monoclonal Antibody */}
            <rect x="328" y="16" width="296" height="198" rx="10" fill="#ecfeff" stroke="#a5f3fc" strokeWidth="1.4" />
            <text x="476" y="38" textAnchor="middle" fill="#0e7490" fontSize="11.5" fontWeight="700">
              单克隆抗体制备（两次筛选 + 细胞融合）
            </text>
            <rect x="342" y="54" width="124" height="34" rx="6" fill="#ffffff" stroke="#0e7490" />
            <text x="404" y="75" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700">已免疫 B + 骨髓瘤</text>
            <path d="M 466,71 L 490,71" stroke="#0e7490" strokeWidth="1.6" markerEnd="url(#ce-arr-cyan)" />
            <rect x="494" y="54" width="116" height="34" rx="6" fill="#ffffff" stroke="#b45309" />
            <text x="552" y="75" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="700">PEG / 灭活病毒融合</text>

            <rect x="342" y="106" width="268" height="38" rx="6" fill="#ffffff" stroke="#0e7490" />
            <text x="476" y="123" textAnchor="middle" fill="#0e7490" fontSize="10.5" fontWeight="700">第一次：HAT 选择培养基（淘汰同种融合与未融合）</text>
            <text x="476" y="138" textAnchor="middle" fill="#475569" fontSize="10">只留下既能无限增殖又能存活的杂交瘤细胞</text>

            <rect x="342" y="156" width="268" height="42" rx="6" fill="#ffffff" stroke="#15803d" />
            <text x="476" y="174" textAnchor="middle" fill="#15803d" fontSize="10.5" fontWeight="700">第二次：克隆化培养 + 抗原-抗体阳性检测</text>
            <text x="476" y="190" textAnchor="middle" fill="#475569" fontSize="10">选出分泌唯一特异性单克隆抗体的纯系</text>
          </svg>
        </DiagramStage>
      );

    case 'biomol':
    case 'microscope':
    case 'evolution':
    case 'bio_lab':
    default: {
      const configs: Record<
        string,
        { title: string; cards: { h: string; p1: string; p2: string; c: string }[]; footer: string }
      > = {
        biomol: {
          title: '生物大分子碳链骨架与三大显色鉴定管',
          cards: [
            { h: '还原糖 (斐林试剂)', p1: '现配现用 · 50–65℃ 水浴', p2: '结果：砖红色沉淀', c: '#dc2626' },
            { h: '蛋白质 (双缩脲)', p1: '先加 A 液 NaOH 再 3–4 滴 B 液', p2: '结果：紫色（常温，无需水浴）', c: '#6d28d9' },
            { h: '脂肪 (苏丹Ⅲ) / 核酸', p1: '50% 酒精洗浮色 → 橘黄色颗粒', p2: '多糖/蛋白/DNA 均以碳链为骨架', c: '#b45309' },
          ],
          footer: '注意：蔗糖不是还原糖；蛋白变性肽键未断仍显紫色；自由水/结合水比值高则代谢旺盛、抗逆降。',
        },
        microscope: {
          title: '原核 vs 真核细胞界线与高倍显微镜操作流程',
          cards: [
            { h: '原核细胞 (细菌/蓝细菌)', p1: '无核膜包被细胞核 · 环状裸露 DNA', p2: '唯一细胞器：核糖体（蓝细菌有叶绿素/藻蓝素）', c: '#0e7490' },
            { h: '真核细胞 (酵母/水绵)', p1: '有核膜染色质 · 线粒体/叶绿体等', p2: '病毒（如 HIV/新冠/噬菌体）无细胞结构', c: '#15803d' },
            { h: '显微镜转换原则', p1: '低倍找清移中央 → 转高倍物镜', p2: '只调细准焦螺旋 + 调大光圈/凹面镜', c: '#b45309' },
          ],
          footer: '物像呈倒像（偏哪往哪移）；物镜越长放大倍数越大（目镜相反）；放大倍数按长度算，面积按平方算。',
        },
        evolution: {
          title: '现代生物进化理论：突变选择与物种形成闭环',
          cards: [
            { h: '原材料（不定向）', p1: '基因突变 + 基因重组 + 染色体变异', p2: '细菌等原核生物无染色体变异与基因重组', c: '#0e7490' },
            { h: '自然选择（定向）', p1: '直接作用于表型，决定进化方向', p2: '实质：种群基因频率定向改变', c: '#15803d' },
            { h: '隔离（必要条件）', p1: '地理隔离阻断基因交流 → 各自分化', p2: '生殖隔离形成 = 新物种诞生标志', c: '#dc2626' },
          ],
          footer: '防雷：物种形成不一定都要先经地理隔离（如多倍体植物一步形成生殖隔离）；协同进化涵盖物种间及生物与无机环境。',
        },
        bio_lab: {
          title: '四川生物实验设计铁律：变量控制 + 假手术/减法/加法闭环',
          cards: [
            { h: '单一变量 + 等量对照', p1: '自变量唯一且可观测', p2: '无关变量（温度/pH/体积/生理状态）等量且适宜', c: '#15803d' },
            { h: '空白 / 自身 / 假手术', p1: '手术切除设“假手术组”排除创伤干扰', p2: '酶/液滴实验设失活/死体空白组消物理误差', c: '#0e7490' },
            { h: '因果长句采分句式', p1: '因变量变化先答实验条件改变', p2: '按“因为…所以…导致…”逐环扣教材黑体词', c: '#b45309' },
          ],
          footer: '“减法”验证缺失表型，“加法”回补恢复正常，两者构成体内生理因果证明的完整闭环。',
        },
      };
      const cfg = configs[kind] ?? configs.bio_lab!;
      return (
        <DiagramStage maxWidthClass="max-w-[740px]">
          <svg viewBox="0 0 640 215" className="w-full h-auto">
            <rect x="0" y="0" width="640" height="215" rx="10" fill="#ffffff" />
            <text x="20" y="28" fill="#15803d" fontSize="12" fontWeight="700">{cfg.title}</text>
            {cfg.cards.map((card, i) => (
              <g key={card.h}>
                <rect x={20 + i * 204} y="44" width="192" height="106" rx="8" fill="#f8fafc" stroke={card.c} strokeWidth="1.5" />
                <text x={116 + i * 204} y="68" textAnchor="middle" fill={card.c} fontSize="11" fontWeight="700">
                  <SciSvgText text={card.h} />
                </text>
                <text x={116 + i * 204} y="96" textAnchor="middle" fill="#334155" fontSize="10">
                  <SciSvgText text={card.p1} />
                </text>
                <text x={116 + i * 204} y="122" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="600">
                  <SciSvgText text={card.p2} />
                </text>
              </g>
            ))}
            <rect x="20" y="164" width="600" height="36" rx="7" fill="#f0fdf4" stroke="#86efac" />
            <text x="320" y="186" textAnchor="middle" fill="#065f46" fontSize="10.5" fontWeight="600">
              <SciSvgText text={cfg.footer} />
            </text>
          </svg>
        </DiagramStage>
      );
    }
  }
};
