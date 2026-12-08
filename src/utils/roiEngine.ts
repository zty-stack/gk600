import {
  ALL_CHAPTERS,
  CHAP_TO_LESSON,
  DailyTaskItem,
  LESSON_MAP,
  LESSON_ORDER,
  MASTERY_750_LESSON_IDS,
  REAL_EXAMS,
  SICHUAN_DRILLS,
  SICHUAN_QUESTION_BLUEPRINTS,
  SUBJECTS,
  TEXTBOOK_MAP,
  clamp,
  getTasksForDate,
  isOfficialOrSupplementItem,
  mergeRealExamsWithInjected,
} from '../data/curriculum';
import {
  ChapterItem,
  KcRoiCalibration,
  RealExamItem,
  SichuanDrillItem,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { buildUnifiedKnowledgeTelemetrySnapshot } from './unifiedDataLayer';

export interface RoiTargetItem {
  id: string; // `${chapId}:${ptIdx}`
  subj: SubjectKey;
  subjName: string;
  subjShort: string;
  chapId: string;
  chapName: string;
  ptIdx: number;
  pointText: string;
  questionTypeLabel: string;
  lessonId?: string;
  lessonNo?: string;
  lessonTitle?: string;
  masteryLevel: 0 | 1 | 2;
  masteryLabel: '未掌握' | '模糊' | '已掌握';
  // Explicit 5-input ROI formula: gainPerMin = f * e * s * (1 - m) / t * marginalFactor
  examFreq: number; // f: 考频（次/卷）
  realAppearances: number; // 真题与特训库命中题数
  errorRate: number; // e: 个人错误率（0~1，按 KC 聚合 + 冷启动同龄先验）
  peerPriorErr: number; // 冷启动同龄先验错误率
  isColdStart: boolean; // 是否处于冷启动先验阶段
  errorBasis: string; // 错误率来源说明
  itemScore: number; // s: 单题分值（分）
  itemTypeDesc: string; // 对应主流题型
  masteryRatio: number; // m: 当前掌握度（0~1）
  confidencePct: number; // 把握度（Math.round(m * 100)）
  costHours: number; // 掌握耗时（小时）
  costMins: number; // t: 掌握耗时（分钟，历史从不会到稳定做对中位 / 题型基线）
  timeBasis: string; // 耗时来源说明
  marginalFactor: number; // 按 KC 设定的边际递减系数 (0~1)
  kcMarginalCapPerMin: number; // 按 KC 设定的每分钟期望增分上限
  marginalStatus: string; // 边际收益状态说明
  expectedGain: number; // 预计+分 = f * e * s * (1 - m) * marginalFactor
  expectedGainTier?: '高' | '中' | '低';
  gainPerMin: number; // 每分钟期望增分（分/分钟）
  roi: number; // 提分效率（分/时 = gainPerMin * 60）
  roiPercentileLabel?: '前 20%' | '前 50%' | '一般';
  calibrationCount: number; // 已闭环小测校准次数
  isHard750: boolean;
  isLessonDone: boolean;
  unmasteredWrongs: number;
  empAttempts: number;
  empWrongs: number;
  matchedRealCount: number;
  matchedDrillCount: number;
  reasonTag: string;
  kcId?: string;
  textbookPages?: string;
  isPinnedFromTrend?: boolean;
}

export interface RoiScheduleComparison {
  budgetMins: number;
  roiTargets: RoiTargetItem[];
  sequentialTargets: RoiTargetItem[];
  roiTotalGain: number;
  roiTotalMins: number;
  seqTotalGain: number;
  seqTotalMins: number;
  extraGain: number;
  efficiencyLiftPct: number;
}

export interface RoiMicroQuizQuestion {
  id: string;
  sourceKind: 'drill' | 'quiz' | 'real';
  sourceLabel: string;
  stem: string;
  opts: string[];
  correctIdx: number;
  why: string;
  pitfall?: string;
  trapByOpt?: Record<number, string>;
}

const STOP_WORDS = new Set([
  '常见',
  '基本',
  '注意',
  '必须',
  '不要',
  '一定',
  '一般',
  '通过',
  '结合',
  '根据',
  '以及',
  '如果',
  '进行',
  '判断',
  '分析',
  '计算',
  '求解',
  '公式',
  '规律',
  '问题',
  '方法',
  '步骤',
  '情况',
  '条件',
  '结论',
  '概念',
  '关系',
  '作用',
  '影响',
  '变化',
  '应用',
  '考查',
  '题目',
  '选择题',
  '填空题',
  '解答题',
  '大题',
]);

function extractKeywords(text: string): string[] {
  const cleaned = text
    .replace(/[（）()【】[\]《》“”"'：:，,。；;、·\d]+/g, ' ')
    .trim();
  const tokens = cleaned
    .split(/\s+/)
    .flatMap((seg) => {
      if (seg.length <= 4) return [seg];
      const pieces: string[] = [seg];
      for (let i = 0; i <= seg.length - 2; i += 2) {
        pieces.push(seg.slice(i, i + 2));
      }
      return pieces;
    })
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && !STOP_WORDS.has(s));
  return Array.from(new Set(tokens)).slice(0, 8);
}

function extractQuestionTypeLabel(pointText: string, matchedDrill?: SichuanDrillItem): string {
  const colonIdx = pointText.search(/[：:]/);
  if (colonIdx > 1 && colonIdx <= 18) {
    return pointText.slice(0, colonIdx).trim();
  }
  if (matchedDrill?.tag) {
    return matchedDrill.tag;
  }
  const clean = pointText.replace(/^[①②③④⑤⑥⑦⑧⑨⑩\d.、\s]+/, '').trim();
  const firstClause = clean.split(/[，。；;]/)[0]?.trim() || clean;
  return firstClause.length > 18 ? `${firstClause.slice(0, 17)}…` : firstClause;
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const midVal = sorted[mid] ?? 0;
  if (sorted.length % 2 === 1) return midVal;
  return ((sorted[mid - 1] ?? midVal) + midVal) / 2;
}

function inferPointItemProfile(
  subj: SubjectKey,
  chap: ChapterItem,
  pointText: string
): {
  itemScore: number;
  itemTypeDesc: string;
  difficultyFactor: number;
  peerBaseErr: number;
  kcCapPerMin: number;
} {
  const txt = `${chap.name} ${pointText}`;
  const blueprint = SICHUAN_QUESTION_BLUEPRINTS[subj];

  // Realistic marginal single-question / scoring-unit values by subject & question type (Sichuan 3+1+2)
  if (chap.id === 'cn7') {
    return {
      itemScore: 5,
      itemTypeDesc: '作文分档提分点',
      difficultyFactor: 1.55,
      peerBaseErr: 0.44,
      kcCapPerMin: 0.16,
    };
  }
  if (chap.id === 'cn5') {
    return {
      itemScore: 2,
      itemTypeDesc: '名篇名句默写空',
      difficultyFactor: 0.65,
      peerBaseErr: 0.28,
      kcCapPerMin: 0.14,
    };
  }
  if (chap.id === 'en7') {
    return {
      itemScore: 4,
      itemTypeDesc: '读后续写采分链',
      difficultyFactor: 1.35,
      peerBaseErr: 0.46,
      kcCapPerMin: 0.16,
    };
  }
  if (chap.id === 'en6') {
    return {
      itemScore: 3,
      itemTypeDesc: '应用文写作要点',
      difficultyFactor: 1.15,
      peerBaseErr: 0.36,
      kcCapPerMin: 0.14,
    };
  }
  if (chap.id === 'en4') {
    return {
      itemScore: 1.5,
      itemTypeDesc: '完形语境填空题',
      difficultyFactor: 0.92,
      peerBaseErr: 0.34,
      kcCapPerMin: 0.12,
    };
  }
  if (chap.id === 'en5') {
    return {
      itemScore: 1.5,
      itemTypeDesc: '语法填空单空',
      difficultyFactor: 0.85,
      peerBaseErr: 0.32,
      kcCapPerMin: 0.12,
    };
  }
  if (chap.id === 'en3') {
    return {
      itemScore: 2.5,
      itemTypeDesc: '七选五逻辑衔接空',
      difficultyFactor: 0.88,
      peerBaseErr: 0.34,
      kcCapPerMin: 0.13,
    };
  }

  const isOpenCue = /解答|压轴|大题|流程|实验|计算|证明|探究|系谱|推断|翻译|论述|鉴赏|合成|平衡/.test(txt);
  const isMultiCue = /多选|双选|辨析|比较|综合/.test(txt);
  const targetType = isOpenCue ? 'open' : isMultiCue ? 'multi' : 'single';
  const bp = blueprint.find((b) => b.type === targetType) || blueprint[0];

  const SUBJECT_POINT_SCORE: Record<SubjectKey, { single: number; multi: number; open: number }> = {
    chinese: { single: 3, multi: 4, open: 5 },
    math: { single: 5, multi: 6, open: 8 },
    english: { single: 2.5, multi: 3, open: 4 },
    phy: { single: 4, multi: 6, open: 7 },
    chem: { single: 3, multi: 5, open: 6 },
    bio: { single: 3, multi: 5, open: 6 },
  };

  return {
    itemScore: SUBJECT_POINT_SCORE[subj][targetType],
    itemTypeDesc: bp?.subType ?? '综合题',
    difficultyFactor: targetType === 'open' ? 1.22 : targetType === 'multi' ? 1.05 : 0.9,
    peerBaseErr: targetType === 'open' ? 0.52 : targetType === 'multi' ? 0.42 : 0.31,
    kcCapPerMin: targetType === 'open' ? 0.22 : targetType === 'multi' ? 0.18 : 0.15,
  };
}

const POINT_ROI_CACHE = new WeakMap<WorkbenchState, Map<string, RoiTargetItem[]>>();

export function computeAllPointRoi(
  state: WorkbenchState,
  subjFilter?: SubjectKey
): RoiTargetItem[] {
  const filterKey = subjFilter || '__all__';
  let byFilter = POINT_ROI_CACHE.get(state);
  if (!byFilter) {
    byFilter = new Map();
    POINT_ROI_CACHE.set(state, byFilter);
  }
  const cached = byFilter.get(filterKey);
  if (cached) return cached;

  const mCap = clamp(state.engineConfig?.roiMCap ?? 0.84, 0.55, 0.96);
  const pinnedSet = new Set(state.pinnedRoiIds || []);
  const unified = buildUnifiedKnowledgeTelemetrySnapshot(state);
  const mergedExams = mergeRealExamsWithInjected(REAL_EXAMS);
  const allPapers = Object.values(mergedExams);
  const totalPapers = Math.max(1, allPapers.length);

  // Pre-index real exam items by chapId and lessonId
  const realByChap = new Map<string, RealExamItem[]>();
  const realByLesson = new Map<string, RealExamItem[]>();
  allPapers.forEach((p) => {
    const yrStr = String(p.year);
    p.items.forEach((it) => {
      if (!isOfficialOrSupplementItem(it, yrStr)) return;
      if (it.chapId) {
        const arr = realByChap.get(it.chapId) || [];
        arr.push(it);
        realByChap.set(it.chapId, arr);
      }
      if (it.lesson) {
        const arr = realByLesson.get(it.lesson) || [];
        arr.push(it);
        realByLesson.set(it.lesson, arr);
      }
    });
  });

  // Pre-index drills by chapId and lessonId
  const drillsByChap = new Map<string, SichuanDrillItem[]>();
  const drillsByLesson = new Map<string, SichuanDrillItem[]>();
  SICHUAN_DRILLS.forEach((d) => {
    if (d.chapId) {
      const arr = drillsByChap.get(d.chapId) || [];
      arr.push(d);
      drillsByChap.set(d.chapId, arr);
    }
    if (d.lessonId) {
      const arr = drillsByLesson.get(d.lessonId) || [];
      arr.push(d);
      drillsByLesson.set(d.lessonId, arr);
    }
  });

  const draftResults: (RoiTargetItem & { _uncappedRawGainPerMin: number })[] = [];

  const targetChapters = ALL_CHAPTERS.filter((ch) => !subjFilter || ch.subj === subjFilter);

  targetChapters.forEach((ch) => {
    const subj = ch.subj;
    const subMeta = SUBJECTS[subj];
    const lid = CHAP_TO_LESSON[ch.id];
    const lesson = lid ? LESSON_MAP[lid] : undefined;
    const kcNode = unified.kcGraph.byChapId[ch.id];
    const kcId = kcNode?.kcId || `KC-${subj.toUpperCase()}-${ch.id}`;
    const kcMetrics = kcNode ? unified.byKcId[kcNode.kcId] : undefined;
    const kcCalibration = state.roiCalibration?.[kcId];
    const isHard750 = !!lid && MASTERY_750_LESSON_IDS.has(lid);
    const isLessonDone = !!lid && !!state.lessons[lid];

    const baseScore = Number(state.base[subj]) || 0;
    const targetScore = Number(state.target[subj]) || subMeta.full;
    const subjGap = Math.max(0, targetScore - baseScore);
    const subjGapRatio = clamp(subjGap / Math.max(1, subMeta.full), 0, 1);

    // Collect real items & drills for this chapter/lesson
    const chapRealMap = new Map<string, RealExamItem>();
    (realByChap.get(ch.id) || []).forEach((it) => chapRealMap.set(it.id, it));
    if (lid) {
      (realByLesson.get(lid) || []).forEach((it) => {
        if (!it.chapId || it.chapId === ch.id) chapRealMap.set(it.id, it);
      });
    }
    const chapRealItems = Array.from(chapRealMap.values());

    const chapDrillMap = new Map<string, SichuanDrillItem>();
    (drillsByChap.get(ch.id) || []).forEach((d) => chapDrillMap.set(d.id, d));
    if (lid) {
      (drillsByLesson.get(lid) || []).forEach((d) => {
        if (!d.chapId || d.chapId === ch.id) chapDrillMap.set(d.id, d);
      });
    }
    const chapDrills = Array.from(chapDrillMap.values());

    // Lesson-level empirical accuracy from quiz, drills, real MCQs, wrongs, recall
    let lessonQuizAttempts = 0;
    let lessonQuizWrongs = 0;
    if (lesson) {
      lesson.quiz.forEach((_, qi) => {
        const rec = state.quiz[`${lesson.id}:${qi}`];
        if (rec) {
          lessonQuizAttempts += 1;
          if (!rec.ok) lessonQuizWrongs += 1;
        }
      });
    }

    let chapDrillAttempts = 0;
    let chapDrillWrongs = 0;
    chapDrills.forEach((d) => {
      const rec = state.drill[d.id];
      if (rec) {
        chapDrillAttempts += 1;
        if (!rec.ok) chapDrillWrongs += 1;
      }
    });

    let chapRealAttempts = 0;
    let chapRealWrongs = 0;
    chapRealItems.forEach((it) => {
      if (it.type === 'open') return;
      const rec = state.real[it.id];
      if (rec !== undefined) {
        chapRealAttempts += 1;
        const ok = Array.isArray(it.a)
          ? Array.isArray(rec) &&
            rec.length === it.a.length &&
            rec.every((v, idx) => v === (it.a as number[])[idx])
          : rec === it.a;
        if (!ok) chapRealWrongs += 1;
      }
    });

    const chapUnmasteredWrongs = state.wrongs.filter(
      (w) => !w.mastered && (w.chapId === ch.id || (lid && w.lessonId === lid) || w.kcId === kcId)
    );
    const recallScore = lid ? state.recallScores[lid]?.score : undefined;

    // Historical telemetry times on stably passed (ok === true) events for this KC
    const stableTelemetryMins = (kcMetrics?.events || [])
      .filter((ev) => ev.ok && ev.masteryClass === 'true_mastery' && ev.timeSec > 0)
      .map((ev) => clamp(Math.round((ev.timeSec * 12) / 60), 10, 60));

    // Pre-score keyword matches per point so chapter exam weight distributes accurately across points
    const ptMatches = ch.pts.map((pt, ptIdx) => {
      const kws = extractKeywords(pt);
      const matchedReal = chapRealItems.filter((it) => {
        const hay = `${it.subType || ''} ${(it.knowledgeTags || []).join(' ')} ${it.q}`;
        return kws.some((k) => hay.includes(k));
      });
      const matchedDrills = chapDrills.filter((d) => {
        const hay = `${d.tag} ${d.q}`;
        return kws.some((k) => hay.includes(k));
      });
      const matchedWrongs = chapUnmasteredWrongs.filter((w) => {
        const hay = `${w.source} ${w.q}`;
        return kws.some((k) => hay.includes(k));
      });

      const matchScore =
        1 +
        matchedReal.length * 0.14 +
        matchedDrills.length * 0.3 +
        matchedWrongs.length * 0.45 +
        (ptIdx === 0 ? 0.12 : ptIdx === 1 ? 0.06 : 0);

      return { kws, matchedReal, matchedDrills, matchedWrongs, matchScore };
    });

    const sumMatchScores = ptMatches.reduce((acc, m) => acc + m.matchScore, 0) || 1;
    const avgChapHrsPerPt = Math.max(0.28, ch.h / Math.max(3, ch.pts.length));
    const lessonHrsPerPt = lesson
      ? Math.max(0.25, lesson.mins / 60 / Math.max(4, ch.pts.length))
      : avgChapHrsPerPt;
    const rawBaseHours = avgChapHrsPerPt * 0.65 + lessonHrsPerPt * 0.35;

    ch.pts.forEach((pt, ptIdx) => {
      const matchInfo = ptMatches[ptIdx];
      if (!matchInfo) return;
      const { matchedReal, matchedDrills, matchedWrongs, matchScore } = matchInfo;
      const ptKey = `${ch.id}:${ptIdx}`;
      const masteryLevel = (state.pts[ptKey] || 0) as 0 | 1 | 2;
      const masteryLabel =
        masteryLevel === 2 ? '已掌握' : masteryLevel === 1 ? '模糊' : '未掌握';

      const profile = inferPointItemProfile(subj, ch, pt);

      // 1) 考频 f (次/卷): 2011–2026 真题统计 + 考纲分值权重
      const pointShare = matchScore / sumMatchScores;
      const effectiveChapW =
        ch.id === 'cn7' ? 18 : ch.id === 'en8' ? 16 : ch.id === 'en2' ? 20 : ch.w;
      const pointStakeOnPaper = effectiveChapW * pointShare;
      const freqFromWeight = pointStakeOnPaper / Math.max(1, profile.itemScore);
      const bankHitRate =
        (matchedReal.length > 0 ? matchedReal.length : chapRealItems.length / Math.max(3, ch.pts.length)) /
        totalPapers;
      const rawFreq = clamp(freqFromWeight * 0.8 + bankHitRate * 0.3, 0.18, 1.35);
      const examFreq = Math.round(rawFreq * 100) / 100;
      const realAppearances = Math.max(
        1,
        (matchedReal.length > 0 ? matchedReal.length : Math.round(chapRealItems.length / Math.max(3, ch.pts.length))) +
          matchedDrills.length
      );

      // 2) 个人错误率 e (0~1): KC 错题/模考聚合 + 冷启动同龄先验 + 贝叶斯闭环校准
      const peerPriorErr = Math.round(
        clamp(
          profile.peerBaseErr * (0.72 + 0.56 * subjGapRatio) + (isHard750 ? 0.08 : 0),
          0.16,
          0.78
        ) * 100
      ) / 100;

      let priorErr =
        masteryLevel === 2
          ? Math.min(0.12, peerPriorErr * 0.22)
          : masteryLevel === 1
          ? Math.max(0.22, peerPriorErr * 0.82)
          : Math.max(0.28, peerPriorErr * (1.02 + 0.25 * subjGapRatio));

      if (subjGap === 0 && masteryLevel !== 2) {
        priorErr *= 0.5;
      }

      let ptDrillAttempts = 0;
      let ptDrillWrongs = 0;
      matchedDrills.forEach((d) => {
        const rec = state.drill[d.id];
        if (rec) {
          ptDrillAttempts += 1;
          if (!rec.ok) ptDrillWrongs += 1;
        }
      });

      const kcEventAttempts = kcMetrics?.attempts || 0;
      const kcEventWrongs = kcMetrics?.wrongs || 0;
      const empAttempts = Math.max(
        kcEventAttempts,
        ptDrillAttempts * 2 + chapDrillAttempts + lessonQuizAttempts + chapRealAttempts
      );
      const empWrongs = Math.max(
        kcEventWrongs,
        ptDrillWrongs * 2 + chapDrillWrongs + lessonQuizWrongs + chapRealWrongs
      );

      const wrongCountForPoint =
        matchedWrongs.length > 0 ? matchedWrongs.length : Math.min(2, chapUnmasteredWrongs.length * 0.4);

      const isColdStart =
        empAttempts === 0 &&
        chapUnmasteredWrongs.length === 0 &&
        !kcCalibration &&
        typeof recallScore !== 'number';

      // Beta-Binomial Bayesian posterior: prior strength K = 4
      const PRIOR_STRENGTH = 4;
      const alpha0 = priorErr * PRIOR_STRENGTH;
      const beta0 = (1 - priorErr) * PRIOR_STRENGTH;
      let posteriorErr =
        (alpha0 + empWrongs + wrongCountForPoint * 1.4) /
        (alpha0 + beta0 + empAttempts + wrongCountForPoint * 1.4);

      const basisParts: string[] = [];
      if (isColdStart) {
        basisParts.push(`冷启动同龄先验 ${Math.round(peerPriorErr * 100)}%`);
      } else {
        basisParts.push(
          masteryLevel === 2
            ? '自评已熟'
            : masteryLevel === 1
            ? '自评模糊'
            : `自评未掌握(缺口${subjGap}分)`
        );
      }

      if (empAttempts > 0) {
        basisParts.push(`KC实测错 ${empWrongs}/${empAttempts}`);
      }
      if (wrongCountForPoint > 0) {
        basisParts.push(`待清错题 ${chapUnmasteredWrongs.length} 道`);
      }

      if (typeof recallScore === 'number') {
        if (recallScore < 65 && masteryLevel < 2) {
          posteriorErr = Math.min(0.95, posteriorErr + 0.08);
          basisParts.push(`回忆分 ${recallScore}`);
        } else if (recallScore >= 85 && masteryLevel === 2) {
          posteriorErr = Math.max(0.03, posteriorErr - 0.02);
        }
      }

      if (kcMetrics) {
        if (kcMetrics.pseudoMasteryCount > 0 || kcMetrics.helpRequestCount > 0) {
          posteriorErr = Math.min(
            0.95,
            posteriorErr +
              Math.min(
                0.15,
                kcMetrics.pseudoMasteryCount * 0.05 + kcMetrics.helpRequestCount * 0.04
              )
          );
          basisParts.push(`${kcId} 假会/求助摩擦`);
        }
        if (kcMetrics.weakPrereqKcIds.length > 0 && masteryLevel < 2) {
          posteriorErr = Math.min(0.95, posteriorErr + 0.06);
          basisParts.push(`前置 ${kcMetrics.weakPrereqKcIds[0]} 薄弱`);
        }
      }

      if (kcCalibration) {
        posteriorErr = clamp(
          posteriorErr * 0.35 + kcCalibration.calibratedErr * 0.65,
          0.03,
          0.94
        );
        basisParts.push(`闭环贝叶斯校准(${kcCalibration.sessionsCount}轮)`);
      }

      const errorRate = Math.round(clamp(posteriorErr, 0.03, 0.96) * 100) / 100;

      // 3) 当前掌握度 m ∈ [0.05, 0.95] (把握度 = Math.round(m * 100)%)
      const baseM = masteryLevel === 2 ? 0.86 : masteryLevel === 1 ? 0.52 : 0.16;
      let rawMastery = baseM;
      if (empAttempts > 0) {
        const empPassRate = 1 - empWrongs / empAttempts;
        const wEmp = clamp(empAttempts / (empAttempts + 4), 0.2, 0.6);
        rawMastery = rawMastery * (1 - wEmp) + empPassRate * wEmp;
      }
      if (kcMetrics && kcMetrics.pseudoMasteryCount > 0 && masteryLevel >= 1) {
        rawMastery = Math.max(0.18, rawMastery - kcMetrics.pseudoMasteryCount * 0.08);
      }
      if (wrongCountForPoint > 0) {
        rawMastery = Math.max(0.1, rawMastery - Math.min(0.22, wrongCountForPoint * 0.08));
      }
      if (kcCalibration) {
        rawMastery = clamp(
          rawMastery * 0.3 + kcCalibration.calibratedMastery * 0.7,
          0.06,
          0.95
        );
      }
      const masteryRatio = Math.round(clamp(rawMastery, 0.06, 0.95) * 100) / 100;
      const confidencePct = Math.round(masteryRatio * 100);

      // 4) 掌握耗时 t (分钟): 历史"从不会到稳定做对"中位 vs 题型基线
      let rawCostHours = rawBaseHours * profile.difficultyFactor + 0.06;
      if (isHard750) rawCostHours *= 1.3;
      if (isLessonDone) rawCostHours *= 0.85;
      if (masteryLevel === 1) rawCostHours *= 0.72;
      if (masteryLevel === 2) rawCostHours *= 0.55;
      if (wrongCountForPoint > 0 && masteryLevel < 2) rawCostHours *= 1.06;
      const baselineMins = Math.round(clamp(rawCostHours * 60, 12, 72));

      let costMins = baselineMins;
      let timeBasis = '题型基线耗时(冷启动)';

      if (kcCalibration && kcCalibration.completionMinsHistory.length > 0) {
        const med = computeMedian(kcCalibration.completionMinsHistory);
        costMins = Math.round(
          clamp(
            kcCalibration.completionMinsHistory.length >= 2
              ? med
              : 0.65 * med + 0.35 * baselineMins,
            8,
            75
          )
        );
        timeBasis = `历史稳态中位(${kcCalibration.completionMinsHistory.length}次)`;
      } else if (stableTelemetryMins.length > 0) {
        const med = computeMedian(stableTelemetryMins);
        costMins = Math.round(clamp(0.55 * med + 0.45 * baselineMins, 10, 75));
        timeBasis = `遥测稳态中位(${stableTelemetryMins.length}次)`;
      }

      const costHours = Math.round((costMins / 60) * 100) / 100;

      // 5) 边际递减与按 KC 上限 + 核心公式: 每分钟期望增分 = f * e * s * (1 - m) / t * marginalFactor
      const midCap = Math.max(0.5, mCap - 0.14);
      const lowCap = Math.max(0.4, mCap - 0.29);
      const masteryDiminishing =
        masteryRatio >= mCap
          ? 0.14
          : masteryRatio >= midCap
          ? 0.44
          : masteryRatio >= lowCap
          ? 0.75
          : 1.0;
      const rawExpectedGain = examFreq * errorRate * profile.itemScore * (1 - masteryRatio);
      const rawGainPerMin = rawExpectedGain / Math.max(1, costMins);
      const isPinnedFromTrend = pinnedSet.has(ptKey) || pinnedSet.has(kcId);

      draftResults.push({
        id: ptKey,
        subj,
        subjName: subMeta.name,
        subjShort: subMeta.short,
        chapId: ch.id,
        chapName: ch.name.replace(/^[^·]*·\s*/, ''),
        ptIdx,
        pointText: pt,
        questionTypeLabel: extractQuestionTypeLabel(pt, matchedDrills[0]),
        lessonId: lid,
        lessonNo: lesson?.no,
        lessonTitle: lesson?.title,
        masteryLevel,
        masteryLabel,
        examFreq,
        realAppearances,
        errorRate,
        peerPriorErr,
        isColdStart,
        errorBasis: basisParts.join(' · '),
        itemScore: profile.itemScore,
        itemTypeDesc: profile.itemTypeDesc,
        masteryRatio,
        confidencePct,
        costHours,
        costMins,
        timeBasis,
        marginalFactor: masteryDiminishing,
        kcMarginalCapPerMin: profile.kcCapPerMin,
        marginalStatus:
          masteryRatio >= mCap
            ? `高熟触及上限 m≥${Math.round(mCap * 100)}%(防无效重复)`
            : masteryRatio >= midCap
            ? '中熟边际递减(×0.44)'
            : '正常提分释放(100%)',
        expectedGain: Math.round(rawExpectedGain * masteryDiminishing * 100) / 100,
        gainPerMin: Math.round(rawGainPerMin * masteryDiminishing * 1000) / 1000,
        roi: 0,
        calibrationCount: kcCalibration?.sessionsCount || 0,
        isHard750,
        isLessonDone,
        unmasteredWrongs: chapUnmasteredWrongs.length,
        empAttempts,
        empWrongs,
        matchedRealCount: matchedReal.length || chapRealItems.length,
        matchedDrillCount: matchedDrills.length || chapDrills.length,
        reasonTag:
          isPinnedFromTrend
            ? '趋势预测汇入靶点'
            : wrongCountForPoint > 0 || empWrongs > 0
            ? '错题高发急补'
            : kcMetrics && kcMetrics.pseudoMasteryCount > 0
            ? '遥测假会修补'
            : isColdStart
            ? '冷启动同龄高危'
            : masteryLevel === 1
            ? '模糊临门一脚'
            : examFreq >= 0.65 && costMins <= 30
            ? '高频短耗性价比王'
            : '考纲必保得分点',
        kcId,
        textbookPages: kcNode?.textbookPages,
        isPinnedFromTrend,
        _uncappedRawGainPerMin: rawGainPerMin,
      });
    });
  });

  // Apply per-KC intra-KC saturation & marginal cap (越熟收益越低，同一 KC 内部第2/3点不重复虚高叠加)
  const groupedByKc = new Map<string, (RoiTargetItem & { _uncappedRawGainPerMin: number })[]>();
  draftResults.forEach((item) => {
    const key = item.kcId || item.chapId;
    const arr = groupedByKc.get(key) || [];
    arr.push(item);
    groupedByKc.set(key, arr);
  });

  const finalResults: RoiTargetItem[] = [];
  groupedByKc.forEach((group) => {
    group.sort((a, b) => b.gainPerMin - a.gainPerMin);
    group.forEach((item, rankInKc) => {
      const intraKcSaturation = 1 / (1 + 0.42 * rankInKc);
      const effectiveMarginalFactor =
        Math.round(item.marginalFactor * intraKcSaturation * 100) / 100;
      const rawPerMinAfterMarginal =
        item._uncappedRawGainPerMin * effectiveMarginalFactor;
      const cappedPerMin = Math.min(item.kcMarginalCapPerMin, rawPerMinAfterMarginal);
      const wasCapped = rawPerMinAfterMarginal > item.kcMarginalCapPerMin;

      const gainPerMin = Math.round(cappedPerMin * 1000) / 1000;
      const expectedGain =
        Math.round(cappedPerMin * item.costMins * 100) / 100;
      const expectedGainTier: '高' | '中' | '低' =
        expectedGain >= 0.45 ? '高' : expectedGain >= 0.22 ? '中' : '低';
      const roi = Math.round(gainPerMin * 60 * 10) / 10;

      const midCap = Math.max(0.5, mCap - 0.14);
      const marginalStatus =
        item.masteryRatio >= mCap
          ? `高熟限流 m≥${Math.round(mCap * 100)}%(防刷已会)`
          : wasCapped
          ? `触及 KC 上限(${item.kcMarginalCapPerMin.toFixed(2)}分/分)`
          : rankInKc > 0
          ? `同 KC 第${rankInKc + 1}点边际递减(×${effectiveMarginalFactor.toFixed(2)})`
          : item.masteryRatio >= midCap
          ? '中熟边际递减(×0.44)'
          : '100% 全额释放';

      const { _uncappedRawGainPerMin, ...cleanItem } = item;
      void _uncappedRawGainPerMin;
      finalResults.push({
        ...cleanItem,
        marginalFactor: effectiveMarginalFactor,
        marginalStatus,
        expectedGain,
        expectedGainTier,
        gainPerMin,
        roi,
      });
    });
  });

  const sortedResults = finalResults.sort((a, b) => {
    const aPin = a.isPinnedFromTrend && a.masteryRatio < mCap ? 0.025 : 0;
    const bPin = b.isPinnedFromTrend && b.masteryRatio < mCap ? 0.025 : 0;
    const aScore = a.gainPerMin + aPin;
    const bScore = b.gainPerMin + bPin;
    if (bScore !== aScore) return bScore - aScore;
    if (b.roi !== a.roi) return b.roi - a.roi;
    return b.expectedGain - a.expectedGain;
  });
  const totalSorted = Math.max(1, sortedResults.length);
  const taggedResults = sortedResults.map((item, idx) => ({
    ...item,
    roiPercentileLabel:
      idx < totalSorted * 0.2
        ? ('前 20%' as const)
        : idx < totalSorted * 0.5
        ? ('前 50%' as const)
        : ('一般' as const),
  }));
  byFilter.set(filterKey, taggedResults);
  return taggedResults;
}

/**
 * Automatically selects today's Top 5 highest-ROI knowledge points/question types.
 */
export function getTop5RoiTargets(
  state: WorkbenchState,
  subjFilter?: SubjectKey,
  distinctChapters = true
): RoiTargetItem[] {
  const all = computeAllPointRoi(state, subjFilter);
  const unmastered = all.filter((item) => item.masteryLevel < 2 && item.masteryRatio < 0.85);
  const pool = unmastered.length >= 5 ? unmastered : all;

  if (!distinctChapters) {
    return pool.slice(0, 5);
  }

  const picked: RoiTargetItem[] = [];
  const seenKcs = new Set<string>();
  const subjCounts: Partial<Record<SubjectKey, number>> = {};

  for (const item of pool) {
    if (picked.length >= 5) break;
    const kcKey = item.kcId || item.chapId;
    if (seenKcs.has(kcKey)) continue;
    if (!subjFilter && (subjCounts[item.subj] || 0) >= 2) continue;
    picked.push(item);
    seenKcs.add(kcKey);
    subjCounts[item.subj] = (subjCounts[item.subj] || 0) + 1;
  }

  if (picked.length < 5) {
    for (const item of pool) {
      if (picked.length >= 5) break;
      if (picked.some((p) => p.id === item.id)) continue;
      picked.push(item);
    }
  }

  return picked;
}

/**
 * Builds an instant 2~3 question micro-quiz matched to a target KC/chapter for closed-loop calibration.
 */
export function buildMicroQuizForRoiTarget(
  target: RoiTargetItem,
  state: WorkbenchState
): RoiMicroQuizQuestion[] {
  const questions: RoiMicroQuizQuestion[] = [];
  const seenStems = new Set<string>();

  const pushUnique = (q: RoiMicroQuizQuestion) => {
    const sig = q.stem.slice(0, 32);
    if (seenStems.has(sig)) return;
    seenStems.add(sig);
    questions.push(q);
  };

  // 1) Sichuan drills matching chapter / lesson
  const matchingDrills = SICHUAN_DRILLS.filter(
    (d) =>
      d.chapId === target.chapId ||
      (target.lessonId && d.lessonId === target.lessonId)
  ).sort((a, b) => Number(Boolean(state.drill[a.id])) - Number(Boolean(state.drill[b.id])));

  for (const d of matchingDrills) {
    if (questions.length >= 3) break;
    pushUnique({
      id: `drill:${d.id}`,
      sourceKind: 'drill',
      sourceLabel: `对标特训 · ${d.tag}`,
      stem: d.q,
      opts: d.opts,
      correctIdx: d.a,
      why: d.why,
      pitfall: d.pitfall,
      trapByOpt: d.traps,
    });
  }

  // 2) Lesson 3-tier self-quiz questions
  const targetLesson = target.lessonId ? LESSON_MAP[target.lessonId] : undefined;
  if (questions.length < 3 && targetLesson) {
    const lesson = targetLesson;
    lesson.quiz.forEach((q, qi) => {
      if (questions.length >= 3) return;
      const trapMap: Record<number, string> = {};
      q.traps?.forEach((tr) => {
        trapMap[tr.oi] = tr.t;
      });
      pushUnique({
        id: `quiz:${lesson.id}:${qi}`,
        sourceKind: 'quiz',
        sourceLabel: `第 ${lesson.no} 讲自测 Q${qi + 1}`,
        stem: q.q,
        opts: q.opts,
        correctIdx: q.a,
        why: q.why,
        trapByOpt: trapMap,
      });
    });
  }

  // 3) Single-choice real exam items matching chapter / lesson / subject
  if (questions.length < 3) {
    const mergedExams = mergeRealExamsWithInjected(REAL_EXAMS);
    const matchingReal: { year: number; it: RealExamItem }[] = [];
    Object.values(mergedExams).forEach((paper) => {
      const yrStr = String(paper.year);
      paper.items.forEach((it) => {
        if (!isOfficialOrSupplementItem(it, yrStr)) return;
        if (it.type !== 'single' || !it.opts || typeof it.a !== 'number') return;
        if (
          it.chapId === target.chapId ||
          (target.lessonId && it.lesson === target.lessonId)
        ) {
          matchingReal.push({ year: paper.year, it });
        }
      });
    });
    for (const { year, it } of matchingReal) {
      if (questions.length >= 3) break;
      pushUnique({
        id: `real:${it.id}`,
        sourceKind: 'real',
        sourceLabel: `${year} 真题第 ${it.no} 题`,
        stem: it.q,
        opts: it.opts!,
        correctIdx: it.a as number,
        why: it.why || '对照真题解析核对关键推导步骤',
      });
    }
  }

  // 4) Fallback same-subject drills if this chapter has <2 objective drills
  if (questions.length < 2) {
    const subjDrills = SICHUAN_DRILLS.filter((d) => d.subj === target.subj);
    for (const d of subjDrills) {
      if (questions.length >= 2) break;
      pushUnique({
        id: `drill:${d.id}`,
        sourceKind: 'drill',
        sourceLabel: `${target.subjName}同科巩固 · ${d.tag}`,
        stem: d.q,
        opts: d.opts,
        correctIdx: d.a,
        why: d.why,
        pitfall: d.pitfall,
        trapByOpt: d.traps,
      });
    }
  }

  return questions.slice(0, 3);
}

export interface ClosedLoopCalibrationResult {
  nextCalibration: KcRoiCalibration;
  nextPointMastery: 0 | 1 | 2;
  summary: {
    prevErrPct: number;
    nextErrPct: number;
    prevTimeMins: number;
    nextTimeMins: number;
    prevConfidencePct: number;
    nextConfidencePct: number;
    prevGainPerMin: number;
    nextGainPerMin: number;
    quizAccuracyPct: number;
  };
}

/**
 * Closed-loop Bayesian + EWMA + Historical Median calibration after completing an immediate KC micro-quiz.
 * Feeds real test improvements back into error rate e, mastery time t, and mastery m.
 */
export function computeClosedLoopCalibration(params: {
  target: RoiTargetItem;
  existing?: KcRoiCalibration;
  quizTotal: number;
  quizCorrect: number;
  elapsedMins: number;
  today: string;
  emaAlpha?: number;
  mCap?: number;
}): ClosedLoopCalibrationResult {
  const { target, existing, quizTotal, quizCorrect, today } = params;
  const alpha = clamp(params.emaAlpha ?? 0.3, 0.1, 0.6);
  const mCap = clamp(params.mCap ?? 0.84, 0.55, 0.96);
  const safeTotal = Math.max(1, quizTotal);
  const safeCorrect = clamp(quizCorrect, 0, safeTotal);
  const safeElapsed = Math.round(clamp(params.elapsedMins, 3, 90));

  const prevErr = existing?.calibratedErr ?? target.errorRate;
  const prevTimeMins = existing?.calibratedTimeMins ?? target.costMins;
  const prevMastery = existing?.calibratedMastery ?? target.masteryRatio;
  const prevGainPerMin = target.gainPerMin;

  const observedErr = (safeTotal - safeCorrect) / safeTotal;
  const passRatio = safeCorrect / safeTotal;

  // Exponential smoothing α (default 0.30) blended with Beta-Binomial posterior
  const K = 4;
  const alphaPrior = prevErr * K;
  const betaPrior = (1 - prevErr) * K;
  const bayesErr = (alphaPrior + (safeTotal - safeCorrect)) / (alphaPrior + betaPrior + safeTotal);
  const ewmaErr = (1 - alpha) * prevErr + alpha * observedErr;
  const nextErr = Math.round(clamp(0.35 * bayesErr + 0.65 * ewmaErr, 0.03, 0.94) * 100) / 100;

  // Update "unmastered -> stably correct" duration history and take α-smoothed median for t
  const effectiveMasteryRunMins =
    passRatio >= 0.67 ? safeElapsed : Math.min(75, Math.round(safeElapsed * 1.45));
  const nextHistory = [
    ...(existing?.completionMinsHistory || []),
    effectiveMasteryRunMins,
  ].slice(-12);
  const medMins = computeMedian(nextHistory);
  const nextTimeMins = Math.round(
    clamp(
      (1 - alpha) * prevTimeMins + alpha * medMins,
      8,
      75
    )
  );

  // Update mastery m & point mastery flag via exponential smoothing + pass check
  let nextMastery: number;
  let nextPointMastery: 0 | 1 | 2;
  if (passRatio >= 0.99) {
    nextMastery = clamp(Math.max((1 - alpha) * prevMastery + alpha * 0.95, 0.85), 0.1, 0.95);
    nextPointMastery = 2;
  } else if (passRatio >= 0.5) {
    nextMastery = clamp(Math.max((1 - alpha) * prevMastery + alpha * passRatio, 0.56), 0.1, 0.82);
    nextPointMastery = 1;
  } else {
    nextMastery = clamp((1 - alpha) * prevMastery + alpha * passRatio, 0.06, 0.48);
    nextPointMastery = target.masteryLevel === 2 ? 1 : 0;
  }
  nextMastery = Math.round(nextMastery * 100) / 100;

  // Compute updated gainPerMin under marginal cap
  const midCap = Math.max(0.5, mCap - 0.14);
  const lowCap = Math.max(0.4, mCap - 0.29);
  const nextDiminishing =
    nextMastery >= mCap
      ? 0.14
      : nextMastery >= midCap
      ? 0.44
      : nextMastery >= lowCap
      ? 0.75
      : 1.0;
  const nextRawGainPerMin =
    (target.examFreq * nextErr * target.itemScore * (1 - nextMastery)) /
    Math.max(1, nextTimeMins);
  const nextGainPerMin =
    Math.round(
      Math.min(target.kcMarginalCapPerMin, nextRawGainPerMin * nextDiminishing) * 1000
    ) / 1000;

  const kcId = target.kcId || `KC-${target.subj.toUpperCase()}-${target.chapId}`;
  const quizAccuracyPct = Math.round(passRatio * 100);

  const nextCalibration: KcRoiCalibration = {
    kcId,
    calibratedErr: nextErr,
    calibratedTimeMins: nextTimeMins,
    calibratedMastery: nextMastery,
    completionMinsHistory: nextHistory,
    sessionsCount: (existing?.sessionsCount || 0) + 1,
    totalQuizItems: (existing?.totalQuizItems || 0) + safeTotal,
    totalQuizCorrect: (existing?.totalQuizCorrect || 0) + safeCorrect,
    lastQuizScorePct: quizAccuracyPct,
    lastTrainedAt: today,
    calibrationNote: `第 ${(existing?.sessionsCount || 0) + 1} 轮小测 ${safeCorrect}/${safeTotal} (${safeElapsed}m)`,
  };

  return {
    nextCalibration,
    nextPointMastery,
    summary: {
      prevErrPct: Math.round(prevErr * 100),
      nextErrPct: Math.round(nextErr * 100),
      prevTimeMins,
      nextTimeMins,
      prevConfidencePct: Math.round(prevMastery * 100),
      nextConfidencePct: Math.round(nextMastery * 100),
      prevGainPerMin,
      nextGainPerMin,
      quizAccuracyPct,
    },
  };
}

/**
 * Compare unit-time score gain under identical daily study budget:
 * ROI Engine (greedy highest gain/min points) vs Sequential Chapter Order (lesson order 1..N).
 */
export function compareRoiVsSequential(
  state: WorkbenchState,
  budgetMins = 90,
  subjFilter?: SubjectKey
): RoiScheduleComparison {
  const all = computeAllPointRoi(state, subjFilter);
  const unmastered = all.filter((item) => item.masteryLevel < 2 && item.masteryRatio < 0.85);
  const pool = unmastered.length > 0 ? unmastered : all;

  const roiTargets: RoiTargetItem[] = [];
  const usedKcs = new Set<string>();
  let roiTotalMins = 0;

  for (const item of pool) {
    if (roiTargets.length >= 5) break;
    const kcKey = item.kcId || item.chapId;
    if (usedKcs.has(kcKey)) continue;
    if (roiTotalMins + item.costMins <= budgetMins || roiTargets.length === 0) {
      roiTargets.push(item);
      usedKcs.add(kcKey);
      roiTotalMins += item.costMins;
    }
  }

  const lessonRank = new Map<string, number>();
  LESSON_ORDER.forEach((id, idx) => lessonRank.set(id, idx));
  const chapRank = new Map<string, number>();
  ALL_CHAPTERS.forEach((c, idx) => chapRank.set(c.id, idx));

  const seqPool = pool.slice().sort((a, b) => {
    const la = a.lessonId ? (lessonRank.get(a.lessonId) ?? 999) : 999;
    const lb = b.lessonId ? (lessonRank.get(b.lessonId) ?? 999) : 999;
    if (la !== lb) return la - lb;
    const ca = chapRank.get(a.chapId) ?? 999;
    const cb = chapRank.get(b.chapId) ?? 999;
    if (ca !== cb) return ca - cb;
    return a.ptIdx - b.ptIdx;
  });

  const sequentialTargets: RoiTargetItem[] = [];
  let seqTotalMins = 0;
  for (const item of seqPool) {
    if (seqTotalMins + item.costMins <= budgetMins || sequentialTargets.length === 0) {
      sequentialTargets.push(item);
      seqTotalMins += item.costMins;
      if (seqTotalMins >= budgetMins) break;
    }
  }

  const roiTotalGain =
    Math.round(roiTargets.reduce((acc, x) => acc + x.expectedGain, 0) * 10) / 10;
  const seqTotalGain =
    Math.round(sequentialTargets.reduce((acc, x) => acc + x.expectedGain, 0) * 10) / 10;
  const extraGain = Math.round((roiTotalGain - seqTotalGain) * 10) / 10;
  const efficiencyLiftPct =
    seqTotalGain > 0 ? Math.round(((roiTotalGain - seqTotalGain) / seqTotalGain) * 100) : 0;

  return {
    budgetMins,
    roiTargets,
    sequentialTargets,
    roiTotalGain,
    roiTotalMins,
    seqTotalGain,
    seqTotalMins,
    extraGain,
    efficiencyLiftPct,
  };
}

/**
 * Generates daily tasks driven either by the Knowledge-Point ROI Engine ('roi')
 * or by traditional sequential chapter progression ('sequential').
 */
export function getRoiDailyTasks(
  dateStr: string,
  state: WorkbenchState,
  mode: 'roi' | 'sequential' = 'roi'
): DailyTaskItem[] {
  const baseTasks = getTasksForDate(dateStr, state, mode);
  if (mode === 'sequential') return baseTasks;

  const allRoi = computeAllPointRoi(state);
  const usedChaps = new Set<string>();

  return baseTasks.map((task) => {
    if (task.subj === 'mix') return task;
    const sk = task.subj as SubjectKey;
    const candidates = allRoi.filter((p) => p.subj === sk && p.masteryLevel < 2);
    const pick =
      candidates.find((p) => !usedChaps.has(p.chapId)) ||
      candidates[0] ||
      allRoi.find((p) => p.subj === sk);

    if (!pick) return task;
    usedChaps.add(pick.chapId);

    const tb = TEXTBOOK_MAP[pick.chapId];
    const sec = tb?.sections?.[0]?.replace(/^.*?[：:]/, '') || '';
    const hw = tb?.hw ? (tb.hw.length > 42 ? `${tb.hw.slice(0, 42)}…` : tb.hw) : '';

    return {
      ...task,
      chap: pick.chapId,
      lessonId: pick.lessonId,
      lessonNo: pick.lessonNo,
      name: `${pick.chapName} · ${pick.questionTypeLabel}`,
      full: `${pick.chapName} · ${pick.pointText}`,
      act: `高回报靶向（收益档：${pick.expectedGainTier || '中'} · 优先级 ${pick.roiPercentileLabel || '前 50%'} · 约 ${pick.costMins} 分钟）`,
      desc: `考点靶点：${pick.pointText}`,
      tbHint: sec || hw ? `教材：${sec || '本章'}${hw ? ` · 课后题：${hw}` : ''}` : task.tbHint,
      roiMeta: {
        pointId: pick.id,
        questionTypeLabel: pick.questionTypeLabel,
        roi: pick.roi,
        expectedGain: pick.expectedGain,
        costMins: pick.costMins,
        examFreq: pick.examFreq,
        errorRate: pick.errorRate,
        itemScore: pick.itemScore,
      },
    };
  });
}
