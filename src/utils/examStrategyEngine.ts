import { clamp } from '../data/curriculum';
import {
  ExamStrategyPlan,
  ExamStrategySegment,
  PaperStrategyId,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { computeDigitalTwinSnapshot } from './digitalTwinEngine';
import { computeErrorImmunitySnapshot } from './errorImmunityEngine';

export const PAPER_STRATEGY_META: Record<
  PaperStrategyId,
  { title: string; subtitle: string; fullScore: number; totalMinutes: number; subj?: SubjectKey }
> = {
  math: {
    title: '数学（150分 · 120分钟）',
    subtitle: '8+3+3+5 结构时间切分 · 第8/11/14/19题止损与大题步骤护城河',
    fullScore: 150,
    totalMinutes: 120,
    subj: 'math',
  },
  phy: {
    title: '物理（100分 · 75分钟）',
    subtitle: '四川 3+1+2 物理独立卷 · 实验斜率精度 + 计算题多问抢分止损',
    fullScore: 100,
    totalMinutes: 75,
    subj: 'phy',
  },
  chem: {
    title: '化学（100分 · 75分钟）',
    subtitle: '75分钟四道大题压缩战 · 工艺流程防恋战 + 方程式状态符号扫描',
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
    subtitle: '适用川内名市三科合卷模考 · 前40分钟客观红线与生/化/物切科节拍器',
    fullScore: 300,
    totalMinutes: 150,
  },
};

export function getLatestSubjectBaseline(
  paperId: PaperStrategyId,
  state: WorkbenchState
): number {
  const latest = state.exams.length > 0 ? state.exams[state.exams.length - 1].scores : state.base;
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
    return { code: 'control', label: '特控稳健档（狠抓中档全对率，压轴只取第(1)问）' };
  }
  if (ratio < 0.88) {
    return { code: 'sprint985', label: '211/985 冲刺档（压缩基础题耗时，抢出 20+ 分钟攻压轴(2)问）' };
  }
  return { code: 'top', label: '清北高分清零档（全卷高速零失误，重点攻克压轴后两问构造）' };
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

export function buildExamStrategyPlan(
  paperId: PaperStrategyId,
  state: WorkbenchState,
  scoreOverride?: number
): ExamStrategyPlan {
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

  // Check student telemetry switching & stalling tendencies
  const bp = twin.behaviorProfile;
  const switchAlert =
    bp.switchHurtCount > bp.switchHelpCount
      ? `数字孪生侦测到你改答案净负收益（改对 ${bp.switchHelpCount} / 改错 ${bp.switchHurtCount}），本卷铁律：未算反例禁止改选！`
      : bp.switchHelpCount > bp.switchHurtCount
        ? `数字孪生显示你复查改选偏正收益（改对 ${bp.switchHelpCount} / 改错 ${bp.switchHurtCount}），检查阶段重点二次核算临界选择题。`
        : '复查修改答案须有明确算式或限定词证据，禁止凭第一直觉以外的“感觉像”推翻首答。';

  const recurringForSubj = immunity.priorityTargets
    .filter((n) =>
      paperId === 'lizong150'
        ? n.subjectsAffected.some((s) => s === 'phy' || s === 'chem' || s === 'bio')
        : n.subjectsAffected.includes(paperId as SubjectKey) || n.def.branchId === 'reading' || n.def.branchId === 'time'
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

  if (paperId === 'math') {
    const allocs =
      bracket.code === 'foundation'
        ? [16, 14, 16, 40, 26, 8]
        : bracket.code === 'control'
          ? [15, 14, 16, 38, 29, 8]
          : [12, 13, 15, 36, 36, 8];
    const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = [
      {
        id: 'math-s1',
        label: '单选题 Q1–Q7（三基稳拿块）',
        questionRange: '1 – 7 题（35分）',
        fullPoints: 35,
        expectedTargetPoints: bracket.code === 'foundation' ? 30 : 35,
        allocatedMinutes: allocs[0],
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
        allocatedMinutes: allocs[1],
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
        allocatedMinutes: allocs[2],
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
        allocatedMinutes: allocs[3],
        stopLossMinutes: 13,
        focusRule: '每题书写工整分步拿采分点（正余弦定理原始式、建系坐标、独立检验公式必写），禁止跳步口算！',
        abandonRule: '若 Q17 第二问算到复杂三次求导卡顿超 5 分钟，先写齐受力/概率分布列框架分，转 Q18 第一问。',
        checkRule: '每题结尾用代入 n=1 或极值法检验得数正确性。',
        priorityLevel: 'must_secure',
      },
      {
        id: 'math-s5',
        label: '压轴解答双雄（圆曲/导数 + 新定义）',
        questionRange: '18 – 19 题（34分）',
        fullPoints: 34,
        expectedTargetPoints: bracket.code === 'foundation' ? 8 : bracket.code === 'control' ? 14 : bracket.code === 'sprint985' ? 21 : 28,
        allocatedMinutes: allocs[4],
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
        allocatedMinutes: allocs[5],
        stopLossMinutes: 8,
        focusRule: '重点查 3 件事：① 机读卡 1–11 题号与选项一致性 ② 填空正负号/开闭区间 ③ 15–17 题计算细节。',
        abandonRule: '绝不在最后 3 分钟凭恐惧改选多选题！',
        checkRule: '核对答题卡每道大题是否错位填区。',
        priorityLevel: 'must_secure',
      },
    ];

    const segs = buildSegmentsWithTimeline(raw);
    const totalExpected = segs.reduce((a, b) => a + b.expectedTargetPoints, 0);
    return {
      paperId,
      title: meta.title,
      subtitle: meta.subtitle,
      totalMinutes: meta.totalMinutes,
      fullScore: meta.fullScore,
      currentBaselineScore,
      simulatedScore,
      targetBracketLabel: bracket.label,
      predictedExecutionBonus: Math.max(4, Math.min(18, Math.round(totalExpected - simulatedScore + 7))),
      questionOrderPlan: {
        recommendedOrder:
          bracket.code === 'foundation'
            ? 'Q1–7 → Q9–10 → Q12–13 → 【立即涂卡】 → Q15–17（重拿 43 分大仓）→ Q18(1)/19(1) → 回补 Q8/11/14'
            : 'Q1–14（8/11/14 超时即折角跳过）→ 【立即涂卡】 → Q15–17 → Q18 → Q19(1)(2) → 回头清理标记题 + 复查',
        reason:
          bracket.code === 'foundation'
            ? '你当前阶段最大丢分点是选填压轴耗尽心力导致 Q15–17 会做却匆忙算错，先锁 Q15–17 是最稳提分结构。'
            : '按卷序推进可保持解题惯性，但通过 Q8/11/14 硬止损线防止“小分卡死大题”。',
        triggersToSwitch: '任一选填题思考 150 秒仍未列出核心式子 → 画圈跳过进入下一题块。',
      },
      segments: segs,
      abandonLines: [
        {
          questionTag: '单选第 8 题 / 填空第 14 题',
          triggerCondition: '单题停滞 > 4 分钟或求导/构造试错超 2 次无化简趋势',
          fallbackAction: '用极端值/边界值盲选一个最合理项，立刻转入第 15–17 大题，保大题 43 分稳态。',
          pointsSavedEstimate: 10,
        },
        {
          questionTag: '多选第 11 题（压轴多选）',
          triggerCondition: 'C、D 两个复杂选项需额外花 3 分钟逐一验算且无绝对把握',
          fallbackAction: '只选已严密证明正确的 1–2 个选项稳拿 2–4 分（四川新高考多选按对选个数按比例给分，错选 0 分）。',
          pointsSavedEstimate: 4,
        },
        {
          questionTag: '第 19 题第 (2)/(3) 问',
          triggerCondition: '距离收卷 ≤ 14 分钟仍未看清数列/构造递推本质',
          fallbackAction: '写出第(1)问满分 + 第(2)问前两行引理铺垫分，转回全卷 15–17 题核算代数计算失误。',
          pointsSavedEstimate: 8,
        },
      ],
      checkCadence: [
        {
          phaseLabel: '开考第 44 分钟节点',
          minuteMark: '44:00',
          actions: ['选填 1–14 无论是否全破必须清盘，涂完机读卡 1–11 题，立即进入大题 Q15。'],
        },
        {
          phaseLabel: '开考第 80 分钟节点',
          minuteMark: '80:00',
          actions: ['Q15–17 前三道大题收尾完成，核查每题最终数与单位/区间，切入双压轴 Q18/19。'],
        },
        {
          phaseLabel: '考前最后 8 分钟铁律',
          minuteMark: '112:00 – 120:00',
          actions: ['停攻新压轴，逐题对标答题卡号核对机读卡、填空符号、15–17 题计算步骤。'],
        },
      ],
      draftAndCardRules: [
        {
          id: 'math-d1',
          category: '草稿分区',
          ruleTitle: '草稿纸对折两次分 8 格按题号书写',
          detail: '左上方写选填计算、中下按 15/16/17 编号竖排算式，回头检查只需 5 秒定位原算式核错。',
        },
        {
          id: 'math-d2',
          category: '涂卡节点',
          ruleTitle: '第 44 分钟做完选填立刻涂卡',
          detail: '避免最后 2 分钟铃声催促下串行涂错；若后续重补某道跳跃选填题，改卡用橡皮擦净重描。',
        },
        {
          id: 'math-d3',
          category: '心态与改选',
          ruleTitle: '多选题“宁少勿错”，禁止临场感性翻盘',
          detail: '没有反例证据绝不新增未证选项；草稿检验优先于直觉猜测。',
        },
      ],
      personalizedAlerts,
    };
  }

  if (paperId === 'phy') {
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
    const segs = buildSegmentsWithTimeline(raw);
    return {
      paperId,
      title: meta.title,
      subtitle: meta.subtitle,
      totalMinutes: 75,
      fullScore: 100,
      currentBaselineScore,
      simulatedScore,
      targetBracketLabel: bracket.label,
      predictedExecutionBonus: Math.max(3, Math.min(12, Math.round(segs.reduce((a, b) => a + b.expectedTargetPoints, 0) - simulatedScore + 5))),
      questionOrderPlan: {
        recommendedOrder: 'Q1–10（多选保一半不硬凑）→ 【涂卡】 → Q11–12 实验 → Q13–14 → Q15(1)(2)',
        reason: '75 分钟节奏极紧凑，先涂卡稳心，再按大题梯次稳拿原始方程步骤分。',
        triggersToSwitch: '单选第 7 题超 2.5 分钟、多选不确定项超 3 分钟、大题某小问卡死 4 分钟均立即折角切换。',
      },
      segments: segs,
      abandonLines: [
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
      ],
      checkCadence: [
        {
          phaseLabel: '开考第 26 分钟',
          minuteMark: '26:00',
          actions: ['完成 Q1–10 客观题涂卡，进入实验题读数精确校验。'],
        },
        {
          phaseLabel: '开考第 58 分钟',
          minuteMark: '58:00',
          actions: ['Q13–14 必须收尾，至少保证在最后 17 分钟内开写 Q15(1)(2)。'],
        },
        {
          phaseLabel: '考前最后 5 分钟',
          minuteMark: '70:00 – 75:00',
          actions: ['统一检查 g 取值、实验有效数字位数、电磁方向正负号与答题卡对应关系。'],
        },
      ],
      draftAndCardRules: [
        {
          id: 'phy-d1',
          category: '草稿分区',
          ruleTitle: '物理草稿先画大示意图再列式',
          detail: '圆周/复合场题示意图占一格画大半径与圆心角，比在原题小图里挤画几何关系准确率高 3 倍。',
        },
        {
          id: 'phy-d2',
          category: '涂卡节点',
          ruleTitle: '第 26 分钟完成 10 道选择题即时涂卡',
          detail: '防止后半段做大题时心理紧张遗漏涂卡。',
        },
        {
          id: 'phy-d3',
          category: '心态与改选',
          ruleTitle: '先量纲检验再决定是否动计算答案',
          detail: '算得代数式先查量纲（如 [v]=m/s），量纲对则大概率无需重写，量纲错必查中间漏乘系数。',
        },
      ],
      personalizedAlerts,
    };
  }

  if (paperId === 'chem') {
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
        questionRange: '15 题（14–15分）',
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
        questionRange: '16 题（14–15分）',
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
        questionRange: '17 题（14–15分）',
        fullPoints: 15,
        expectedTargetPoints: bracket.code === 'foundation' ? 8 : bracket.code === 'control' ? 11 : 13,
        allocatedMinutes: 12,
        stopLossMinutes: 13,
        focusRule: '盖斯定律先圈标明物质聚集状态 (g)/(l)/(s) 与 ΔH 正负号；Kp 平衡先画“三段式 + 压强/投料比换算”。',
        abandonRule: '多重并行反应 Kp 方程组卡超 3 分钟立即转写有机推断题，保证有机前 4 空稳拿！',
        checkRule: '核查热化学方程计量数是否与 ΔH 单位 kJ/mol 匹配。',
        priorityLevel: 'steady_gain',
      },
      {
        id: 'chem-s6',
        label: '有机推断与结构 + 涂卡方程式全扫',
        questionRange: '18 题 + 终审（15分）',
        fullPoints: 15,
        expectedTargetPoints: bracket.code === 'foundation' ? 9 : bracket.code === 'control' ? 12 : 14,
        allocatedMinutes: 15,
        stopLossMinutes: 15,
        focusRule: '碳数不饱和度前后一比直接定框架；写反应方程式绝对不漏小分子 H2O/HX/ROH！最后留 3 分钟专查“↑↓/可逆/杂化/同分异构体碳多算漏氢”。',
        abandonRule: '最后一步逆向多步合成路线若想不出，只写前 1–2 步标准转换（卤代→醇→醛→酸）拿过程分。',
        checkRule: '收卷前扫一遍所有有机结构简式：检查每一个碳是否为 4 价！',
        priorityLevel: 'must_secure',
      },
    ];
    const segs = buildSegmentsWithTimeline(raw);
    return {
      paperId,
      title: meta.title,
      subtitle: meta.subtitle,
      totalMinutes: 75,
      fullScore: 100,
      currentBaselineScore,
      simulatedScore,
      targetBracketLabel: bracket.label,
      predictedExecutionBonus: Math.max(3, Math.min(11, Math.round(segs.reduce((a, b) => a + b.expectedTargetPoints, 0) - simulatedScore + 5))),
      questionOrderPlan: {
        recommendedOrder: 'Q1–14（22 分钟内清场并涂卡）→ 有机/原理（稳拿手）或 按 Q15–18 顺序（卡算式立刻跳）',
        reason: '化学 4 道大题阅读量极大但设问彼此独立，切忌死盯一道工艺流程卡死导致最后简单的有机前 4 空没写完。',
        triggersToSwitch: '任一大题某一小问计算（如 Ksp、Kp 或同分异构体）停滞超 2.5 分钟立刻跳过。',
      },
      segments: segs,
      abandonLines: [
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
      ],
      checkCadence: [
        {
          phaseLabel: '开考第 22 分钟',
          minuteMark: '22:00',
          actions: ['完成 Q1–Q14 涂卡，进入四大题战区（每大题控制在 11–13 分钟内）。'],
        },
        {
          phaseLabel: '开考第 60 分钟',
          minuteMark: '60:00',
          actions: ['无论前三道大题计算是否卡顿，必须进入第 18 题有机，绝不留白送分空！'],
        },
        {
          phaseLabel: '考前最后 3 分钟',
          minuteMark: '72:00 – 75:00',
          actions: ['碳四价核查、化学式大小写、状态符号↑↓与加热催化剂条件全局扫描。'],
        },
      ],
      draftAndCardRules: [
        {
          id: 'chem-d1',
          category: '草稿分区',
          ruleTitle: '盖斯定律/三段式专用独立算区',
          detail: '每次目标反应加减倍乘均用箭头标明倍乘数（×2, ×-1），避免只心算符号看反。',
        },
        {
          id: 'chem-d2',
          category: '涂卡节点',
          ruleTitle: '第 22 分钟立刻涂完 14 题机读卡',
          detail: '后续四大题全为主观填空，早涂完卡可彻底告别串号恐慌。',
        },
        {
          id: 'chem-d3',
          category: '心态与改选',
          ruleTitle: '方程式配平最后一步必核对“原子+总电荷”',
          detail: '离子反应写完必数左右两边总电荷与 O 原子数目，3 秒揪出配平错漏。',
        },
      ],
      personalizedAlerts,
    };
  }

  if (paperId === 'bio') {
    const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = [
      {
        id: 'bio-s1',
        label: '全部单项选择题（Q1–Q15/16）',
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
        questionRange: '大题 1（10–12分）',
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
        checkRule: '逐字检查教材专有名词无错别字（如“突触”不是“突处”，“类囊体”不是“类囊膜”，“褪黑素/胰高血糖素”）。',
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
        abandonRule: '致死配子或复杂三对基因倒推超过 5 分钟算不清，跳过最后一空去把选修/生态工程题满分锁进口袋！',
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
    const segs = buildSegmentsWithTimeline(raw);
    return {
      paperId,
      title: meta.title,
      subtitle: meta.subtitle,
      totalMinutes: 75,
      fullScore: 100,
      currentBaselineScore,
      simulatedScore,
      targetBracketLabel: bracket.label,
      predictedExecutionBonus: Math.max(3, Math.min(10, Math.round(segs.reduce((a, b) => a + b.expectedTargetPoints, 0) - simulatedScore + 4))),
      questionOrderPlan: {
        recommendedOrder: '全部单选（≤20 min）→ 【涂卡】 → 代谢 + 生态/生物工程（高稳拿）→ 稳态实验设计 → 遗传计算大题',
        reason: '生物“会写但被阅卷扣文字分”最致命！压紧选择用时并把遗传压轴放在稳拿全分题之后，保证字字落点精准。',
        triggersToSwitch: '遗传大题多对基因致死分支推导超 4 分钟无明确比例 → 先取前 2 空直接去写生态与工程送分大题。',
      },
      segments: segs,
      abandonLines: [
        {
          questionTag: '遗传题最后一问复杂致死/三对连锁概率空',
          triggerCondition: '配子拆分连续算出异常分母耗时 > 4 分钟',
          fallbackAction: '保住前几空显隐性判定、亲本基因型与杂交方案思路分，把时间用来把其他 4 道大题的“对照/单一变量/因果词”写全。',
          pointsSavedEstimate: 5,
        },
      ],
      checkCadence: [
        {
          phaseLabel: '开考第 20 分钟',
          minuteMark: '20:00',
          actions: ['全部选择题涂卡完毕，转入主观题精准套模板阶段。'],
        },
        {
          phaseLabel: '开考第 52 分钟',
          minuteMark: '52:00',
          actions: ['生态/代谢/稳态全拿分部分清盘，切入遗传推理与大题终审。'],
        },
        {
          phaseLabel: '考前最后 4 分钟',
          minuteMark: '71:00 – 75:00',
          actions: ['逐行扫描长填空因果闭环、“男孩患病 vs 患病男孩”口径、黑体字错别字。'],
        },
      ],
      draftAndCardRules: [
        {
          id: 'bio-d1',
          category: '草稿分区',
          ruleTitle: '净/真光合三行对齐式与单基因概率拆分栏',
          detail: '光合写“总=净+呼吸”对应数值，遗传每对基因分栏算好比例再用乘法。',
        },
        {
          id: 'bio-d2',
          category: '涂卡节点',
          ruleTitle: '第 20 分钟做完即涂，留 55 分钟打采分文字',
          detail: '生物选择题快而不乱，文字大题必须写得像教材参考答案一样完整。',
        },
        {
          id: 'bio-d3',
          category: '心态与改选',
          ruleTitle: '不拿感觉改教材原话题',
          detail: '选择题若有一项明显符合教材黑体字原句表述，除非找错主语，绝不临场改错。',
        },
      ],
      personalizedAlerts,
    };
  }

  // lizong150 (300 pts / 150 min)
  const raw: Omit<ExamStrategySegment, 'orderIdx' | 'cumulativeEndMinute'>[] = [
    {
      id: 'lz-s1',
      label: '第一战区：生物单选 Q1–Q6 + 化学单选 Q7–Q13',
      questionRange: '1 – 13 题（78分）',
      fullPoints: 78,
      expectedTargetPoints: bracket.code === 'foundation' ? 54 : bracket.code === 'control' ? 63 : 72,
      allocatedMinutes: 22,
      stopLossMinutes: 2,
      focusRule: '生+化选择必须高节奏推进（均值 <1.6 min/题），为后段物理大题抢出充足草稿时间。',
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
      allocatedMinutes: 20,
      stopLossMinutes: 3,
      focusRule: '前 40–42 分钟必须完成全部 21 道选择题并全部涂卡完毕！物理多选 Q19–21 保底拿确定一半，不恋战！',
      abandonRule: '第 42 分钟强制清盘 21 题机读卡，Q18/21 超时先估算蒙填。',
      checkRule: '42 分钟死线完成 1–21 机读卡全涂！',
      priorityLevel: 'steady_gain',
    },
    {
      id: 'lz-s3',
      label: '第三战区：物理实验 & 物理首道解答 + 生物稳拿大题',
      questionRange: '物理 22–24 + 生物大题（约 72分）',
      fullPoints: 72,
      expectedTargetPoints: bracket.code === 'foundation' ? 48 : bracket.code === 'control' ? 57 : 65,
      allocatedMinutes: 40,
      stopLossMinutes: 12,
      focusRule: '先把物理“实验读数+第一道简单计算”与生物“代谢/生态/调节+选修”这些最稳口袋分全部装好！',
      abandonRule: '遗传复杂计算留到后段，物理第二道大题先取前(1)(2)问。',
      checkRule: '生物检查黑体术语，物理检查单位 SI 与读数有效数字。',
      priorityLevel: 'must_secure',
    },
    {
      id: 'lz-s4',
      label: '第四战区：化学三大核心大题（流程/原理/实验 + 选做）',
      questionRange: '化学大题（58分）',
      fullPoints: 58,
      expectedTargetPoints: bracket.code === 'foundation' ? 35 : bracket.code === 'control' ? 43 : 51,
      allocatedMinutes: 36,
      stopLossMinutes: 11,
      focusRule: '每个化学大题卡在 10–11 分钟左右，遇到 Ksp/Kp 复杂数值硬算超过 2.5 分钟立刻留算式跳写下一题。',
      abandonRule: '不纠结选做题冷门晶胞空间几何数值化简，拿满配位/杂化/有机前半段基础分。',
      checkRule: '扫描所有化学方程式↑↓、可逆符号、反应条件。',
      priorityLevel: 'steady_gain',
    },
    {
      id: 'lz-s5',
      label: '第五战区：物理压轴 & 遗传难空冲刺 + 终审',
      questionRange: '压轴收割 & 复查（44分）',
      fullPoints: 44,
      expectedTargetPoints: bracket.code === 'foundation' ? 14 : bracket.code === 'control' ? 22 : bracket.code === 'sprint985' ? 30 : 37,
      allocatedMinutes: 32,
      stopLossMinutes: 10,
      focusRule: '前 24 分钟拆解物理压轴(1)(2)问物理过程方程 + 遗传大题框架分；最后 8 分钟全卷三科机读卡与计算复核！',
      abandonRule: '最后 8 分钟停笔算压轴终问，全心护盘已拿下的 200+ 基础分。',
      checkRule: '核对三科大题是否全部答在对应框内，绝无窜区！',
      priorityLevel: 'selective_cap',
    },
  ];
  const segs = buildSegmentsWithTimeline(raw);
  return {
    paperId,
    title: meta.title,
    subtitle: meta.subtitle,
    totalMinutes: 150,
    fullScore: 300,
    currentBaselineScore,
    simulatedScore,
    targetBracketLabel: bracket.label,
    predictedExecutionBonus: Math.max(8, Math.min(26, Math.round(segs.reduce((a, b) => a + b.expectedTargetPoints, 0) - simulatedScore + 9))),
    questionOrderPlan: {
      recommendedOrder: '生物+化学单选 → 物理单/多选 → 【42 分钟全涂卡】 → 物理实验+计算24 → 生物大题 → 化学大题 → 物理压轴/遗传终问',
      reason: '理综 150 分钟最大的败因是“物理卡太久导致化学/生物大题空白送分”。用 42 分钟客观红线与“先易后难切科”锁死高分底线。',
      triggersToSwitch: '第 42 分钟必须完成 1–21 全部选择题；后续任一压轴小问超过 4 分钟毫无进展立即切科。',
    },
    segments: segs,
    abandonLines: [
      {
        questionTag: '选择题第 21 题（物理多选压轴）',
        triggerCondition: '到达开考第 40 分钟红线仍算不清 C、D 选项',
        fallbackAction: '只涂稳当的 1–2 项立省 4 分钟，守住全卷 42 分钟客观清场铁律！',
        pointsSavedEstimate: 10,
      },
      {
        questionTag: '物理第 25 题(3)问 & 化学 Ksp 多步复杂除算',
        triggerCondition: '距离收卷 ≤ 18 分钟且前面还有化学/生物文字空未清扫',
        fallbackAction: '物理写出动量/磁场半径原始式停算，迅速将时间兑现给更稳的生物文字简答与化学有机空。',
        pointsSavedEstimate: 12,
      },
    ],
    checkCadence: [
      {
        phaseLabel: '第 42 分钟客观清盘线',
        minuteMark: '42:00',
        actions: ['1–21 题机读卡 100% 涂完核齐，绝不拖入第 45 分钟后。'],
      },
      {
        phaseLabel: '第 105 分钟主力大题线',
        minuteMark: '105:00',
        actions: ['物/化/生稳拿分中档大题必须清盘完毕，进入最后压轴抢分与选做收尾。'],
      },
      {
        phaseLabel: '考前最后 8 分钟铁律',
        minuteMark: '142:00 – 150:00',
        actions: ['全卷三科答题框错位检查 + 机读卡核对 + 化学方程符号与物理正负号核查。'],
      },
    ],
    draftAndCardRules: [
      {
        id: 'lz-d1',
        category: '草稿分区',
        ruleTitle: '草稿纸按物 / 化 / 生三栏分隔防止看串数字',
        detail: '理综三科同时动笔时尤其忌讳混乱涂画，各科专用 1 列草稿栏。',
      },
      {
        id: 'lz-d2',
        category: '涂卡节点',
        ruleTitle: '42 分钟节点统一完成 21 题机读卡',
        detail: '150 分钟高强度考试最易在铃响前手忙脚乱串涂多选题。',
      },
      {
        id: 'lz-d3',
        category: '心态与改选',
        ruleTitle: '跨科切换时强制清零上一题情绪',
        detail: '物理压轴没想通立即深呼吸 3 秒，把大脑彻底切回化学/生物模式，避免带着焦躁算错送分题。',
      },
    ],
    personalizedAlerts,
  };
}
