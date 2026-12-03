import { Lesson, SubjectKey } from '../types/workbench';
import { TEXTBOOK_MAP } from './curriculum';

export interface DistilledMethodProfile {
  id: string;
  title: string;
  principleTag: string;
  badge: string;
  accentColor: string;
  coreMechanism: string;
  takeEssence: string[];
  discardDross: string[];
  howToApplyIn25Days: string[];
  subjectHighlights: Partial<Record<SubjectKey, string>>;
}

export interface DistilledLessonGuide {
  focusSummary: string;
  preStepCompensate: string;
  pauseDeriveNode: string;
  secondDigest: string;
  diagTier: '一阶地基扫盲' | '二阶专题模型化' | '三阶限时定型';
  modelSummary: string;
  weeklyClearRule: string;
  bookRef: string;
  takeVsDiscard: { label: string; keep: string; drop: string }[];
  digestChecklist: [string, string, string];
}

export interface EliteLessonDigestPack {
  cd7Focus: string;
  cd7PreCompensate: string;
  cd7PauseNode: string;
  cd7SecondDigest: string;
  mianyangDiagTier: '一阶地基扫盲' | '二阶专题模型化' | '三阶限时定型';
  mianyangModel: string;
  mianyangWeeklyClear: string;
  smartEduBookRef: string;
  smartEduSearchKeyword: string;
  nationalMethods: { school: string; tag: string; insight: string }[];
  digestChecklist: [string, string, string];
}

export const DISTILLED_METHODOLOGIES: DistilledMethodProfile[] = [
  {
    id: 'step-derive',
    title: '阶梯前置与转折自推法',
    principleTag: '理解本质 · 拒绝被动灌输',
    badge: '前置补偿 + 转折暂停手推 + 分层剪裁',
    accentColor: '#1d4ed8',
    coreMechanism:
      '高强度复习最怕“看起来听懂了，一上考场手发抖”。核心解决路径是“课前 3 分钟前置台阶补偿 → 推导关键拐点独立手推 → 压轴难题按得分率分层剪裁”，把被动看结论改为主动长出解题肌肉。',
    takeEssence: [
      '前置台阶补偿：学任何专题前先花 3 分钟对齐概念定义、物理量正方向与教材原始情景，带着问题切入而非空脑壳硬听。',
      '关键转折自推：凡遇到“列出核心方程、构造辅助函数、画出临界状态图”的关键一跃，先合上答案自己推 3 分钟再对照。',
      '压轴分层剪裁：通法母题必须吃透，超纲偏题若耗时超 12 分钟果断剪裁，只拿第一问与第二问设元列式的确定性步骤分。',
    ],
    discardDross: [
      '剔除“只看不算”：倍速看解析、不动笔演算的伪勤奋，大脑只会产生“熟悉感幻觉”。',
      '剔除“一步跳级”：概念和公式成立条件都没摸清，就急着背高深二级结论，换个边界立刻崩盘。',
    ],
    howToApplyIn25Days: [
      '每讲开篇先用 3 分钟扫清教材定位与常见直觉误区，搭好思维台阶',
      '例题步骤采用本应用“逐行拆解”模式，每一步先自写方程再点击揭晓下一步',
      '合书用白纸默写主干因果链，能写出来才算真消化，写不卡壳不翻下一讲',
    ],
    subjectHighlights: {
      math: '重点训练“条件第一眼翻译”：看到垂直/定比/相切，1 秒翻译成向量点乘、韦达或斜率代数式。',
      phy: '用“初态—临界态—末态三帧草图”代替死背公式，先画清轨迹和受力再列式。',
      chem: '顺通“微粒观 + 三大守恒（物料/电荷/得失电子）”主链，理解反应先后而非死记孤立方程式。',
      bio: '按“假设—演绎”因果链拆解遗传与代谢实验，打通“自变量 → 中间机制 → 宏观表型”三段话。',
      chinese: '信息类阅读紧扣论证脉络与概念外延，议论文用递进式分论点把思辨立意落稳。',
      english: '长难句先划唯一谓语动词定主干，读后续写用“无灵主语+动作链”自然推进情节。',
    },
  },
  {
    id: 'three-tier-clear',
    title: '三阶梯度诊断与错因周清',
    principleTag: '按阶段定目标 · 以错因清零代题海',
    badge: '扫盲 → 建模 → 限时定型',
    accentColor: '#0e7490',
    coreMechanism:
      '不同阶段做同一件事是低效的。科学提分必须分三段推进：前段拉网扫除概念糊区，中段建立高频专题母题模型，后段严格限时与止损定型；同时坚持“错题按错因周清”，做一题通一类。',
    takeEssence: [
      '三阶分步推进：D1–D9 主攻地基零失误；D10–D19 主攻专题模型化；D20–D25 主攻全真限时与 3 分钟卡壳止损。',
      '错因溯源周清：不按“粗心”两字敷衍，把错因精确拆为“审题漏条件 / 概念混淆 / 公式适用域错 / 计算跳步”，每周缓冲日集中重做清零。',
      '前段小题“快准狠”：把数学选填前 10 题、理化单选基础题的准确率拉到 90% 以上，稳住基本盘。',
    ],
    discardDross: [
      '剔除“无差别刷套卷”：概念还没补齐就天天做全真压轴卷，只会不断重复同一种错误并打击信心。',
      '剔除“只抄题不重做”：错题本抄得像印刷品但从不遮住答案重算一遍，等于零复习。',
    ],
    howToApplyIn25Days: [
      '阶段一（D1–D9）拉网扫盲：把每科定义、单位、限定词（标况/无色/过量/同源）彻底洗净',
      '阶段二（D10–D19）专题模型化：集中突破动力学多过程、化工流程、遗传矩阵、导数圆锥通法',
      '阶段三（D20–D25）限时定型：模拟考场节奏，卡壳满 3 分钟立刻跳过保大局，确保会做的题 100% 拿分',
    ],
    subjectHighlights: {
      math: '前 10 道选填 + 前 3 道解答构成绝对安全垫，压轴题稳拿第一问与第二问关键转化式。',
      phy: '实验题重点抠游标/螺旋读数规则、逐差法单位与伏安法系统误差偏大/偏小判定。',
      chem: '化工流程固定拆为“预处理浸出 → 氧化调pH除杂 → 趁热/降温结晶 → 洗涤检验”四步模型。',
      bio: '对照实验四要素（等量同状态、单一自变量、无关变量等量适宜、具体指标检测）零遗漏。',
    },
  },
  {
    id: 'discipline-rhythm',
    title: '科学作息节律与卷面步骤规范',
    principleTag: '保留精力 · 颗粒归仓抢步骤分',
    badge: '草稿分区 + 三阶清零 + 健康节律',
    accentColor: '#b45309',
    coreMechanism:
      '考场上 10–15 分的“非智力失分”来自草稿混乱、跳步算错和书写不规范。把过程规范拉满，同时剔除透支身体的苦熬模式，才能在 25 天冲刺中既不崩心态又稳捡每 1 分步骤分。',
    takeEssence: [
      '草稿纸对折分 4 区标号：按题号顺序从左到右、从上到下工整演算，回头检查 5 秒定位每一步符号。',
      '三阶错题清零：当日归因标签化 → 第 5/10/15/20 缓冲日遮解重做 → 考前 3 天只看标红高频卡壳点。',
      '健康精力护城河：每天保证 7–7.5 小时睡眠、午休 25 分钟与 20 分钟轻运动，让前额叶工作记忆保持在线。',
    ],
    discardDross: [
      '剔除“熬夜刷题透支”：压缩睡眠换来的多 2 小时低效刷题，只会换来第二天审题漏字、计算正负号全反。',
      '剔除“形式主义笔记”：花 1 小时用三色笔抄教材目录却不做 10 分钟主动默写检验。',
    ],
    howToApplyIn25Days: [
      '准备专用 A4 草稿纸并练习对折 4 分区书写，禁止斜写、叠写、擦涂成团',
      '严格利用计划中的第 5 / 10 / 15 / 20 / 25 缓冲复盘日做错题二次清空，不额外堆新题',
      '理化生大题写清原始公式、必要文字说明与完整因果链，哪怕最后数值没算对也能拿走 70% 步骤分',
    ],
    subjectHighlights: {
      math: '立体几何建系必先证三条两两垂直，圆锥曲线联立先写判别式 Δ>0，导数先交代定义域。',
      chem: '化学用语零容错：气体/沉淀箭头、可逆号、反应条件、有机物分子式/结构简式切勿丢氢。',
      english: '语法填空严核词性转换拼写，作文保持清晰三段骨架与工整易辨认字母间距。',
    },
  },
  {
    id: 'independent-8min',
    title: '8 分钟独立破冰与多选边界反例',
    principleTag: '独立思考厚度 · 精准排雷多选题',
    badge: '先想 8 分钟 + 反例边界法',
    accentColor: '#6d28d9',
    coreMechanism:
      '看解析顺畅、自己做卡壳的根源在于“跳过了卡壳那一下的大脑挣扎”。强制自己在看答案前先独立思考 3–8 分钟，并用“举反例”检验物理数学多选题的每一个选项边界，能大幅提升思维韧性。',
    takeEssence: [
      '8 分钟独立破冰：中档及偏难题先遮住解析推演 3–8 分钟，做不出也把“已知条件翻译到哪一步卡住”用红笔标出。',
      '多选宁缺毋滥与反例检验：面对拿不准的多选选项，尝试构造特值、极端情况（v=0、q=1、∅、临界角）去推翻它，找不到反例再选。',
      '模块自建连线：每学完一讲问自己“它和哪一科/哪一章共用底层原理”，把孤立点织成网。',
    ],
    discardDross: [
      '剔除“盲啃偏怪竞赛题”：把宝贵时间耗在高考极低频的偏门技巧上，忽视常规母题稳定性。',
      '剔除“一卡就翻答案”：遇到阻碍不到 30 秒就看解析，大脑永远无法记住“为什么当时想不到这一步”。',
    ],
    howToApplyIn25Days: [
      '利用本应用每讲的「先想一个具体问题」和「逐步展开例题」，强制自己先动笔写思路起点',
      '数学/物理多选题拿不准第 3 个选项时，严格执行“保 2 分/3 分不赌全选”策略，防倒扣或整题归零',
      '在知识拓扑页点开「跨学科与讲内连线」，用一阶物理/数学原理打通陌生变式',
    ],
    subjectHighlights: {
      math: '导数与解析几何大题卡壳时，在错题旁写下“卡壳触发词”（如：忽略同构/忘记设反斜式）。',
      phy: '电磁感应和圆周运动多选题，重点用“极端质量比/极限角/能量守恒”逐项验真伪。',
      bio: '遗传推演先定显隐性、再验伴性还是常染色体，最后核对致死或自由交配配子比边界。',
    },
  },
  {
    id: 'strip-shell',
    title: '新情境“拆壳归模”与命题人反推',
    principleTag: '穿透长题干 · 直击母题骨架',
    badge: '剥壳还原母题 + 改词反推设坑',
    accentColor: '#c2410c',
    coreMechanism:
      '新高考最爱用航天、新能源材料、基因编辑等 300 字新情境包装传统考点。破解之道不是逐字发怵，而是训练“剥离情境外壳 → 还原一级母题 → 站在命题人角度反推设坑限定词”。',
    takeEssence: [
      '三步拆壳归模：① 划掉背景科普修饰词；② 圈出真实约束（光滑/绝热/恒容/标况/隐性患病）；③ 映射到对应一级母题模型。',
      '改词反推练习：做完一道真题后自问“如果把题干中的‘恒容’改成‘恒压’、‘至多’改成‘至少’、‘光滑’改成‘粗糙’，答案会怎么变？”',
      '术语采分自检：主观题对照踩分模板检查“关键词 + 逻辑连接词 + 前提限定”是否齐备。',
    ],
    discardDross: [
      '剔除“背无边界秒杀口诀”：脱离前提条件死套二级结论（如看到气体体积就用 22.4，看到双曲线就默认焦点在 x 轴）。',
      '剔除“被长题干吓退”：看到陌生科研名词就放弃，其实答案全在课本基本原理里。',
    ],
    howToApplyIn25Days: [
      '每道真题演练时先用铅笔划掉题干中 60% 的背景描述，只留物理量、反应条件和设问动词',
      '善用本应用每张原子知识卡的「高频坑点（Pitfall）」，主动记住每个公式失效的边界条件',
      '在真题模拟页切换「盲做模式」，锻炼脱敏读题与独立审题能力',
    ],
    subjectHighlights: {
      phy: '科普压轴题瞬间拆回：动量守恒碰撞、带电粒子磁偏转边界、动能定理多过程。',
      chem: '陌生工业流程和电化学装置重点盯住“核心元素价态升降 + 溶液酸碱性 + 离子交换膜方向”。',
      chinese: '信息类多文本客观题用“偷换主客、因果倒置、已然未然、范围扩大”四把尺子反向扫描选项。',
    },
  },
  {
    id: 'textbook-precision',
    title: '教材原话锚定与实验因果闭环',
    principleTag: '回归课本 · 消除懂但写不对',
    badge: '黑体字精校 + 实验三线贯通',
    accentColor: '#059669',
    coreMechanism:
      '新高考极其重视教材原始表述与探究实验逻辑（如“着丝粒”“标记重捕法”“四羟基合铝酸根”等新教材规范）。脱离教材靠教辅堆题，极易在选择题细节和大题采分关键词上成片丢分。',
    takeEssence: [
      '新教材规范锚定：全面对齐最新人教版/教科版/人教A版黑体字术语与条件限定，彻底清理过时旧教材残余说法。',
      '实验三线贯通：任何理化生实验题从“目的与原理 → 操作顺序与试剂作用 → 误差偏大偏小推导”三条线彻底讲通。',
      '长句因果闭环：生物/化学简答题杜绝半截口语，必写“处理变化 → 中间过程/物质变化 → 最终宏观结果”。',
    ],
    discardDross: [
      '剔除“用旧教材惯性做新高考”：仍按老术语或忽略新教材新增知识点（选择性必修实验、百分位数、PCR引物方向等）。',
      '剔除“死背实验结论不推误差”：只会背“偏大”，题干一改操作顺序或零刻度方向立刻写反。',
    ],
    howToApplyIn25Days: [
      '利用知识拓扑树中每一片叶子节点标注的「精确教材页码」，卡壳时 10 秒翻回课本原图原话',
      '每周用 20 分钟集中抽查易混实验操作（如 Fe(OH)₂ 防氧化、滴定终点半分钟不褪色、PCR 温度与引物方向）',
      '做完主观题对照参考答案，用红笔标出自己少写的“采分中间桥梁句”',
    ],
    subjectHighlights: {
      bio: '严扣新教材术语（着丝粒、免疫防御、标记重捕法、桑葚胚、特殊化学键），杜绝“一定/都/全部”绝对化误判。',
      chem: '兼顾新教材 [Al(OH)₄]⁻ 与旧式对照记忆，实验装置牢记“先除杂后干燥、防倒吸三构型、滴定半滴+30s”。',
      phy: '吃透必修/选必全部必考学生实验的仪器读数估读规则、逐差法与系统误差来源方向。',
    },
  },
];

const SUBJECT_METHOD_TEMPLATES: Record<
  SubjectKey,
  {
    preStep: string;
    pauseNode: string;
    secondDigest: string;
    diagTier: '一阶地基扫盲' | '二阶专题模型化' | '三阶限时定型';
    baseModel: string;
    weeklyClear: string;
    editionLabel: string;
    takeVsDiscard: { label: string; keep: string; drop: string }[];
  }
> = {
  phy: {
    preStep: '先花 2 分钟厘清本讲物理量定义、矢量正方向约定及定理成立的前提边界。',
    pauseNode: '画受力/轨迹草图与列动能/动量/电磁方程前，强制先在草稿纸独立画图列式再核对步骤。',
    secondDigest: '学完立刻合上讲义在白纸独立重演 1 遍完整过程草图与方程组，不跳符号与单位换算。',
    diagTier: '二阶专题模型化',
    baseModel: '情景拆壳归模：先分过程阶段、画临界草图，再匹配动力学/能量/动量规律并核查系统误差。',
    weeklyClear: '周清铁律：凡因“正负号反、未画受力图、多选贪全”失分的题，重画标准过程图后才算清零。',
    editionLabel: '教科版 物理（必修1–3 / 选必1–3）',
    takeVsDiscard: [
      {
        label: '过程建模',
        keep: '画清初态、临界态、末态三张简图后再列式',
        drop: '不画图直接套二级结论',
      },
      {
        label: '多选防雷',
        keep: '用极限条件/能量守恒逐项找反例边界',
        drop: '凭直觉猜选导致整题丢分',
      },
      {
        label: '大题保底',
        keep: '分阶段写出原始公式 F=ma、动能定理抢步骤分',
        drop: '死算最后数值卡壳导致后面全空',
      },
    ],
  },
  chem: {
    preStep: '先扫描本讲元素价态变化、核心离子/反应条件与教材实验装置原型，扫清概念模糊。',
    pauseNode: '遇到离子方程式拆分、配平电子转移、Kp/Ksp 定量估算或流程除杂步时，先手推再对照。',
    secondDigest: '用白纸默写出本讲核心反应方程式与“操作→目的”规范句式，随即限时完成随堂巩固题。',
    diagTier: '二阶专题模型化',
    baseModel: '守恒主链+四段流程：紧抓物料/电荷/得失电子守恒，拆解“浸取—除杂—调pH—结晶”。',
    weeklyClear: '周清铁律：选填错因八成来自限定词漏看（标况/过量/弱电解质/状态），须圈红并附反例。',
    editionLabel: '人教版 化学（必修1–2 / 选必1–3）',
    takeVsDiscard: [
      {
        label: '守恒配平',
        keep: '先定还原/氧化剂变价，按电子/电荷/原子守恒一步配平',
        drop: '靠目测硬凑系数漏写 H₂O 或电荷不平',
      },
      {
        label: '流程术语',
        keep: '用“调 pH 范围、洗净检验最后一次洗涤液”标准踩分句',
        drop: '口语化回答且漏写控温/不引杂质理由',
      },
      {
        label: '用语规范',
        keep: '每日默写核心式，盯死可逆号、气体沉淀号与有机物氢数',
        drop: '条件写错、苯环/酯基/水分子在算式中顺手漏掉',
      },
    ],
  },
  bio: {
    preStep: '先对齐人教版教材对应黑体字原话与新教材规范术语（如着丝粒、标记重捕法、免疫防御）。',
    pauseNode: '推导遗传系谱、光合呼吸曲线拐点或对照实验设计时，先口述因果链再核对答案。',
    secondDigest: '对准高考长句采分规范，将“处理方式 → 中间生理变化 → 宏观结果”三段话完整写出。',
    diagTier: '一阶地基扫盲',
    baseModel: '原话精准辨析 + 实验四步（等量同状态/单一自变量/适宜无关变量/指标检测）+ 遗传拆乘。',
    weeklyClear: '周清铁律：凡因“口语化/因果缺中间桥梁/绝对化陷阱”丢分，须重写完整标准术语句。',
    editionLabel: '人教版 生物学（必修1–2 / 选必1–3）',
    takeVsDiscard: [
      {
        label: '长句采分',
        keep: '写清“自变量改变 → 酶/激素/电位中介 → 结果”完整链',
        drop: '只写“促进生长/效率提高”半截话丢掉核心分',
      },
      {
        label: '概念辨析',
        keep: '紧盯“一定/都/全部”，用病毒/原核生物/哺乳动物成熟红细胞检验反例',
        drop: '忽略特例直接凭一般规律下全称判断',
      },
      {
        label: '遗传推理',
        keep: '多对基因拆成单对相乘，自由交配先算配子概率',
        drop: '把自由交配直接套成自交或硬画巨大棋盘漏数',
      },
    ],
  },
  math: {
    preStep: '先核对本讲定理成立条件与基本边界（定义域优先、等比 q≠1、空集优先、向量垂直判定）。',
    pauseNode: '遇到导数同构构造、圆锥曲线设线联立或数列分段讨论时，先自己算到关键一步再看解析。',
    secondDigest: '提炼“第一眼条件翻译表”（如垂直→点乘=0），随后限时完成同型中档题检验速度与准确度。',
    diagTier: '二阶专题模型化',
    baseModel: '选填前段快准狠 + 解答通性通法（建系坐标、设线联立、导数分类、全概率递推）。',
    weeklyClear: '周清铁律：计算失误必须用四分区草稿纸重算全过程，禁止用“粗心”两字一笔带过。',
    editionLabel: '人教 A 版 数学（必修1–2 / 选必1–3）',
    takeVsDiscard: [
      {
        label: '独立破冰',
        keep: '卡壳处先自己挣扎 5–8 分钟并标记卡壳触发词',
        drop: '瞄一眼不会立刻看答案，考场毫无第一眼启动力',
      },
      {
        label: '草稿规范',
        keep: '草稿纸对折分 4 区标号顺序演算，符号正负一步一核',
        drop: '东算一块西涂一片导致抄错符号整道大题崩掉',
      },
      {
        label: '取舍保底',
        keep: '选填前 10 题+前三道大题拿满，压轴题稳拿前 1–2 步',
        drop: '死磕第 11/14/19 压轴小题耗尽时间致后面大题空白',
      },
    ],
  },
  chinese: {
    preStep: '先梳理本讲高考题型设问类别、文言实词推断路径或信息类比对核心陷阱类型。',
    pauseNode: '分析论证结构脉络或诗歌情感转折时先停笔用自己的话概括段落逻辑，再对照答案修正。',
    secondDigest: '按“观点/手法 + 原文依据 + 效果主旨”分点仿写 2 道主观题，核查卷面分点清晰度。',
    diagTier: '一阶地基扫盲',
    baseModel: '客观比对六雷区（偷换概念/因果倒置/已然未然等）+ 主观分点踩分 + 思辨稳态作文。',
    weeklyClear: '周清铁律：默写错 1 字全句重默 3 遍；文言实词每天滚动过筛，消灭硬分流失。',
    editionLabel: '统编版 语文（必修上–下 / 选必上–下）',
    takeVsDiscard: [
      {
        label: '客观排雷',
        keep: '回原文精准比对主语、程度词与时间态（已然/未然）',
        drop: '凭宏观语感大致对就选，掉入偷换主客陷阱',
      },
      {
        label: '硬分抢稳',
        keep: '先保名篇默写、文言断句常识与语用补写稳拿高分',
        drop: '名句偏旁错别字丢冤枉分、作文偏离二元材料核心',
      },
    ],
  },
  english: {
    preStep: '先扫描本讲高频词汇（尤其熟词生义）、语法从句/非谓语判别旗标或续写动作情感句型。',
    pauseNode: '遇到长难句或完形跨句线索时，先自己划出主谓宾主干和逻辑连接词再核对解析。',
    secondDigest: '朗读并默写本讲高分地道动作句（如无灵主语+动作链），完成 1 篇限时语法填空检验。',
    diagTier: '三阶限时定型',
    baseModel: '词汇复现弧线 + 语填唯一谓语决策树 + 读后续写“微动作神态+伏笔呼应”闭环。',
    weeklyClear: '周清铁律：语填每道错题必须写明“提示词词性转化 / 无提示词介冠连代”具体语法规则。',
    editionLabel: '外研版/人教版 高中英语（必修1–3 / 选必1–4）',
    takeVsDiscard: [
      {
        label: '语篇大局',
        keep: '完形先通读首句与全局情感弧线，再回填同义复现线索',
        drop: '看一空填一空、脱离后文伏笔孤立猜词',
      },
      {
        label: '续写升格',
        keep: '用“动作细节 + 感官心理”展现情绪，回扣前文道具伏笔',
        drop: '满篇 sad/happy 或空喊口号大道理导致被压三类档',
      },
    ],
  },
};

export function getDistilledLessonMethod(lesson: Lesson): DistilledLessonGuide {
  const tpl = SUBJECT_METHOD_TEMPLATES[lesson.chain];
  const shortTitle = lesson.short || lesson.title;
  const tbEntry = TEXTBOOK_MAP[lesson.id];
  const bookRef = tbEntry?.sections?.[0] || tpl.editionLabel;
  const warnText =
    lesson.blocks.find((b): b is { t: 'warn'; x: string } => b.t === 'warn')?.x ||
    lesson.nail ||
    '先核对前提条件与边界约束';

  return {
    focusSummary: `第 ${lesson.no} 讲「${lesson.title}」核心切口：聚焦 ${lesson.sub}，先把底层定义与适用边界翻译成可操作条件，再练变式建模。`,
    preStepCompensate: `${tpl.preStep}（教材定位：${bookRef}）`,
    pauseDeriveNode: `${tpl.pauseNode}（本讲防坑重心：${warnText.slice(0, 48)}${warnText.length > 48 ? '…' : ''}）`,
    secondDigest: tpl.secondDigest,
    diagTier:
      Number(lesson.no) <= 28
        ? '一阶地基扫盲'
        : Number(lesson.no) <= 60
        ? '二阶专题模型化'
        : '三阶限时定型',
    modelSummary: `${tpl.baseModel} 本讲核心落地：「${shortTitle}」。`,
    weeklyClearRule: tpl.weeklyClear,
    bookRef,
    takeVsDiscard: tpl.takeVsDiscard,
    digestChecklist: [
      `课前 3 min 前置台阶：对齐本讲基本定义与「${bookRef}」`,
      '推演拐点暂停自算：关键方程或因果链先独立写起点，再揭晓对照',
      '课后合书二次消化：完成随堂 3 题与白纸默写，错因标签化入周清',
    ],
  };
}

export function getEliteLessonPack(lesson: Lesson): DistilledLessonGuide {
  return getDistilledLessonMethod(lesson);
}
