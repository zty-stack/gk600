import { SUBJECTS, clamp, todayIso } from '../data/curriculum';
import {
  CausalBranchId,
  CausalBranchSummary,
  CausalIncidentRecord,
  CausalNodeStats,
  CausalRootDefinition,
  CausalRootId,
  ErrorImmunitySnapshot,
  ImmunityStatus,
  KcErrorBankEntry,
  MistakeRecord,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import {
  buildUnifiedKnowledgeTelemetrySnapshot,
  inferCausalRootIdFromMistakeRecord,
  inferCausalRootIdFromTelemetryEvent,
  resolveKcIdFromGraph,
} from './unifiedDataLayer';

export const CAUSAL_BRANCH_META: Record<
  CausalBranchId,
  { label: string; desc: string; priorityColor: string }
> = {
  knowledge: {
    label: '知识缺口',
    desc: '概念边界不清、核心公式/机理记混或生活直觉误用，属于底层硬伤',
    priorityColor: '#1d4ed8',
  },
  reading: {
    label: '审题偏差',
    desc: '漏读限定词、图像坐标单位看错、设问对象张冠李戴，会做却审偏',
    priorityColor: '#b45309',
  },
  calculation: {
    label: '计算与量纲',
    desc: '代数符号移项失误、数量级/单位未统一、化学计量数或电荷配平遗漏',
    priorityColor: '#c2410c',
  },
  expression: {
    label: '表达与采分',
    desc: '推导跳步、物理条件漏写、化学↑↓/可逆号、生物专有名词与实验对照缺失',
    priorityColor: '#0e7490',
  },
  time: {
    label: '时间失控',
    desc: '单题恋战超时、考卷前松后紧或题序卡死，挤压高性价比大题书写时间',
    priorityColor: '#6d28d9',
  },
  mindset: {
    label: '心态与决策',
    desc: '临场反复改选把对的改错、遇新情境先怯场、熟题大意轻敌跳步',
    priorityColor: '#be123c',
  },
};

export const CAUSAL_ROOT_DEFS: CausalRootDefinition[] = [
  // 1. 知识缺口
  {
    id: 'know-concept',
    branchId: 'knowledge',
    title: '概念边界 / 反例盲区',
    shortTag: '概念边界不清',
    mechanismDesc: '只记住了正向定义，未划清成立条件、例外反例与易混双胞胎的界限。',
    blockerProtocol: '做选择题前先默念该概念“不适用于什么条件”；错后在考纲清单上用反例重标边界。',
    microDrillPrompt: '用一句话写出“A 成立但 B 不成立”的边界反例。',
    mappedTraps: ['概念混淆', '以偏概全'],
  },
  {
    id: 'know-formula',
    branchId: 'knowledge',
    title: '公式 / 反应机理记混',
    shortTag: '公式机理偏差',
    mechanismDesc: '死背二级结论而丢了推导起点，导致系数、正负号或反应条件张冠李戴。',
    blockerProtocol: '考前默写必须从“母公式/守恒式”现场 10 秒推一遍，不直接裸套二级结论。',
    microDrillPrompt: '合书在草稿纸上从基本定律现场推导该公式一次。',
    mappedTraps: ['公式记错'],
  },
  {
    id: 'know-model',
    branchId: 'knowledge',
    title: '物理模型 / 生活直觉误用',
    shortTag: '模型直觉误用',
    mechanismDesc: '用日常经验替代学科规律（如认为速度为零即加速度为零、速率大则转化率大）。',
    blockerProtocol: '看到“直觉觉得显然”的选项立即强制列受力/平衡方程证伪直觉。',
    microDrillPrompt: '找出题中最违背生活直觉的一个物理量或化学平衡移动方向。',
    mappedTraps: ['经验误用'],
  },

  // 2. 审题偏差
  {
    id: 'read-qualifier',
    branchId: 'reading',
    title: '限定词 / 否定词漏看',
    shortTag: '漏看限定词',
    mechanismDesc: '跳读漏掉“不正确、至少、最多、标况下、恒温恒容、过量/少量”等高危限制字眼。',
    blockerProtocol: '读题笔尖点字，遇到否定词画双横线，遇到状态前提画方框标注再下笔。',
    microDrillPrompt: '先口述本题 3 个不可逾越的限定词，再决定选项。',
    mappedTraps: ['审题失误'],
  },
  {
    id: 'read-condition',
    branchId: 'reading',
    title: '图像坐标 / 隐含过程误读',
    shortTag: '图表与隐含条件',
    mechanismDesc: '只看图像曲线走势不看纵横轴物理量、数量级（×10^-3）或“缓慢/恰好/刚好”隐含临界。',
    blockerProtocol: '看图三步法：先圈横纵轴物理量及单位 → 找斜率与面积含义 → 标出起点与拐点。',
    microDrillPrompt: '写出图像横纵坐标乘积或斜率对应的物理/化学意义。',
    mappedTraps: ['审题失误', '单位与符号'],
  },
  {
    id: 'read-ask',
    branchId: 'reading',
    title: '设问对象答非所问',
    shortTag: '设问口径错位',
    mechanismDesc: '算出中间量（如求到半径而非直径、求到摩尔而非质量分数、求到粒子数而非物质名称）直接填答。',
    blockerProtocol: '填空/大题写最后一行结果前，视线强制回到设问末尾括号确认“求什么、保留几位、写名称还是化学式”。',
    microDrillPrompt: '复核最后答案的物理量名称与题目末尾要求是否完全一致。',
    mappedTraps: ['审题失误', '推导跳步'],
  },

  // 3. 计算与量纲
  {
    id: 'calc-algebra',
    branchId: 'calculation',
    title: '正负号 / 移项 / 代数运算失误',
    shortTag: '代数正负计算错',
    mechanismDesc: '草稿纸乱涂乱画导致抄错数字、平方忘开方、向量方向正负号弄反或二次方程求根丢解。',
    blockerProtocol: '草稿纸按四象限编号分格，每题对齐竖写 3 步以上关键算式，禁止跳步心算。',
    microDrillPrompt: '遮住解析重算一遍中间代数消元步，限时 45 秒一次算对。',
    mappedTraps: ['计算失误'],
  },
  {
    id: 'calc-unit',
    branchId: 'calculation',
    title: '单位换算 / 数量级 / 矢量方向',
    shortTag: '单位量纲失误',
    mechanismDesc: 'cm/mm 未化 m、g/mL 与 L 混淆、能量单位 eV 与 J 误用、物理大题未先规定正方向。',
    blockerProtocol: '物理列式前第一行固定写“以……为正方向”；所有已知量代入前统一转换为 SI 国际单位。',
    microDrillPrompt: '仅用单位推一遍最终表达式的量纲是否与目标物理量一致。',
    mappedTraps: ['单位与符号'],
  },
  {
    id: 'calc-balance',
    branchId: 'calculation',
    title: '化学配平 / 守恒系数遗漏',
    shortTag: '配平守恒算漏',
    mechanismDesc: '氧化还原得失电子或物料/电荷守恒漏乘化学计量数（如双氧水、重铬酸根原子角标 2）。',
    blockerProtocol: '写出方程先数“变价原子下标”，再画电子升降线配系数，最后核对左右氧原子与总电荷。',
    microDrillPrompt: '核对两边总电荷数与 O 原子个数是否严丝合缝相等。',
    mappedTraps: ['计算失误', '公式记错'],
  },

  // 4. 表达与采分
  {
    id: 'expr-skip',
    branchId: 'expression',
    title: '大题关键方程 / 因果链跳步',
    shortTag: '跳步丢采分点',
    mechanismDesc: '物理只写连等推导结果不写原始牛顿/动能定理式，或实验/地理类简答只有结论缺“因果中间桥梁”。',
    blockerProtocol: '大题第一行必须写出教材原貌“原始公式”（如 qvB=mv^2/R），按“条件→依据→结论”三段式作答。',
    microDrillPrompt: '标出标答中你因为觉得“不用写”而差点跳过的那个中间采分式。',
    mappedTraps: ['推导跳步'],
  },
  {
    id: 'expr-term',
    branchId: 'expression',
    title: '专有名词 / 化学状态符号错漏',
    shortTag: '术语与↑↓错漏',
    mechanismDesc: '生物把“类囊体薄膜/自由组合”写错别字，化学漏写条件（加热/催化剂）、可逆号或沉淀气体符号。',
    blockerProtocol: '生物专有名词与教材黑体字一字不差校对；化学写完方程式必做“条件+可逆+↑↓”三项扫描。',
    microDrillPrompt: '默写本题核心术语与反应条件，确保无错别字和漏标符号。',
    mappedTraps: ['推导跳步', '公式记错'],
  },
  {
    id: 'expr-struct',
    branchId: 'expression',
    title: '实验设计缺对照 / 单一变量模板',
    shortTag: '实验模板缺失',
    mechanismDesc: '生物或化学实验设计漏掉“分组编号、等量适宜条件控制、预期结果与结论一一对应”。',
    blockerProtocol: '所有实验设计强套四步句式：分组处理 → 无关变量等量一致 → 观测指标 → 若…则…结论。',
    microDrillPrompt: '自查实验设计答语中是否明确写出“甲乙两组除自变量外其他条件相同且适宜”。',
    mappedTraps: ['推导跳步', '以偏概全'],
  },

  // 5. 时间失控
  {
    id: 'time-stall',
    branchId: 'time',
    title: '单题恋战超时挤占后卷',
    shortTag: '卡题超时恋战',
    mechanismDesc: '在某道中难题停留超 90 秒以上仍无头绪却舍不得跳，拖垮后续高性价比大题时间。',
    blockerProtocol: '单题选择 90 秒、大题某一小问 4 分钟无明确路径立刻折角跳过，绝不用后卷 12 分换这 2 分。',
    microDrillPrompt: '回看超时的那一步：若考试遇到，第几分钟你应该强制切换？',
    mappedTraps: ['推导跳步'],
  },
  {
    id: 'time-rush',
    branchId: 'time',
    title: '末段急躁扫题与匆忙涂卡',
    shortTag: '末段赶工丢分',
    mechanismDesc: '前松后紧导致最后 10 分钟心率失控，涂卡串行或大题最后一问看错基本数字。',
    blockerProtocol: '实施双节点分段涂卡：客观题做完立即涂完（1.5 分钟），最后留 6 分钟仅核查不硬算新题。',
    microDrillPrompt: '在临场策略表中锁定前段客观题压缩到的上限分钟数。',
    mappedTraps: ['计算失误', '审题失误'],
  },
  {
    id: 'time-sequence',
    branchId: 'time',
    title: '开卷题序节奏失衡',
    shortTag: '题序切分失当',
    mechanismDesc: '死磕第 8/11/14 等选填压轴或理综某科卡壳太久，未及时切换到稳拿分题块。',
    blockerProtocol: '严格执行“压轴单选先跳保大题”原则，先把三基大题分锁进口袋，再带余粮回头破难题。',
    microDrillPrompt: '明确标注你下一场考试必须前置跳过的 2 个卡点题号。',
    mappedTraps: ['审题失误'],
  },

  // 6. 心态与决策
  {
    id: 'mind-switch',
    branchId: 'mindset',
    title: '反复犹豫改选把对改错',
    shortTag: '犹豫改错答案',
    mechanismDesc: '第一遍按正常逻辑选对后，复查时被干扰项心理暗示带偏，临交卷前改错。',
    blockerProtocol: '铁律：除非发现明确算术/审题硬伤并写出反例，否则绝不把已选答案改为“感觉更像”的选项。',
    microDrillPrompt: '查看你的数字孪生改答案正负收益统计，决定考试改选权限。',
    mappedTraps: ['经验误用', '概念混淆'],
  },
  {
    id: 'mind-panic',
    branchId: 'mindset',
    title: '新情境 / 长题干畏难跳帧',
    shortTag: '新情境发慌丢分',
    mechanismDesc: '遇到陌生科研材料或跨科信息题大脑空白，未按常规模型提取已知量就慌乱放弃。',
    blockerProtocol: '遇到长题干默念“题越长，考的知识点越基础”，先剥离背景故事，只圈数字与反应式。',
    microDrillPrompt: '用 10 个字把这题剥掉“花哨新情景”后的教材原型写出来。',
    mappedTraps: ['审题失误', '经验误用'],
  },
  {
    id: 'mind-overconf',
    branchId: 'mindset',
    title: '熟题大意轻敌漏看变形',
    shortTag: '熟题轻敌失分',
    mechanismDesc: '自认非常熟悉的母题，只看了前两行就按记忆惯性秒选，没看见题目改动了设问方向。',
    blockerProtocol: '越是眼熟的题越要慢读最后一行！重点核对“和原题哪里不一样”。',
    microDrillPrompt: '找出这题与你记忆中“旧母题”之间唯一不同的那个条件变式。',
    mappedTraps: ['审题失误', '以偏概全'],
  },
];

export const CAUSAL_ROOT_MAP: Record<CausalRootId, CausalRootDefinition> = Object.fromEntries(
  CAUSAL_ROOT_DEFS.map((d) => [d.id, d])
) as Record<CausalRootId, CausalRootDefinition>;

export function inferCausalRootFromMistake(m: MistakeRecord): CausalRootId {
  return inferCausalRootIdFromMistakeRecord(m);
}

const IMMUNITY_CACHE = new WeakMap<
  WorkbenchState,
  ErrorImmunitySnapshot & { kcErrorBank: KcErrorBankEntry[] }
>();

export function computeErrorImmunitySnapshot(
  state: WorkbenchState
): ErrorImmunitySnapshot & { kcErrorBank: KcErrorBankEntry[] } {
  const cached = IMMUNITY_CACHE.get(state);
  if (cached) return cached;
  const unified = buildUnifiedKnowledgeTelemetrySnapshot(state);
  const incidentsByRoot = new Map<CausalRootId, CausalIncidentRecord[]>();
  CAUSAL_ROOT_DEFS.forEach((d) => incidentsByRoot.set(d.id, []));

  const seenFingerprints = new Set<string>();

  // 1. Project every KC-bound MistakeRecord onto causal root
  state.wrongs.forEach((w) => {
    const rootId = inferCausalRootIdFromMistakeRecord(w);
    const def = CAUSAL_ROOT_MAP[rootId];
    const kcId = resolveKcIdFromGraph(unified.kcGraph, {
      kcId: w.kcId,
      chapId: w.chapId,
      lessonId: w.lessonId,
      subj: w.subj,
      textHint: `${w.source} ${w.q}`,
    });
    const kcNode = unified.kcGraph.byKcId[kcId];
    const fp = `m:${w.id}`;
    seenFingerprints.add(fp);
    incidentsByRoot.get(rootId)?.push({
      id: fp,
      origin: 'mistake',
      mistakeId: w.id,
      kcId,
      kcTitle: kcNode?.title,
      subj: w.subj,
      sourceLabel: w.source,
      questionPreview: w.q,
      rootId,
      branchId: def.branchId,
      date: w.addedAt,
      mastered: w.mastered,
      clueText: `${kcId}${kcNode ? `(${kcNode.title})` : ''} · ${w.trap}${
        w.why ? ` · ${w.why.slice(0, 48)}` : ''
      }`,
    });
  });

  // 2. Project unified telemetry stream friction/failures onto causal roots anchored to KC
  unified.events.forEach((ev) => {
    const rootId = ev.causalRootId || inferCausalRootIdFromTelemetryEvent(ev);
    if (!rootId) return;
    const duplicateInMistakes = state.wrongs.some(
      (w) =>
        w.source === ev.label ||
        (ev.chapId && w.chapId === ev.chapId && w.source.includes(ev.label.slice(0, 6)))
    );
    if (duplicateInMistakes && rootId !== 'mind-switch' && rootId !== 'time-stall') {
      return;
    }
    const fp = `t:${ev.qKey}`;
    if (seenFingerprints.has(fp)) return;
    seenFingerprints.add(fp);
    const def = CAUSAL_ROOT_MAP[rootId];
    const kcNode = unified.kcGraph.byKcId[ev.kcId];
    incidentsByRoot.get(rootId)?.push({
      id: fp,
      origin: 'telemetry',
      kcId: ev.kcId,
      kcTitle: kcNode?.title,
      subj: ev.subj,
      sourceLabel: ev.label,
      questionPreview: ev.label,
      rootId,
      branchId: def.branchId,
      date: ev.recordedAt.slice(0, 10),
      mastered: false,
      clueText: `${ev.kcId} · ${ev.reasonText}（耗时 ${ev.timeSec}s · 停顿 ${ev.pauseCount} 处 · 改选 ${ev.answerSwitches} 次${ev.helpRequested ? ' · 求助' : ''}）`,
    });
  });

  const checksMap = state.immunityChecks || {};
  const cleanStreakTarget = clamp(
    state.engineConfig?.immunityCleanStreakTarget ?? 3,
    2,
    5
  );

  // Build node stats
  const nodeStats: CausalNodeStats[] = CAUSAL_ROOT_DEFS.map((def) => {
    const incs = incidentsByRoot.get(def.id) || [];
    const incidentCount = incs.length;
    const unmasteredCount = incs.filter((i) => !i.mastered).length;
    const subjsSet = new Set<SubjectKey>(incs.map((i) => i.subj));
    const subjectsAffected = Array.from(subjsSet);
    const distinctSubjectsCount = subjectsAffected.length;

    const checkRec = checksMap[def.id];
    const verifiedCleanCount = checkRec?.consecutiveClean || 0;

    // Cross-question recurrence rate formula:
    // Focuses strongly on causes that recur across >= 2 incidents or multiple subjects
    let recurrenceRatePct = 0;
    if (incidentCount === 1) {
      recurrenceRatePct = unmasteredCount === 0 ? 6 : 16; // Single-off incident does not alarm
    } else if (incidentCount >= 2) {
      const baseRec = 36 + (incidentCount - 1) * 15 + Math.max(0, distinctSubjectsCount - 1) * 11;
      const damp = verifiedCleanCount * 16 + (incidentCount - unmasteredCount) * 8;
      recurrenceRatePct = clamp(Math.round(baseRec - damp), 8, 96);
    }

    let status: ImmunityStatus = 'untouched';
    if (incidentCount === 0) {
      status = 'untouched';
    } else if (verifiedCleanCount >= cleanStreakTarget && recurrenceRatePct < 36) {
      status = 'immunized';
    } else if (
      incidentCount >= 2 &&
      (recurrenceRatePct >= 40 || unmasteredCount >= 2)
    ) {
      status = 'recurring_critical';
    } else {
      status = 'watching';
    }

    const immunityScorePct =
      incidentCount === 0
        ? 100
        : clamp(
            Math.round(100 - recurrenceRatePct * 0.85 + verifiedCleanCount * 12),
            12,
            99
          );

    const leakScoreAtRisk =
      incidentCount === 0
        ? 0
        : Number(
            clamp(
              unmasteredCount * 1.9 +
                (incidentCount >= 2 ? (recurrenceRatePct / 25) * 1.6 : 0.4) -
                verifiedCleanCount * 0.9,
              0.2,
              18
            ).toFixed(1)
          );

    return {
      def,
      incidentCount,
      unmasteredCount,
      distinctSubjectsCount,
      subjectsAffected,
      recurrenceRatePct,
      immunityScorePct,
      leakScoreAtRisk,
      verifiedCleanCount,
      lastVerifiedAt: checkRec?.lastVerifiedAt,
      status,
      incidents: incs.sort((a, b) => (a.date < b.date ? 1 : -1)),
    };
  });

  const branchOrder: CausalBranchId[] = [
    'reading',
    'calculation',
    'knowledge',
    'expression',
    'time',
    'mindset',
  ];

  const totalIncidents = nodeStats.reduce((a, n) => a + n.incidentCount, 0);

  const branches: CausalBranchSummary[] = branchOrder.map((branchId) => {
    const meta = CAUSAL_BRANCH_META[branchId];
    const nodes = nodeStats.filter((n) => n.def.branchId === branchId);
    const bIncidents = nodes.reduce((a, n) => a + n.incidentCount, 0);
    const recurringNodeCount = nodes.filter(
      (n) => n.status === 'recurring_critical'
    ).length;
    const recurrenceSharePct =
      totalIncidents > 0 ? Math.round((bIncidents / totalIncidents) * 100) : 0;
    const touchedNodes = nodes.filter((n) => n.incidentCount > 0);
    const avgImmunityPct =
      touchedNodes.length > 0
        ? Math.round(
            touchedNodes.reduce((a, n) => a + n.immunityScorePct, 0) /
              touchedNodes.length
          )
        : 100;
    const leakScoreAtRisk = Number(
      nodes.reduce((a, n) => a + n.leakScoreAtRisk, 0).toFixed(1)
    );

    return {
      branchId,
      label: meta.label,
      desc: meta.desc,
      incidentCount: bIncidents,
      recurringNodeCount,
      recurrenceSharePct,
      avgImmunityPct,
      leakScoreAtRisk,
      nodes,
    };
  });

  const priorityTargets = nodeStats
    .filter((n) => n.incidentCount >= 2 || n.unmasteredCount >= 2)
    .sort((a, b) => {
      const rankWeight = (s: ImmunityStatus) =>
        s === 'recurring_critical' ? 3 : s === 'watching' ? 2 : 1;
      if (rankWeight(b.status) !== rankWeight(a.status)) {
        return rankWeight(b.status) - rankWeight(a.status);
      }
      if (b.recurrenceRatePct !== a.recurrenceRatePct) {
        return b.recurrenceRatePct - a.recurrenceRatePct;
      }
      return b.leakScoreAtRisk - a.leakScoreAtRisk;
    });

  // Fallback if student has only 1 incident total or 0 recurring nodes yet
  const fallbackTargets =
    priorityTargets.length > 0
      ? priorityTargets
      : nodeStats
          .filter((n) => n.incidentCount > 0)
          .sort((a, b) => b.unmasteredCount - a.unmasteredCount || b.incidentCount - a.incidentCount);

  const singleOffFilteredCount = nodeStats.filter(
    (n) => n.incidentCount === 1 && n.unmasteredCount <= 1
  ).length;

  const activeRecurringNodesCount = nodeStats.filter(
    (n) => n.status === 'recurring_critical'
  ).length;

  const totalLeakScoreAtRisk = Number(
    nodeStats.reduce((a, n) => a + n.leakScoreAtRisk, 0).toFixed(1)
  );

  const touched = nodeStats.filter((n) => n.incidentCount > 0);
  const overallImmunityPct =
    touched.length > 0
      ? Math.round(touched.reduce((a, n) => a + n.immunityScorePct, 0) / touched.length)
      : 100;

  const res = {
    totalIncidents,
    activeRecurringNodesCount,
    singleOffFilteredCount,
    overallImmunityPct,
    totalLeakScoreAtRisk,
    cleanStreakTarget,
    priorityTargets: fallbackTargets,
    branches,
    kcErrorBank: unified.kcErrorBank,
  };
  IMMUNITY_CACHE.set(state, res);
  return res;
}

export function getBranchLabel(branchId: CausalBranchId): string {
  return CAUSAL_BRANCH_META[branchId].label;
}

export function getSubjectBadgeList(subjs: SubjectKey[]): string {
  return subjs.map((s) => SUBJECTS[s]?.name || s).join('·');
}

export function todayImmunityDate(): string {
  return todayIso();
}
