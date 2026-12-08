import { ALL_CARDS, SICHUAN_DRILLS, addDays, diffDays, getSprintDayMeta, todayIso } from '../data/curriculum';
import {
  CardFsrsState,
  Flashcard,
  FsrsRating,
  InterferenceTwinCluster,
  MistakeRecord,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';

// FSRS-4.5 calibrated default parameter vector
const W = {
  s0: [0.4, 1.2, 3.1, 7.8] as const, // Initial stability for ratings 1..4
  d0_4: 4.9,
  dSlope: 0.94,
  dDecay: 0.72,
  w8: 1.54,
  w9: 0.14,
  w10: 1.01,
  w11: 1.93,
  w12: 0.11,
  w13: 0.29,
  w14: 2.27,
  hardPenalty: 0.72,
  easyBonus: 1.35,
  targetRetention: 0.9,
};

const FACTOR = 19 / 81; // Ensures R(S, S) = 0.90 under power-law exponent -0.5

export function computeRetrievability(elapsedDays: number, stability: number): number {
  const s = Math.max(0.25, stability);
  const t = Math.max(0, elapsedDays);
  return Math.pow(1 + FACTOR * (t / s), -0.5);
}

export function nextIntervalFromStability(
  stability: number,
  requestRetention = W.targetRetention
): number {
  const s = Math.max(0.25, stability);
  const raw = (s / FACTOR) * (Math.pow(requestRetention, -2) - 1);
  return Math.max(1, Math.min(90, Math.round(raw)));
}

export function inferInitialStabilityFromBox(box: number): number {
  if (box <= 0) return 0.5;
  if (box === 1) return 1.5;
  if (box === 2) return 4.0;
  if (box === 3) return 8.5;
  return 16.0;
}

export function getCardMetrics(
  cardState: CardFsrsState | undefined,
  today = todayIso()
): {
  stability: number;
  difficulty: number;
  elapsedDays: number;
  retrievability: number;
  retrievabilityPct: number;
  lapses: number;
  isDue: boolean;
} {
  if (!cardState) {
    return {
      stability: 0.4,
      difficulty: 5.5,
      elapsedDays: 0,
      retrievability: 0,
      retrievabilityPct: 0,
      lapses: 0,
      isDue: true,
    };
  }
  const stability = cardState.stability ?? inferInitialStabilityFromBox(cardState.box);
  const difficulty = cardState.difficulty ?? Math.max(2, 6.2 - cardState.box * 0.7);
  const lastRef = cardState.lastReviewAt || addDays(cardState.due, -Math.max(1, Math.round(stability)));
  const elapsedDays = Math.max(0, diffDays(lastRef, today));
  const retrievability =
    cardState.reps === 0 && !cardState.lastReviewAt
      ? 0.45
      : computeRetrievability(elapsedDays, stability);
  return {
    stability,
    difficulty,
    elapsedDays,
    retrievability,
    retrievabilityPct: Math.round(retrievability * 100),
    lapses: cardState.lapses ?? 0,
    isDue: cardState.due <= today,
  };
}

export function computeNextFsrsState(
  prev: CardFsrsState | undefined,
  rating: FsrsRating,
  today = todayIso(),
  retrievalPct?: number,
  targetRetention = W.targetRetention
): CardFsrsState {
  const clampD = (d: number) => Math.max(1, Math.min(10, Number(d.toFixed(2))));

  if (!prev || prev.reps === 0) {
    const s0 = W.s0[rating - 1] ?? W.s0[2];
    const d0 = clampD(W.d0_4 - (rating - 3) * W.dSlope);
    const interval = rating === 1 ? 0 : nextIntervalFromStability(s0, targetRetention);
    return {
      box: rating === 1 ? 0 : Math.min(4, rating - 1),
      due: addDays(today, interval),
      reps: 1,
      stability: Number(s0.toFixed(2)),
      difficulty: d0,
      lapses: rating === 1 ? 1 : 0,
      lastReviewAt: today,
      lastGrade: rating,
      lastRetrievalPct: retrievalPct,
    };
  }

  const metrics = getCardMetrics(prev, today);
  const S = metrics.stability;
  const D = metrics.difficulty;
  const R = Math.max(0.05, Math.min(0.99, metrics.retrievability || 0.7));

  // Mean-reverting FSRS difficulty update
  const nextDLinear = D - W.dDecay * (rating - 3);
  const d0_3 = W.d0_4;
  const nextD = clampD(0.85 * nextDLinear + 0.15 * d0_3);

  let nextS: number;
  let lapses = metrics.lapses;

  if (rating === 1) {
    lapses += 1;
    nextS =
      W.w11 *
      Math.pow(nextD, -W.w12) *
      (Math.pow(S + 1, W.w13) - 1) *
      Math.exp(W.w14 * (1 - R));
    nextS = Math.max(0.3, Math.min(S, nextS));
  } else {
    const mod =
      rating === 2 ? W.hardPenalty : rating === 4 ? W.easyBonus : 1.0;
    const growth =
      Math.exp(W.w8) *
      (11 - nextD) *
      Math.pow(S, -W.w9) *
      (Math.exp(W.w10 * (1 - R)) - 1) *
      mod;
    nextS = S * (1 + Math.max(0.05, growth));
    nextS = Math.max(0.5, Math.min(180, nextS));
  }

  const interval = rating === 1 ? 0 : nextIntervalFromStability(nextS, targetRetention);
  const nextBox =
    rating === 1
      ? 0
      : rating === 2
        ? Math.max(1, prev.box)
        : Math.min(4, prev.box + (rating === 4 ? 2 : 1));

  return {
    box: nextBox,
    due: addDays(today, interval),
    reps: prev.reps + 1,
    stability: Number(nextS.toFixed(2)),
    difficulty: nextD,
    lapses,
    lastReviewAt: today,
    lastGrade: rating,
    lastRetrievalPct: retrievalPct ?? prev.lastRetrievalPct,
  };
}

export function previewFsrsIntervals(
  prev: CardFsrsState | undefined,
  today = todayIso(),
  targetRetention = W.targetRetention
): Record<FsrsRating, { days: number; nextStability: number }> {
  const out = {} as Record<FsrsRating, { days: number; nextStability: number }>;
  ([1, 2, 3, 4] as FsrsRating[]).forEach((r) => {
    const next = computeNextFsrsState(prev, r, today, undefined, targetRetention);
    const days = Math.max(0, diffDays(today, next.due));
    out[r] = { days, nextStability: next.stability || 0.4 };
  });
  return out;
}

/**
 * High-interference confusable twin clusters across Sichuan Gaokao subjects
 */
export const INTERFERENCE_CLUSTERS: InterferenceTwinCluster[] = [
  {
    id: 'int-phy-rope-spring',
    subj: 'phy',
    title: '轻绳突变 vs 弹簧/橡皮筋连续变化',
    contrastRule: '轻绳/轻杆内部微小形变几乎为零，剪断瞬间张力立即清零；弹簧存在宏观形变，剪断瞬间对未断一侧的弹力保持原值不变。',
    conceptA: '轻绳瞬时突变模型',
    conceptB: '轻弹簧瞬时不可突变模型',
    keywordsA: ['轻绳', '剪断', '绳'],
    keywordsB: ['弹簧', '瞬时', '形变'],
    examPitfall: '做动力学瞬时加速度选择时，把剪断后“弹簧弹力突变为零”当作轻绳规律。',
  },
  {
    id: 'int-phy-friction',
    subj: 'phy',
    title: '静摩擦力计算 vs 滑动摩擦力 μN',
    contrastRule: '滑动摩擦 f = μN 仅随动摩擦因数和正压力变；静摩擦大小由平衡条件或牛顿第二定律动态求解，μN 只给出最大临界上限。',
    conceptA: '静摩擦力动态求解',
    conceptB: '滑动摩擦力 μN',
    keywordsA: ['静摩擦'],
    keywordsB: ['滑动摩擦', 'μN', '动摩擦'],
    examPitfall: '未判别物体是否已开始相对滑动就直接用 f = μN 代入。',
  },
  {
    id: 'int-phy-hand-rules',
    subj: 'phy',
    title: '安培/洛伦兹力左手 vs 电磁感应右手',
    contrastRule: '“因电而动用左手”（已知电流/电荷速度求受力方向）；“因动生电用右手”（已知导体运动求感应电动势/电流方向）。',
    conceptA: '左手定则（受力判定）',
    conceptB: '右手定则/楞次定律（感应电流）',
    keywordsA: ['洛伦兹力', '安培力', '左手'],
    keywordsB: ['右手', '感应电流', '楞次'],
    examPitfall: '双杆切割问题中把手势弄反导致感应电流方向和安培力方向全反。',
  },
  {
    id: 'int-phy-cap',
    subj: 'phy',
    title: '电容器恒接电源（U不变）vs 断开电源（Q不变）',
    contrastRule: 'U 恒定看 E=U/d 与 C∝1/d；Q 恒定直接背穿结论 E = 4πkQ/(ε_r S) 与板间距 d 无关！',
    conceptA: '接电源 U 不变动态分析',
    conceptB: '断开电源 Q 不变场强结论',
    keywordsA: ['U不变', '接电源', '电压'],
    keywordsB: ['Q不变', '断开', '电荷量'],
    examPitfall: '忘记断开电源拉开极板时电场强度 E 与板间距 d 无关。',
  },
  {
    id: 'int-phy-overweight',
    subj: 'phy',
    title: '超重/失重看加速度方向 a vs 速度方向 v',
    contrastRule: '减速上升（v↑, a↓）同样处于失重状态！超重失重仅看加速度 a 的竖直分量指向（a↑超重，a↓失重）。',
    conceptA: '加速度向上超重',
    conceptB: '加速度向下失重',
    keywordsA: ['超重'],
    keywordsB: ['失重', '完全失重'],
    examPitfall: '看见速度向上就误判超重。',
  },
  {
    id: 'int-chem-cells',
    subj: 'chem',
    title: '原电池阴阳离子流向 vs 电解池阴阳离子流向',
    contrastRule: '原电池：阳离子移向正极、阴离子移向负极；电解池：阳离子移向阴极、阴离子移向阳极（电化学池中阳离子永远走向发生还原反应的一极）。',
    conceptA: '原电池内电路离子迁移',
    conceptB: '电解池离子迁移与放电顺序',
    keywordsA: ['原电池', '正极', '负极'],
    keywordsB: ['电解', '阳极', '阴极'],
    examPitfall: '二次电池充放电切换时忘记阴离子走向反向。',
  },
  {
    id: 'int-chem-salt',
    subj: 'chem',
    title: '酸式盐 NaHCO3 显碱性 vs NaHSO3 / NaH2PO4 显酸性',
    contrastRule: '判断酸式盐 NaHA 酸碱性必须对比 Kh2 = Kw/Ka1 与 Ka2；NaHCO3/NaHS 是水解>电离显碱，NaHSO3/NaH2PO4 是电离>水解显酸！',
    conceptA: '水解主导型酸式盐（NaHCO3）',
    conceptB: '电离主导型酸式盐（NaHSO3/NaH2PO4）',
    keywordsA: ['NaHCO3', '碳酸氢', '水解'],
    keywordsB: ['NaHSO3', 'NaH2PO4', '电离大于水解', '酸式盐'],
    examPitfall: '死背“酸式盐都显碱性”误判亚硫酸氢钠、磷酸二氢钠。',
  },
  {
    id: 'int-chem-titration',
    subj: 'chem',
    title: '配标准液定容俯视 vs 滴定终点俯视读数误差',
    contrastRule: '配标准液定容俯视→溶液体积偏小→c(标)偏高→消耗V(标)偏小→测定结果偏低；滴定终点俯视读数→读数V(末)偏小→偏低，起始俯视→ΔV偏大→偏高！',
    conceptA: '配液定容俯视（c标变高）',
    conceptB: '滴定管俯仰视读数（V读数偏移）',
    keywordsA: ['配制', '定容', '俯视'],
    keywordsB: ['滴定', '仰视', '终点'],
    examPitfall: '两者俯视完全是不同仪器和因果链路，套错口诀直接相反。',
  },
  {
    id: 'int-bio-photo-point',
    subj: 'bio',
    title: '整株光补偿点 vs 单个叶肉细胞 O2 产消关系',
    contrastRule: '整株光补偿点净光合=0 时，叶肉细胞总光合产 O2 必须大于自身呼吸耗 O2（还要养活根茎等非光合器官）。',
    conceptA: '整株植物光补偿点',
    conceptB: '单个叶肉细胞代谢补偿点',
    keywordsA: ['光补偿点', '整株', '净光合'],
    keywordsB: ['叶肉细胞', '非绿色', '根'],
    examPitfall: '误把“整株植物净光合=0”等价于“叶肉细胞光合=自身呼吸”。',
  },
  {
    id: 'int-bio-hormone',
    subj: 'bio',
    title: '下丘脑合成分泌 vs 垂体释放（抗利尿激素/记忆细胞 vs 浆细胞）',
    contrastRule: '抗利尿激素是“下丘脑合成分泌、垂体后叶释放”；二次免疫中“记忆B细胞增殖分化为浆细胞”，抗体由“浆细胞”而非记忆细胞分泌！',
    conceptA: '抗利尿激素合成与释放主体',
    conceptB: '免疫记忆细胞与浆细胞分工',
    keywordsA: ['抗利尿', '下丘脑', '垂体'],
    keywordsB: ['记忆', '浆细胞', '抗体'],
    examPitfall: '主观题写成“垂体合成抗利尿激素”或“记忆细胞产生抗体”直接零分。',
  },
  {
    id: 'int-bio-energy',
    subj: 'bio',
    title: '摄入量、同化量与粪便量归属 + 传递效率 vs 能量利用率',
    contrastRule: '粪便属于上一营养级同化量；生态农业提高的是能量利用率而不是营养级之间的传递效率。',
    conceptA: '粪便能量归属（上一营养级）',
    conceptB: '能量利用率 vs 传递效率',
    keywordsA: ['粪便', '同化量', '摄入'],
    keywordsB: ['利用率', '传递效率'],
    examPitfall: '误算同化量时忘减粪便，或误答生态农业提高了传递效率。',
  },
  {
    id: 'int-math-tangent',
    subj: 'math',
    title: '“在点 P 处”切线 vs “过点 P”切线',
    contrastRule: '“在 P 点”意味着 P 就是切点直接求导 f\'(x0)；“过 P 点”P 未必是切点，必须先设切点 (x0, f(x0)) 再列 f\'(x0) = (f(x0)-y_P)/(x0-x_P)。',
    conceptA: '在某点处的切线',
    conceptB: '过某点作的切线',
    keywordsA: ['在点', '切点'],
    keywordsB: ['过点', '过原点', '切线'],
    examPitfall: '把“过点 P”当成“以 P 为切点”漏掉多条切线。',
  },
  {
    id: 'int-math-symm',
    subj: 'math',
    title: 'f(x+a) 奇偶性平移符号 vs 导函数奇偶对原函数对偶',
    contrastRule: '绝对不用“左加右减”瞎猜！直接代入定义“偶函数对 x 取负号 f(-x+a)=f(x+a)”即得轴 x=a；导函数中心对称 ⇔ 原函数同横坐标轴对称。',
    conceptA: '复合函数奇偶平移定轴/中心',
    conceptB: '导函数与原函数对称对偶转化',
    keywordsA: ['奇偶性', '偶函数', '奇函数'],
    keywordsB: ['对称轴', '对称中心', '周期'],
    examPitfall: 'f(x+2) 是偶函数却死背口诀写成轴 x=-2。',
  },
  {
    id: 'int-math-vector-angle',
    subj: 'math',
    title: '线面角 sinθ = |cos<a,n>| vs 二面角 |cosφ| = |cos<n1,n2>|',
    contrastRule: '线面角用正弦 sin θ = |a·n|/(|a||n|)；二面角用两法向量夹角 |cos<n1,n2>| 且要结合图形或设问是余弦还是正弦（sin φ = √(1-cos^2)）。',
    conceptA: '线面角正弦公式',
    conceptB: '二面角法向量公式与锐钝判断',
    keywordsA: ['线面角'],
    keywordsB: ['二面角', '法向量'],
    examPitfall: '算完法向量点积除以模长就写成二面角正弦或线面角余弦。',
  },
  {
    id: 'int-cn-view',
    subj: 'chinese',
    title: '以乐景/壮景衬哀情 vs 融情于悲景（情景交融）',
    contrastRule: '杜甫“星垂平野阔，月涌大江流”后接“孤舟飘零”，属雄浑壮景反衬孤寂（乐/壮景衬哀情）；“万里悲秋”属悲景合哀情正衬。',
    conceptA: '壮景反衬哀情',
    conceptB: '悲景正衬融情',
    keywordsA: ['反衬', '乐景', '壮景'],
    keywordsB: ['意象', '融情', '情景'],
    examPitfall: '见到大好河山写景诗就一概贴“借景抒发豪迈之情”脱离诗人晚年流离语境。',
  },
  {
    id: 'int-en-verb',
    subj: 'english',
    title: '独立谓语（时态语态）vs 非谓语后置定语/状语',
    contrastRule: '先数全句有几个无连词分句！一个简单句只能有 1 个谓语动词；若后面已有 confirm/is 等独立谓语且无 that/which，前面空只能填 doing/done/to do。',
    conceptA: '非谓语动作关系（doing/done）',
    conceptB: '定语从句完整谓语（that/which + V）',
    keywordsA: ['非谓语', '分词', 'compared'],
    keywordsB: ['谓语', '定语从句', '时态'],
    examPitfall: '一看到时间状语 over the past two years 就直接填现在完成时谓语，忽略句尾已经有真谓语。',
  },
];

export interface CardInterferenceLink {
  cluster: InterferenceTwinCluster;
  twinCards: { idx: number; card: Flashcard }[];
}

export function findInterferenceForCard(
  card: Flashcard,
  selfIdx: number,
  cards: Flashcard[] = ALL_CARDS
): CardInterferenceLink | null {
  const haystack = `${card.q} ${card.a}`.toLowerCase();
  const candidates = INTERFERENCE_CLUSTERS.filter((c) => c.subj === card.s);

  let matchedCluster: InterferenceTwinCluster | null = null;
  let bestHits = 0;

  for (const cl of candidates) {
    let hits = 0;
    for (const k of [...cl.keywordsA, ...cl.keywordsB]) {
      if (haystack.includes(k.toLowerCase())) hits += 1;
    }
    if (hits > bestHits) {
      bestHits = hits;
      matchedCluster = cl;
    }
  }

  if (!matchedCluster || bestHits === 0) return null;

  const twinCards: { idx: number; card: Flashcard }[] = [];
  cards.forEach((other, idx) => {
    if (idx === selfIdx || other.s !== card.s) return;
    const oh = `${other.q} ${other.a}`.toLowerCase();
    const hits = [...matchedCluster!.keywordsA, ...matchedCluster!.keywordsB].filter((k) =>
      oh.includes(k.toLowerCase())
    ).length;
    if (hits >= 1) {
      twinCards.push({ idx, card: other });
    }
  });

  return {
    cluster: matchedCluster,
    twinCards: twinCards.slice(0, 3),
  };
}

export interface ScheduledCardEntry {
  card: Flashcard;
  idx: number;
  metrics: ReturnType<typeof getCardMetrics>;
  interference: CardInterferenceLink | null;
  priorityScore: number;
  scheduleReason: string;
}

export type ScheduleStrategy = 'interleaved' | 'interference' | 'blocked';

export function buildScientificCardSchedule(
  state: WorkbenchState,
  entries: { card: Flashcard; idx: number }[],
  strategy: ScheduleStrategy,
  today = todayIso()
): ScheduledCardEntry[] {
  const mistakeText = state.wrongs
    .filter((w) => !w.mastered)
    .map((w) => `${w.q} ${w.why} ${w.trap}`.toLowerCase())
    .join(' ');

  const enriched: ScheduledCardEntry[] = entries.map(({ card, idx }) => {
    const cs = state.cardState[String(idx)];
    const metrics = getCardMetrics(cs, today);
    const interference = findInterferenceForCard(card, idx);

    // Priority balances forgetting risk (1 - R), lapses, interference cluster risk & related mistakes
    const forgettingUrgency = metrics.isDue
      ? 45 + (1 - metrics.retrievability) * 40
      : (1 - metrics.retrievability) * 35;
    const interferenceBonus = interference ? 18 : 0;
    const mistakeMatch =
      card.q
        .slice(0, 12)
        .split(/[\s，。？：]+/)
        .some((tok) => tok.length >= 2 && mistakeText.includes(tok.toLowerCase()))
        ? 16
        : 0;
    const lapseBonus = metrics.lapses * 10;

    const priorityScore = Math.round(
      forgettingUrgency + interferenceBonus + mistakeMatch + lapseBonus
    );

    const reasons: string[] = [];
    if (!cs) reasons.push('尚未建档初学');
    else if (metrics.isDue) reasons.push(`R 跌至 ${metrics.retrievabilityPct}% 临界`);
    if (interference) reasons.push(`属易混集群「${interference.cluster.title}」`);
    if (mistakeMatch > 0) reasons.push('关联待消错题');
    if (reasons.length === 0) reasons.push(`稳定性 S=${metrics.stability}d`);

    return {
      card,
      idx,
      metrics,
      interference,
      priorityScore,
      scheduleReason: reasons.join(' · '),
    };
  });

  if (strategy === 'blocked') {
    return enriched;
  }

  if (strategy === 'interference') {
    // Prioritize cards in high-interference clusters, while strictly enforcing NO two consecutive cards from the same interference cluster or same chapter
    const pool = [...enriched].sort((a, b) => {
      const aInt = a.interference ? 1 : 0;
      const bInt = b.interference ? 1 : 0;
      if (bInt !== aInt) return bInt - aInt;
      return b.priorityScore - a.priorityScore;
    });
    const result: ScheduledCardEntry[] = [];
    let lastClusterId: string | null = null;
    let lastChap: string | null = null;

    while (pool.length > 0) {
      let pickIdx = pool.findIndex((item) => {
        const clId = item.interference?.cluster.id || null;
        return (!clId || clId !== lastClusterId) && item.card.c !== lastChap;
      });
      if (pickIdx === -1) {
        pickIdx = pool.findIndex((item) => {
          const clId = item.interference?.cluster.id || null;
          return !clId || clId !== lastClusterId;
        });
      }
      if (pickIdx === -1) pickIdx = 0;

      const chosen = pool.splice(pickIdx, 1)[0];
      if (!chosen) break;
      result.push(chosen);
      lastClusterId = chosen.interference?.cluster.id || null;
      lastChap = chosen.card.c;
    }
    return result;
  }

  // Scientific Interleaving: greedily select highest-priority item whose subject, chapter, and interference cluster all differ from preceding card
  const pool = [...enriched].sort((a, b) => b.priorityScore - a.priorityScore);
  const result: ScheduledCardEntry[] = [];
  let lastSubj: SubjectKey | null = null;
  let lastChap: string | null = null;
  let lastClusterId: string | null = null;

  while (pool.length > 0) {
    let pickIdx = pool.findIndex((item) => {
      const clId = item.interference?.cluster.id || null;
      return (
        item.card.s !== lastSubj &&
        item.card.c !== lastChap &&
        (!clId || clId !== lastClusterId)
      );
    });
    if (pickIdx === -1) {
      pickIdx = pool.findIndex((item) => {
        const clId = item.interference?.cluster.id || null;
        return item.card.c !== lastChap && (!clId || clId !== lastClusterId);
      });
    }
    if (pickIdx === -1) {
      pickIdx = pool.findIndex((item) => {
        const clId = item.interference?.cluster.id || null;
        return !clId || clId !== lastClusterId;
      });
    }
    if (pickIdx === -1) pickIdx = 0;

    const chosen = pool.splice(pickIdx, 1)[0];
    if (!chosen) break;
    result.push(chosen);
    lastSubj = chosen.card.s;
    lastChap = chosen.card.c;
    lastClusterId = chosen.interference?.cluster.id || null;
  }

  return result;
}

export interface CardVariantVerification {
  id: string;
  sourceLabel: string;
  stem: string;
  opts: string[];
  correctIdx: number;
  why: string;
}

export function buildVariantCheckForCard(
  card: Flashcard,
  interference: CardInterferenceLink | null
): CardVariantVerification {
  const cardTokens = `${card.q} ${card.c} ${card.a}`
    .replace(/[（）()【】《》：:，,。？?；;、·\d]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  let bestDrill = SICHUAN_DRILLS.find((d) => {
    if (d.subj !== card.s) return false;
    const text = `${d.tag} ${d.q} ${d.why}`;
    return cardTokens.some((tok) => text.includes(tok));
  });
  if (!bestDrill) {
    bestDrill = SICHUAN_DRILLS.find((d) => d.subj === card.s);
  }
  if (bestDrill) {
    return {
      id: `card-var-${bestDrill.id}`,
      sourceLabel: `即学即变式检验 · ${bestDrill.tag}`,
      stem: bestDrill.q,
      opts: bestDrill.opts,
      correctIdx: bestDrill.a,
      why: bestDrill.why,
    };
  }

  if (interference) {
    return {
      id: `card-int-${interference.cluster.id}`,
      sourceLabel: `易混双生变式校验 · ${interference.cluster.title}`,
      stem: `辨析迁移校验：关于「${interference.cluster.conceptA}」与「${interference.cluster.conceptB}」的高考高频易混设问，下列判据最严密的是哪一项？`,
      opts: [
        interference.cluster.contrastRule,
        `只要题干出现“${interference.cluster.keywordsA[0] || interference.cluster.conceptA}”，可不检验前提直接套用简化结论`,
        `考场中“${interference.cluster.conceptA}”与“${interference.cluster.conceptB}”结果完全等价，可互换使用`,
        interference.cluster.examPitfall,
      ],
      correctIdx: 0,
      why: `防混淆铁律：${interference.cluster.contrastRule}（常见失分陷阱：${interference.cluster.examPitfall}）`,
    };
  }

  return {
    id: `card-self-var-${card.s}-${card.c.slice(0, 6)}`,
    sourceLabel: `即刻迁移辨析 · ${card.c}`,
    stem: `情景微变式检验：在考查「${card.q.slice(0, 28)}${card.q.length > 28 ? '…' : ''}」时，最能避免“背口诀不看边界”失分的规范判断是？`,
    opts: [
      `先核验成立条件与适用范围，再落地核心结论：${card.a.slice(0, 52)}${card.a.length > 52 ? '…' : ''}`,
      '忽略题干限定词（如恒温/理想/标准状况），直接按常规默认数值代入',
      '跳过原始推导公式或关键中间量，仅凭主观直觉二选一',
      '遇到情境换壳后只套用熟悉关键词，不做边界反例验证',
    ],
    correctIdx: 0,
    why: `标准核心结论与边界：${card.a}`,
  };
}

export function evaluateActiveRetrieval(
  userInput: string,
  expectedAnswer: string
): {
  scorePct: number;
  hitTerms: string[];
  missedTerms: string[];
  suggestedRating: FsrsRating;
} {
  const cleanedInput = userInput.trim().toLowerCase();
  if (!cleanedInput) {
    return { scorePct: 0, hitTerms: [], missedTerms: [], suggestedRating: 1 };
  }

  const rawTokens =
    expectedAnswer.match(/[A-Za-z0-9ΔμρσωφΦ^_+\-=/]+|[\u4e00-\u9fa5]{2,5}/g) || [];
  const stopWords = new Set([
    '不能',
    '可以',
    '因为',
    '所以',
    '如果',
    '就是',
    '需要',
    '分别',
    '进行',
    '主要',
    '导致',
    '以及',
  ]);
  const keyTerms = Array.from(
    new Set(rawTokens.filter((t) => t.length >= 2 && !stopWords.has(t)))
  ).slice(0, 6);

  if (keyTerms.length === 0) {
    const overlap = cleanedInput.includes(expectedAnswer.trim().toLowerCase()) ? 100 : 50;
    return {
      scorePct: overlap,
      hitTerms: overlap === 100 ? [expectedAnswer] : [],
      missedTerms: overlap === 100 ? [] : [expectedAnswer],
      suggestedRating: overlap >= 80 ? 3 : 2,
    };
  }

  const hitTerms: string[] = [];
  const missedTerms: string[] = [];
  const compactInput = cleanedInput.replace(/\s+/g, '');

  for (const term of keyTerms) {
    const tLow = term.toLowerCase();
    if (cleanedInput.includes(tLow) || compactInput.includes(tLow)) {
      hitTerms.push(term);
    } else {
      missedTerms.push(term);
    }
  }

  const scorePct = Math.round((hitTerms.length / keyTerms.length) * 100);
  const suggestedRating: FsrsRating =
    scorePct >= 85 ? 4 : scorePct >= 55 ? 3 : scorePct >= 25 ? 2 : 1;

  return { scorePct, hitTerms, missedTerms, suggestedRating };
}

export function computeMistakeNextFsrs(
  mistake: MistakeRecord,
  rating: FsrsRating,
  today = todayIso(),
  optsOrRetention: number | { selfConfirmed?: boolean; targetRetention?: number } = W.targetRetention
): Pick<MistakeRecord, 'fsrs' | 'nextReviewAt' | 'reviewCount' | 'lastRating' | 'selfConfirmedAt' | 'mastered'> {
  const targetRetention =
    typeof optsOrRetention === 'number'
      ? optsOrRetention
      : optsOrRetention.targetRetention ?? W.targetRetention;
  const explicitSelfConfirmed =
    typeof optsOrRetention === 'object' ? optsOrRetention.selfConfirmed : undefined;

  const seededPrev: CardFsrsState | undefined =
    mistake.fsrs ??
    (mistake.reviewCount > 0
      ? {
          box: Math.min(4, mistake.reviewCount),
          due: mistake.nextReviewAt || today,
          reps: mistake.reviewCount,
          stability: inferInitialStabilityFromBox(Math.min(4, mistake.reviewCount)),
          difficulty: 5.2,
          lastReviewAt: addDays(mistake.nextReviewAt || today, -Math.max(1, mistake.reviewCount * 2)),
        }
      : undefined);

  const nextFsrs = computeNextFsrsState(seededPrev, rating, today, undefined, targetRetention);
  const nextReviewCount = (mistake.reviewCount || 0) + 1;
  const isSelfConfirmed =
    explicitSelfConfirmed !== undefined ? explicitSelfConfirmed && rating >= 3 : rating >= 3;
  const selfConfirmedAt = isSelfConfirmed ? today : mistake.selfConfirmedAt;
  const mastered =
    rating === 1 || rating === 2
      ? false
      : explicitSelfConfirmed === false
      ? false
      : rating === 4 || Boolean(mistake.selfConfirmedAt) || (mistake.reviewCount || 0) >= 1;

  return {
    fsrs: nextFsrs,
    nextReviewAt: nextFsrs.due,
    reviewCount: nextReviewCount,
    lastRating: rating,
    selfConfirmedAt,
    mastered,
  };
}

export interface DailyCardQueueResult {
  reviewQueue: ScheduledCardEntry[];
  newQueue: ScheduledCardEntry[];
  dueMistakes: MistakeRecord[];
  effectiveNewLimit: number;
  totalDueCount: number;
}

export function buildDailyQueue(
  state: WorkbenchState,
  opts?: {
    newLimit?: number;
    reviewLimit?: number;
    today?: string;
    strategy?: ScheduleStrategy;
    cards?: Flashcard[];
  }
): DailyCardQueueResult {
  const today = opts?.today || todayIso();
  const cards = opts?.cards || ALL_CARDS;
  const reviewLimit = opts?.reviewLimit ?? 40;
  const strategy = opts?.strategy ?? 'interleaved';

  const dayMeta = getSprintDayMeta(today, state.sprint);
  const rampCap = dayMeta.dayNumber <= 2 ? 10 : dayMeta.dayNumber <= 5 ? 15 : 20;
  const effectiveNewLimit = Math.min(opts?.newLimit ?? 20, rampCap);

  const dueReviewEntries: { card: Flashcard; idx: number; retrievability: number }[] = [];
  const newEntries: { card: Flashcard; idx: number }[] = [];

  cards.forEach((card, idx) => {
    const cs = state.cardState[String(idx)];
    if (!cs || cs.reps === 0) {
      newEntries.push({ card, idx });
      return;
    }
    const metrics = getCardMetrics(cs, today);
    if (metrics.isDue) {
      dueReviewEntries.push({ card, idx, retrievability: metrics.retrievability });
    }
  });

  // Sort due reviews by lowest retrievability first before capping & interleaving
  dueReviewEntries.sort((a, b) => a.retrievability - b.retrievability);
  const cappedReviews = dueReviewEntries
    .slice(0, reviewLimit)
    .map(({ card, idx }) => ({ card, idx }));

  const reviewQueue = buildScientificCardSchedule(state, cappedReviews, strategy, today);
  const cappedNew = newEntries.slice(0, effectiveNewLimit);
  const newQueue = buildScientificCardSchedule(state, cappedNew, strategy, today);

  const dueMistakes = (state.wrongs || [])
    .filter((w) => !w.mastered && (!w.nextReviewAt || w.nextReviewAt <= today))
    .slice()
    .sort((a, b) => {
      const ra = getCardMetrics(a.fsrs, today).retrievability;
      const rb = getCardMetrics(b.fsrs, today).retrievability;
      if (ra !== rb) return ra - rb;
      return (a.nextReviewAt || '').localeCompare(b.nextReviewAt || '');
    });

  return {
    reviewQueue,
    newQueue,
    dueMistakes,
    effectiveNewLimit,
    totalDueCount: dueReviewEntries.length,
  };
}
