import {
  ALL_CHAPTERS,
  REAL_EXAMS,
  SUBJECTS,
  clamp,
  isOfficialOrSupplementItem,
} from '../data/curriculum';
import { MUNICIPAL_MOCKS } from '../data/municipalMocks';
import { QUESTION_GENES } from '../data/questionGenes';
import {
  ExamPredictionCard,
  ExamTrendTagStat,
  RealExamItem,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';

const FRAMING_EVOLUTION_MAP: Record<
  SubjectKey,
  { oldFrame: string; newFrame: string; contextShell: string }
> = {
  phy: {
    oldFrame: '已知初速度与粗糙斜面长度，纯代数求时间或位移单一模型',
    newFrame: '多阶段临界拼接 + 实际科研装置（质谱/电磁轨道炮/航天变轨）图表反推',
    contextShell: '新能源动能回收 / 深空探测器变轨 / 实验数据图像处理',
  },
  chem: {
    oldFrame: '常见课本物质简单制取与孤立平衡常数计算',
    newFrame: '绿色双碳工艺浸出流程 + 循环电极机理图 + Ksp/Kp 多平衡耦合定量判断',
    contextShell: '废旧锂电池梯次回收 / CO2 捕集催化还原 / 电化学合成高值化学品',
  },
  bio: {
    oldFrame: '孤立背诵代谢或遗传概念，单一纯合/杂合比例判断',
    newFrame: '真实基因定位电泳条带图 + 实验设计变量反问与原因论证长句填空',
    contextShell: '肿瘤靶向治疗信号通路 / 农作物耐盐碱抗逆机理 / 生态修复碳汇核算',
  },
  math: {
    oldFrame: '按固定套路代公式求导单调性或纯联立韦达计算',
    newFrame: '19 题少题量扩容深度 + 新定义情境迁移（集合/数列/信息熵/空间几何动态最值）',
    contextShell: '数字通信信号编码 / 人工智能迭代收敛 / 跨模块几何代数同构',
  },
  chinese: {
    oldFrame: '孤立摘抄文中词句与套路化中心思想概括',
    newFrame: '多文本互文比对辨析 + 陌生化古今视野思辨（技术效率与人文定力等二元张力）',
    contextShell: 'AI 创作与经典传承 / 地方文化遗产活化 / 科学与人文对话',
  },
  english: {
    oldFrame: '表层信息直接定位与机械完形语法空',
    newFrame: '隐含态度与言外之意深度推理 + 读后续写“微动作链+心理弧光”精细描写',
    contextShell: '跨文化社区互助 / 人工智能伦理讨论 / 生态科普长文语篇推断',
  },
};

function inferKnowledgeTopic(item: RealExamItem): string {
  if (item.knowledgeTags && item.knowledgeTags.length > 0) {
    return item.knowledgeTags[0];
  }
  const low = `${item.subType || ''} ${item.q} ${item.why}`.slice(0, 120);
  if (item.subj === 'phy') {
    if (/磁场|洛伦兹|质谱|回旋/.test(low)) return '带电粒子在磁场/复合场运动';
    if (/感应|导体棒|法拉第|安培/.test(low)) return '电磁感应单双杆与能量';
    if (/动量|碰撞|滑块|木板/.test(low)) return '板块模型与动量能量守恒';
    if (/万有引力|天体|卫星|变轨/.test(low)) return '天体运动与宇宙航行';
    if (/实验|螺旋测微|电表|伏安/.test(low)) return '力电实验读数与误差分析';
    return '牛顿运动定律与功能综合';
  }
  if (item.subj === 'chem') {
    if (/流程|浸出|滤渣|调节/.test(low)) return '无机化工流程与除杂控制';
    if (/原电池|电解|电极|离子交换/.test(low)) return '电化学新机理电池与膜迁移';
    if (/平衡|转化率|速率|kp|ksp/i.test(low)) return '化学平衡速率与 Kp/Ksp 定量';
    if (/滴定|ph|电离|水解/i.test(low)) return '水溶液离子平衡与滴定曲线';
    if (/有机|同分异构|官能团/.test(low)) return '有机合成推断与同分异构';
    return '阿伏伽德罗常数与元素周期律';
  }
  if (item.subj === 'bio') {
    if (/光合|呼吸|叶绿体|暗反应/.test(low)) return '光合呼吸代谢调控与曲线';
    if (/免疫|激素|突触|血糖|下丘脑/.test(low)) return '神经-体液-免疫稳态与实验';
    if (/基因|杂交|自由组合|伴性|系谱/.test(low)) return '遗传定律推理与基因定位';
    if (/种群|群落|生态|碳循环/.test(low)) return '生态系统稳定性与能量流动';
    if (/pcr|酶切|载体|克隆/i.test(low)) return '基因工程 PCR 与双酶切操作';
    return '细胞结构、物质运输与酶活性';
  }
  if (item.subj === 'math') {
    if (/导数|切线|极值|恒成立/.test(low)) return '导数与含参恒成立极值偏移';
    if (/椭圆|双曲线|抛物线|弦长/.test(low)) return '圆锥曲线定量轨迹与定点定值';
    if (/数列|递推|求和/.test(low)) return '数列递推放缩与新定义';
    if (/空间|立体|外接球|二面角/.test(low)) return '立体几何动态截面与向量';
    if (/概率|期望|正态|独立/.test(low)) return '概率分布列与统计决策';
    return '三角函数、向量与函数对称性';
  }
  if (item.subj === 'chinese') {
    if (/作文|立意|写作/.test(low)) return '二元思辨议论文写作';
    if (/古诗|鉴赏|意象/.test(low)) return '古代诗歌手法与情感炼字';
    if (/文言|翻译|断句/.test(low)) return '文言文人物传记断句实词';
    return '现代文深度思辨与论证分析';
  }
  if (/续写|continuation|作文|writing/i.test(low)) return '读后续写微描写与应用文';
  if (/完形|cloze/i.test(low)) return '语篇逻辑完形填空';
  return '阅读理解推理与主旨归纳';
}

const TREND_MATRIX_CACHE = new Map<string, ExamTrendTagStat[]>();

export function computeTrendTagMatrix(
  subjFilter: SubjectKey | 'all' = 'all'
): ExamTrendTagStat[] {
  const cached = TREND_MATRIX_CACHE.get(subjFilter);
  if (cached) return cached;

  const bucket = new Map<
    string,
    {
      tag: string;
      subj: SubjectKey;
      earlyCount: number;
      midCount: number;
      recentCount: number;
      years: Set<string>;
      lessons: Map<string, number>;
    }
  >();

  Object.entries(REAL_EXAMS).forEach(([yrStr, paper]) => {
    const yr = Number(yrStr);
    paper.items.forEach((item) => {
      if (!isOfficialOrSupplementItem(item, yrStr)) return;
      if (subjFilter !== 'all' && item.subj !== subjFilter) return;
      const topic = inferKnowledgeTopic(item);
      const key = `${item.subj}:${topic}`;
      if (!bucket.has(key)) {
        bucket.set(key, {
          tag: topic,
          subj: item.subj,
          earlyCount: 0,
          midCount: 0,
          recentCount: 0,
          years: new Set<string>(),
          lessons: new Map<string, number>(),
        });
      }
      const rec = bucket.get(key)!;
      if (yr <= 2016) rec.earlyCount += 1;
      else if (yr <= 2023) rec.midCount += 1;
      else rec.recentCount += 1;

      rec.years.add(yrStr);
      if (item.lesson) {
        rec.lessons.set(item.lesson, (rec.lessons.get(item.lesson) || 0) + 1);
      }
    });
  });

  // Also add municipal mock confirmation boost into recent weighting
  const muniHits = new Map<string, number>();
  Object.values(MUNICIPAL_MOCKS).forEach((paper) => {
    paper.items.forEach((item) => {
      if (subjFilter !== 'all' && item.subj !== subjFilter) return;
      const topic = inferKnowledgeTopic(item);
      const key = `${item.subj}:${topic}`;
      muniHits.set(key, (muniHits.get(key) || 0) + 1);
    });
  });

  const stats: ExamTrendTagStat[] = [];
  bucket.forEach((rec, key) => {
    const yrsSorted = Array.from(rec.years).sort((a, b) => Number(b) - Number(a));
    const has2025 = rec.years.has('2025');
    const has2026 = rec.years.has('2026');
    const muniBoost = muniHits.get(key) || 0;

    let momentumLabel: ExamTrendTagStat['momentumLabel'] = '考频相对平稳';
    if (rec.recentCount >= 4 || (rec.recentCount >= 2 && muniBoost >= 1)) {
      momentumLabel = '持续升温';
    } else if (rec.recentCount >= 2 && rec.midCount >= 3) {
      momentumLabel = '新高考稳态高频';
    } else if (!has2026 && (has2025 || rec.midCount >= 2)) {
      momentumLabel = '轮动回补窗口';
    }

    const heatScore = Math.round(
      rec.recentCount * 14 + rec.midCount * 4 + rec.earlyCount * 2 + muniBoost * 10
    );

    const matchedGene = QUESTION_GENES.find(
      (g) =>
        g.subj === rec.subj &&
        (rec.tag.includes(g.title.slice(0, 3)) ||
          g.triggerKeywords.some((kw) => rec.tag.includes(kw)))
    );

    let topLesson: string | undefined;
    let maxL = 0;
    rec.lessons.forEach((cnt, lid) => {
      if (cnt > maxL) {
        maxL = cnt;
        topLesson = lid;
      }
    });

    const evo = FRAMING_EVOLUTION_MAP[rec.subj];

    stats.push({
      tag: rec.tag,
      subj: rec.subj,
      earlyCount: rec.earlyCount,
      midCount: rec.midCount,
      recentCount: rec.recentCount,
      latestYears: yrsSorted.slice(0, 4),
      momentumLabel,
      heatScore,
      evolutionFrom: evo.oldFrame,
      evolutionTo: evo.newFrame,
      linkedGeneId: matchedGene?.id,
      linkedLessonId: topLesson || matchedGene?.lessonId,
      linkedRealYear: yrsSorted[0],
    });
  });

  const sorted = stats.sort((a, b) => b.heatScore - a.heatScore);
  TREND_MATRIX_CACHE.set(subjFilter, sorted);
  return sorted;
}

const PREDICTIONS_CACHE = new WeakMap<WorkbenchState, Map<string, ExamPredictionCard[]>>();

export function computeHighProbabilityPredictions(
  state: WorkbenchState,
  subjFilter: SubjectKey | 'all' = 'all'
): ExamPredictionCard[] {
  let bySubj = PREDICTIONS_CACHE.get(state);
  if (!bySubj) {
    bySubj = new Map();
    PREDICTIONS_CACHE.set(state, bySubj);
  }
  const cached = bySubj.get(subjFilter);
  if (cached) return cached;

  const tags = computeTrendTagMatrix(subjFilter);
  const cards: ExamPredictionCard[] = [];

  tags.slice(0, 18).forEach((t) => {
    const evo = FRAMING_EVOLUTION_MAP[t.subj];
    // Estimate student weakness for this subject/tag from mistakes and chapter mastery
    const subjWrongs = state.wrongs.filter((w) => !w.mastered && w.subj === t.subj);
    const tagMatchWrongs = subjWrongs.filter((w) =>
      `${w.q} ${w.source} ${w.why}`.includes(t.tag.slice(0, 3))
    ).length;

    const chaps = ALL_CHAPTERS.filter((c) => c.subj === t.subj);
    let lowPts = 0;
    let totalPts = 0;
    chaps.forEach((c) => {
      c.pts.forEach((_, pi) => {
        totalPts += 1;
        if ((state.pts[`${c.id}:${pi}`] || 0) < 2) lowPts += 1;
      });
    });
    const baseSubjWeak = totalPts > 0 ? Math.round((lowPts / totalPts) * 75) : 35;
    const personalWeaknessPct = clamp(
      baseSubjWeak + tagMatchWrongs * 14 + subjWrongs.length * 4,
      18,
      96
    );

    const baseHeat =
      t.momentumLabel === '持续升温'
        ? 89
        : t.momentumLabel === '新高考稳态高频'
          ? 83
          : t.momentumLabel === '轮动回补窗口'
            ? 77
            : 66;
    const freqRankScore = clamp(
      baseHeat + Math.min(9, Math.floor(t.recentCount / 2)),
      62,
      96
    );
    const compositePriority = Math.round(freqRankScore * 0.62 + personalWeaknessPct * 0.38);

    const trendRationale = `近 3 年（2024–2026）考纲题库已现 ${t.recentCount} 次、中期累积 ${t.midCount} 次；${
      t.momentumLabel === '轮动回补窗口'
        ? '2026 卷短暂轮空后近期考频存在回调关注窗口。'
        : '近年呈持续高频/跨科融合命题态势。'
    }`;

    cards.push({
      id: `pred:${t.subj}:${t.tag}`,
      rank: 0,
      subj: t.subj,
      title: `${SUBJECTS[t.subj].name} · ${t.tag}`,
      predictedType: t.momentumLabel,
      personalWeaknessPct,
      compositePriority,
      trendRationale,
      contextMigrationShell: evo.contextShell,
      framingEvolution: `${t.evolutionFrom} → ${t.evolutionTo}`,
      linkedGeneId: t.linkedGeneId,
      linkedLessonId: t.linkedLessonId,
      linkedRealYear: t.linkedRealYear,
    });
  });

  cards.sort((a, b) => b.compositePriority - a.compositePriority);
  const res = cards.slice(0, 12).map((c, idx) => ({ ...c, rank: idx + 1 }));
  bySubj.set(subjFilter, res);
  return res;
}
