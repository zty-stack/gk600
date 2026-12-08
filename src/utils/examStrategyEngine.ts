import {
  REAL_EXAMS,
  SUBJECTS,
  clamp,
  isOfficialOrSupplementItem,
  mergeRealExamsWithInjected,
} from '../data/curriculum';
import {
  BattleSheetSummary,
  ExamStrategyPlan,
  ExamStrategySegment,
  NationalBaselineStatItem,
  PaperStrategyId,
  PersonalSpeedProfile,
  RealExamItem,
  SpeedCurvePoint,
  SubjectKey,
  TimeoutBlackHoleItem,
  TrapType,
  WorkbenchState,
} from '../types/workbench';
import { computeDigitalTwinSnapshot } from './digitalTwinEngine';
import { computeErrorImmunitySnapshot } from './errorImmunityEngine';

export const PAPER_STRATEGY_META: Record<
  PaperStrategyId,
  { title: string; subtitle: string; fullScore: number; totalMinutes: number; subj?: SubjectKey }
> = {
  chinese: {
    title: '语文（150分 · 150分钟）',
    subtitle: '全国二卷 23 题节奏分配 · 现代文文本锚点 + 文言翻译踩分 + 50 分钟作文保底',
    fullScore: 150,
    totalMinutes: 150,
    subj: 'chinese',
  },
  math: {
    title: '数学（150分 · 120分钟）',
    subtitle: '全国二卷 8+3+3+5 结构时间切分 · 第8/11/14/19题止损与大题步骤护城河',
    fullScore: 150,
    totalMinutes: 120,
    subj: 'math',
  },
  english: {
    title: '英语（150分 · 120分钟）',
    subtitle: '全国二卷限时配速 · 听力后 22 分钟锁定阅读 C/D + 40 分钟双作文精写留白',
    fullScore: 150,
    totalMinutes: 120,
    subj: 'english',
  },
  phy: {
    title: '物理（100分 · 75分钟）',
    subtitle: '四川 3+1+2 物理独立卷 · 实验斜率精度 + 计算题多问原始公式抢分止损',
    fullScore: 100,
    totalMinutes: 75,
    subj: 'phy',
  },
  chem: {
    title: '化学（100分 · 75分钟）',
    subtitle: '75分钟四道大题压缩战 · 工艺流程防恋战 + 方程式条件/配平扫描',
    fullScore: 100,
    totalMinutes: 75,
    subj: 'chem',
  },
  bio: {
    title: '生物（100分 · 75分钟）',
    subtitle: '高速选择留足实验表达时间 · 遗传概率限时割舍与教材黑体字核验',
    fullScore: 100,
    totalMinutes: 75,
    subj: 'bio',
  },
  lizong150: {
    title: '理综联考统筹（300分 · 150分钟）',
    subtitle: '适用川内名市三科合卷模考 · 前42分钟客观红线与按强弱动态定制切科顺序',
    fullScore: 300,
    totalMinutes: 150,
  },
};

export function getLatestSubjectBaseline(
  paperId: PaperStrategyId,
  state: WorkbenchState
): number {
  const latest =
    state.exams.length > 0 ? (state.exams[state.exams.length - 1]?.scores ?? state.base) : state.base;
  if (paperId === 'lizong150') {
    return (
      (Number(latest.phy) || 0) + (Number(latest.chem) || 0) + (Number(latest.bio) || 0)
    );
  }
  return Number(latest[paperId]) || 0;
}

function classifyBracket(ratio: number): {
  code: 'foundation' | 'control' | 'sprint985' | 'top';
  label: string;
} {
  if (ratio < 0.65) {
    return { code: 'foundation', label: '夯基抢分档（重保底稳拿，果断割舍偏难压轴）' };
  }
  if (ratio < 0.78) {
    return { code: 'control', label: '中档稳健档（狠抓中档全对率，压轴只取第(1)问）' };
  }
  if (ratio < 0.88) {
    return { code: 'sprint985', label: '高分冲刺档（压缩基础题耗时，抢出 20+ 分钟攻压轴(2)问）' };
  }
  return { code: 'top', label: '满分清零档（全卷高速零失误，重点攻克压轴后两问构造）' };
}

function buildSegmentsWithTimeline(
  rawSegments: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[]
): ExamStrategySegment[] {
  let cursor = 0;
  return rawSegments.map((seg, i) => {
    cursor += seg.allocatedMinutes;
    return {
      ...seg,
      orderIdx: i + 1,
      cumulativeEndMinute: cursor,
    };
  });
}

function getTargetSubjectsForPaper(paperId: PaperStrategyId): SubjectKey[] {
  if (paperId === 'lizong150') return ['phy', 'chem', 'bio'];
  return [paperId];
}

function classifyBankItemBucket(
  item: RealExamItem,
  paperId: PaperStrategyId
): 'single' | 'multi' | 'blank' | 'experiment' | 'calc_open' | 'reading' | 'writing' {
  const text = `${item.no} ${item.subType || ''} ${item.q}`.toLowerCase();
  if (paperId === 'chinese') {
    if (text.includes('作文') || text.includes('写作')) return 'writing';
    if (item.type === 'single') return 'single';
    if (text.includes('默写') || text.includes('填空') || text.includes('语用')) return 'blank';
    return 'reading';
  }
  if (paperId === 'english') {
    if (text.includes('写作') || text.includes('续写') || text.includes('应用文')) return 'writing';
    if (text.includes('语法填空') || text.includes('填空')) return 'blank';
    if (text.includes('完形') || text.includes('七选五') || item.type === 'single') return 'reading';
    return 'writing';
  }
  if (item.type === 'single') return 'single';
  if (item.type === 'multi') return 'multi';
  if (text.includes('实验') || text.includes('探究') || text.includes('游标') || text.includes('螺旋')) {
    return 'experiment';
  }
  if (text.includes('填空')) return 'blank';
  return 'calc_open';
}

export function computeNationalIIBaselineStats(
  paperId: PaperStrategyId,
  _state: WorkbenchState
): NationalBaselineStatItem[] {
  const merged = mergeRealExamsWithInjected(REAL_EXAMS);
  const targetSubjs = new Set(getTargetSubjectsForPaper(paperId));
  const counts: Record<string, number> = {
    single: 0,
    multi: 0,
    blank: 0,
    experiment: 0,
    calc_open: 0,
    reading: 0,
    writing: 0,
  };

  Object.entries(merged).forEach(([yr, paper]) => {
    paper.items.forEach((it) => {
      if (!isOfficialOrSupplementItem(it, yr)) return;
      if (!targetSubjs.has(it.subj)) return;
      const bucket = classifyBankItemBucket(it, paperId);
      counts[bucket] = (counts[bucket] || 0) + 1;
    });
  });

  const makeRow = (
    id: string,
    category: string,
    questionTypeLabel: string,
    countInPaper: number,
    bankKey: keyof typeof counts,
    fullPoints: number,
    allocatedMinutes: number
  ): NationalBaselineStatItem => {
    const safeMin = Math.max(1, allocatedMinutes);
    const safeCnt = Math.max(1, countInPaper);
    return {
      id,
      category,
      questionTypeLabel,
      countInPaper,
      bankSampleCount: counts[bankKey] || 0,
      fullPoints,
      avgMinPerQuestion: Number((safeMin / safeCnt).toFixed(2)),
      allocatedMinutes,
      pointsPerMin: Number((fullPoints / safeMin).toFixed(2)),
    };
  };

  if (paperId === 'chinese') {
    return [
      makeRow('cn-b1', '选择/信息阅读', '客观选择 + 现代文简答（Q1–9）', 9, 'reading', 35, 36),
      makeRow('cn-b2', '文言诗文', '文言文断句翻译 + 古诗鉴赏（Q10–16）', 7, 'single', 29, 32),
      makeRow('cn-b3', '填空/语用', '名句默写 + 语言文字运用（Q17–22）', 6, 'blank', 26, 24),
      makeRow('cn-b4', '写作', '思辨任务驱动大作文（Q23）', 1, 'writing', 60, 50),
    ];
  }
  if (paperId === 'math') {
    return [
      makeRow('ma-b1', '选择', '单项选择题（Q1–Q8）', 8, 'single', 40, 22),
      makeRow('ma-b2', '选择', '多项选择题（Q9–Q11）', 3, 'multi', 18, 15),
      makeRow('ma-b3', '填空', '填空题（Q12–Q14）', 3, 'blank', 15, 13),
      makeRow('ma-b4', '计算/解答', '解答题中档+压轴（Q15–Q19）', 5, 'calc_open', 77, 62),
    ];
  }
  if (paperId === 'english') {
    return [
      makeRow('en-b1', '听力', '英语听力（Q1–Q20）', 20, 'single', 30, 20),
      makeRow('en-b2', '阅读', '阅读理解 A–D + 七选五（Q21–Q40）', 20, 'reading', 50, 38),
      makeRow('en-b3', '填空/完形', '完形填空 + 语法填空（Q41–Q65）', 25, 'blank', 30, 22),
      makeRow('en-b4', '写作', '应用文 + 读后续写（2 篇）', 2, 'writing', 40, 36),
    ];
  }
  if (paperId === 'phy') {
    return [
      makeRow('ph-b1', '选择', '单项选择题（Q1–Q7）', 7, 'single', 28, 14),
      makeRow('ph-b2', '选择', '多项选择题（Q8–Q10）', 3, 'multi', 18, 12),
      makeRow('ph-b3', '实验', '力学/电学实验题（Q11–Q12）', 2, 'experiment', 15, 15),
      makeRow('ph-b4', '计算', '综合计算大题（Q13–Q15）', 3, 'calc_open', 39, 29),
    ];
  }
  if (paperId === 'chem') {
    return [
      makeRow('ch-b1', '选择', '单选题（Q1–Q14）', 14, 'single', 42, 22),
      makeRow('ch-b2', '实验', '化学实验探究大题（Q16）', 1, 'experiment', 15, 13),
      makeRow('ch-b3', '计算/原理', '工艺流程 + 反应原理 + 有机（Q15/17/18）', 3, 'calc_open', 43, 37),
    ];
  }
  if (paperId === 'bio') {
    return [
      makeRow('bi-b1', '选择', '单项选择题（Q1–Q15）', 15, 'single', 45, 20),
      makeRow('bi-b2', '实验', '稳态实验设计与细胞代谢（大题1–3）', 3, 'experiment', 33, 27),
      makeRow('bi-b3', '计算/推理', '遗传推理 + 生态生物工程（大题4–5）', 2, 'calc_open', 22, 24),
    ];
  }
  // lizong150
  return [
    makeRow('lz-b1', '选择', '生+化单选 + 物理单多选（Q1–Q21）', 21, 'single', 126, 42),
    makeRow('lz-b2', '实验', '物理实验 + 化学实验 + 生物实验设计', 4, 'experiment', 44, 28),
    makeRow('lz-b3', '填空/简答', '生物代谢生态 + 化学工艺/有机填空', 4, 'calc_open', 72, 42),
    makeRow('lz-b4', '计算', '物理两大计算压轴 + 化学 Kp 计算', 3, 'calc_open', 58, 30),
  ];
}

function getTrapCheckAction(trap: string, paperId: PaperStrategyId): string {
  switch (trap) {
    case '单位与符号':
      return paperId === 'chem'
        ? '逐题扫描 ΔH 正负号、气体/液体状态标定及 ↑↓ 符号。'
        : '核对物理量正负号、矢量方向定义及 SI 单位/有效数字位数。';
    case '计算失误':
      return '对草稿本中 15–17 中档解答题与实验斜率数值进行逆运算复核。';
    case '推导跳步':
      return '逐道大题查“是否先写出原始定理/守恒式”，补齐合并跳步的过程分。';
    case '审题失误':
      return '重扫选择题题干“不正确/可能/标况/至少/患病男孩”限定关键词。';
    case '概念混淆':
      return '对照教材黑体字核心主语（如净/真光合、原电池正负极、充分必要）。';
    case '以偏概全':
      return '检查多选题已选边界项是否存在反例或特例漏讨论，无反例不轻改。';
    case '公式记错':
      return '用极限法或量纲法快速验算大题关键公式系数与分母阶次。';
    case '经验误用':
      return '仅凭算式/文本定位验证疑似题，严禁最后 5 分钟靠直觉推翻首答。';
    default:
      return '复核答题卡填涂号位与大题区域边界，不遗漏未写单位的填空。';
  }
}

export function computePersonalSpeedProfile(
  paperId: PaperStrategyId,
  state: WorkbenchState,
  segments: ExamStrategySegment[],
  baselineScore: number,
  fullScore: number
): PersonalSpeedProfile {
  const targetSubjs = new Set(getTargetSubjectsForPaper(paperId));
  const stream = (state.telemetryStream || []).filter((e) => targetSubjs.has(e.subj));
  const simRecords = (state.simulationHistory || []).filter((r) =>
    paperId === 'lizong150' ? r.subjScope === 'lizong' : r.subjScope === paperId
  );
  const relevantWrongs = (state.wrongs || []).filter((w) => targetSubjs.has(w.subj));

  const twin = computeDigitalTwinSnapshot(state);
  const bp = twin.behaviorProfile;

  // Baseline speed multipliers derived from telemetry & score ratio
  const scoreRatio = clamp(baselineScore / Math.max(1, fullScore), 0.35, 0.96);
  const avgSecStream =
    stream.length > 0
      ? stream.reduce((acc, e) => acc + e.timeSec, 0) / stream.length
      : bp.avgTimeSec || 46;
  const accuracyStream =
    stream.length > 0
      ? stream.filter((e) => e.ok).length / stream.length
      : scoreRatio;

  const pauseIntensity =
    stream.length > 0
      ? stream.reduce((acc, e) => acc + e.pauseCount + e.hesitationCount * 0.6, 0) / stream.length
      : (bp.avgPauses ?? 0) + bp.avgHesitations * 0.4;

  const timeEfficiencyFactor = clamp(44 / Math.max(22, avgSecStream), 0.58, 1.18);
  const accuracyFactor = clamp(accuracyStream * 0.45 + scoreRatio * 0.65, 0.45, 1.05);

  let cumBase = 0;
  let cumPersonal = 0;
  const points: SpeedCurvePoint[] = [
    {
      minute: 0,
      label: '开考 0m',
      baselineRate: 0,
      personalRate: 0,
      cumulativeBaseline: 0,
      cumulativePersonal: 0,
      isBlackHole: false,
    },
  ];

  const blackHoles: TimeoutBlackHoleItem[] = [];
  const primarySubj: SubjectKey = paperId === 'lizong150' ? 'phy' : paperId;

  segments.forEach((seg) => {
    if (seg.fullPoints <= 0) {
      // Check segment
      points.push({
        minute: seg.cumulativeEndMinute,
        label: `复查 ${seg.cumulativeEndMinute}m`,
        baselineRate: 0.35,
        personalRate: Number((0.35 * (scoreRatio >= 0.72 ? 1.05 : 0.8)).toFixed(2)),
        cumulativeBaseline: Number(cumBase.toFixed(1)),
        cumulativePersonal: Number(cumPersonal.toFixed(1)),
        isBlackHole: false,
      });
      return;
    }

    const baseRate = seg.fullPoints / Math.max(1, seg.allocatedMinutes);
    // Late or selective_cap segments suffer extra drag if pauseIntensity or avgSec is high
    const capDrag =
      seg.priorityLevel === 'selective_cap'
        ? clamp(0.76 - pauseIntensity * 0.08 - (1 - scoreRatio) * 0.35, 0.32, 0.98)
        : seg.priorityLevel === 'steady_gain'
          ? clamp(0.92 - pauseIntensity * 0.04, 0.52, 1.05)
          : 1.02;

    const personalRateRaw = baseRate * timeEfficiencyFactor * accuracyFactor * capDrag;
    const personalRate = Number(clamp(personalRateRaw, 0.12, baseRate * 1.15).toFixed(2));
    const segBaseGain = seg.expectedTargetPoints > 0 ? seg.expectedTargetPoints : seg.fullPoints * 0.85;
    const segPersonalGain = Math.min(seg.fullPoints, personalRate * seg.allocatedMinutes);

    cumBase += segBaseGain;
    cumPersonal += segPersonalGain;

    const isBlackHole =
      personalRate < baseRate * 0.62 || (seg.priorityLevel === 'selective_cap' && pauseIntensity > 1.2);

    points.push({
      minute: seg.cumulativeEndMinute,
      label: (seg.label.split('（')[0] ?? seg.label).slice(0, 10),
      baselineRate: Number(baseRate.toFixed(2)),
      personalRate,
      cumulativeBaseline: Number(cumBase.toFixed(1)),
      cumulativePersonal: Number(cumPersonal.toFixed(1)),
      isBlackHole,
    });

    if (isBlackHole || seg.priorityLevel === 'selective_cap') {
      const estActualMin = Number((seg.allocatedMinutes / Math.max(0.55, timeEfficiencyFactor * capDrag)).toFixed(1));
      const wastedMin = Math.max(1.5, Number((estActualMin - seg.allocatedMinutes).toFixed(1)));
      const lostPts = Math.max(2, Math.round(segBaseGain - segPersonalGain));
      if (blackHoles.length < 3) {
        blackHoles.push({
          id: `bh-${seg.id}`,
          title: seg.label,
          subj: primarySubj,
          categoryLabel: `${seg.questionRange} · 停顿/超时高发区`,
          avgMinutesSpent: estActualMin,
          baselineMinutes: seg.allocatedMinutes,
          scorePerMin: personalRate,
          baselineScorePerMin: Number(baseRate.toFixed(2)),
          lostPointsEstimate: lostPts,
          remedy: `${seg.abandonRule}（超预算 ${wastedMin} 分钟不退出将挤压后续稳拿题）`,
        });
      }
    }
  });

  // Also check subject-specific error traps in wrongs to surface concrete black hole if < 2
  if (blackHoles.length === 0) {
    const worstWrongSubj = relevantWrongs[0]?.subj || primarySubj;
    blackHoles.push({
      id: 'bh-fallback',
      title: `${SUBJECTS[worstWrongSubj].short}压轴临界演算与多选纠结区`,
      subj: worstWrongSubj,
      categoryLabel: '后段高停顿低产出黑洞',
      avgMinutesSpent: 15.5,
      baselineMinutes: 11,
      scorePerMin: Number((scoreRatio * 0.85).toFixed(2)),
      baselineScorePerMin: 1.35,
      lostPointsEstimate: 6,
      remedy: '单题卡壳超止损线立刻标 △ 跳过，把 4 分钟转投稳拿大题步骤分。',
    });
  }

  const nonZeroPts = points.filter((p) => p.baselineRate > 0);
  const avgBaselineRate = Number(
    (nonZeroPts.reduce((a, b) => a + b.baselineRate, 0) / Math.max(1, nonZeroPts.length)).toFixed(2)
  );
  const avgPersonalRate = Number(
    (nonZeroPts.reduce((a, b) => a + b.personalRate, 0) / Math.max(1, nonZeroPts.length)).toFixed(2)
  );

  const sampleCount = stream.length + simRecords.length;
  const dataSourceLabel =
    sampleCount > 0
      ? `基于 ${stream.length} 条做题遥测 + ${simRecords.length} 场仿真 + ${relevantWrongs.length} 道错题档案动态建模`
      : `基于最近模考基准分（${baselineScore}/${fullScore}）与 ${relevantWrongs.length} 道错题分布推演`;

  return {
    points,
    avgPersonalRate,
    avgBaselineRate,
    dataSourceLabel,
    sampleCount,
    blackHoles,
  };
}

function buildSubjectStrengthRanking(state: WorkbenchState): BattleSheetSummary['subjectStrengthRanking'] {
  const latest =
    state.exams.length > 0 ? (state.exams[state.exams.length - 1]?.scores ?? state.base) : state.base;
  const keys: SubjectKey[] = ['chinese', 'math', 'english', 'phy', 'chem', 'bio'];
  return keys
    .map((subj) => {
      const full = SUBJECTS[subj].full;
      const score = Number(latest[subj]) || 0;
      const ratioPct = Math.round((score / full) * 100);
      return {
        subj,
        label: SUBJECTS[subj].short,
        ratioPct,
        score,
        full,
      };
    })
    .sort((a, b) => b.ratioPct - a.ratioPct);
}

function buildPrioritizedChecks(
  paperId: PaperStrategyId,
  state: WorkbenchState
): BattleSheetSummary['prioritizedChecks'] {
  const targetSubjs = new Set(getTargetSubjectsForPaper(paperId));
  const trapCounts: Record<string, number> = {};
  const wrongs = (state.wrongs || []).filter((w) => targetSubjs.has(w.subj));
  wrongs.forEach((w) => {
    const t = w.trap || '审题失误';
    trapCounts[t] = (trapCounts[t] || 0) + (w.mastered ? 1 : 2);
  });

  // Also inject top recurring causal roots mapped to trap hints
  const immunity = computeErrorImmunitySnapshot(state);
  immunity.priorityTargets.forEach((node) => {
    const affectsPaper = node.subjectsAffected.some((s) => targetSubjs.has(s));
    if (!affectsPaper) return;
    const mappedTrap: TrapType =
      node.def.branchId === 'reading'
        ? '审题失误'
        : node.def.branchId === 'calculation'
          ? '计算失误'
          : node.def.branchId === 'expression'
            ? '推导跳步'
            : node.def.branchId === 'time' || node.def.branchId === 'mindset'
              ? '经验误用'
              : '概念混淆';
    trapCounts[mappedTrap] = (trapCounts[mappedTrap] || 0) + node.incidentCount;
  });

  const sorted = Object.entries(trapCounts).sort((a, b) => b[1] - a[1]);
  const defaults: [string, number][] =
    paperId === 'phy'
      ? [
          ['单位与符号', 4],
          ['推导跳步', 3],
          ['审题失误', 2],
        ]
      : paperId === 'chem'
        ? [
            ['单位与符号', 4],
            ['审题失误', 3],
            ['计算失误', 2],
          ]
        : paperId === 'bio'
          ? [
              ['概念混淆', 4],
              ['审题失误', 3],
              ['推导跳步', 2],
            ]
          : [
              ['计算失误', 4],
              ['审题失误', 3],
              ['推导跳步', 2],
            ];

  const mergedList = sorted.length >= 2 ? sorted.slice(0, 4) : defaults;
  const totalWeight = mergedList.reduce((acc, [, v]) => acc + v, 0) || 1;

  return mergedList.map(([trap, count], idx) => ({
    rank: idx + 1,
    trap,
    incidentCount: count,
    sharePct: Math.round((count / totalWeight) * 100),
    checkAction: getTrapCheckAction(trap, paperId),
  }));
}

const STRATEGY_PLAN_CACHE = new WeakMap<WorkbenchState, Map<string, ExamStrategyPlan>>();

export function buildExamStrategyPlan(
  paperId: PaperStrategyId,
  state: WorkbenchState,
  scoreOverride?: number
): ExamStrategyPlan {
  const cacheKey = `${paperId}:${scoreOverride ?? 'auto'}`;
  let byPaper = STRATEGY_PLAN_CACHE.get(state);
  if (!byPaper) {
    byPaper = new Map();
    STRATEGY_PLAN_CACHE.set(state, byPaper);
  }
  const cached = byPaper.get(cacheKey);
  if (cached) return cached;

  const meta = PAPER_STRATEGY_META[paperId];
  const currentBaselineScore = getLatestSubjectBaseline(paperId, state);
  const simulatedScore = clamp(
    Math.round(scoreOverride ?? currentBaselineScore),
    20,
    meta.fullScore
  );
  const ratio = simulatedScore / meta.fullScore;
  const bracket = classifyBracket(ratio);

  const twin = computeDigitalTwinSnapshot(state);
  const immunity = computeErrorImmunitySnapshot(state);
  const subjectStrengthRanking = buildSubjectStrengthRanking(state);
  const prioritizedChecks = buildPrioritizedChecks(paperId, state);
  const baselineStats = computeNationalIIBaselineStats(paperId, state);

  // Check student telemetry switching & stalling tendencies
  const bp = twin.behaviorProfile;
  const switchAlert =
    bp.switchHurtCount > bp.switchHelpCount
      ? `数字孪生侦测到你改答案净负收益（改对 ${bp.switchHelpCount} / 改错 ${bp.switchHurtCount}），本卷铁律：未算反例禁止改选！`
      : bp.switchHelpCount > bp.switchHurtCount
        ? `数字孪生显示你复查改选偏正收益（改对 ${bp.switchHelpCount} / 改错 ${bp.switchHurtCount}），检查阶段重点二次核算临界选择题。`
        : '复查修改答案须有明确算式或限定词证据，禁止凭第一直觉以外的“感觉像”推翻首答。';

  const targetSubjs = getTargetSubjectsForPaper(paperId);
  const recurringForSubj = immunity.priorityTargets
    .filter(
      (n) =>
        n.subjectsAffected.some((s) => targetSubjs.includes(s)) ||
        n.def.branchId === 'reading' ||
        n.def.branchId === 'time'
    )
    .slice(0, 2);

  const personalizedAlerts: string[] = [switchAlert];
  if (bp.avgTimeSec > 48) {
    personalizedAlerts.push(
      `你的遥测单题均耗时 ${bp.avgTimeSec}s 偏长，务必严格卡死单选 90 秒与压轴小题止损线，防挤占大题书写时间。`
    );
  }
  recurringForSubj.forEach((r) => {
    personalizedAlerts.push(
      `【防复发红警 · 复发率 ${r.recurrenceRatePct}%】${r.def.title}：${r.def.blockerProtocol}`
    );
  });

  // Build segments & paper-specific plan
  let segments: ExamStrategySegment[];
  let questionOrderPlan: ExamStrategyPlan['questionOrderPlan'];
  let abandonLines: ExamStrategyPlan['abandonLines'];
  let checkCadence: ExamStrategyPlan['checkCadence'];
  let draftAndCardRules: ExamStrategyPlan['draftAndCardRules'];
  let cardFillMarks: BattleSheetSummary['cardFillMarks'];

  if (paperId === 'chinese') {
    const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = [
      {
        id: 'cn-s1',
        label: '信息类与文学类现代文阅读（Q1–Q9）',
        questionRange: '1 – 9 题（35分）',
        fullPoints: 35,
        expectedTargetPoints: bracket.code === 'foundation' ? 24 : bracket.code === 'control' ? 28 : 31,
        allocatedMinutes: 36,
        stopLossMinutes: 5,
        focusRule: '主观简答题坚持“观点术语 + 原文定位句摘引 + 语境作用”三段踩分法，分条标号。',
        abandonRule: '选择题纠结超 2.5 分钟先选最贴合原文主旨项，防挤压后半场作文时间。',
        checkRule: '核对概括题有没有漏答“结构+主旨”双层面。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'cn-s2',
        label: '文言文阅读与古诗鉴赏（Q10–Q16）',
        questionRange: '10 – 16 题（29分）',
        fullPoints: 29,
        expectedTargetPoints: bracket.code === 'foundation' ? 19 : bracket.code === 'control' ? 22 : 25,
        allocatedMinutes: 32,
        stopLossMinutes: 5,
        focusRule: '文言翻译先划 3 个踩分实词虚词与特殊句式，直译字字落实，不意译滑过。',
        abandonRule: '断句 3 处以上有 1 处拿不准时，依据对称句式和虚词位置快速定案即走。',
        checkRule: '完成 Q1–Q16 全部客观选择后立刻统一涂卡（第 68 分钟前）。',
        priorityLevel: 'steady_gain',
      },
      {
        id: 'cn-s3',
        label: '名句默写 & 语言文字运用（Q17–Q22）',
        questionRange: '17 – 22 题（26分）',
        fullPoints: 26,
        expectedTargetPoints: bracket.code === 'foundation' ? 19 : bracket.code === 'control' ? 22 : 24,
        allocatedMinutes: 24,
        stopLossMinutes: 4,
        focusRule: '默写一笔一划写楷书防通假/难字失分；病句/补写题看主干成分搭配与上下文照应词。',
        abandonRule: '语用仿写或修辞效果赏析卡顿超 3 分钟，直接套“手法+内容+情感”固定骨架写完。',
        checkRule: '查错别字与成语语境感情色彩。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'cn-s4',
        label: '任务驱动思辨大作文（Q23）',
        questionRange: '23 题（60分）',
        fullPoints: 60,
        expectedTargetPoints: bracket.code === 'foundation' ? 42 : bracket.code === 'control' ? 46 : 51,
        allocatedMinutes: 50,
        stopLossMinutes: 50,
        focusRule: '前 6 分钟列五段式提纲（标题+破题+二元思辨分论点+历史当下双素材），800 字过半线在 25 分钟内稳稳写完。',
        abandonRule: '第 100 分钟无论语用是否微调完必须开写作文，保住 50 分钟黄金书写期！',
        checkRule: '收尾紧扣材料关键词点题，字数稳稳超过 850 字标线。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'cn-s5',
        label: '涂卡核对 · 错别字与标点终审',
        questionRange: '全卷复核',
        fullPoints: 0,
        expectedTargetPoints: 0,
        allocatedMinutes: 8,
        stopLossMinutes: 8,
        focusRule: '核对所有机读卡题号对齐、默写易错字与作文标题、首尾段错别字。',
        abandonRule: '禁止最后 3 分钟大面积涂改已写顺畅的作文段落。',
        checkRule: '确认无漏填选择题与空白小问。',
        priorityLevel: 'must_secure',
      },
    ];
    segments = buildSegmentsWithTimeline(raw);
    questionOrderPlan = {
      recommendedOrder: '先做默写 Q17（趁记忆最清）→ 现代文 Q1–9 → 文言古诗 Q10–16 → 【涂卡】 → 语用 Q18–22 → 第 92 分钟前开写作文',
      reason: '开考先秒名句默写可防写到后段大脑疲劳遗忘字形；作文严格保足 50 分钟才能稳上 47+ 一类下档。',
      triggersToSwitch: '第 92 分钟未进入作文审题列提纲，立刻跳过语用疑难空转入作文。',
    };
    abandonLines = [
      {
        questionTag: '信息/文学选择纠结空 & 语用疑难小问',
        triggerCondition: '考前已用满 92 分钟尚未动笔写作文',
        fallbackAction: '立即标记跳过或先按语感定案涂卡，确保第 94 分钟落笔作文正文。',
        pointsSavedEstimate: 10,
      },
    ];
    checkCadence = [
      { phaseLabel: '第 68 分钟阅读涂卡点', minuteMark: '68:00', actions: ['现代文与文言古诗客观题涂卡清盘。'] },
      { phaseLabel: '第 92 分钟作文死线', minuteMark: '92:00', actions: ['语用收尾，必须进入作文立意与五段提纲写作。'] },
      { phaseLabel: '第 142 分钟终审节点', minuteMark: '142:00 – 150:00', actions: ['作文收尾点题并扫描默写字形与机读卡对应。'] },
    ];
    cardFillMarks = [
      { minuteMark: '68:00', scope: '现代文+文言客观题', note: '阅读完成后立刻涂清' },
      { minuteMark: '92:00', scope: '语用客观题补涂', note: '入作文前彻底清空机读卡' },
    ];
    draftAndCardRules = [
      { id: 'cn-d1', category: '草稿分区', ruleTitle: '草稿右上角专列作文五段式提纲栏', detail: '写明中心论点与三层递进分论点，防中途跑题。' },
      { id: 'cn-d2', category: '涂卡节点', ruleTitle: '第 92 分钟前涂完所有语文机读题', detail: '写完 850 字作文后通常只剩 5 分钟，切忌最后手抖漏涂。' },
      { id: 'cn-d3', category: '心态与改选', ruleTitle: '主观简答“分条标 ①②③ + 引用文本词”', detail: '阅卷秒看采分句，无文本支撑空谈抒情必扣分。' },
    ];
  } else if (paperId === 'english') {
    const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = [
      {
        id: 'en-s1',
        label: '听力理解（Q1–Q20）',
        questionRange: '1 – 20 题（30分）',
        fullPoints: 30,
        expectedTargetPoints: bracket.code === 'foundation' ? 22 : bracket.code === 'control' ? 25 : 28,
        allocatedMinutes: 20,
        stopLossMinutes: 20,
        focusRule: '播前快速圈出题干疑问词与场景关键词；听完立即在试卷打勾，听力结束 1.5 分钟内涂卡完成。',
        abandonRule: '漏听某题果断跳入下一题预读，绝不因 1.5 分连锁丢掉后 3 题！',
        checkRule: '听力播毕立刻涂完 1–20 题机读卡。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'en-s2',
        label: '阅读理解 A–D + 七选五（Q21–Q40）',
        questionRange: '21 – 40 题（50分）',
        fullPoints: 50,
        expectedTargetPoints: bracket.code === 'foundation' ? 35 : bracket.code === 'control' ? 40 : 46,
        allocatedMinutes: 38,
        stopLossMinutes: 9,
        focusRule: 'A 篇 ≤5 min，B/C 篇各 7–8 min，D 篇主旨推理 ≤10 min，七选五看指代/转折逻辑 ≤7 min。',
        abandonRule: 'D 篇某词义推测/主旨题纠结超 2.5 分钟先选最贴合首尾段论点项即过。',
        checkRule: '第 58 分钟涂完 21–40 题阅读卡！',
        priorityLevel: 'must_secure',
      },
      {
        id: 'en-s3',
        label: '完形填空 + 语法填空（Q41–Q65）',
        questionRange: '41 – 65 题（30分）',
        fullPoints: 30,
        expectedTargetPoints: bracket.code === 'foundation' ? 19 : bracket.code === 'control' ? 23 : 27,
        allocatedMinutes: 22,
        stopLossMinutes: 3,
        focusRule: '完形先通读首尾抓情感转折线，坚持复现词与动作逻辑；语法填空先分“有提示词（时态/非谓语/词性）vs 无提示词（介冠连代）”。',
        abandonRule: '完形第 2 次通读仍难定的固定搭配直接选语境最积极/符合主旨项，第 80 分钟清完涂卡！',
        checkRule: '语法填空查名词单复数、大小写与动词过去分词拼写。',
        priorityLevel: 'steady_gain',
      },
      {
        id: 'en-s4',
        label: '应用文 + 读后续写双作文',
        questionRange: '写作 1 + 2（40分）',
        fullPoints: 40,
        expectedTargetPoints: bracket.code === 'foundation' ? 26 : bracket.code === 'control' ? 31 : 35,
        allocatedMinutes: 35,
        stopLossMinutes: 35,
        focusRule: '应用文 12 分钟稳拿体裁格式+三大要点+2 句高级从句；读后续写 23 分钟按“动作链+微心理+情绪升华结尾”写足 150 词，书写工整衡水体！',
        abandonRule: '应用文超 14 分钟必须收尾进入读后续写，保住 25 分大头。',
        checkRule: '人称时态全篇统一、拼写无基础错误。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'en-s5',
        label: '涂卡校准 + 语法拼写终审',
        questionRange: '全卷复核',
        fullPoints: 0,
        expectedTargetPoints: 0,
        allocatedMinutes: 5,
        stopLossMinutes: 5,
        focusRule: '核对 1–55 机读卡填涂对齐、语法填空大小写、作文结尾句点与字迹完整。',
        abandonRule: '禁止无把握大幅修改完形填空首答！',
        checkRule: '确认无串行错位。',
        priorityLevel: 'must_secure',
      },
    ];
    segments = buildSegmentsWithTimeline(raw);
    questionOrderPlan = {
      recommendedOrder: '听力 Q1–20 → 【涂卡】 → 阅读 A–D + 七选五 → 【涂卡】 → 完形+语法填空 → 【涂卡】 → 应用文 + 读后续写',
      reason: '英语按标准卷序分段涂卡最防串行；必须守住第 80 分钟进写作铁律，双作文留足 35–40 分钟字迹才稳。',
      triggersToSwitch: '第 80 分钟无论完形是否留空，立刻估涂并进入应用文+读后续写！',
    };
    abandonLines = [
      {
        questionTag: '阅读 D 篇推理纠结项 / 完形冷僻搭配',
        triggerCondition: '到达开考第 78 分钟仍未进入语法填空收尾',
        fallbackAction: '按主旨情感正向匹配快速定选项涂卡，绝不侵占读后续写的 23 分钟书写期。',
        pointsSavedEstimate: 8,
      },
    ];
    checkCadence = [
      { phaseLabel: '第 21 分钟听力涂卡', minuteMark: '21:00', actions: ['听力结束即刻涂完 Q1–20。'] },
      { phaseLabel: '第 80 分钟写作入场线', minuteMark: '80:00', actions: ['阅读与完形全部涂卡完毕，转入双作文书写。'] },
      { phaseLabel: '考前最后 5 分钟', minuteMark: '115:00 – 120:00', actions: ['复查机读卡对齐、语法填空时态与大小写。'] },
    ];
    cardFillMarks = [
      { minuteMark: '21:00', scope: 'Q1–Q20 听力', note: '播音结束立即涂完' },
      { minuteMark: '58:00', scope: 'Q21–Q40 阅读+七选五', note: '读完一段涂一段或 58 分统一涂' },
      { minuteMark: '80:00', scope: 'Q41–Q55 完形', note: '入写作前清空全部客观卡' },
    ];
    draftAndCardRules = [
      { id: 'en-d1', category: '草稿分区', ruleTitle: '读后续写先列 2 段 6 句关键动词+情绪词', detail: '防止写到第 2 段偏离前文伏笔物品或人物关系。' },
      { id: 'en-d2', category: '涂卡节点', ruleTitle: '分 3 段涂卡（21m / 58m / 80m）零错位', detail: '55 道机读卡分段清盘，彻底杜绝涂错一行顺延 20 题的灾难。' },
      { id: 'en-d3', category: '心态与改选', ruleTitle: '完形遵循“第一语感+复现证据”，不轻易改选', detail: '研究显示完形改选正确率显著偏低，无确凿上下文反证不改。' },
    ];
  } else if (paperId === 'math') {
    const [a0, a1, a2, a3, a4, a5] =
      bracket.code === 'foundation'
        ? ([16, 14, 16, 40, 26, 8] as const)
        : bracket.code === 'control'
          ? ([15, 14, 16, 38, 29, 8] as const)
          : ([12, 13, 15, 36, 36, 8] as const);
    const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = [
      {
        id: 'math-s1',
        label: '单选题 Q1–Q7（三基稳拿块）',
        questionRange: '1 – 7 题（35分）',
        fullPoints: 35,
        expectedTargetPoints: bracket.code === 'foundation' ? 30 : 35,
        allocatedMinutes: a0,
        stopLossMinutes: 3,
        focusRule: '前 5 题看清集合/复数/向量限定词一遍算准；Q6–Q7 画草图或特殊值双重验算。',
        abandonRule: '单题超过 2.5 分钟无思路立刻标 △ 先过，绝不在前 7 题消耗斗志。',
        checkRule: '直接确认分母不为零、区间开闭。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'math-s2',
        label: '单选压轴 Q8 & 多选 Q9–Q10',
        questionRange: '8 – 10 题（17分）',
        fullPoints: 17,
        expectedTargetPoints: bracket.code === 'foundation' ? 10 : bracket.code === 'control' ? 13 : 16,
        allocatedMinutes: a1,
        stopLossMinutes: 4,
        focusRule: '多选题稳扎稳打！不确定的边界选项宁少选拿 3~4 分，绝不贪多全选倒扣 0 分。',
        abandonRule: 'Q8 计算超 4 分钟直接先代入特例估选，留大题后回头深挖。',
        checkRule: '做完 Q1–Q11 后立刻涂卡前 11 题！',
        priorityLevel: 'steady_gain',
      },
      {
        id: 'math-s3',
        label: '多选压轴 Q11 & 填空 Q12–Q14',
        questionRange: '11 – 14 题（21分）',
        fullPoints: 21,
        expectedTargetPoints: bracket.code === 'foundation' ? 11 : bracket.code === 'control' ? 15 : 18,
        allocatedMinutes: a2,
        stopLossMinutes: 4,
        focusRule: '填空 Q12–Q13 必须拿满 10 分（注意写区间还是集合、是否约分）；Q11 保底先拿 2 个确定选项。',
        abandonRule: 'Q14 压轴填空超过 4.5 分钟未列完通式，果断转入 15–17 解答题，保住解答 43 分大仓。',
        checkRule: '立即把 Q1–Q11 机读卡填涂并核对题号对齐。',
        priorityLevel: bracket.code === 'foundation' ? 'selective_cap' : 'steady_gain',
      },
      {
        id: 'math-s4',
        label: '前三大解答题（数列/解三角/立几/概率）',
        questionRange: '15 – 17 题（43分）',
        fullPoints: 43,
        expectedTargetPoints: bracket.code === 'foundation' ? 32 : bracket.code === 'control' ? 38 : 42,
        allocatedMinutes: a3,
        stopLossMinutes: 13,
        focusRule: '每题书写工整分步拿采分点（正余弦定理原始式、建系坐标、独立检验公式必写），禁止跳步口算！',
        abandonRule: '若 Q17 第二问算到复杂三次求导卡顿超 5 分钟，先写齐过程框架分，转 Q18 第一问。',
        checkRule: '每题结尾用代入 n=1 或极值法检验得数正确性。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'math-s5',
        label: '压轴解答双雄（圆曲/导数 + 新定义）',
        questionRange: '18 – 19 题（34分）',
        fullPoints: 34,
        expectedTargetPoints: bracket.code === 'foundation' ? 8 : bracket.code === 'control' ? 14 : bracket.code === 'sprint985' ? 21 : 28,
        allocatedMinutes: a4,
        stopLossMinutes: 10,
        focusRule:
          bracket.code === 'foundation' || bracket.code === 'control'
            ? '双压轴均优先秒杀第(1)问（约 8~10 分），第(2)问写出韦达定理判别式/求导分类边界即可稳赚过程分！'
            : 'Q18 第(1)(2)问全力突破；Q19 先拿第(1)问 + 第(2)问构造引理步骤，余时再冲终问。',
        abandonRule: '距离收卷 8 分钟停止一切新构造计算，立即回防复查！',
        checkRule: '复查草稿纸已算出未誊写的步，禁止临时更改有把握的中档大题结论。',
        priorityLevel: 'selective_cap',
      },
      {
        id: 'math-s6',
        label: '全局复查 · 机读卡与填空格式校对',
        questionRange: '全卷复核',
        fullPoints: 0,
        expectedTargetPoints: 0,
        allocatedMinutes: a5,
        stopLossMinutes: 8,
        focusRule: '重点查 3 件事：① 机读卡 1–11 题号与选项一致性 ② 填空正负号/开闭区间 ③ 15–17 题计算细节。',
        abandonRule: '绝不在最后 3 分钟凭恐惧改选多选题！',
        checkRule: '核对答题卡每道大题是否错位填区。',
        priorityLevel: 'must_secure',
      },
    ];
    segments = buildSegmentsWithTimeline(raw);
    const cardMinute = a0 + a1 + a2;
    const midMinute = cardMinute + a3;
    questionOrderPlan = {
      recommendedOrder:
        bracket.code === 'foundation'
          ? 'Q1–7 → Q9–10 → Q12–13 → 【立即涂卡】 → Q15–17（重拿 43 分大仓）→ Q18(1)/19(1) → 回补 Q8/11/14'
          : 'Q1–14（8/11/14 超时即折角跳过）→ 【立即涂卡】 → Q15–17 → Q18 → Q19(1)(2) → 回头清理标记题 + 复查',
      reason:
        bracket.code === 'foundation'
          ? '你当前阶段最大丢分点是选填压轴耗尽心力导致 Q15–17 会做却匆忙算错，先锁 Q15–17 是最稳提分结构。'
          : '按卷序推进可保持解题惯性，但通过 Q8/11/14 硬止损线防止“小分卡死大题”。',
      triggersToSwitch: '任一选填题思考 150 秒仍未列出核心式子 → 画圈跳过进入下一题块。',
    };
    abandonLines = [
      {
        questionTag: '单选第 8 题 / 填空第 14 题',
        triggerCondition: '单题停滞 > 4 分钟或求导/构造试错超 2 次无化简趋势',
        fallbackAction: '用极端值/边界值盲选一个最合理项，立刻转入第 15–17 大题，保大题 43 分稳态。',
        pointsSavedEstimate: 10,
      },
      {
        questionTag: '多选第 11 题（压轴多选）',
        triggerCondition: 'C、D 两个复杂选项需额外花 3 分钟逐一验算且无绝对把握',
        fallbackAction: '只选已严密证明正确的 1–2 个选项稳拿 2–4 分（错选 0 分）。',
        pointsSavedEstimate: 4,
      },
      {
        questionTag: '第 19 题第 (2)/(3) 问',
        triggerCondition: '距离收卷 ≤ 14 分钟仍未看清数列/构造递推本质',
        fallbackAction: '写出第(1)问满分 + 第(2)问前两行引理铺垫分，转回全卷 15–17 题核算代数计算失误。',
        pointsSavedEstimate: 8,
      },
    ];
    checkCadence = [
      {
        phaseLabel: `开考第 ${cardMinute} 分钟节点`,
        minuteMark: `${cardMinute}:00`,
        actions: ['选填 1–14 无论是否全破必须清盘，涂完机读卡 1–11 题，立即进入大题 Q15。'],
      },
      {
        phaseLabel: `开考第 ${midMinute} 分钟节点`,
        minuteMark: `${midMinute}:00`,
        actions: ['Q15–17 前三道大题收尾完成，核查每题最终数与单位/区间，切入双压轴 Q18/19。'],
      },
      {
        phaseLabel: '考前最后 8 分钟铁律',
        minuteMark: '112:00 – 120:00',
        actions: ['停攻新压轴，按下方错因优先级依次核对机读卡、填空符号、15–17 题计算步骤。'],
      },
    ];
    cardFillMarks = [
      { minuteMark: `${a0 + a1}:00`, scope: 'Q1–Q10 选择先行核对', note: '确保前 10 题节奏稳固' },
      { minuteMark: `${cardMinute}:00`, scope: 'Q1–Q11 全涂卡定稿', note: '入解答 Q15 前 100% 涂完' },
    ];
    draftAndCardRules = [
      { id: 'math-d1', category: '草稿分区', ruleTitle: '草稿纸对折两次分 8 格按题号书写', detail: '左上方写选填计算、中下按 15/16/17 编号竖排算式，回头检查只需 5 秒定位原算式核错。' },
      { id: 'math-d2', category: '涂卡节点', ruleTitle: `第 ${cardMinute} 分钟做完选填立刻涂卡`, detail: '避免最后 2 分钟铃声催促下串行涂错；若后续重补某道跳跃选填题，改卡用橡皮擦净重描。' },
      { id: 'math-d3', category: '心态与改选', ruleTitle: '多选题“宁少勿错”，禁止临场感性翻盘', detail: '没有反例证据绝不新增未证选项；草稿检验优先于直觉猜测。' },
    ];
  } else if (paperId === 'phy') {
    const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = [
      {
        id: 'phy-s1',
        label: '单项选择题（Q1–Q7）',
        questionRange: '1 – 7 题（28分）',
        fullPoints: 28,
        expectedTargetPoints: bracket.code === 'foundation' ? 20 : bracket.code === 'control' ? 24 : 28,
        allocatedMinutes: 14,
        stopLossMinutes: 2.5,
        focusRule: '先画受力图/状态图再判断矢量方向；核对单位与数量级，不被生活经验带偏。',
        abandonRule: '第 7 题若涉及复杂多过程图像分析超 3 分钟未定，先用特值缩小范围，做完实验再回头。',
        checkRule: '快速复核题目问的是“大小”还是“矢量方向/变化率”。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'phy-s2',
        label: '多项选择题（Q8–Q10）',
        questionRange: '8 – 10 题（18分）',
        fullPoints: 18,
        expectedTargetPoints: bracket.code === 'foundation' ? 9 : bracket.code === 'control' ? 12 : 15,
        allocatedMinutes: 12,
        stopLossMinutes: 4,
        focusRule: '铁律保一半：只选有严密公式支撑的选项，宁拿 3 分绝不赌全对反得 0 分！',
        abandonRule: '电磁感应或动态圆压轴选项验证超 3.5 分钟果断放弃，立刻涂完选择卡。',
        checkRule: 'Q1–Q10 做完即刻涂卡（2 分钟内完成）！',
        priorityLevel: 'steady_gain',
      },
      {
        id: 'phy-s3',
        label: '力学 + 电学实验题（Q11–Q12）',
        questionRange: '11 – 12 题（15分）',
        fullPoints: 15,
        expectedTargetPoints: bracket.code === 'foundation' ? 10 : bracket.code === 'control' ? 12 : 14,
        allocatedMinutes: 15,
        stopLossMinutes: 8,
        focusRule: '重点锁死游标卡尺/螺旋测微器小数位、保留有效数字个数、电压电流表内外接与图像斜率截距含义。',
        abandonRule: '电学改表或系统误差定性空纠结超 2 分钟，按常规等效电源结论先写上不恋战。',
        checkRule: '最后核对读数单位（cm 还是 mm）与图像横纵轴倍乘系数（如 10^-2）。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'phy-s4',
        label: '计算基础/中档大题（Q13–Q14）',
        questionRange: '13 – 14 题（23分）',
        fullPoints: 23,
        expectedTargetPoints: bracket.code === 'foundation' ? 14 : bracket.code === 'control' ? 18 : 22,
        allocatedMinutes: 17,
        stopLossMinutes: 9,
        focusRule: '第一行写清“以……为正方向”，列教材原始方程（牛顿第二、动能定理、洛伦兹力向心力），不写连等偷懒式！',
        abandonRule: 'Q14 最后一问多解讨论卡顿超 4 分钟，先写临界半径画图方程拿步骤分，切入 Q15 第(1)问。',
        checkRule: '物理结果用单位量纲自检（如算加速度结果量纲必须为 m/s^2）。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'phy-s5',
        label: '压轴大题（Q15 板块碰撞 / 复合场）',
        questionRange: '15 题（16分）',
        fullPoints: 16,
        expectedTargetPoints: bracket.code === 'foundation' ? 4 : bracket.code === 'control' ? 7 : bracket.code === 'sprint985' ? 11 : 14,
        allocatedMinutes: 12,
        stopLossMinutes: 6,
        focusRule: '务必拿到第(1)问全分 + 第(2)问各过程分式（分过程写出动量守恒/能量关系、带电粒子圆心角与周期关系式）。',
        abandonRule: '多周期碰撞迭代超过 5 分钟算不清直接列出通项公式模板分停止，转入全卷复查。',
        checkRule: '不漏写题目用符号还是数值表示结果。',
        priorityLevel: 'selective_cap',
      },
      {
        id: 'phy-s6',
        label: '涂卡校准 + 量纲/正负号终审',
        questionRange: '全卷复核',
        fullPoints: 0,
        expectedTargetPoints: 0,
        allocatedMinutes: 5,
        stopLossMinutes: 5,
        focusRule: '只查：机读卡对齐、实验有效数字、计算大题正负号和 g 取 9.8 还是 10！',
        abandonRule: '禁止最后 2 分钟推翻多选题已有确定项。',
        checkRule: '答题区域书写不越框。',
        priorityLevel: 'must_secure',
      },
    ];
    segments = buildSegmentsWithTimeline(raw);
    questionOrderPlan = {
      recommendedOrder: 'Q1–10（多选保一半不硬凑）→ 【26m 涂卡】 → Q11–12 实验 → Q13–14 → Q15(1)(2)',
      reason: '75 分钟节奏极紧凑，先涂卡稳心，再按大题梯次稳拿原始方程步骤分。',
      triggersToSwitch: '单选第 7 题超 2.5 分钟、多选不确定项超 3 分钟、大题某小问卡死 4 分钟均立即折角切换。',
    };
    abandonLines = [
      {
        questionTag: '多选题 Q8–Q10 第 4 个疑似选项',
        triggerCondition: '算完两个肯定正确项后，其余项涉及隐蔽临界需重算 > 3 分钟',
        fallbackAction: '毫不犹豫只选 2 项拿 3 分，把 3 分钟转投大题多列 2 个原始方程（每式值 2 分）。',
        pointsSavedEstimate: 5,
      },
      {
        questionTag: '压轴计算题 Q15 第 (3) 问',
        triggerCondition: '距离收卷 ≤ 8 分钟或过程分支超过 3 个周期未合并出规律',
        fallbackAction: '仅写出前两个状态的动量守恒/动能公式与边界条件表达式，立即停算保住前面所有计算符号。',
        pointsSavedEstimate: 6,
      },
    ];
    checkCadence = [
      { phaseLabel: '开考第 26 分钟', minuteMark: '26:00', actions: ['完成 Q1–10 客观题涂卡，进入实验题读数精确校验。'] },
      { phaseLabel: '开考第 58 分钟', minuteMark: '58:00', actions: ['Q13–14 必须收尾，至少保证在最后 17 分钟内开写 Q15(1)(2)。'] },
      { phaseLabel: '考前最后 5 分钟', minuteMark: '70:00 – 75:00', actions: ['统一检查 g 取值、实验有效数字位数、电磁方向正负号与答题卡对应关系。'] },
    ];
    cardFillMarks = [{ minuteMark: '26:00', scope: 'Q1–Q10 单多选全涂', note: '进实验前一次清完机读卡' }];
    draftAndCardRules = [
      { id: 'phy-d1', category: '草稿分区', ruleTitle: '物理草稿先画大示意图再列式', detail: '圆周/复合场题示意图占一格画大半径与圆心角，比在原题小图里挤画几何关系准确率高 3 倍。' },
      { id: 'phy-d2', category: '涂卡节点', ruleTitle: '第 26 分钟完成 10 道选择题即时涂卡', detail: '防止后半段做大题时心理紧张遗漏涂卡。' },
      { id: 'phy-d3', category: '心态与改选', ruleTitle: '先量纲检验再决定是否动计算答案', detail: '算得代数式先查量纲（如 [v]=m/s），量纲对则大概率无需重写，量纲错必查中间漏乘系数。' },
    ];
  } else if (paperId === 'chem') {
    const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = [
      {
        id: 'chem-s1',
        label: '基础单选题（Q1–Q10）',
        questionRange: '1 – 10 题（30分）',
        fullPoints: 30,
        expectedTargetPoints: bracket.code === 'foundation' ? 21 : bracket.code === 'control' ? 24 : 27,
        allocatedMinutes: 12,
        stopLossMinutes: 1.8,
        focusRule: '秒圈“正确/不正确/标况/离子共存颜色/水解弱电解质”，一题不超 70 秒。',
        abandonRule: '遇到复杂陌生有机同分异构体或阿伏伽德罗微粒计算卡超 90 秒立刻跳。',
        checkRule: '最后核查选择题有没有看反“错误的是”。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'chem-s2',
        label: '高难图表选择（Q11–Q14 滴定/电化学/机理）',
        questionRange: '11 – 14 题（12分）',
        fullPoints: 12,
        expectedTargetPoints: bracket.code === 'foundation' ? 6 : bracket.code === 'control' ? 9 : 12,
        allocatedMinutes: 10,
        stopLossMinutes: 3,
        focusRule: '电化学先标“正负极/阴阳极/电子流向”；滴定曲线只抓住 pH=7、半中和点与交点物料三大点！',
        abandonRule: '机理循环图算错超 2.5 分钟先根据产物守恒猜定并立刻涂卡。',
        checkRule: 'Q1–Q14 做完立即涂机读卡。',
        priorityLevel: 'steady_gain',
      },
      {
        id: 'chem-s3',
        label: '无机化工流程大题',
        questionRange: '15 题（15分）',
        fullPoints: 15,
        expectedTargetPoints: bracket.code === 'foundation' ? 9 : bracket.code === 'control' ? 11 : 13,
        allocatedMinutes: 13,
        stopLossMinutes: 14,
        focusRule: '不先通读全流程细节！直接看设问倒推对应步：原料预处理（粉碎/酸浸作用）、调 pH、陌生氧化还原配平。',
        abandonRule: 'Ksp 复杂比值或冷门晶胞空隙计算卡超 2 分钟立即放弃这 2 分，跳做实验大题！',
        checkRule: '化学方程式四步扫查：条件、可逆号、↑↓、配平原子与电荷守恒。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'chem-s4',
        label: '化学实验探究大题',
        questionRange: '16 题（15分）',
        fullPoints: 15,
        expectedTargetPoints: bracket.code === 'foundation' ? 9 : bracket.code === 'control' ? 12 : 14,
        allocatedMinutes: 13,
        stopLossMinutes: 14,
        focusRule: '仪器的作用答法遵循“物理操作目的 + 化学除杂/防倒吸/防挥发目的”双句模板；滴定终点现象写清变色且半分钟不恢复。',
        abandonRule: '纯度计算若带两层稀释倍数算不通超 3 分钟，保留中间关系式直接切原理题。',
        checkRule: '核对“取最后一次洗涤液”检验特征离子试剂是否写全。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'chem-s5',
        label: '反应原理综合（ΔH / Kp / 转化率曲线）',
        questionRange: '17 题（15分）',
        fullPoints: 15,
        expectedTargetPoints: bracket.code === 'foundation' ? 8 : bracket.code === 'control' ? 11 : 13,
        allocatedMinutes: 12,
        stopLossMinutes: 13,
        focusRule: '盖斯定律先圈标明物质聚集状态 (g)/(l)/(s) 与 ΔH 正负号；Kp 平衡先画“三段式 + 压强/投料比换算”。',
        abandonRule: '多重并行反应 Kp 方程组卡超 3 分钟立即转写有机推断题，保证有机前 4 空稳拿！',
        checkRule: '核查热化学方程计量数是否与 ΔH 单位 kJ/mol 匹配。',
        priorityLevel: 'selective_cap',
      },
      {
        id: 'chem-s6',
        label: '有机推断与结构 + 涂卡方程式全扫',
        questionRange: '18 题 + 终审（13分）',
        fullPoints: 13,
        expectedTargetPoints: bracket.code === 'foundation' ? 8 : bracket.code === 'control' ? 11 : 12,
        allocatedMinutes: 15,
        stopLossMinutes: 15,
        focusRule: '碳数不饱和度前后一比直接定框架；写反应方程式绝对不漏小分子 H2O/HX/ROH！最后留 3 分钟专查“↑↓/可逆/杂化/碳四价”。',
        abandonRule: '最后一步逆向多步合成路线若想不出，只写前 1–2 步标准转换（卤代→醇→醛→酸）拿过程分。',
        checkRule: '收卷前扫一遍所有有机结构简式：检查每一个碳是否为 4 价！',
        priorityLevel: 'must_secure',
      },
    ];
    segments = buildSegmentsWithTimeline(raw);
    questionOrderPlan = {
      recommendedOrder: 'Q1–14（22m 清场并涂卡）→ 有机/实验（高稳拿）→ 工艺流程 → 反应原理压轴计算',
      reason: '化学 4 道大题阅读量极大但设问彼此独立，切忌死盯一道工艺流程/Kp 计算卡死导致最后简单的有机前 4 空没写完。',
      triggersToSwitch: '任一大题某一小问计算（如 Ksp、Kp 或同分异构体）停滞超 2.5 分钟立刻跳过。',
    };
    abandonLines = [
      {
        questionTag: '复杂晶胞配位/密度与 Ksp 连算空',
        triggerCondition: '分母带多个根号或小数连续换算超时 > 2.5 分钟',
        fallbackAction: '仅写出理论表达式不硬算到小数，立即收割有机题的官能团名称与反应类型送分空。',
        pointsSavedEstimate: 6,
      },
      {
        questionTag: '限定条件同分异构体数目空',
        triggerCondition: '枚举超过 2.5 分钟仍未按碳链对称分类数清',
        fallbackAction: '先填你已经分好类的保底数，直接做后面的合成方程式与实验文字简答。',
        pointsSavedEstimate: 4,
      },
    ];
    checkCadence = [
      { phaseLabel: '开考第 22 分钟', minuteMark: '22:00', actions: ['完成 Q1–Q14 涂卡，进入四大题战区（每大题控制在 11–13 分钟内）。'] },
      { phaseLabel: '开考第 60 分钟', minuteMark: '60:00', actions: ['无论前三道大题计算是否卡顿，必须进入第 18 题有机，绝不留白送分空！'] },
      { phaseLabel: '考前最后 3 分钟', minuteMark: '72:00 – 75:00', actions: ['碳四价核查、化学式大小写、状态符号↑↓与加热催化剂条件全局扫描。'] },
    ];
    cardFillMarks = [{ minuteMark: '22:00', scope: 'Q1–Q14 单选全涂', note: '入四大题前 100% 涂完' }];
    draftAndCardRules = [
      { id: 'chem-d1', category: '草稿分区', ruleTitle: '盖斯定律/三段式专用独立算区', detail: '每次目标反应加减倍乘均用箭头标明倍乘数（×2, ×-1），避免只心算符号看反。' },
      { id: 'chem-d2', category: '涂卡节点', ruleTitle: '第 22 分钟立刻涂完 14 题机读卡', detail: '后续四大题全为主观填空，早涂完卡可彻底告别串号恐慌。' },
      { id: 'chem-d3', category: '心态与改选', ruleTitle: '方程式配平最后一步必核对“原子+总电荷”', detail: '离子反应写完必数左右两边总电荷与 O 原子数目，3 秒揪出配平错漏。' },
    ];
  } else if (paperId === 'bio') {
    const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = [
      {
        id: 'bio-s1',
        label: '全部单项选择题（Q1–Q15）',
        questionRange: '客观选择题（45分）',
        fullPoints: 45,
        expectedTargetPoints: bracket.code === 'foundation' ? 33 : bracket.code === 'control' ? 36 : 42,
        allocatedMinutes: 20,
        stopLossMinutes: 2,
        focusRule: '用“教材黑体字原话照妖镜”秒杀错误选项！圈出题干中的“根本原因/直接原因/特异性/细胞内”。',
        abandonRule: '遗传图谱概率选择算超 2 分钟立刻标 △ 暂时选一合理项，先打大题再回算。',
        checkRule: '做完选择题 1.5 分钟内立刻涂卡，保持 55 分钟充裕时间打大题文字表达！',
        priorityLevel: 'must_secure',
      },
      {
        id: 'bio-s2',
        label: '细胞代谢大题（光合与呼吸曲线）',
        questionRange: '大题 1（11分）',
        fullPoints: 11,
        expectedTargetPoints: bracket.code === 'foundation' ? 8 : bracket.code === 'control' ? 9 : 11,
        allocatedMinutes: 10,
        stopLossMinutes: 11,
        focusRule: '第一时间定性题目数据是“净光合”还是“真光合”！原因简答题严格按“光反应产物↓ → C3 还原↓ → 有机物↓”因果链逐节写出。',
        abandonRule: '曲线面积复杂比值超过 2 分钟立即跳过，保证文字因果链不丢分。',
        checkRule: '核查：叶绿体基质 vs 类囊体薄膜、线粒体基质 vs 内膜写准没有。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'bio-s3',
        label: '稳态调节 & 实验设计大题',
        questionRange: '大题 2–3（22分）',
        fullPoints: 22,
        expectedTargetPoints: bracket.code === 'foundation' ? 14 : bracket.code === 'control' ? 17 : 20,
        allocatedMinutes: 19,
        stopLossMinutes: 20,
        focusRule: '实验设计四件套不漏字：“随机均分两组并编号 → 除自变量外其他条件相同且适宜 → 一段时间后测指标 → 预期结果若…则…”。',
        abandonRule: '长空文字表述先把得分核心词（受体、分级调节、负反馈、体液免疫）写实，不纠结文采装饰。',
        checkRule: '逐字检查教材专有名词无错别字（如“突触”不是“突处”，“类囊体”不是“类囊膜”）。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'bio-s4',
        label: '遗传推理与自由组合/伴性遗传大题',
        questionRange: '大题 4（12分）',
        fullPoints: 12,
        expectedTargetPoints: bracket.code === 'foundation' ? 6 : bracket.code === 'control' ? 8 : 11,
        allocatedMinutes: 14,
        stopLossMinutes: 14,
        focusRule: '先拆单基因求概率，再用乘法原则合并，不直接画 16 格棋盘格浪费时间！先拿基因型判断与“遵循自由组合定律原因”送分空。',
        abandonRule: '致死配子或复杂三对基因倒推超过 5 分钟算不清，跳过最后一空去把生态工程题满分锁进口袋！',
        checkRule: '核对题目问“患病概率”还是“患病男孩占比 / 男孩中患病概率”！',
        priorityLevel: 'selective_cap',
      },
      {
        id: 'bio-s5',
        label: '生态系统 / 生物技术工程 + 术语扫描',
        questionRange: '大题 5 + 全卷校对（10分）',
        fullPoints: 10,
        expectedTargetPoints: bracket.code === 'foundation' ? 7 : bracket.code === 'control' ? 9 : 10,
        allocatedMinutes: 12,
        stopLossMinutes: 12,
        focusRule: '生物工程稳抓 PCR 引物方向（5\'→3\'）、双酶切不自连环化、碳循环与能量传递效率计算，最后 4 分钟全卷核对长句逻辑与错别字。',
        abandonRule: '无恋战，确保字迹清楚、无空白格。',
        checkRule: '专有名词“碳/氮”、“线粒体/叶绿体”、“基因自由组合/交叉互换”无混淆与错字。',
        priorityLevel: 'must_secure',
      },
    ];
    segments = buildSegmentsWithTimeline(raw);
    questionOrderPlan = {
      recommendedOrder: '全部单选（≤20 min）→ 【20m 涂卡】 → 代谢 + 生态/生物工程（高稳拿）→ 稳态实验设计 → 遗传计算大题',
      reason: '生物“会写但被阅卷扣文字分”最致命！压紧选择用时并把遗传压轴放在稳拿全分题之后，保证字字落点精准。',
      triggersToSwitch: '遗传大题多对基因致死分支推导超 4 分钟无明确比例 → 先取前 2 空直接去写生态与工程送分大题。',
    };
    abandonLines = [
      {
        questionTag: '遗传题最后一问复杂致死/三对连锁概率空',
        triggerCondition: '配子拆分连续算出异常分母耗时 > 4 分钟',
        fallbackAction: '保住前几空显隐性判定、亲本基因型与杂交方案思路分，把时间用来把其他 4 道大题的“对照/单一变量/因果词”写全。',
        pointsSavedEstimate: 5,
      },
    ];
    checkCadence = [
      { phaseLabel: '开考第 20 分钟', minuteMark: '20:00', actions: ['全部选择题涂卡完毕，转入主观题精准套模板阶段。'] },
      { phaseLabel: '开考第 52 分钟', minuteMark: '52:00', actions: ['生态/代谢/稳态全拿分部分清盘，切入遗传推理与大题终审。'] },
      { phaseLabel: '考前最后 4 分钟', minuteMark: '71:00 – 75:00', actions: ['逐行扫描长填空因果闭环、“男孩患病 vs 患病男孩”口径、黑体字错别字。'] },
    ];
    cardFillMarks = [{ minuteMark: '20:00', scope: 'Q1–Q15 选择全涂', note: '留足 55 分钟打主观表达' }];
    draftAndCardRules = [
      { id: 'bio-d1', category: '草稿分区', ruleTitle: '净/真光合三行对齐式与单基因概率拆分栏', detail: '光合写“总=净+呼吸”对应数值，遗传每对基因分栏算好比例再用乘法。' },
      { id: 'bio-d2', category: '涂卡节点', ruleTitle: '第 20 分钟做完即涂，留 55 分钟打采分文字', detail: '生物选择题快而不乱，文字大题必须写得像教材参考答案一样完整。' },
      { id: 'bio-d3', category: '心态与改选', ruleTitle: '不拿感觉改教材原话题', detail: '选择题若有一项明显符合教材黑体字原句表述，除非找错主语，绝不临场改错。' },
    ];
  } else {
    // lizong150 (300 pts / 150 min) — Dynamically customized order based on Bio/Chem vs Phy strength!
    const latest =
      state.exams.length > 0 ? (state.exams[state.exams.length - 1]?.scores ?? state.base) : state.base;
    const phyPct = Math.round(((Number(latest.phy) || 0) / 100) * 100);
    const chemPct = Math.round(((Number(latest.chem) || 0) / 100) * 100);
    const bioPct = Math.round(((Number(latest.bio) || 0) / 100) * 100);
    const chemBioAvg = (chemPct + bioPct) / 2;
    const preferChemBioFirst = chemBioAvg >= phyPct - 2;

    const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = preferChemBioFirst
      ? [
          {
            id: 'lz-s1',
            label: '第一战区：生物单选 Q1–Q6 + 化学单选 Q7–Q13',
            questionRange: '1 – 13 题（78分）',
            fullPoints: 78,
            expectedTargetPoints: bracket.code === 'foundation' ? 56 : bracket.code === 'control' ? 65 : 72,
            allocatedMinutes: 21,
            stopLossMinutes: 2,
            focusRule: `你当前化生均分率（${Math.round(chemBioAvg)}%）强于或稳于物理（${phyPct}%），生+化选择必须高节奏拿下（均值 <1.6 min/题），建立高分气场！`,
            abandonRule: 'Q12–13 电解/滴定压轴选择算超 2.5 分钟先标记跳做物理选择。',
            checkRule: '生、化客观 13 题完先统一涂卡，防止后面手忙。',
            priorityLevel: 'must_secure',
          },
          {
            id: 'lz-s2',
            label: '第二战区：物理选择 Q14–Q21（5 单 + 3 多）',
            questionRange: '14 – 21 题（48分）',
            fullPoints: 48,
            expectedTargetPoints: bracket.code === 'foundation' ? 28 : bracket.code === 'control' ? 34 : 41,
            allocatedMinutes: 21,
            stopLossMinutes: 3,
            focusRule: '前 42 分钟必须完成全部 21 道选择题并全部涂卡完毕！物理多选 Q19–21 保底拿确定一半，不恋战！',
            abandonRule: '第 42 分钟强制清盘 21 题机读卡，Q18/21 超时先估算蒙填。',
            checkRule: '42 分钟死线完成 1–21 机读卡全涂！',
            priorityLevel: 'steady_gain',
          },
          {
            id: 'lz-s3',
            label: '第三战区（优势先攻）：生物大题 + 化学三大大题',
            questionRange: '生物大题 + 化学大题（约 112分）',
            fullPoints: 112,
            expectedTargetPoints: bracket.code === 'foundation' ? 76 : bracket.code === 'control' ? 88 : 100,
            allocatedMinutes: 56,
            stopLossMinutes: 11,
            focusRule: '按「先化生后物理」优势定制：先抢生物稳态/代谢/选修 + 化学工艺/实验/有机全部高性价比采分空，把口袋先装满 200+！',
            abandonRule: '化学 Kp 复杂除法或生物遗传致死倒推超过 3 分钟立即标 △ 切出，立刻进物理大题。',
            checkRule: '生物检查黑体术语，化学扫描 ↑↓ 与反应条件配平。',
            priorityLevel: 'must_secure',
          },
          {
            id: 'lz-s4',
            label: '第四战区：物理实验 Q22–23 + 计算 Q24 + 压轴 Q25(1)(2)',
            questionRange: '物理大题（62分）',
            fullPoints: 62,
            expectedTargetPoints: bracket.code === 'foundation' ? 30 : bracket.code === 'control' ? 40 : bracket.code === 'sprint985' ? 49 : 55,
            allocatedMinutes: 42,
            stopLossMinutes: 10,
            focusRule: '手握化生保底分从容打物理：实验读数精准拿满 + Q24/Q25 第一二问全写原始公式拿过程分，不强算繁琐最终数！',
            abandonRule: 'Q25 第(3)问多过程迭代超 4 分钟直接列完动量/能量原始方程停止。',
            checkRule: '物理大题必写“以……为正方向”和原始定理式。',
            priorityLevel: 'selective_cap',
          },
          {
            id: 'lz-s5',
            label: '第五战区：全卷三科机读卡与跨科易错终审',
            questionRange: '全卷复核',
            fullPoints: 0,
            expectedTargetPoints: 0,
            allocatedMinutes: 10,
            stopLossMinutes: 10,
            focusRule: '最后 10 分钟停攻压轴终问：全卷三科答题框对应检查 + 高频错因清单逐项扫描 + 补涂跳过的 △ 题。',
            abandonRule: '禁止最后 3 分钟凭直觉推翻稳妥选项！',
            checkRule: '核对物/化/生三大块是否答在指定框区，绝无窜区。',
            priorityLevel: 'must_secure',
          },
        ]
      : [
          {
            id: 'lz-s1',
            label: '第一战区：物理选择 Q14–Q21 + 生化选择 Q1–Q13',
            questionRange: '1 – 21 题（126分）',
            fullPoints: 126,
            expectedTargetPoints: bracket.code === 'foundation' ? 84 : bracket.code === 'control' ? 99 : 113,
            allocatedMinutes: 42,
            stopLossMinutes: 3,
            focusRule: `你物理优势突出（${phyPct}%），头脑最清醒时先攻物理选择再横扫生化单选，42 分钟内清场全部 21 题并涂卡！`,
            abandonRule: 'Q18/21 超时 3 分钟先保一半多选分或标记蒙选。',
            checkRule: '42 分钟死线完成 1–21 机读卡全涂！',
            priorityLevel: 'must_secure',
          },
          {
            id: 'lz-s2',
            label: '第二战区（优势先攻）：物理实验 + 计算 Q24–Q25',
            questionRange: '物理大题（62分）',
            fullPoints: 62,
            expectedTargetPoints: bracket.code === 'foundation' ? 38 : bracket.code === 'control' ? 48 : 56,
            allocatedMinutes: 40,
            stopLossMinutes: 12,
            focusRule: '趁前 80 分钟算力巅峰拿下物理全卷核心大题，但第 82 分钟无论是否算完 Q25(3) 必须切科！',
            abandonRule: '第 82 分钟硬切化学与生物，绝不让物理最后一问吞掉化生 100 分大题！',
            checkRule: '查物理量纲、有效数字与正方向定义。',
            priorityLevel: 'must_secure',
          },
          {
            id: 'lz-s3',
            label: '第三战区：化学三大大题（流程/原理/实验/选做）',
            questionRange: '化学大题（58分）',
            fullPoints: 58,
            expectedTargetPoints: bracket.code === 'foundation' ? 35 : bracket.code === 'control' ? 43 : 51,
            allocatedMinutes: 35,
            stopLossMinutes: 11,
            focusRule: '每个化学大题卡在 10–11 分钟内，遇到 Ksp/Kp 复杂数值硬算超过 2.5 分钟留算式跳写下一题。',
            abandonRule: '不纠结选做题冷门晶胞空间几何数值化简。',
            checkRule: '扫描所有化学方程式↑↓、可逆符号与反应条件。',
            priorityLevel: 'steady_gain',
          },
          {
            id: 'lz-s4',
            label: '第四战区：生物五大题（代谢/调节/遗传/生态）',
            questionRange: '生物大题（54分）',
            fullPoints: 54,
            expectedTargetPoints: bracket.code === 'foundation' ? 34 : bracket.code === 'control' ? 42 : 48,
            allocatedMinutes: 25,
            stopLossMinutes: 8,
            focusRule: '生物文字题用教材黑体字与“实验四步模板”精准落点，遗传最后复杂概率留到末尾补算。',
            abandonRule: '遗传复杂概率超 3.5 分钟直接留基因型与步骤框架分。',
            checkRule: '查专有名词无错别字、“患病男孩 vs 男孩患病”。',
            priorityLevel: 'steady_gain',
          },
          {
            id: 'lz-s5',
            label: '第五战区：全卷三科机读卡与高频错因终审',
            questionRange: '全卷复核',
            fullPoints: 0,
            expectedTargetPoints: 0,
            allocatedMinutes: 8,
            stopLossMinutes: 8,
            focusRule: '最后 8 分钟全卷复核三科框区对应、方程式状态与物理量纲正负号。',
            abandonRule: '停算全新压轴题！',
            checkRule: '核对机读卡与主观框区。',
            priorityLevel: 'must_secure',
          },
        ];
    segments = buildSegmentsWithTimeline(raw);

    questionOrderPlan = preferChemBioFirst
      ? {
          recommendedOrder:
            '生化选择(21m) → 物理选择(21m) → 【42m 全涂卡】 → 【先化生后物理】生物大题 + 化学大题(56m) → 物理实验与大题(42m) → 10m 复查',
          reason: `依据你的三科实测强弱（生物 ${bioPct}% / 化学 ${chemPct}% / 物理 ${phyPct}%），化生得分性价比明显高于物理压轴，采取“先化生后物理”可先锁死 200+ 稳分，再从容用物理原始方程抢步骤分！`,
          triggersToSwitch: '第 42 分钟必须涂完 1–21 选择卡；化学 Ksp/遗传某小问卡 3 分钟即过，第 98 分钟准时切入物理大题。',
        }
      : {
          recommendedOrder:
            '物理选择 → 生化选择 → 【42m 全涂卡】 → 【优势先攻】物理大题(40m) → 化学大题(35m) → 生物大题(25m) → 8m 复查',
          reason: `依据你的三科实测强弱（物理 ${phyPct}% 领先化生均值 ${Math.round(chemBioAvg)}%），前 80 分钟用清醒算力先啃物理高分大题，第 82 分钟硬切化生稳收基础分。`,
          triggersToSwitch: '第 82 分钟无论物理压轴是否完成必须切科，绝不让物理单问吞掉化生 100 分送分仓！',
        };

    abandonLines = [
      {
        questionTag: '选择题第 21 题（物理多选压轴）',
        triggerCondition: '到达开考第 40 分钟红线仍算不清 C、D 选项',
        fallbackAction: '只涂稳当的 1–2 项立省 4 分钟，守住全卷 42 分钟客观清场铁律！',
        pointsSavedEstimate: 10,
      },
      {
        questionTag: '物理第 25 题(3)问 & 化学 Ksp 多步复杂除算',
        triggerCondition: '距离收卷 ≤ 18 分钟或单小问卡顿 > 3.5 分钟',
        fallbackAction: '物理写出动量/磁场半径原始式停算，迅速将时间兑现给更稳的生物文字简答与化学有机空。',
        pointsSavedEstimate: 12,
      },
    ];
    checkCadence = [
      { phaseLabel: '第 42 分钟客观清盘线', minuteMark: '42:00', actions: ['1–21 题机读卡 100% 涂完核齐，绝不拖入第 45 分钟后。'] },
      { phaseLabel: '第 98 分钟跨科切换线', minuteMark: preferChemBioFirst ? '98:00' : '82:00', actions: [preferChemBioFirst ? '化生大题主力清盘，立即切入物理实验与计算大题。' : '物理大题限时收尾，立刻切入化学与生物稳拿大题。'] },
      { phaseLabel: '考前最后 8–10 分钟铁律', minuteMark: '140:00 – 150:00', actions: ['全卷三科答题框错位检查 + 高频错因优先扫描 + 机读卡复核。'] },
    ];
    cardFillMarks = [
      { minuteMark: '21:00', scope: 'Q1–Q13 生化客观', note: '先涂稳 13 题防串号' },
      { minuteMark: '42:00', scope: 'Q14–Q21 物理客观', note: '全卷 21 题机读卡彻底清空' },
    ];
    draftAndCardRules = [
      { id: 'lz-d1', category: '草稿分区', ruleTitle: '草稿纸按物 / 化 / 生三栏分隔防止看串数字', detail: '理综三科同时动笔时尤其忌讳混乱涂画，各科专用 1 列草稿栏。' },
      { id: 'lz-d2', category: '涂卡节点', ruleTitle: '42 分钟节点统一完成 21 题机读卡', detail: '150 分钟高强度考试最易在铃响前手忙脚乱串涂多选题。' },
      { id: 'lz-d3', category: '心态与改选', ruleTitle: '跨科切换时强制清零上一题情绪', detail: '物理压轴没想通立即深呼吸 3 秒，把大脑彻底切回化学/生物模式，避免带着焦躁算错送分题。' },
    ];
  }

  const speedProfile = computePersonalSpeedProfile(
    paperId,
    state,
    segments,
    simulatedScore,
    meta.fullScore
  );

  const stopLossMult = clamp(state.engineConfig?.strategyStopLossMult ?? 1.5, 1.1, 2.5);

  const battleSheet: BattleSheetSummary = {
    timeByCategory: baselineStats.map((b) => ({
      category: b.category,
      questionRange: b.questionTypeLabel,
      minutes: b.allocatedMinutes,
      points: b.fullPoints,
      stopLossMin: Number(
        Math.max(1.8, Math.min(b.allocatedMinutes, b.avgMinPerQuestion * stopLossMult)).toFixed(1)
      ),
      note: `均 ${b.avgMinPerQuestion}m/题 · ${b.pointsPerMin}分/m`,
    })),
    customOrder: questionOrderPlan.recommendedOrder,
    orderRationale: questionOrderPlan.reason,
    subjectStrengthRanking,
    abandonRules: abandonLines.map((ab) => ({
      target: ab.questionTag,
      budgetOverMin: Number(Math.max(2, Math.round(ab.pointsSavedEstimate * 0.45))),
      action: `${ab.triggerCondition} → ${ab.fallbackAction}`,
    })),
    prioritizedChecks,
    cardFillMarks,
  };

  const totalExpected = segments.reduce((a, b) => a + b.expectedTargetPoints, 0);
  const predictedExecutionBonus = clamp(
    Math.round(totalExpected - simulatedScore + (paperId === 'lizong150' ? 9 : 5)),
    3,
    paperId === 'lizong150' ? 24 : 16
  );

  const plan: ExamStrategyPlan = {
    paperId,
    title: meta.title,
    subtitle: meta.subtitle,
    totalMinutes: meta.totalMinutes,
    fullScore: meta.fullScore,
    currentBaselineScore,
    simulatedScore,
    targetBracketLabel: bracket.label,
    predictedExecutionBonus,
    stopLossMultiplier: stopLossMult,
    nationalBaselineStats: baselineStats,
    speedProfile,
    battleSheet,
    questionOrderPlan,
    segments,
    abandonLines,
    checkCadence,
    draftAndCardRules,
    personalizedAlerts,
  };
  byPaper.set(cacheKey, plan);
  return plan;
}
