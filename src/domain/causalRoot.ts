import {
  CausalBranchId,
  CausalRootDefinition,
  CausalRootId,
  LegacyCausalRootId,
  TrapType,
} from '../types/workbench';

export const CAUSAL_BRANCH_META: Record<
  CausalBranchId,
  { label: string; desc: string; colorClass: string }
> = {
  knowledge: {
    label: '概念与模型',
    desc: '定义边界模糊、公式前提遗漏、核心模型识别失效',
    colorClass: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  },
  reading: {
    label: '审题与条件',
    desc: '漏读否定/限定词、隐含条件未转译、问东答西',
    colorClass: 'text-amber-700 bg-amber-50 border-amber-200',
  },
  calculation: {
    label: '计算与单位',
    desc: '代数消元符号失误、单位与量纲混淆、化学计量不守恒',
    colorClass: 'text-rose-700 bg-rose-50 border-rose-200',
  },
  expression: {
    label: '书写与规范',
    desc: '原始方程跳步合并、专有名词口语化、逻辑链条断裂',
    colorClass: 'text-purple-700 bg-purple-50 border-purple-200',
  },
  time: {
    label: '节奏与止损',
    desc: '单题死磕超时、前慢后赶崩盘、做题顺序失策',
    colorClass: 'text-cyan-700 bg-cyan-50 border-cyan-200',
  },
  mindset: {
    label: '心态与稳态',
    desc: '改选错失正解、遇卡慌神断线、熟题大意跳读',
    colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  },
};

export const CAUSAL_ROOT_CATALOG: CausalRootDefinition[] = [
  {
    id: 'knowledge',
    branchId: 'knowledge',
    title: '概念边界与模型识别失效',
    shortTag: '概念与模型',
    mechanismDesc: '将物理定律或化学结论当成无条件结论套用，概念外延混淆或未拆清核心模型边界。',
    blockerProtocol: '闭眼重写定义与公式推导前提：每次做题先标出“适用前提与边界例外”，严禁跳过受力/粒子/定义域判断。',
    microDrillPrompt: '选一道同考点变式，先写一条“何时适用 / 何时不适用”判据再动笔。',
    mappedTraps: ['概念混淆', '公式记错', '以偏概全', '经验误用'],
  },
  {
    id: 'reading',
    branchId: 'reading',
    title: '审题漏读与隐含条件丢弃',
    shortTag: '审题与条件',
    mechanismDesc: '忽略“不正确/至多/标况/光滑/过量/恒温恒容”等限定词，或未将生活描述翻译成约束方程。',
    blockerProtocol: '读题强制两遍划词：第一遍圈出所有绝对词/状态词并译成条件式，第二遍再核对设问所求。',
    microDrillPrompt: '挑出本题 2 个最关键的限定词，口述若该词改变后结论如何变化。',
    mappedTraps: ['审题失误'],
  },
  {
    id: 'calculation',
    branchId: 'calculation',
    title: '代数符号、量纲与配平失误',
    shortTag: '计算与单位',
    mechanismDesc: '草稿纸跳步导致移项变号、正负号混淆、数量级单位漏换算或化学得失电子/电荷不守恒。',
    blockerProtocol: '实行“草稿纸分栏制 + 公式列完先做量纲与守恒核对再代数字”。',
    microDrillPrompt: '用分栏草稿重算一遍中间步骤，并在最终结果旁标注单位或元素/电荷守恒核对结果。',
    mappedTraps: ['计算失误', '单位与符号'],
  },
  {
    id: 'expression',
    branchId: 'expression',
    title: '原始方程跳步与表达失范',
    shortTag: '书写与规范',
    mechanismDesc: '只写二级合并结论不写原始定律、生物/语文作答口语化无文本或因果链支撑，导致过程分丢失。',
    blockerProtocol: '建立“原始公式/因果三段式/文本定位词”强制句式，按采分点逐条落笔。',
    microDrillPrompt: '将你刚才的口头或简写答案按“条件/原始式 → 推导 → 结论与单位”改写一遍。',
    mappedTraps: ['推导跳步'],
  },
  {
    id: 'time',
    branchId: 'time',
    title: '单题死磕超时与节奏失衡',
    shortTag: '节奏与止损',
    mechanismDesc: '在局部难题耗时远超题型预算仍不肯跳过，挤压后续基础与中档题时间引发连环丢分。',
    blockerProtocol: '严守单题放弃线：卡壳超过预设时间立刻标记跳过，先拿完会做的全部分数再回补。',
    microDrillPrompt: '用倒计时复演一次“超时即标 ★ 跳过”的止损切换。',
    mappedTraps: [],
  },
  {
    id: 'mindset',
    branchId: 'mindset',
    title: '改选犹豫、遇卡波动与熟题大意',
    shortTag: '心态与稳态',
    mechanismDesc: '无充分证据推翻第一直觉改错答案、卡题引发慌神跳读，或见熟题模板直接跳过关键细节。',
    blockerProtocol: '第一直觉改选必须写出明确反例或演算依据；熟题强制核对“这一问和母题差在哪”。',
    microDrillPrompt: '写下当前题卡住或差点改选时的想法，并给出一条理性回撤动作。',
    mappedTraps: [],
  },
];

export const CAUSAL_ROOT_MAP: Record<CausalRootId, CausalRootDefinition> = CAUSAL_ROOT_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CausalRootId, CausalRootDefinition>
);

export const LEGACY_CAUSAL_ROOT_MAP: Record<LegacyCausalRootId, CausalRootId> = {
  'know-concept': 'knowledge',
  'know-formula': 'knowledge',
  'know-model': 'knowledge',
  'read-qualifier': 'reading',
  'read-condition': 'reading',
  'read-ask': 'reading',
  'calc-algebra': 'calculation',
  'calc-unit': 'calculation',
  'calc-balance': 'calculation',
  'expr-skip': 'expression',
  'expr-term': 'expression',
  'expr-struct': 'expression',
  'time-stall': 'time',
  'time-rush': 'time',
  'time-sequence': 'time',
  'mind-switch': 'mindset',
  'mind-panic': 'mindset',
  'mind-overconf': 'mindset',
};

export function normalizeCausalRootId(
  raw?: string | null,
  fallbackTrap?: TrapType | string
): CausalRootId {
  if (raw && raw in CAUSAL_ROOT_MAP) {
    return raw as CausalRootId;
  }
  if (raw && raw in LEGACY_CAUSAL_ROOT_MAP) {
    return LEGACY_CAUSAL_ROOT_MAP[raw as LegacyCausalRootId];
  }
  return mapTrapToCausalRoot(fallbackTrap);
}

export function mapTrapToCausalRoot(
  trap?: TrapType | string,
  meta?: { timeSec?: number; answerSwitches?: number; confidence?: string; pauseCount?: number }
): CausalRootId {
  if (meta) {
    if ((meta.answerSwitches || 0) >= 2 && meta.confidence !== 'sure') return 'mindset';
    if ((meta.timeSec || 0) >= 150 && (meta.pauseCount || 0) >= 2) return 'time';
  }
  switch (trap) {
    case '概念混淆':
    case '公式记错':
    case '以偏概全':
    case '经验误用':
      return 'knowledge';
    case '推导跳步':
      return 'expression';
    case '单位与符号':
    case '计算失误':
      return 'calculation';
    case '审题失误':
      return 'reading';
    default:
      return 'knowledge';
  }
}
