import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as d3 from 'd3';
import { SciSvgText, SciText, truncateSciLabel } from '../utils/sciText';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  GitBranch,
  Layers,
  Link2,
  Maximize2,
  Minimize2,
  Minus,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Search,
  Target,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CHAINS,
  CHAP_TO_LESSON,
  CROSS_LINKS,
  LESSONS,
  LESSON_MAP,
  LESSON_VISUAL_MAP,
  MASTERY_STYLE_META,
  REAL_EXAMS,
  SICHUAN_DRILLS,
  SUBJECTS,
  SUBJECT_BG,
  SUBJECT_INK,
  computeLessonMastery,
  getLessonChapters,
  getLessonConnections,
  mergeRealExamsWithInjected,
} from '../data/curriculum';
import { MASTERY_750_DEPENDENCY_SPECS, MASTERY_750_LESSON_IDS } from '../data/mastery750';
import { MUNICIPAL_MOCKS } from '../data/municipalMocks';
import {
  DeepAtomNode,
  DeepBranchNode,
  SecondaryAtomNode,
  TertiaryFormulaNode,
  getLessonDeepBranches,
  getSubjectTopologyStats,
} from '../data/deepTopology';
import { getDistilledLessonMethod } from '../data/eliteSchoolResources';
import { getLessonDeepGuide } from '../data/lessonEnrichment';
import {
  CrossLink,
  Lesson,
  RealExamItem,
  SichuanDrillItem,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { LessonVisual } from './InteractiveVisuals';
import {
  ATOM_KIND_META,
  DiagramInnerPaths,
  LESSON_TO_DIAGRAM_KIND,
  LeafVisualPlaceholderCard,
  LessonDiagramThumb,
  MicroSlotBadge,
} from './SubjectDiagrams';

interface KnowledgeTopologyTreeProps {
  state: WorkbenchState;
  initialLessonId?: string | null;
  onSelectLesson: (id: string) => void;
  onToggleLessonDone: (id: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onAnswerDrill?: (item: SichuanDrillItem, pickedIdx: number) => void;
  onAnswerRealMcq?: (item: RealExamItem, year: number, picked: number | number[]) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onOpenSyllabus?: (subj: SubjectKey) => void;
  onScopeChange?: (scope: 'all' | SubjectKey) => void;
  onActiveSubjectChange?: (subj: SubjectKey) => void;
}

type TreeScope = 'all' | SubjectKey;
type TopologyDepth = 1 | 2 | 3;
type MasteryFilter = 'all' | 'mastered' | 'in_progress' | 'weak' | 'unstarted';
type EdgeKind = 'hub' | 'causal' | 'cross' | 'sub' | 'dep';
type SimNodeKind = 'subject' | 'lesson' | 'branch' | 'atom';

interface SimNode extends d3.SimulationNodeDatum {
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

interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  id: string;
  kind: EdgeKind;
  sourceId: string;
  targetId: string;
  why: string;
  crossLink?: CrossLink;
  supportStrength?: number;
  supportTier?: '核心基石' | '主干支撑' | '方法迁移';
}

interface HoveredNodeInfo {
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

const HUB_W = 182;
const HUB_H = 54;
const LESSON_W = 228;
const LESSON_H = 58;
const BRANCH_W = 224;
const BRANCH_H = 54;
const ATOM_W = 220;
const ATOM_H = 50;

function summarizeConceptLine(raw: string, maxLen = 17): string {
  const cleaned = raw
    .replace(/\*\*/g, '')
    .replace(/【[^】]+】/g, '')
    .replace(/(?<![A-Za-z_^])[（(][^）)]{0,14}[）)]/g, '')
    .trim();
  const afterColon = cleaned.includes('：') ? cleaned.split('：').slice(1).join('：').trim() : cleaned;
  const candidate = afterColon.length >= 6 ? afterColon : cleaned;
  const firstClause = candidate.split(/[。；;！!]/)[0].trim();
  if (!firstClause) return '';
  return truncateSciLabel(firstClause, maxLen);
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const parse = (h: string) => {
    const clean = h.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return `#${toHex(r1 + (r2 - r1) * k)}${toHex(g1 + (g2 - g1) * k)}${toHex(b1 + (b2 - b1) * k)}`;
}

const SECTOR_CENTERS: Record<SubjectKey, { x: number; y: number }> = {
  chinese: { x: -530, y: -285 },
  math: { x: 0, y: -305 },
  english: { x: 530, y: -285 },
  phy: { x: -530, y: 285 },
  chem: { x: 0, y: 305 },
  bio: { x: 530, y: 285 },
};

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function computeEdgeCurve(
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
  // 物理：运动学/牛顿定律 → 功能/动量 → 电磁场与实验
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
  // 化学：计量/氧化还原/离子/平衡/结构 → 电化学/流程/有机合成
  { from: 'ch1', to: 'c2', strength: 0.84, why: '强弱电解质与物质分类直接决定离子方程式的拆写规则' },
  { from: 'ch2', to: 'ch10', strength: 0.92, why: '物质的量浓度、三大守恒与滴定换算支撑水溶液平衡全部定量计算' },
  { from: 'ch2', to: 'ch13', strength: 0.85, why: '溶液配制、气体摩尔体积与定量实验误差分析依赖物质的量核心换算' },
  { from: 'c1', to: 'ch11', strength: 0.96, why: '四川必考原电池与电解池本质就是氧化还原反应在空间两极的分离' },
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
  // 生物：细胞结构/酶/分裂 → 运输/代谢/遗传/稳态/生物工程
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
  // 数学：集合不等式/函数/三角/向量/计数 → 导数/立几/解几/概率
  { from: 'ma1', to: 'ma2', strength: 0.93, why: '集合语言与二次/基本不等式是研究函数定义域、值域与单调性的底层工具' },
  { from: 'ma2', to: 'ma3', strength: 0.98, why: '新课标 II 卷导数压轴核心是用单调性、零点与切线深度剖析函数性质' },
  { from: 'ma2', to: 'ma4', strength: 0.81, why: '函数周期性、奇偶性与换元思想直接迁移至三角恒等与图像模型' },
  { from: 'ma4', to: 'ma5', strength: 0.79, why: '三角函数恒等变换与正余弦定理和平面向量夹角投影互为工具' },
  { from: 'ma5', to: 'ma7', strength: 0.91, why: '平面向量基底思想升维为空间向量法，稳解新高考立体几何二面角' },
  { from: 'ma5', to: 'ma8', strength: 0.86, why: '向量数量积与共线坐标化是解析几何圆锥曲线条件翻译的高频利器' },
  { from: 'ma1', to: 'ma6', strength: 0.78, why: '不等式放缩技巧是数列求和与证明压轴步骤的关键桥梁' },
  { from: 'ma10', to: 'ma9', strength: 0.94, why: '排列组合与二项式计数直接支撑古典概型、随机变量分布列计算' },
  // 语文与英语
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

function buildGraphData(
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

    // Compute causal depth inside subject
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
        subLabel: MASTERY_750_LESSON_IDS.has(l.id) ? `第 ${l.no} 讲 · 750进阶` : `第 ${l.no} 讲`,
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

      // Layer 2: 二级原子知识点 (when depth >= 2 OR this specific lesson is expanded)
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

          // Layer 3: 三级应用公式点 (when depth === 3 OR branch explicitly expanded)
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

  // Add causal links OR directional Sichuan Gaokao foundational dependency arcs between visible lessons
  if (showDependencies) {
    const depPairMap = new Map<string, { from: string; to: string; strength: number; why: string }>();

    SICHUAN_DEPENDENCY_SPECS.forEach((spec) => {
      if (!nodeIds.has(spec.from) || !nodeIds.has(spec.to)) return;
      depPairMap.set(`${spec.from}->${spec.to}`, spec);
    });

    // Include any forward lesson links not yet covered by SICHUAN_DEPENDENCY_SPECS
    LESSONS.forEach((l) => {
      if (!nodeIds.has(l.id)) return;
      l.links.forEach((lk) => {
        if (!nodeIds.has(lk.id) || lk.id === l.id) return;
        const tgt = LESSON_MAP[lk.id];
        if (!tgt) return;
        const key = `${l.id}->${lk.id}`;
        const revKey = `${lk.id}->${l.id}`;
        if (depPairMap.has(key) || depPairMap.has(revKey)) return;
        // Prefer foundational forward order within same subject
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

  // Add cross-subject isomorphism bridges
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

interface TopologyHoverCardHandle {
  show: (info: HoveredNodeInfo) => void;
  hide: (id?: string) => void;
}

const TopologyHoverCard = React.memo(
  React.forwardRef<TopologyHoverCardHandle, { maxWidthRef: React.MutableRefObject<number> }>(
    ({ maxWidthRef }, ref) => {
      const [info, setInfo] = useState<HoveredNodeInfo | null>(null);

      useImperativeHandle(
        ref,
        () => ({
          show: (next) => setInfo(next),
          hide: (id) =>
            setInfo((prev) => {
              if (!prev) return null;
              if (id && prev.id !== id) return prev;
              return null;
            }),
        }),
        []
      );

      if (!info) return null;
      const maxWidth = maxWidthRef.current || 720;

      const clampedX = Math.round(Math.max(132, Math.min(maxWidth - 132, info.x)));
      const clampedY = Math.round(info.y);

      return (
        <div
          role="status"
          aria-live="polite"
          style={{
            left: 0,
            top: 0,
            willChange: 'transform',
            transform: info.placeBelow
              ? `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, 0)`
              : `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -100%)`,
          }}
          className="pointer-events-none absolute z-30 w-64 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-xs"
        >
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span
              className={`font-semibold ${
                info.isMastered
                  ? 'text-emerald-700'
                  : info.heatLabel === '错题高热'
                  ? 'text-red-700'
                  : 'text-sky-700'
              }`}
            >
              {info.heatLabel} · {info.subjectName}
            </span>
            <span className="font-mono-num font-bold text-blue-900">
              {info.isMastered ? `真题关联 ${info.relevancePct}%` : `掌握深度 ${info.depthPct}%`}
            </span>
          </div>
          <div className="mt-1 text-xs font-bold text-slate-900 truncate">{info.title}</div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${
                info.heatLabel === '错题高热'
                  ? 'bg-red-600'
                  : info.isMastered
                  ? 'bg-emerald-600'
                  : 'bg-blue-900'
              }`}
              style={{
                width: `${info.isMastered ? info.relevancePct : info.depthPct}%`,
              }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-600 font-mono-num truncate">
            {info.practicedCount > 0
              ? `实练对 ${info.correctCount}/${info.practicedCount} 题 (${info.accuracyPct}%) · 深度 ${info.depthPct}%`
              : info.kind === 'lesson'
              ? `真题 ${info.realCount} 道 · 特训 ${info.drillCount} 道 · ${info.yearsLabel}`
              : `${info.yearsLabel} · 关联 ${info.realCount} 个考年`}
          </div>
        </div>
      );
    }
  )
);

export const KnowledgeTopologyTree: React.FC<KnowledgeTopologyTreeProps> = React.memo(({
  state,
  initialLessonId,
  onSelectLesson,
  onToggleLessonDone,
  onTogglePoint,
  onAnswerDrill,
  onAnswerRealMcq,
  onOpenRealExam,
  onOpenSyllabus,
  onScopeChange,
  onActiveSubjectChange,
}) => {
  const [scope, setScope] = useState<TreeScope>('all');
  const [depth, setDepth] = useState<TopologyDepth>(1);
  const [masteryFilter, setMasteryFilter] = useState<MasteryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedSubjects, setCollapsedSubjects] = useState<Record<string, boolean>>({});
  const [expandedLessonIds, setExpandedLessonIds] = useState<Record<string, boolean>>(() => {
    const initId = initialLessonId && LESSON_MAP[initialLessonId] ? initialLessonId : 'p1';
    return { [initId]: true };
  });
  const [expandedBranchIds, setExpandedBranchIds] = useState<Record<string, boolean>>({});
  const [pinOnDrag, setPinOnDrag] = useState(false);
  const [showDependencies, setShowDependencies] = useState(false);

  const [inspectorTab, setInspectorTab] = useState<'overview' | 'atoms' | 'links'>('overview');
  const [expandedExamKey, setExpandedExamKey] = useState<string | null>(null);
  const [blindExamInInspector, setBlindExamInInspector] = useState(false);
  const [multiDraft, setMultiDraft] = useState<Record<string, number[]>>({});

  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<SecondaryAtomNode | null>(null);
  const [selectedAtom, setSelectedAtom] = useState<TertiaryFormulaNode | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [inspectorBranchFilterId, setInspectorBranchFilterId] = useState<string | null>(null);
  const [showAllInspectorExams, setShowAllInspectorExams] = useState(false);
  const hoverCardRef = useRef<TopologyHoverCardHandle | null>(null);

  // Container responsive measurement via ResizeObserver (with 160ms debounce)
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const inspectorRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 720,
    height: 540,
  });
  const containerSizeRef = useRef(containerSize);
  containerSizeRef.current = containerSize;
  const containerWidthRef = useRef(containerSize.width);
  containerWidthRef.current = containerSize.width;

  const subjectStats = useMemo(() => getSubjectTopologyStats(), []);

  // Mastery map for all lessons (narrow dependencies so unrelated timer/tab state does not trigger recompute)
  const masteryMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof computeLessonMastery>> = {};
    LESSONS.forEach((l) => {
      map[l.id] = computeLessonMastery(l.id, state);
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state.lessons,
    state.quiz,
    state.drill,
    state.real,
    state.injectedExams,
    state.wrongs,
    state.recallScores,
    state.pts,
  ]);

  const masteryCounts = useMemo(() => {
    const counts = { mastered: 0, in_progress: 0, weak: 0, unstarted: 0 };
    LESSONS.forEach((l) => {
      counts[masteryMap[l.id].status] += 1;
    });
    return counts;
  }, [masteryMap]);

  // Dynamic thermal mapping derived from RealDrillView practice logs (drills + national exams + municipal mocks)
  const { lessonHeatMap, subjectHeatMap, drillSummary } = useMemo(() => {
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

    // 1. Sichuan Drills (state.drill)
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

    // 2. National / Sichuan Real Exams + Injected Exams (state.real)
    const mergedExams = mergeRealExamsWithInjected(REAL_EXAMS, state.injectedExams);
    Object.values(mergedExams).forEach((paper) => {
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

    // 3. Municipal Mock Exams (state.real)
    Object.values(MUNICIPAL_MOCKS).forEach((paper) => {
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

    const lessonHeat: Record<
      string,
      {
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
    > = {};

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

      let fillColor = '#ffffff';
      let borderColor = '#cbd5e1';
      let heatBarColor = '#cbd5e1';
      let heatLabel = '未实练';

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

    const subjHeat: Record<
      SubjectKey,
      { avgDepth: number; depthPct: number; practicedCount: number; correctCount: number; accuracyPct: number | null }
    > = {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.drill, state.real, state.injectedExams, masteryMap]);

  const connCache = useMemo(() => {
    const map: Record<string, ReturnType<typeof getLessonConnections>> = {};
    LESSONS.forEach((l) => {
      map[l.id] = getLessonConnections(l.id, state.injectedExams);
    });
    return map;
  }, [state.injectedExams]);

  const lessonBranchStatsMap = useMemo(() => {
    const map: Record<string, { branchCount: number; atomTotal: number }> = {};
    LESSONS.forEach((l) => {
      const brs = getLessonDeepBranches(l);
      map[l.id] = {
        branchCount: brs.length,
        atomTotal: brs.reduce((acc, b) => acc + b.atoms.length, 0),
      };
    });
    return map;
  }, []);

  // Real exam relevance percentage per lesson (grounded in 2017-2026 real exams, Sichuan drills & chapter weights)
  const examRelevanceMap = useMemo(() => {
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
      const rawPct = totalHits > 0 ? Math.round(28 + hitScore * 0.8 + yearScore * 0.75 + weightScore * 0.5) : Math.round(yearScore * 0.9 + weightScore * 1.4);
      const relevancePct = Math.max(18, Math.min(99, rawPct));
      const yearsSorted = Array.from(combinedYears).sort((a, b) => b - a);
      const yearsLabel =
        yearsSorted.length > 0
          ? `覆盖 ${yearsSorted.slice(0, 3).join('/')} 等 ${yearsSorted.length} 年`
          : '教材核心母题映射';

      map[l.id] = { relevancePct, realCount, drillCount, yearsLabel };
    });

    return map;
  }, [connCache]);

  const defaultSelectedId = useMemo(() => {
    if (initialLessonId && LESSON_MAP[initialLessonId]) return initialLessonId;
    const activeWeak = LESSONS.find((l) => masteryMap[l.id]?.status === 'weak');
    if (activeWeak) return activeWeak.id;
    const activeProg = LESSONS.find((l) => masteryMap[l.id]?.status === 'in_progress');
    if (activeProg) return activeProg.id;
    return LESSONS[0]?.id || 'p1';
  }, [initialLessonId, masteryMap]);

  const [selectedLessonId, setSelectedLessonId] = useState<string>(defaultSelectedId);

  useEffect(() => {
    if (initialLessonId && LESSON_MAP[initialLessonId]) {
      setSelectedLessonId(initialLessonId);
      setExpandedLessonIds((prev) => ({ ...prev, [initialLessonId]: true }));
      setSelectedEdgeId(null);
      setSelectedAtom(null);
    }
  }, [initialLessonId]);

  // Intuitive 1-line "一语破本质" summary per lesson for immediate cognitive clarity on nodes
  const lessonIntuitionMap = useMemo(() => {
    const map: Record<string, string> = {};
    LESSONS.forEach((l) => {
      const guide = getLessonDeepGuide(l.id, l.chain);
      const raw = guide.firstPrinciple || l.nail || l.sub;
      map[l.id] = summarizeConceptLine(raw, 17);
    });
    return map;
  }, []);

  const selectedLesson = LESSON_MAP[selectedLessonId] || LESSONS[0];
  const selectedMastery = masteryMap[selectedLesson.id];
  const selectedConns = connCache[selectedLesson.id];
  const selectedDeepGuide = useMemo(
    () => getLessonDeepGuide(selectedLesson.id, selectedLesson.chain),
    [selectedLesson.id, selectedLesson.chain]
  );
  const selectedBranches = useMemo(
    () => getLessonDeepBranches(selectedLesson),
    [selectedLesson]
  );
  const selectedChapters = useMemo(
    () => getLessonChapters(selectedLesson.id),
    [selectedLesson.id]
  );

  useEffect(() => {
    setInspectorBranchFilterId(null);
    setShowAllInspectorExams(false);
    onActiveSubjectChange?.(selectedLesson.chain);
  }, [selectedLesson.id, selectedLesson.chain, onActiveSubjectChange]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const isCompactViewport = containerSize.width < 640;

  // Build physics graph
  const graphData = useMemo(
    () =>
      buildGraphData(
        scope,
        depth,
        collapsedSubjects,
        expandedLessonIds,
        expandedBranchIds,
        isCompactViewport,
        showDependencies
      ),
    [scope, depth, collapsedSubjects, expandedLessonIds, expandedBranchIds, isCompactViewport, showDependencies]
  );

  const linkById = useMemo(() => {
    const m: Record<string, SimLink> = {};
    graphData.links.forEach((l) => {
      m[l.id] = l;
    });
    return m;
  }, [graphData]);

  // Unified depth map (0..1) and weak-alert set for every rendered node so edges modulate brightness/weight dynamically
  const { nodeDepthMap, weakNodeIds } = useMemo(() => {
    const depths: Record<string, number> = {};
    const weaks = new Set<string>();
    graphData.nodes.forEach((n) => {
      if (n.kind === 'subject') {
        depths[n.id] = subjectHeatMap[n.subjectKey]?.avgDepth ?? 0;
      } else if (n.kind === 'lesson' && n.lesson) {
        const lh = lessonHeatMap[n.lesson.id];
        depths[n.id] = lh?.depthScore ?? 0;
        if (lh?.isWeakHeat) weaks.add(n.id);
      } else if (n.kind === 'branch' && n.branch) {
        const lh = lessonHeatMap[n.branch.lessonId];
        depths[n.id] = lh?.depthScore ?? 0;
        if (lh?.isWeakHeat) weaks.add(n.id);
      } else if (n.kind === 'atom' && n.atom) {
        const lh = lessonHeatMap[n.atom.lessonId];
        const ptVal =
          n.atom.chapId !== undefined && n.atom.ptIdx !== undefined
            ? state.pts[`${n.atom.chapId}:${n.atom.ptIdx}`] || 0
            : 0;
        const ptDepth = ptVal === 2 ? 1 : ptVal === 1 ? 0.52 : 0;
        depths[n.id] = ptVal > 0 ? Math.max(ptDepth, (lh?.depthScore ?? 0) * 0.85) : (lh?.depthScore ?? 0) * 0.72;
        if (lh?.isWeakHeat) weaks.add(n.id);
      }
    });
    return { nodeDepthMap: depths, weakNodeIds: weaks };
  }, [graphData.nodes, lessonHeatMap, subjectHeatMap, state.pts]);

  const selectedEdge = selectedEdgeId ? linkById[selectedEdgeId] || null : null;

  // Search / filter matching
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFilterActive = masteryFilter !== 'all' || normalizedQuery.length > 0;

  const doesLessonMatch = useCallback(
    (l: Lesson) => {
      const m = masteryMap[l.id];
      if (masteryFilter !== 'all' && m.status !== masteryFilter) return false;
      if (normalizedQuery) {
        const branchesText = getLessonDeepBranches(l)
          .map(
            (b) =>
              `${b.label} ${b.textbookRef.book} ${b.textbookRef.pages} ${b.atoms
                .map(
                  (a) =>
                    `${a.label} ${a.formula} ${a.applicationRule} ${a.textbookRef.pages} ${a.visualPlaceholder.slotTag} ${a.highFreqExams.examTags.join(' ')} ${a.highFreqExams.sichuanFocus} ${a.highFreqExams.linkedYears.join(' ')}`
                )
                .join(' ')}`
          )
          .join(' ');
        const hay = `${l.no} ${l.title} ${l.short || ''} ${l.sub} ${SUBJECTS[l.chain].name} ${branchesText}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    },
    [masteryFilter, masteryMap, normalizedQuery]
  );

  const matchedLessons = useMemo(
    () =>
      LESSONS.filter(
        (l) => (scope === 'all' || l.chain === scope) && doesLessonMatch(l)
      ),
    [scope, doesLessonMatch]
  );

  // Incident nodes & edges for active highlight (covers clicked node, child sub-knowledge points, and dependency links)
  const highlightSets = useMemo(() => {
    const activeNodes = new Set<string>();
    const activeEdges = new Set<string>();
    const edgeRelationByNode: Record<string, 'incoming' | 'outgoing' | 'cross' | 'edge-end'> = {};

    if (selectedEdge) {
      activeNodes.add(selectedEdge.sourceId);
      activeNodes.add(selectedEdge.targetId);
      activeEdges.add(selectedEdge.id);
      edgeRelationByNode[selectedEdge.sourceId] = 'edge-end';
      edgeRelationByNode[selectedEdge.targetId] = 'edge-end';
      return { activeNodes, activeEdges, edgeRelationByNode };
    }

    activeNodes.add(selectedLesson.id);
    const activeLessonBranches = new Set<string>(
      getLessonDeepBranches(selectedLesson).map((b) => b.id)
    );
    if (selectedBranch) {
      activeNodes.add(selectedBranch.id);
    }
    if (selectedAtom) {
      activeNodes.add(selectedAtom.branchId);
      activeNodes.add(selectedAtom.id);
    }

    graphData.links.forEach((lk) => {
      const touchesLesson = lk.sourceId === selectedLesson.id || lk.targetId === selectedLesson.id;
      const touchesBranch =
        lk.kind === 'sub' &&
        (activeLessonBranches.has(lk.sourceId) || activeLessonBranches.has(lk.targetId));
      const touchesSelectedBranch =
        selectedBranch &&
        (lk.sourceId === selectedBranch.id || lk.targetId === selectedBranch.id);
      const touchesSelectedAtom =
        selectedAtom &&
        (lk.sourceId === selectedAtom.branchId || lk.targetId === selectedAtom.id);

      if (touchesLesson) {
        activeEdges.add(lk.id);
        const peer = lk.sourceId === selectedLesson.id ? lk.targetId : lk.sourceId;
        activeNodes.add(peer);
        if (lk.kind === 'cross') {
          edgeRelationByNode[peer] = 'cross';
        } else if (lk.kind === 'causal' || lk.kind === 'dep') {
          edgeRelationByNode[peer] = lk.targetId === selectedLesson.id ? 'incoming' : 'outgoing';
        }
      } else if (touchesBranch || touchesSelectedBranch || touchesSelectedAtom) {
        activeEdges.add(lk.id);
        activeNodes.add(lk.sourceId);
        activeNodes.add(lk.targetId);
      }
    });

    return { activeNodes, activeEdges, edgeRelationByNode };
  }, [selectedEdge, selectedLesson, selectedBranch, selectedAtom, graphData.links]);

  // Refs for D3 zoom & physics simulation
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gpuStageRef = useRef<HTMLDivElement | null>(null);
  const zoomLayerRef = useRef<SVGGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<HTMLDivElement, unknown> | null>(null);
  const simulationRef = useRef<d3.Simulation<SimNode, SimLink> | null>(null);
  const simNodesRef = useRef<SimNode[]>([]);
  const simLinksMapRef = useRef<Map<string, SimLink>>(new Map());
  const nodePosCacheRef = useRef<Map<string, { x: number; y: number; vx: number; vy: number }>>(new Map());
  const lastLayoutSignatureRef = useRef<string>('');
  const pendingFocusClusterRef = useRef<{ primaryId: string; childIds: string[] } | null>(null);
  const focusedNodeIdRef = useRef<string | null>(selectedLesson.id);
  focusedNodeIdRef.current = selectedAtom?.id || selectedBranch?.id || selectedLesson.id;
  const pinOnDragRef = useRef(pinOnDrag);
  pinOnDragRef.current = pinOnDrag;
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapTsRef = useRef<number>(0);
  const isDraggingNodeRef = useRef(false);
  const isZoomGestureRef = useRef(false);
  const hoverRafRef = useRef<number | null>(null);
  const depthRef = useRef(depth);
  depthRef.current = depth;
  const expandedLessonIdsRef = useRef(expandedLessonIds);
  expandedLessonIdsRef.current = expandedLessonIds;
  const expandedBranchIdsRef = useRef(expandedBranchIds);
  expandedBranchIdsRef.current = expandedBranchIds;

  const cancelHoverPreview = useCallback((id?: string) => {
    if (hoverRafRef.current !== null) {
      window.cancelAnimationFrame(hoverRafRef.current);
      hoverRafRef.current = null;
    }
    hoverCardRef.current?.hide(id);
  }, []);

  const scheduleHoverPreview = useCallback(
    (
      targetEl: SVGGElement,
      buildInfo: (relX: number, topY: number, bottomY: number) => HoveredNodeInfo
    ) => {
      if (isDraggingNodeRef.current || isZoomGestureRef.current) return;
      if (hoverRafRef.current !== null) {
        window.cancelAnimationFrame(hoverRafRef.current);
      }
      hoverRafRef.current = window.requestAnimationFrame(() => {
        hoverRafRef.current = null;
        if (isDraggingNodeRef.current || isZoomGestureRef.current) return;
        const stageEl = stageContainerRef.current;
        if (!stageEl || !targetEl.isConnected) return;
        const stageRect = stageEl.getBoundingClientRect();
        const nodeRect = targetEl.getBoundingClientRect();
        const relX = nodeRect.left + nodeRect.width / 2 - stageRect.left;
        const topY = nodeRect.top - stageRect.top;
        const bottomY = nodeRect.bottom - stageRect.top;
        hoverCardRef.current?.show(buildInfo(relX, topY, bottomY));
      });
    },
    []
  );

  // Guard against onPointerUp + onClick double-firing on a single tap/click
  const shouldHandleTap = useCallback((fromPointerUp: boolean) => {
    const now = performance.now();
    if (fromPointerUp) {
      lastTapTsRef.current = now;
      return true;
    }
    return now - lastTapTsRef.current > 350;
  }, []);

  // Cached direct DOM references & dirty-check attributes for allocation-light 60fps tick updates
  const cachedVisEdgesRef = useRef<
    {
      el: SVGPathElement;
      link: SimLink;
      idx: number;
      lastSx: number;
      lastSy: number;
      lastTx: number;
      lastTy: number;
      lastD: string;
      lastMx: number;
      lastMy: number;
    }[]
  >([]);
  const cachedHitEdgesRef = useRef<{ el: SVGPathElement; link: SimLink; idx: number; lastD: string }[]>([]);
  const cachedFlowEdgesRef = useRef<{ el: SVGPathElement; link: SimLink; idx: number; lastD: string }[]>([]);
  const cachedTagEdgesRef = useRef<{ el: SVGTextElement; link: SimLink; idx: number; lastX: string; lastY: string }[]>([]);
  const cachedNodesRef = useRef<{ el: SVGGElement; node: SimNode; lastTransform: string }[]>([]);
  const simLinksIndexMapRef = useRef<Map<string, { link: SimLink; idx: number }>>(new Map());
  const scopeRef = useRef<TreeScope>(scope);
  scopeRef.current = scope;
  const rafTickRef = useRef<number | null>(null);
  const zoomRafRef = useRef<number | null>(null);
  const zoomTransformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
  const committedTransformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
  const zoomPctSpanRef = useRef<HTMLSpanElement | null>(null);
  const lastMeasuredWidthRef = useRef<number>(0);

  // Sync cached SVG element references after graph/highlight DOM updates (runs before paint to avoid any 1-frame flash)
  const syncDomCache = useCallback(() => {
    const layerEl = zoomLayerRef.current;
    if (!layerEl) return;

    const links = simLinksIndexMapRef.current;
    const visEls = layerEl.querySelectorAll<SVGPathElement>('path.sim-edge-vis');
    const hitEls = layerEl.querySelectorAll<SVGPathElement>('path.sim-edge-hit');
    const flowEls = layerEl.querySelectorAll<SVGPathElement>('path.sim-edge-flow');
    const tagEls = layerEl.querySelectorAll<SVGTextElement>('text.sim-edge-tag');
    const nodeEls = layerEl.querySelectorAll<SVGGElement>('g.sim-node-g');

    const visArr: {
      el: SVGPathElement;
      link: SimLink;
      idx: number;
      lastSx: number;
      lastSy: number;
      lastTx: number;
      lastTy: number;
      lastD: string;
      lastMx: number;
      lastMy: number;
    }[] = [];
    for (let i = 0; i < visEls.length; i++) {
      const el = visEls[i];
      const eid = el.getAttribute('data-edge-id');
      const entry = eid ? links.get(eid) : undefined;
      if (entry) {
        visArr.push({
          el,
          link: entry.link,
          idx: entry.idx,
          lastSx: NaN,
          lastSy: NaN,
          lastTx: NaN,
          lastTy: NaN,
          lastD: el.getAttribute('d') || '',
          lastMx: 0,
          lastMy: 0,
        });
      }
    }
    cachedVisEdgesRef.current = visArr;

    const hitArr: { el: SVGPathElement; link: SimLink; idx: number; lastD: string }[] = [];
    for (let i = 0; i < hitEls.length; i++) {
      const el = hitEls[i];
      const eid = el.getAttribute('data-edge-id');
      const entry = eid ? links.get(eid) : undefined;
      if (entry) hitArr.push({ el, link: entry.link, idx: entry.idx, lastD: el.getAttribute('d') || '' });
    }
    cachedHitEdgesRef.current = hitArr;

    const flowArr: { el: SVGPathElement; link: SimLink; idx: number; lastD: string }[] = [];
    for (let i = 0; i < flowEls.length; i++) {
      const el = flowEls[i];
      const eid = el.getAttribute('data-edge-id');
      const entry = eid ? links.get(eid) : undefined;
      if (entry) flowArr.push({ el, link: entry.link, idx: entry.idx, lastD: el.getAttribute('d') || '' });
    }
    cachedFlowEdgesRef.current = flowArr;

    const tagArr: { el: SVGTextElement; link: SimLink; idx: number; lastX: string; lastY: string }[] = [];
    for (let i = 0; i < tagEls.length; i++) {
      const el = tagEls[i];
      const eid = el.getAttribute('data-edge-id');
      const entry = eid ? links.get(eid) : undefined;
      if (entry) {
        tagArr.push({
          el,
          link: entry.link,
          idx: entry.idx,
          lastX: el.getAttribute('x') || '',
          lastY: el.getAttribute('y') || '',
        });
      }
    }
    cachedTagEdgesRef.current = tagArr;

    const nodeMap = new Map(simNodesRef.current.map((n) => [n.id, n]));
    const nodeArr: { el: SVGGElement; node: SimNode; lastTransform: string }[] = [];
    for (let i = 0; i < nodeEls.length; i++) {
      const el = nodeEls[i];
      const nid = el.getAttribute('data-node-id');
      const node = nid ? nodeMap.get(nid) : undefined;
      if (node) {
        nodeArr.push({
          el,
          node,
          lastTransform: el.getAttribute('transform') || '',
        });
      }
    }
    cachedNodesRef.current = nodeArr;
  }, []);

  // Paint SVG element positions via direct cached DOM refs with dirty-checking to skip unchanged elements
  const paintTick = useCallback(() => {
    const visArr = cachedVisEdgesRef.current;
    const hitArr = cachedHitEdgesRef.current;
    const flowArr = cachedFlowEdgesRef.current;
    const tagArr = cachedTagEdgesRef.current;
    const nodeArr = cachedNodesRef.current;
    if (visArr.length === 0 && nodeArr.length === 0) return;

    const preferRiverFlow = scopeRef.current !== 'all';
    const pathCache = new Map<string, { d: string; mx: number; my: number }>();

    for (let i = 0; i < visArr.length; i++) {
      const entry = visArr[i];
      const { el, link: lk, idx } = entry;
      const s = typeof lk.source === 'object' && lk.source !== null ? (lk.source as SimNode) : null;
      const t = typeof lk.target === 'object' && lk.target !== null ? (lk.target as SimNode) : null;
      if (!s || !t || s.x == null || s.y == null || t.x == null || t.y == null) continue;

      const rsx = round1(s.x);
      const rsy = round1(s.y);
      const rtx = round1(t.x);
      const rty = round1(t.y);

      if (
        entry.lastD !== '' &&
        rsx === entry.lastSx &&
        rsy === entry.lastSy &&
        rtx === entry.lastTx &&
        rty === entry.lastTy
      ) {
        pathCache.set(lk.id, { d: entry.lastD, mx: entry.lastMx, my: entry.lastMy });
        continue;
      }

      entry.lastSx = rsx;
      entry.lastSy = rsy;
      entry.lastTx = rtx;
      entry.lastTy = rty;

      const curve = computeEdgeCurve(s.x, s.y, t.x, t.y, lk.kind, idx, preferRiverFlow);
      entry.lastMx = curve.mx;
      entry.lastMy = curve.my;
      pathCache.set(lk.id, curve);

      if (entry.lastD !== curve.d) {
        entry.lastD = curve.d;
        el.setAttribute('d', curve.d);
      }
    }

    for (let i = 0; i < hitArr.length; i++) {
      const entry = hitArr[i];
      const cached = pathCache.get(entry.link.id);
      if (cached && entry.lastD !== cached.d) {
        entry.lastD = cached.d;
        entry.el.setAttribute('d', cached.d);
      }
    }

    for (let i = 0; i < flowArr.length; i++) {
      const entry = flowArr[i];
      const cached = pathCache.get(entry.link.id);
      if (cached && entry.lastD !== cached.d) {
        entry.lastD = cached.d;
        entry.el.setAttribute('d', cached.d);
      }
    }

    for (let i = 0; i < tagArr.length; i++) {
      const entry = tagArr[i];
      const cached = pathCache.get(entry.link.id);
      if (cached) {
        const nx = String(cached.mx);
        const ny = String(round1(cached.my - 5));
        if (entry.lastX !== nx) {
          entry.lastX = nx;
          entry.el.setAttribute('x', nx);
        }
        if (entry.lastY !== ny) {
          entry.lastY = ny;
          entry.el.setAttribute('y', ny);
        }
      }
    }

    const posCache = nodePosCacheRef.current;
    for (let i = 0; i < nodeArr.length; i++) {
      const entry = nodeArr[i];
      const d = entry.node;
      const cx = d.x ?? d.targetX;
      const cy = d.y ?? d.targetY;
      posCache.set(d.id, {
        x: cx,
        y: cy,
        vx: d.vx ?? 0,
        vy: d.vy ?? 0,
      });
      const x = round1(cx - d.w / 2);
      const y = round1(cy - d.h / 2);
      const nextTransform = `translate(${x},${y})`;
      if (entry.lastTransform !== nextTransform) {
        entry.lastTransform = nextTransform;
        entry.el.setAttribute('transform', nextTransform);
      }
    }
  }, []);

  const schedulePaintTick = useCallback(() => {
    if (rafTickRef.current !== null) return;
    rafTickRef.current = window.requestAnimationFrame(() => {
      rafTickRef.current = null;
      paintTick();
    });
  }, [paintTick]);

  const getGraphBounds = useCallback((nodes: SimNode[]) => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    nodes.forEach((n) => {
      const nx = n.x ?? n.targetX;
      const ny = n.y ?? n.targetY;
      minX = Math.min(minX, nx - n.w / 2);
      maxX = Math.max(maxX, nx + n.w / 2);
      minY = Math.min(minY, ny - n.h / 2);
      maxY = Math.max(maxY, ny + n.h / 2);
    });
    if (!Number.isFinite(minX)) {
      return { minX: -400, maxX: 400, minY: -300, maxY: 300 };
    }
    return { minX, maxX, minY, maxY };
  }, []);

  // Fit entire topology inside current measured container width & height (stable callback identity)
  const fitToView = useCallback(
    (animate = true) => {
      const stageEl = stageContainerRef.current;
      const zoom = zoomBehaviorRef.current;
      const nodes = simNodesRef.current;
      if (!stageEl || !zoom || nodes.length === 0) return;

      const rect = stageEl.getBoundingClientRect();
      const width = rect.width || containerSizeRef.current.width || 360;
      const height = rect.height || containerSizeRef.current.height || 420;

      const { minX, maxX, minY, maxY } = getGraphBounds(nodes);

      // Update touch pan boundary constraints so mobile/Pad users never drag tree offscreen
      const panMargin = Math.max(260, Math.min(width, height) * 0.65);
      zoom
        .extent([
          [0, 0],
          [width, height],
        ])
        .translateExtent([
          [minX - panMargin, minY - panMargin],
          [maxX + panMargin, maxY + panMargin],
        ]);

      const padX = width < 640 ? 22 : 44;
      const padY = width < 640 ? 28 : 44;
      const spanW = Math.max(240, maxX - minX + padX * 2);
      const spanH = Math.max(240, maxY - minY + padY * 2);
      const scale = Math.max(
        0.16,
        Math.min(width < 640 ? 0.92 : 1.05, Math.min((width - 20) / spanW, (height - 20) / spanH))
      );
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      const tx = width / 2 - midX * scale;
      const ty = height / 2 - midY * scale;

      const targetTransform = d3.zoomIdentity.translate(tx, ty).scale(scale);
      const sel = d3.select(stageEl);
      if (animate) {
        sel.interrupt().transition().duration(230).ease(d3.easeCubicOut).call(zoom.transform, targetTransform);
      } else {
        sel.interrupt().call(zoom.transform, targetTransform);
      }
    },
    [getGraphBounds]
  );

  // Smoothly pan & zoom to center a clicked node together with its related child sub-knowledge points
  const focusClusterInView = useCallback((primaryId: string, explicitChildIds: string[] = []) => {
    const stageEl = stageContainerRef.current;
    const zoom = zoomBehaviorRef.current;
    const allNodes = simNodesRef.current;
    if (!stageEl || !zoom || allNodes.length === 0) return;

    const primaryNode = allNodes.find((n) => n.id === primaryId);
    if (!primaryNode) return;

    const targetIds = new Set<string>([primaryId, ...explicitChildIds]);
    if (primaryNode.kind === 'lesson' && primaryNode.lesson) {
      allNodes.forEach((n) => {
        if ((n.kind === 'branch' || n.kind === 'atom') && n.lesson?.id === primaryNode.lesson!.id) {
          targetIds.add(n.id);
        }
      });
    } else if (primaryNode.kind === 'branch' && primaryNode.branch) {
      targetIds.add(primaryNode.branch.lessonId);
      allNodes.forEach((n) => {
        if (n.kind === 'atom' && n.branch?.id === primaryNode.branch!.id) {
          targetIds.add(n.id);
        }
      });
    } else if (primaryNode.kind === 'atom' && primaryNode.atom) {
      targetIds.add(primaryNode.atom.branchId);
      targetIds.add(primaryNode.atom.lessonId);
    }

    const clusterNodes = allNodes.filter((n) => targetIds.has(n.id));
    if (clusterNodes.length === 0) return;

    const rect = stageEl.getBoundingClientRect();
    const width = rect.width || containerSizeRef.current.width || 360;
    const height = rect.height || containerSizeRef.current.height || 420;

    // Expand zoom translate extent to include entire graph bounds so panning never clips
    const fullBounds = getGraphBounds(allNodes);
    const panMargin = Math.max(320, Math.min(width, height) * 0.75);
    zoom
      .extent([
        [0, 0],
        [width, height],
      ])
      .translateExtent([
        [fullBounds.minX - panMargin, fullBounds.minY - panMargin],
        [fullBounds.maxX + panMargin, fullBounds.maxY + panMargin],
      ]);

    const bounds = getGraphBounds(clusterNodes);
    const padX = width < 640 ? 48 : 86;
    const padY = width < 640 ? 52 : 84;
    const spanW = Math.max(280, bounds.maxX - bounds.minX + padX * 2);
    const spanH = Math.max(220, bounds.maxY - bounds.minY + padY * 2);

    const minScale = width < 640 ? 0.52 : 0.62;
    const maxScale = width < 640 ? 0.94 : 1.12;
    const scale = Math.max(
      minScale,
      Math.min(maxScale, Math.min((width - 24) / spanW, (height - 24) / spanH))
    );

    const midX = (bounds.minX + bounds.maxX) / 2;
    const midY = (bounds.minY + bounds.maxY) / 2;
    const tx = width / 2 - midX * scale;
    const ty = height / 2 - midY * scale;

    d3.select(stageEl)
      .interrupt()
      .transition()
      .duration(340)
      .ease(d3.easeCubicOut)
      .call(zoom.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
  }, [getGraphBounds]);

  // Initialize D3 Zoom on stationary stageContainerRef with pure-GPU compositor during active gesture & crisp SVG commit on idle/end
  useEffect(() => {
    const stageEl = stageContainerRef.current;
    const gpuEl = gpuStageRef.current;
    const layerEl = zoomLayerRef.current;
    if (!stageEl || !gpuEl || !layerEl) return;

    let idleCommitTimer: number | undefined;
    let isPointerGestureActive = false;

    const commitSvgTransform = (t: d3.ZoomTransform) => {
      layerEl.setAttribute(
        'transform',
        `translate(${t.x.toFixed(2)},${t.y.toFixed(2)}) scale(${t.k.toFixed(4)})`
      );
      gpuEl.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      committedTransformRef.current = t;
      if (zoomPctSpanRef.current) {
        zoomPctSpanRef.current.textContent = `${Math.round(t.k * 100)}%`;
      }
    };

    const applyGpuDeltaOrRebase = (t: d3.ZoomTransform) => {
      if (zoomPctSpanRef.current) {
        zoomPctSpanRef.current.textContent = `${Math.round(t.k * 100)}%`;
      }
      const c = committedTransformRef.current;
      const rk = t.k / (c.k || 1);
      const dx = t.x - rk * c.x;
      const dy = t.y - rk * c.y;
      const w = containerSizeRef.current.width || 600;
      const h = containerSizeRef.current.height || 450;

      // Stay 100% on GPU compositor during active pan/transition; only rebase mid-stream if zoom ratio diverges drastically
      const wideDeltaOk = isPointerGestureActive
        ? rk >= 0.38 && rk <= 2.6 && Math.abs(dx) <= w * 1.35 && Math.abs(dy) <= h * 1.35
        : rk >= 0.48 && rk <= 2.1 && Math.abs(dx) <= w * 0.9 && Math.abs(dy) <= h * 0.9;

      if (wideDeltaOk) {
        gpuEl.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${rk.toFixed(4)})`;
      } else {
        commitSvgTransform(t);
      }
    };

    const zoom = d3
      .zoom<HTMLDivElement, unknown>()
      .scaleExtent([0.16, 2.8])
      .clickDistance(10)
      .filter((event) => {
        const target = event.target as HTMLElement | null;
        if (target && target.closest('button')) return false;
        return (!event.ctrlKey || event.type === 'wheel') && !event.button;
      })
      .wheelDelta((event: WheelEvent) => {
        const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 240 : 1;
        const step = -(event.deltaY * unit) * 0.0022;
        return Math.max(-0.28, Math.min(0.28, step)) * (event.ctrlKey ? 1.8 : 1);
      })
      .on('start', (event) => {
        window.clearTimeout(idleCommitTimer);
        if (event.sourceEvent) {
          isPointerGestureActive = true;
          isZoomGestureRef.current = true;
        }
        cancelHoverPreview();
      })
      .on('zoom', (event: d3.D3ZoomEvent<HTMLDivElement, unknown>) => {
        zoomTransformRef.current = event.transform;
        if (zoomRafRef.current === null) {
          zoomRafRef.current = window.requestAnimationFrame(() => {
            zoomRafRef.current = null;
            applyGpuDeltaOrRebase(zoomTransformRef.current);
          });
        }
        if (event.sourceEvent?.type === 'wheel') {
          window.clearTimeout(idleCommitTimer);
          idleCommitTimer = window.setTimeout(() => {
            isPointerGestureActive = false;
            isZoomGestureRef.current = false;
            commitSvgTransform(zoomTransformRef.current);
          }, 110);
        }
      })
      .on('end', (event: d3.D3ZoomEvent<HTMLDivElement, unknown>) => {
        window.clearTimeout(idleCommitTimer);
        isPointerGestureActive = false;
        isZoomGestureRef.current = false;
        if (zoomRafRef.current !== null) {
          window.cancelAnimationFrame(zoomRafRef.current);
          zoomRafRef.current = null;
        }
        zoomTransformRef.current = event.transform;
        commitSvgTransform(event.transform);
      });

    zoomBehaviorRef.current = zoom;
    const sel = d3.select(stageEl);
    sel.call(zoom);
    sel.on('dblclick.zoom', null);

    return () => {
      window.clearTimeout(idleCommitTimer);
      isZoomGestureRef.current = false;
      if (zoomRafRef.current !== null) {
        window.cancelAnimationFrame(zoomRafRef.current);
        zoomRafRef.current = null;
      }
      if (hoverRafRef.current !== null) {
        window.cancelAnimationFrame(hoverRafRef.current);
        hoverRafRef.current = null;
      }
      sel.on('.zoom', null);
    };
  }, [cancelHoverPreview]);

  // ResizeObserver with width-threshold check to prevent minor height jitter from refitting active user view
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    let timer: number | undefined;
    const measureAndRefit = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      if (nextW <= 0 || nextH <= 0) return;

      const widthDelta = Math.abs(lastMeasuredWidthRef.current - nextW);
      if (widthDelta >= 24) {
        lastMeasuredWidthRef.current = nextW;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          fitToView(true);
        }, 160);
      }

      setContainerSize((prev) => {
        if (Math.abs(prev.width - nextW) < 4 && Math.abs(prev.height - nextH) < 4) {
          return prev;
        }
        return { width: nextW, height: nextH };
      });
    };

    const initRect = el.getBoundingClientRect();
    if (initRect.width > 0 && initRect.height > 0) {
      const initW = Math.round(initRect.width);
      lastMeasuredWidthRef.current = initW;
      setContainerSize({
        width: initW,
        height: Math.round(initRect.height),
      });
    }

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measureAndRefit);
      ro.observe(el);
    }
    window.addEventListener('orientationchange', measureAndRefit);

    return () => {
      window.clearTimeout(timer);
      ro?.disconnect();
      window.removeEventListener('orientationchange', measureAndRefit);
    };
  }, [fitToView, isFullscreen]);

  // Refit cleanly on fullscreen toggle
  useEffect(() => {
    const t = window.setTimeout(() => {
      fitToView(true);
    }, 120);
    return () => window.clearTimeout(t);
  }, [isFullscreen, fitToView]);

  // Setup / restart D3 Force Simulation before paint whenever graphData changes
  useLayoutEffect(() => {
    const layerEl = zoomLayerRef.current;
    if (!layerEl) return;

    const { nodes, links } = graphData;
    const layoutSignature = `${scope}|${depth}|${showDependencies ? 1 : 0}|${isCompactViewport ? 1 : 0}`;
    const isMajorLayoutChange = lastLayoutSignatureRef.current !== layoutSignature;
    lastLayoutSignatureRef.current = layoutSignature;

    // Preserve node positions during dynamic node-click sub-tree expansions so layout shifts organically via collision
    if (!isMajorLayoutChange && nodePosCacheRef.current.size > 0) {
      const incomingNodeMap = new Map(nodes.map((n) => [n.id, n]));
      nodes.forEach((n, idx) => {
        const cached = nodePosCacheRef.current.get(n.id);
        if (cached) {
          n.x = cached.x;
          n.y = cached.y;
          n.vx = cached.vx * 0.35;
          n.vy = cached.vy * 0.35;
        } else {
          // Spawn new child sub-knowledge points smoothly near their parent node
          const parentId =
            n.kind === 'atom' && n.branch
              ? n.branch.id
              : n.kind === 'branch' && n.lesson
              ? n.lesson.id
              : null;
          const parentPos = parentId ? nodePosCacheRef.current.get(parentId) || incomingNodeMap.get(parentId) : null;
          if (parentPos && parentPos.x != null && parentPos.y != null) {
            const angle = (idx % 7) * 0.88 - 2.6;
            n.x = parentPos.x + Math.cos(angle) * 72;
            n.y = parentPos.y + Math.sin(angle) * 52;
          }
        }
      });
    }

    simNodesRef.current = nodes;
    simLinksMapRef.current = new Map(links.map((l) => [l.id, l]));
    simLinksIndexMapRef.current = new Map(links.map((l, idx) => [l.id, { link: l, idx }]));

    if (simulationRef.current) {
      simulationRef.current.stop();
    }
    if (rafTickRef.current !== null) {
      window.cancelAnimationFrame(rafTickRef.current);
      rafTickRef.current = null;
    }

    const isDenseGraph = nodes.length > 160;
    const isUltraDenseGraph = nodes.length > 300;

    const simulation = d3
      .forceSimulation<SimNode, SimLink>(nodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(links)
          .id((d) => d.id)
          .distance((l) => {
            if (l.kind === 'sub') return 166;
            if (l.kind === 'hub') return 172;
            if (l.kind === 'cross') return 310;
            if (l.kind === 'dep') {
              const s = l.supportStrength ?? 0.65;
              return Math.round(285 - s * 140);
            }
            return 222;
          })
          .strength((l) => {
            if (l.kind === 'sub') return 0.58;
            if (l.kind === 'cross') return showDependencies ? 0.14 : 0.08;
            if (l.kind === 'hub') return 0.4;
            if (l.kind === 'dep') {
              const s = l.supportStrength ?? 0.65;
              return Number((0.12 + Math.pow(s, 1.35) * 0.78).toFixed(3));
            }
            return 0.34;
          })
      )
      .force(
        'charge',
        d3
          .forceManyBody<SimNode>()
          .strength((d) => {
            if (d.kind === 'subject') return -840;
            if (d.kind === 'lesson') return -470;
            if (d.kind === 'branch') return -280;
            return -170;
          })
          .distanceMax(isDenseGraph ? 460 : 640)
      )
      .force(
        'collide',
        d3
          .forceCollide<SimNode>()
          .radius((d) => {
            const baseHalfDiag = Math.hypot(d.w, d.h) * 0.53;
            const isPrimaryFocus = d.id === focusedNodeIdRef.current;
            const pad =
              d.kind === 'subject'
                ? 18
                : isPrimaryFocus
                ? 28
                : d.kind === 'lesson'
                ? 18
                : d.kind === 'branch'
                ? 15
                : 12;
            return Math.round(baseHalfDiag + pad);
          })
          .strength(0.96)
          .iterations(isDenseGraph ? 2 : 3)
      )
      .force(
        'x',
        d3
          .forceX<SimNode>((d) => d.targetX)
          .strength(showDependencies ? (scope === 'all' ? 0.15 : 0.18) : scope === 'all' ? 0.24 : 0.32)
      )
      .force(
        'y',
        d3
          .forceY<SimNode>((d) => d.targetY)
          .strength(showDependencies ? (scope === 'all' ? 0.15 : 0.12) : scope === 'all' ? 0.24 : 0.18)
      )
      .velocityDecay(isDenseGraph ? 0.46 : 0.4)
      .alphaDecay(isDenseGraph ? 0.08 : 0.044)
      .alphaMin(0.015);

    // Pre-tick to settle layouts cleanly so camera focus glides directly to stable positions
    const preTicks = isMajorLayoutChange
      ? isUltraDenseGraph
        ? 84
        : isDenseGraph
        ? 68
        : 58
      : 26;
    for (let i = 0; i < preTicks; i++) {
      simulation.tick();
    }
    if (!isMajorLayoutChange) {
      simulation.alpha(0.24);
    } else if (isDenseGraph) {
      simulation.alpha(isUltraDenseGraph ? 0.05 : 0.12);
    }

    simulationRef.current = simulation;

    const layer = d3.select(layerEl);
    const nodeSelection = layer
      .selectAll<SVGGElement, SimNode>('g.sim-node-g')
      .data(nodes, (d) => d?.id || '');

    const dragBehavior = d3
      .drag<SVGGElement, SimNode>()
      .clickDistance(10)
      .filter((event) => {
        if (event.ctrlKey || event.button) return false;
        if ('touches' in event && (event as TouchEvent).touches.length > 1) return false;
        return true;
      })
      .on('start', function (event, d) {
        if (!d) return;
        isDraggingNodeRef.current = true;
        cancelHoverPreview();
        this.classList.add('is-dragging');
        if (!event.active) simulation.alphaTarget(0.24).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        if (!d) return;
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', function (event, d) {
        isDraggingNodeRef.current = false;
        this.classList.remove('is-dragging');
        if (!d) return;
        if (!event.active) simulation.alphaTarget(0);
        if (!pinOnDragRef.current) {
          d.fx = null;
          d.fy = null;
        }
      });

    nodeSelection.call(dragBehavior);

    syncDomCache();
    paintTick();
    simulation.on('tick', schedulePaintTick);

    const fitTimer = window.setTimeout(() => {
      if (pendingFocusClusterRef.current) {
        const target = pendingFocusClusterRef.current;
        pendingFocusClusterRef.current = null;
        focusClusterInView(target.primaryId, target.childIds);
      } else if (isMajorLayoutChange) {
        fitToView(false);
      }
    }, 32);

    return () => {
      window.clearTimeout(fitTimer);
      isDraggingNodeRef.current = false;
      if (rafTickRef.current !== null) {
        window.cancelAnimationFrame(rafTickRef.current);
        rafTickRef.current = null;
      }
      simulation.stop();
      nodeSelection.on('.drag', null);
    };
  }, [
    graphData,
    scope,
    depth,
    isCompactViewport,
    showDependencies,
    syncDomCache,
    paintTick,
    schedulePaintTick,
    cancelHoverPreview,
    fitToView,
    focusClusterInView,
  ]);

  // Synchronously refresh flow stream paths & edge tags before paint whenever selection changes
  useLayoutEffect(() => {
    syncDomCache();
    paintTick();
  }, [highlightSets, selectedEdgeId, syncDomCache, paintTick]);

  const handleReleaseAndRelayout = () => {
    const sim = simulationRef.current;
    if (!sim) return;
    simNodesRef.current.forEach((n) => {
      n.fx = null;
      n.fy = null;
    });
    sim.alpha(0.9).restart();
  };

  const handleZoomBy = (factor: number) => {
    const stageEl = stageContainerRef.current;
    const zoom = zoomBehaviorRef.current;
    if (!stageEl || !zoom) return;
    d3.select(stageEl)
      .transition()
      .duration(170)
      .ease(d3.easeCubicOut)
      .call(zoom.scaleBy, factor);
  };

  const handleScopeSelect = (nextScope: TreeScope) => {
    setScope(nextScope);
    onScopeChange?.(nextScope);
    hoverCardRef.current?.hide();
    setSelectedEdgeId(null);
    setSelectedBranch(null);
    setSelectedAtom(null);
    if (nextScope === 'all') {
      setDepth(1);
    } else {
      // Entering a single subject automatically unveils 二级原子知识点 (Layer 2)
      setDepth((prev) => (prev < 2 ? 2 : prev));
      const firstInSubj = LESSONS.find((l) => l.chain === nextScope);
      if (firstInSubj && selectedLesson.chain !== nextScope) {
        setSelectedLessonId(firstInSubj.id);
        setExpandedLessonIds((p) => ({ ...p, [firstInSubj.id]: true }));
      }
      onActiveSubjectChange?.(nextScope);
    }
  };

  const toggleLessonExpand = useCallback((lessonId: string) => {
    setExpandedLessonIds((prev) => {
      const nextVal = !prev[lessonId];
      return { ...prev, [lessonId]: nextVal };
    });
  }, []);

  const toggleBranchExpand = (branchId: string) => {
    setExpandedBranchIds((prev) => ({
      ...prev,
      [branchId]: !prev[branchId],
    }));
  };

  // Unified dynamic focus handler: triggers collision-based physics breathing, unfolds child sub-knowledge points, and smoothly centers the cluster
  const handleFocusKnowledgeNode = useCallback(
    (
      kind: 'lesson' | 'branch' | 'atom',
      opts: { lessonId: string; branch?: DeepBranchNode; atom?: TertiaryFormulaNode }
    ) => {
      const { lessonId, branch, atom } = opts;
      const targetLesson = LESSON_MAP[lessonId];
      if (!targetLesson) return;

      const primaryId =
        kind === 'atom' && atom
          ? atom.id
          : kind === 'branch' && branch
          ? branch.id
          : lessonId;
      focusedNodeIdRef.current = primaryId;

      setSelectedLessonId(lessonId);
      setSelectedEdgeId(null);
      setSelectedBranch(kind === 'branch' && branch ? branch : null);
      setSelectedAtom(kind === 'atom' && atom ? atom : null);
      setExpandedExamKey(null);
      if (kind !== 'lesson') {
        setInspectorTab('atoms');
      }

      const childIds: string[] = [];
      let willExpandGraph = false;

      if (kind === 'lesson') {
        const branches = getLessonDeepBranches(targetLesson);
        branches.forEach((b) => childIds.push(b.id));
        if (depthRef.current === 1) {
          const curExpanded = expandedLessonIdsRef.current;
          const alreadyOnlyThis =
            !!curExpanded[lessonId] &&
            Object.keys(curExpanded).filter((k) => curExpanded[k]).length === 1;
          if (!alreadyOnlyThis) {
            willExpandGraph = true;
            setExpandedLessonIds({ [lessonId]: true });
          }
        }
      } else if (kind === 'branch' && branch) {
        childIds.push(lessonId, ...branch.atoms.map((a) => a.id));
        if (depthRef.current < 3 && !expandedBranchIdsRef.current[branch.id]) {
          willExpandGraph = true;
          setExpandedBranchIds((prev) => ({ ...prev, [branch.id]: true }));
        }
        if (depthRef.current === 1 && !expandedLessonIdsRef.current[lessonId]) {
          willExpandGraph = true;
          setExpandedLessonIds((prev) => ({ ...prev, [lessonId]: true }));
        }
      } else if (kind === 'atom' && atom) {
        childIds.push(atom.branchId, atom.lessonId);
      }

      if (willExpandGraph) {
        pendingFocusClusterRef.current = { primaryId, childIds };
      } else {
        // Re-energize physics collision gently so neighbors give breathing room around focused cluster
        const sim = simulationRef.current;
        if (sim) {
          const collideForce = sim.force('collide') as d3.ForceCollide<SimNode> | undefined;
          if (collideForce) {
            collideForce.initialize(simNodesRef.current, Math.random);
          }
          sim.alpha(0.3).restart();
        }
        window.requestAnimationFrame(() => {
          focusClusterInView(primaryId, childIds);
        });
      }
    },
    [focusClusterInView]
  );

  const handleJumpToNode = (lessonId: string) => {
    const target = LESSON_MAP[lessonId];
    if (!target) return;
    const branches = getLessonDeepBranches(target);
    const childIds = branches.map((b) => b.id);
    pendingFocusClusterRef.current = { primaryId: lessonId, childIds };
    focusedNodeIdRef.current = lessonId;
    setSelectedLessonId(lessonId);
    setSelectedEdgeId(null);
    setSelectedBranch(null);
    setSelectedAtom(null);
    setExpandedExamKey(null);
    setExpandedLessonIds((p) => ({ ...p, [lessonId]: true }));
    if (scope !== 'all' && scope !== target.chain) {
      setScope(target.chain);
      setDepth((d) => (d < 2 ? 2 : d));
    } else if (scope === 'all' && collapsedSubjects[target.chain]) {
      setCollapsedSubjects((p) => ({ ...p, [target.chain]: false }));
    } else {
      window.setTimeout(() => {
        if (pendingFocusClusterRef.current?.primaryId === lessonId) {
          pendingFocusClusterRef.current = null;
          focusClusterInView(lessonId, childIds);
        }
      }, 90);
    }
  };

  const handleSelectEdge = useCallback((edge: SimLink) => {
    setSelectedEdgeId(edge.id);
    setSelectedBranch(null);
    setSelectedAtom(null);
    setExpandedExamKey(null);
  }, []);

  const scrollToInspectorOnMobile = () => {
    if (window.innerWidth < 1280 && inspectorRef.current) {
      inspectorRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  // Helper data when selectedEdge is active
  const edgeDetailInfo = useMemo(() => {
    if (!selectedEdge) return null;
    const srcLesson = LESSON_MAP[selectedEdge.sourceId] || null;
    const tgtLesson = LESSON_MAP[selectedEdge.targetId] || null;
    const srcChaps = srcLesson ? getLessonChapters(srcLesson.id) : [];
    const tgtChaps = tgtLesson ? getLessonChapters(tgtLesson.id) : [];

    const examPairs: { year: number; item: RealExamItem; owner: Lesson }[] = [];
    const seenExamIds = new Set<string>();
    [srcLesson, tgtLesson].forEach((les) => {
      if (!les) return;
      (connCache[les.id]?.allRealItems || []).slice(0, 3).forEach((entry) => {
        if (!seenExamIds.has(entry.item.id)) {
          seenExamIds.add(entry.item.id);
          examPairs.push({ year: entry.year, item: entry.item, owner: les });
        }
      });
    });

    return {
      edge: selectedEdge,
      srcLesson,
      tgtLesson,
      srcChaps,
      tgtChaps,
      examPairs,
    };
  }, [selectedEdge, connCache]);

  const totalBranchCount = useMemo(
    () =>
      scope === 'all'
        ? Object.values(subjectStats).reduce((a, b) => a + b.branches, 0)
        : subjectStats[scope].branches,
    [scope, subjectStats]
  );

  const totalAtomCount = useMemo(
    () =>
      scope === 'all'
        ? Object.values(subjectStats).reduce((a, b) => a + b.atoms, 0)
        : subjectStats[scope].atoms,
    [scope, subjectStats]
  );

  const currentLessonVisual = LESSON_VISUAL_MAP[selectedLesson.id];

  // Memoize SVG edges & nodes layers so inspector clicks, tabs, blind mode, and hover tooltips never re-diff the graph DOM
  const renderedSvgLayers = useMemo(
    () => (
      <>
        {/* Edges Layer — Dynamic Mastery-Depth Brightness + Zero-Blur Hardware Water-Flow Illumination */}
        <g className="sim-edges">
          {graphData.links.map((lk) => {
            const isSelectedEdge = selectedEdgeId === lk.id;
            const isIncident = highlightSets.activeEdges.has(lk.id);
            const hasActiveSelection = Boolean(selectedEdgeId || selectedLesson.id);
            const srcDepth = nodeDepthMap[lk.sourceId] ?? 0;
            const tgtDepth = nodeDepthMap[lk.targetId] ?? 0;
            const avgDepth = (srcDepth + tgtDepth) / 2;
            const hasWeakEndpoint =
              weakNodeIds.has(lk.sourceId) || weakNodeIds.has(lk.targetId);

            const depStrength = lk.supportStrength ?? 0;
            const isDep = lk.kind === 'dep';

            const baseDepthStroke = isDep
              ? depStrength >= 0.88
                ? '#4338ca'
                : depStrength >= 0.72
                ? '#0284c7'
                : '#64748b'
              : lk.kind === 'cross'
              ? mixHex('#93a8c7', '#1e3a8a', Math.pow(avgDepth, 0.85))
              : lk.kind === 'causal'
              ? mixHex('#b6c6db', '#133682', Math.pow(avgDepth, 0.8))
              : mixHex('#cbd5e1', '#1e40af', Math.pow(avgDepth, 0.85));

            const depthAwareStroke =
              !isDep && hasWeakEndpoint && avgDepth > 0.05
                ? mixHex(baseDepthStroke, '#b91c1c', 0.42)
                : baseDepthStroke;

            const strokeColor = isSelectedEdge
              ? isDep
                ? '#4f46e5'
                : '#0284c7'
              : isIncident
              ? isDep
                ? '#4f46e5'
                : lk.kind === 'cross'
                ? '#2563eb'
                : '#0284c7'
              : depthAwareStroke;

            const baseKindWidth = lk.kind === 'sub' || lk.kind === 'hub' ? 1.0 : 1.15;
            const strokeWidth = isSelectedEdge
              ? 3.6
              : isIncident
              ? isDep
                ? Number((2.4 + depStrength * 2.0).toFixed(2))
                : lk.kind === 'sub'
                ? 2.25
                : 2.7
              : isDep
              ? Number((1.15 + depStrength * 2.05).toFixed(2))
              : Number((baseKindWidth + avgDepth * 1.18).toFixed(2));

            const passiveOpacity = isDep
              ? Number((0.34 + depStrength * 0.48).toFixed(2))
              : Number((0.22 + avgDepth * 0.6).toFixed(2));

            const strokeOpacity = isSelectedEdge
              ? 1
              : isIncident
              ? 0.96
              : selectedEdgeId
              ? 0.12
              : hasActiveSelection
              ? Math.min(passiveOpacity, 0.36)
              : passiveOpacity;

            const marker =
              lk.kind === 'hub' || lk.kind === 'sub'
                ? undefined
                : isSelectedEdge || isIncident
                ? isDep
                  ? 'url(#sim-arrow-dep)'
                  : 'url(#sim-arrow-glow)'
                : isDep
                ? depStrength >= 0.72
                  ? 'url(#sim-arrow-dep)'
                  : 'url(#sim-arrow-muted)'
                : avgDepth >= 0.55
                ? lk.kind === 'cross'
                  ? 'url(#sim-arrow-amber)'
                  : 'url(#sim-arrow-blue)'
                : graphData.links.length > 90
                ? undefined
                : 'url(#sim-arrow-muted)';

            return (
              <g key={lk.id}>
                <path
                  data-edge-id={lk.id}
                  className="sim-edge-vis pointer-events-none"
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeOpacity={strokeOpacity}
                  strokeDasharray={
                    lk.kind === 'cross'
                      ? '6 4'
                      : lk.kind === 'sub' && !isIncident
                      ? '3 3'
                      : isDep && depStrength < 0.72 && !isIncident
                      ? '5 3'
                      : undefined
                  }
                  markerEnd={marker}
                />
                {(isSelectedEdge || isIncident) && lk.kind !== 'hub' && (
                  <>
                    <path
                      data-edge-id={lk.id}
                      className="sim-edge-flow pointer-events-none"
                      fill="none"
                      stroke={isDep ? '#818cf8' : '#38bdf8'}
                      strokeWidth={isSelectedEdge ? 6.4 : 4.8}
                      strokeOpacity={0.18}
                      strokeLinecap="round"
                    />
                    <path
                      data-edge-id={lk.id}
                      className="sim-edge-flow pointer-events-none topology-stream-flow"
                      fill="none"
                      stroke={isDep ? '#6366f1' : '#0ea5e9'}
                      strokeWidth={isSelectedEdge ? 2.7 : 2.1}
                      strokeOpacity={0.92}
                      strokeLinecap="round"
                    />
                    <path
                      data-edge-id={lk.id}
                      className="sim-edge-flow pointer-events-none topology-stream-ripple"
                      fill="none"
                      stroke="#e0f2fe"
                      strokeWidth={isSelectedEdge ? 1.5 : 1.2}
                      strokeOpacity={0.94}
                      strokeLinecap="round"
                    />
                  </>
                )}
                <path
                  data-edge-id={lk.id}
                  className="sim-edge-hit cursor-pointer"
                  fill="none"
                  stroke="transparent"
                  strokeWidth={22}
                  onPointerDown={(e) => {
                    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={(e) => {
                    const start = pointerDownPosRef.current;
                    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) {
                      e.stopPropagation();
                      if (shouldHandleTap(true)) handleSelectEdge(lk);
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (shouldHandleTap(false)) handleSelectEdge(lk);
                  }}
                />
                {(isSelectedEdge || (lk.kind !== 'hub' && lk.kind !== 'sub' && isIncident)) && (
                  <text
                    data-edge-id={lk.id}
                    className="sim-edge-tag pointer-events-none select-none"
                    textAnchor="middle"
                    fontSize={isSelectedEdge ? '10.5' : '9'}
                    fontWeight="700"
                    fill={isDep ? '#3730a3' : lk.kind === 'cross' ? '#1e3a8a' : '#0369a1'}
                    stroke="#ffffff"
                    strokeWidth="3.5"
                    paintOrder="stroke"
                  >
                    {isDep
                      ? `支撑 ${Math.round(depStrength * 100)}%`
                      : lk.kind === 'cross'
                      ? lk.crossLink?.concept || '跨科同构'
                      : lk.why.slice(0, 12) + (lk.why.length > 12 ? '…' : '')}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* Nodes Layer (Every Node Embedded With Visual Diagram / Icon!) */}
        <g className="sim-nodes">
          {graphData.nodes.map((node) => {
            // 1. SUBJECT HUB NODE
            if (node.kind === 'subject') {
              const sk = node.subjectKey;
              const ink = SUBJECT_INK[sk];
              const bg = SUBJECT_BG[sk];
              const isCollapsed = !!collapsedSubjects[sk];
              const st = subjectStats[sk];
              const sHeat = subjectHeatMap[sk];
              const hubFill =
                sHeat && sHeat.avgDepth > 0.05
                  ? mixHex(bg, '#d1fae5', Math.min(0.65, sHeat.avgDepth * 0.7))
                  : bg;
              return (
                <g
                  key={node.id}
                  data-node-id={node.id}
                  className="sim-node-g cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => {
                    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={(e) => {
                    const start = pointerDownPosRef.current;
                    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) {
                      e.stopPropagation();
                      if (shouldHandleTap(true) && scope === 'all') {
                        setCollapsedSubjects((p) => ({ ...p, [sk]: !p[sk] }));
                      }
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (shouldHandleTap(false) && scope === 'all') {
                      setCollapsedSubjects((p) => ({ ...p, [sk]: !p[sk] }));
                    }
                  }}
                >
                  <rect
                    width={node.w}
                    height={node.h}
                    rx={10}
                    fill={hubFill}
                    stroke={ink}
                    strokeWidth={2.2}
                  />
                  <circle cx={22} cy={node.h / 2} r={12} fill={ink} fillOpacity={0.14} />
                  <text
                    x={22}
                    y={node.h / 2 + 4}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="800"
                    fill={ink}
                  >
                    {SUBJECTS[sk].short}
                  </text>
                  <text x={42} y={19} fontSize="13" fontWeight="700" fill={ink}>
                    {node.label}
                  </text>
                  <text x={42} y={33} fontSize="9.5" fontWeight="600" fill="#1e293b">
                    {CHAINS.find((c) => c.id === sk)?.sub || ''}
                  </text>
                  <text x={42} y={46} fontSize="8.8" fontWeight="500" fill="#475569">
                    {st.lessons}讲 · 深度{sHeat?.depthPct ?? 0}%
                    {sHeat && sHeat.practicedCount > 0 ? ` · 实练${sHeat.practicedCount}题` : ''}
                    {scope === 'all' ? (isCollapsed ? ' · 展开' : ' · 收起') : ''}
                  </text>
                </g>
              );
            }

            // 2. 二级原子知识点 NODE (LAYER 2)
            if (node.kind === 'branch' && node.branch) {
              const br = node.branch;
              const ink = SUBJECT_INK[br.subjectKey];
              const brHeat = lessonHeatMap[br.lessonId];
              const isExpanded = depth === 3 || !!expandedBranchIds[br.id];
              const isActiveBranch =
                selectedBranch?.id === br.id ||
                selectedAtom?.branchId === br.id ||
                br.lessonId === selectedLesson.id;

              return (
                <g
                  key={node.id}
                  data-node-id={node.id}
                  className="sim-node-g cursor-pointer"
                  onPointerDown={(e) => {
                    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={(e) => {
                    const start = pointerDownPosRef.current;
                    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) {
                      e.stopPropagation();
                      if (shouldHandleTap(true)) {
                        handleFocusKnowledgeNode('branch', { lessonId: br.lessonId, branch: br });
                      }
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (shouldHandleTap(false)) {
                      handleFocusKnowledgeNode('branch', { lessonId: br.lessonId, branch: br });
                    }
                  }}
                >
                  <rect
                    width={node.w}
                    height={node.h}
                    rx={8}
                    fill={
                      isActiveBranch
                        ? '#f0f9ff'
                        : brHeat && brHeat.depthScore > 0.04
                        ? mixHex('#ffffff', brHeat.fillColor, 0.72)
                        : '#ffffff'
                    }
                    stroke={
                      isActiveBranch
                        ? '#1d4ed8'
                        : brHeat && brHeat.depthScore > 0.04
                        ? brHeat.borderColor
                        : ink
                    }
                    strokeWidth={isActiveBranch ? 1.9 : 1.25}
                    strokeOpacity={0.92}
                  />
                  <rect
                    x={6}
                    y={8}
                    width={32}
                    height={38}
                    rx={5}
                    fill={SUBJECT_BG[br.subjectKey]}
                    stroke={ink}
                    strokeWidth={0.8}
                  />
                  <g transform="translate(8, 15)">
                    <DiagramInnerPaths kind={br.visualPlaceholder.diagramKind} subject={br.subjectKey} />
                  </g>
                  <text x={44} y={17} fontSize="10.8" fontWeight="700" fill="#0f172a">
                    <SciSvgText text={truncateSciLabel(br.label, 13)} />
                  </text>
                  <text x={44} y={31.5} fontSize="9.2" fontWeight="500" fill="#334155">
                    <SciSvgText text={truncateSciLabel(br.visualPlaceholder.slotTag, 15)} />
                  </text>
                  <text
                    x={44}
                    y={45}
                    fontSize="8.4"
                    fontWeight="600"
                    fill="#1e40af"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {br.textbookRef.pages.slice(0, 10)} · {br.atoms.length}个公式点
                  </text>
                  <circle
                    cx={node.w - 14}
                    cy={node.h / 2}
                    r={8.5}
                    fill={isExpanded ? '#1e3a8a' : '#e2e8f0'}
                  />
                  <text
                    x={node.w - 14}
                    y={node.h / 2 + 3.5}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="800"
                    fill={isExpanded ? '#ffffff' : '#334155'}
                  >
                    {isExpanded ? '−' : '+'}
                  </text>
                </g>
              );
            }

            // 3. 三级应用公式点 LEAF NODE (LAYER 3)
            if (node.kind === 'atom' && node.atom) {
              const atom = node.atom;
              const ptStateVal =
                atom.chapId !== undefined && atom.ptIdx !== undefined
                  ? state.pts[`${atom.chapId}:${atom.ptIdx}`] || 0
                  : 0;
              const isMasteredAtom = ptStateVal === 2;
              const isSelAtom = selectedAtom?.id === atom.id;
              const atomHeat = lessonHeatMap[atom.lessonId];
              const atomStroke = isSelAtom
                ? '#1e3a8a'
                : ptStateVal === 2
                ? '#059669'
                : ptStateVal === 1
                ? '#d97706'
                : atomHeat && atomHeat.depthScore > 0.04
                ? atomHeat.borderColor
                : atom.atomKind === 'trap'
                ? '#dc2626'
                : atom.atomKind === 'formula'
                ? '#1e40af'
                : '#64748b';
              const atomFill = isSelAtom
                ? '#eff6ff'
                : ptStateVal === 2
                ? '#ecfdf5'
                : ptStateVal === 1
                ? '#fffbeb'
                : atomHeat && atomHeat.depthScore > 0.04
                ? mixHex('#ffffff', atomHeat.fillColor, 0.72)
                : '#ffffff';

              const atomRelPct = Math.min(
                98,
                Math.max(
                  24,
                  Math.round(
                    (atom.highFreqExams.linkedYears.length / 7) * 62 +
                      (atom.highFreqExams.frequencyTier.includes('必考') ||
                      atom.highFreqExams.frequencyTier.includes('高频')
                        ? 32
                        : 16)
                  )
                )
              );

              return (
                <g
                  key={node.id}
                  data-node-id={node.id}
                  className="sim-node-g cursor-pointer"
                  onPointerEnter={(e) => {
                    if (!isMasteredAtom && (!atomHeat || atomHeat.practicedCount === 0)) return;
                    scheduleHoverPreview(e.currentTarget, (relX, topY, bottomY) => ({
                      id: node.id,
                      kind: 'atom',
                      title: atom.label,
                      subjectName: SUBJECTS[atom.subjectKey].name,
                      relevancePct: atomRelPct,
                      realCount: atom.highFreqExams.linkedYears.length,
                      drillCount: atom.highFreqExams.examTags.length,
                      yearsLabel: atom.highFreqExams.frequencyTier,
                      practicedCount: atomHeat?.practicedCount || 0,
                      correctCount: atomHeat?.correctCount || 0,
                      accuracyPct: atomHeat?.accuracyPct ?? null,
                      depthPct: isMasteredAtom ? Math.max(85, atomHeat?.depthPct || 85) : atomHeat?.depthPct || 0,
                      heatLabel: isMasteredAtom ? '已掌握' : atomHeat?.heatLabel || '未实练',
                      isMastered: isMasteredAtom,
                      x: relX,
                      y: topY < 96 ? bottomY + 8 : topY - 8,
                      placeBelow: topY < 96,
                    }));
                  }}
                  onPointerLeave={() => {
                    cancelHoverPreview(node.id);
                  }}
                  onPointerDown={(e) => {
                    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={(e) => {
                    const start = pointerDownPosRef.current;
                    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) {
                      e.stopPropagation();
                      if (shouldHandleTap(true)) {
                        handleFocusKnowledgeNode('atom', { lessonId: atom.lessonId, atom });
                      }
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (shouldHandleTap(false)) {
                      handleFocusKnowledgeNode('atom', { lessonId: atom.lessonId, atom });
                    }
                  }}
                >
                  <g
                    className="sim-node-body"
                    style={{ transformOrigin: `${node.w / 2}px ${node.h / 2}px` }}
                  >
                    {isMasteredAtom && (
                      <rect
                        className="sim-mastered-ring"
                        x={-3}
                        y={-3}
                        width={node.w + 6}
                        height={node.h + 6}
                        rx={8}
                        fill="none"
                        stroke="#059669"
                        strokeWidth={1.6}
                      />
                    )}
                    <rect
                      width={node.w}
                      height={node.h}
                      rx={6}
                      fill={atomFill}
                      stroke={atomStroke}
                      strokeWidth={isSelAtom ? 2.1 : 1.15}
                    />
                    <rect
                      x={5}
                      y={7}
                      width={28}
                      height={36}
                      rx={4}
                      fill="#f8fafc"
                      stroke="#cbd5e1"
                      strokeWidth={0.8}
                      strokeDasharray="2 1.5"
                    />
                    <g transform="translate(6, 13) scale(0.92)">
                      <DiagramInnerPaths
                        kind={atom.visualPlaceholder.diagramKind}
                        subject={atom.subjectKey}
                      />
                    </g>
                    <circle cx={31} cy={9} r={5.5} fill={atomStroke} />
                    <text
                      x={31}
                      y={12}
                      textAnchor="middle"
                      fontSize="7.5"
                      fontWeight="800"
                      fill="#ffffff"
                    >
                      {ptStateVal === 2
                        ? '✓'
                        : ptStateVal === 1
                        ? '◐'
                        : ATOM_KIND_META[atom.atomKind]?.short || '·'}
                    </text>
                    <text x={40} y={16} fontSize="10.2" fontWeight="700" fill="#0f172a">
                      <SciSvgText text={truncateSciLabel(atom.label, 14)} />
                    </text>
                    <text
                      x={40}
                      y={29}
                      fontSize="8.8"
                      fontWeight="600"
                      fill="#1e40af"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      <SciSvgText text={truncateSciLabel(atom.visualPlaceholder.equationGlyph, 20)} />
                    </text>
                    <text x={40} y={42} fontSize="8.4" fontWeight="500" fill="#475569">
                      <SciSvgText text={`用：${summarizeConceptLine(atom.applicationRule, 16)}`} />
                    </text>
                  </g>
                </g>
              );
            }

            // 4. LESSON NODE (LAYER 1)
            const les = node.lesson!;
            const m = masteryMap[les.id];
            const heat = lessonHeatMap[les.id];
            const isMasteredLesson = m.status === 'mastered';
            const relMetrics = examRelevanceMap[les.id] || {
              relevancePct: 50,
              realCount: 0,
              drillCount: 0,
              yearsLabel: '教材核心映射',
            };
            const isSelectedNode = !selectedEdgeId && les.id === selectedLesson.id;
            const isEdgeEndpoint =
              selectedEdge &&
              (selectedEdge.sourceId === les.id || selectedEdge.targetId === les.id);
            const relKind = highlightSets.edgeRelationByNode[les.id];
            const isHighlightedNeighbor = highlightSets.activeNodes.has(les.id);

            const matches = doesLessonMatch(les);
            const dimmedByFilter = isFilterActive && !matches && !isHighlightedNeighbor;
            const dimmedByEdge = Boolean(selectedEdgeId) && !isEdgeEndpoint;

            const conns = connCache[les.id];
            const examCount =
              (conns?.allRealItems.length || 0) + (conns?.drills.length || 0);
            const atomTotal = lessonBranchStatsMap[les.id]?.atomTotal || 0;
            const isExpanded = depth >= 2 || !!expandedLessonIds[les.id];

            const borderStroke =
              isSelectedNode || isEdgeEndpoint
                ? '#1e3a8a'
                : relKind === 'cross'
                ? '#3b5998'
                : relKind === 'incoming'
                ? '#1e40af'
                : relKind === 'outgoing'
                ? '#059669'
                : heat && (heat.depthScore >= 0.04 || heat.isWeakHeat)
                ? heat.borderColor
                : m.stroke;

            const nodeFill =
              isSelectedNode || isEdgeEndpoint
                ? '#eff6ff'
                : heat && (heat.depthScore >= 0.04 || heat.isWeakHeat)
                ? heat.fillColor
                : m.fill;

            const shortTitle = truncateSciLabel(les.short || les.title, 12);
            const intuitionText = lessonIntuitionMap[les.id] || summarizeConceptLine(les.sub, 16);
            const diagKind = LESSON_TO_DIAGRAM_KIND[les.id] || 'default';

            return (
              <g
                key={node.id}
                data-node-id={node.id}
                className="sim-node-g cursor-pointer"
                opacity={dimmedByFilter ? 0.22 : dimmedByEdge ? 0.3 : 1}
                onPointerEnter={(e) => {
                  if (!isMasteredLesson && (!heat || heat.practicedCount === 0)) return;
                  scheduleHoverPreview(e.currentTarget, (relX, topY, bottomY) => ({
                    id: node.id,
                    kind: 'lesson',
                    title: `第 ${les.no} 讲 · ${les.title}`,
                    subjectName: SUBJECTS[les.chain].name,
                    relevancePct: relMetrics.relevancePct,
                    realCount: relMetrics.realCount,
                    drillCount: relMetrics.drillCount,
                    yearsLabel: relMetrics.yearsLabel,
                    practicedCount: heat?.practicedCount || 0,
                    correctCount: heat?.correctCount || 0,
                    accuracyPct: heat?.accuracyPct ?? null,
                    depthPct: heat?.depthPct || 0,
                    heatLabel: isMasteredLesson ? '已掌握' : heat?.heatLabel || '推进中',
                    isMastered: isMasteredLesson,
                    x: relX,
                    y: topY < 104 ? bottomY + 8 : topY - 8,
                    placeBelow: topY < 104,
                  }));
                }}
                onPointerLeave={() => {
                  cancelHoverPreview(node.id);
                }}
                onPointerDown={(e) => {
                  pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
                }}
                onPointerUp={(e) => {
                  const start = pointerDownPosRef.current;
                  if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) {
                    e.stopPropagation();
                    if (shouldHandleTap(true)) {
                      handleFocusKnowledgeNode('lesson', { lessonId: les.id });
                    }
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (shouldHandleTap(false)) {
                    handleFocusKnowledgeNode('lesson', { lessonId: les.id });
                  }
                }}
              >
                <g
                  className="sim-node-body"
                  style={{ transformOrigin: `${node.w / 2}px ${node.h / 2}px` }}
                >
                  {isMasteredLesson && (
                    <rect
                      className="sim-mastered-ring"
                      x={-4}
                      y={-4}
                      width={node.w + 8}
                      height={node.h + 8}
                      rx={11}
                      fill="none"
                      stroke="#059669"
                      strokeWidth={2}
                    />
                  )}
                  {(isSelectedNode || isEdgeEndpoint) && (
                    <rect
                      x={-4}
                      y={-4}
                      width={node.w + 8}
                      height={node.h + 8}
                      rx={11}
                      fill="none"
                      stroke="#1e40af"
                      strokeWidth={2.2}
                      strokeOpacity={0.45}
                    />
                  )}
                  <rect
                    width={node.w}
                    height={node.h}
                    rx={8}
                    fill={nodeFill}
                    stroke={borderStroke}
                    strokeWidth={isSelectedNode || isEdgeEndpoint || relKind ? 2.2 : 1.4}
                  />
                  {heat && heat.depthScore > 0.04 && (
                    <rect
                      x={4}
                      y={node.h - 3.5}
                      width={Math.max(10, (node.w - 8) * heat.depthScore)}
                      height={2.5}
                      rx={1.25}
                      fill={heat.heatBarColor}
                      opacity={0.85}
                    />
                  )}

                  <rect
                    x={6}
                    y={7}
                    width={34}
                    height={44}
                    rx={5}
                    fill="#ffffff"
                    stroke="#e2e8f0"
                    strokeWidth={1}
                  />
                  <g transform="translate(9, 17)">
                    <DiagramInnerPaths kind={diagKind} subject={les.chain} />
                  </g>

                  <circle cx={39} cy={9} r={6} fill={heat?.heatBarColor || m.stroke} />
                  <text
                    x={39}
                    y={12}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="800"
                    fill="#ffffff"
                  >
                    {m.symbol}
                  </text>

                  <text
                    x={48}
                    y={16}
                    fontSize="9.2"
                    fontWeight="700"
                    fill={SUBJECT_INK[les.chain]}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    第{les.no}讲
                  </text>
                  {isMasteredLesson && (
                    <text
                      className="sim-hover-rel"
                      x={node.w - 30}
                      y={16}
                      textAnchor="end"
                      fontSize="9"
                      fontWeight="700"
                      fill="#047857"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      关联{relMetrics.relevancePct}%
                    </text>
                  )}
                  {heat && heat.practicedCount > 0 ? (
                    <text
                      className={isMasteredLesson ? 'sim-default-stat' : undefined}
                      x={node.w - 30}
                      y={16}
                      textAnchor="end"
                      fontSize="8.8"
                      fontWeight="700"
                      fill={heat.isWeakHeat ? '#dc2626' : '#0369a1'}
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      练{heat.correctCount}/{heat.practicedCount}
                    </text>
                  ) : examCount > 0 ? (
                    <text
                      className={isMasteredLesson ? 'sim-default-stat' : undefined}
                      x={node.w - 30}
                      y={16}
                      textAnchor="end"
                      fontSize="8.8"
                      fontWeight="600"
                      fill="#64748b"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      真×{examCount}
                    </text>
                  ) : null}
                  <text
                    x={48}
                    y={32}
                    fontSize="11.5"
                    fontWeight={isSelectedNode ? '700' : '600'}
                    fill="#0f172a"
                  >
                    <SciSvgText text={shortTitle} />
                  </text>
                  <text x={48} y={47.5} fontSize="9" fontWeight="500" fill="#475569">
                    <SciSvgText text={truncateSciLabel(intuitionText, 16)} />
                  </text>

                  {depth === 1 && (
                    <g
                      onPointerUp={(e) => {
                        e.stopPropagation();
                        if (shouldHandleTap(true)) {
                          setSelectedLessonId(les.id);
                          toggleLessonExpand(les.id);
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (shouldHandleTap(false)) {
                          setSelectedLessonId(les.id);
                          toggleLessonExpand(les.id);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <rect
                        x={node.w - 25}
                        y={11}
                        width={20}
                        height={36}
                        rx={5}
                        fill={isExpanded ? '#1e3a8a' : '#f1f5f9'}
                        stroke={isExpanded ? '#1e3a8a' : '#cbd5e1'}
                        strokeWidth={1}
                      />
                      <text
                        x={node.w - 15}
                        y={26}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="800"
                        fill={isExpanded ? '#ffffff' : '#334155'}
                      >
                        {isExpanded ? '−' : '+'}
                      </text>
                      <text
                        x={node.w - 15}
                        y={39}
                        textAnchor="middle"
                        fontSize="7.5"
                        fontWeight="700"
                        fill={isExpanded ? '#dbeafe' : '#64748b'}
                      >
                        {atomTotal}
                      </text>
                    </g>
                  )}
                </g>
              </g>
            );
          })}
        </g>
      </>
    ),
    [
      graphData,
      selectedEdgeId,
      selectedEdge,
      highlightSets,
      nodeDepthMap,
      weakNodeIds,
      selectedLesson.id,
      selectedBranch,
      selectedAtom,
      collapsedSubjects,
      expandedLessonIds,
      expandedBranchIds,
      subjectStats,
      subjectHeatMap,
      lessonHeatMap,
      masteryMap,
      examRelevanceMap,
      connCache,
      lessonBranchStatsMap,
      lessonIntuitionMap,
      doesLessonMatch,
      isFilterActive,
      scope,
      depth,
      state.pts,
      shouldHandleTap,
      handleSelectEdge,
      handleFocusKnowledgeNode,
      toggleLessonExpand,
      scheduleHoverPreview,
      cancelHoverPreview,
    ]
  );

  return (
    <div className="space-y-4">
      {/* Top Filter, Depth Controller & Legend Bar (horizontal scroll friendly on mobile) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
            <button
              type="button"
              onClick={() => handleScopeSelect('all')}
              className={`shrink-0 min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                scope === 'all'
                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
              }`}
            >
              全科星图 <span className="font-mono-num text-[11px] opacity-80">{LESSONS.length}讲</span>
            </button>
            {CHAINS.map((c) => {
              const st = subjectStats[c.id];
              const active = scope === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleScopeSelect(c.id)}
                  className={`shrink-0 min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                  }`}
                >
                  <span style={{ color: active ? undefined : SUBJECT_INK[c.id] }}>{c.name}</span>
                  <span className="ml-1 font-mono-num text-[11px] text-slate-500 hidden sm:inline">
                    {st.lessons}讲·{st.secondaryAtoms}原·{st.tertiaryFormulas}式
                  </span>
                  <span className="ml-1 font-mono-num text-[10px] text-slate-500 sm:hidden">
                    {st.tertiaryFormulas}式
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matchedLessons[0]) {
                  handleJumpToNode(matchedLessons[0].id);
                }
              }}
              placeholder="搜讲次/公式/页码/考点 (回车聚焦)"
              className="w-full min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-hidden"
            />
          </div>
        </div>

        {/* Topology Depth Controls + Mastery Filter */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
          {/* 3-Tier Depth Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            <span className="text-[11px] font-semibold text-slate-500 shrink-0 hidden sm:inline">拓扑多级深度：</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 shrink-0">
              {(
                [
                  { d: 1 as TopologyDepth, label: `1层·${LESSONS.length}讲专题`, shortLabel: '1层·专题' },
                  {
                    d: 2 as TopologyDepth,
                    label: `2层·二级原子知识点(${totalBranchCount})`,
                    shortLabel: `2层·原子(${totalBranchCount})`,
                  },
                  {
                    d: 3 as TopologyDepth,
                    label: `3层·三级应用公式点(${totalAtomCount})`,
                    shortLabel: `3层·公式(${totalAtomCount})`,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.d}
                  type="button"
                  onClick={() => {
                    if (scope === 'all' && item.d === 3) {
                      setScope(selectedLesson.chain);
                    }
                    setDepth(item.d);
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    depth === item.d
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 sm:flex-wrap">
            <button
              type="button"
              onClick={() => setMasteryFilter('all')}
              className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                masteryFilter === 'all'
                  ? 'border-slate-800 bg-slate-800 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              全部 <span className="font-mono-num ml-0.5">{LESSONS.length}</span>
            </button>
            {(['mastered', 'in_progress', 'weak', 'unstarted'] as const).map((st) => {
              const meta = MASTERY_STYLE_META[st];
              const active = masteryFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMasteryFilter(active ? 'all' : st)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                  style={{
                    borderColor: active ? meta.stroke : '#e2e8f0',
                    backgroundColor: active ? meta.fill : '#ffffff',
                    color: active ? meta.text : '#475569',
                  }}
                >
                  <span
                    className="inline-flex h-3.5 w-3.5 items-center justify-center rounded text-[9px] font-bold text-white"
                    style={{ backgroundColor: meta.stroke }}
                  >
                    {meta.symbol}
                  </span>
                  <span>{meta.label}</span>
                  <span className="font-mono-num">{masteryCounts[st]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cognitive Water-Flow Guide Strip: Upstream Origin -> Core Intuition -> Downstream Application */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-stretch">
          {/* 1. Upstream Source */}
          <div className="lg:col-span-3 flex flex-col justify-between gap-2 rounded-lg bg-slate-50/80 border border-slate-200/80 p-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-500">01 · 从哪流来（前置源头）</span>
              <span className="font-mono-num text-slate-400">
                {selectedConns.incoming.length > 0 ? `${selectedConns.incoming.length} 项铺垫` : '体系起点'}
              </span>
            </div>
            {selectedConns.incoming.length > 0 ? (
              <div className="space-y-1.5">
                {selectedConns.incoming.slice(0, 2).map((inc) => (
                  <button
                    key={inc.lesson.id}
                    type="button"
                    onClick={() => handleJumpToNode(inc.lesson.id)}
                    className="w-full text-left rounded-md border border-slate-200 bg-white px-2.5 py-1.5 hover:border-blue-400 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px]">
                      <span className="font-semibold text-blue-900 truncate">
                        第{inc.lesson.no}讲 <SciText text={inc.lesson.short || inc.lesson.title} />
                      </span>
                      <ArrowRight className="h-3 w-3 text-blue-600 shrink-0" />
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5"><SciText text={inc.why} /></div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-600 leading-relaxed">
                本讲是{SUBJECTS[selectedLesson.chain].name}体系基石起点，直接从教材原概念推导后续全部模型。
              </div>
            )}
          </div>

          {/* 2. Core Intuition */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-2 rounded-lg bg-blue-50/40 border border-blue-200/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-blue-900">
                02 · 本讲核心直觉 · 第 {selectedLesson.no} 讲 <SciText text={selectedLesson.title} />
              </span>
              <span className="font-mono-num text-slate-500">
                {SUBJECTS[selectedLesson.chain].name} · {selectedBranches.length} 组原子点
              </span>
            </div>
            <p className="text-[13px] font-medium text-slate-900 leading-relaxed">
              <SciText text={selectedDeepGuide.firstPrinciple} />
            </p>
            {selectedLesson.nail && (
              <div className="text-xs text-slate-700 leading-relaxed border-t border-blue-200/60 pt-2">
                <span className="font-semibold text-blue-900">考场钉死：</span>
                <SciText text={selectedLesson.nail} />
              </div>
            )}
          </div>

          {/* 3. Downstream Application */}
          <div className="lg:col-span-3 flex flex-col justify-between gap-2 rounded-lg bg-slate-50/80 border border-slate-200/80 p-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-500">03 · 流向何处（考法迁移）</span>
              <span className="font-mono-num text-slate-400">
                {selectedConns.outgoing.length + selectedConns.crossLinks.length} 项去向
              </span>
            </div>
            {selectedConns.outgoing.length > 0 || selectedConns.crossLinks.length > 0 ? (
              <div className="space-y-1.5">
                {selectedConns.outgoing.slice(0, 2).map((out) => (
                  <button
                    key={out.lesson.id}
                    type="button"
                    onClick={() => handleJumpToNode(out.lesson.id)}
                    className="w-full text-left rounded-md border border-slate-200 bg-white px-2.5 py-1.5 hover:border-blue-400 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px]">
                      <span className="font-semibold text-emerald-800 truncate">
                        流向第{out.lesson.no}讲 <SciText text={out.lesson.short || out.lesson.title} />
                      </span>
                      <ArrowRight className="h-3 w-3 text-emerald-600 shrink-0" />
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5"><SciText text={out.why} /></div>
                  </button>
                ))}
                {selectedConns.outgoing.length === 0 &&
                  selectedConns.crossLinks.slice(0, 1).map((cl) => {
                    const peerId = cl.from === selectedLesson.id ? cl.to : cl.from;
                    const peer = LESSON_MAP[peerId];
                    return (
                      <button
                        key={cl.id}
                        type="button"
                        onClick={() => peer && handleJumpToNode(peer.id)}
                        className="w-full text-left rounded-md border border-slate-200 bg-white px-2.5 py-1.5 hover:border-blue-400 transition-colors cursor-pointer"
                      >
                        <div className="text-[11px] font-semibold text-blue-900 truncate">
                          跨科同构 · <SciText text={cl.concept} />
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5"><SciText text={cl.principle} /></div>
                      </button>
                    );
                  })}
              </div>
            ) : (
              <div className="text-xs text-slate-600 leading-relaxed">
                <SciText text={summarizeConceptLine(selectedDeepGuide.mutationPath, 42)} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Two-Zone Sandbox: Responsive Physics Canvas + Node/Diagram Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-start">
        {/* Left Physics SVG Canvas (supports fullscreen on mobile/Pad/desktop) */}
        <div
          className={
            isFullscreen
              ? 'fixed inset-0 z-50 flex flex-col bg-slate-50'
              : 'xl:col-span-7 2xl:col-span-8 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-xs'
          }
        >
          {/* Canvas Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:px-3.5 py-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 min-w-0">
              <GitBranch className="h-3.5 w-3.5 text-blue-700 shrink-0" />
              <span className="font-semibold text-slate-900 truncate">
                {scope === 'all' ? '六科深度拓扑' : `${SUBJECTS[scope].name}深度细分拓扑`}
              </span>
              <span className="text-[11px] text-slate-500 font-mono-num shrink-0">
                {graphData.nodes.length}点 · {graphData.links.length}线
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-slate-500 border-l border-slate-200 pl-2">
                <span>热力与连线明暗：</span>
                <span className="inline-block h-2 w-12 rounded-xs bg-gradient-to-r from-slate-200 via-sky-500 to-emerald-600" />
                <span className="font-mono-num text-slate-700">
                  真题实练 {drillSummary.totalPracticed} 题
                  {drillSummary.accuracyPct !== null ? ` (${drillSummary.accuracyPct}%正)` : ''}
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedEdgeId(null);
                  setShowDependencies((v) => !v);
                }}
                aria-pressed={showDependencies}
                title="开启/关闭四川高考章节前置知识依赖弧（弧线粗细与物理引力反映前置支撑强度）"
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  showDependencies
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Link2 className="h-3 w-3" />
                <span>{showDependencies ? '依赖弧 · 开' : '知识依赖弧'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPinOnDrag((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  pinOnDrag
                    ? 'border-blue-300 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {pinOnDrag ? <Pin className="h-3 w-3" /> : <PinOff className="h-3 w-3" />}
                <span className="hidden sm:inline">{pinOnDrag ? '拖拽固定' : '弹性松手'}</span>
              </button>
              <button
                type="button"
                onClick={handleReleaseAndRelayout}
                title="释放所有固定节点并重新物理平衡"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden sm:inline">重排</span>
              </button>
              <button
                type="button"
                onClick={() => focusClusterInView(focusedNodeIdRef.current || selectedLesson.id)}
                title="平滑居中当前节点及关联子知识点"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Crosshair className="h-3 w-3" />
                <span>定位</span>
              </button>
              <button
                type="button"
                onClick={() => fitToView(true)}
                title="自适应画布"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Maximize2 className="h-3 w-3" />
                <span ref={zoomPctSpanRef} className="font-mono-num">100%</span>
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                title={isFullscreen ? '退出全屏' : '全屏探索'}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  isFullscreen
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isFullscreen ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
                <span>{isFullscreen ? '退出全屏' : '全屏'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Container-Aware SVG Physics Stage (zoom bound on stationary container, GPU delta on inner wrapper) */}
          <div
            ref={stageContainerRef}
            style={{ contain: 'strict' }}
            className={`relative w-full bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing ${
              isFullscreen ? 'flex-1 min-h-0' : 'h-[400px] sm:h-[540px] xl:h-[660px]'
            }`}
          >
            <div
              ref={gpuStageRef}
              style={{ transformOrigin: '0 0', willChange: 'transform' }}
              className="h-full w-full touch-none"
            >
              <svg
                ref={svgRef}
                width={containerSize.width}
                height={containerSize.height}
                textRendering="optimizeSpeed"
                onClick={() => {
                  setSelectedEdgeId(null);
                  setSelectedBranch(null);
                  setSelectedAtom(null);
                }}
                className="block h-full w-full select-none touch-none"
              >
                <defs>
                  <marker
                    id="sim-arrow-blue"
                    viewBox="0 0 10 10"
                    refX="18"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#1e3a8a" />
                  </marker>
                  <marker
                    id="sim-arrow-amber"
                    viewBox="0 0 10 10"
                    refX="18"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#3b5998" />
                  </marker>
                  <marker
                    id="sim-arrow-muted"
                    viewBox="0 0 10 10"
                    refX="18"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#6b84a6" />
                  </marker>
                  <marker
                    id="sim-arrow-dep"
                    viewBox="0 0 10 10"
                    refX="18"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#4338ca" />
                  </marker>
                  <marker
                    id="sim-arrow-glow"
                    viewBox="0 0 10 10"
                    refX="18"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0284c7" />
                  </marker>
                </defs>

                <g ref={zoomLayerRef} style={{ willChange: 'transform' }}>
                  {renderedSvgLayers}
                </g>
              </svg>
            </div>

            {/* Practiced / Mastered Node Hover Micro-Interaction Card (Isolated ref updates — zero graph re-renders) */}
            <TopologyHoverCard ref={hoverCardRef} maxWidthRef={containerWidthRef} />

            {/* Bottom-right mobile-friendly touch zoom & expand buttons (44x44px hitboxes on mobile) */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-xs">
              <button
                type="button"
                onClick={() => handleZoomBy(1.25)}
                aria-label="放大拓扑图"
                className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:bg-slate-200 cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleZoomBy(0.8)}
                aria-label="缩小拓扑图"
                className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:bg-slate-200 cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => fitToView(true)}
                aria-label="适应屏幕尺寸"
                className="flex h-10 px-2.5 sm:h-8 sm:px-2 items-center justify-center gap-1 rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-800 hover:bg-slate-200 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>全览</span>
              </button>
            </div>

            {/* Bottom-left subtle canvas status strip */}
            <div className="pointer-events-none absolute bottom-3 left-3 max-w-[65%] rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] text-slate-600 shadow-xs truncate">
              {selectedEdge ? (
                <span>
                  连线：
                  <b className={selectedEdge.kind === 'dep' ? 'text-indigo-700' : 'text-blue-700'}>
                    {selectedEdge.kind === 'dep'
                      ? `前置依赖弧（支撑 ${Math.round((selectedEdge.supportStrength ?? 0.65) * 100)}%）`
                      : selectedEdge.kind === 'cross'
                      ? '跨科同构桥'
                      : '知识点因果'}
                  </b>
                </span>
              ) : showDependencies ? (
                <span>
                  知识依赖弧已开启 ·{' '}
                  <b className="text-indigo-700">弧线粗细与引力 = 四川考纲前置支撑强度</b>
                </span>
              ) : selectedAtom ? (
                <span>
                  3层公式：<b className="text-blue-700"><SciText text={selectedAtom.label} /></b> ·{' '}
                  <b className="font-mono-num text-cyan-800">{selectedAtom.textbookRef.pages}</b> ·{' '}
                  <span className="text-indigo-700 font-semibold">{selectedAtom.highFreqExams.frequencyTier}</span>
                </span>
              ) : selectedBranch ? (
                <span>
                  2层原子：<b className="text-blue-700"><SciText text={selectedBranch.label} /></b> ·{' '}
                  <b className="font-mono-num text-cyan-800">{selectedBranch.atoms.length}公式点</b>
                </span>
              ) : (
                <span>
                  0层学科→1层第{selectedLesson.no}讲 ·{' '}
                  <b className="text-blue-700">{selectedBranches.length}</b>二级原子 /{' '}
                  <b className="text-cyan-700 font-mono-num">
                    {selectedBranches.reduce((a, b) => a + b.atoms.length, 0)}
                  </b>
                  三级公式
                </span>
              )}
            </div>
          </div>

          {/* Mobile Quick Action Strip right under Canvas */}
          <div className="flex xl:hidden items-center justify-between gap-2 border-t border-slate-200 bg-white px-3.5 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <LessonDiagramThumb lessonId={selectedLesson.id} subject={selectedLesson.chain} size="sm" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">
                  第 {selectedLesson.no} 讲 · <SciText text={selectedLesson.short || selectedLesson.title} />
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {selectedAtom ? (
                    <>
                      三级公式点：<SciText text={selectedAtom.label} /> ({selectedAtom.textbookRef.pages})
                    </>
                  ) : (
                    `${selectedBranches.length} 二级原子点 / ${selectedBranches.reduce((a, b) => a + b.atoms.length, 0)} 三级公式点`
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={scrollToInspectorOnMobile}
              className="shrink-0 min-h-[36px] rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              看公式与页码
            </button>
          </div>
        </div>

        {/* Right Inspector: Always Shows Diagram + Deep Sub-Points + Real Exams */}
        <div
          ref={inspectorRef}
          className="xl:col-span-5 2xl:col-span-4 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden"
        >
          {edgeDetailInfo ? (
            /* ---------- EDGE CLICK DETAIL INSPECTOR ---------- */
            <div className="divide-y divide-slate-100">
              <div className="p-4 sm:p-5 bg-blue-50/40 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800">
                    <Link2 className="h-4 w-4" />
                    <span>
                      {edgeDetailInfo.edge.kind === 'dep'
                        ? '四川高考章节前置知识依赖弧'
                        : edgeDetailInfo.edge.kind === 'cross'
                        ? '跨学科底层同构连接线详情'
                        : edgeDetailInfo.edge.kind === 'sub'
                        ? '细分知识树节点关联详情'
                        : '知识点因果演化连接线详情'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedEdgeId(null)}
                    className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    返回节点总览
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {edgeDetailInfo.srcLesson ? (
                    <button
                      type="button"
                      onClick={() => handleJumpToNode(edgeDetailInfo.srcLesson!.id)}
                      className="rounded-lg border border-slate-200 bg-white p-2.5 text-left hover:border-blue-400 cursor-pointer flex items-center gap-2"
                    >
                      <LessonDiagramThumb
                        lessonId={edgeDetailInfo.srcLesson.id}
                        subject={edgeDetailInfo.srcLesson.chain}
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-slate-500">
                          {edgeDetailInfo.edge.kind === 'dep' ? '前置支撑章节' : '起点'}
                        </div>
                        <div className="text-xs font-bold text-blue-700 truncate">
                          第{edgeDetailInfo.srcLesson.no}讲 {edgeDetailInfo.srcLesson.short || edgeDetailInfo.srcLesson.title}
                        </div>
                      </div>
                    </button>
                  ) : (
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs font-bold text-slate-800">
                      学科枢纽入口
                    </div>
                  )}

                  {edgeDetailInfo.tgtLesson && (
                    <button
                      type="button"
                      onClick={() => handleJumpToNode(edgeDetailInfo.tgtLesson!.id)}
                      className="rounded-lg border border-slate-200 bg-white p-2.5 text-left hover:border-blue-400 cursor-pointer flex items-center gap-2"
                    >
                      <LessonDiagramThumb
                        lessonId={edgeDetailInfo.tgtLesson.id}
                        subject={edgeDetailInfo.tgtLesson.chain}
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-slate-500">
                          {edgeDetailInfo.edge.kind === 'dep' ? '后续受支撑章节' : '终点'}
                        </div>
                        <div className="text-xs font-bold text-emerald-700 truncate">
                          第{edgeDetailInfo.tgtLesson.no}讲 {edgeDetailInfo.tgtLesson.short || edgeDetailInfo.tgtLesson.title}
                        </div>
                      </div>
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-[540px] overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
                {edgeDetailInfo.edge.kind === 'dep' && edgeDetailInfo.edge.supportStrength !== undefined && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-indigo-900">
                        四川高考前置支撑度 · {edgeDetailInfo.edge.supportTier}
                      </span>
                      <span className="font-mono-num font-bold text-indigo-700">
                        {Math.round(edgeDetailInfo.edge.supportStrength * 100)}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.round(edgeDetailInfo.edge.supportStrength * 100)}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 font-mono-num">
                      <span>
                        物理引力系数 {(0.12 + Math.pow(edgeDetailInfo.edge.supportStrength, 1.35) * 0.78).toFixed(2)}
                      </span>
                      <span>
                        目标间距 {Math.round(285 - edgeDetailInfo.edge.supportStrength * 140)} px
                      </span>
                      <span>
                        关联考纲分重 {edgeDetailInfo.srcChaps.reduce((s, c) => s + c.chapter.w, 0) + edgeDetailInfo.tgtChaps.reduce((s, c) => s + c.chapter.w, 0)}
                      </span>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-blue-200 bg-white p-3.5 space-y-1.5">
                  <div className="font-bold text-slate-900">具体关联知识点脉络</div>
                  <p className="leading-relaxed text-slate-700"><SciText text={edgeDetailInfo.edge.why} /></p>
                </div>

                {edgeDetailInfo.edge.crossLink && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-2.5">
                    <div className="font-bold text-amber-900 flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5" />
                      <span>第一性原理同构：<SciText text={edgeDetailInfo.edge.crossLink.concept} /></span>
                    </div>
                    <p className="leading-relaxed text-slate-700"><SciText text={edgeDetailInfo.edge.crossLink.insight} /></p>
                    <div className="grid grid-cols-1 gap-2 rounded-lg border border-amber-200/80 bg-white p-2.5">
                      <div>
                        <span className="font-bold text-blue-700">
                          {edgeDetailInfo.edge.crossLink.formulaMap.leftLabel}：
                        </span>
                        <span className="font-mono-num text-slate-800">
                          <SciText text={edgeDetailInfo.edge.crossLink.formulaMap.leftExpr} />
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-emerald-700">
                          {edgeDetailInfo.edge.crossLink.formulaMap.rightLabel}：
                        </span>
                        <span className="font-mono-num text-slate-800">
                          <SciText text={edgeDetailInfo.edge.crossLink.formulaMap.rightExpr} />
                        </span>
                      </div>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-white p-2.5 text-emerald-900 font-medium">
                      考场迁移破题术：<SciText text={edgeDetailInfo.edge.crossLink.examTransfer} />
                    </div>
                  </div>
                )}

                {edgeDetailInfo.examPairs.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5 text-orange-700" /> 该知识链高频真题实证
                    </div>
                    {edgeDetailInfo.examPairs.map(({ year, item, owner }) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-blue-700">
                            {year} 真题第 {item.no} 题（第 {owner.no} 讲）
                          </span>
                          {onOpenRealExam && (
                            <button
                              type="button"
                              onClick={() => onOpenRealExam(String(year), owner.id)}
                              className="font-semibold text-cyan-700 hover:underline cursor-pointer"
                            >
                              去盲做 →
                            </button>
                          )}
                        </div>
                        <p className="text-slate-800 line-clamp-2 leading-relaxed"><SciText text={item.q} /></p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ---------- NODE AUTO-HIGHLIGHT & DIAGRAM INSPECTOR ---------- */
            <div>
              {/* Node Header with Visual Thumbnail */}
              <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
                <div className="flex items-start gap-3">
                  <LessonDiagramThumb
                    lessonId={selectedLesson.id}
                    subject={selectedLesson.chain}
                    size="md"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="rounded px-2 py-0.5 font-mono-num font-bold"
                          style={{
                            backgroundColor: SUBJECT_BG[selectedLesson.chain],
                            color: SUBJECT_INK[selectedLesson.chain],
                          }}
                        >
                          第 {selectedLesson.no} 讲 · {SUBJECTS[selectedLesson.chain].name}
                        </span>
                        <span className="font-mono-num text-slate-500">
                          {selectedLesson.mins} min
                        </span>
                      </div>
                      <span
                        className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: selectedMastery.badgeBg,
                          color: selectedMastery.text,
                        }}
                      >
                        <span>{selectedMastery.symbol}</span>
                        <span>{selectedMastery.label}</span>
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      <SciText text={selectedLesson.title} />
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600"><SciText text={selectedLesson.sub} /></p>
                  </div>
                </div>

                {/* Selected Tertiary Formula Leaf Callout (when clicked in SVG) */}
                {selectedAtom && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-blue-800">当前聚焦叶子节点（{selectedAtom.nodeTier}）</span>
                      <button
                        type="button"
                        onClick={() => setSelectedAtom(null)}
                        className="text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        清除聚焦
                      </button>
                    </div>
                    <LeafVisualPlaceholderCard
                      leaf={selectedAtom}
                      masteryVal={
                        selectedAtom.chapId && selectedAtom.ptIdx !== undefined
                          ? state.pts[`${selectedAtom.chapId}:${selectedAtom.ptIdx}`] || 0
                          : 0
                      }
                      onToggleMastery={
                        selectedAtom.chapId && selectedAtom.ptIdx !== undefined && onTogglePoint
                          ? () => onTogglePoint(selectedAtom.chapId!, selectedAtom.ptIdx!)
                          : undefined
                      }
                    />
                  </div>
                )}

                {/* Selected Secondary Atom Callout (when Secondary Node clicked in SVG without leaf) */}
                {!selectedAtom && selectedBranch && (
                  <div className="rounded-lg border border-cyan-200 bg-cyan-50/50 p-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-cyan-900">
                        {selectedBranch.nodeTier}：<SciText text={selectedBranch.label} />
                        {selectedBranch.isExpandedJsonNode && (
                          <span className="ml-1.5 text-[10px] font-semibold text-indigo-700">· JSON扩充</span>
                        )}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-cyan-800">
                        {selectedBranch.textbookRef.pages}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-700">
                      教材位置：{selectedBranch.textbookRef.book} · {selectedBranch.textbookRef.section}（{selectedBranch.textbookRef.anchor}）
                    </div>
                    <div className="text-[11px] text-indigo-800">
                      高频关联：{Array.from(new Set(selectedBranch.atoms.flatMap((a) => a.highFreqExams.examTags))).slice(0, 4).join(' · ')}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <MicroSlotBadge
                        visual={selectedBranch.visualPlaceholder}
                        subject={selectedBranch.subjectKey}
                      />
                      <span className="text-[11px] font-semibold text-blue-700">
                        下方含 {selectedBranch.atoms.length} 个三级应用公式点
                      </span>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectLesson(selectedLesson.id)}
                    className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>进入第 {selectedLesson.no} 讲精讲</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleLessonExpand(selectedLesson.id)}
                    className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {expandedLessonIds[selectedLesson.id] ? (
                      <Minus className="h-3.5 w-3.5 text-blue-600" />
                    ) : (
                      <Plus className="h-3.5 w-3.5 text-blue-600" />
                    )}
                    <span>{expandedLessonIds[selectedLesson.id] ? '收起子树' : '展开子树'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLessonDone(selectedLesson.id)}
                    className={`min-h-[38px] inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                      selectedMastery.done
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{selectedMastery.done ? '已学完' : '打卡'}</span>
                  </button>
                </div>
              </div>

              {/* Inspector Sub-Tabs */}
              <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setInspectorTab('overview')}
                  className={`py-2.5 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
                    inspectorTab === 'overview'
                      ? 'border-blue-600 bg-white text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  原理图解 & 真题
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('atoms')}
                  className={`py-2.5 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
                    inspectorTab === 'atoms'
                      ? 'border-blue-600 bg-white text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  原子公式树 ({selectedBranches.length}·{selectedBranches.reduce((a, b) => a + b.atoms.length, 0)})
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('links')}
                  className={`py-2.5 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
                    inspectorTab === 'links'
                      ? 'border-blue-600 bg-white text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  关联连线 (
                  {selectedConns.incoming.length +
                    selectedConns.outgoing.length +
                    selectedConns.crossLinks.length}
                  )
                </button>
              </div>

              {/* Inspector Body */}
              <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
                {inspectorTab === 'overview' ? (
                  <>
                    {/* Step 1: Intuitive Core Principle & Nail */}
                    <div className="p-4 bg-white space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-blue-900">1. 一句话抓本质（先通直觉）</span>
                        <span className="font-mono-num text-slate-400">
                          {getDistilledLessonMethod(selectedLesson).bookRef}
                        </span>
                      </div>
                      <p className="text-[13px] font-medium text-slate-900 leading-relaxed">
                        <SciText text={selectedDeepGuide.firstPrinciple} />
                      </p>
                      {selectedLesson.nail && (
                        <p className="text-xs text-slate-600 leading-relaxed">
                          <span className="font-semibold text-slate-800">核心结论：</span>
                          <SciText text={selectedLesson.nail} />
                        </p>
                      )}
                    </div>

                    {/* Step 2: Interactive Diagram + Misconception vs Truth Contrast */}
                    <div className="p-3.5 bg-slate-50/50 space-y-3">
                      {currentLessonVisual && (
                        <LessonVisual
                          kind={currentLessonVisual.kind}
                          title={currentLessonVisual.title}
                          caption={currentLessonVisual.cap}
                        />
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                        <div className="rounded-lg border border-red-200/80 bg-white p-2.5 space-y-1">
                          <div className="font-semibold text-red-700">× 常见直觉误区</div>
                          <p className="text-slate-600 leading-relaxed">
                            <SciText text={selectedDeepGuide.contrast.wrongIntuition} />
                          </p>
                        </div>
                        <div className="rounded-lg border border-emerald-200/80 bg-white p-2.5 space-y-1">
                          <div className="font-semibold text-emerald-700">✓ 底层严谨真相</div>
                          <p className="text-slate-700 leading-relaxed">
                            <SciText text={selectedDeepGuide.contrast.rigorousTruth} />
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Step 3: Trigger -> Action -> Formula Stream */}
                    <div className="p-4 bg-white space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">3. 看见条件 → 顺流列式</span>
                        <button
                          type="button"
                          onClick={() => setInspectorTab('atoms')}
                          className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          全部 {selectedBranches.length} 组公式树 →
                        </button>
                      </div>
                      <div className="space-y-2">
                        {selectedDeepGuide.triggers.slice(0, 3).map((trg, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1"
                          >
                            <div className="text-[11px] font-semibold text-blue-900">
                              看见：<SciText text={trg.cue} />
                            </div>
                            <div className="text-[11px] text-slate-700 leading-relaxed">
                              动作：<SciText text={trg.action} />
                            </div>
                          </div>
                        ))}
                      </div>
                      {selectedBranches.length > 0 && (
                        <div className="pt-1 space-y-1.5">
                          <div className="text-[11px] font-semibold text-slate-500">
                            本讲核心公式速览（点击查看详细教材页码）
                          </div>
                          <div className="space-y-1.5">
                            {selectedBranches.slice(0, 2).flatMap((br) => br.atoms.slice(0, 2)).map((atom) => (
                              <button
                                key={atom.id}
                                type="button"
                                onClick={() => {
                                  setSelectedAtom(atom);
                                  setInspectorTab('atoms');
                                }}
                                className="w-full text-left rounded-lg border border-slate-200 bg-white px-2.5 py-2 hover:border-blue-400 transition-colors cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-semibold text-slate-900 truncate"><SciText text={atom.label} /></span>
                                  <span className="font-mono-num text-blue-800 shrink-0">{atom.textbookRef.pages}</span>
                                </div>
                                <div className="font-mono-num text-[11px] text-blue-700 mt-0.5 truncate">
                                  <SciText text={atom.formula} />
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Step 4: Auto-Highlighted Linked Real Exams & Drills */}
                    <div className="p-4 bg-blue-50/35 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                          <Target className="h-3.5 w-3.5 text-blue-700" />
                          <span>
                            4. 实证真题与特训（{selectedConns.allRealItems.length} 真题 +{' '}
                            {selectedConns.drills.length} 特训）
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setBlindExamInInspector((v) => !v)}
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                              blindExamInInspector
                                ? 'border-amber-400 bg-amber-50 text-amber-800'
                                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {blindExamInInspector ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            <span>{blindExamInInspector ? '盲做中' : '盲做'}</span>
                          </button>
                          {onOpenRealExam && selectedConns.allRealItems[0] && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenRealExam(
                                  String(selectedConns.allRealItems[0].year),
                                  selectedLesson.id
                                )
                              }
                              className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                            >
                              进真题库 →
                            </button>
                          )}
                        </div>
                      </div>

                      {selectedConns.allRealItems.length === 0 && selectedConns.drills.length === 0 ? (
                        <p className="text-xs text-slate-500">暂无直接挂载题目。</p>
                      ) : (
                        <div className="space-y-2">
                          {(showAllInspectorExams
                            ? selectedConns.allRealItems.slice(0, 6)
                            : selectedConns.allRealItems.slice(0, 3)
                          ).map(({ year, item, materialTitle }) => {
                            const key = `real:${item.id}`;
                            const isOpen = expandedExamKey === key;
                            const recorded = state.real[item.id];
                            const answered = recorded !== undefined;
                            const isMulti = item.type === 'multi';
                            const draftArr = multiDraft[item.id] || [];
                            const correctSet = Array.isArray(item.a) ? item.a : [item.a as number];
                            const pickedSet = Array.isArray(recorded)
                              ? recorded
                              : typeof recorded === 'number'
                              ? [recorded]
                              : [];
                            const isRight =
                              answered &&
                              correctSet.length === pickedSet.length &&
                              correctSet.every((v) => pickedSet.includes(v));

                            return (
                              <div key={key} className="rounded-lg border border-blue-200 bg-white overflow-hidden shadow-xs">
                                <button
                                  type="button"
                                  onClick={() => setExpandedExamKey(isOpen ? null : key)}
                                  className="w-full p-2.5 text-left hover:bg-blue-50/40 cursor-pointer flex items-start justify-between gap-2"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-1.5 text-[11px]">
                                      <span className="font-mono-num font-bold text-blue-700">
                                        {blindExamInInspector && !answered ? '盲做真题' : `${year} 真题 · 第 ${item.no} 题`}
                                      </span>
                                      {answered && (
                                        <span className={`font-bold ${isRight ? 'text-emerald-700' : 'text-red-600'}`}>
                                          {isRight ? '✓ 正确' : '× 错题'}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs font-medium text-slate-900 line-clamp-2 leading-relaxed">
                                      <SciText text={item.q} />
                                    </p>
                                  </div>
                                  {isOpen ? (
                                    <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                                  )}
                                </button>

                                {isOpen && (
                                  <div className="border-t border-slate-100 bg-slate-50/60 p-3 space-y-2.5 text-xs">
                                    {materialTitle && (
                                      <div className="text-[11px] font-semibold text-slate-500">材料：<SciText text={materialTitle} /></div>
                                    )}
                                    <p className="whitespace-pre-wrap leading-relaxed text-slate-900"><SciText text={item.q} /></p>
                                    {item.type !== 'open' && item.opts && onAnswerRealMcq ? (
                                      <div className="space-y-1.5">
                                        {item.opts.map((opt, oi) => {
                                          const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                                          let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                                          if (answered) {
                                            if (correctSet.includes(oi))
                                              cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                                            else if (pickedSet.includes(oi))
                                              cls = 'border-red-400 bg-red-50 text-red-900';
                                            else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                                          } else if (isMulti && draftArr.includes(oi)) {
                                            cls = 'border-blue-600 bg-blue-50 text-blue-900 font-semibold';
                                          }
                                          return (
                                            <button
                                              key={oi}
                                              type="button"
                                              disabled={answered}
                                              onClick={() => {
                                                if (isMulti) {
                                                  setMultiDraft((p) => {
                                                    const cur = p[item.id] || [];
                                                    const next = cur.includes(oi)
                                                      ? cur.filter((x) => x !== oi)
                                                      : [...cur, oi].sort((a, b) => a - b);
                                                    return { ...p, [item.id]: next };
                                                  });
                                                } else {
                                                  onAnswerRealMcq(item, year, oi);
                                                }
                                              }}
                                              className={`w-full rounded border px-2.5 py-1.5 text-left flex items-start gap-1.5 ${cls} ${
                                                answered ? 'cursor-default' : 'cursor-pointer'
                                              }`}
                                            >
                                              <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                                              <span><SciText text={opt} /></span>
                                            </button>
                                          );
                                        })}
                                        {isMulti && !answered && (
                                          <button
                                            type="button"
                                            disabled={draftArr.length === 0}
                                            onClick={() => onAnswerRealMcq(item, year, draftArr)}
                                            className="rounded bg-blue-600 px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-50 cursor-pointer"
                                          >
                                            提交多选
                                          </button>
                                        )}
                                        {answered && (
                                          <div className="rounded border border-slate-200 bg-white p-2 space-y-1">
                                            <div className="font-bold text-emerald-700">
                                              答案：{correctSet.map((i) => ['A', 'B', 'C', 'D'][i]).join('')}
                                            </div>
                                            <p className="text-slate-700 leading-relaxed"><SciText text={item.why} /></p>
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <div className="rounded border border-slate-200 bg-white p-2.5 space-y-1">
                                        <div className="font-bold text-emerald-700">参考答案：</div>
                                        <p className="whitespace-pre-wrap text-slate-800"><SciText text={String(item.a)} /></p>
                                        {item.why && (
                                          <p className="text-slate-600 pt-1 border-t border-slate-100"><SciText text={item.why} /></p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {(showAllInspectorExams
                            ? selectedConns.drills
                            : selectedConns.drills.slice(0, 2)
                          ).map((d) => {
                            const key = `drill:${d.id}`;
                            const isOpen = expandedExamKey === key;
                            const ans = state.drill[d.id];
                            return (
                              <div key={key} className="rounded-lg border border-orange-200 bg-white overflow-hidden shadow-xs">
                                <button
                                  type="button"
                                  onClick={() => setExpandedExamKey(isOpen ? null : key)}
                                  className="w-full p-2.5 text-left hover:bg-orange-50/40 cursor-pointer flex items-start justify-between gap-2"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-1.5 text-[11px]">
                                      <span className="font-bold text-orange-700">
                                        {blindExamInInspector && !ans
                                          ? '盲做对标特训'
                                          : `四川特训 · ${d.tag}（${d.difficulty}）`}
                                      </span>
                                      {ans && (
                                        <span className={`font-bold ${ans.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                                          {ans.ok ? '✓ 正确' : '× 错题'}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs font-medium text-slate-900 line-clamp-2 leading-relaxed"><SciText text={d.q} /></p>
                                  </div>
                                  {isOpen ? (
                                    <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                                  )}
                                </button>

                                {isOpen && (
                                  <div className="border-t border-slate-100 bg-slate-50/60 p-3 space-y-2.5 text-xs">
                                    <p className="leading-relaxed text-slate-900"><SciText text={d.q} /></p>
                                    {onAnswerDrill && (
                                      <div className="space-y-1.5">
                                        {d.opts.map((opt, oi) => {
                                          const letter = ['A', 'B', 'C', 'D'][oi];
                                          const picked = ans?.picked === oi;
                                          const correct = oi === d.a;
                                          let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                                          if (ans) {
                                            if (correct)
                                              cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                                            else if (picked)
                                              cls = 'border-red-400 bg-red-50 text-red-900';
                                            else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                                          }
                                          return (
                                            <button
                                              key={oi}
                                              type="button"
                                              disabled={Boolean(ans)}
                                              onClick={() => onAnswerDrill(d, oi)}
                                              className={`w-full rounded border px-2.5 py-1.5 text-left flex items-start gap-1.5 ${cls} ${
                                                ans ? 'cursor-default' : 'cursor-pointer'
                                              }`}
                                            >
                                              <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                                              <span><SciText text={opt} /></span>
                                            </button>
                                          );
                                        })}
                                        {ans && (
                                          <div className="rounded border border-slate-200 bg-white p-2 space-y-1">
                                            <p className="text-slate-700 leading-relaxed"><SciText text={d.why} /></p>
                                            <p className="text-amber-800 font-medium">避坑：<SciText text={d.pitfall} /></p>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          {(selectedConns.allRealItems.length > 3 || selectedConns.drills.length > 2) && (
                            <button
                              type="button"
                              onClick={() => setShowAllInspectorExams((v) => !v)}
                              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-blue-800 hover:bg-slate-50 cursor-pointer"
                            >
                              {showAllInspectorExams ? '收起部分题目' : '展开全部关联真题与特训'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                ) : inspectorTab === 'atoms' ? (
                  /* ---------- 2层「二级原子知识点」 -> 3层「三级应用公式点」 ---------- */
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-cyan-700" />
                        <span>
                          第 {selectedLesson.no} 讲 · {selectedBranches.length} 二级原子点 /{' '}
                          {selectedBranches.reduce((a, b) => a + b.atoms.length, 0)} 三级公式点
                        </span>
                      </div>
                      {onOpenSyllabus && (
                        <button
                          type="button"
                          onClick={() => onOpenSyllabus(selectedLesson.chain)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-800 hover:underline cursor-pointer"
                        >
                          <Compass className="h-3 w-3" />
                          <span>考纲清单</span>
                        </button>
                      )}
                    </div>

                    {selectedChapters.length > 0 && (
                      <div className="rounded-lg border border-cyan-200 bg-cyan-50/40 p-2.5 text-[11px] text-cyan-900">
                        教材总映射：{selectedChapters.map((c) => `${c.chapter.book}「${c.chapter.name}」`).join('；')}
                      </div>
                    )}

                    {/* Quick branch filter chips for snappy mobile browsing */}
                    {selectedBranches.length > 1 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        <button
                          type="button"
                          onClick={() => setInspectorBranchFilterId(null)}
                          className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                            !inspectorBranchFilterId
                              ? 'border-cyan-600 bg-cyan-600 text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          全部 ({selectedBranches.length}组)
                        </button>
                        {selectedBranches.map((br) => (
                          <button
                            key={br.id}
                            type="button"
                            onClick={() =>
                              setInspectorBranchFilterId((cur) => (cur === br.id ? null : br.id))
                            }
                            className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              inspectorBranchFilterId === br.id
                                ? 'border-cyan-600 bg-cyan-50 text-cyan-900'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <SciText text={truncateSciLabel(br.label, 11)} /> ({br.atoms.length})
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="space-y-3">
                      {(inspectorBranchFilterId
                        ? selectedBranches.filter((b) => b.id === inspectorBranchFilterId)
                        : selectedBranches
                      ).map((br) => {
                        const isBranchExpandedInGraph = depth === 3 || !!expandedBranchIds[br.id];
                        return (
                          <div
                            key={br.id}
                            className={`rounded-xl border p-3 space-y-2.5 text-xs ${
                              selectedBranch?.id === br.id
                                ? 'border-cyan-400 bg-cyan-50/30'
                                : 'border-slate-200 bg-slate-50/70'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span className="font-bold text-cyan-800">{br.nodeTier}</span>
                                  <span className="text-slate-300">·</span>
                                  <span className="font-mono-num font-bold text-slate-700">
                                    {br.textbookRef.pages}
                                  </span>
                                </div>
                                <div className="font-bold text-slate-900"><SciText text={br.label} /></div>
                                <div className="text-[11px] text-slate-600">
                                  {br.textbookRef.book} · <SciText text={br.textbookRef.section} />
                                </div>
                                <MicroSlotBadge
                                  visual={br.visualPlaceholder}
                                  subject={br.subjectKey}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setDepth((d) => (d < 2 ? 2 : d));
                                  setExpandedLessonIds((p) => ({ ...p, [br.lessonId]: true }));
                                  toggleBranchExpand(br.id);
                                  setSelectedBranch(br);
                                }}
                                className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                              >
                                {isBranchExpandedInGraph ? '图上已展开' : '在图中展开'}
                              </button>
                            </div>

                            <div className="space-y-2">
                              {br.atoms.map((atom) => {
                                const hasPt = atom.chapId !== undefined && atom.ptIdx !== undefined;
                                const val = hasPt
                                  ? (state.pts[`${atom.chapId}:${atom.ptIdx}`] || 0)
                                  : 0;
                                const isSel = selectedAtom?.id === atom.id;

                                return (
                                  <div
                                    key={atom.id}
                                    onClick={() => {
                                      setSelectedAtom(atom);
                                      setSelectedBranch(br);
                                    }}
                                    className={`cursor-pointer rounded-xl transition-all ${
                                      isSel ? 'ring-2 ring-blue-500' : ''
                                    }`}
                                  >
                                    <LeafVisualPlaceholderCard
                                      leaf={atom}
                                      masteryVal={val}
                                      onToggleMastery={
                                        hasPt && onTogglePoint
                                          ? () => onTogglePoint(atom.chapId!, atom.ptIdx!)
                                          : undefined
                                      }
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* ---------- CLICKABLE EDGES LIST WITH DIAGRAMS ---------- */
                  <div className="p-4 space-y-4">
                    {selectedConns.crossLinks.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5" /> 跨科底层同构连线
                        </div>
                        {selectedConns.crossLinks.map((cl) => {
                          const edgeObj = linkById[`cross:${cl.id}`];
                          const peerId = cl.from === selectedLesson.id ? cl.to : cl.from;
                          const peer = LESSON_MAP[peerId];
                          return (
                            <div
                              key={cl.id}
                              onClick={() => edgeObj && handleSelectEdge(edgeObj)}
                              className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-1.5 text-xs hover:border-amber-400 cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-amber-900"><SciText text={cl.concept} /></span>
                                {peer && (
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 shrink-0">
                                    <LessonDiagramThumb lessonId={peer.id} subject={peer.chain} />
                                    <span>↔ 第{peer.no}讲</span>
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-700 leading-relaxed"><SciText text={cl.insight} /></p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-blue-800">
                        ← 上游前置连线（{selectedConns.incoming.length}）
                      </div>
                      {selectedConns.incoming.length === 0 ? (
                        <p className="text-xs text-slate-500">本讲为本支线根基起点模块。</p>
                      ) : (
                        selectedConns.incoming.map((inc) => {
                          const edgeObj =
                            linkById[`causal:${inc.lesson.id}->${selectedLesson.id}`] ||
                            linkById[`dep:${inc.lesson.id}->${selectedLesson.id}`];
                          return (
                            <div
                              key={inc.lesson.id}
                              onClick={() => edgeObj && handleSelectEdge(edgeObj)}
                              className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs hover:border-blue-400 cursor-pointer flex items-start gap-2.5"
                            >
                              <LessonDiagramThumb lessonId={inc.lesson.id} subject={inc.lesson.chain} />
                              <div>
                                <div className="font-bold text-blue-700">
                                  第 {inc.lesson.no} 讲 <SciText text={inc.lesson.short || inc.lesson.title} /> → 本讲
                                </div>
                                <div className="text-[11px] text-slate-600 mt-0.5"><SciText text={inc.why} /></div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-emerald-800">
                        → 下游衍生连线（{selectedConns.outgoing.length}）
                      </div>
                      {selectedConns.outgoing.length === 0 ? (
                        <p className="text-xs text-slate-500">本讲为该板块综合收口节点。</p>
                      ) : (
                        selectedConns.outgoing.map((out) => {
                          const edgeObj =
                            linkById[`causal:${selectedLesson.id}->${out.lesson.id}`] ||
                            linkById[`dep:${selectedLesson.id}->${out.lesson.id}`];
                          return (
                            <div
                              key={out.lesson.id}
                              onClick={() => edgeObj && handleSelectEdge(edgeObj)}
                              className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs hover:border-emerald-400 cursor-pointer flex items-start gap-2.5"
                            >
                              <LessonDiagramThumb lessonId={out.lesson.id} subject={out.lesson.chain} />
                              <div>
                                <div className="font-bold text-emerald-700">
                                  本讲 → 第 {out.lesson.no} 讲 <SciText text={out.lesson.short || out.lesson.title} />
                                </div>
                                <div className="text-[11px] text-slate-600 mt-0.5"><SciText text={out.why} /></div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
