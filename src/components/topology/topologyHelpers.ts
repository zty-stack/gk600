import * as d3 from 'd3';
import {
  CHAINS,
  CHAP_TO_LESSON,
  CROSS_LINKS,
  LESSONS,
  LESSON_MAP,
  SICHUAN_DRILLS,
  SUBJECTS,
  computeLessonMastery,
  getLessonChapters,
  type LessonMasteryInfo,
} from '../../data/curriculum';
import {
  DeepAtomNode,
  DeepBranchNode,
  getLessonDeepBranches,
} from '../../data/deepTopology';
import { type LoadedExamBank } from '../../data/examBank';
import { MASTERY_750_DEPENDENCY_SPECS, MASTERY_750_LESSON_IDS } from '../../data/mastery750';
import {
  CrossLink,
  Lesson,
  RealExamPaper,
  SubjectKey,
  WorkbenchState,
} from '../../types/workbench';
import { truncateSciLabel } from '../../utils/sciText';

export type TreeScope = 'all' | SubjectKey;
export type TopologyDepth = 1 | 2 | 3;
export type MasteryFilter = 'all' | 'mastered' | 'in_progress' | 'weak' | 'unstarted';
export type EdgeKind = 'hub' | 'causal' | 'cross' | 'sub' | 'dep';
export type SimNodeKind = 'subject' | 'lesson' | 'branch' | 'atom';

export interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  kind: SimNodeKind;
  subjectKey: SubjectKey;
  label: string;
  subLabel: string;
  lesson?: Lesson;
  branch?: DeepBranchNode;
  atom?: DeepAtomNode;
  targetX: number;
  targetY: number;
  w: number;
  h: number;
}

export interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  id: string;
  kind: EdgeKind;
  sourceId: string;
  targetId: string;
  why: string;
  crossLink?: CrossLink;
  supportStrength?: number;
  supportTier?: '核心基石' | '主干支撑' | '方法迁移';
}

export interface HoveredNodeInfo {
  id: string;
  kind: 'lesson' | 'atom';
  title: string;
  subjectName: string;
  relevancePct: number;
  realCount: number;
  drillCount: number;
  yearsLabel: string;
  practicedCount: number;
  correctCount: number;
  accuracyPct: number | null;
  depthPct: number;
  heatLabel: string;
  isMastered: boolean;
  x: number;
  y: number;
  placeBelow: boolean;
}

export interface LessonHeatInfo {
  practicedCount: number;
  correctCount: number;
  wrongCount: number;
  totalBankCount: number;
  accuracyPct: number | null;
  depthScore: number;
  depthPct: number;
  fillColor: string;
  borderColor: string;
  heatBarColor: string;
  heatLabel: string;
  isWeakHeat: boolean;
}

export interface SubjectHeatInfo {
  avgDepth: number;
  depthPct: number;
  practicedCount: number;
  correctCount: number;
  accuracyPct: number | null;
}

export const HUB_W = 182;
export const HUB_H = 54;
export const LESSON_W = 228;
export const LESSON_H = 58;
export const BRANCH_W = 224;
export const BRANCH_H = 54;
export const ATOM_W = 220;
export const ATOM_H = 50;

export function summarizeConceptLine(raw: string, maxLen = 17): string {
  const cleaned = raw
    .replace(/\*\*/g, '')
    .replace(/【[^】]+】/g, '')
    .replace(/(?<![A-Za-z_^])[（(][^）)]{0,14}[）)]/g, '')
    .trim();
  const afterColon = cleaned.includes('：') ? cleaned.split('：').slice(1).join('：').trim() : cleaned;
  const candidate = afterColon.length >= 6 ? afterColon : cleaned;
  const firstClause = (candidate.split(/[。；;！!]/)[0] ?? '').trim();
  if (!firstClause) return '';
  return truncateSciLabel(firstClause, maxLen);
}

export function mixHex(hexA: string, hexB: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const parse = (h: string) => {
    const clean = h.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [r1 = 0, g1 = 0, b1 = 0] = parse(hexA);
  const [r2 = 0, g2 = 0, b2 = 0] = parse(hexB);
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return `#${toHex(r1 + (r2 - r1) * k)}${toHex(g1 + (g2 - g1) * k)}${toHex(b1 + (b2 - b1) * k)}`;
}

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

const SECTOR_CENTERS: Record<SubjectKey, { x: number; y: number }> = {
  chinese: { x: -530, y: -285 },
  math: { x: 0, y: -305 },
  english: { x: 530, y: -285 },
  phy: { x: -530, y: 285 },
  chem: { x: 0, y: 305 },
  bio: { x: 530, y: 285 },
};

export function computeEdgeCurve(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  kind: EdgeKind,
  idxSeed: number,
  preferRiverFlow = false
): { d: string; mx: number; my: number } {
  const rsx = round1(sx);
  const rsy = round1(sy);
  const rtx = round1(tx);
  const rty = round1(ty);
  const dx = rtx - rsx;
  const dy = rty - rsy;
  const dist = Math.hypot(dx, dy) || 1;
  if (kind === 'dep') {
    const nx = -dy / dist;
    const ny = dx / dist;
    const baseDir = dx >= 0 ? -1 : 1;
    const spread = ((idxSeed % 3) - 1) * 14;
    const bend = Math.min(138, Math.max(44, dist * 0.27)) + spread;
    const cx = round1((rsx + rtx) / 2 + nx * bend * baseDir);
    const cy = round1((rsy + rty) / 2 + ny * bend * baseDir);
    const mx = round1(0.25 * rsx + 0.5 * cx + 0.25 * rtx);
    const my = round1(0.25 * rsy + 0.5 * cy + 0.25 * rty);
    return {
      d: `M${rsx},${rsy}Q${cx},${cy} ${rtx},${rty}`,
      mx,
      my,
    };
  }
  if (preferRiverFlow && kind !== 'cross' && dx > 24) {
    const cOff = round1(Math.min(130, Math.max(40, dx * 0.48)));
    const mx = round1((rsx + rtx) / 2);
    const my = round1((rsy + rty) / 2);
    return {
      d: `M${rsx},${rsy}C${round1(rsx + cOff)},${rsy} ${round1(rtx - cOff)},${rty} ${rtx},${rty}`,
      mx,
      my,
    };
  }
  if (kind === 'hub' || kind === 'sub') {
    const cx = round1((rsx + rtx) / 2);
    const cy = round1((rsy + rty) / 2);
    return { d: `M${rsx},${rsy}L${rtx},${rty}`, mx: cx, my: cy };
  }
  const nx = -dy / dist;
  const ny = dx / dist;
  const sign = idxSeed % 2 === 0 ? 1 : -1;
  const bend =
    kind === 'cross'
      ? Math.min(115, Math.max(42, dist * 0.2))
      : Math.min(48, Math.max(18, dist * 0.14));
  const cx = round1((rsx + rtx) / 2 + nx * bend * sign);
  const cy = round1((rsy + rty) / 2 + ny * bend * sign);
  const mx = round1(0.25 * rsx + 0.5 * cx + 0.25 * rtx);
  const my = round1(0.25 * rsy + 0.5 * cy + 0.25 * rty);
  return {
    d: `M${rsx},${rsy}Q${cx},${cy} ${rtx},${rty}`,
    mx,
    my,
  };
}

interface CurriculumDepSpec {
  from: string;
  to: string;
  strength: number;
  why: string;
}

const SICHUAN_DEPENDENCY_SPECS: CurriculumDepSpec[] = [
  { from: 'p1', to: 'p2', strength: 0.96, why: '加速度定义与图像变化率是一切牛顿动力学列式的起点' },
  { from: 'p2', to: 'p4', strength: 0.94, why: '动能定理与机械能守恒直接由牛顿第二定律对位移积分导出' },
  { from: 'p2', to: 'p5', strength: 0.91, why: '动量定理与动量守恒直接由牛顿第二、三定律联立推得' },
  { from: 'p3', to: 'p6', strength: 0.87, why: '天体环绕、变轨与宇宙速度全部建立在匀速圆周向心力模型之上' },
  { from: 'p3', to: 'phy10', strength: 0.89, why: '洛伦兹力偏转半径与周期公式直接复用圆周运动分解方程' },
  { from: 'p4', to: 'phy8', strength: 0.9, why: '静电场电势能变化与电场力做功本质是功能关系在保守场中的延续' },
  { from: 'phy8', to: 'phy9', strength: 0.83, why: '电势差与非静电力做功直接过渡到闭合电路欧姆定律与焦耳热' },
  { from: 'phy9', to: 'phy11', strength: 0.88, why: '电磁感应双棒/线框问题高度依赖等效电源与闭合电路功率分配' },
  { from: 'phy10', to: 'phy11', strength: 0.91, why: '磁通量变化与安培力阻尼是四川电磁感应压轴计算的核心机理' },
  { from: 'phy11', to: 'phy12', strength: 0.84, why: '正弦交流电与变压器原理是法拉第电磁感应定律的周期特例' },
  { from: 'p1', to: 'phy17', strength: 0.78, why: '打点纸带逐差法与图像斜率截距贯穿四川高考力学实验' },
  { from: 'phy9', to: 'phy17', strength: 0.86, why: '伏安法内外接、分压限流与测电源内阻全部源自恒定电流电路' },
  { from: 'p4', to: 'phy13', strength: 0.63, why: '热力学第一定律本质上是做功与热传递口径下的能量守恒' },
  { from: 'p3', to: 'phy14', strength: 0.72, why: '简谐振动的相位与回复力可由匀速圆周运动一维投影直观建立' },
  { from: 'ch1', to: 'c2', strength: 0.84, why: '强弱电解质与物质分类直接决定离子方程式的拆写规则' },
  { from: 'ch2', to: 'ch10', strength: 0.92, why: '物质的量浓度、三大守恒与滴定换算支撑水溶液平衡全部定量计算' },
  { from: 'ch2', to: 'ch13', strength: 0.85, why: '溶液配制、气体摩尔体积与定量实验误差分析依赖物质的量核心换算' },
  { from: 'c1', to: 'ch11', strength: 0.96, why: '四川高频原电池与电解池本质就是氧化还原反应在空间两极的分离' },
  { from: 'c1', to: 'ch5', strength: 0.83, why: '铁、铝、铜及其化合物价态转化全由得失电子守恒规律统领' },
  { from: 'c1', to: 'ch6', strength: 0.82, why: '氯、硫、氮非金属价类二维图以氧化还原升降价为推理骨架' },
  { from: 'c2', to: 'ch10', strength: 0.9, why: '弱电解质电离与盐类水解是在离子反应基础上建立的定量平衡' },
  { from: 'c3', to: 'c4', strength: 0.88, why: '焓变与活化能决定速率快慢及温度变化对化学平衡的影响方向' },
  { from: 'c4', to: 'ch10', strength: 0.91, why: 'Ka、Kh、Ksp 三大常数均为化学平衡常数 K 在水溶液中的具体应用' },
  { from: 'ch5', to: 'ch14', strength: 0.89, why: '四川工业流程压轴题的酸浸、氧化除杂高度依赖常见金属离子性质' },
  { from: 'ch10', to: 'ch14', strength: 0.87, why: '调 pH 除杂阈值与沉淀转化计算是四川化工流程大题高频采分点' },
  { from: 'ch15', to: 'ch7', strength: 0.93, why: '核外电子排布与轨道半满/全满规则直接决定电离能及周期律反常' },
  { from: 'ch15', to: 'ch16', strength: 0.86, why: '价电子数决定中心原子杂化方式与 VSEPR 空间构型判断' },
  { from: 'ch16', to: 'ch17', strength: 0.84, why: '化学键键能与分子间氢键层级直接决定不同晶体熔沸点高低' },
  { from: 'ch12', to: 'ch18', strength: 0.92, why: '碳骨架与官能团电子效应统领卤代烃、醇、醛、羧酸与酯的转化链' },
  { from: 'ch18', to: 'ch19', strength: 0.94, why: '四川有机推断合成路线全靠官能团互变与碳链增长/缩短衔接' },
  { from: 'bi18', to: 'bi1', strength: 0.76, why: '原核与真核细胞框架统领生命系统元素及生物大分子分布' },
  { from: 'bi1', to: 'b1', strength: 0.88, why: '磷脂与蛋白质分子性质直接决定生物膜流动性与细胞器分工协作' },
  { from: 'b1', to: 'bi3', strength: 0.91, why: '生物膜选择透过性与通道/载体蛋白结构决定被动及主动跨膜运输' },
  { from: 'bi4', to: 'b2', strength: 0.95, why: '细胞呼吸与光合作用全部过程依靠酶促分步催化与 ATP 能量耦合' },
  { from: 'bi7', to: 'bi8', strength: 0.96, why: '减数分裂同源染色体分离与自由组合直接给出孟德尔遗传定律细胞学基础' },
  { from: 'bi9', to: 'bi8', strength: 0.87, why: '等位基因结构差异与转录翻译表达揭示遗传系谱表型规律' },
  { from: 'bi9', to: 'bi10', strength: 0.89, why: 'DNA 碱基替换增删与染色体畸变是可遗传变异与进化的分子源头' },
  { from: 'b3', to: 'bi11', strength: 0.92, why: '内环境稳态负反馈思想贯穿神经—体液调节长句因果作答' },
  { from: 'b3', to: 'bi12', strength: 0.84, why: '免疫应答与抗原清除机制共同维持内环境稳态' },
  { from: 'bi9', to: 'bi15', strength: 0.9, why: 'PCR 扩增与基因工程载体构建直接建立在 DNA 复制及碱基互补配对之上' },
  { from: 'bi4', to: 'bi16', strength: 0.82, why: '酶活性探究中的单一变量控制与对照原则直接迁移至实验设计压轴题' },
  { from: 'ma1', to: 'ma2', strength: 0.93, why: '集合语言与二次/基本不等式是研究函数定义域、值域与单调性的底层工具' },
  { from: 'ma2', to: 'ma3', strength: 0.98, why: '新课标 II 卷导数压轴核心是用单调性、零点与切线深度剖析函数性质' },
  { from: 'ma2', to: 'ma4', strength: 0.81, why: '函数周期性、奇偶性与换元思想直接迁移至三角恒等与图像模型' },
  { from: 'ma4', to: 'ma5', strength: 0.79, why: '三角函数恒等变换与正余弦定理和平面向量夹角投影互为工具' },
  { from: 'ma5', to: 'ma7', strength: 0.91, why: '平面向量基底思想升维为空间向量法，稳解新高考立体几何二面角' },
  { from: 'ma5', to: 'ma8', strength: 0.86, why: '向量数量积与共线坐标化是解析几何圆锥曲线条件翻译的高频利器' },
  { from: 'ma1', to: 'ma6', strength: 0.78, why: '不等式放缩技巧是数列求和与证明压轴步骤的关键桥梁' },
  { from: 'ma10', to: 'ma9', strength: 0.94, why: '排列组合与二项式计数直接支撑古典概型、随机变量分布列计算' },
  { from: 'cn1', to: 'cn7', strength: 0.84, why: '信息类文本的严密论证链条可直接迁移为考场议论文分论点结构' },
  { from: 'cn6', to: 'cn7', strength: 0.76, why: '语用句式衔接与修辞锤炼直接提升议论文语言表现力' },
  { from: 'cn3', to: 'cn4', strength: 0.79, why: '文言实虚词积累与典故理解显著提升古代诗歌意象与情感判读准确率' },
  { from: 'cn5', to: 'cn3', strength: 0.74, why: '高频古诗文默写语感与句式结构反哺文言文断句与直译' },
  { from: 'en1', to: 'en2', strength: 0.94, why: '高频核心词与熟词生义覆盖度直接决定新课标阅读理解准确率' },
  { from: 'en1', to: 'en4', strength: 0.88, why: '动词与形容词近义辨析网是完形填空语篇复现破题的底座' },
  { from: 'en5', to: 'en2', strength: 0.82, why: '长难句非谓语与从句拆分能力确保阅读推理题不因句法误判失分' },
  { from: 'en5', to: 'en6', strength: 0.87, why: '高级句型与倒装/定语从句直接决定应用文表达档次分' },
  { from: 'en2', to: 'en3', strength: 0.85, why: '阅读段落主旨与指代衔接抓手直接复用至七选五解题' },
  { from: 'en6', to: 'en7', strength: 0.8, why: '应用文地道衔接词与情绪动作描写句式可直接迁移至读后续写' },
  ...MASTERY_750_DEPENDENCY_SPECS,
];

function classifySupportTier(strength: number): '核心基石' | '主干支撑' | '方法迁移' {
  if (strength >= 0.88) return '核心基石';
  if (strength >= 0.72) return '主干支撑';
  return '方法迁移';
}

export function buildGraphData(
  scope: TreeScope,
  depth: TopologyDepth,
  collapsedSubjects: Record<string, boolean>,
  expandedLessonIds: Record<string, boolean>,
  expandedBranchIds: Record<string, boolean>,
  isCompactViewport: boolean,
  showDependencies: boolean
): { nodes: SimNode[]; links: SimLink[] } {
  const nodes: SimNode[] = [];
  const links: SimLink[] = [];
  const nodeIds = new Set<string>();

  const activeSubjects: SubjectKey[] =
    scope === 'all' ? CHAINS.map((c) => c.id) : [scope];
  const spreadScale = isCompactViewport ? 0.88 : 1;

  activeSubjects.forEach((sk) => {
    const ls = LESSONS.filter((l) => l.chain === sk).sort(
      (a, b) => Number(a.no) - Number(b.no)
    );
    const center =
      scope === 'all'
        ? { x: SECTOR_CENTERS[sk].x * spreadScale, y: SECTOR_CENTERS[sk].y * spreadScale }
        : { x: 0, y: 0 };
    const isCollapsed = scope === 'all' && !!collapsedSubjects[sk];

    const hubId = `hub:${sk}`;
    nodes.push({
      id: hubId,
      kind: 'subject',
      subjectKey: sk,
      label: SUBJECTS[sk].name,
      subLabel: `${ls.length} 讲`,
      targetX: scope === 'all' ? center.x : -460 * spreadScale,
      targetY: scope === 'all' ? center.y : 0,
      x: scope === 'all' ? center.x : -460 * spreadScale,
      y: scope === 'all' ? center.y : 0,
      w: HUB_W,
      h: HUB_H,
    });
    nodeIds.add(hubId);

    if (isCollapsed) return;

    const depthById: Record<string, number> = {};
    ls.forEach((l) => {
      depthById[l.id] = 0;
    });
    for (let pass = 0; pass < ls.length; pass++) {
      ls.forEach((l) => {
        l.links.forEach((lk) => {
          const tgt = LESSON_MAP[lk.id];
          if (tgt && tgt.chain === sk && Number(l.no) < Number(tgt.no)) {
            depthById[tgt.id] = Math.max(depthById[tgt.id] || 0, (depthById[l.id] || 0) + 1);
          }
        });
      });
    }

    const byDepth: Record<number, Lesson[]> = {};
    ls.forEach((l) => {
      const d = depthById[l.id] || 0;
      if (!byDepth[d]) byDepth[d] = [];
      byDepth[d].push(l);
    });

    const hasExpandedAtoms = depth === 3 || Object.values(expandedBranchIds).some(Boolean);
    const xStepFactor = depth >= 2 ? (hasExpandedAtoms ? 1.6 : 1.3) : 1.06;
    const maxD = Math.max(1, ...Object.keys(byDepth).map(Number));

    ls.forEach((l) => {
      const lDepth = depthById[l.id] || 0;
      const peers = byDepth[lDepth] || [l];
      const peerIdx = peers.indexOf(l);

      let tx: number;
      let ty: number;
      if (scope === 'all') {
        const colSpan = 260 * spreadScale;
        tx = center.x - colSpan * 0.42 + (lDepth / maxD) * colSpan;
        const rowH = Math.min(72, Math.max(58, 250 / Math.max(1, peers.length)));
        ty = center.y + (peerIdx - (peers.length - 1) / 2) * rowH * spreadScale;
      } else {
        const xSpread = Math.min(295, (860 * xStepFactor) / Math.max(1, maxD));
        tx = (-255 + lDepth * xSpread) * spreadScale;
        const rowH = depth >= 2 ? (hasExpandedAtoms ? 144 : 112) : 88;
        ty = (peerIdx - (peers.length - 1) / 2) * rowH;
      }

      nodes.push({
        id: l.id,
        kind: 'lesson',
        subjectKey: l.chain,
        label: l.short || l.title,
        subLabel: MASTERY_750_LESSON_IDS.has(l.id) ? `第 ${l.no} 讲 · 压轴进阶` : `第 ${l.no} 讲`,
        lesson: l,
        targetX: tx,
        targetY: ty,
        x: tx,
        y: ty,
        w: LESSON_W,
        h: LESSON_H,
      });
      nodeIds.add(l.id);

      const hasSameSubjParent = ls.some(
        (cand) =>
          cand.id !== l.id &&
          Number(cand.no) < Number(l.no) &&
          cand.links.some((lk) => lk.id === l.id)
      );
      if (!hasSameSubjParent) {
        links.push({
          id: `hub:${sk}->${l.id}`,
          kind: 'hub',
          source: hubId,
          target: l.id,
          sourceId: hubId,
          targetId: l.id,
          why: `${SUBJECTS[sk].name}体系主干入口：第 ${l.no} 讲「${l.title}」`,
        });
      }

      const showBranches = depth >= 2 || !!expandedLessonIds[l.id];
      if (showBranches) {
        const branches = getLessonDeepBranches(l);
        branches.forEach((br, bi) => {
          const bAngle =
            scope === 'all'
              ? Math.atan2(ty - center.y, tx - center.x) + (bi - (branches.length - 1) / 2) * 0.44
              : (bi - (branches.length - 1) / 2) * 0.52;
          const bDist = 176 * spreadScale;
          const bx = tx + Math.cos(bAngle) * bDist;
          const by = ty + Math.sin(bAngle) * bDist;

          nodes.push({
            id: br.id,
            kind: 'branch',
            subjectKey: l.chain,
            label: br.label,
            subLabel: `${br.textbookRef.pages} · ${br.atoms.length}式`,
            lesson: l,
            branch: br,
            targetX: bx,
            targetY: by,
            x: bx,
            y: by,
            w: BRANCH_W,
            h: BRANCH_H,
          });
          nodeIds.add(br.id);

          links.push({
            id: `sub:${l.id}->${br.id}`,
            kind: 'sub',
            source: l.id,
            target: br.id,
            sourceId: l.id,
            targetId: br.id,
            why: `「${l.short || l.title}」二级原子知识点：${br.label}（${br.textbookRef.book} ${br.textbookRef.pages}）`,
          });

          const showAtoms =
            depth === 3 ||
            !!expandedBranchIds[br.id] ||
            (expandedLessonIds[l.id] && expandedBranchIds[br.id] !== false);
          if (showAtoms) {
            const visibleAtoms =
              scope === 'all' && !expandedBranchIds[br.id]
                ? br.atoms.slice(0, 5)
                : br.atoms;
            visibleAtoms.forEach((atom, ai) => {
              const aAngle =
                bAngle + (ai - (visibleAtoms.length - 1) / 2) * (scope === 'all' ? 0.34 : 0.28);
              const aDist = (146 + Math.floor(ai / 5) * 32) * spreadScale;
              const ax = bx + Math.cos(aAngle) * aDist;
              const ay = by + Math.sin(aAngle) * aDist;

              nodes.push({
                id: atom.id,
                kind: 'atom',
                subjectKey: l.chain,
                label: atom.label,
                subLabel: `${atom.textbookRef.pages} · ${atom.visualPlaceholder.equationGlyph}`,
                lesson: l,
                branch: br,
                atom,
                targetX: ax,
                targetY: ay,
                x: ax,
                y: ay,
                w: ATOM_W,
                h: ATOM_H,
              });
              nodeIds.add(atom.id);

              links.push({
                id: `sub:${br.id}->${atom.id}`,
                kind: 'sub',
                source: br.id,
                target: atom.id,
                sourceId: br.id,
                targetId: atom.id,
                why: `${br.label} → 三级应用公式点：${atom.formula}（${atom.textbookRef.book} ${atom.textbookRef.pages}）`,
              });
            });
          }
        });
      }
    });
  });

  if (showDependencies) {
    const depPairMap = new Map<string, { from: string; to: string; strength: number; why: string }>();

    SICHUAN_DEPENDENCY_SPECS.forEach((spec) => {
      if (!nodeIds.has(spec.from) || !nodeIds.has(spec.to)) return;
      depPairMap.set(`${spec.from}->${spec.to}`, spec);
    });

    LESSONS.forEach((l) => {
      if (!nodeIds.has(l.id)) return;
      l.links.forEach((lk) => {
        if (!nodeIds.has(lk.id) || lk.id === l.id) return;
        const tgt = LESSON_MAP[lk.id];
        if (!tgt) return;
        const key = `${l.id}->${lk.id}`;
        const revKey = `${lk.id}->${l.id}`;
        if (depPairMap.has(key) || depPairMap.has(revKey)) return;
        if (l.chain === tgt.chain && Number(l.no) > Number(tgt.no)) return;
        const srcW = getLessonChapters(l.id).reduce((s, c) => s + c.chapter.w, 0);
        const tgtW = getLessonChapters(tgt.id).reduce((s, c) => s + c.chapter.w, 0);
        const computedStrength = Math.max(
          0.46,
          Math.min(0.86, Number((0.52 + (srcW + tgtW) / 140 + (l.chain === tgt.chain ? 0.08 : -0.06)).toFixed(2)))
        );
        depPairMap.set(key, {
          from: l.id,
          to: lk.id,
          strength: computedStrength,
          why: lk.why,
        });
      });
    });

    depPairMap.forEach((dep) => {
      links.push({
        id: `dep:${dep.from}->${dep.to}`,
        kind: 'dep',
        source: dep.from,
        target: dep.to,
        sourceId: dep.from,
        targetId: dep.to,
        why: dep.why,
        supportStrength: dep.strength,
        supportTier: classifySupportTier(dep.strength),
      });
    });
  } else {
    const seenCausal = new Set<string>();
    LESSONS.forEach((l) => {
      if (!nodeIds.has(l.id)) return;
      l.links.forEach((lk) => {
        if (!nodeIds.has(lk.id) || lk.id === l.id) return;
        const edgeId = `causal:${l.id}->${lk.id}`;
        if (seenCausal.has(edgeId)) return;
        seenCausal.add(edgeId);
        links.push({
          id: edgeId,
          kind: 'causal',
          source: l.id,
          target: lk.id,
          sourceId: l.id,
          targetId: lk.id,
          why: lk.why,
        });
      });
    });
  }

  CROSS_LINKS.forEach((cl) => {
    if (!nodeIds.has(cl.from) || !nodeIds.has(cl.to)) return;
    links.push({
      id: `cross:${cl.id}`,
      kind: 'cross',
      source: cl.from,
      target: cl.to,
      sourceId: cl.from,
      targetId: cl.to,
      why: `${cl.concept}：${cl.principle}`,
      crossLink: cl,
      supportStrength: showDependencies ? 0.58 : undefined,
      supportTier: showDependencies ? '方法迁移' : undefined,
    });
  });

  return { nodes, links };
}

export function computeTopologyHeat(
  state: WorkbenchState,
  masteryMap: Record<string, LessonMasteryInfo>,
  bank: LoadedExamBank | null
): {
  lessonHeatMap: Record<string, LessonHeatInfo>;
  subjectHeatMap: Record<SubjectKey, SubjectHeatInfo>;
  drillSummary: { totalPracticed: number; totalCorrect: number; accuracyPct: number | null };
} {
  type AccBucket = {
    practicedCount: number;
    correctCount: number;
    wrongCount: number;
    totalBankCount: number;
  };
  const buckets: Record<string, AccBucket> = {};
  LESSONS.forEach((l) => {
    buckets[l.id] = { practicedCount: 0, correctCount: 0, wrongCount: 0, totalBankCount: 0 };
  });

  const checkCorrect = (ans: string | number | number[], picked: number | number[]) =>
    Array.isArray(ans)
      ? Array.isArray(picked) &&
        picked.length === ans.length &&
        picked.every((v, idx) => v === ans[idx])
      : typeof ans === 'number' && picked === ans;

  SICHUAN_DRILLS.forEach((d) => {
    const lid = d.lessonId || (d.chapId ? CHAP_TO_LESSON[d.chapId] : undefined);
    if (!lid || !buckets[lid]) return;
    buckets[lid].totalBankCount += 1;
    const rec = state.drill[d.id];
    if (rec) {
      buckets[lid].practicedCount += 1;
      if (rec.ok) buckets[lid].correctCount += 1;
      else buckets[lid].wrongCount += 1;
    }
  });

  if (bank) {
    Object.values(bank.realExams).forEach((paper: RealExamPaper) => {
      paper.items.forEach((it) => {
        if (it.type === 'open') return;
        if (!bank.isOfficialOrSupplementItem(it, String(paper.year))) return;
        const lid = it.lesson || (it.chapId ? CHAP_TO_LESSON[it.chapId] : undefined);
        if (!lid || !buckets[lid]) return;
        buckets[lid].totalBankCount += 1;
        const rec = state.real[it.id];
        if (rec !== undefined) {
          buckets[lid].practicedCount += 1;
          if (checkCorrect(it.a, rec)) buckets[lid].correctCount += 1;
          else buckets[lid].wrongCount += 1;
        }
      });
    });

    Object.values(bank.municipalMocks).forEach((paper) => {
      paper.items.forEach((it) => {
        if (it.type === 'open') return;
        const lid = it.lesson || (it.chapId ? CHAP_TO_LESSON[it.chapId] : undefined);
        if (!lid || !buckets[lid]) return;
        buckets[lid].totalBankCount += 1;
        const rec = state.real[it.id];
        if (rec !== undefined) {
          buckets[lid].practicedCount += 1;
          if (checkCorrect(it.a, rec)) buckets[lid].correctCount += 1;
          else buckets[lid].wrongCount += 1;
        }
      });
    });
  }

  const lessonHeat: Record<string, LessonHeatInfo> = {};
  const subjAgg: Record<
    SubjectKey,
    { depthSum: number; count: number; practicedCount: number; correctCount: number }
  > = {
    chinese: { depthSum: 0, count: 0, practicedCount: 0, correctCount: 0 },
    math: { depthSum: 0, count: 0, practicedCount: 0, correctCount: 0 },
    english: { depthSum: 0, count: 0, practicedCount: 0, correctCount: 0 },
    phy: { depthSum: 0, count: 0, practicedCount: 0, correctCount: 0 },
    chem: { depthSum: 0, count: 0, practicedCount: 0, correctCount: 0 },
    bio: { depthSum: 0, count: 0, practicedCount: 0, correctCount: 0 },
  };

  let totalPracticed = 0;
  let totalCorrect = 0;

  LESSONS.forEach((l) => {
    const b = buckets[l.id];
    const m = masteryMap[l.id];
    if (!b || !m) return;
    const accuracyPct =
      b.practicedCount > 0 ? Math.round((b.correctCount / b.practicedCount) * 100) : null;
    const coverageRatio =
      b.totalBankCount > 0 ? Math.min(1, b.practicedCount / Math.min(b.totalBankCount, 4)) : 0;
    const chapterDepth = m.chapterMasteryPct !== null ? m.chapterMasteryPct / 100 : 0;
    const doneBoost = m.done ? 0.14 : 0;
    const wrongPenalty = Math.min(0.32, m.unmasteredWrongs * 0.08 + b.wrongCount * 0.07);

    let rawDepth = 0;
    if (b.practicedCount > 0) {
      rawDepth =
        0.16 +
        (b.correctCount / b.practicedCount) * 0.48 +
        coverageRatio * 0.24 +
        chapterDepth * 0.16 +
        doneBoost -
        wrongPenalty;
    } else if (
      m.done ||
      chapterDepth > 0 ||
      m.quizDone > 0 ||
      m.unmasteredWrongs > 0
    ) {
      rawDepth =
        (m.done ? 0.44 : 0) +
        chapterDepth * 0.34 +
        (m.quizDone > 0 ? (m.quizCorrect / m.quizDone) * 0.24 : 0) -
        wrongPenalty * 0.7;
    }

    const depthScore = Math.max(0, Math.min(1, rawDepth));
    const depthPct = Math.round(depthScore * 100);
    const isWeakHeat =
      m.status === 'weak' ||
      (b.practicedCount > 0 && ((accuracyPct !== null && accuracyPct < 55) || b.wrongCount > b.correctCount));

    let fillColor: string;
    let borderColor: string;
    let heatBarColor: string;
    let heatLabel: string;

    if (depthScore < 0.04 && !isWeakHeat) {
      fillColor = '#ffffff';
      borderColor = '#cbd5e1';
      heatBarColor = '#cbd5e1';
      heatLabel = '未实练';
    } else if (isWeakHeat) {
      const alertIntensity = Math.min(1, 0.35 + (b.wrongCount + m.unmasteredWrongs) * 0.22);
      fillColor = mixHex('#fff5f5', '#fee2e2', alertIntensity);
      borderColor = mixHex('#f87171', '#dc2626', alertIntensity);
      heatBarColor = '#dc2626';
      heatLabel = '错题高热';
    } else if (depthScore < 0.65) {
      const t = (depthScore - 0.04) / 0.61;
      fillColor = mixHex('#fefce8', '#e0f2fe', t);
      borderColor = mixHex('#eab308', '#0284c7', t);
      heatBarColor = mixHex('#f59e0b', '#0284c7', t);
      heatLabel = '升温推进';
    } else {
      const t = (depthScore - 0.65) / 0.35;
      fillColor = mixHex('#e0f2fe', '#bbf7d0', t);
      borderColor = mixHex('#0284c7', '#047857', t);
      heatBarColor = mixHex('#0284c7', '#059669', t);
      heatLabel = depthScore >= 0.85 ? '深度精通' : '稳步掌握';
    }

    lessonHeat[l.id] = {
      practicedCount: b.practicedCount,
      correctCount: b.correctCount,
      wrongCount: b.wrongCount,
      totalBankCount: b.totalBankCount,
      accuracyPct,
      depthScore,
      depthPct,
      fillColor,
      borderColor,
      heatBarColor,
      heatLabel,
      isWeakHeat,
    };

    subjAgg[l.chain].depthSum += depthScore;
    subjAgg[l.chain].count += 1;
    subjAgg[l.chain].practicedCount += b.practicedCount;
    subjAgg[l.chain].correctCount += b.correctCount;
    totalPracticed += b.practicedCount;
    totalCorrect += b.correctCount;
  });

  const subjHeat: Record<SubjectKey, SubjectHeatInfo> = {
    chinese: { avgDepth: 0, depthPct: 0, practicedCount: 0, correctCount: 0, accuracyPct: null },
    math: { avgDepth: 0, depthPct: 0, practicedCount: 0, correctCount: 0, accuracyPct: null },
    english: { avgDepth: 0, depthPct: 0, practicedCount: 0, correctCount: 0, accuracyPct: null },
    phy: { avgDepth: 0, depthPct: 0, practicedCount: 0, correctCount: 0, accuracyPct: null },
    chem: { avgDepth: 0, depthPct: 0, practicedCount: 0, correctCount: 0, accuracyPct: null },
    bio: { avgDepth: 0, depthPct: 0, practicedCount: 0, correctCount: 0, accuracyPct: null },
  };

  (Object.keys(subjAgg) as SubjectKey[]).forEach((sk) => {
    const a = subjAgg[sk];
    const avgDepth = a.count > 0 ? a.depthSum / a.count : 0;
    subjHeat[sk] = {
      avgDepth,
      depthPct: Math.round(avgDepth * 100),
      practicedCount: a.practicedCount,
      correctCount: a.correctCount,
      accuracyPct: a.practicedCount > 0 ? Math.round((a.correctCount / a.practicedCount) * 100) : null,
    };
  });

  return {
    lessonHeatMap: lessonHeat,
    subjectHeatMap: subjHeat,
    drillSummary: {
      totalPracticed,
      totalCorrect,
      accuracyPct: totalPracticed > 0 ? Math.round((totalCorrect / totalPracticed) * 100) : null,
    },
  };
}

export function computeExamRelevance(
  connCache: Record<string, { allRealItems: { year: number }[]; drills: unknown[] }>
): Record<string, { relevancePct: number; realCount: number; drillCount: number; yearsLabel: string }> {
  const maxExamBySubj: Record<SubjectKey, number> = {
    chinese: 1,
    math: 1,
    english: 1,
    phy: 1,
    chem: 1,
    bio: 1,
  };
  LESSONS.forEach((l) => {
    const c = connCache[l.id];
    const cnt = (c?.allRealItems.length || 0) + (c?.drills.length || 0);
    if (cnt > maxExamBySubj[l.chain]) maxExamBySubj[l.chain] = cnt;
  });

  const map: Record<
    string,
    { relevancePct: number; realCount: number; drillCount: number; yearsLabel: string }
  > = {};

  LESSONS.forEach((l) => {
    const c = connCache[l.id];
    const realCount = c?.allRealItems.length || 0;
    const drillCount = c?.drills.length || 0;
    const totalHits = realCount + drillCount;
    const yearSet = new Set<number>((c?.allRealItems || []).map((x) => x.year));
    const branches = getLessonDeepBranches(l);
    const branchYears = new Set<number>();
    branches.forEach((b) =>
      b.atoms.forEach((a) =>
        a.highFreqExams.linkedYears.forEach((yr) => {
          const parsedYear = Number(String(yr).match(/\d{4}/)?.[0]);
          if (Number.isFinite(parsedYear) && parsedYear > 0) branchYears.add(parsedYear);
        })
      )
    );
    const combinedYears = new Set<number>([...yearSet, ...branchYears]);
    const chaps = getLessonChapters(l.id);
    const maxW = chaps.reduce((mx, ch) => Math.max(mx, ch.chapter.w), 0);

    const hitScore = (totalHits / Math.max(1, maxExamBySubj[l.chain])) * 54;
    const yearScore = Math.min(1, combinedYears.size / 6) * 28;
    const weightScore = Math.min(1, maxW / 20) * 16;
    const rawPct =
      totalHits > 0
        ? Math.round(28 + hitScore * 0.8 + yearScore * 0.75 + weightScore * 0.5)
        : Math.round(yearScore * 0.9 + weightScore * 1.4);
    const relevancePct = Math.max(18, Math.min(99, rawPct));
    const yearsSorted = Array.from(combinedYears).sort((a, b) => b - a);
    const yearsLabel =
      yearsSorted.length > 0
        ? `覆盖 ${yearsSorted.slice(0, 3).join('/')} 等 ${yearsSorted.length} 年`
        : '教材核心母题映射';

    map[l.id] = { relevancePct, realCount, drillCount, yearsLabel };
  });

  return map;
}

export function buildMasteryMap(state: WorkbenchState): Record<string, LessonMasteryInfo> {
  const map: Record<string, LessonMasteryInfo> = {};
  LESSONS.forEach((l) => {
    map[l.id] = computeLessonMastery(l.id, state);
  });
  return map;
}
