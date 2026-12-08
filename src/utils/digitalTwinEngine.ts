import {
  ALL_CHAPTERS,
  CHAP_TO_LESSON,
  LESSON_MAP,
  SUBJECTS,
  actualTotalScore,
  addDays,
  clamp,
  estTotalScore,
  getSprintDayMeta,
  targetTotalScore,
  todayIso,
} from '../data/curriculum';
import {
  CognitiveMasteryClass,
  KcMemoryDimensions,
  PseudoCriterionId,
  SubjectKey,
  TRAP_ADVICE,
  TrapType,
  WorkbenchState,
} from '../types/workbench';
import { PSEUDO_CRITERION_META } from './questionTelemetry';
import { getTop5RoiTargets } from './roiEngine';
import { buildUnifiedKnowledgeTelemetrySnapshot } from './unifiedDataLayer';

export interface TwinEvaluatedItem {
  key: string;
  kcId?: string;
  sourceKind: 'quiz' | 'drill' | 'real' | 'municipal' | 'open';
  subj: SubjectKey;
  subjName: string;
  chapId?: string;
  lessonId?: string;
  label: string;
  ok: boolean;
  hasTelemetry: boolean;
  timeSec?: number;
  hesitationCount?: number;
  answerSwitches?: number;
  pauseCount?: number;
  longestPauseSec?: number;
  viewedExplanation?: boolean;
  helpRequested?: boolean;
  hasScratchpad?: boolean;
  confidence?: string;
  trap?: string;
  isVariant?: boolean;
  isTransferContext?: boolean;
  masteryClass: CognitiveMasteryClass;
  stabilityScore: number;
  reasonText: string;
  difficultyLabel?: string;
  recordedAt?: string;
}

export type VulnerabilityKind =
  | 'variant_collapse'
  | 'transfer_failure'
  | 'oral_unclear'
  | 'spaced_fail'
  | 'pseudo_mastery'
  | 'lucky_guess'
  | 'self_overestimate';

export interface TwinVulnerabilityItem {
  id: string;
  kcId?: string;
  kind: VulnerabilityKind;
  kindLabel: string;
  severity: 'critical' | 'high';
  triggeredCriteria: PseudoCriterionId[];
  criteriaLabels: string[];
  dimensions?: KcMemoryDimensions;
  subj: SubjectKey;
  subjName: string;
  chapId: string;
  chapName: string;
  ptIdx: number;
  pointText: string;
  pointMastery: 0 | 1 | 2;
  lessonId?: string;
  lessonNo?: string;
  illusionSignal: string;
  collapseSignal: string;
  trap?: string;
  scoreAtRisk: number;
  patchCostMins: number;
  timeSec?: number;
  answerSwitches?: number;
  hesitationCount?: number;
  wrongCount: number;
}

export interface KcDimensionProfileItem extends KcMemoryDimensions {
  subj: SubjectKey;
  subjName: string;
  title: string;
  chapId: string;
  lessonId?: string;
  lessonNo?: string;
  textbookPages: string;
  attempts: number;
}

export interface TwinBehaviorProfile {
  telemetryCount: number;
  totalAssessedCount: number;
  avgTimeSec: number;
  avgHesitations: number;
  avgPauses?: number;
  helpRatePct?: number;
  explainViewPct?: number;
  scratchpadRatePct?: number;
  totalSwitches: number;
  switchHelpCount: number;
  switchHurtCount: number;
  switchVerdict: string;
  topTraps: { trap: string; count: number; pct: number; advice: string }[];
}

export interface TwinTrajectoryPoint {
  dayOffset: number; // 0..7
  dateIso: string;
  dateLabel: string;
  uncorrectedScore: number;
  correctedScore: number;
  uncorrectedBandLow: number;
  uncorrectedBandHigh: number;
  correctedBandLow: number;
  correctedBandHigh: number;
  driverNote: string;
  isRecoveryDay: boolean;
}

export interface DigitalTwinSnapshot {
  evaluatedItems: TwinEvaluatedItem[];
  byQKey: Record<string, TwinEvaluatedItem>;
  kcDimensionsList: KcDimensionProfileItem[];
  classCounts: Record<CognitiveMasteryClass, number>;
  surfaceAccuracyPct: number;
  trueStabilityPct: number;
  illusionGapPct: number;
  volatileScoreRisk: number;
  effectiveScoreNow: number;
  surfaceScoreNow: number;
  effectiveBandNow: [number, number];
  surfaceBandNow: [number, number];
  forecastDay7CorrectedBand: [number, number];
  forecastDay7UncorrectedBand: [number, number];
  vulnerabilities: TwinVulnerabilityItem[];
  observedVulnerabilities: TwinVulnerabilityItem[];
  isColdStartObservedOnly: boolean;
  coldStartThreshold: number;
  totalAssessedCount: number;
  resolvedAlertsCount: number;
  closureRatePct: number;
  behaviorProfile: TwinBehaviorProfile;
  forecast7Days: TwinTrajectoryPoint[];
  netDelta7Day: number;
  correctedGain7Day: number;
  uncorrectedDelta7Day: number;
  examSwingAmplitude: number;
}

const DIGITAL_TWIN_CACHE = new WeakMap<WorkbenchState, DigitalTwinSnapshot>();

export function computeDigitalTwinSnapshot(
  state: WorkbenchState
): DigitalTwinSnapshot {
  const cached = DIGITAL_TWIN_CACHE.get(state);
  if (cached) return cached;
  const unified = buildUnifiedKnowledgeTelemetrySnapshot(state);

  const evaluatedItems: TwinEvaluatedItem[] = unified.events.map((ev) => ({
    key: ev.qKey,
    kcId: ev.kcId,
    sourceKind: ev.sourceKind,
    subj: ev.subj,
    subjName: SUBJECTS[ev.subj]?.name || ev.subj,
    chapId: ev.chapId,
    lessonId: ev.lessonId,
    label: ev.label,
    ok: ev.ok,
    hasTelemetry: !ev.isNormalizedLegacy,
    timeSec: ev.timeSec,
    hesitationCount: ev.hesitationCount,
    answerSwitches: ev.answerSwitches,
    pauseCount: ev.pauseCount,
    longestPauseSec: ev.longestPauseSec,
    viewedExplanation: ev.viewedExplanation,
    helpRequested: ev.helpRequested,
    hasScratchpad: ev.hasScratchpad,
    confidence: ev.confidence,
    trap: ev.trap,
    isVariant: ev.isVariant,
    isTransferContext: ev.isTransferContext,
    masteryClass: ev.masteryClass,
    stabilityScore: ev.stabilityScore,
    reasonText: ev.reasonText,
    recordedAt: ev.recordedAt,
  }));

  const byQKey: Record<string, TwinEvaluatedItem> = {};
  evaluatedItems.forEach((it) => {
    if (!byQKey[it.key]) byQKey[it.key] = it;
  });

  const kcDimensionsList: KcDimensionProfileItem[] = unified.kcGraph.nodes.flatMap((node) => {
    const m = unified.byKcId[node.kcId];
    if (!m) return [];
    return [
      {
        ...m.dimensions,
        subj: node.subj,
        subjName: SUBJECTS[node.subj]?.name || node.subj,
        title: node.title,
        chapId: node.chapId,
        lessonId: node.lessonId,
        lessonNo: node.lessonNo,
        textbookPages: node.textbookPages,
        attempts: m.attempts,
      },
    ];
  });

  const classCounts: Record<CognitiveMasteryClass, number> = {
    true_mastery: 0,
    pseudo_mastery: 0,
    lucky_guess: 0,
    unmastered: 0,
  };
  evaluatedItems.forEach((it) => {
    classCounts[it.masteryClass] += 1;
  });

  const totalAssessedCount = evaluatedItems.length;
  const rawRightCount = evaluatedItems.filter((it) => it.ok).length;
  const surfaceAccuracyPct =
    totalAssessedCount > 0 ? Math.round((rawRightCount / totalAssessedCount) * 100) : 0;

  // Weighted stability score across assessed items
  const weightedCorrectCredit = evaluatedItems.reduce((acc, it) => {
    if (it.masteryClass === 'true_mastery') return acc + 1;
    if (it.masteryClass === 'pseudo_mastery') return acc + (it.ok ? 0.52 : 0.12);
    if (it.masteryClass === 'lucky_guess') return acc + 0.24;
    return acc;
  }, 0);
  const trueStabilityPct =
    totalAssessedCount > 0
      ? Math.round((weightedCorrectCredit / totalAssessedCount) * 100)
      : 0;
  const illusionGapPct = Math.max(0, surfaceAccuracyPct - trueStabilityPct);

  // Unified behavioral profile calculations from live + normalized stream
  const teleList = unified.events.filter((e) => !e.isNormalizedLegacy);
  const telemetryCount = teleList.length;
  const metricPool = teleList.length > 0 ? teleList : unified.events;
  const poolLen = metricPool.length;
  const avgTimeSec =
    poolLen > 0
      ? Math.round(metricPool.reduce((a, b) => a + b.timeSec, 0) / poolLen)
      : 0;
  const avgHesitations =
    poolLen > 0
      ? Math.round(
          (metricPool.reduce((a, b) => a + b.hesitationCount, 0) / poolLen) * 10
        ) / 10
      : 0;
  const avgPauses =
    poolLen > 0
      ? Math.round(
          (metricPool.reduce((a, b) => a + b.pauseCount, 0) / poolLen) * 10
        ) / 10
      : 0;
  const totalSwitches = metricPool.reduce((a, b) => a + b.answerSwitches, 0);
  const switchedItems = metricPool.filter((t) => t.answerSwitches > 0);
  const switchHelpCount = switchedItems.filter((t) => t.ok).length;
  const switchHurtCount = switchedItems.filter((t) => !t.ok).length;
  let switchVerdict = '暂无改选记录（作答时可先预选再切换选项对比）';
  if (switchedItems.length > 0) {
    if (switchHurtCount > switchHelpCount) {
      switchVerdict = `改答案偏负面：改选后对 ${switchHelpCount} 题、错 ${switchHurtCount} 题，第一直觉常被干扰选项带偏`;
    } else if (switchHelpCount > switchHurtCount) {
      switchVerdict = `改答案偏有效：改选后对 ${switchHelpCount} 题、错 ${switchHurtCount} 题，复查纠正了初始疏漏`;
    } else {
      switchVerdict = `改答案五五开（对 ${switchHelpCount} / 错 ${switchHurtCount}），说明边缘题核心条件掌握仍不扎实`;
    }
  }

  // Aggregate traps across trapStat, wrongs, and telemetry
  const trapCounts: Record<string, number> = { ...state.trapStat };
  if (Object.keys(trapCounts).length === 0) {
    state.wrongs.forEach((w) => {
      if (w.trap) trapCounts[w.trap] = (trapCounts[w.trap] || 0) + 1;
    });
  }
  const totalTraps = Object.values(trapCounts).reduce((a, b) => a + b, 0) || 0;
  const topTraps = Object.entries(trapCounts)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([trap, count]) => ({
      trap,
      count,
      pct: totalTraps > 0 ? Math.round((count / totalTraps) * 100) : 0,
      advice: TRAP_ADVICE[trap as TrapType] || '回到对应讲义重推关键前提与边界条件。',
    }));

  // 5) Detect "你以为会了、一变形就崩" hidden vulnerabilities across syllabus & telemetry
  const vulnerabilities: TwinVulnerabilityItem[] = [];
  const vulnKeys = new Set<string>();

  ALL_CHAPTERS.forEach((chap) => {
    const subj = chap.subj;
    const subjMeta = SUBJECTS[subj];
    const lid = CHAP_TO_LESSON[chap.id];
    const lesson = lid ? LESSON_MAP[lid] : undefined;

    const lessonDone = !!(lid && state.lessons[lid]);
    const recallScore = lid ? state.recallScores[lid]?.score : undefined;

    // Gather telemetry & attempts for this chapter/lesson (prefer exact chapId if specified)
    const chapEval = evaluatedItems.filter(
      (it) => it.chapId === chap.id || (!it.chapId && lid && it.lessonId === lid)
    );
    const chapUnmasteredWrongs = state.wrongs.filter(
      (w) => !w.mastered && (w.chapId === chap.id || (!w.chapId && lid && w.lessonId === lid))
    );

    const basicRight = lesson
      ? lesson.quiz.some(
          (q, qi) => q.d === 1 && state.quiz[`${lesson.id}:${qi}`]?.ok === true
        )
      : false;
    const variantWrongItems = chapEval.filter((it) => !it.ok);
    const pseudoItems = chapEval.filter((it) => it.masteryClass === 'pseudo_mastery');
    const guessItems = chapEval.filter((it) => it.masteryClass === 'lucky_guess');

    const chapKcNode = unified.kcGraph.byChapId[chap.id];
    const chapKcMetrics = chapKcNode ? unified.byKcId[chapKcNode.kcId] : undefined;
    const chapDims = chapKcMetrics?.dimensions;

    chap.pts.forEach((ptText, ptIdx) => {
      const ptKey = `${chap.id}:${ptIdx}`;
      const ptMastery = (state.pts[ptKey] || 0) as 0 | 1 | 2;
      const isSelfFamiliar = ptMastery === 2;
      const hasIllusionSurface =
        isSelfFamiliar ||
        basicRight ||
        (typeof recallScore === 'number' && recallScore >= 80) ||
        lessonDone;

      const ptLeadWords = ptText
        .replace(/[①②③④⑤：:（）()，。]/g, ' ')
        .split(/\s+/)
        .filter((s) => s.length >= 2)
        .slice(0, 3);
      const wrongMatchesPoint = chapUnmasteredWrongs.some((w) =>
        ptLeadWords.some((kw) => `${w.source} ${w.q}`.includes(kw))
      );
      const evalMatchesPoint = chapEval.find((it) =>
        ptLeadWords.some((kw) => it.label.includes(kw))
      );

      const hasCriteriaTrigger = Boolean(
        chapDims && chapDims.triggeredCriteria.length > 0
      );
      const hasHardFail =
        variantWrongItems.length > 0 || chapUnmasteredWrongs.length > 0;
      const hasFragileSuccess = pseudoItems.length > 0 || guessItems.length > 0;

      if (!hasHardFail && !hasFragileSuccess && !hasCriteriaTrigger) return;

      const shouldBindThisPoint =
        wrongMatchesPoint ||
        Boolean(evalMatchesPoint) ||
        isSelfFamiliar ||
        (ptIdx === 0 && !chap.pts.some((_, i) => state.pts[`${chap.id}:${i}`] === 2));

      if (!shouldBindThisPoint) return;

      const focusEval =
        evalMatchesPoint || variantWrongItems[0] || pseudoItems[0] || guessItems[0];
      const kcTriggers: PseudoCriterionId[] = chapDims
        ? chapDims.triggeredCriteria.slice()
        : [];
      if (guessItems.length > 0 && !kcTriggers.includes('rush_plus_variant_fail')) {
        kcTriggers.push('rush_plus_variant_fail');
      }

      let kind: VulnerabilityKind = 'pseudo_mastery';
      let kindLabel = '假会警报 · 脆弱掌握';

      if (kcTriggers.includes('context_transfer_collapse')) {
        kind = 'transfer_failure';
        kindLabel = '迁移失败 · 换个情境就崩（最隐蔽漏洞）';
      } else if (
        guessItems.length > 0 ||
        kcTriggers.includes('rush_plus_variant_fail')
      ) {
        kind = 'lucky_guess';
        kindLabel = '蒙对 · 用时极短 + 同 KC 变式失守';
      } else if (kcTriggers.includes('oral_30s_unclear')) {
        kind = 'oral_unclear';
        kindLabel = '假会警报 · 30秒口述讲不清';
      } else if (kcTriggers.includes('spaced_retrieval_fail')) {
        kind = 'spaced_fail';
        kindLabel = '假会警报 · 间隔后提取失败';
      } else if (
        hasIllusionSurface &&
        (hasHardFail || kcTriggers.includes('orig_right_variant_wrong'))
      ) {
        kind =
          isSelfFamiliar && !basicRight && variantWrongItems.length === 0
            ? 'self_overestimate'
            : 'variant_collapse';
        kindLabel =
          kind === 'variant_collapse'
            ? '假会警报 · 原题对、变式错'
            : '自评虚高 · 实测失守';
      }

      const illusionParts: string[] = [];
      if (isSelfFamiliar) illusionParts.push('清单标为「熟」');
      if (basicRight) illusionParts.push('原题/Q1做对');
      if (typeof recallScore === 'number' && recallScore >= 80) {
        illusionParts.push(`默写${recallScore}分`);
      } else if (lessonDone && illusionParts.length === 0) {
        illusionParts.push(`第${lesson?.no}讲已学完`);
      }
      if (illusionParts.length === 0) {
        illusionParts.push(focusEval?.ok ? '表面作对' : '看似有印象');
      }

      const collapseParts: string[] = [];
      kcTriggers.forEach((cid) => {
        collapseParts.push(PSEUDO_CRITERION_META[cid].short);
      });
      const firstWrong = variantWrongItems[0];
      if (firstWrong) {
        collapseParts.push(`${firstWrong.label}作错`);
      }
      if (chapUnmasteredWrongs.length > 0) {
        collapseParts.push(`待清错题 ${chapUnmasteredWrongs.length} 道`);
      }
      if (chapDims && chapDims.spacedFailureCount > 0) {
        collapseParts.push(`间隔重忘/复错 ${chapDims.spacedFailureCount} 次`);
      }
      if (focusEval?.hasTelemetry) {
        if ((focusEval.answerSwitches || 0) > 0) {
          collapseParts.push(`改选${focusEval.answerSwitches}次`);
        }
        if ((focusEval.hesitationCount || 0) >= 2) {
          collapseParts.push(`犹豫${focusEval.hesitationCount}次`);
        }
        if (focusEval.timeSec) {
          collapseParts.push(`用时${focusEval.timeSec}s`);
        }
        if (focusEval.confidence === 'guess') {
          collapseParts.push('自标有点蒙');
        } else if (focusEval.confidence === 'unsure') {
          collapseParts.push('自标有点犹豫');
        }
      }
      const mainTrap = focusEval?.trap || chapUnmasteredWrongs[0]?.trap;
      if (mainTrap) collapseParts.push(`错因：${mainTrap}`);

      const chapWeightStake = clamp(chap.w * 0.24, 1.8, 7.5);
      const multiplier =
        kind === 'transfer_failure'
          ? 1.28
          : kind === 'variant_collapse'
          ? 1.15
          : kind === 'lucky_guess' || kind === 'spaced_fail'
          ? 1.08
          : kind === 'oral_unclear'
          ? 1.04
          : 0.92;
      const scoreAtRisk = Math.round(chapWeightStake * multiplier * 10) / 10;

      if (!vulnKeys.has(ptKey)) {
        vulnKeys.add(ptKey);
        vulnerabilities.push({
          id: ptKey,
          kcId: chapKcNode?.kcId,
          kind,
          kindLabel,
          severity:
            kind === 'transfer_failure' ||
            kind === 'variant_collapse' ||
            kind === 'lucky_guess'
              ? 'critical'
              : 'high',
          triggeredCriteria: kcTriggers,
          criteriaLabels: kcTriggers.map((c) => PSEUDO_CRITERION_META[c].short),
          dimensions: chapDims,
          subj,
          subjName: subjMeta.name,
          chapId: chap.id,
          chapName: chap.name.replace(/^[^·]*·\s*/, ''),
          ptIdx,
          pointText: ptText,
          pointMastery: ptMastery,
          lessonId: lid,
          lessonNo: lesson?.no,
          illusionSignal: illusionParts.join(' · '),
          collapseSignal: Array.from(new Set(collapseParts)).join(' · ') || '变式稳定性不足',
          trap: mainTrap,
          scoreAtRisk,
          patchCostMins: ptMastery === 2 ? 25 : 35,
          timeSec: focusEval?.timeSec,
          answerSwitches: focusEval?.answerSwitches,
          hesitationCount: focusEval?.hesitationCount,
          wrongCount: chapUnmasteredWrongs.length,
        });
      }
    });
  });

  // Also include standalone telemetry pseudo/lucky_guess items whose chapId wasn't attached above
  evaluatedItems.forEach((it) => {
    if (it.masteryClass !== 'pseudo_mastery' && it.masteryClass !== 'lucky_guess') {
      return;
    }
    const alreadyCovered = vulnerabilities.some(
      (v) =>
        (it.kcId && v.kcId === it.kcId) ||
        (it.chapId && v.chapId === it.chapId) ||
        (it.lessonId && v.lessonId === it.lessonId)
    );
    if (alreadyCovered) return;

    const fallbackChap =
      ALL_CHAPTERS.find((c) => c.id === it.chapId) ||
      ALL_CHAPTERS.find((c) => CHAP_TO_LESSON[c.id] === it.lessonId) ||
      ALL_CHAPTERS.find((c) => c.subj === it.subj);
    if (!fallbackChap) return;

    const ptKey = `${fallbackChap.id}:0`;
    if (vulnKeys.has(ptKey)) return;
    vulnKeys.add(ptKey);

    const lid = it.lessonId || CHAP_TO_LESSON[fallbackChap.id];
    const lesson = lid ? LESSON_MAP[lid] : undefined;
    const isGuess = it.masteryClass === 'lucky_guess';
    const kcNode = unified.kcGraph.byChapId[fallbackChap.id];
    const dims = kcNode ? unified.byKcId[kcNode.kcId]?.dimensions : undefined;
    const trig: PseudoCriterionId[] = dims?.triggeredCriteria.length
      ? dims.triggeredCriteria
      : isGuess
      ? ['rush_plus_variant_fail']
      : ['orig_right_variant_wrong'];

    vulnerabilities.push({
      id: it.key,
      kcId: it.kcId || kcNode?.kcId,
      kind: isGuess ? 'lucky_guess' : 'pseudo_mastery',
      kindLabel: isGuess ? '蒙对 · 这题你蒙对了' : '假会警报 · 脆弱通过',
      severity: 'critical',
      triggeredCriteria: trig,
      criteriaLabels: trig.map((c) => PSEUDO_CRITERION_META[c].short),
      dimensions: dims,
      subj: it.subj,
      subjName: it.subjName,
      chapId: fallbackChap.id,
      chapName: fallbackChap.name.replace(/^[^·]*·\s*/, ''),
      ptIdx: 0,
      pointText: it.label,
      pointMastery: (state.pts[ptKey] || 0) as 0 | 1 | 2,
      lessonId: lid,
      lessonNo: lesson?.no,
      illusionSignal: it.ok ? '表面作对' : '误以为掌握',
      collapseSignal: `${it.reasonText}${it.trap ? ` · 错因：${it.trap}` : ''}`,
      trap: it.trap,
      scoreAtRisk: isGuess ? 4.2 : 3.4,
      patchCostMins: 25,
      timeSec: it.timeSec,
      answerSwitches: it.answerSwitches,
      hesitationCount: it.hesitationCount,
      wrongCount: it.ok ? 0 : 1,
    });
  });

  vulnerabilities.sort((a, b) => {
    if (b.severity !== a.severity) return a.severity === 'critical' ? 1 : -1;
    if (b.scoreAtRisk !== a.scoreAtRisk) return b.scoreAtRisk - a.scoreAtRisk;
    return b.wrongCount - a.wrongCount;
  });

  const coldStartThreshold = clamp(state.engineConfig?.twinColdStartN ?? 50, 10, 100);
  const isColdStartObservedOnly = totalAssessedCount < coldStartThreshold;
  const resolvedSet = new Set(state.resolvedTwinAlerts || []);

  const observedVulnerabilities = vulnerabilities.filter((v) => !resolvedSet.has(v.id));
  const activeVulnerabilities = isColdStartObservedOnly ? [] : observedVulnerabilities;

  const resolvedAlertsCount = vulnerabilities.filter((v) => resolvedSet.has(v.id)).length +
    Math.max(0, resolvedSet.size - vulnerabilities.filter((v) => resolvedSet.has(v.id)).length);
  const totalTrackedAlerts = observedVulnerabilities.length + resolvedAlertsCount;
  const closureRatePct =
    totalTrackedAlerts > 0 ? Math.round((resolvedAlertsCount / totalTrackedAlerts) * 100) : 100;

  // 6) Volatile score risk & 7-Day Trajectory Forecast
  const rawVulnRiskSum = observedVulnerabilities.reduce((acc, v) => acc + v.scoreAtRisk, 0);
  const unmasteredWrongsRisk = state.wrongs.filter((w) => !w.mastered).length * 1.4;
  const volatileScoreRisk =
    Math.round(clamp(rawVulnRiskSum * 0.68 + unmasteredWrongsRisk * 0.45, 0, 58) * 10) / 10;

  const actualNow = actualTotalScore(state);
  const estNow = estTotalScore(state);
  const surfaceScoreNow = Math.round(Math.max(actualNow, estNow));
  const tgtTotal = targetTotalScore(state);
  const effectiveScoreNow = Math.round(
    clamp(surfaceScoreNow - volatileScoreRisk * 0.55, 300, tgtTotal)
  );

  const topRoi = getTop5RoiTargets(state);
  const dailyRoiPotential = clamp(
    topRoi.slice(0, 3).reduce((a, b) => a + b.expectedGain * 0.42, 0),
    1.8,
    7.2
  );

  const today = todayIso();
  const baseSwing = Math.round(clamp(4 + volatileScoreRisk * 0.35 + illusionGapPct * 0.12, 4, 24));
  const forecast7Days: TwinTrajectoryPoint[] = [];

  let curUncorrected = surfaceScoreNow - volatileScoreRisk * 0.25;
  let curCorrected = surfaceScoreNow;

  for (let d = 0; d <= 7; d++) {
    const dateIso = addDays(today, d);
    const [, mm, dd] = dateIso.split('-');
    const dateLabel = d === 0 ? '今天' : `${Number(mm)}/${Number(dd)}`;
    const { wave } = getSprintDayMeta(dateIso, state.sprint);

    if (d > 0) {
      // Uncorrected trajectory: hidden pseudo-mastery & lucky-guess decay when facing variants
      const dailyLeak =
        volatileScoreRisk > 0
          ? (volatileScoreRisk * 0.085) * (wave.isRecovery ? 0.65 : 1.05)
          : 0.2;
      const blindGain = wave.isRecovery ? 0.35 : 0.72;
      curUncorrected = clamp(curUncorrected + blindGain - dailyLeak, 320, tgtTotal);

      // Corrected trajectory: patch top hidden leaks Days 1-3, then compound ROI targets
      const loadEfficiency = wave.isRecovery ? 0.68 : clamp((wave.loadPct ?? 76) / 76, 0.85, 1.15);
      const patchReclaim =
        d <= 4 && volatileScoreRisk > 0
          ? (volatileScoreRisk * 0.22) * loadEfficiency
          : 0;
      const roiStepGain = (dailyRoiPotential * 0.58) * loadEfficiency;
      curCorrected = clamp(curCorrected + patchReclaim + roiStepGain, 320, tgtTotal);
    }

    const uncorrRound = Math.round(curUncorrected * 10) / 10;
    const corrRound = Math.round(curCorrected * 10) / 10;
    const uncorrVol = Math.round((baseSwing * (1 + d * 0.04)) * 10) / 10;
    const corrVol = Math.round((Math.max(2.5, baseSwing * (0.65 - d * 0.05))) * 10) / 10;

    let driverNote = '当前基准起点';
    if (d > 0) {
      const targetV = observedVulnerabilities.length
        ? observedVulnerabilities[(d - 1) % observedVulnerabilities.length]
        : undefined;
      const roiTarget = topRoi.length ? topRoi[(d - 1) % topRoi.length] : undefined;
      if (wave.isRecovery) {
        driverNote = '4+1 缓冲日：轻巩固降焦虑，稳住已锁分值';
      } else if (d <= 3 && targetV) {
        driverNote = `靶向排雷「${targetV.chapName}」漏洞 + ROI 日推`;
      } else if (roiTarget) {
        driverNote = `Top-ROI 攻克「${roiTarget.questionTypeLabel}」(${roiTarget.roi.toFixed(1)}分/时)`;
      } else {
        driverNote = '按单位时间 ROI 顺序稳步提分';
      }
    }

    forecast7Days.push({
      dayOffset: d,
      dateIso,
      dateLabel,
      uncorrectedScore: uncorrRound,
      correctedScore: corrRound,
      uncorrectedBandLow: Math.round((uncorrRound - uncorrVol) * 10) / 10,
      uncorrectedBandHigh: Math.round((uncorrRound + uncorrVol) * 10) / 10,
      correctedBandLow: Math.round((corrRound - corrVol) * 10) / 10,
      correctedBandHigh: Math.round((corrRound + corrVol) * 10) / 10,
      driverNote,
      isRecoveryDay: wave.isRecovery,
    });
  }

  const d0 = forecast7Days[0];
  const d7 = forecast7Days[forecast7Days.length - 1];
  const netDelta7Day = d7 ? Math.round((d7.correctedScore - d7.uncorrectedScore) * 10) / 10 : 0;
  const correctedGain7Day = d7 && d0 ? Math.round((d7.correctedScore - d0.correctedScore) * 10) / 10 : 0;
  const uncorrectedDelta7Day = d7 && d0 ? Math.round((d7.uncorrectedScore - d0.uncorrectedScore) * 10) / 10 : 0;

  const effectiveBandNow: [number, number] = [
    Math.max(300, Math.round(effectiveScoreNow - baseSwing * 0.7)),
    Math.min(tgtTotal, Math.round(effectiveScoreNow + baseSwing * 0.55)),
  ];
  const surfaceBandNow: [number, number] = [
    Math.max(300, Math.round(surfaceScoreNow - baseSwing * 0.9)),
    Math.min(tgtTotal, Math.round(surfaceScoreNow + baseSwing * 0.5)),
  ];
  const forecastDay7CorrectedBand: [number, number] = [
    Math.round(d7?.correctedBandLow ?? effectiveScoreNow),
    Math.min(tgtTotal, Math.round(d7?.correctedBandHigh ?? effectiveScoreNow)),
  ];
  const forecastDay7UncorrectedBand: [number, number] = [
    Math.round(d7?.uncorrectedBandLow ?? surfaceScoreNow),
    Math.min(tgtTotal, Math.round(d7?.uncorrectedBandHigh ?? surfaceScoreNow)),
  ];

  const snapshot: DigitalTwinSnapshot = {
    evaluatedItems,
    byQKey,
    kcDimensionsList,
    classCounts,
    surfaceAccuracyPct,
    trueStabilityPct,
    illusionGapPct,
    volatileScoreRisk,
    effectiveScoreNow,
    surfaceScoreNow,
    effectiveBandNow,
    surfaceBandNow,
    forecastDay7CorrectedBand,
    forecastDay7UncorrectedBand,
    vulnerabilities: activeVulnerabilities,
    observedVulnerabilities,
    isColdStartObservedOnly,
    coldStartThreshold,
    totalAssessedCount,
    resolvedAlertsCount,
    closureRatePct,
    behaviorProfile: {
      telemetryCount,
      totalAssessedCount,
      avgTimeSec,
      avgHesitations,
      avgPauses,
      helpRatePct: unified.summary.helpRequestRatePct,
      explainViewPct: unified.summary.explainViewRatePct,
      scratchpadRatePct: unified.summary.scratchpadRatePct,
      totalSwitches,
      switchHelpCount,
      switchHurtCount,
      switchVerdict,
      topTraps,
    },
    forecast7Days,
    netDelta7Day,
    correctedGain7Day,
    uncorrectedDelta7Day,
    examSwingAmplitude: baseSwing,
  };
  DIGITAL_TWIN_CACHE.set(state, snapshot);
  return snapshot;
}
