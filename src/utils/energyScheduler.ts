import {
  DailyTaskItem,
  clamp,
  getSprintDayMeta,
  todayIso,
} from '../data/curriculum';
import {
  DifficultyCeiling,
  EnergyCheckIn,
  EnergyRegimeId,
  EnergyScheduleAdaptation,
  MoodLevel,
  WorkbenchState,
} from '../types/workbench';
import { getRoiDailyTasks } from './roiEngine';

export interface EnergyAdaptedTaskItem extends DailyTaskItem {
  adaptationTag:
    | '高阶攻坚适配'
    | '已自动降难稳分'
    | '已拆分为微专注块'
    | '考前稳心保底'
    | '专注黄金保护块'
    | '作息/情绪恢复块';
  energyAdvice: string;
  isDeferred?: boolean;
  flowProtected?: boolean;
}

export function computeBehaviorFatigueInference(state: WorkbenchState): {
  behaviorFatigueScore: number;
  behaviorSignals: string[];
} {
  const recent = (state.telemetryStream || []).slice(-12);
  if (recent.length === 0) {
    return { behaviorFatigueScore: 0, behaviorSignals: ['暂无近期作答遥测，按基础节律护航'] };
  }

  const avgTime = recent.reduce((a, b) => a + (b.timeSec || 0), 0) / recent.length;
  const avgPauses = recent.reduce((a, b) => a + (b.pauseCount || 0), 0) / recent.length;
  const avgSwitches = recent.reduce((a, b) => a + (b.answerSwitches || 0), 0) / recent.length;
  const recentAcc = recent.filter((r) => r.ok).length / recent.length;

  let score = 0;
  const signals: string[] = [];

  if (avgTime >= 52) {
    score += Math.min(32, Math.round((avgTime - 40) * 0.9));
    signals.push(`近 ${recent.length} 题均耗时走高 (${Math.round(avgTime)}s/题)`);
  }
  if (avgPauses >= 1.5) {
    score += Math.min(28, Math.round(avgPauses * 12));
    signals.push(`答题中途停顿频次升高 (均 ${avgPauses.toFixed(1)} 次/题)`);
  }
  if (avgSwitches >= 1.0) {
    score += Math.min(20, Math.round(avgSwitches * 14));
    signals.push(`犹豫改选偏多 (均 ${avgSwitches.toFixed(1)} 次/题)`);
  }
  if (recentAcc < 0.58 && recent.length >= 4) {
    score += 24;
    signals.push(`近期正确率回落至 ${Math.round(recentAcc * 100)}%（建议转轻量稳分）`);
  }

  if (signals.length === 0) {
    signals.push(
      `近 ${recent.length} 题行为平稳（均 ${Math.round(avgTime)}s · 正确率 ${Math.round(recentAcc * 100)}%）`
    );
  }

  return {
    behaviorFatigueScore: clamp(score, 0, 100),
    behaviorSignals: signals,
  };
}

export function buildDefaultEnergyCheckIn(
  state: WorkbenchState,
  dateStr: string
): EnergyCheckIn {
  const mood: MoodLevel = state.moodByDate?.[dateStr] || 'steady';
  const dayMeta = getSprintDayMeta(dateStr, state.sprint);

  const moodDefaults: Record<
    MoodLevel,
    { sleepHours: number; sleepQuality: 1 | 2 | 3 | 4 | 5; energyLevel: 1 | 2 | 3 | 4 | 5; anxietyScore: number }
  > = {
    flow: { sleepHours: 7.8, sleepQuality: 4, energyLevel: 5, anxietyScore: 2 },
    steady: { sleepHours: 7.3, sleepQuality: 4, energyLevel: 4, anxietyScore: 3 },
    tired: { sleepHours: 6.0, sleepQuality: 2, energyLevel: 2, anxietyScore: 5 },
    anxious: { sleepHours: 6.3, sleepQuality: 2, energyLevel: 3, anxietyScore: 8 },
  };

  const base = moodDefaults[mood];
  const wavePenalty = (dayMeta.wave.loadPct ?? 100) < 70 ? 0 : 0;
  return {
    date: dateStr,
    sleepHours: base.sleepHours,
    sleepQuality: base.sleepQuality,
    energyLevel: base.energyLevel,
    anxietyScore: clamp(base.anxietyScore + wavePenalty, 0, 10),
    mood,
    caffeineOrSportDone: false,
    updatedAt: todayIso(),
  };
}

export function getEnergyCheckInForDate(
  state: WorkbenchState,
  dateStr: string
): EnergyCheckIn {
  const stored = state.energyByDate?.[dateStr];
  if (stored) return stored;
  return buildDefaultEnergyCheckIn(state, dateStr);
}

export function computeEnergyScheduleAdaptation(
  state: WorkbenchState,
  dateStr: string
): EnergyScheduleAdaptation {
  const checkIn = getEnergyCheckInForDate(state, dateStr);
  const dayMeta = getSprintDayMeta(dateStr, state.sprint);
  const behavior = computeBehaviorFatigueInference(state);
  const leftDays = dayMeta.daysRemaining;
  const twoWeekSetting = state.engineConfig?.preExamTwoWeekMode ?? 'auto';
  const isPreExamTwoWeekMode =
    twoWeekSetting === 'on' || (twoWeekSetting === 'auto' && leftDays <= 14);

  // Physiological + Behavior-First readiness index (0 - 100)
  const sleepScore = clamp(((checkIn.sleepHours - 4.5) / 3.5) * 35, 0, 35);
  const sleepQualScore = ((checkIn.sleepQuality - 1) / 4) * 15; // 0..15
  const energyRawScore = ((checkIn.energyLevel - 1) / 4) * 35; // 0..35
  const anxietyClearScore = ((10 - checkIn.anxietyScore) / 10) * 15; // 0..15
  const recoveryPenalty = dayMeta.isRecoveryDay ? 6 : 0;
  const behaviorPenalty = Math.round(behavior.behaviorFatigueScore * 0.25);

  const readinessScore = Math.round(
    clamp(
      sleepScore +
        sleepQualScore +
        energyRawScore +
        anxietyClearScore -
        recoveryPenalty -
        behaviorPenalty,
      12,
      98
    )
  );

  // Burnout & cognitive collapse risk (0 - 100)
  const sleepDeficitRisk = Math.max(0, 7.2 - checkIn.sleepHours) * 16;
  const anxietyRisk = checkIn.anxietyScore * 4.8;
  const lowEnergyRisk = (5 - checkIn.energyLevel) * 7;
  const burnoutRiskPct = Math.round(
    clamp(
      sleepDeficitRisk + anxietyRisk + lowEnergyRisk + behavior.behaviorFatigueScore * 0.35,
      6,
      96
    )
  );

  let regime: EnergyRegimeId = 'steady_focus';
  let difficultyCeiling: DifficultyCeiling = 'medium_steady';
  let regimeTitle = '稳态推进区 · 常规难度预算';
  let regimeSummary =
    '当前睡眠、作答遥测速度与精力处于可维持水平，按标准 45m 专注块推进高频中档与错题闭环。';
  let difficultyLabel = '允许中档高频 + 1 项核心突破';
  let recommendedBlockMins = 45;
  let recommendedBreakMins = 10;
  let dailyLoadRatioPct = 95;
  let flowShieldRecommended = false;
  let anxietyProtocolRequired = false;
  let interventionTitle = '节律微维护：每块结束强制远眺 2 分钟';
  let interventionSteps = [
    '每完成 1 个专注块起身倒水、看窗外远景 2 分钟，放松眼部肌肉。',
    '17:30 按时停笔做轻量活动，保证夜间稳定作息与深睡时长。',
  ];

  if (checkIn.anxietyScore >= 7 || checkIn.mood === 'anxious') {
    regime = 'anxiety_deescalate';
    difficultyCeiling = 'foundation_only';
    regimeTitle = '考前紧张降噪态 · 稳心确定性护航';
    regimeSummary =
      '当前紧张负荷偏高：立即切换“高可控、必得分任务流”，封存生僻压轴与整套模考估分，先通过深慢呼吸放缓节奏再重建掌控感。';
    difficultyLabel = '仅放行「高稳分基础 + 熟题巩固」（封存压轴难题）';
    recommendedBlockMins = 25;
    recommendedBreakMins = 10;
    dailyLoadRatioPct = 58;
    flowShieldRecommended = false;
    anxietyProtocolRequired = true;
    interventionTitle = '考前紧张调节方案（深慢呼吸 + 掌控感重建）';
    interventionSteps = [
      '先启动下方「4-7-8 降噪呼吸引导」完成 3 轮（约 60 秒），放缓心率并平稳注意力。',
      '接下来 2 个 25 分钟块只做“确定会做”的教材结论默写与基础拿分题，主动积攒 2 次连续正反馈。',
      '暂停看分数波动与外界排行；傍晚散步或快走 25 分钟舒缓紧绷感。',
    ];
  } else if (
    checkIn.sleepHours < 6.5 ||
    checkIn.energyLevel <= 2 ||
    readinessScore < 52 ||
    behavior.behaviorFatigueScore >= 60 ||
    checkIn.mood === 'tired'
  ) {
    regime = 'fatigue_repair';
    difficultyCeiling = 'foundation_only';
    regimeTitle =
      behavior.behaviorFatigueScore >= 60
        ? '行为遥测侦测疲劳 · 自动降难拆块'
        : '低电量保护态 · 自动降难拆块';
    regimeSummary =
      '睡眠不足或近期答题遥测出现显著停顿/降速/改选升高：继续硬啃高难计算极易引发挫败回避。已自动降级为「记忆卡片提取 + 教材结论 + 错题温习」，块长压至 25 分钟。';
    difficultyLabel = '自动降难：暂停高压新题，转攻低耗提取与修复';
    recommendedBlockMins = 25;
    recommendedBreakMins = 8;
    dailyLoadRatioPct = 62;
    flowShieldRecommended = false;
    anxietyProtocolRequired = checkIn.anxietyScore >= 5;
    interventionTitle = '低电量恢复建议（防无效耗竭）';
    interventionSteps = [
      '午间闭目小睡 20–25 分钟（切勿超过 35 分钟以免醒后发沉）。',
      '将物理/数学大题换成 FSRS 卡片提取或生物/化学规范话术跟读，保持节奏不滑坡且不耗竭。',
      '今晚 22:00 前关闭屏幕，优先补足 7.5–8 小时睡眠，睡眠本身即记忆巩固。',
    ];
  } else if (
    readinessScore >= 78 &&
    checkIn.energyLevel >= 4 &&
    checkIn.sleepHours >= 7.2 &&
    !dayMeta.isRecoveryDay &&
    !isPreExamTwoWeekMode
  ) {
    regime = 'peak_flow';
    difficultyCeiling = 'hard_allowed';
    regimeTitle = '高专注态 · 黄金攻坚 + 专注护盾开启';
    regimeSummary =
      '睡眠充足且当前精力充沛（精力档：高）：上午黄金窗已解锁「压轴题型 / 跨科同构专题」，并建议开启专注保护盾减少多任务切换。';
    difficultyLabel = '解锁高阶压轴 & 跨科核心专题突破';
    recommendedBlockMins = 50;
    recommendedBreakMins = 12;
    dailyLoadRatioPct = 108;
    flowShieldRecommended = true;
    anxietyProtocolRequired = false;
    interventionTitle = '深度专注保护协议（防止过度透支）';
    interventionSteps = [
      '开启「专注保护盾」后连续专注 50 分钟，期间不看手机消息或中途切换科目。',
      '上午集中吃掉 1–2 个高难卡点即可见好就收，绝不透支晚间睡眠时间。',
    ];
  } else if (dayMeta.isRecoveryDay) {
    regime = 'fatigue_repair';
    difficultyCeiling = 'medium_steady';
    regimeTitle = '第 5 日 4+1 恢复缓冲日 · 强制减负';
    regimeSummary =
      '今天处于冲刺节律第 5 日缓冲窗口：即便主观感觉还行，仍主动减负 35%，守住长期稳态防后期崩盘。';
    difficultyLabel = '4+1 缓冲上限：中档稳分 + 早收工运动';
    recommendedBlockMins = 35;
    recommendedBreakMins = 10;
    dailyLoadRatioPct = 68;
    flowShieldRecommended = false;
    anxietyProtocolRequired = false;
  }

  // Apply 考前两周「减量提频、保底防崩溃」模式
  if (isPreExamTwoWeekMode) {
    recommendedBlockMins = Math.min(recommendedBlockMins, 30);
    recommendedBreakMins = Math.max(recommendedBreakMins, 10);
    dailyLoadRatioPct = Math.min(dailyLoadRatioPct, 74);
    if (difficultyCeiling === 'hard_allowed') {
      difficultyCeiling = 'medium_steady';
      difficultyLabel = '考前两周减量提频：锁定中档稳分 + 易错母题高频短练';
    }
    regimeTitle = `${regimeTitle} · 考前两周减量提频`;
  }

  const energyTierLabel: '低' | '中' | '高' =
    checkIn.energyLevel <= 2 || readinessScore < 52
      ? '低'
      : checkIn.energyLevel >= 4 && readinessScore >= 75
        ? '高'
        : '中';
  const anxietyTierLabel: '低' | '中' | '高' =
    checkIn.anxietyScore >= 7 ? '高' : checkIn.anxietyScore >= 4 ? '中' : '低';

  return {
    checkIn,
    readinessScore,
    burnoutRiskPct,
    energyTierLabel,
    anxietyTierLabel,
    regime,
    regimeTitle,
    regimeSummary,
    difficultyCeiling,
    difficultyLabel,
    recommendedBlockMins,
    recommendedBreakMins,
    dailyLoadRatioPct,
    flowShieldRecommended,
    anxietyProtocolRequired,
    interventionTitle,
    interventionSteps,
    behaviorFatigueScore: behavior.behaviorFatigueScore,
    behaviorSignals: behavior.behaviorSignals,
    isPreExamTwoWeekMode,
  };
}

export function getEnergyAdaptedDailyTasks(
  dateStr: string,
  state: WorkbenchState,
  mode: 'roi' | 'sequential' = 'roi'
): {
  adaptation: EnergyScheduleAdaptation;
  tasks: EnergyAdaptedTaskItem[];
} {
  const adaptation = computeEnergyScheduleAdaptation(state, dateStr);
  const rawTasks = getRoiDailyTasks(dateStr, state, mode);

  const tasks: EnergyAdaptedTaskItem[] = [];

  rawTasks.forEach((task, idx) => {
    if (task.subj === 'mix') {
      const isHealth = task.id.includes('health') || task.id.includes('m2');
      tasks.push({
        ...task,
        adaptationTag: isHealth ? '作息/情绪恢复块' : '考前稳心保底',
        energyAdvice:
          adaptation.regime === 'anxiety_deescalate'
            ? '低负担稳心块：不计时不计错，纯找回掌控感'
            : '按日常节律保留的记忆固化/恢复块',
      });
      return;
    }

    if (adaptation.regime === 'peak_flow') {
      const isGolden = idx === 0 || idx === 1;
      tasks.push({
        ...task,
        dur: isGolden ? Math.min(95, task.dur) : task.dur,
        adaptationTag: isGolden ? '专注黄金保护块' : '高阶攻坚适配',
        flowProtected: isGolden,
        energyAdvice: isGolden
          ? `精力充沛（精力档：${adaptation.energyTierLabel}）：建议开 50m 专注护盾，直攻硬核推导与变式`
          : '顺势推进高频核心点，避免拖延到睡前',
      });
    } else if (adaptation.regime === 'fatigue_repair') {
      const isHeavySlot = idx >= 3;
      if (isHeavySlot) {
        tasks.push({
          ...task,
          dur: 20,
          isDeferred: true,
          adaptationTag: '已自动降难稳分',
          act: '精力保护 · 本块已延后，仅用 15 分钟快速浏览对应一页纸/黑体字',
          desc: '检测到当前睡眠或脑力偏低，系统自动拦截高耗能计算，防止无效疲劳与次日反弹。',
          energyAdvice: '降载节省约 60 分钟，建议转用于午休或 22:00 早睡补觉',
        });
      } else {
        tasks.push({
          ...task,
          dur: 25,
          adaptationTag: '已拆分为微专注块',
          act: `微块降难（25m 轻量巩固 · 停做压轴）：${task.roiMeta?.questionTypeLabel || task.name}`,
          desc: '只回顾讲义核心结论与 3 道基础母题例题，不在低精力时硬磨复杂运算。',
          energyAdvice: '已从高耗长块拆成 25m 微专注块，每做完 1 块休息 8 分钟',
        });
      }
    } else if (adaptation.regime === 'anxiety_deescalate') {
      const keepSimple = idx <= 1;
      tasks.push({
        ...task,
        dur: 25,
        isDeferred: !keepSimple,
        adaptationTag: '考前稳心保底',
        act: keepSimple
          ? '稳心确定性胜率块 · 只做最熟悉教材基础与稳拿分小题'
          : '焦虑护航 · 本段已调轻为可选散步/轻听英语语料',
        desc: keepSimple
          ? '先完成 2 分钟 4-7-8 深呼吸，再做 5 道一定做对的基础题重建“我能掌控”的生理体验。'
          : '高焦虑状态下继续高压刷题回报率极低且加重回避；今日以“守住底盘 + 户外运动”为最优解。',
        energyAdvice: '考前焦虑干预激活：重在恢复确定感而非加量',
      });
    } else {
      tasks.push({
        ...task,
        adaptationTag: idx === 0 ? '高阶攻坚适配' : '考前稳心保底',
        energyAdvice: `按今日精力匹配：建议单块专注 ${adaptation.recommendedBlockMins} 分钟 + 休 ${adaptation.recommendedBreakMins} 分钟`,
      });
    }
  });

  // If anxiety intervention required, prepend an interactive 3-minute calm breathing reset task
  if (adaptation.anxietyProtocolRequired) {
    tasks.unshift({
      id: `${dateStr}-anxiety-reset`,
      subj: 'mix',
      name: '考前降噪 · 4-7-8 呼吸放缓节奏（3 分钟）',
      full: '考前节奏稳定调节',
      act: '放缓呼吸节奏，清空担忧念头后再开笔',
      desc: '请在今日作战顶部精力舱点击「开启 4-7-8 呼吸节拍器」，做完 3 轮深慢呼吸并勾选 3 句脱敏确认。',
      time: '开工前 3 分钟',
      dur: 3,
      adaptationTag: '作息/情绪恢复块',
      energyAdvice: `当前紧张档位：${adaptation.anxietyTierLabel} · 先稳住呼吸节奏再看题`,
    });
  }

  return { adaptation, tasks };
}
