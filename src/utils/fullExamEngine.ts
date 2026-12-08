import {
  SICHUAN_DRILLS,
  clamp,
  isOfficialOrSupplementItem,
  mergeRealExamsWithInjected,
  todayIso,
} from '../data/curriculum';
import type { MunicipalMockPaper } from '../data/municipalMocks';
import { findMatchedGeneForItem } from '../data/questionGenes';
import {
  FullSimItemGrade,
  FullSimPaper,
  FullSimPresetId,
  FullSimQuestion,
  FullSimulationRecord,
  RealExamItem,
  RealExamPaper,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';

export interface FullSimPresetMeta {
  id: FullSimPresetId;
  title: string;
  subtitle: string;
  subjScope: SubjectKey | 'lizong';
  totalMinutes: number;
  targetFullScore: number;
  checkpointMinutes: number[];
  targetItemCount: number;
}

export const FULL_SIM_DISCLAIMER =
  '本卷为按考纲题型权重抽题拼装的限时套题训练卷，用于做题节奏与手感校验（非完整真题原卷，权重分≠卷面分）。';

export const FULL_SIM_PRESETS: FullSimPresetMeta[] = [
  {
    id: 'math-sc2025',
    title: '四川新高考 · 数学限时套题训练卷',
    subtitle: '2025–2026 真题重组抽练 · 120 分钟计时 & 答题卡节奏校验',
    subjScope: 'math',
    totalMinutes: 120,
    targetFullScore: 150,
    checkpointMinutes: [44, 80, 112],
    targetItemCount: 16,
  },
  {
    id: 'phy-sc2026',
    title: '四川 3+1+2 · 物理限时套题训练卷',
    subtitle: '物理主干题 + 实验与复合场大题抽练 · 75 分钟节奏校验',
    subjScope: 'phy',
    totalMinutes: 75,
    targetFullScore: 100,
    checkpointMinutes: [26, 58, 70],
    targetItemCount: 14,
  },
  {
    id: 'chem-sc2026',
    title: '四川 3+1+2 · 化学限时套题训练卷',
    subtitle: '化学工艺流程/反应原理/有机推断抽练 · 75 分钟节奏校验',
    subjScope: 'chem',
    totalMinutes: 75,
    targetFullScore: 100,
    checkpointMinutes: [22, 60, 72],
    targetItemCount: 15,
  },
  {
    id: 'bio-sc2026',
    title: '四川 3+1+2 · 生物限时套题训练卷',
    subtitle: '生物稳态/实验设计/遗传大题抽练 · 75 分钟节奏校验',
    subjScope: 'bio',
    totalMinutes: 75,
    targetFullScore: 100,
    checkpointMinutes: [20, 52, 71],
    targetItemCount: 16,
  },
  {
    id: 'lizong-2025',
    title: '理综三科联考 · 限时套题训练卷',
    subtitle: '物化生联合限时套题训练（150 分钟 / 300 分）· 锻炼跨科切换节奏',
    subjScope: 'lizong',
    totalMinutes: 150,
    targetFullScore: 300,
    checkpointMinutes: [42, 105, 142],
    targetItemCount: 24,
  },
  {
    id: 'english-2025',
    title: '新课标 II 卷 · 英语限时套题训练卷',
    subtitle: '阅读/七选五/完形/语法填空/读后续写抽练 · 120 分钟节奏校验',
    subjScope: 'english',
    totalMinutes: 120,
    targetFullScore: 150,
    checkpointMinutes: [35, 75, 112],
    targetItemCount: 22,
  },
  {
    id: 'chinese-2025',
    title: '新课标 II 卷 · 语文限时套题训练卷',
    subtitle: '现代文/文言文/古诗/名句默写/作文抽练 · 150 分钟节奏校验',
    subjScope: 'chinese',
    totalMinutes: 150,
    targetFullScore: 150,
    checkpointMinutes: [45, 95, 142],
    targetItemCount: 16,
  },
  {
    id: 'cd-y1-mix',
    title: '川内名市诊断风格 · 限时套题训练卷',
    subtitle: '成绵德南泸宜诊断风格题组抽练 · 120 分钟节奏校验',
    subjScope: 'lizong',
    totalMinutes: 120,
    targetFullScore: 300,
    checkpointMinutes: [35, 85, 112],
    targetItemCount: 18,
  },
];

function extractOpenKeywords(item: RealExamItem): string[] {
  const gene = findMatchedGeneForItem(item);
  if (gene && gene.motherRubric.length > 0) {
    const kws: string[] = [];
    gene.motherRubric.forEach((step) => {
      if (step.keywordGroups[0] && step.keywordGroups[0][0]) {
        kws.push(step.keywordGroups[0][0]);
      }
      if (step.numericOrFormulaCue && step.numericOrFormulaCue[0]) {
        kws.push(step.numericOrFormulaCue[0]);
      }
    });
    if (kws.length >= 2) return Array.from(new Set(kws)).slice(0, 6);
  }
  const ansStr = typeof item.a === 'string' ? item.a : '';
  const combined = `${ansStr} ${item.why}`;
  const rawTokens = combined
    .replace(/[（()），。；：、“”"'\n]/g, ' ')
    .split(/\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s.length <= 16);
  return Array.from(new Set(rawTokens)).slice(0, 5);
}

function assignQuestionPoints(
  subj: SubjectKey,
  type: 'single' | 'multi' | 'open',
  overrideScore?: number
): number {
  if (overrideScore && overrideScore > 0) return overrideScore;
  if (type === 'open') {
    return subj === 'chinese' ? 12 : subj === 'english' ? 20 : subj === 'math' ? 14 : 14;
  }
  if (type === 'multi') return 6;
  if (subj === 'math') return 5;
  if (subj === 'phy') return 4;
  if (subj === 'chem' || subj === 'bio') return 3;
  if (subj === 'english') return 2.5;
  return 3;
}

export function buildFullSimulationPaper(
  presetId: FullSimPresetId,
  _state: WorkbenchState,
  bank?: {
    realExams: Record<string, RealExamPaper>;
    municipalMocks: Record<string, MunicipalMockPaper>;
  }
): FullSimPaper {
  const meta =
    FULL_SIM_PRESETS.find((p) => p.id === presetId) || FULL_SIM_PRESETS[0];
  if (!meta) throw new Error(`Unknown preset: ${presetId}`);
  const mergedReal = bank?.realExams ? mergeRealExamsWithInjected(bank.realExams) : {};
  const municipalMocks = bank?.municipalMocks || {};

  const candidates: {
    item: RealExamItem;
    sourceLabel: string;
    materialTitle?: string;
    materialText?: string;
    priorityWeight: number;
  }[] = [];

  const allowSubj = (s: SubjectKey) => {
    if (meta.subjScope === 'lizong') return s === 'phy' || s === 'chem' || s === 'bio';
    return s === meta.subjScope;
  };

  if (presetId === 'cd-y1-mix') {
    Object.values(municipalMocks).forEach((paper) => {
      paper.items.forEach((it) => {
        if (!allowSubj(it.subj) && it.subj !== 'math') return;
        candidates.push({
          item: it,
          sourceLabel: `${it.city}${it.round}`,
          priorityWeight: it.city === '成都' || it.city === '绵阳' ? 100 : 85,
        });
      });
    });
  }

  const preferYears =
    presetId === 'phy-sc2026' || presetId === 'chem-sc2026' || presetId === 'bio-sc2026'
      ? ['2026', '2025', '2024', '2023']
      : ['2025', '2026', '2024', '2023', '2022'];

  preferYears.forEach((yr, idx) => {
    const paper = mergedReal[yr];
    if (!paper) return;
    paper.items.forEach((it) => {
      if (!isOfficialOrSupplementItem(it, yr)) return;
      if (!allowSubj(it.subj)) return;
      const mat = it.mat ? paper.materials[it.mat] : undefined;
      candidates.push({
        item: it,
        sourceLabel: `${yr}真题`,
        materialTitle: mat?.title,
        materialText: mat?.text,
        priorityWeight: 95 - idx * 14 + (it.type === 'open' ? 4 : 0),
      });
    });
  });

  // Backfill with SICHUAN_DRILLS if needed
  if (candidates.length < meta.targetItemCount) {
    SICHUAN_DRILLS.forEach((d) => {
      if (!allowSubj(d.subj)) return;
      candidates.push({
        item: {
          id: `sim-drill-${d.id}`,
          subj: d.subj,
          no: `特训·${d.tag}`,
          type: 'single',
          lesson: d.lessonId,
          chapId: d.chapId,
          q: d.q,
          opts: d.opts,
          a: d.a,
          why: d.why,
        },
        sourceLabel: `四川特训·${d.tag}`,
        priorityWeight: 40,
      });
    });
  }

  // Deduplicate by item id and pick balanced single -> multi -> open order
  const seen = new Set<string>();
  const unique = candidates.filter((c) => {
    if (seen.has(c.item.id)) return false;
    seen.add(c.item.id);
    return true;
  });

  // Sort by priority first, take up to targetItemCount, then order by single -> multi -> open
  unique.sort((a, b) => b.priorityWeight - a.priorityWeight);
  const picked = unique.slice(0, meta.targetItemCount);

  const typeOrder = (t: RealExamItem['type']) =>
    t === 'single' ? 1 : t === 'multi' ? 2 : 3;
  picked.sort((a, b) => {
    if (meta.subjScope === 'lizong' && a.item.subj !== b.item.subj) {
      const sOrder: Record<SubjectKey, number> = {
        bio: 1,
        chem: 2,
        phy: 3,
        math: 4,
        chinese: 5,
        english: 6,
      };
      if (typeOrder(a.item.type) !== typeOrder(b.item.type)) {
        return typeOrder(a.item.type) - typeOrder(b.item.type);
      }
      return sOrder[a.item.subj] - sOrder[b.item.subj];
    }
    return typeOrder(a.item.type) - typeOrder(b.item.type);
  });

  const questions: FullSimQuestion[] = picked.map((entry, idx) => {
    const { item } = entry;
    const pts = assignQuestionPoints(item.subj, item.type, item.score);
    return {
      id: item.id,
      paperOrder: idx + 1,
      noLabel: `第 ${idx + 1} 题`,
      subj: item.subj,
      type: item.type,
      points: pts,
      stem: item.q,
      opts: item.opts,
      correctAnswer: item.a,
      why: item.why,
      materialTitle: entry.materialTitle,
      materialText: entry.materialText,
      lessonId: item.lesson,
      chapId: item.chapId,
      rubricKeywords: item.type === 'open' ? extractOpenKeywords(item) : undefined,
      sourceLabel: `${entry.sourceLabel} · ${item.no}`,
    };
  });

  const totalScore = Number(
    questions.reduce((acc, q) => acc + q.points, 0).toFixed(1)
  );

  return {
    presetId,
    title: meta.title,
    subtitle: meta.subtitle,
    disclaimer: FULL_SIM_DISCLAIMER,
    subjScope: meta.subjScope,
    totalMinutes: meta.totalMinutes,
    totalScore,
    checkpointMinutes: meta.checkpointMinutes,
    questions,
  };
}

export function gradeFullSimulationPaper(
  paper: FullSimPaper,
  objectiveAnswers: Record<string, number | number[]>,
  openDrafts: Record<string, string>,
  timeByQ: Record<string, number>,
  switchesByQ: Record<string, number>,
  elapsedMinutes: number,
  state: WorkbenchState,
  stuckDrillStats?: { triggered: number; passed: number }
): {
  itemGrades: FullSimItemGrade[];
  record: FullSimulationRecord;
  mistakePayloads: {
    subj: SubjectKey;
    chapId?: string;
    lessonId?: string;
    source: string;
    q: string;
    myChoice?: string;
    correctChoice: string;
    why: string;
    trap: string;
  }[];
} {
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const itemGrades: FullSimItemGrade[] = [];
  const mistakePayloads: {
    subj: SubjectKey;
    chapId?: string;
    lessonId?: string;
    source: string;
    q: string;
    myChoice?: string;
    correctChoice: string;
    why: string;
    trap: string;
  }[] = [];

  let rawEarned = 0;

  paper.questions.forEach((q) => {
    const timeSpentSec = timeByQ[q.id] || 0;
    const answerSwitches = switchesByQ[q.id] || 0;

    if (q.type === 'single') {
      const picked = objectiveAnswers[q.id];
      const corr = typeof q.correctAnswer === 'number' ? q.correctAnswer : 0;
      const isRight = picked === corr;
      const earned = isRight ? q.points : 0;
      rawEarned += earned;
      const userTxt =
        typeof picked === 'number'
          ? `${letters[picked] || '?'}${q.opts?.[picked] ? `. ${q.opts[picked].slice(0, 24)}` : ''}`
          : '未填涂';
      const expTxt = `${letters[corr] || '?'}${q.opts?.[corr] ? `. ${q.opts[corr].slice(0, 30)}` : ''}`;

      itemGrades.push({
        questionId: q.id,
        noLabel: q.noLabel,
        subj: q.subj,
        type: q.type,
        maxPoints: q.points,
        earnedPoints: earned,
        status: isRight ? 'full' : 'zero',
        userResponseText: userTxt,
        expectedAnswerText: expTxt,
        matchedKeywords: [],
        missingKeywords: [],
        timeSpentSec,
        answerSwitches,
      });

      if (!isRight) {
        mistakePayloads.push({
          subj: q.subj,
          chapId: q.chapId,
          lessonId: q.lessonId,
          source: `套题训练·${q.sourceLabel}`,
          q: q.stem,
          myChoice: userTxt,
          correctChoice: expTxt,
          why: q.why,
          trap:
            answerSwitches > 0
              ? '经验误用'
              : timeSpentSec > 85
                ? '推导跳步'
                : '概念混淆',
        });
      }
    } else if (q.type === 'multi') {
      const pickedArr = Array.isArray(objectiveAnswers[q.id])
        ? (objectiveAnswers[q.id] as number[])
        : [];
      const corrArr = Array.isArray(q.correctAnswer)
        ? (q.correctAnswer as number[])
        : [Number(q.correctAnswer) || 0];

      const hasWrong = pickedArr.some((p) => !corrArr.includes(p));
      let earned = 0;
      let status: FullSimItemGrade['status'] = 'zero';

      if (pickedArr.length > 0 && !hasWrong) {
        if (pickedArr.length === corrArr.length) {
          earned = q.points;
          status = 'full';
        } else {
          earned = Math.max(1, Math.floor((pickedArr.length / corrArr.length) * q.points));
          status = 'partial';
        }
      }
      rawEarned += earned;

      const userTxt =
        pickedArr.length > 0
          ? pickedArr.map((i) => letters[i] || '?').join('')
          : '未填涂';
      const expTxt = corrArr.map((i) => letters[i] || '?').join('');

      itemGrades.push({
        questionId: q.id,
        noLabel: q.noLabel,
        subj: q.subj,
        type: q.type,
        maxPoints: q.points,
        earnedPoints: earned,
        status,
        userResponseText: userTxt,
        expectedAnswerText: expTxt,
        matchedKeywords: [],
        missingKeywords: [],
        timeSpentSec,
        answerSwitches,
      });

      if (status !== 'full') {
        mistakePayloads.push({
          subj: q.subj,
          chapId: q.chapId,
          lessonId: q.lessonId,
          source: `套题训练·${q.sourceLabel}`,
          q: q.stem,
          myChoice: userTxt,
          correctChoice: expTxt,
          why: q.why,
          trap: hasWrong ? '以偏概全' : '推导跳步',
        });
      }
    } else {
      // Open question semantic keyword auto-grading
      const draft = (openDrafts[q.id] || '').trim();
      const kws = q.rubricKeywords || [];
      const draftLow = draft.toLowerCase();
      const matched: string[] = [];
      const missing: string[] = [];

      kws.forEach((kw) => {
        if (draftLow.includes(kw.toLowerCase())) {
          matched.push(kw);
        } else {
          missing.push(kw);
        }
      });

      let earned = 0;
      if (draft.length >= 4 && kws.length > 0) {
        earned = Math.round((matched.length / kws.length) * q.points * 2) / 2;
      } else if (draft.length >= 12) {
        earned = Math.round(q.points * 0.35 * 2) / 2;
      }
      rawEarned += earned;

      const status: FullSimItemGrade['status'] =
        earned >= q.points * 0.85 ? 'full' : earned > 0 ? 'partial' : 'zero';

      itemGrades.push({
        questionId: q.id,
        noLabel: q.noLabel,
        subj: q.subj,
        type: q.type,
        maxPoints: q.points,
        earnedPoints: earned,
        status,
        userResponseText: draft || '（未作答）',
        expectedAnswerText:
          typeof q.correctAnswer === 'string' ? q.correctAnswer : q.why.slice(0, 120),
        matchedKeywords: matched,
        missingKeywords: missing,
        timeSpentSec,
        answerSwitches,
      });

      if (earned < q.points * 0.6) {
        mistakePayloads.push({
          subj: q.subj,
          chapId: q.chapId,
          lessonId: q.lessonId,
          source: `套题训练大题·${q.sourceLabel}`,
          q: q.stem,
          myChoice: draft ? draft.slice(0, 60) : '交卷未作答',
          correctChoice:
            typeof q.correctAnswer === 'string'
              ? q.correctAnswer.slice(0, 90)
              : q.why.slice(0, 90),
          why: q.why,
          trap: '推导跳步',
        });
      }
    }
  });

  const meta =
    FULL_SIM_PRESETS.find((p) => p.id === paper.presetId) || FULL_SIM_PRESETS[0];
  if (!meta) throw new Error(`Unknown preset: ${paper.presetId}`);
  const rawPct = paper.totalScore > 0 ? rawEarned / paper.totalScore : 0;
  const scaledSubjectFull = meta.targetFullScore;
  const scaledSubjectScore = Math.round(rawPct * scaledSubjectFull);

  // Project 750 total by substituting simulated subject(s) over latest scores
  const latest =
    state.exams.length > 0
      ? (state.exams[state.exams.length - 1]?.scores ?? state.base)
      : state.base;
  const prevTotal = (Object.values(latest) as number[]).reduce(
    (a, b) => a + (Number(b) || 0),
    0
  );
  const nextScores = { ...latest };
  if (paper.subjScope === 'lizong') {
    nextScores.phy = Math.round(rawPct * 100);
    nextScores.chem = Math.round(rawPct * 100);
    nextScores.bio = Math.round(rawPct * 100);
  } else {
    nextScores[paper.subjScope] = scaledSubjectScore;
  }
  const projectedTotal750 = clamp(
    (Object.values(nextScores) as number[]).reduce((a, b) => a + (Number(b) || 0), 0),
    350,
    750
  );

  const accuracyPct = Math.round(rawPct * 100);
  const scoreDeltaVsPrev = projectedTotal750 - prevTotal;

  const record: FullSimulationRecord = {
    id: `fsim-${Date.now()}`,
    presetId: paper.presetId,
    title: paper.title,
    subjScope: paper.subjScope,
    date: todayIso(),
    elapsedMinutes: Math.max(1, Math.round(elapsedMinutes)),
    rawEarnedPoints: Number(rawEarned.toFixed(1)),
    rawTotalPoints: paper.totalScore,
    weightedEarnedPoints: Number(rawEarned.toFixed(1)),
    weightedTotalPoints: paper.totalScore,
    scaledSubjectScore,
    scaledSubjectFull,
    projectedTotal750,
    accuracyPct,
    scoreDeltaVsPrev,
    wrongQuestionCount: mistakePayloads.length,
    stuckDrillsTriggered: stuckDrillStats?.triggered ?? 0,
    stuckDrillsPassed: stuckDrillStats?.passed ?? 0,
  };

  return {
    itemGrades,
    record,
    mistakePayloads,
  };
}
