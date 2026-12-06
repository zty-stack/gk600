import {
  ALL_CHAPTERS,
  CROSS_LINKS,
  REAL_EXAMS,
  clamp,
  mergeRealExamsWithInjected,
} from './curriculum';
import { QUESTION_GENES } from './questionGenes';
import {
  FirstPrincipleId,
  FirstPrincipleModel,
  WorkbenchState,
} from '../types/workbench';

export const FIRST_PRINCIPLES: FirstPrincipleModel[] = [
  {
    id: 'conservation',
    orderNo: '01',
    title: '守恒律与系统不变量',
    subtitle: '忽略中间复杂路径细节，只盯「初态边界 = 末态边界 + 净通量」',
    universalAxiomFormula: '∑Q_初 + ∑Q_输入 = ∑Q_末 + ∑Q_输出 （路径无关，唯边界定）',
    axiomaticEssence:
      '当过程非恒力、中间反应多步、或代数消参繁琐时，直接锁定「不随过程改变的守恒量」跨越所有黑箱步骤，一步列式定终局。',
    compressionNote:
      '用一个「初末态系统边界算账法」覆盖力学碰撞、电磁感应电荷量、水溶液质子守恒、化工物料电子平衡与生态能量收支。',
    crossLinkIds: ['cl-phy-chem-conservation', 'cl-chem-math-balance'],
    subjectNodes: [
      {
        subj: 'phy',
        domainTitle: '动量 / 能量 / 电荷量守恒',
        canonicalEquation: 'm1 v1 + m2 v2 = (m1+m2)v共； q = ΔΦ / R总',
        variableMapping: '系统内力抵消 -> Δp = 0；电磁感应变加速时间积分 -> ∑B L v Δt = B ΔS = ΔΦ',
        commonExamTrap: '忘写碰撞/滑块临界「系统合外力为零」或漏掉双杆/定值电阻总 R总 分配热量。',
        linkedLessonIds: ['p4', 'p5', 'phy11'],
        linkedGeneIds: ['gene-phy-plate', 'gene-phy-collide', 'gene-phy-em-rod'],
        linkedChapIds: ['phy4', 'phy5', 'phy10'],
      },
      {
        subj: 'math',
        domainTitle: '齐次消参 / 几何定值 / 向量不变量',
        canonicalEquation: 'OA·OB = k（定值）； S_n+1 - S_n 伸缩相消',
        variableMapping: '斜率乘积 k1 k2 = e^2 - 1 为圆锥曲线不变量；数列累和首尾相消忽略中间项',
        commonExamTrap: '未验算直线斜率不存在或 Δ > 0 前提，误把局部特例当全定义域定值。',
        linkedLessonIds: ['ma6', 'ma8', 'ma12'],
        linkedGeneIds: ['gene-math-conic'],
        linkedChapIds: ['m6', 'm8'],
      },
      {
        subj: 'chem',
        domainTitle: '电荷 / 物料 / 质子 / 电子得失守恒',
        canonicalEquation: '∑z_阳 c(阳) = ∑z_阴 c(阴)； n_失(e-) = n_得(e-)',
        variableMapping: '中间不管分几步加酸加碱或多次氧化还原，溶液始终电中性且原子/电子数只看起始投入与最终产物',
        commonExamTrap: '三大守恒漏掉离子电荷系数（如 2 c(SO4^2-)）或质子守恒漏掉水电离的 OH-。',
        linkedLessonIds: ['c1', 'ch2', 'ch10', 'ch22'],
        linkedGeneIds: ['gene-chem-solution', 'gene-chem-electro', 'gene-chem-process'],
        linkedChapIds: ['c1', 'c7'],
      },
      {
        subj: 'bio',
        domainTitle: '同位素示踪守恒 & 能量流动收支账',
        canonicalEquation: '同化量 = 呼吸散失 + 用于生长发育繁殖（去向闭合）',
        variableMapping: '元素原子标记（18O / 14C / 32P）沿代谢链唯一流向；营养级能量总账永不凭空增殖',
        commonExamTrap: '把「摄入量」错当成「同化量」（忘减粪便量），或漏计未利用/分解者流向。',
        linkedLessonIds: ['b2', 'b3', 'bi14', 'bi21'],
        linkedGeneIds: ['gene-bio-ecology', 'gene-bio-photo'],
        linkedChapIds: ['b3', 'b6'],
      },
    ],
    transferDrill: {
      id: 'drill-fp-conservation',
      fromSubj: 'phy',
      toSubj: 'chem',
      prompt:
        '物理中单棒切割磁感线做变加速运动，求流过电阻 R 的总电荷量用 q = ΔΦ/R总 而不用积分速度。下列哪项化学计算采用了完全同构的「跳过中间多步过程、唯初末电子/元素边界算账」第一性原理？',
      isomorphismHint: '找“无需知道中间分步转化比例，只用初态投入与末态产物的电子差或电荷代数和”的方法。',
      options: [
        'Fe 和 FeO 混合物溶于足量稀 HNO3 生成 NO，再加 NaOH 至刚好沉淀完全，求消耗 NaOH 的量直接等于硝酸化后 NO3-（除气体外）结合的阳离子电荷总量',
        '用三段式分别设 x, y 列出两步反应各自的平衡常数 K1, K2 并联立求根',
        '测定反应第 10s 到第 20s 的平均速率判断活化能大小',
        '根据元素第一电离能比较 N 和 O 的核外电子排布半满稳定性',
      ],
      correctIdx: 0,
      explanation:
        '完全同构！正如电磁感应中 q = ΔΦ/R总 绕开变加速积分，铁及其氧化物经硝酸氧化后再与 NaOH 完全沉淀为 Fe(OH)3，最终溶液溶质仅为 NaNO3：用最终电荷与原子边界守恒直接算出 n(Na+) = n(剩余 NO3-)，彻底跳过 Fe/FeO 各自比例中间黑箱。',
    },
  },
  {
    id: 'extremum',
    orderNo: '02',
    title: '极值与临界相切原理',
    subtitle: '一切系统最值，必诞生于「切线平行 / 速度相等 / 边界不可再让」处',
    universalAxiomFormula: "f'(x0) = 0  ⟺  v共(相对为零)  ⟺  Δ = 0 (判别式临界相切)",
    axiomaticEssence:
      '无论力学追及分离、带电粒子圆弧边界、函数含参单调极值还是光合/酶活性饱和点，极值的本质永远是“增量方向反转的驻点”或“约束边界相切点”。',
    compressionNote:
      '把“导数找驻点 + 二次函数/圆锥曲线判别式 Δ=0 + 物理共速与内/外切临界 + 化学滴定突跃拐点”打包为同一套几何直觉。',
    crossLinkIds: ['cl-phy-math-deriv', 'cl-phy-math-extremum'],
    subjectNodes: [
      {
        subj: 'phy',
        domainTitle: '共速极值 / 磁偏转相切临界 / 电源最大输出功率',
        canonicalEquation: 'v_1 = v_2 (间距极值)； r = d/(1+sinθ)； P_out,max = E^2/(4r) (R=r)',
        variableMapping: '相对速度 v相 = d(Δx)/dt = 0 即距离极值；外电路电源输出功率函数对 R 求导零点恰在 R = r',
        commonExamTrap: '只算 R = r 极大值却忘了给定变阻器最大值 Rmax < r（边界单调端值才是真极值）。',
        linkedLessonIds: ['p1', 'p2', 'phy9', 'phy10'],
        linkedGeneIds: ['gene-phy-plate', 'gene-phy-field-bound'],
        linkedChapIds: ['phy1', 'phy8', 'phy9'],
      },
      {
        subj: 'math',
        domainTitle: '导数隐零点 / 均值不等式 / 同构放缩临界',
        canonicalEquation: "f'(x0) = 0;  a + b >= 2√(ab) (a=b);  e^x >= x + 1 (x=0相切)",
        variableMapping: '切线与目标直线平行时点到直线距离取最值；x e^x 型构造函数单调区间边界取极值',
        commonExamTrap: '用基本不等式连续放缩时两次等号成立条件互相矛盾，或导数漏讨论区间端点。',
        linkedLessonIds: ['ma1', 'ma3', 'ma11'],
        linkedGeneIds: ['gene-math-deriv-cat', 'gene-math-deriv-ineq'],
        linkedChapIds: ['m1', 'm10'],
      },
      {
        subj: 'chem',
        domainTitle: '最高点转化率 / 等化学计量比最优投料 / 滴定突变点',
        canonicalEquation: 'n(A) : n(B) = a : b 时总产率/温度达极值； dpH/dV 最大处为化学计量点',
        variableMapping: '图像拐点与切线斜率绝对值最大点（滴定突跃中心）对应 1:1 完全反应或缓冲最强处 pH = pKa',
        commonExamTrap: '分不清“单个反应物转化率最大”与“产物总百分含量最大”对投料比的不同方向影响。',
        linkedLessonIds: ['c4', 'ch11', 'ch20'],
        linkedGeneIds: ['gene-chem-thermo', 'gene-chem-solution'],
        linkedChapIds: ['c6', 'c7'],
      },
      {
        subj: 'bio',
        domainTitle: '光补偿点 / 光饱和点 / 种群 K/2 最适采收率',
        canonicalEquation: 'dN/dt = rN(1 - N/K) 在 N = K/2 取最大增长速率 rK/4',
        variableMapping: '光合曲线纵坐标极值（最大净光合）与导数零点（不再随光照升高而增大的饱和拐点）',
        commonExamTrap: '把黑暗中测得的「呼吸速率」在有光饱和点计算中直接忽略或重复加减。',
        linkedLessonIds: ['b1', 'bi4', 'bi14'],
        linkedGeneIds: ['gene-bio-photo', 'gene-bio-ecology'],
        linkedChapIds: ['b2', 'b6'],
      },
    ],
    transferDrill: {
      id: 'drill-fp-extremum',
      fromSubj: 'math',
      toSubj: 'phy',
      prompt:
        '数学中求曲线 y = e^x 到直线 y = x + 1 之外某平行直线的最短距离，是平移直线找切线斜率相等点 (f\'(x)=k)。在物理运动学或恒定电流中，下列哪项极值逻辑与之一脉相承？',
      isomorphismHint: '寻找“两物体变化率（切线斜率）相等的瞬间，二者间距/差值函数恰达极值”的情境。',
      options: [
        'v-t 图像中甲加速追乙，当甲乙瞬时速度相等 (Δv = d(Δx)/dt = 0) 时，两者距离恰达最大值或最小值',
        '物体匀速直线运动时，位移与时间成正比',
        '闭合电路断路时，路端电压等于电源电动势',
        '理想变压器副线圈匝数越少，输出电压越低',
      ],
      correctIdx: 0,
      explanation:
        '精确同构！距离 Δx(t) 的一阶导数恰是相对速度 Δv(t) = v甲(t) - v乙(t)。令 Δv = 0 即对应数学上曲线与目标直线切线平行、差函数导数为零的极大/极小距离拐点！',
    },
  },
  {
    id: 'rate',
    orderNo: '03',
    title: '变化率与微元累积原理',
    subtitle: '「斜率就是物理量本身，面积就是累积总效果」',
    universalAxiomFormula: 'y = dX / dt （瞬时斜率）   ⟺   ΔX = ∑ y(t)·Δt （图像围成面积）',
    axiomaticEssence:
      '图像题和过程分析题不再靠背口诀“面积代表什么”。只要看懂纵横坐标乘积 y·x 与比值 y/x 的量纲意义，所有曲线题、电磁微元、化学速率、生理增长瞬间贯通。',
    compressionNote:
      '一套微积分坐标翻译引擎打通物理 12 种图像面积/斜率、数学切线积分面积、化学速率-时间曲线与生物种群 S 型增长切线。',
    crossLinkIds: ['cl-phy-math-integral', 'cl-chem-bio-kinetics'],
    subjectNodes: [
      {
        subj: 'phy',
        domainTitle: '运动学 / 变力做功 / 电磁感应感生电动势微元',
        canonicalEquation: 'a = dv/dt； W = ∫F dx (F-x面积)； E = ΔΦ/Δt = B L v',
        variableMapping: 'F-x 面积即功，F-t 面积即冲量，B-t 斜率即感生电动势，E-x 斜率即电场力相反数',
        commonExamTrap: '把非线性变力/非线性 B-t 曲线强行按均值 (F1+F2)/2 处理，或漏看纵轴截距非零。',
        linkedLessonIds: ['p1', 'p3', 'p4', 'phy11'],
        linkedGeneIds: ['gene-phy-em-rod', 'gene-phy-energy-spring'],
        linkedChapIds: ['phy1', 'phy4', 'phy10'],
      },
      {
        subj: 'math',
        domainTitle: '函数瞬时变化率、割线斜率与阶梯累加放缩',
        canonicalEquation: 'f\'(x) = lim (Δy/Δx);  ∑_{k=1}^n (1/k^2) < ∫ 微元曲边面积上界',
        variableMapping: '数列通项放缩常把离散柱状面积转化为连续光滑函数积分面积或裂项差分',
        commonExamTrap: '用切线割线不等式放缩时未检验函数凹凸性（二阶导符号）。',
        linkedLessonIds: ['ma3', 'ma6', 'ma11'],
        linkedGeneIds: ['gene-math-deriv-cat', 'gene-math-deriv-ineq'],
        linkedChapIds: ['m6', 'm10'],
      },
      {
        subj: 'chem',
        domainTitle: '反应速率瞬时斜率与有效碰撞活化能',
        canonicalEquation: 'v(A) = |dc(A)/dt|； ln k = ln A - Ea/(RT)',
        variableMapping: 'c-t 曲线任意时刻切线斜率绝对值才是该瞬时速率；温度升高同时抬高活化分子百分数与总速率常数 k',
        commonExamTrap: '在 c-t 图像里拿 0~t 的平均速率割线斜率冒充 t 时刻瞬时速率斜率。',
        linkedLessonIds: ['c3', 'ch11'],
        linkedGeneIds: ['gene-chem-thermo'],
        linkedChapIds: ['c6'],
      },
      {
        subj: 'bio',
        domainTitle: '光合呼吸速率叠加与种群增长速率曲线',
        canonicalEquation: 'v净光合 = v真光合 - v呼吸； 增长速率 = dN/dt ≠ 增长率 (dN/Ndt)',
        variableMapping: '密闭容器 O2/CO2 曲线切线斜率代表当前净光合速率；斜率为零处即光/CO2补偿点',
        commonExamTrap: '在考查「种群增长率」与「种群增长速率」时混淆分母是否除以当前种群数 N。',
        linkedLessonIds: ['b1', 'bi14', 'bi21'],
        linkedGeneIds: ['gene-bio-photo', 'gene-bio-ecology'],
        linkedChapIds: ['b2', 'b6'],
      },
    ],
    transferDrill: {
      id: 'drill-fp-rate',
      fromSubj: 'bio',
      toSubj: 'chem',
      prompt:
        '生物中密闭小室内测量植物 CO2 变化量时，CO2 浓度-时间曲线切线斜率为 0 的点代表「总光合速率 = 呼吸速率」。在下列化学/物理情境中，哪个曲线「切线斜率为 0」具有完全同构的「正反速率相等」本质？',
      isomorphismHint: '寻找“正向生成速率与逆向消耗速率互相对消，使净变化率 dX/dt = 0 的稳态点”。',
      options: [
        '可逆反应恒温密闭容器中各组分含量随时间变化曲线进入水平平台期（v正 = v逆 ≠ 0）',
        '理想气体等温膨胀过程 p-V 双曲线上任意一点',
        '单摆摆球经过最低点时的速度时间点',
        '金属丝电阻随温度线性升高图像上的起点',
      ],
      correctIdx: 0,
      explanation:
        '高度同构！生物中净光合 = 真光合 - 呼吸 = 0 时容器 CO2 斜率为 0；化学中反应净速率 = v正 - v逆 = 0 时曲线斜率进入水平平台期，系统宏观静止而微观正逆仍在等速进行！',
    },
  },
  {
    id: 'equilibrium',
    orderNo: '04',
    title: '动态平衡与负反馈拮抗原理',
    subtitle: '系统抵抗外部扰动，永远向「削弱改变量」的方向自动建立新稳态',
    universalAxiomFormula: '扰动 ΔX_外 → 引发反向响应 ΔX_反 （|ΔX_反| < |ΔX_外|，只能削弱不能完全抵消）',
    axiomaticEssence:
      '楞次定律的“来拒去留”、化学勒夏特列原理的“减弱不抵消”、以及人体体温血糖的“负反馈拮抗调节”，全都是同一条宇宙级稳定性反馈算法。',
    compressionNote:
      '彻底告别死记“升温怎么移、加磁通量怎么摆、激素高了抑制谁”——全由「反向削弱、减弱但不完全抵消」一理推演！',
    crossLinkIds: ['cl-phy-chem-lenz', 'cl-chem-bio-feedback'],
    subjectNodes: [
      {
        subj: 'phy',
        domainTitle: '楞次定律 / 力电静平衡 / 电容器充放电终态',
        canonicalEquation: 'B感 阻碍 ΔΦ变化； ∑F = 0； I_C → 0 (U_C = U_并)',
        variableMapping: '磁通量增大时线圈要么缩小面积要么远离磁铁要么生反向磁场——本质都是阻止 ΔΦ 增加，但挡不住',
        commonExamTrap: '把“阻碍”理解成“完全阻止/反向”，或 RC 含容电路未识别出电容支路在稳态下相当于断路。',
        linkedLessonIds: ['phy8', 'phy9', 'phy11'],
        linkedGeneIds: ['gene-phy-em-rod'],
        linkedChapIds: ['phy8', 'phy10'],
      },
      {
        subj: 'math',
        domainTitle: '数列不动点与函数迭代渐近收敛',
        canonicalEquation: 'a_{n+1} = f(a_n) → x* = f(x*)； |f\'(x*)| < 1 (扰动阻尼收敛)',
        variableMapping: '当迭代函数斜率绝对值小于 1 时，无论初值偏离多少，经多轮反馈迭代都会收缩至不动点平衡位',
        commonExamTrap: '求递推极限时未验证有界单调性就直接令 a_{n+1} = a_n。',
        linkedLessonIds: ['ma2', 'ma6'],
        linkedGeneIds: ['gene-math-deriv-ineq'],
        linkedChapIds: ['m3', 'm6'],
      },
      {
        subj: 'chem',
        domainTitle: '勒夏特列平衡移动与分布系数 δ(pH) 耦合稳态',
        canonicalEquation: 'Q < K 正移 / Q > K 逆移； H2A ⇌ H+ + HA- ⇌ 2H+ + A^2-',
        variableMapping: '增大某反应物浓度虽使平衡正移消耗一部分，但新平衡时该物质浓度仍比加料前高（减弱不完全抵消）',
        commonExamTrap: '恒容充入惰性气体误以为压强大了平衡移动（实际各浓度不变 Q=K，不移动！）。',
        linkedLessonIds: ['c4', 'ch10', 'ch20'],
        linkedGeneIds: ['gene-chem-thermo', 'gene-chem-solution'],
        linkedChapIds: ['c6', 'c7'],
      },
      {
        subj: 'bio',
        domainTitle: '内环境稳态、神经-体液负反馈与生态抵抗力',
        canonicalEquation: '刺激 ↑ → 下丘脑/垂体 → 靶激素 ↑ → (负反馈抑制) 上游 ↓',
        variableMapping: '甲状腺激素、血糖、渗透压及群落演替均遵循“偏离越大→反向修正越强→围绕阈值微幅振荡”机制',
        commonExamTrap: '分娩、排尿或血液凝固属于「正反馈」（越偏离越加强），考题常混入负反馈选项作坑。',
        linkedLessonIds: ['b3', 'bi11', 'bi12', 'bi13'],
        linkedGeneIds: ['gene-bio-homeostasis'],
        linkedChapIds: ['b5', 'b6'],
      },
    ],
    transferDrill: {
      id: 'drill-fp-equilibrium',
      fromSubj: 'chem',
      toSubj: 'phy',
      prompt:
        '化学中向平衡体系 N2 + 3H2 ⇌ 2NH3 恒温恒容多充入 N2，平衡向右移动消耗了部分 N2，但最终新平衡中 c(N2) 仍高于原平衡（「只削弱，不抵消」）。这一法则与物理中的哪条核心规律完全同构？',
      isomorphismHint: '注意「反应后物理量改变方向与引发它的外部增量仍一致，不会被完全反杀」。',
      options: [
        '楞次定律：磁铁加速插入线圈时感应电流产生排斥磁力阻碍插入，但磁铁仍继续插进去使磁通量净增加（只是增得更慢）',
        '牛顿第一定律：物体不受力时永远保持匀速直线运动状态',
        '库仑定律：真空中两点电荷作用力与距离平方成反比',
        '光电效应：入射光频率低于截止频率时无论光照多久都不发射光电子',
      ],
      correctIdx: 0,
      explanation:
        '完美同构！勒夏特列原理和楞次定律在本质上都是热力学/电磁学中「自然系统的负反馈阻尼原则」：感应磁场能阻碍磁通量变大，但永远不会强到让磁通量反过来变小；就像平衡正移只能吃掉一部分新充入的 N2，绝对吃不完。',
    },
  },
  {
    id: 'projection',
    orderNo: '05',
    title: '正交拆解、基底投影与乘法独立原理',
    subtitle: '把耦合高维难题沿「正交/独立轴」拆成 2 个互不干扰的一维傻瓜题',
    universalAxiomFormula: 'State(x, y, z) = State_x ⊗ State_y ⊗ State_z   ⟺   F_合 · n_⊥ = 0',
    axiomaticEssence:
      '面对曲线运动、斜抛与复合场、空间立体坐标、生物多对基因自由组合时，硬算三维/多性状必死；沿独立正交方向或独立等位基因拆开，分而治之再回乘，计算量直降 80%。',
    compressionNote:
      '用一个「独立轴拆分器」统摄物理运动分解/配速法、数学平面基底与空间向量、化学晶胞分数坐标投影和生物自由组合分支法。',
    crossLinkIds: ['cl-phy-math-vector', 'cl-bio-math-prob'],
    subjectNodes: [
      {
        subj: 'phy',
        domainTitle: '平抛/复合场正交分解 & 配速法拆分电磁螺旋',
        canonicalEquation: 'a_x = F_x/m, a_y = F_y/m (等时独立);  v = v_匀直 + v_匀速圆周',
        variableMapping: '复杂曲线或摆线运动拆为「匀速漂移基底 + 匀速圆周旋转基底」，完全消除耦合微分方程',
        commonExamTrap: '在正交分解中误把重力沿斜面与垂直斜面的投影 sin/cos 弄反，或动量守恒只在水平方向成立却列成总动量守恒。',
        linkedLessonIds: ['p3', 'phy8', 'phy10'],
        linkedGeneIds: ['gene-phy-field-bound'],
        linkedChapIds: ['phy2', 'phy3', 'phy9'],
      },
      {
        subj: 'math',
        domainTitle: '平面向量基底分解、空间建系与对称同构',
        canonicalEquation: 'OP = λ a + μ b;  cosθ = |n1·n2| / (|n1||n2|)',
        variableMapping: '几何夹角、共线三点、空间线面角全用正交基底坐标投影化成加减乘除代数算术',
        commonExamTrap: '求二面角余弦时只算了法向量点乘，未观察图形钝锐角而丢负号或加错绝对值。',
        linkedLessonIds: ['ma5', 'ma7', 'ma13'],
        linkedGeneIds: ['gene-math-triangle'],
        linkedChapIds: ['m5', 'm7'],
      },
      {
        subj: 'chem',
        domainTitle: '晶胞投影正交坐标 & 氧化还原半反应拆分',
        canonicalEquation: '原电池总反应 = 负极氧化半反应 ⊕ 正极还原半反应； 原子分数坐标 (x, y, z)',
        variableMapping: '电化学中用离子交换膜将氧化与还原按两极隔离，再以电子 e- 数量作桥梁合并配平',
        commonExamTrap: '书写酸性/碱性电解质电极方程时，电荷已平却错配了 H+ 与 OH- 共存或水分子方向写反。',
        linkedLessonIds: ['c1', 'ch11', 'ch17', 'ch21'],
        linkedGeneIds: ['gene-chem-electro', 'gene-chem-crystal'],
        linkedChapIds: ['c5', 'c9'],
      },
      {
        subj: 'bio',
        domainTitle: '遗传自由组合拆分法 & 独立事件概率乘法',
        canonicalEquation: 'P(AaBb) = P(Aa) × P(Bb)； P(病且不携带) = P(患病轴) × P(无关轴)',
        variableMapping: '多对非同源等位基因直接沿各自独立染色体拆成 N 个单基因孟德尔分轴，分别算比例后相乘',
        commonExamTrap: '题干已提示两基因位于同一对同源染色体（连锁互换）时，仍习惯性当独立遗传直接相乘。',
        linkedLessonIds: ['bi8', 'bi19'],
        linkedGeneIds: ['gene-bio-genetics'],
        linkedChapIds: ['b4'],
      },
    ],
    transferDrill: {
      id: 'drill-fp-projection',
      fromSubj: 'phy',
      toSubj: 'bio',
      prompt:
        '物理中把平抛运动的二维轨迹彻底拆为「水平匀速」和「竖直自由落体」两根时间共享、互不干涉的一维轴来算。下列哪种解题技术运用了完全一致的「维度正交拆分、独立求解再合成」思想？',
      isomorphismHint: '找“把高维耦合组合拆成各自互不影响的独立单变量子问题分别求结果，最后再合成”。',
      options: [
        '生物遗传计算 AaBbCc × aaBbCc 后代表现型比例时，先分别求 A/a、B/b、C/c 三对各自的分离比再直接相乘（分支拆分法）',
        '实验设计中设置空白对照组和实验组同时观察颜色变化',
        '化学反应速率测量时每隔 1 分钟读一次气体体积',
        '用天平称量反应前后密闭烧瓶总质量验证质量守恒',
      ],
      correctIdx: 0,
      explanation:
        '完美同构！位于非同源染色体上的三对基因互不干涉，恰如正交分解中的 x, y, z 三维坐标轴：先逐轴各自求单基因分枝比例（二维/三维解耦成一维），最后依据独立乘法合成为多对表型与基因型分布！',
    },
  },
];

export interface PrincipleCoverageStat {
  principle: FirstPrincipleModel;
  realExamHits: number;
  geneHits: number;
  chapterHits: number;
  masteryPct: number;
  compressionRatioText: string;
}

const FP_CHAP_MAP = new Map(ALL_CHAPTERS.map((c) => [c.id, c]));
const FP_LINK_SETS = FIRST_PRINCIPLES.map((fp) => {
  const chapIds = new Set<string>();
  const geneIds = new Set<string>();
  const lessonIds = new Set<string>();
  fp.subjectNodes.forEach((n) => {
    n.linkedChapIds.forEach((cid) => chapIds.add(cid));
    n.linkedGeneIds.forEach((gid) => geneIds.add(gid));
    n.linkedLessonIds.forEach((lid) => lessonIds.add(lid));
  });
  return { fp, chapIds, geneIds, lessonIds };
});
const FIRST_PRINCIPLE_STATS_CACHE = new WeakMap<WorkbenchState, PrincipleCoverageStat[]>();

export function computeFirstPrincipleNetworkStats(
  state: WorkbenchState
): PrincipleCoverageStat[] {
  const cached = FIRST_PRINCIPLE_STATS_CACHE.get(state);
  if (cached) return cached;

  const mergedReal = mergeRealExamsWithInjected(REAL_EXAMS, state.injectedExams);
  const allRealItems = Object.values(mergedReal).flatMap((p) => p.items);

  const result = FP_LINK_SETS.map(({ fp, chapIds, geneIds, lessonIds }) => {
    let realExamHits = 0;
    for (let i = 0; i < allRealItems.length; i++) {
      const it = allRealItems[i];
      if ((it.chapId && chapIds.has(it.chapId)) || (it.lesson && lessonIds.has(it.lesson))) {
        realExamHits += 1;
      }
    }

    // Estimate student mastery across all covered chapters & lessons
    let totalPts = 0;
    let earnedPts = 0;
    chapIds.forEach((cid) => {
      const ch = FP_CHAP_MAP.get(cid);
      if (!ch) return;
      ch.pts.forEach((_, pi) => {
        totalPts += 2;
        earnedPts += state.pts[`${cid}:${pi}`] || 0;
      });
    });
    const masteryPct = totalPts > 0 ? Math.round((earnedPts / totalPts) * 100) : 35;

    return {
      principle: fp,
      realExamHits,
      geneHits: geneIds.size,
      chapterHits: chapIds.size,
      masteryPct: clamp(masteryPct, 0, 100),
      compressionRatioText: `1 套公理 → 覆盖 ${chapIds.size} 章考纲 / ${geneIds.size} 母题基因 / ${realExamHits} 道历年真题`,
    };
  });

  FIRST_PRINCIPLE_STATS_CACHE.set(state, result);
  return result;
}

export function getCrossLinksForPrinciple(fp: FirstPrincipleModel) {
  return CROSS_LINKS.filter((cl) => fp.crossLinkIds.includes(cl.id));
}

export function getGenesForPrinciple(fp: FirstPrincipleModel) {
  const ids = new Set(fp.subjectNodes.flatMap((n) => n.linkedGeneIds));
  return QUESTION_GENES.filter((g) => ids.has(g.id));
}
