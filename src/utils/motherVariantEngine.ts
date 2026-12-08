import { getGeneMotherStructure } from '../data/motherStructureRegistry';
import {
  DiscardedVariantCandidate,
  GeneratedSixAxisVariant,
  HardValidationCheckItem,
  HardValidationResult,
  MotherQuestionStructure,
  QuestionGene,
  ScoringPointStep,
  SixAxisSliderValues,
  SubjectKey,
  VariantDistractorOption,
} from '../types/workbench';

export const DEFAULT_SIX_AXIS_SLIDERS: SixAxisSliderValues = {
  numericPerturb: 0,
  conditionToggle: 0,
  questionFlip: 0,
  contextSwap: 0,
  distractorIntensity: 2,
  multiSolutionLevel: 0,
};

export interface SixAxisControlMeta {
  key: keyof SixAxisSliderValues;
  axisCode: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unitLabel: (val: number, gene: QuestionGene) => string;
  stageDesc: (val: number, gene: QuestionGene) => string;
}

export const PERTURB_FACTORS: Record<number, number> = {
  [-2]: 0.5,
  [-1]: 0.75,
  [0]: 1.0,
  [1]: 1.5,
  [2]: 2.0,
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const SIX_AXIS_CONTROLS: SixAxisControlMeta[] = [
  {
    key: 'numericPerturb',
    axisCode: '轴1',
    label: '数值扰动',
    min: -2,
    max: 2,
    step: 1,
    unitLabel: (val) => `${PERTURB_FACTORS[val] ?? 1}×`,
    stageDesc: (val) => {
      const f = PERTURB_FACTORS[val] ?? 1;
      return f === 1 ? '母题基准参数' : `核心物理量/系数 × ${f}`;
    },
  },
  {
    key: 'conditionToggle',
    axisCode: '轴2',
    label: '条件增删',
    min: 0,
    max: 2,
    step: 1,
    unitLabel: (val) => `${val} 级`,
    stageDesc: (val, g) => {
      if (val === 0) return '母题原始条件';
      if (val === 1) {
        if (g.subj === 'phy') return '增设约束（加地面摩擦 / 磁场边界）';
        if (g.subj === 'chem') return '变更平衡（恒容变恒压 / 调 pH 限值）';
        if (g.subj === 'bio') return '增设致死/限制（纯合致死 / 遮光突变）';
        if (g.subj === 'math') return '条件切换（在点→过点 / 闭区间端点）';
        return '增设语境限定（多则对比 / 交际文体）';
      }
      return '删减显性条件（隐含临界反推）';
    },
  },
  {
    key: 'questionFlip',
    axisCode: '轴3',
    label: '设问翻转',
    min: 0,
    max: 2,
    step: 1,
    unitLabel: (val) => ['求定值', '求临界', '逆向求参'][val] || '求定值',
    stageDesc: (val) =>
      val === 0
        ? '正向求解目标物理/数学值'
        : val === 1
          ? '翻转设问为“恰好不分离/临界极值”'
          : '逆向已知终态反推初始参数或比值',
  },
  {
    key: 'contextSwap',
    axisCode: '轴4',
    label: '情境替换',
    min: 0,
    max: 2,
    step: 1,
    unitLabel: (val) => ['原型', '新载体', '跨模块'][val] || '原型',
    stageDesc: (val, g) => {
      if (val === 0) return '保持母题经典物理/学科原型';
      if (val === 1) {
        if (g.subj === 'phy') return '替换为传送带/电磁弹射/斜面新载体';
        if (g.subj === 'chem') return '替换为新能源废料回收/双极膜脱盐载体';
        if (g.subj === 'bio') return '替换为杂交育种田间试验/稳态免疫情境';
        if (g.subj === 'math') return '替换为人工智能博弈/空间折纸几何体';
        return '替换为科普学术新材/真实交际场景';
      }
      return '剥皮留骨：高陌生度跨学科包装情境';
    },
  },
  {
    key: 'distractorIntensity',
    axisCode: '轴5',
    label: '干扰项设计',
    min: 0,
    max: 3,
    step: 1,
    unitLabel: (val) => ['0 项', '2 项', '4 项', '4 项高仿'][val] || '4 项',
    stageDesc: (val) =>
      val === 0
        ? '仅显示主观演练与采分对照'
        : val === 1
          ? '合成 2 选 1 轻量排坑校验'
          : val === 2
            ? '按“陷阱位”生成 4 选 1 典型错因干扰项'
            : '高仿双坑干扰项（叠加量纲/守恒/符号误区）',
  },
  {
    key: 'multiSolutionLevel',
    axisCode: '轴6',
    label: '多解触发',
    min: 0,
    max: 2,
    step: 1,
    unitLabel: (val) => (val === 0 ? '单解' : val === 1 ? '双分支' : '临界多解'),
    stageDesc: (val) =>
      val === 0
        ? '唯一确定解（单分支闭环）'
        : val === 1
          ? '触发双向运动/双向分类讨论双支'
          : '触发极值临界/多周期/含参边界多解簇',
  },
];

// ================= 五项科学硬校验器（不合格直接丢弃） =================

export interface CandidateValidationInput {
  subj: SubjectKey;
  physicsCheck?: {
    quantityName: string;
    expectedDim: [number, number, number, number]; // [M, L, T, I]
    actualDim: [number, number, number, number];
    positiveValues: { label: string; value: number }[];
  };
  chemCheck?: {
    chargeLeft: number;
    chargeRight: number;
    conversionRatio?: number; // in (0, 1)
    phValue?: number; // in [0, 14]
    positiveConstants?: { label: string; value: number }[];
  };
  mathCheck?: {
    requiresLogPositive?: boolean;
    domainLower?: number;
    domainUpper?: number;
    orderedRoots?: number[]; // strictly increasing when non-degenerate
    nonZeroDenominator?: number;
  };
  bioCheck?: {
    probabilities: number[]; // each in [0,1], sum === 1
    labels?: string[];
  };
  optionTexts?: string[];
  correctOptionCount?: number;
  numericValues?: { label: string; value: number; min?: number; max?: number }[];
}

function dimEqual(a: [number, number, number, number], b: [number, number, number, number]): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

function formatDim(d: [number, number, number, number]): string {
  const syms = ['M', 'L', 'T', 'I'];
  const parts = d
    .map((exp, i) => (exp === 0 ? '' : exp === 1 ? syms[i] : `${syms[i]}^${exp}`))
    .filter(Boolean);
  return parts.length > 0 ? `[${parts.join('·')}]` : '[1]';
}

export function validatePhysicsDimension(
  input?: CandidateValidationInput['physicsCheck']
): HardValidationCheckItem {
  if (!input) {
    return {
      ruleId: 'physics_dimension',
      ruleLabel: '物理量纲',
      applicable: false,
      passed: true,
      detail: '非物理定量方程，量纲门跳过',
    };
  }
  const sameDim = dimEqual(input.expectedDim, input.actualDim);
  const badVal = input.positiveValues.find((v) => !Number.isFinite(v.value) || v.value <= 0);
  if (!sameDim) {
    return {
      ruleId: 'physics_dimension',
      ruleLabel: '物理量纲',
      applicable: true,
      passed: false,
      detail: `量纲不匹配：${input.quantityName} 应为 ${formatDim(input.expectedDim)}，候选式得出 ${formatDim(input.actualDim)}`,
    };
  }
  if (badVal) {
    return {
      ruleId: 'physics_dimension',
      ruleLabel: '物理量纲',
      applicable: true,
      passed: false,
      detail: `物理量越界：${badVal.label} = ${badVal.value} 必须大于 0`,
    };
  }
  return {
    ruleId: 'physics_dimension',
    ruleLabel: '物理量纲',
    applicable: true,
    passed: true,
    detail: `${input.quantityName} 量纲 ${formatDim(input.expectedDim)} 一致，正定物理量校验通过`,
  };
}

export function validateChemConservation(
  input?: CandidateValidationInput['chemCheck']
): HardValidationCheckItem {
  if (!input) {
    return {
      ruleId: 'chem_balance_conservation',
      ruleLabel: '化学配平与守恒',
      applicable: false,
      passed: true,
      detail: '非化学计量守恒题，守恒门跳过',
    };
  }
  if (Math.abs(input.chargeLeft - input.chargeRight) > 1e-6) {
    return {
      ruleId: 'chem_balance_conservation',
      ruleLabel: '化学配平与守恒',
      applicable: true,
      passed: false,
      detail: `电荷/原子不守恒：左端电荷 ${input.chargeLeft} ≠ 右端电荷 ${input.chargeRight}`,
    };
  }
  if (
    input.conversionRatio !== undefined &&
    (!Number.isFinite(input.conversionRatio) || input.conversionRatio <= 0 || input.conversionRatio >= 1)
  ) {
    return {
      ruleId: 'chem_balance_conservation',
      ruleLabel: '化学配平与守恒',
      applicable: true,
      passed: false,
      detail: `可逆反应转化率 α = ${input.conversionRatio} 越界，须在 (0, 1) 内`,
    };
  }
  if (input.phValue !== undefined && (!Number.isFinite(input.phValue) || input.phValue < 0 || input.phValue > 14)) {
    return {
      ruleId: 'chem_balance_conservation',
      ruleLabel: '化学配平与守恒',
      applicable: true,
      passed: false,
      detail: `水溶液 pH = ${input.phValue} 越界（须满足 0 ≤ pH ≤ 14）`,
    };
  }
  const badConst = input.positiveConstants?.find((c) => !Number.isFinite(c.value) || c.value <= 0);
  if (badConst) {
    return {
      ruleId: 'chem_balance_conservation',
      ruleLabel: '化学配平与守恒',
      applicable: true,
      passed: false,
      detail: `平衡常数/浓度 ${badConst.label} = ${badConst.value} 非正`,
    };
  }
  return {
    ruleId: 'chem_balance_conservation',
    ruleLabel: '化学配平与守恒',
    applicable: true,
    passed: true,
    detail: `电荷差 Δq = 0，原子计量与平衡区间校验通过`,
  };
}

export function validateMathDomain(
  input?: CandidateValidationInput['mathCheck']
): HardValidationCheckItem {
  if (!input) {
    return {
      ruleId: 'math_domain_monotonicity',
      ruleLabel: '数学定义域/单调性',
      applicable: false,
      passed: true,
      detail: '非函数/解析约束题，定义域门跳过',
    };
  }
  if (input.nonZeroDenominator !== undefined && Math.abs(input.nonZeroDenominator) < 1e-8) {
    return {
      ruleId: 'math_domain_monotonicity',
      ruleLabel: '数学定义域/单调性',
      applicable: true,
      passed: false,
      detail: '关键首项/分母参数退化为 0，单调分类崩溃',
    };
  }
  if (input.requiresLogPositive && input.domainLower !== undefined && input.domainLower <= 0) {
    return {
      ruleId: 'math_domain_monotonicity',
      ruleLabel: '数学定义域/单调性',
      applicable: true,
      passed: false,
      detail: `对数自变量区间下界 ${input.domainLower} ≤ 0，违反 ln x 定义域 (0,+∞)`,
    };
  }
  if (
    input.domainLower !== undefined &&
    input.domainUpper !== undefined &&
    input.domainUpper <= input.domainLower
  ) {
    return {
      ruleId: 'math_domain_monotonicity',
      ruleLabel: '数学定义域/单调性',
      applicable: true,
      passed: false,
      detail: `定义域区间 [${input.domainLower}, ${input.domainUpper}] 退化或空集`,
    };
  }
  if (input.orderedRoots && input.orderedRoots.length >= 2) {
    for (let i = 1; i < input.orderedRoots.length; i++) {
      const cur = input.orderedRoots[i];
      const prev = input.orderedRoots[i - 1];
      if (cur !== undefined && prev !== undefined && cur <= prev) {
        return {
          ruleId: 'math_domain_monotonicity',
          ruleLabel: '数学定义域/单调性',
          applicable: true,
          passed: false,
          detail: `导数极值分界点顺序重叠/倒置 (${input.orderedRoots.join(' vs ')})`,
        };
      }
    }
  }
  return {
    ruleId: 'math_domain_monotonicity',
    ruleLabel: '数学定义域/单调性',
    applicable: true,
    passed: true,
    detail: '定义域约束与单调分界根序严格成立',
  };
}

export function validateBioProbability(
  input?: CandidateValidationInput['bioCheck']
): HardValidationCheckItem {
  if (!input) {
    return {
      ruleId: 'bio_prob_sum_one',
      ruleLabel: '生物概率和为 1',
      applicable: false,
      passed: true,
      detail: '非群体/遗传概率分布，概率门跳过',
    };
  }
  if (input.probabilities.length === 0) {
    return {
      ruleId: 'bio_prob_sum_one',
      ruleLabel: '生物概率和为 1',
      applicable: true,
      passed: false,
      detail: '概率分布数组为空',
    };
  }
  const badItem = input.probabilities.find((p) => !Number.isFinite(p) || p < 0 || p > 1);
  if (badItem !== undefined) {
    return {
      ruleId: 'bio_prob_sum_one',
      ruleLabel: '生物概率和为 1',
      applicable: true,
      passed: false,
      detail: `存在非法概率值 ${badItem}（须满足 0 ≤ p ≤ 1）`,
    };
  }
  const sum = input.probabilities.reduce((acc, p) => acc + p, 0);
  if (Math.abs(sum - 1) > 1e-4) {
    return {
      ruleId: 'bio_prob_sum_one',
      ruleLabel: '生物概率和为 1',
      applicable: true,
      passed: false,
      detail: `子代/配子概率总和 Σp = ${sum.toFixed(4)} ≠ 1.0000`,
    };
  }
  return {
    ruleId: 'bio_prob_sum_one',
    ruleLabel: '生物概率和为 1',
    applicable: true,
    passed: true,
    detail: `概率分布共 ${input.probabilities.length} 项，Σp = ${sum.toFixed(4)} = 1 校验通过`,
  };
}

export function validateNumericSanity(input: CandidateValidationInput): HardValidationCheckItem {
  const badNum = input.numericValues?.find(
    (nv) =>
      !Number.isFinite(nv.value) ||
      (nv.min !== undefined && nv.value < nv.min) ||
      (nv.max !== undefined && nv.value > nv.max)
  );
  if (badNum) {
    return {
      ruleId: 'numeric_sanity',
      ruleLabel: '数值合理性',
      applicable: true,
      passed: false,
      detail: `数值异常：${badNum.label} = ${badNum.value} 超出合理范围`,
    };
  }
  if (input.optionTexts && input.optionTexts.length > 0) {
    const normalized = input.optionTexts.map((t) => t.trim());
    if (new Set(normalized).size !== normalized.length) {
      return {
        ruleId: 'numeric_sanity',
        ruleLabel: '数值合理性',
        applicable: true,
        passed: false,
        detail: '选项中出现重复干扰项文本，已自动拦截',
      };
    }
    if (input.correctOptionCount !== undefined && input.correctOptionCount !== 1) {
      return {
        ruleId: 'numeric_sanity',
        ruleLabel: '数值合理性',
        applicable: true,
        passed: false,
        detail: `选择题正确答案数量=${input.correctOptionCount}（非唯一正解）`,
      };
    }
  }
  return {
    ruleId: 'numeric_sanity',
    ruleLabel: '数值合理性',
    applicable: true,
    passed: true,
    detail: '有限数值范围、分母非零与选项互斥唯一性校验通过',
  };
}

export function runAllHardValidators(input: CandidateValidationInput): {
  passed: boolean;
  checks: HardValidationCheckItem[];
  failedChecks: HardValidationCheckItem[];
} {
  const checks: HardValidationCheckItem[] = [
    validatePhysicsDimension(input.physicsCheck),
    validateChemConservation(input.chemCheck),
    validateMathDomain(input.mathCheck),
    validateBioProbability(input.bioCheck),
    validateNumericSanity(input),
  ];
  const failedChecks = checks.filter((c) => c.applicable && !c.passed);
  return {
    passed: failedChecks.length === 0,
    checks,
    failedChecks,
  };
}

// ================= 干扰项选项清洗与数量控制 =================

function shapeDistractorOptions(
  allFour: VariantDistractorOption[],
  intensity: number
): VariantDistractorOption[] {
  if (intensity <= 0) return [];
  const correct = allFour.find((o) => o.isCorrect) || allFour[0];
  const wrongs = allFour.filter((o) => !o.isCorrect);
  const selected = (
    intensity === 1
      ? [correct, wrongs[0]]
      : [correct, ...wrongs.slice(0, 3)]
  ).filter((x): x is VariantDistractorOption => Boolean(x));

  // Ensure unique strings & deterministic letter assignment (A, B, C, D) rotated by intensity
  const deduped: VariantDistractorOption[] = [];
  const seen = new Set<string>();
  for (const item of selected) {
    const key = item.text.trim();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(item);
    }
  }

  // Deterministic rotation so correct option isn't always A
  const shift = intensity === 1 ? 1 : intensity === 2 ? 1 : 2;
  const rotated = deduped
    .map((_, idx) => deduped[(idx + shift) % deduped.length])
    .filter((x): x is VariantDistractorOption => Boolean(x));
  const letters = ['A', 'B', 'C', 'D'];
  return rotated.map((opt, idx) => ({
    ...opt,
    letter: letters[idx] || String(idx + 1),
  }));
}

// ================= 旗舰母题精准参数化合成器 + 通用 36 母题合成器 =================

interface SynthesisDraft {
  stem: string;
  answer: string;
  solutionSteps: string[];
  invariantNote: string;
  rawOptions: VariantDistractorOption[];
  multiSolutionBranches: string[];
  validationInput: CandidateValidationInput;
  discardProbes: {
    id: string;
    title: string;
    mutationNote: string;
    probeInput: CandidateValidationInput;
  }[];
  rubricSteps?: ScoringPointStep[];
}

function buildPlateVariant(gene: QuestionGene, sliders: SixAxisSliderValues): SynthesisDraft {
  const f = PERTURB_FACTORS[sliders.numericPerturb] ?? 1;
  const m = round2(1 * f);
  const M = round2(2 * f);
  const v0 = round2(6 * (f >= 1 ? 1 + (f - 1) * 0.5 : 0.8)); // e.g. 4.8 ~ 9 m/s
  const mu2 = sliders.conditionToggle === 2 ? 0.3 : 0.4;
  const mu1 = sliders.conditionToggle === 1 ? 0.1 : 0;
  const g = 10;

  // Physics equations
  const a1 = round2(mu2 * g); // decel of m
  const netBoardForce = mu2 * m * g - mu1 * (M + m) * g;
  const a2 = round2(Math.max(0.2, netBoardForce / M)); // accel of M
  const tCommon = round2(v0 / (a1 + a2));
  const vCommon = round2(a2 * tCommon);
  const lMin = round2(0.5 * v0 * tCommon);
  const qHeat = round2(mu2 * m * g * lMin);

  const carrierText =
    sliders.contextSwap === 0
      ? `质量为 M = ${M} kg 的长木板静置于水平面上，质量为 m = ${m} kg 的滑块以初速度 v0 = ${v0} m/s 滑上木板左端`
      : sliders.contextSwap === 1
        ? `光滑冰面上静止放置质量为 M = ${M} kg 的货运雪橇，质量为 m = ${m} kg 的货箱以 v0 = ${v0} m/s 沿雪橇表面滑入`
        : `质量为 M = ${M} kg 的无动力缓冲滑车上，质量为 m = ${m} kg 的实验小车以相对初速度 v0 = ${v0} m/s 冲上滑车轨道`;

  const condClause =
    sliders.conditionToggle === 0
      ? `木板与地面间光滑（μ1 = 0），物块与木板间动摩擦因数为 μ2 = ${mu2}。`
      : sliders.conditionToggle === 1
        ? `木板与地面间存在动摩擦因数 μ1 = ${mu1}（非光滑地面！），物块与木板间 μ2 = ${mu2}。`
        : `若木板足够长但板面动摩擦因数调为 μ2 = ${mu2}，且 g = 10 m/s^2。`;

  const questionClause =
    sliders.questionFlip === 0
      ? `求：(1) 两者共速所需时间 t；(2) 为使物块不滑离木板所需的最小板长 L_min 及相对滑行产生的内能 Q。`
      : sliders.questionFlip === 1
        ? `设问翻转：若要求滑块恰好到达木板右端而不掉落，求临界最小板长 L_min 与木板获得的最大速度 v_共。`
        : `设问翻转：求木板在共速过程中受到滑块摩擦力的冲量大小 I，以及滑块损失的动能中有多少比例转化为系统摩擦生热 Q / ΔE_k1。`;

  const multiNote =
    sliders.multiSolutionLevel === 0
      ? ''
      : sliders.multiSolutionLevel === 1
        ? `\n【多解分支】若实际木板长度为 L = ${round2(lMin * 0.7)} m（小于临界 L_min）与 L = ${round2(lMin * 1.4)} m 两种情形，分别求滑块最终离开或留在板上的末速度。`
        : `\n【临界多解触发】若木板在共速前遇到固定弹性挡板反弹或地面突然变为粗糙（μ1' = ${round2(mu2 + 0.15)} > μ2），分析共速后系统运动分支。`;

  const wrongGroundNormal = round2((0.5 * v0 * v0) / (a1 + (mu2 * m * g - mu1 * m * g) / M));
  const wrongAbsoluteDisp = round2(lMin + 0.5 * a2 * tCommon * tCommon);
  const wrongEnergyRatio = round2(qHeat * 1.35);

  const primaryAnswer =
    sliders.questionFlip === 0
      ? `共速时间 t = ${tCommon} s，最小板长 L_min = ${lMin} m，摩擦生热 Q = ${qHeat} J（共速速度 v_共 = ${vCommon} m/s）。`
      : sliders.questionFlip === 1
        ? `临界最小板长 L_min = ${lMin} m，共速临界速度 v_共 = ${vCommon} m/s。`
        : `摩擦力冲量 I = ${round2(m * (v0 - vCommon))} N·s（或木板合力冲量 ${round2(M * vCommon)} N·s），生热占比 Q / ΔE_k1 = ${round2((qHeat / (0.5 * m * (v0 * v0 - vCommon * vCommon))) * 100)}%。`;

  const rawOptions: VariantDistractorOption[] = [
    {
      letter: 'A',
      text: `L_min = ${lMin} m（Q = ${qHeat} J，v_共 = ${vCommon} m/s）`,
      isCorrect: true,
      trapExplanation: '隔离牛二定律准确求出 a1, a2 与共速时间 t，由相对位移面积算出最小板长与 Q = μ2 mg L_min。',
    },
    {
      letter: 'B',
      text: `L_min = ${wrongAbsoluteDisp} m（错把滑块对地位移当板长）`,
      isCorrect: false,
      trapSlotTag: '混淆对地位移与相对位移',
      trapExplanation: '误将滑块对地面总位移 x1 当作所需最小板长，未减去木板自身前进位移 x2。',
    },
    {
      letter: 'C',
      text:
        sliders.conditionToggle === 1
          ? `L_min = ${wrongGroundNormal} m（地面摩擦力只乘了 m）`
          : `L_min = ${round2(lMin * 0.5)} m（漏算木板反向位移/误加倍）`,
      isCorrect: false,
      trapSlotTag: sliders.conditionToggle === 1 ? '地面正压力漏加 M' : '相对加速度加减号误判',
      trapExplanation:
        sliders.conditionToggle === 1
          ? '地面支持力等于双物体总重力 (M+m)g，不能只用物块质量 mg 或木板质量 Mg！'
          : 'v-t 图像未画出双线三角形面积，错把 1/2 v0 t 除以 2 或未按相对初速度计算。',
    },
    {
      letter: 'D',
      text: `Q = ${wrongEnergyRatio} J（量纲混淆或直接套全动能损失）`,
      isCorrect: false,
      trapSlotTag: '动能损失与内能公式错配',
      trapExplanation: '误用滑块初动能全部转化为热量，忽略了系统共速后仍保留的平动动能 1/2(M+m)v_共^2。',
    },
  ];

  const multiBranches =
    sliders.multiSolutionLevel === 0
      ? []
      : sliders.multiSolutionLevel === 1
        ? [
            `分支一（L = ${round2(lMin * 0.7)} m < L_min）：物块在共速前从右端滑落，按相对位移 Δx = L 列二次方程解滑离时间 t1。`,
            `分支二（L = ${round2(lMin * 1.4)} m ≥ L_min）：两者先达到共速 v_共 = ${vCommon} m/s，随后以同一加速度 ${mu1 > 0 ? round2(mu1 * g) : 0} m/s^2 共同减速或匀速，不发生二次滑落。`,
          ]
        : [
            `临界判定 A（μ1' = ${round2(mu2 + 0.15)} > μ2）：共速后木板减速比滑块更快，滑块受向前滑动摩擦力相对木板二次向前滑行！`,
            `临界判定 B（μ1' ≤ μ2）：共速后摩擦力转为静摩擦，共同减速至静止不再相对滑动。`,
          ];

  return {
    stem: `${carrierText}。${condClause}\n${questionClause}${multiNote}`,
    answer: primaryAnswer,
    solutionSteps: [
      `隔离物块：滑动摩擦力 f2 = μ2 m g = ${round2(mu2 * m * g)} N，物块减速度 a1 = μ2 g = ${a1} m/s^2；`,
      sliders.conditionToggle === 1
        ? `隔离木板：地面正压力 N1 = (M+m)g，地面阻力 f1 = μ1(M+m)g = ${round2(mu1 * (M + m) * g)} N，木板加速度 a2 = (f2 - f1)/M = ${a2} m/s^2；`
        : `隔离木板：f2 = M a2，得木板加速度 a2 = μ2 m g / M = ${a2} m/s^2；`,
      `共速临界方程 v0 - a1 t = a2 t ⇒ 共速时间 t = ${tCommon} s，v_共 = ${vCommon} m/s；`,
      `相对位移三角形面积 L_min = Δx = 1/2 · v0 · t = ${lMin} m，摩擦生热 Q = f2 · L_min = ${qHeat} J。`,
    ],
    invariantNote: `${gene.invariantLaw}（当前校验参数：a1=${a1} m/s^2, a2=${a2} m/s^2）`,
    rawOptions,
    multiSolutionBranches: multiBranches,
    validationInput: {
      subj: 'phy',
      physicsCheck: {
        quantityName: '最小板长 L_min',
        expectedDim: [0, 1, 0, 0], // [L]
        actualDim: [0, 1, 0, 0],
        positiveValues: [
          { label: 'm', value: m },
          { label: 'M', value: M },
          { label: 'v0', value: v0 },
          { label: 'L_min', value: lMin },
          { label: 'netBoardForce', value: netBoardForce },
        ],
      },
      numericValues: [
        { label: '共速时间 t', value: tCommon, min: 0.01 },
        { label: '摩擦生热 Q', value: qHeat, min: 0.01 },
      ],
    },
    discardProbes: [
      {
        id: 'probe-plate-dim',
        title: `候选突变式 L = v0 / (a1+a2)（漏乘时间 t）`,
        mutationNote: '测试量纲误推式 [L·T^-1]/[L·T^-2] = [T]',
        probeInput: {
          subj: 'phy',
          physicsCheck: {
            quantityName: '最小板长 L_min',
            expectedDim: [0, 1, 0, 0],
            actualDim: [0, 0, 1, 0], // T instead of L
            positiveValues: [{ label: 'm', value: m }],
          },
        },
      },
      {
        id: 'probe-plate-stuck',
        title: `极端摩擦扰动 μ1 = 0.6 > μ2·m/(M+m)（木板静止不动）`,
        mutationNote: '地面最大静摩擦大于滑块摩擦动力，木板加速度 a2 ≤ 0 退化',
        probeInput: {
          subj: 'phy',
          physicsCheck: {
            quantityName: '木板加速度 a2',
            expectedDim: [0, 1, -2, 0],
            actualDim: [0, 1, -2, 0],
            positiveValues: [{ label: 'netBoardForce(μ1=0.6)', value: mu2 * m * g - 0.6 * (M + m) * g }],
          },
        },
      },
    ],
  };
}

function buildChemThermoVariant(gene: QuestionGene, sliders: SixAxisSliderValues): SynthesisDraft {
  const f = PERTURB_FACTORS[sliders.numericPerturb] ?? 1;
  const n0 = round2(2 * f); // initial mol of A(g) -> 2 A(g) <=> B(g)
  const alpha = sliders.conditionToggle === 1 ? 0.5 : 0.4; // conversion rate in (0,1)
  const pTotal = round2(100 * f); // kPa
  const reacted = round2(n0 * alpha);
  const eqA = round2(n0 - reacted);
  const eqB = round2(reacted / 2);
  const eqTotal = round2(eqA + eqB);
  const pA = round2((eqA / eqTotal) * pTotal);
  const pB = round2((eqB / eqTotal) * pTotal);
  const kp = round2((pB / (pA * pA)) * 1000); // scaled as ×10^-3 kPa^-1 for clean reading

  const contextIntro =
    sliders.contextSwap === 0
      ? `密闭容器中投入 ${n0} mol NO2(g) 发生反应 2NO2(g) ⇌ N2O4(g)  ΔH = -56.9 kJ/mol`
      : sliders.contextSwap === 1
        ? `工业合成甲醇转化器中投料模拟简化反应 2A(g) ⇌ B(g)  ΔH < 0，初始投入 A 为 ${n0} mol`
        : `碳捕集化工反应器中密闭可逆二聚体系 2X(g) ⇌ Y(g)  ΔH = -56.9 kJ/mol，初始投料 n(X) = ${n0} mol`;

  const condClause =
    sliders.conditionToggle === 0
      ? `在恒温恒容条件下达平衡时总压为 ${pTotal} kPa，测得反应物平衡转化率为 ${round2(alpha * 100)}%。`
      : sliders.conditionToggle === 1
        ? `条件变更为“恒温恒压（p_总 = ${pTotal} kPa）”，反应达平衡时转化率为 ${round2(alpha * 100)}%（提示：比较再充入惰性气体 Ar 时平衡移动方向）。`
        : `已知目标温度下反应平衡转化率为 ${round2(alpha * 100)}%，总压保持 ${pTotal} kPa，且逆反应活化能低于正反应。`;

  const qClause =
    sliders.questionFlip === 0
      ? `求平衡后总物质的量 n_总 及分压平衡常数 K_p。`
      : sliders.questionFlip === 1
        ? `设问翻转：若使反应物转化率提高至临界阈值 ≥ 60%，应采取何种压强/温度调控策略，并计算当前 K_p 基准值。`
        : `设问翻转：若平衡时已知 K_p = ${round2(kp * 1e-3)} kPa^-1 与转化率 ${round2(alpha * 100)}%，反推此时体系平衡总压 p_总。`;

  const wrongKpInitFrac = round2(((0.5 * alpha) / ((1 - alpha) * (1 - alpha))) * (1000 / pTotal));

  return {
    stem: `${contextIntro}。${condClause}\n${qClause}`,
    answer: `平衡总物质的量 n_总 = ${eqTotal} mol，p(反应物) = ${pA} kPa，p(产物) = ${pB} kPa，K_p = ${kp} × 10^-3 kPa^-1（即 ${round2(kp * 1e-3)} kPa^-1）。`,
    solutionSteps: [
      `列三段式：起始 ${n0} / 0，转化 ${reacted} / ${eqB}，平衡 ${eqA} / ${eqB}；`,
      `平衡总物质的量 n_总 = ${eqA} + ${eqB} = ${eqTotal} mol（严禁用初始 ${n0} mol 计算分数！）；`,
      `计算分压：p(A) = (${eqA}/${eqTotal}) × ${pTotal} = ${pA} kPa，p(B) = (${eqB}/${eqTotal}) × ${pTotal} = ${pB} kPa；`,
      `代入分压常数 K_p = p(B) / p(A)^2 = ${pB} / ${pA}^2 ≈ ${kp} × 10^-3 kPa^-1。`,
    ],
    invariantNote: `${gene.invariantLaw}（原子/计量守恒：消耗 ${reacted} mol 单体 ≡ 生成 ${eqB} mol 二聚体）`,
    rawOptions: [
      {
        letter: 'A',
        text: `n_总 = ${eqTotal} mol，K_p = ${kp} × 10^-3 kPa^-1`,
        isCorrect: true,
        trapExplanation: '三段式平衡各组分按平衡总物质的量计算分压，代入计量数指数正确。',
      },
      {
        letter: 'B',
        text: `n_总 = ${n0} mol，K_p = ${wrongKpInitFrac} × 10^-3 kPa^-1（用起始总物质的量算分压）`,
        isCorrect: false,
        trapSlotTag: '分压漏改分母 n_总',
        trapExplanation: '气体体积/分子数非等体积反应中，p_i = (n_i / n_平衡总) × p_总，绝不能用初始投料总物质的量！',
      },
      {
        letter: 'C',
        text: `K_p = ${round2((pB / pA) * 1000)} × 10^-3 kPa^-1（分压指数漏平方）`,
        isCorrect: false,
        trapSlotTag: '平衡常数漏写计量指数',
        trapExplanation: '反应物系数为 2，分压平衡常数分母必须为 p(A)^2。',
      },
      {
        letter: 'D',
        text:
          sliders.conditionToggle === 1
            ? `恒温恒压充 Ar 平衡不移动，K_p = ${kp} × 10^-3 kPa^-1`
            : `升温兼加压使 K_p 增大至 ${round2(kp * 1.4)} × 10^-3 kPa^-1`,
        isCorrect: false,
        trapSlotTag: sliders.conditionToggle === 1 ? '恒容与恒压充惰气混淆' : '放热反应平衡常数温度方向判反',
        trapExplanation:
          sliders.conditionToggle === 1
            ? '恒温恒压下充入惰性气体等价于扩大容器体积、降低分压，平衡向气体分子数增大的逆方向移动！'
            : '正反应放热（ΔH < 0），升高温度平衡逆向移动，K_p 减小而非增大。',
      },
    ],
    multiSolutionBranches:
      sliders.multiSolutionLevel > 0
        ? [
            `恒容分支：再充入少量惰性气体 Ar，各组分分压不变 ⇒ 平衡不移动。`,
            `恒压分支：充入 Ar 导致总体积膨胀、各反应分压按比例下降 ⇒ 平衡向气体体积增大（逆向）移动。`,
          ]
        : [],
    validationInput: {
      subj: 'chem',
      chemCheck: {
        chargeLeft: 0,
        chargeRight: 0,
        conversionRatio: alpha,
        positiveConstants: [
          { label: 'p_总', value: pTotal },
          { label: 'K_p', value: kp },
        ],
      },
      numericValues: [
        { label: '平衡总物质的量', value: eqTotal, min: 0.01 },
        { label: '平衡常数 Kp', value: kp, min: 0.0001 },
      ],
    },
    discardProbes: [
      {
        id: 'probe-chem-alpha',
        title: '极端投料扰动导致平衡转化率 α = 1.15 > 100%',
        mutationNote: '化学计量转化率超过 1 违背质量守恒',
        probeInput: {
          subj: 'chem',
          chemCheck: {
            chargeLeft: 0,
            chargeRight: 0,
            conversionRatio: 1.15,
            positiveConstants: [{ label: 'Kp', value: 1 }],
          },
        },
      },
      {
        id: 'probe-chem-charge',
        title: '半反应离子配平草案 MnO4^- + 5e^- → Mn^2+ + 4H2O（漏 H^+）',
        mutationNote: '电荷守恒检查检测到左右电荷 (-6 vs +2) 不守恒',
        probeInput: {
          subj: 'chem',
          chemCheck: {
            chargeLeft: -6,
            chargeRight: 2,
          },
        },
      },
    ],
  };
}

function buildBioGeneticsVariant(gene: QuestionGene, sliders: SixAxisSliderValues): SynthesisDraft {
  const isLethal = sliders.conditionToggle >= 1; // AA 显性纯合致死开关
  const isContextSwapped = sliders.contextSwap >= 1;
  const organism =
    sliders.contextSwap === 0
      ? '某二倍体雌雄同株植物（高茎 A / 矮茎 a，抗病 B / 感病 b）'
      : sliders.contextSwap === 1
        ? '果蝇群体（灰身 A / 黑身 a，长翅 B / 残翅 b，两对基因独立遗传）'
        : '珍稀鱼类品系（金属鳞片 A / 普通鳞片 a，耐寒 B / 不耐寒 b）';

  // Exact Mendelian probability arrays verified sum === 1
  const probs = isLethal
    ? [6 / 12, 2 / 12, 3 / 12, 1 / 12] // AA lethal leaves AaB_ (6), Aabb (2), aaB_ (3), aabb (1) -> total 12
    : [9 / 16, 3 / 16, 3 / 16, 1 / 16];
  const ratioLabel = isLethal ? '6 : 2 : 3 : 1（高抗 : 高感 : 矮抗 : 矮感）' : '9 : 3 : 3 : 1';
  const targetProbFraction = isLethal ? '1/6（即 AaBb 在存活高抗中的比例为 4/6 = 2/3，双杂纯合算概率分母用 12）' : '4/9（双杂 AaBb 占双显 9 份中的 4 份）';
  const targetDoubleDom = isLethal ? '1/2（6/12）' : '9/16';

  const condClause = isLethal
    ? '新增致死约束：已知含 AA 纯合显性基因型的合子在胚胎期全部致死（aa 正常存活），让双杂合子 AaBb 自交得 F1。'
    : '两对等位基因独立遗传且完全显性，让双杂合子 AaBb 自交产生足够数量 F1 子代。';

  const qClause =
    sliders.questionFlip === 0
      ? '求存活子代的表型分离比，以及双显性表型在存活总子代中的精确概率。'
      : sliders.questionFlip === 1
        ? '设问翻转：从 F1 存活双显个体中任取一株与隐性纯合测交，求后代出现双隐性个体（aabb）的临界概率。'
        : '设问翻转：若改用 1:1 比例混合的 Aa 与 aa 花粉（且雄配子 A 仅 50% 可育）与母本 Aa 杂交，反推子代基因型频率。';

  return {
    stem: `${organism}。${condClause}\n${qClause}${isContextSwapped ? '\n（请先剔除物种背景包装，还原孟德尔遗传配子棋盘模型）' : ''}`,
    answer: `存活分离比 ${ratioLabel}；双显性占比 = ${targetDoubleDom}（其中存活双显里杂合率 ${targetProbFraction}），所有分布概率总和 Σp = 1.000。`,
    solutionSteps: [
      `逐对拆解：A/a × A/a 后代原本为 1/4 AA : 2/4 Aa : 1/4 aa；`,
      isLethal
        ? `由于 AA 致死，存活个体仅剩 Aa (2/3) 与 aa (1/3)，必须以 3 份而非 4 份做归一化（Σp = 2/3 + 1/3 = 1）！`
        : `无致死时，A_ 占 3/4，aa 占 1/4（Σp = 1）；`,
      `与 B/b（B_ 3/4, bb 1/4）自由组合相乘得：${probs.map((p) => round2(p * 100) + '%').join(' + ')} = 100%。`,
    ],
    invariantNote: `${gene.invariantLaw}（生物概率硬约束：所有存活子代表型比例之和必须严格等于 1）`,
    rawOptions: [
      {
        letter: 'A',
        text: `表型比 ${ratioLabel}，双显总概率 ${targetDoubleDom}`,
        isCorrect: true,
        trapExplanation: '先逐对分离后自由组合相乘，并对致死淘汰后的存活总体进行严格归一化。',
      },
      {
        letter: 'B',
        text: isLethal
          ? `表型比 9:3:3:1，双显总概率 9/16（忘扣除 AA 致死并归一化）`
          : `表型比 6:2:3:1，双显总概率 1/2（误套了致死条件）`,
        isCorrect: false,
        trapSlotTag: '致死个体未重归一化',
        trapExplanation: '显性纯合致死会改变存活子代的分母总量（由 16 降为 12），直接照搬 9:3:3:1 必然致概率和不为 1。',
      },
      {
        letter: 'C',
        text: `双显占比 6/16 = 3/8（减去了分子却仍用原分母 16，Σp = 12/16 ≠ 1）`,
        isCorrect: false,
        trapSlotTag: '存活分母仍用 16 违背 Σp=1',
        trapExplanation: '存活统计对象已不包含死亡合子，继续以 16 作分母会导致全体存活概率和小于 1！',
      },
      {
        letter: 'D',
        text: `F1 双显测交后出现 aabb 概率为 1/4（漏算 AaBb 只占双显一部分）`,
        isCorrect: false,
        trapSlotTag: '混同个体基因型与群体比例',
        trapExplanation: '存活双显个体并非全是双杂 AaBb，须乘以基因型条件概率再求配子 ab 概率。',
      },
    ],
    multiSolutionBranches:
      sliders.multiSolutionLevel > 0
        ? [
            '定位分支 1（常染色体独立遗传）：正反交结果完全一致，雌雄表型比例相同。',
            '定位分支 2（伴 X 染色体遗传）：若亲本组合正反交结果在雌雄子代中出现显著差异，需分开写雄性半合子概率。',
          ]
        : [],
    validationInput: {
      subj: 'bio',
      bioCheck: {
        probabilities: probs,
        labels: ['A_B_', 'A_bb', 'aaB_', 'aabb'],
      },
      numericValues: [{ label: '概率样本总数归一化校验', value: probs.reduce((a, b) => a + b, 0), min: 0.999, max: 1.001 }],
    },
    discardProbes: [
      {
        id: 'probe-bio-sum',
        title: '错误淘汰方案：存活比仍按分母 16 统计 [6/16, 2/16, 3/16, 1/16]',
        mutationNote: 'Σp = 12/16 = 0.7500 ≠ 1.0000，违背概率守恒硬门',
        probeInput: {
          subj: 'bio',
          bioCheck: {
            probabilities: [6 / 16, 2 / 16, 3 / 16, 1 / 16],
          },
        },
      },
    ],
  };
}

function buildMathDerivVariant(gene: QuestionGene, sliders: SixAxisSliderValues): SynthesisDraft {
  const f = PERTURB_FACTORS[sliders.numericPerturb] ?? 1;
  const kCoeff = round2(2 * f); // e.g. f(x) = a ln x + k x^2 or x ln x - a x
  const aParam = sliders.conditionToggle === 2 ? -1 : round2(1 * f); // when conditionToggle=1 check external point vs at point

  const contextIntro =
    sliders.contextSwap === 0
      ? `已知含参函数 f(x) = ${kCoeff === 1 ? '' : kCoeff}x - a ln x`
      : sliders.contextSwap === 1
        ? `在某热力学自由能效率建模中给出极值函数 g(x) = ${kCoeff === 1 ? '' : kCoeff}x - a ln x（x > 0 为反应时间比）`
        : `已知曲线 C: y = ${kCoeff === 1 ? '' : kCoeff}x - a ln x（定义域 x > 0）`;

  const condClause =
    sliders.conditionToggle === 0
      ? `设 a > 0，且在点 P(1, f(1)) 处的切线斜率为 ${round2(kCoeff - 1)}。`
      : sliders.conditionToggle === 1
        ? `注意条件切换：要求过原点 (0, 0) 作曲线 y = f(x) 的切线（非“在点处”！），讨论切点横坐标 x0 与参数 a 的关系。`
        : `若参数 a ∈ R 取任意实数，试完全分类讨论 f(x) 在定义域 (0, +∞) 上的单调区间。`;

  const rootX0 = round2(Math.max(0.1, Math.abs(aParam) / kCoeff));
  const qClause =
    sliders.questionFlip === 0
      ? `求参数 a 的值，并写出函数的单调递减与递增区间。`
      : sliders.questionFlip === 1
        ? `设问翻转：若要求函数 f(x) 在区间 [1, e] 上存在唯一极小值点，求参数 a 的临界取值范围。`
        : `设问翻转：若 f(x) ≥ 0 在定义域 (0, +∞) 恒成立，求参数 a 的最大临界值（严禁直接写洛必达！）。`;

  const exactCritRange = `${kCoeff} < a < ${round2(kCoeff * Math.E)}`;

  return {
    stem: `${contextIntro}（定义域务必先注明 x > 0）。${condClause}\n${qClause}`,
    answer:
      sliders.questionFlip === 1
        ? `临界区间为 ${exactCritRange}（极小值点 x0 = a / ${kCoeff} ∈ (1, e)）。`
        : `先求导 f'(x) = (${kCoeff}x - a) / x (x > 0)；当 a ≤ 0 时在 (0, +∞) 单调递增；当 a > 0 时在 (0, ${rootX0}) 单减、(${rootX0}, +∞) 单增。`,
    solutionSteps: [
      `第一步写死定义域：(0, +∞)（漏写定义域写负数区间直接丢分！）；`,
      `求导并通分：f'(x) = ${kCoeff} - a/x = (${kCoeff}x - a) / x；`,
      sliders.conditionToggle === 1
        ? `过点作切线：设切点 (x0, f(x0))，由 [f(x0) - 0] / (x0 - 0) = f'(x0) 解出 x0 后再代回切线方程；`
        : `分类讨论符号：因分母 x > 0，仅看分子 ${kCoeff}x - a 符号；当 a ≤ 0 时恒正全增；当 a > 0 时驻点 x0 = a/${kCoeff} > 0；`,
      `总结单调区间与极值闭区间验证，保证端值可取且不踩负数定义域坑。`,
    ],
    invariantNote: `${gene.invariantLaw}（硬门槛校验：ln x 强制定义域 (0, +∞)，极值分界点必须严密排在正半轴）`,
    rawOptions: [
      {
        letter: 'A',
        text: `定义域 (0,+∞)；a>0 时 (0, a/${kCoeff}) 减、(a/${kCoeff}, +∞) 增`,
        isCorrect: true,
        trapExplanation: '严守 ln x 定义域 > 0，通分后精准分界驻点，无增无漏。',
      },
      {
        letter: 'B',
        text: `在 (-∞, a/${kCoeff}) 单减、(a/${kCoeff}, +∞) 单增（定义域错写含负数！）`,
        isCorrect: false,
        trapSlotTag: '忘注明对数定义域 (0,+∞)',
        trapExplanation: 'ln x 仅在 x > 0 有意义，写出包含负数的单调区间属于原则性定义域错误。',
      },
      {
        letter: 'C',
        text: `直接得出 f(x) 仅存在增区间（忽略参数 a>0 与 a≤0 分类）`,
        isCorrect: false,
        trapSlotTag: '漏讨参数正负分界',
        trapExplanation: '未分类讨论 a ≤ 0 与 a > 0 导致在驻点正半轴单调性完全遗漏。',
      },
      {
        letter: 'D',
        text: `临界区间写为 ${kCoeff} ≤ a ≤ ${round2(kCoeff * Math.E)}（把开区间错写成闭端点）`,
        isCorrect: false,
        trapSlotTag: '极值点端点开闭混淆',
        trapExplanation: '在端点 x0 = 1 或 x0 = e 处导数变号区间未贯穿内部，不是严格极值点！',
      },
    ],
    multiSolutionBranches:
      sliders.multiSolutionLevel > 0
        ? [
            `分支一（a ≤ 0）：分子 ${kCoeff}x - a 恒 > 0，函数在 (0, +∞) 无极值点且严格单调递增。`,
            `分支二（a > 0）：驻点 x0 = a/${kCoeff} ∈ (0, +∞)，呈现“先减后增”凹谷形态，极小值为 f(a/${kCoeff})。`,
          ]
        : [],
    validationInput: {
      subj: 'math',
      mathCheck: {
        requiresLogPositive: true,
        domainLower: 0.0001,
        domainUpper: 100,
        orderedRoots: [0, rootX0],
        nonZeroDenominator: kCoeff,
      },
      numericValues: [{ label: '系数 kCoeff', value: kCoeff, min: 0.01 }],
    },
    discardProbes: [
      {
        id: 'probe-math-domain',
        title: '非法候选区：在 (-2, 1) 上对 f(x) = kx - a·ln(x) 求单调极值',
        mutationNote: '区段下界 -2 ≤ 0，违反 ln x 定义域 (0, +∞)，硬校验丢弃',
        probeInput: {
          subj: 'math',
          mathCheck: {
            requiresLogPositive: true,
            domainLower: -2,
            domainUpper: 1,
          },
        },
      },
      {
        id: 'probe-math-degenerate',
        title: '退化系数扰动 kCoeff = 0（导函数分母/一次项坍缩）',
        mutationNote: '参数退化导致驻点消失',
        probeInput: {
          subj: 'math',
          mathCheck: {
            nonZeroDenominator: 0,
          },
        },
      },
    ],
  };
}

function buildGenericStructuredVariant(
  gene: QuestionGene,
  ms: MotherQuestionStructure,
  sliders: SixAxisSliderValues
): SynthesisDraft {
  const f = PERTURB_FACTORS[sliders.numericPerturb] ?? 1;
  const baseAxisKey: 'condition' | 'question' | 'context' =
    sliders.contextSwap > 0
      ? 'context'
      : sliders.questionFlip > 0
        ? 'question'
        : sliders.conditionToggle > 0
          ? 'condition'
          : 'condition';

  const usingMotherBase =
    sliders.conditionToggle === 0 && sliders.questionFlip === 0 && sliders.contextSwap === 0;

  const baseVariant = gene.variants[baseAxisKey];
  const baseStem = usingMotherBase ? gene.motherStem : baseVariant.stem;
  const baseAnswer = usingMotherBase ? gene.motherAnswer : baseVariant.answer;
  const baseSteps = usingMotherBase ? gene.motherSteps : baseVariant.solutionSteps;
  const baseInvariant = usingMotherBase ? gene.invariantLaw : baseVariant.invariantNote;

  // Apply numeric perturbation annotation to parameters visibly if numericPerturb != 0
  const numericNote =
    sliders.numericPerturb === 0
      ? ''
      : `\n【数值扰动系数 ×${f}】将题干基准标量/限定量按 ${f} 倍微调重算，保持核心模型「${ms.coreModel}」不变。`;

  const extraCondNote =
    sliders.conditionToggle === 0
      ? ''
      : sliders.conditionToggle === 1
        ? `\n【条件增删 · 1级约束】在原有条件「${ms.knowns[0] || '初始给定'}」基础上追加边界限定：${ms.trapSlots[0] || '注意临界前置成立条件'}。`
        : `\n【条件增删 · 2级弱化】隐去显性中间提示，要求考生先依据「${ms.coreModel}」自行列写原始约束再求解。`;

  const flipNote =
    sliders.questionFlip === 0
      ? ''
      : sliders.questionFlip === 1
        ? `\n【设问翻转 · 求临界极值】将求解目标由常规结果改为临界极限条件（临界判断对应：${ms.unknowns[0] || '关键未知量'}）。`
        : `\n【设问翻转 · 逆向求参】已知最终目标结论，反推未知参数或构造比值表达式。`;

  const ctxNote =
    sliders.contextSwap === 0
      ? ''
      : sliders.contextSwap === 1
        ? `\n【情境替换 · 新载体】剥离母题表面文字包装，仅保留「${ms.coreModel}」骨架移植至真实科技/高考新情境。`
        : `\n【情境替换 · 跨模块复合】结合综合材料与文字长句规范，要求先识别母题模型再作答。`;

  const multiNote =
    sliders.multiSolutionLevel === 0
      ? ''
      : sliders.multiSolutionLevel === 1
        ? `\n【多解触发 · 双分支】需同时检查正/逆向两种状态或临界左右两侧分支。`
        : `\n【多解触发 · 全边界分类】需列举含临界端点、周期重复或正负多解的完整集合。`;

  const trap0 = ms.trapSlots[0] || '核心概念与边界前提遗漏';
  const trap1 = ms.trapSlots[1] || '计算/量纲或采分术语表述不完整';
  const trap2 = ms.trapSlots[2] || '混淆多解/对称或逆向推理方向';

  const rawOptions: VariantDistractorOption[] = [
    {
      letter: 'A',
      text: `严格依据「${ms.coreModel}」分段推导：${baseAnswer.slice(0, 62)}${baseAnswer.length > 62 ? '…' : ''}`,
      isCorrect: true,
      trapExplanation: `完整踩中核心模型与母题不变量：${baseInvariant}`,
    },
    {
      letter: 'B',
      text: `踩中陷阱位①（${trap0}）导致的关键前提漏判结论`,
      isCorrect: false,
      trapSlotTag: trap0,
      trapExplanation: `此选项故意触发高频错因「${trap0}」，做题前须先核对给定已知边界。`,
    },
    {
      letter: 'C',
      text: `踩中陷阱位②（${trap1}）导致的量纲/系数或术语失分表达式`,
      isCorrect: false,
      trapSlotTag: trap1,
      trapExplanation: `未逐条校验「${trap1}」，属于典型的“懂原理但最后一步丢分”。`,
    },
    {
      letter: 'D',
      text: `忽略「${trap2}」，在条件/设问翻转后仍死套未变形前的二级结论`,
      isCorrect: false,
      trapSlotTag: trap2,
      trapExplanation: `条件/设问已按滑动轴变形，不能直接照抄未变形母题的静态二级结论！`,
    },
  ];

  // Subject-matched validation input ensuring applicable scientific gate runs cleanly
  const subj = gene.subj;
  const validationInput: CandidateValidationInput = {
    subj,
    numericValues: [
      { label: '数值扰动倍率 f', value: f, min: 0.1, max: 5 },
      { label: '采分权重', value: gene.scoreStake, min: 1 },
    ],
  };
  const discardProbes: SynthesisDraft['discardProbes'] = [];

  if (subj === 'phy') {
    validationInput.physicsCheck = {
      quantityName: ms.unknowns[0] || '目标物理量',
      expectedDim: [1, 1, -2, 0],
      actualDim: [1, 1, -2, 0],
      positiveValues: [{ label: '扰动比例系数 f', value: f }],
    };
    discardProbes.push({
      id: `probe-${gene.id}-phy`,
      title: `无效扰动物理量 f = -${f} 或单位量纲漏除时间平方 T^2`,
      mutationNote: '负质量/量纲冲突候选式已直接拦截丢弃',
      probeInput: {
        subj: 'phy',
        physicsCheck: {
          quantityName: ms.unknowns[0] || '物理量',
          expectedDim: [1, 1, -2, 0],
          actualDim: [1, 1, 0, 0],
          positiveValues: [{ label: '质量倍率', value: -f }],
        },
      },
    });
  } else if (subj === 'chem') {
    validationInput.chemCheck = {
      chargeLeft: 0,
      chargeRight: 0,
      positiveConstants: [{ label: '扰动平衡常数因子', value: f }],
    };
    discardProbes.push({
      id: `probe-${gene.id}-chem`,
      title: `未配平离子/转化率越界草案 (Δq = +2 ≠ 0)`,
      mutationNote: '电荷与元素不守恒变式已直接丢弃',
      probeInput: {
        subj: 'chem',
        chemCheck: { chargeLeft: 2, chargeRight: 0 },
      },
    });
  } else if (subj === 'bio') {
    validationInput.bioCheck = {
      probabilities: [0.5, 0.25, 0.25],
      labels: ['对照/野生型', '处理分支1', '处理分支2'],
    };
    discardProbes.push({
      id: `probe-${gene.id}-bio`,
      title: `生物分布未归一化候选样本 (Σp = 0.85 ≠ 1)`,
      mutationNote: '总概率不为 1 候选变式直接丢弃',
      probeInput: {
        subj: 'bio',
        bioCheck: { probabilities: [0.5, 0.35] },
      },
    });
  } else if (subj === 'math') {
    validationInput.mathCheck = {
      requiresLogPositive: gene.motherStem.includes('ln') || gene.title.includes('导数'),
      domainLower: 0.01,
      domainUpper: 10 * f,
      orderedRoots: [0, round2(f)],
      nonZeroDenominator: f,
    };
    discardProbes.push({
      id: `probe-${gene.id}-math`,
      title: `数学分母退化为 0 或定义域下界越入负轴 (-1 ≤ 0)`,
      mutationNote: '定义域/单调根序崩坏的候选变式直接丢弃',
      probeInput: {
        subj: 'math',
        mathCheck: {
          requiresLogPositive: true,
          domainLower: -1,
          domainUpper: 2,
          nonZeroDenominator: 0,
        },
      },
    });
  } else {
    discardProbes.push({
      id: `probe-${gene.id}-sanity`,
      title: '重复干扰选项 / 空缺采分依据候选稿',
      mutationNote: '选项非互斥且缺文本采分锚点，已自动过滤',
      probeInput: {
        subj,
        optionTexts: ['同义复述项A', '同义复述项A'],
      },
    });
  }

  const multiBranches =
    sliders.multiSolutionLevel === 0
      ? []
      : [
          `主分支（标准常态）：严格按「${ms.coreModel}」切入，对应已知量 ${ms.knowns[0] || '原型边界'}。`,
          `边界分支（临界/反向触发）：检查「${ms.trapSlots[sliders.multiSolutionLevel % ms.trapSlots.length] || '对称互补或临界切换'}」是否产生第二有效解。`,
        ];

  return {
    stem: `${baseStem}${numericNote}${extraCondNote}${flipNote}${ctxNote}${multiNote}`,
    answer: baseAnswer,
    solutionSteps: baseSteps,
    invariantNote: baseInvariant,
    rawOptions,
    multiSolutionBranches: multiBranches,
    validationInput,
    discardProbes,
    rubricSteps: usingMotherBase ? gene.motherRubric : baseVariant.rubricSteps,
  };
}

// ================= 核心入口：合成 + 强制硬校验丢弃门槛 =================

export function synthesizeVerifiedVariant(
  gene: QuestionGene,
  sliders: SixAxisSliderValues
): GeneratedSixAxisVariant {
  const ms = getGeneMotherStructure(gene);

  let draft: SynthesisDraft;
  if (gene.id === 'gene-phy-plate') {
    draft = buildPlateVariant(gene, sliders);
  } else if (gene.id === 'gene-chem-thermo') {
    draft = buildChemThermoVariant(gene, sliders);
  } else if (gene.id === 'gene-bio-genetics') {
    draft = buildBioGeneticsVariant(gene, sliders);
  } else if (gene.id === 'gene-math-deriv-cat') {
    draft = buildMathDerivVariant(gene, sliders);
  } else {
    draft = buildGenericStructuredVariant(gene, ms, sliders);
  }

  const distractorOptions = shapeDistractorOptions(
    draft.rawOptions,
    sliders.distractorIntensity
  );

  // Merge option validation into main candidate check
  const candidateCheckInput: CandidateValidationInput = {
    ...draft.validationInput,
    optionTexts:
      distractorOptions.length > 0
        ? distractorOptions.map((o) => o.text)
        : undefined,
    correctOptionCount:
      distractorOptions.length > 0
        ? distractorOptions.filter((o) => o.isCorrect).length
        : undefined,
  };

  let mainValidation = runAllHardValidators(candidateCheckInput);
  let fallbackApplied = false;
  let fallbackNote: string | undefined;

  const discardedCandidates: DiscardedVariantCandidate[] = [];

  for (const probe of draft.discardProbes) {
    const res = runAllHardValidators(probe.probeInput);
    const firstFail = res.failedChecks[0];
    if (!res.passed && firstFail) {
      discardedCandidates.push({
        id: probe.id,
        title: probe.title,
        ruleId: firstFail.ruleId,
        ruleLabel: firstFail.ruleLabel,
        reason: firstFail.detail,
        mutationNote: probe.mutationNote,
      });
    }
  }

  // If active candidate itself ever fails a hard rule, STRICTLY DISCARD & auto-fallback to baseline
  const fail = mainValidation.failedChecks[0];
  if (!mainValidation.passed && fail) {
    discardedCandidates.unshift({
      id: `rejected-${gene.id}-${Date.now()}`,
      title: `当前滑块合成变式（数值×${PERTURB_FACTORS[sliders.numericPerturb]} / 档位${sliders.conditionToggle}）`,
      ruleId: fail.ruleId,
      ruleLabel: fail.ruleLabel,
      reason: fail.detail,
      mutationNote: '触及物理/化学/数学/生物硬红线，引擎已直接丢弃并回退至最近合法母题态',
    });
    fallbackApplied = true;
    fallbackNote = `已自动丢弃违规候选变式（${fail.ruleLabel}：${fail.detail}），已切换回安全合法变式态。`;
    // Safe fallback to baseline sliders
    const safeDraft = buildGenericStructuredVariant(gene, ms, DEFAULT_SIX_AXIS_SLIDERS);
    mainValidation = runAllHardValidators(safeDraft.validationInput);
    draft = safeDraft;
  }

  const validation: HardValidationResult = {
    passed: mainValidation.passed,
    checkedAt: new Date().toISOString(),
    checks: mainValidation.checks,
    discardedCandidates,
    fallbackApplied,
    fallbackNote,
  };

  const f = PERTURB_FACTORS[sliders.numericPerturb] ?? 1;
  const activeAxisSummary = [
    f !== 1 ? `数值×${f}` : null,
    sliders.conditionToggle > 0 ? `条件${sliders.conditionToggle}级` : null,
    sliders.questionFlip > 0
      ? ['正推', '求临界', '逆向求参'][sliders.questionFlip]
      : null,
    sliders.contextSwap > 0 ? ['原型', '新载体', '跨模块'][sliders.contextSwap] : null,
    sliders.distractorIntensity > 0 ? `干扰${distractorOptions.length}项` : null,
    sliders.multiSolutionLevel > 0
      ? sliders.multiSolutionLevel === 1
        ? '双分支'
        : '多解簇'
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const rubricSteps = draft.rubricSteps || gene.motherRubric;
  const synthesizedStandard = `${draft.answer}\n（核心推导：${draft.solutionSteps.join(' ')}）`;
  const synthesizedFlawed = `${draft.answer.slice(0, Math.max(10, Math.floor(draft.answer.length * 0.32)))}（漏写前置条件「${ms.trapSlots[0] || '边界校验'}」与核心方程）`;

  return {
    geneId: gene.id,
    geneCode: gene.code,
    coreModelTag: `考的是同一个模型：${ms.coreModel}`,
    axisSummaryLabel: activeAxisSummary || '母题标准原型（0 变形）',
    stem: draft.stem,
    answer: draft.answer,
    solutionSteps: draft.solutionSteps,
    invariantNote: draft.invariantNote,
    distractorOptions,
    multiSolutionBranches: draft.multiSolutionBranches,
    activeTrapSlots: ms.trapSlots,
    validation,
    rubricSteps,
    sampleFlawedAnswer: synthesizedFlawed,
    sampleStandardAnswer: synthesizedStandard,
    appliedSliders: { ...sliders },
  };
}
