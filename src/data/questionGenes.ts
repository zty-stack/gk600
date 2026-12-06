import {
  DeductionPhraseEntry,
  GeneClusterMethod,
  QuestionGene,
  RealExamItem,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { BIO_QUESTION_GENES } from './questionGenesBio';
import { CHEM_QUESTION_GENES } from './questionGenesChem';
import { HUMANITIES_QUESTION_GENES } from './questionGenesHumanities';
import { MATH_QUESTION_GENES } from './questionGenesMath';
import { PHY_QUESTION_GENES } from './questionGenesPhy';
import {
  ALL_CHAPTERS,
  REAL_EXAMS,
  SICHUAN_DRILLS,
  mergeRealExamsWithInjected,
} from './curriculum';
import { MUNICIPAL_MOCKS } from './municipalMocks';
import {
  MANUAL_GENE_SEEDS,
  getGeneMotherStructure,
} from './motherStructureRegistry';

const RAW_QUESTION_GENES: QuestionGene[] = [
  ...PHY_QUESTION_GENES,
  ...CHEM_QUESTION_GENES,
  ...BIO_QUESTION_GENES,
  ...MATH_QUESTION_GENES,
  ...HUMANITIES_QUESTION_GENES,
];

export const QUESTION_GENES: QuestionGene[] = RAW_QUESTION_GENES.map((g) => ({
  ...g,
  motherStructure: getGeneMotherStructure(g),
}));

export const QUESTION_GENE_MAP: Record<string, QuestionGene> = Object.fromEntries(
  QUESTION_GENES.map((g) => [g.id, g])
);

/**
 * 常见扣分话术库（物理大题、化工流程、生物实验设计、数学规范等高频采分死穴）
 */
export const DEDUCTION_PHRASE_LIBRARY: DeductionPhraseEntry[] = [
  {
    id: 'ded-phy-raw-eq',
    subj: 'phy',
    category: '物理大题 · 原始方程',
    title: '只写结果或合并式，未写原始公式（必须写原始公式，合并式不给过程分）',
    typicalLoss: '-2 ~ -4 分 / 题',
    studentFlawedPhrase: '由 v = √(2gR) 得速度为 4；a1 = 3, a2 = 1.5；t = 4/3。',
    examinerStandardPhrase: '对滑块在最高点由牛顿第二定律：mg = m v^2 / R；由动能定理：mgR(1 - cosθ) = 1/2 mv^2 - 1/2 mv0^2，联立解得 v = 4 m/s。',
    gradingRule: '物理大题必须写原始定律方程（如 F=ma、动能定理、动量守恒原式），二级结论或合并式直接代入不给过程分，漏单位另扣 1 分。',
    diagnosisType: 'skip_step',
    strictRedline: '必须写原始公式，合并式不给过程分',
  },
  {
    id: 'ded-phy-condition',
    subj: 'phy',
    category: '物理大题 · 公式适用条件',
    title: '未交代公式适用条件（如合外力为零、仅重力做功、研究对象与过程）',
    typicalLoss: '-1 ~ -2 分 / 步',
    studentFlawedPhrase: 'm1 v0 = m1 v1 + m2 v2；mgh = 1/2 mv^2。',
    examinerStandardPhrase: '【系统水平方向不受外力，动量守恒】且规定 v0 方向为正方向：m1 v0 = m1 v1 + m2 v2；【只有重力做功，机械能守恒】：mgh = 1/2 mv^2。',
    gradingRule: '使用动量守恒、机械能守恒、库仑定律或共速临界条件前，必须交代研究对象、过程区间及公式适用条件；缺条件直接按细则扣条件分。',
    diagnosisType: 'missing_condition',
    strictRedline: '未交代公式适用条件（对象/过程/守恒条件）扣条件分',
  },
  {
    id: 'ded-phy-dir-sign',
    subj: 'phy',
    category: '物理大题 · 矢量与临界判断',
    title: '动量守恒缺正方向声明或“恰好不滑落”未写临界等式',
    typicalLoss: '-2 ~ -3 分 / 题',
    studentFlawedPhrase: 'm1 v0 = m1 v1 + m2 v2，代入 -2 得 v2 = 4。',
    examinerStandardPhrase: '规定初速度 v0 方向为正方向，由动量守恒定律得 m1 v0 = -m1 v1 + m2 v2（取碰撞后反弹速率），解得 v2 = 4 m/s。',
    gradingRule: '矢量方程未规定正方向直接写负号或写“+”后把负数往里面塞，阅卷时极易按符号逻辑冲突扣步骤分。',
    diagnosisType: 'missing_condition',
  },
  {
    id: 'ded-phy-mag-geo',
    subj: 'phy',
    category: '物理大题 · 电磁场几何临界',
    title: '带电粒子在磁场中运动未写圆心判定与几何三角关系',
    typicalLoss: '-2 ~ -3 分 / 题',
    studentFlawedPhrase: '画图看出来 r = d / cos30° = 2d/√3，然后代入 Bqv = mv^2/r。',
    examinerStandardPhrase: '粒子垂直入射并从边界射出，由速度偏转角等于圆心角 θ = 60° 及几何关系 r sin60° = d，结合 qvB = m v^2/r 求解。',
    gradingRule: '“看出来”不给几何步骤分！必须写出“弦切角/偏转角与圆心角相等”或具体的直角三角形三角关系等式。',
    diagnosisType: 'skip_step',
  },
  {
    id: 'ded-phy-circuit-energy',
    subj: 'phy',
    category: '物理大题 · 电磁感应能量分配',
    title: '双杆或多电阻电路未按电阻比分配焦耳热',
    typicalLoss: '-3 分 / 题',
    studentFlawedPhrase: '系统总生热 Q = 1/2 m v0^2 - 1/2 (m+M) v^2 = 12 J，所以杆 a 生热 12 J。',
    examinerStandardPhrase: '系统总焦耳热 Q总 = 12 J，因两杆（或杆与定值电阻）串联电流始终相等，故杆 a 产生热量 Qa = [Ra / (Ra + R)] Q总 = 6 J。',
    gradingRule: '能量守恒算出的是整个回路的总焦耳热 Q总，未指明串并联电流关系按电阻分配必丢最后 3 分。',
    diagnosisType: 'format_flaw',
  },
  {
    id: 'ded-chem-balance-cond',
    subj: 'chem',
    category: '化学方程式 · 书写规范红线',
    title: '未配平 / 未写反应条件（高温、加热 △、催化剂、可逆号、↑/↓）',
    typicalLoss: '-2 分 / 空（整空 0 分）',
    studentFlawedPhrase: 'MnO2 + HCl = MnCl2 + Cl2 + H2O；N2 + H2 = NH3。',
    examinerStandardPhrase: 'MnO2 + 4HCl(浓) ==(△)== MnCl2 + Cl2↑ + 2H2O；N2 + 3H2 ⇌(高温高压、催化剂) 2NH3。',
    gradingRule: '高考化学方程式采分实行“配平错一处扣全分，缺反应条件（△/高温/电解/催化剂）或漏浓/稀、↑/↓、可逆号扣 1~2 分”。',
    diagnosisType: 'format_flaw',
    strictRedline: '化学方程式必须配平并注明反应条件与气体/沉淀符号',
  },
  {
    id: 'ded-chem-temp-reason',
    subj: 'chem',
    category: '化工流程 · 速率与转化文字简答',
    title: '笼统答“副反应发生/反应逆移”，未指明具体分解挥发物质',
    typicalLoss: '-2 分 / 空',
    studentFlawedPhrase: '温度过高导致浸出率下降是因为发生副反应（或平衡逆向移动 / 催化剂失活）。',
    examinerStandardPhrase: '温度过高加速 H2O2 受热分解（或盐酸挥发 / 促进 Fe3+ 水解提前生成沉淀覆盖矿石表面），使有效浸出剂浓度降低。',
    gradingRule: '化工流程文字因果空必“点名具体试剂名称 + 具体化学变化 + 对目标离子的最终后果”，背万金油空话给 0 分。',
    diagnosisType: 'missing_condition',
  },
  {
    id: 'ded-chem-wash-test',
    subj: 'chem',
    category: '化工流程 · 沉淀洗涤检验',
    title: '漏写“取最后一次洗涤液”或漏写“静置无现象结论”',
    typicalLoss: '-1 ~ -2 分 / 空',
    studentFlawedPhrase: '加稀硝酸和硝酸银溶液，没有白色沉淀就洗干净了。',
    examinerStandardPhrase: '取少量最后一次洗涤液于试管中，先滴加稀硝酸酸化，再滴加 AgNO3 溶液，若无白色沉淀产生，证明沉淀已洗涤干净。',
    gradingRule: '标准采分四动作：取“最后一次洗涤液”→ 加检测试剂（含酸化排干扰）→ 描述对应现象 → 得出“已洗净”结论。',
    diagnosisType: 'format_flaw',
  },
  {
    id: 'ded-chem-no-impure',
    subj: 'chem',
    category: '化工流程 · 调 pH 试剂选材',
    title: '只写“成本低/调节pH”，漏掉核心“不引入新杂质”',
    typicalLoss: '-2 分 / 空',
    studentFlawedPhrase: '用 CuO 或 MnCO3 调 pH 是因为它能消耗氢离子让铁沉淀，效果比较好。',
    examinerStandardPhrase: '选用原料对应的氧化物/碳酸盐（如 CuO / MnCO3）消耗 H+ 升高溶液 pH 促进杂质水解沉淀，同时不会引入新的金属杂质离子。',
    gradingRule: '工业调 pH 选材必采点就是“消耗 H+ 促使目标杂质水解完全”和“不引入新杂质”两句各占一半分数。',
    diagnosisType: 'missing_condition',
  },
  {
    id: 'ded-chem-titration',
    subj: 'chem',
    category: '化学实验 · 滴定终点与单位',
    title: '滴定终点漏“最后半滴”或“半分钟内不褪色”，晶胞密度漏 10^-30',
    typicalLoss: '-2 ~ -3 分 / 空',
    studentFlawedPhrase: '溶液变成浅红色就是终点；晶胞密度 ρ = 4M / (NA · a^3)。',
    examinerStandardPhrase: '当滴入最后半滴标准液时，溶液由无色变为浅红色且半分钟内不褪色；1 pm = 10^-10 cm，故 ρ = 4M / (NA · a^3 × 10^-30) g/cm^3。',
    gradingRule: '“半分钟内不褪色”是判断达到化学平衡而非局部过量的硬标准；pm 忘换算 cm 直接整空 0 分。',
    diagnosisType: 'format_flaw',
  },
  {
    id: 'ded-bio-gamete',
    subj: 'bio',
    category: '生物遗传 · 遗传图解硬规范',
    title: '遗传图解漏配子（漏写 P / F1 / 配子类型及比例 / 杂交符号）',
    typicalLoss: '-2 ~ -4 分 / 题',
    studentFlawedPhrase: '亲本 AaBb × aabb，后代基因型 AaBb : Aabb : aaBb : aabb = 1:1:1:1，表型 1:1:1:1。',
    examinerStandardPhrase: 'P：AaBb（黄圆）× aabb（绿皱）\n↓\n配子：AB、Ab、aB、ab（1:1:1:1） 与 ab\n↓\nF1 基因型：AaBb : Aabb : aaBb : aabb = 1:1:1:1，表现型及比例：黄圆 : 黄皱 : 绿圆 : 绿皱 = 1:1:1:1。',
    gradingRule: '遗传图解五大采分要素缺一即扣：亲本 P 基因型与表现型、杂交/自交符号（×/⊗）、配子种类及比例、箭头连线、F1 基因型与表现型比例。',
    diagnosisType: 'skip_step',
    strictRedline: '遗传图解漏配子及世代符号直接按步扣图解分',
  },
  {
    id: 'ded-bio-exp-group',
    subj: 'bio',
    category: '生物实验设计 · 对照与无关变量',
    title: '缺“随机均分”、混写观察主观词“看谁长得好/变绿”',
    typicalLoss: '-2 ~ -4 分 / 空',
    studentFlawedPhrase: '找两批幼苗分别放在高温和常温下，两组对比看看哪一组叶子更绿。',
    examinerStandardPhrase: '将长势相同的幼苗随机均分为甲、乙、丙三组，施加等量对应试剂，在相同且适宜的条件下培养一段时间后，测定并比较各组叶片的叶绿素含量。',
    gradingRule: '实验设计必踩四词：“生理状态相同且随机均分”“等量”“相同且适宜条件”“测定可量化因变量指标”。',
    diagnosisType: 'missing_condition',
  },
  {
    id: 'ded-bio-exp-branch',
    subj: 'bio',
    category: '生物实验设计 · 探究 vs 验证预期结果',
    title: '探究性实验只写唯一肯定结论，遗漏否定与无差异分支',
    typicalLoss: '-3 分 / 空',
    studentFlawedPhrase: '预期结果：加激素 A 组叶绿素明显高于不加组，说明该激素有效。',
    examinerStandardPhrase: '① 若丙组叶绿素含量显著高于乙组，则说明激素 A 有缓解作用；② 若丙组与乙组无显著差异（或低于乙组），则说明激素 A 无缓解作用。',
    gradingRule: '看见题干“探究……是否……”一律分分支写“若结果1则结论1；若结果2则结论2”；写死单个结论最多给 1/3 分。',
    diagnosisType: 'missing_condition',
  },
  {
    id: 'ded-bio-c3-chain',
    subj: 'bio',
    category: '生物代谢 · 光合突变因果断链',
    title: '骤变问题只答单边变化（如只写光反应减少，漏写另一侧仍在继续）',
    typicalLoss: '-2 分 / 空',
    studentFlawedPhrase: '突然遮光，光反应停止没有 ATP，所以 C3 含量升高。',
    examinerStandardPhrase: '突然遮光使光反应产生的 ATP 和 NADPH 减少，导致 C3 的还原减慢（消耗减少），而短时间内 CO2 固定仍在继续进行（来源不变），故 C3 含量升高。',
    gradingRule: '物质含量瞬时涨落采分规则 = “去路变化（来路/还原减慢）”+ “另一路短时仍继续进行”双句缺一必扣半！',
    diagnosisType: 'skip_step',
  },
  {
    id: 'ded-bio-hormone',
    subj: 'bio',
    category: '生物稳态 · 核心器官与细胞主体错配',
    title: '写“垂体合成抗利尿激素”“记忆细胞直接分泌抗体”“大脑直接分泌递质调节渗透压”',
    typicalLoss: '-2 ~ -3 分 / 空',
    studentFlawedPhrase: '垂体分泌抗利尿激素；二次免疫记忆 B 细胞迅速分泌大量抗体。',
    examinerStandardPhrase: '下丘脑合成分泌、垂体释放抗利尿激素作用于肾小管和集合管；二次免疫中记忆 B 细胞迅速增殖分化形成浆细胞，由浆细胞产生大量抗体。',
    gradingRule: '生物学专有名词与生理主体极度严谨，激素合成/释放器官及免疫分泌主体出错属于零容忍科学性硬伤。',
    diagnosisType: 'format_flaw',
  },
  {
    id: 'ded-math-domain',
    subj: 'math',
    category: '数学解答 · 导数与解三角形严密性',
    title: '导数忘声明定义域、直接用洛必达、解三角形未判 sin A > 0 就约分',
    typicalLoss: '-2 ~ -4 分 / 题',
    studentFlawedPhrase: 'a <= (e^x - 1)/x，由洛必达法则极限为 1；sin B sin A = √3 sin A cos B ⇒ tan B = √3。',
    examinerStandardPhrase: '先注明函数定义域 (0,+∞)；禁止在高考大题用洛必达法则直接替代导数单调性证明（应用必要性探路+构造导数论证）；因 A∈(0,π) 得 sin A > 0 约去得 tan B = √3。',
    gradingRule: '全国/四川高考阅卷不承认超越初等微积分的高等技巧“洛必达”作为直接得分步，且忽略定义域与非零约束直接扣步骤分。',
    diagnosisType: 'missing_condition',
  },
  {
    id: 'ded-math-line-seq',
    subj: 'math',
    category: '数学解答 · 解析与数列细节漏点',
    title: '设 y=kx+b 忘验斜率不存在、Sn 作差忘验 n=1、均值未查等号取不到',
    typicalLoss: '-2 ~ -3 分 / 题',
    studentFlawedPhrase: '设 y=k(x-1)；2an = 3an - 3a_{n-1} ⇒ q=3；3t + 1/t >= 2√3。',
    examinerStandardPhrase: '优先设 x = my + 1 免分情况；先算 n=1 时 a1，再注明“当 n>=2 时”两式作差；使用基本不等式前校验取等自变量是否在定义域内，若不在须转用单调性！',
    gradingRule: '斜率不存在情况未验证或数列漏写 n=1 单独校验，均直接丢掉 2~3 分过程分；取不到等号的均值属于核心结论逻辑失误。',
    diagnosisType: 'missing_condition',
  },
  {
    id: 'ded-cn-no-text-support',
    subj: 'chinese',
    category: '语文主观 · 论点与文本互证',
    title: '观点无文本支撑（只贴空洞术语标签，未结合原文词句拆解）',
    typicalLoss: '-2 ~ -4 分 / 题',
    studentFlawedPhrase: '①运用了比喻和对比手法；②塑造了人物坚韧不拔的性格；③表达了作者对故乡的思念。',
    examinerStandardPhrase: '①手法+文本：作者将“老槐树”比作“沉默的界碑”，突出时间沧桑感；②人物+细节：从文中“三次回头抚摸门槛”的动作细节，可见其对故土既眷恋又克制的不舍。',
    gradingRule: '语文现代文/古诗文主观题实行“观点术语（1分）+ 原文具体词句/画面分析（1~2分）”绑定给分，观点无文本支撑最多拿 1/3 分。',
    diagnosisType: 'missing_condition',
    strictRedline: '观点必须有原文具体词句或细节作为文本支撑',
  },
  {
    id: 'ded-cn-direct',
    subj: 'chinese',
    category: '语文主观 · 信息/文学/文言采分规则',
    title: '文言直译照抄原字、未逐字落实实词及补全省略主语',
    typicalLoss: '-2 ~ -4 分 / 题',
    studentFlawedPhrase: '文言：所以失此城者，非兵不精 ⇒ 失去城的原因，不是兵不精。',
    examinerStandardPhrase: '（主帅）失去这座城池的原因，并非军队不精良（“所以……者”表原因，“精”译为“精良/精锐”，并补全省略主语）。',
    gradingRule: '文言翻译按“核心实词×2 + 特殊句式/省略主语 + 句意通顺”踩点扣分，照抄原词直接扣该实词分。',
    diagnosisType: 'format_flaw',
  },
  {
    id: 'ded-en-writing',
    subj: 'english',
    category: '英语写作 · 读后续写与语法陷阱',
    title: '干瘪贴心情形容词（very happy/nervous）、语法填空把非谓语写成谓语',
    typicalLoss: '-3 ~ -6 分',
    studentFlawedPhrase: 'He was very nervous. Several studies have been published last year confirm this.',
    examinerStandardPhrase: 'His heart hammering against his ribs, he gripped the mic with sweating palms. Several studies published over the past two years confirm this.',
    gradingRule: '英语读后续写五档与四档分水岭在于“细节动作+感官心理具象描写”及段尾紧扣首句与升华；语法填空若句中已存在独立谓语且无连词，括号动词只能作非谓语！',
    diagnosisType: 'format_flaw',
  },
];

export function getSubjectDeductionRules(subj?: SubjectKey): DeductionPhraseEntry[] {
  if (!subj) return DEDUCTION_PHRASE_LIBRARY;
  return DEDUCTION_PHRASE_LIBRARY.filter((d) => d.subj === subj);
}

export interface ClusteredExamRef {
  id: string;
  subj: SubjectKey;
  source: 'real' | 'drill' | 'municipal';
  sourceLabel: string;
  no: string;
  stem: string;
  type: 'choice' | 'open';
  knowledgeTags: string[];
  attempted: boolean;
  ok?: boolean;
  isFalseMastery?: boolean;
  clusterMethod: GeneClusterMethod;
  similarityPct: number;
  coreModel: string;
}

export interface GeneClusterSummary {
  gene: QuestionGene;
  clusteredItems: ClusteredExamRef[];
  realCount: number;
  drillCount: number;
  municipalCount: number;
  openCount: number;
  attemptedCount: number;
  correctCount: number;
  falseMasteryCount: number;
  masteryRatePct: number | null;
  seedCount: number;
  ruleCount: number;
  vectorCount: number;
}

const CHAPTER_TO_GENE_HINTS: Record<string, string> = {
  phy1: 'gene-phy-plate',
  phy2: 'gene-phy-plate',
  phy3: 'gene-phy-energy-spring',
  phy4: 'gene-phy-energy-spring',
  phy5: 'gene-phy-collide',
  phy6: 'gene-phy-grav',
  phy7: 'gene-phy-energy-spring',
  phy8: 'gene-phy-field-bound',
  phy9: 'gene-phy-elec-exp',
  phy10: 'gene-phy-field-bound',
  phy11: 'gene-phy-em-rod',
  phy12: 'gene-phy-em-rod',
  phy13: 'gene-phy-em-rod',
  phy14: 'gene-phy-energy-spring',
  phy17: 'gene-phy-mech-exp',
  phy18: 'gene-phy-elec-exp',
  phy19: 'gene-phy-mech-exp',
  ch2: 'gene-chem-process',
  ch3: 'gene-chem-solution',
  ch10: 'gene-chem-solution',
  ch11: 'gene-chem-thermo',
  ch12: 'gene-chem-process',
  ch13: 'gene-chem-solution',
  ch14: 'gene-chem-electro',
  ch15: 'gene-chem-crystal',
  ch17: 'gene-chem-exp',
  ch18: 'gene-chem-organic',
  ch19: 'gene-chem-exp',
  ch20: 'gene-chem-crystal',
  ch21: 'gene-chem-organic',
  bi5: 'gene-bio-photo',
  bi6: 'gene-bio-photo',
  bi10: 'gene-bio-genetics',
  bi11: 'gene-bio-homeostasis',
  bi14: 'gene-bio-homeostasis',
  bi15: 'gene-bio-homeostasis',
  bi16: 'gene-bio-exp',
  bi18: 'gene-bio-ecology',
  bi19: 'gene-bio-geneeng',
  bi20: 'gene-bio-geneeng',
  ma1: 'gene-math-deriv-cat',
  ma2: 'gene-math-deriv-ineq',
  ma3: 'gene-math-conic',
  ma4: 'gene-math-triangle',
  ma5: 'gene-math-seq',
  ma6: 'gene-math-solid',
  ma7: 'gene-math-prob',
  ma8: 'gene-math-func',
  ma9: 'gene-math-prob',
  cn1: 'gene-cn-info',
  cn2: 'gene-cn-lit',
  cn3: 'gene-cn-ancient',
  cn4: 'gene-cn-ancient',
  cn5: 'gene-cn-ancient',
  cn6: 'gene-cn-essay',
  cn8: 'gene-cn-essay',
  en1: 'gene-en-reading',
  en2: 'gene-en-reading',
  en4: 'gene-en-gap',
  en5: 'gene-en-gap',
  en8: 'gene-en-writing',
  en9: 'gene-en-writing',
  en10: 'gene-en-writing',
};

// ================= TF-IDF 字符二元组向量聚类引擎 =================

function extractBigramsAndTokens(raw: string): string[] {
  const cleaned = raw
    .toLowerCase()
    .replace(/[\s，。；：、“”‘’（）()[\]【】,.!?;:/\\|+=\-_*^$]+/g, ' ')
    .trim();
  if (!cleaned) return [];
  const tokens: string[] = [];
  const parts = cleaned.split(' ');
  for (const part of parts) {
    if (!part) continue;
    if (part.length >= 2) tokens.push(part);
    for (let i = 0; i < part.length - 1; i++) {
      tokens.push(part.slice(i, i + 2));
    }
  }
  return tokens;
}

interface GeneVectorEntry {
  gene: QuestionGene;
  tfIdf: Map<string, number>;
  norm: number;
}

const GENE_VECTOR_INDEX: GeneVectorEntry[] = (() => {
  const docs = QUESTION_GENES.map((g) => {
    const ms = getGeneMotherStructure(g);
    const text = [
      g.title,
      g.corePattern,
      g.invariantLaw,
      ms.coreModel,
      ms.context,
      ...ms.knowns,
      ...ms.unknowns,
      ...g.triggerKeywords,
      ...g.triggerKeywords, // double-weight triggers
      g.motherStem,
    ].join(' ');
    return { gene: g, tokens: extractBigramsAndTokens(text) };
  });

  const df = new Map<string, number>();
  for (const doc of docs) {
    const uniq = new Set(doc.tokens);
    uniq.forEach((tok) => df.set(tok, (df.get(tok) || 0) + 1));
  }

  const N = docs.length;
  return docs.map((doc) => {
    const tf = new Map<string, number>();
    for (const tok of doc.tokens) {
      tf.set(tok, (tf.get(tok) || 0) + 1);
    }
    const tfIdf = new Map<string, number>();
    let sqSum = 0;
    tf.forEach((cnt, tok) => {
      const idf = Math.log((N + 1) / ((df.get(tok) || 0) + 1)) + 1;
      const w = (1 + Math.log(cnt)) * idf;
      tfIdf.set(tok, w);
      sqSum += w * w;
    });
    return { gene: doc.gene, tfIdf, norm: Math.sqrt(sqSum) || 1 };
  });
})();

function cosineVectorMatch(
  subj: SubjectKey,
  haystack: string,
  chapId?: string
): { geneId: string; similarityPct: number } | null {
  const subjEntries = GENE_VECTOR_INDEX.filter((e) => e.gene.subj === subj);
  if (subjEntries.length === 0) return null;

  const qTokens = extractBigramsAndTokens(haystack);
  const qTf = new Map<string, number>();
  for (const tok of qTokens) {
    qTf.set(tok, (qTf.get(tok) || 0) + 1);
  }
  let qNormSq = 0;
  qTf.forEach((c) => {
    const w = 1 + Math.log(c);
    qNormSq += w * w;
  });
  const qNorm = Math.sqrt(qNormSq) || 1;

  const hintGeneId = chapId ? CHAPTER_TO_GENE_HINTS[chapId] : undefined;

  let bestId = subjEntries[0].gene.id;
  let bestScore = -1;

  for (const entry of subjEntries) {
    let dot = 0;
    qTf.forEach((c, tok) => {
      const gW = entry.tfIdf.get(tok);
      if (gW) {
        dot += (1 + Math.log(c)) * gW;
      }
    });
    let sim = dot / (qNorm * entry.norm);
    if (hintGeneId && entry.gene.id === hintGeneId) {
      sim += 0.08; // Gentle chapter centroid prior
    }
    if (sim > bestScore) {
      bestScore = sim;
      bestId = entry.gene.id;
    }
  }

  // Convert cosine similarity into intuitive 52% ~ 93% match confidence
  const pct = Math.min(93, Math.max(52, Math.round(52 + Math.min(0.6, bestScore) * 68)));
  return { geneId: bestId, similarityPct: pct };
}

export interface GeneMatchOutcome {
  geneId: string;
  method: GeneClusterMethod;
  similarityPct: number;
  coreModel: string;
}

/**
 * 三阶混合归类引擎：
 * 1) 人工种子（MANUAL_GENE_SEEDS）
 * 2) 规则匹配（lessonId / chapId / 触发关键词命中）
 * 3) 向量聚类补齐（TF-IDF 字符二元组余弦相似度）
 */
export function matchItemToGeneWithMeta(
  subj: SubjectKey,
  text: string,
  tags: string[] = [],
  lessonId?: string,
  chapId?: string,
  itemId?: string
): GeneMatchOutcome | null {
  const candidates = QUESTION_GENES.filter((g) => g.subj === subj);
  if (candidates.length === 0) return null;

  // Stage 1: 人工种子精准锚定
  if (itemId && MANUAL_GENE_SEEDS[itemId]) {
    const seedId = MANUAL_GENE_SEEDS[itemId];
    const seedGene = QUESTION_GENE_MAP[seedId];
    if (seedGene && seedGene.subj === subj) {
      return {
        geneId: seedGene.id,
        method: 'manual_seed',
        similarityPct: 99,
        coreModel: getGeneMotherStructure(seedGene).coreModel,
      };
    }
  }

  // Stage 2: 规则匹配（课程编号 + 章节映射 + 高权重关键词）
  const haystack = `${text} ${tags.join(' ')}`.toLowerCase();
  let bestRuleId: string | null = null;
  let bestRuleScore = 0;

  for (const g of candidates) {
    let score = 0;
    if (lessonId && g.lessonId === lessonId) score += 5;
    if (chapId && g.chapId === chapId) score += 4;
    for (const kw of g.triggerKeywords) {
      if (haystack.includes(kw.toLowerCase())) {
        score += 3;
      }
    }
    const coreWords = getGeneMotherStructure(g).coreModel
      .split(/[+\s/与和模型]+/)
      .filter((w) => w.length >= 2);
    for (const cw of coreWords) {
      if (haystack.includes(cw.toLowerCase())) {
        score += 2;
      }
    }
    if (score > bestRuleScore) {
      bestRuleScore = score;
      bestRuleId = g.id;
    }
  }

  if (bestRuleId && bestRuleScore >= 5) {
    const gene = QUESTION_GENE_MAP[bestRuleId]!;
    return {
      geneId: bestRuleId,
      method: 'rule_match',
      similarityPct: Math.min(96, 74 + bestRuleScore * 2),
      coreModel: getGeneMotherStructure(gene).coreModel,
    };
  }

  // Stage 3: 向量聚类补齐（TF-IDF Cosine Similarity）
  const vecMatch = cosineVectorMatch(subj, haystack, chapId);
  if (vecMatch) {
    const gene = QUESTION_GENE_MAP[vecMatch.geneId] || candidates[0];
    return {
      geneId: gene.id,
      method: 'vector_cluster',
      similarityPct: vecMatch.similarityPct,
      coreModel: getGeneMotherStructure(gene).coreModel,
    };
  }

  const fallback = candidates[0];
  return {
    geneId: fallback.id,
    method: 'vector_cluster',
    similarityPct: 55,
    coreModel: getGeneMotherStructure(fallback).coreModel,
  };
}

export function matchItemToGeneId(
  subj: SubjectKey,
  text: string,
  tags: string[] = [],
  lessonId?: string,
  chapId?: string,
  itemId?: string
): string | null {
  return matchItemToGeneWithMeta(subj, text, tags, lessonId, chapId, itemId)?.geneId ?? null;
}

const GENE_CLUSTER_CACHE = new WeakMap<WorkbenchState, Record<string, GeneClusterSummary>>();
const EMPTY_STATE_SENTINEL = {} as WorkbenchState;

export function clusterItemsToGenes(state?: WorkbenchState): Record<string, GeneClusterSummary> {
  const cacheKey = state || EMPTY_STATE_SENTINEL;
  const cached = GENE_CLUSTER_CACHE.get(cacheKey);
  if (cached) return cached;

  const map: Record<string, GeneClusterSummary> = {};
  for (const g of QUESTION_GENES) {
    map[g.id] = {
      gene: g,
      clusteredItems: [],
      realCount: 0,
      drillCount: 0,
      municipalCount: 0,
      openCount: 0,
      attemptedCount: 0,
      correctCount: 0,
      falseMasteryCount: 0,
      masteryRatePct: null,
      seedCount: 0,
      ruleCount: 0,
      vectorCount: 0,
    };
  }

  const telemetry = state?.telemetry || {};

  const recordRef = (geneId: string | null, ref: ClusteredExamRef) => {
    if (!geneId || !map[geneId]) return;
    const summary = map[geneId];
    summary.clusteredItems.push(ref);
    if (ref.source === 'real') summary.realCount += 1;
    else if (ref.source === 'drill') summary.drillCount += 1;
    else summary.municipalCount += 1;
    if (ref.clusterMethod === 'manual_seed') summary.seedCount += 1;
    else if (ref.clusterMethod === 'rule_match') summary.ruleCount += 1;
    else summary.vectorCount += 1;
    if (ref.type === 'open') summary.openCount += 1;
    if (ref.attempted) {
      summary.attemptedCount += 1;
      if (ref.ok) summary.correctCount += 1;
      if (ref.isFalseMastery) summary.falseMasteryCount += 1;
    }
  };

  // 1. Real exams (static + injected)
  const mergedReal = mergeRealExamsWithInjected(REAL_EXAMS, state?.injectedExams);
  for (const [paperKey, paper] of Object.entries(mergedReal)) {
    for (const item of paper.items) {
      const match = matchItemToGeneWithMeta(
        item.subj,
        `${item.no} ${item.q} ${item.why} ${item.a}`,
        item.knowledgeTags || [],
        item.lesson,
        item.chapId,
        item.id
      );
      const ans = state?.real?.[item.id];
      const tel = telemetry[`real:${item.id}`] || telemetry[item.id];
      let attempted = false;
      let ok: boolean | undefined;
      if (typeof ans === 'number') {
        attempted = true;
        if (item.type !== 'open' && typeof item.a === 'number') {
          ok = ans === item.a;
        } else if (item.type === 'open') {
          ok = ans >= 1;
        }
      } else if (Array.isArray(ans) && item.type !== 'open') {
        attempted = ans.length > 0;
        const std = Array.isArray(item.a) ? item.a : [];
        ok = ans.length === std.length && ans.every((v) => std.includes(v));
      }
      const isFalseMastery =
        Boolean(attempted && ok && tel && ((tel.hesitationCount || 0) >= 2 || (tel.answerSwitches || 0) >= 1 || tel.confidence === 'guess'));

      recordRef(match?.geneId || null, {
        id: item.id,
        subj: item.subj,
        source: 'real',
        sourceLabel: `${paper.year} ${paper.title}`,
        no: item.no || paperKey,
        stem: item.q,
        type: item.type === 'open' ? 'open' : 'choice',
        knowledgeTags: item.knowledgeTags || [],
        attempted,
        ok,
        isFalseMastery,
        clusterMethod: match?.method || 'vector_cluster',
        similarityPct: match?.similarityPct || 60,
        coreModel: match?.coreModel || '',
      });
    }
  }

  // 2. Sichuan Drills
  for (const d of SICHUAN_DRILLS) {
    const chap = ALL_CHAPTERS.find((c) => c.id === d.chapId);
    const match = matchItemToGeneWithMeta(
      d.subj,
      `${d.tag} ${d.q} ${d.why}`,
      chap ? [chap.name, d.tag] : [d.tag],
      d.lessonId,
      d.chapId,
      d.id
    );
    const rec = state?.drill?.[d.id];
    const tel = telemetry[`drill:${d.id}`] || telemetry[d.id];
    const attempted = Boolean(rec);
    const ok = rec ? rec.ok : undefined;
    const isFalseMastery =
      Boolean(attempted && ok && tel && ((tel.hesitationCount || 0) >= 2 || (tel.answerSwitches || 0) >= 1 || tel.confidence === 'guess'));

    recordRef(match?.geneId || null, {
      id: d.id,
      subj: d.subj,
      source: 'drill',
      sourceLabel: `川卷母题 · ${d.tag}`,
      no: d.tag || '精选',
      stem: d.q,
      type: 'choice',
      knowledgeTags: chap ? [d.tag, chap.name] : [d.tag],
      attempted,
      ok,
      isFalseMastery,
      clusterMethod: match?.method || 'vector_cluster',
      similarityPct: match?.similarityPct || 60,
      coreModel: match?.coreModel || '',
    });
  }

  // 3. Municipal Mocks
  for (const paper of Object.values(MUNICIPAL_MOCKS)) {
    for (const item of paper.items) {
      const match = matchItemToGeneWithMeta(
        item.subj,
        `${item.no} ${item.q} ${item.why} ${item.a}`,
        item.knowledgeTags || [],
        item.lesson,
        item.chapId,
        item.id
      );
      const ans = state?.real?.[item.id];
      const tel = telemetry[`municipal:${item.id}`] || telemetry[`real:${item.id}`] || telemetry[item.id];
      let attempted = false;
      let ok: boolean | undefined;
      if (typeof ans === 'number') {
        attempted = true;
        if (item.type !== 'open' && typeof item.a === 'number') ok = ans === item.a;
        else if (item.type === 'open') ok = ans >= 1;
      } else if (Array.isArray(ans) && item.type !== 'open') {
        attempted = ans.length > 0;
        const std = Array.isArray(item.a) ? item.a : [];
        ok = ans.length === std.length && ans.every((v) => std.includes(v));
      }
      const isFalseMastery =
        Boolean(attempted && ok && tel && ((tel.hesitationCount || 0) >= 2 || (tel.answerSwitches || 0) >= 1 || tel.confidence === 'guess'));

      recordRef(match?.geneId || null, {
        id: item.id,
        subj: item.subj,
        source: 'municipal',
        sourceLabel: `${item.mockYear} ${item.city}${item.round}`,
        no: item.no,
        stem: item.q,
        type: item.type === 'open' ? 'open' : 'choice',
        knowledgeTags: item.knowledgeTags || [],
        attempted,
        ok,
        isFalseMastery,
        clusterMethod: match?.method || 'vector_cluster',
        similarityPct: match?.similarityPct || 60,
        coreModel: match?.coreModel || '',
      });
    }
  }

  for (const sum of Object.values(map)) {
    sum.masteryRatePct =
      sum.attemptedCount > 0
        ? Math.round(((sum.correctCount - sum.falseMasteryCount * 0.4) / sum.attemptedCount) * 100)
        : null;
    if (sum.masteryRatePct !== null) {
      sum.masteryRatePct = Math.max(0, Math.min(100, sum.masteryRatePct));
    }
  }

  GENE_CLUSTER_CACHE.set(cacheKey, map);
  return map;
}

const MATCHED_GENE_META_CACHE = new Map<
  string,
  { gene: QuestionGene; method: GeneClusterMethod; similarityPct: number; coreModel: string } | null
>();

/**
 * Helper to look up matched gene + 3-stage provenance for a RealExamItem or drill
 */
export function findMatchedGeneWithMeta(
  item: Pick<RealExamItem, 'id' | 'subj' | 'no' | 'q' | 'why' | 'a' | 'knowledgeTags' | 'lesson' | 'chapId'>
): { gene: QuestionGene; method: GeneClusterMethod; similarityPct: number; coreModel: string } | undefined {
  const cacheKey = item.id ? `${item.subj}:${item.id}` : '';
  if (cacheKey && MATCHED_GENE_META_CACHE.has(cacheKey)) {
    return MATCHED_GENE_META_CACHE.get(cacheKey) || undefined;
  }
  const match = matchItemToGeneWithMeta(
    item.subj,
    `${item.no} ${item.q} ${item.why} ${item.a}`,
    item.knowledgeTags || [],
    item.lesson,
    item.chapId,
    item.id
  );
  if (!match) {
    if (cacheKey) MATCHED_GENE_META_CACHE.set(cacheKey, null);
    return undefined;
  }
  const gene = QUESTION_GENE_MAP[match.geneId];
  if (!gene) {
    if (cacheKey) MATCHED_GENE_META_CACHE.set(cacheKey, null);
    return undefined;
  }
  const res = {
    gene,
    method: match.method,
    similarityPct: match.similarityPct,
    coreModel: match.coreModel,
  };
  if (cacheKey) MATCHED_GENE_META_CACHE.set(cacheKey, res);
  return res;
}

/**
 * Helper to look up matched gene for a RealExamItem
 */
export function findMatchedGeneForItem(item: RealExamItem): QuestionGene | undefined {
  return findMatchedGeneWithMeta(item)?.gene;
}
