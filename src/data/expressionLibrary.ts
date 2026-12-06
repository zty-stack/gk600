import {
  ChineseEssayTheme,
  EnglishContinuationTemplate,
  StemSentencePattern,
} from '../types/workbench';

export const CHINESE_ESSAY_THEMES: ChineseEssayTheme[] = [
  {
    id: 'cn-tech-humanity',
    title: '技术飞跃与人文守望（AI 时代的快与慢）',
    frequencyTag: '新高考 II 卷高频 #1 · 82% 概率涉及科技思辨',
    corePrompt:
      '算法可以瞬间给出答案，却无法替代人在摸索中体会到的温度与生命厚度。探讨效率至上的时代如何安放人的主体性与精神追问。',
    dialecticalTension:
      '既不盲目拒绝技术赋能（反对保守反智），也不沦为算法附庸（守住好奇、审慎与创造力）。',
    structureSkeleton: [
      {
        step: '引（破题定调）',
        role: '现象锚定 + 二元关系界定',
        formula: '诚然，技术以雷霆之势重塑效率边界；然而，真正决定文明成色的，仍是工具背后“人”的尺度。',
      },
      {
        step: '议（因果析理）',
        role: '剥开“为什么不能唯效率论”',
        formula: '若一切皆交由算法代劳，人便会丧失在“试错与迟疑”中淬炼直觉的契机，终致主体性萎缩。',
      },
      {
        step: '辩（让步翻转）',
        role: '防绝对化（避免一味批判科技）',
        formula: '当然，强调人文守望并非主张退回刀耕火种，而是要以理性之缰驾驭技术奔马。',
      },
      {
        step: '联（时代落点）',
        role: '青年个体如何破局',
        formula: '当青年既借算力之翼攀登知识绝壁，又保有一份“慢下来追问为何出发”的定力，方成真正脊梁。',
      },
    ],
    materialAnchors: [
      {
        figure: '樊锦诗 / 敦煌数字供养人',
        event: '运用高精度数字扫描抢救莫高窟壁画的同时，几十年如一日手绘临摹与学术考证。',
        reframeLine: '数字技术复刻了壁画的肌理，而守窟人半生微光才留住了石室千年的呼吸。',
      },
      {
        figure: '南仁东（中国天眼团队）',
        event: '历时 22 年踏遍喀斯特百余个洼地，以“愚公”式笨功夫支撑起人类最敏锐的射电望远镜。',
        reframeLine: '顶尖科学装置的背后，依然需要人类近乎原始的坚守、直觉与耐寂寞的定力。',
      },
    ],
    tierUpgradeDemo: {
      topicSentence: '技术只是工具，人文精神才是根本方向。',
      lowTierText:
        '现在人工智能发展得很快，很多人都在用AI写作业和查资料。我觉得我们不能太依赖AI，因为它没有感情。就像爱迪生发明电灯失败了上千次一样，我们也要学会自己思考，这样才能成为有用的人。',
      midTierText:
        '在人工智能飞速迭代的今天，算法为我们省去了大量检索与试错的成本。然而，如果因此彻底让渡思考的主权，人就会退化成信息的被动接收器。敦煌团队用数字技术保护壁画，但真正守护文化命脉的依然是人的热爱。因此，我们既要善用技术工具，也要保持独立判断。',
      highTierText:
        '诚然，生成式算法正将繁琐的劳作压缩为毫秒间的响应，极大地拓宽了认知的边界；然而，“免于试错”的捷径往往也隐匿着精神惰性的陷阱——倘若只贪图答案的唾手可得，人便失去了在迷雾中独自跋涉所锻造的心性深度。试观敦煌“数字供养人”计划：激光三维扫描诚然让残损壁画获得数字永生，但赋予冰冷像素以文化温度的，仍是代代学者甘守大漠的沉潜目光。故而，技术理当是人类伸向未知的手臂，而非替代大脑跳动的中枢；唯有用技术之“快”省出思考之“慢”，文明方能行稳致远。',
      upgradeBreakdown: [
        '去掉了泛滥失真的“爱迪生电灯”套路素材，替换为精准契合的“敦煌数字供养人”具象对照；',
        '使用了“诚然……然而……”“并非……而是……”三层思辨句式，先肯定技术价值再点出主体性危机，逻辑密不透风；',
        '用“手臂 vs 中枢”“快 vs 慢”双对仗意象收尾，语言张力直接迈入一类文 54+ 水准。',
      ],
    },
    upgradeVocabulary: [
      '让渡主体性',
      '工具理性与价值理性',
      '技术之翼与人文之锚',
      '免于试错的隐忧',
      '算法茧房中的突围',
      '于喧嚣中保有追问定力',
    ],
  },
  {
    id: 'cn-action-distance',
    title: '实干笃行与仰望远方（知易行难 / 破局哲学）',
    frequencyTag: '新高考 II 卷高频 #2 · 实干精神与时代担当',
    corePrompt:
      '面对宏阔目标或时代不确定性，空谈愿景易流于悬浮，唯有从具体微小的真实问题入手持续深耕，方见远山轮廓。',
    dialecticalTension:
      '反对“只顾低头不看路的盲目忙乱”，亦反对“只画蓝图不落锤的精致空想”。',
    structureSkeleton: [
      {
        step: '引（意象起兴）',
        role: '用“远方与脚下”对比破题',
        formula: '心若只悬于云端，远方终是海市蜃楼；唯将脚步夯实进泥土，里程碑方会迎面走来。',
      },
      {
        step: '议（辨析实干）',
        role: '区分“真深耕”与“伪忙碌”',
        formula: '实干绝非机械重复的低水平勤奋，而是盯住关键阻碍一步一叩、日拱一卒的精准攻坚。',
      },
      {
        step: '辩（校准方向）',
        role: '防止陷入“有战术无战略”',
        formula: '固然，“只埋头拉车”难免偏航，然方向之明晰从来是在“一边行进一边校准”中获得的，而非坐等出来的。',
      },
      {
        step: '联（自我投射）',
        role: '落笔青年行动力',
        formula: '于其对未知焦虑叹息，不如先攻克眼前这一道卡点，让每滴汗水成为明日笃行的底气。',
      },
    ],
    materialAnchors: [
      {
        figure: '黄大年 / 于敏团队',
        event: '用最基础的计算尺、手摇计算机推演出氢弹核心构型，“从零到一”无声啃下封锁。',
        reframeLine: '世人只赞惊雷响彻苍穹，却少见雷霆之前十载青灯黄卷的静水流深。',
      },
      {
        figure: '王羲之《兰亭集序》与临池学书',
        event: '并非天赋一蹴而就，而是“临池学书，池水尽黑”的极致重复转化为挥洒自如。',
        reframeLine: '一切举重若轻的从容，皆源于无人问津处举轻若重的打磨。',
      },
    ],
    tierUpgradeDemo: {
      topicSentence: '理想的实现离不开踏实努力和具体行动。',
      lowTierText:
        '千里之行始于足下。我们要想实现梦想，就不能光说不做，要脚踏实地。古今中外许多伟人都是通过努力成功的，所以我们平时学习也要认真做题，不能懒惰，这样才能考上好大学。',
      midTierText:
        '再宏伟的理想，如果缺乏脚踏实地的行动支撑，也只能停留在空想层面。无论是科研攻关还是日常学业，成功往往来自对微末细节的长期打磨。只有告别眼高手低的浮躁，把宏大目标拆解为每天可执行的小步，我们才能稳步接近理想。',
      highTierText:
        '诚然，心怀皓月方可不困于琐碎泥淖；但若仅将热忱交付于口号式的宏图，“远方”便极易沦为逃避当下重担的温柔乡。试看“两弹元勋”于敏团队，面对毫无参照的技术荒原，正是用算盘与手摇计算器一纸一笔推演成山，将看似遥不可及的破局落定于毫秒与小数点后的精准校核。由是观之，真行动从来不是被动等待“条件完备”，而是在资源有限的泥泞里先迈出可验证的第一步——以微寸之进消解未知之惧，方能令远景照进现实。',
      upgradeBreakdown: [
        '打破“千里之行始于足下”的口水鸡汤开头，一开篇就切入“空想沦为逃避当下重担的温柔乡”心理洞察；',
        '用具体历史动作（算盘/计算纸堆成山）代替“伟人都很努力”的空洞泛指；',
        '点明“在行进中消解未知之惧”，直击高中生真实考场焦虑心态，有思想锐度。',
      ],
    },
    upgradeVocabulary: [
      '悬于云端的空想',
      '日拱一卒的精准深耕',
      '于泥泞中校准航向',
      '消解宏大叙事里的悬浮感',
      '举重若轻的从容与笨功夫',
    ],
  },
  {
    id: 'cn-boundary-coexistence',
    title: '规则、边界与共生共赢（自由与秩序的平衡）',
    frequencyTag: '新高考二元思辨 #3 · 近年全国卷高频结构',
    corePrompt:
      '真正的自由与活力往往诞生在清晰合理的规则边界之中；一味破界易致失序，而过度设限则会窒息创造。',
    dialecticalTension:
      '边界既可以是“保护弱者与底线的护栏”，也可能异化为“画地为牢的僵化樊笼”。',
    structureSkeleton: [
      {
        step: '引（双面立论）',
        role: '点破边界的双重属性',
        formula: '边界画在哪里，决定了秩序止于何处，也丈量着创造能够舒展多大空间。',
      },
      {
        step: '议（为何需要界）',
        role: '秩序赋能自由',
        formula: '犹如铁轨看似限定了火车的左右，实则成全了它风驰电掣的向前；无底线之破界只会反噬共生根基。',
      },
      {
        step: '辩（为何需破旧界）',
        role: '动态调适边界',
        formula: '然而，边界并非铁板一块的教条：当旧有界碑沦为墨守成规的借口，审慎的越界便是新生的序曲。',
      },
      {
        step: '联（辩证定格）',
        role: '破与立的合一',
        formula: '敬畏规则之“常”，敢闯创新之“变”，在“界内守正、界外拓疆”间寻找文明的最佳张力。',
      },
    ],
    materialAnchors: [
      {
        figure: '都江堰水利工程（李冰）',
        event: '“深淘滩，低作堰”，顺应岷江水势借力分流，不筑死坝强堵而成就天府两千年沃野。',
        reframeLine: '最高的治理与边界智慧，不是筑高墙硬堵，而是循势疏导令各方相安共生。',
      },
      {
        figure: '苏轼《前赤壁赋》',
        event: '从“变与不变”中超越个人遭贬的困局，“自其不变者而观之，则物与我皆无尽也”。',
        reframeLine: '看清岁月迁流的“有界”，方能抵达精神与审美的“无界”。',
      },
    ],
    tierUpgradeDemo: {
      topicSentence: '社会发展需要遵守规则，但有时候也需要打破常规去创新。',
      lowTierText:
        '无规矩不成方圆，做人做事都要守规矩。但是如果太死板了也不好，很多科学家都是敢于打破传统才发明出新东西的。所以我们要一边守规矩一边创新。',
      midTierText:
        '规则是社会运转的基石，它划定了不可逾越的底线。与此同时，过时的框架如果变成束缚思维的牢笼，就需要勇气去突破。就像历史上许多改革者一样，我们在尊重基本准则的前提下应当敢于开拓新路。',
      highTierText:
        '世人多言“破界”方见新天地，却常忘“有界”方保长久安澜。犹如蜀中都江堰，李冰父子不筑拦江死坝，而立“深淘滩、低作堰”六字铁律——那看似限制水道的堤岸，恰成就了川西两千年奔流不息的丰饶。同理，学术与艺术的真正跃迁，从不是对基础规范的虚无消解，而是深谙“界内”规律后的从心所欲。唯有把底线守成铁轨，创造的列车才能毫无后顾之忧地驶向远方。',
      upgradeBreakdown: [
        '紧扣四川本地超级文化名片“都江堰（深淘滩、低作堰）”作喻，亲切有力且毫无俗套感；',
        '用“把底线守成铁轨，创造才能驶向远方”将“规则与创新”的对立彻底融通为因果统一；',
        '句式长短错落，既有文言节奏凝练感又有当代说理透彻度。',
      ],
    },
    upgradeVocabulary: [
      '安澜共生',
      '以规则托举自由',
      '防越界失序与防画地为牢',
      '深谙规律后的从心所欲',
      '界内守正与界外拓疆',
    ],
  },
];

export const ENGLISH_CONTINUATION_TEMPLATES: EnglishContinuationTemplate[] = [
  {
    id: 'en-crisis-rescue',
    sceneName: '场景一 · 危机脱险与逆境互助',
    themeTag: '暴雨迷途 / 落水 / 意外受伤 / 勇气协作',
    givenCluePattern: 'Paragraph 1: 危机升级但发现关键线索/援手出现；Paragraph 2: 脱险后反思、致谢与温暖升华',
    para1Plan: '承接首句突发困境 → 细节描写紧张感（心跳、呼吸、环境逼仄） → 主人公强迫自己冷静并采取具体动作求助/自救。',
    para2Plan: '衔接首句救援成功/化险为夷 → 眼神与简短对话传递安慰 → 环境描写转暖（拨云见日/灯光）+ 一句点题升华句。',
    actionChains: [
      'Taking a deep shaky breath, she forced herself to stay calm and scanned the surroundings anxiously.',
      'No sooner had they spotted the faint light flickering through the mist than a surge of hope rose within them.',
      'Gripping the rope tightly with frozen fingers, he inch-by-inch pulled himself onto the safe bank.',
    ],
    emotionGradient: [
      { level: '恐慌焦灼', phrase: 'Fear gripped my chest like a vise; my palms grew damp and cold.' },
      { level: '咬牙镇定', phrase: 'Squaring his shoulders, he swallowed his panic and thought quickly.' },
      { level: '看见转机', phrase: 'A spark of hope flickered inside me the instant I heard the footsteps.' },
      { level: '脱险释然', phrase: 'An overwhelming wave of relief washed over us, leaving me nearly breathless.' },
    ],
    endingSublimation: [
      'Never before had I realized that even the faintest glimmer of kindness could illuminate the darkest storm.',
      'That unforgettable night taught me a lasting lesson: courage is not the absence of fear, but moving forward hand in hand.',
    ],
    sentenceUpgradeCompare: [
      {
        basic: 'I was very scared and ran fast to look for help.',
        intermediate: 'Feeling very frightened, I ran as fast as I could to find someone to help.',
        advanced: 'Seized by a sudden wave of panic, I dashed down the winding path, my heart hammering wildly against my ribs.',
        grammarNote: '过去分词短语 Seized by... 作状语 + 独立主格 my heart hammering wildly 刻画动作张力',
      },
      {
        basic: 'We were very happy when the rescue team came.',
        intermediate: 'Seeing the rescue team arrive, we felt very relieved and excited.',
        advanced: 'Scarcely had the rescue team emerged from the fog when tears of immense relief blurred our vision.',
        grammarNote: 'Scarcely...when... 部分倒装 + 无灵主语 tears of relief blurred...',
      },
    ],
  },
  {
    id: 'en-contest-breakthrough',
    sceneName: '场景二 · 赛场失误后调整逆袭',
    themeTag: '演讲忘词 / 接力摔倒 / 乐器断弦 / 突破自卑',
    givenCluePattern: 'Paragraph 1: 场上意外发生与内心挣扎；Paragraph 2: 看见鼓励目光重拾节奏、成绩/心态双赢',
    para1Plan: '聚焦出错刹那的感官静默（全场安静/聚光灯刺眼） → 回忆平时训练汗水或老师关键叮嘱 → 决定不逃避继续完成。',
    para2Plan: '声音/动作逐渐平稳流畅 → 台下掌声或队友击掌回应 → 明白比奖牌更珍贵的是战胜怯懦后的自我蜕变。',
    actionChains: [
      'For a brief terrifying second, her mind went completely blank under the glaring stage lights.',
      'Remembering the countless mornings she had practiced, she steadied her trembling voice and began anew.',
      'As the final note faded away, thunderous applause erupted across the packed auditorium.',
    ],
    emotionGradient: [
      { level: '僵硬窘迫', phrase: 'My throat tightened, and my cheeks burned with embarrassment.' },
      { level: '重整旗鼓', phrase: 'Catching my coach’s reassuring nod, I felt strength slowly returning to my legs.' },
      { level: '全情投入', phrase: 'Gradually, nervousness melted into pure focus, and every word flowed naturally.' },
      { level: '蜕变自豪', phrase: 'Standing tall on the stage, I knew I had already defeated my greatest rival—myself.' },
    ],
    endingSublimation: [
      'It finally dawned on me that true victory lies not in flawless perfection, but in the courage to rise after stumbling.',
      'That day, the shining medal mattered far less than the unshakable confidence quietly taking root in my heart.',
    ],
    sentenceUpgradeCompare: [
      {
        basic: 'When I saw my teacher smiling at me, I did not feel nervous.',
        intermediate: 'Seeing my teacher’s warm smile, I stopped feeling nervous and went on.',
        advanced: 'Catching sight of my teacher’s encouraging smile from the front row, I felt a quiet warmth dissolve all my lingering anxiety.',
        grammarNote: '分词作时间状语 + 情感拟物化动词 dissolve（融化焦虑）高级用法',
      },
    ],
  },
  {
    id: 'en-kindness-ripple',
    sceneName: '场景三 · 微小善意与诚实传递循环',
    themeTag: '归还失物 / 帮助流浪老人 / 匿名捐助 / 意外回报',
    givenCluePattern: 'Paragraph 1: 面临利己诱惑或麻烦选择行善/守信；Paragraph 2: 对方深情反馈或意想不到的善意回流',
    para1Plan: '写出短暂犹豫（摸着口袋里急需用钱的钞票/急着赶车） → 想起道德坚守 → 折返敲门或冒雨追赶送还。',
    para2Plan: '接收者的震惊与眼含热泪 → 一句朴素却击中灵魂的答谢 → 几周后善意以另一种形式回流到自己手中。',
    actionChains: [
      'Hesitating for only a heartbeat, he spun around and sprinted back through the pouring rain.',
      'The elderly man’s weathered hands trembled slightly as he clutched the lost wallet to his chest.',
      'Years may pass, yet kindness shared freely has a quiet way of finding its path back home.',
    ],
    emotionGradient: [
      { level: '内心权衡', phrase: 'Torn between urgency and conscience, I paused at the crossroads.' },
      { level: '释怀坚定', phrase: 'A gentle peace settled over me the moment I made the honest choice.' },
      { level: '感动共鸣', phrase: 'His voice cracked with emotion, his eyes glistening in the dim streetlight.' },
    ],
    endingSublimation: [
      'With the golden afternoon sun filtering through the leaves, I came to realize that a single act of kindness echoes far beyond what we can see.',
      'Not only did I return a lost item that day, but I also discovered how effortlessly warmth bridges strangers’ hearts.',
    ],
    sentenceUpgradeCompare: [
      {
        basic: 'I helped him pick up his things and he thanked me very much.',
        intermediate: 'After I helped him gather his scattered books, he expressed deep thanks to me.',
        advanced: 'Scarcely had I handed back the last scattered page when the stranger grasped my hands, choking with unspoken gratitude.',
        grammarNote: 'choking with... 分词伴随描述细节情绪，比 thank me very much 画面感强十倍',
      },
    ],
  },
];

export const STEM_SENTENCE_PATTERNS: StemSentencePattern[] = [
  {
    id: 'bio-photo-shift',
    subj: 'bio',
    category: '生物大题 · 光合与呼吸动态因果链',
    title: '光照突然减弱 / CO2 骤降时 C3 与 C5 含量变化原因',
    flawedSpoken: '光照变弱了，光反应少了，所以 C3 变少或者变多，然后影响有机物合成。',
    standardTemplate:
      '光照突然减弱，光反应产生的 ATP 和 NADPH 减少，导致叶绿体基质中 C3 的还原速率减慢；而短时间内 CO2 的固定仍在继续，故 C3 含量升高、C5 含量降低。',
    requiredLogicTokens: ['ATP|NADPH', '还原', '固定', '升高|上升|增加', '降低|减少|下降'],
    examinerTrapNote:
      '阅卷最怕只写最终升降结果却漏掉「暗反应两个子过程（还原减慢 vs 固定不变）」的一来一回对比！缺任何半句扣 1–2 分。',
    practicePrompt:
      '题目：突然降低密闭温室中的 CO2 浓度，短时间内叶绿体中 C3 和 C5 含量如何变化？为什么？请写出标准采分句式：',
  },
  {
    id: 'bio-exp-design',
    subj: 'bio',
    category: '生物大题 · 实验设计（对照 + 单一变量 + 预期结果）',
    title: '验证某激素/物质 X 具有 Y 作用的实验设计模板',
    flawedSpoken: '找几只小白鼠分成两组，一组打针激素 X，另一组打水，过几天看看结果是不是不一样。',
    standardTemplate:
      '取生理状况相同的实验动物若干，随机均分为甲、乙两组；甲组注射适量激素 X 溶液，乙组注射等量生理盐水作为对照，置于相同且适宜条件下培养一段时间后测定指标 Y。预期结果：若甲组指标显著高于（或不同于）乙组，则证明激素 X 具有 Y 作用。',
    requiredLogicTokens: ['生理状况相同|长势一致|健康', '随机均分', '等量', '相同且适宜', '预期|若'],
    examinerTrapNote:
      '漏写“生理状况相同”“随机均分”“等量生理盐水（不可写清水！）”“相同且适宜条件”每缺 1 项扣 1 分！',
    practicePrompt:
      '题目：请写出验证“生长素类似物能促进插条生根且存在最适浓度”的核心实验分组与无关变量控制规范句式：',
  },
  {
    id: 'bio-homeostasis-neg',
    subj: 'bio',
    category: '生物大题 · 神经与体液调节机制',
    title: '血糖/体温/甲状腺激素异常后的分级与负反馈调节表述',
    flawedSpoken: '体内激素太多了，就会反过来抑制前面器官分泌，最后保持平衡。',
    standardTemplate:
      '当血液中甲状腺激素含量升高到一定程度时，会反过来抑制下丘脑分泌促甲状腺激素释放激素（TRH）和垂体分泌促甲状腺激素（TSH），从而使甲状腺激素分泌维持相对稳定，该机制称为（负）反馈调节。',
    requiredLogicTokens: ['抑制', '下丘脑', '垂体', '反馈调节'],
    examinerTrapNote:
      '必须精准点名被抑制的两个上游中枢（下丘脑和垂体）及具体激素名，仅写“前面器官”直接零分！',
    practicePrompt:
      '题目：当人体饮水过少导致细胞外液渗透压升高时，请写出抗利尿激素参与水盐平衡调节的完整因果链：',
  },
  {
    id: 'chem-flow-temp-ph',
    subj: 'chem',
    category: '化工流程 · 控温 / 调 pH 目的双视角作答',
    title: '既加速又不使试剂分解/物质水解的“双向平衡温度控制”',
    flawedSpoken: '温度不能太低也不能太高，控制在这个温度反应效果最好。',
    standardTemplate:
      '温度过低导致反应速率太慢，降低生产效率；温度过高会造成过氧化氢分解（或盐酸/氨水挥发、Fe3+ 水解生成胶体），从而降低原料利用率及产率。',
    requiredLogicTokens: ['速率', '分解|挥发|水解', '利用率|产率'],
    examinerTrapNote:
      '“效果最好”属于无效口水话！化工控温必须同时回答「温度过低（慢）+ 温度过高（具体副反应/挥发分解损失）」。',
    practicePrompt:
      '题目：在用 H2O2 氧化酸浸某含铁矿渣时，要求水浴控制温度在 40~50°C，请写出规范的原因说明：',
  },
  {
    id: 'chem-precip-wash-test',
    subj: 'chem',
    category: '化工流程 / 实验 · 沉淀洗涤与是否洗净检验标准句式',
    title: '洗涤沉淀操作 + 检验最后一次洗涤液标准规范',
    flawedSpoken: '把沉淀放在滤纸上用水冲几遍，然后再加点氯化钡看有没有白色沉淀就行。',
    standardTemplate:
      '洗涤操作：向漏斗中加入蒸馏水至浸没沉淀，待水自然流下后重复操作 2~3 次。检验是否洗净：取最后一次洗涤液少许于试管中，先滴加稀盐酸酸化，再滴加 BaCl2 溶液，若无白色沉淀生成，则证明沉淀已洗涤干净。',
    requiredLogicTokens: ['最后一次洗涤液', 'BaCl2|AgNO3|特征试剂', '无白色沉淀|无明显现象', '洗净|洗涤干净'],
    examinerTrapNote:
      '没写“取最后一次洗涤液”扣一半分，没写“观察现象并下结论（若无……则已洗净）”扣一半分，检验硫酸根漏掉加盐酸酸化防 CO3^2- 干扰同样扣分！',
    practicePrompt:
      '题目：假设某结晶产品表面残留 Cl- 杂质，请写全“水洗后如何检验产品已洗净”的标准答语：',
  },
  {
    id: 'chem-rate-eq',
    subj: 'chem',
    category: '化学原理 · 工业条件选择（速率 × 平衡 × 成本）',
    title: '反应平衡转化率与实际工业投料/压强的差异归因',
    flawedSpoken: '虽然高压有利于平衡正向移动，但太贵了不划算，所以选常压。',
    standardTemplate:
      '该反应正方向为气体分子数减小的放热反应；虽增大压强理论上可提高平衡转化率，但在常压下转化率已较高，继续加压对设备耐压及能耗要求大幅增加，综合经济效益考虑选用常压。',
    requiredLogicTokens: ['平衡', '常压|转化率已高', '设备|能耗|成本'],
    examinerTrapNote:
      '工业压强/温度择优必须落地到「已有转化率足够高 + 对设备/动力成本/催化剂活性的限制」，避免“不划算”口语化措辞。',
    practicePrompt:
      '题目：某可逆放热反应理论低温有利平衡，但实际工业上却采用 450°C 的较高温度，请写出规范解释：',
  },
];
