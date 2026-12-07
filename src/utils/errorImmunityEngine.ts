import { SUBJECTS, clamp, todayIso } from '../data/curriculum';
import {
  CAUSAL_BRANCH_META,
  CAUSAL_ROOT_CATALOG,
  CAUSAL_ROOT_MAP,
  normalizeCausalRootId,
} from '../domain/causalRoot';
import {
  CausalBranchId,
  CausalBranchSummary,
  CausalIncidentRecord,
  CausalNodeStats,
  CausalRootId,
  ErrorImmunitySnapshot,
  ImmunityStatus,
  KcErrorBankEntry,
  MistakeRecord,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import {
  buildUnifiedKnowledgeTelemetrySnapshot,
  inferCausalRootIdFromMistakeRecord,
  inferCausalRootIdFromTelemetryEvent,
  resolveKcIdFromGraph,
} from './unifiedDataLayer';

export { CAUSAL_BRANCH_META, CAUSAL_ROOT_CATALOG, CAUSAL_ROOT_MAP };

export function inferCausalRootFromMistake(m: MistakeRecord): CausalRootId {
  return inferCausalRootIdFromMistakeRecord(m);
}

const IMMUNITY_CACHE = new WeakMap<
  WorkbenchState,
  ErrorImmunitySnapshot & { kcErrorBank: KcErrorBankEntry[] }
>();

export function computeErrorImmunitySnapshot(
  state: WorkbenchState
): ErrorImmunitySnapshot & { kcErrorBank: KcErrorBankEntry[] } {
  const cached = IMMUNITY_CACHE.get(state);
  if (cached) return cached;
  const unified = buildUnifiedKnowledgeTelemetrySnapshot(state);
  const incidentsByRoot = new Map<CausalRootId, CausalIncidentRecord[]>();
  CAUSAL_ROOT_CATALOG.forEach((d) => incidentsByRoot.set(d.id, []));

  const seenFingerprints = new Set<string>();

  // 1. Project every KC-bound MistakeRecord onto causal root
  state.wrongs.forEach((w) => {
    const rootId = inferCausalRootIdFromMistakeRecord(w);
    const def = CAUSAL_ROOT_MAP[rootId];
    const kcId = resolveKcIdFromGraph(unified.kcGraph, {
      kcId: w.kcId,
      chapId: w.chapId,
      lessonId: w.lessonId,
      subj: w.subj,
      textHint: `${w.source} ${w.q}`,
    });
    const kcNode = unified.kcGraph.byKcId[kcId];
    const fp = `m:${w.id}`;
    seenFingerprints.add(fp);
    incidentsByRoot.get(rootId)?.push({
      id: fp,
      origin: 'mistake',
      mistakeId: w.id,
      kcId,
      kcTitle: kcNode?.title,
      subj: w.subj,
      sourceLabel: w.source,
      questionPreview: w.q,
      rootId,
      branchId: def.branchId,
      date: w.addedAt,
      mastered: w.mastered,
      clueText: `${kcId}${kcNode ? `(${kcNode.title})` : ''} · ${w.trap}${
        w.why ? ` · ${w.why.slice(0, 48)}` : ''
      }`,
    });
  });

  // 2. Project unified telemetry stream friction/failures onto causal roots anchored to KC
  unified.events.forEach((ev) => {
    const rawRoot = ev.causalRootId || inferCausalRootIdFromTelemetryEvent(ev);
    if (!rawRoot) return;
    const rootId = normalizeCausalRootId(rawRoot, ev.trap);
    const duplicateInMistakes = state.wrongs.some(
      (w) =>
        w.source === ev.label ||
        (ev.chapId && w.chapId === ev.chapId && w.source.includes(ev.label.slice(0, 6)))
    );
    if (duplicateInMistakes && rootId !== 'mindset' && rootId !== 'time') {
      return;
    }
    const fp = `t:${ev.qKey}`;
    if (seenFingerprints.has(fp)) return;
    seenFingerprints.add(fp);
    const def = CAUSAL_ROOT_MAP[rootId];
    const kcNode = unified.kcGraph.byKcId[ev.kcId];
    incidentsByRoot.get(rootId)?.push({
      id: fp,
      origin: 'telemetry',
      kcId: ev.kcId,
      kcTitle: kcNode?.title,
      subj: ev.subj,
      sourceLabel: ev.label,
      questionPreview: ev.label,
      rootId,
      branchId: def.branchId,
      date: ev.recordedAt.slice(0, 10),
      mastered: false,
      clueText: `${ev.kcId} · ${ev.reasonText}（耗时 ${ev.timeSec}s · 停顿 ${ev.pauseCount} 处 · 改选 ${ev.answerSwitches} 次${ev.helpRequested ? ' · 求助' : ''}）`,
    });
  });

  const checksMap = state.immunityChecks || {};
  const cleanStreakTarget = clamp(
    state.engineConfig?.immunityCleanStreakTarget ?? 3,
    2,
    5
  );

  // Build node stats
  const nodeStats: CausalNodeStats[] = CAUSAL_ROOT_CATALOG.map((def) => {
    const incs = incidentsByRoot.get(def.id) || [];
    const incidentCount = incs.length;
    const unmasteredCount = incs.filter((i) => !i.mastered).length;
    const subjsSet = new Set<SubjectKey>(incs.map((i) => i.subj));
    const subjectsAffected = Array.from(subjsSet);
    const distinctSubjectsCount = subjectsAffected.length;

    const checkRec = checksMap[def.id];
    const verifiedCleanCount = checkRec?.consecutiveClean || 0;

    // Cross-question recurrence rate formula:
    // Focuses strongly on causes that recur across >= 2 incidents or multiple subjects
    let recurrenceRatePct = 0;
    if (incidentCount === 1) {
      recurrenceRatePct = unmasteredCount === 0 ? 6 : 16; // Single-off incident does not alarm
    } else if (incidentCount >= 2) {
      const baseRec = 36 + (incidentCount - 1) * 15 + Math.max(0, distinctSubjectsCount - 1) * 11;
      const damp = verifiedCleanCount * 16 + (incidentCount - unmasteredCount) * 8;
      recurrenceRatePct = clamp(Math.round(baseRec - damp), 8, 96);
    }

    let status: ImmunityStatus = 'untouched';
    if (incidentCount === 0) {
      status = 'untouched';
    } else if (verifiedCleanCount >= cleanStreakTarget && recurrenceRatePct < 36) {
      status = 'immunized';
    } else if (
      incidentCount >= 2 &&
      (recurrenceRatePct >= 40 || unmasteredCount >= 2)
    ) {
      status = 'recurring_critical';
    } else {
      status = 'watching';
    }

    const immunityScorePct =
      incidentCount === 0
        ? 100
        : clamp(
            Math.round(100 - recurrenceRatePct * 0.85 + verifiedCleanCount * 12),
            12,
            99
          );

    const leakScoreAtRisk =
      incidentCount === 0
        ? 0
        : Number(
            clamp(
              unmasteredCount * 1.9 +
                (incidentCount >= 2 ? (recurrenceRatePct / 25) * 1.6 : 0.4) -
                verifiedCleanCount * 0.9,
              0.2,
              18
            ).toFixed(1)
          );

    return {
      def,
      incidentCount,
      unmasteredCount,
      distinctSubjectsCount,
      subjectsAffected,
      recurrenceRatePct,
      immunityScorePct,
      leakScoreAtRisk,
      verifiedCleanCount,
      lastVerifiedAt: checkRec?.lastVerifiedAt,
      status,
      incidents: incs.sort((a, b) => (a.date < b.date ? 1 : -1)),
    };
  });

  const branchOrder: CausalBranchId[] = [
    'reading',
    'calculation',
    'knowledge',
    'expression',
    'time',
    'mindset',
  ];

  const totalIncidents = nodeStats.reduce((a, n) => a + n.incidentCount, 0);

  const branches: CausalBranchSummary[] = branchOrder.map((branchId) => {
    const meta = CAUSAL_BRANCH_META[branchId];
    const nodes = nodeStats.filter((n) => n.def.branchId === branchId);
    const bIncidents = nodes.reduce((a, n) => a + n.incidentCount, 0);
    const recurringNodeCount = nodes.filter(
      (n) => n.status === 'recurring_critical'
    ).length;
    const recurrenceSharePct =
      totalIncidents > 0 ? Math.round((bIncidents / totalIncidents) * 100) : 0;
    const touchedNodes = nodes.filter((n) => n.incidentCount > 0);
    const avgImmunityPct =
      touchedNodes.length > 0
        ? Math.round(
            touchedNodes.reduce((a, n) => a + n.immunityScorePct, 0) /
              touchedNodes.length
          )
        : 100;
    const leakScoreAtRisk = Number(
      nodes.reduce((a, n) => a + n.leakScoreAtRisk, 0).toFixed(1)
    );

    return {
      branchId,
      label: meta.label,
      desc: meta.desc,
      incidentCount: bIncidents,
      recurringNodeCount,
      recurrenceSharePct,
      avgImmunityPct,
      leakScoreAtRisk,
      nodes,
    };
  });

  const priorityTargets = nodeStats
    .filter((n) => n.incidentCount >= 2 || n.unmasteredCount >= 2)
    .sort((a, b) => {
      const rankWeight = (s: ImmunityStatus) =>
        s === 'recurring_critical' ? 3 : s === 'watching' ? 2 : 1;
      if (rankWeight(b.status) !== rankWeight(a.status)) {
        return rankWeight(b.status) - rankWeight(a.status);
      }
      if (b.recurrenceRatePct !== a.recurrenceRatePct) {
        return b.recurrenceRatePct - a.recurrenceRatePct;
      }
      return b.leakScoreAtRisk - a.leakScoreAtRisk;
    });

  // Fallback if student has only 1 incident total or 0 recurring nodes yet
  const fallbackTargets =
    priorityTargets.length > 0
      ? priorityTargets
      : nodeStats
          .filter((n) => n.incidentCount > 0)
          .sort((a, b) => b.unmasteredCount - a.unmasteredCount || b.incidentCount - a.incidentCount);

  const singleOffFilteredCount = nodeStats.filter(
    (n) => n.incidentCount === 1 && n.unmasteredCount <= 1
  ).length;

  const activeRecurringNodesCount = nodeStats.filter(
    (n) => n.status === 'recurring_critical'
  ).length;

  const totalLeakScoreAtRisk = Number(
    nodeStats.reduce((a, n) => a + n.leakScoreAtRisk, 0).toFixed(1)
  );

  const touched = nodeStats.filter((n) => n.incidentCount > 0);
  const overallImmunityPct =
    touched.length > 0
      ? Math.round(touched.reduce((a, n) => a + n.immunityScorePct, 0) / touched.length)
      : 100;

  const res = {
    totalIncidents,
    activeRecurringNodesCount,
    singleOffFilteredCount,
    overallImmunityPct,
    totalLeakScoreAtRisk,
    cleanStreakTarget,
    priorityTargets: fallbackTargets,
    branches,
    kcErrorBank: unified.kcErrorBank,
  };
  IMMUNITY_CACHE.set(state, res);
  return res;
}

export function getBranchLabel(branchId: CausalBranchId): string {
  return CAUSAL_BRANCH_META[branchId].label;
}

export function getSubjectBadgeList(subjs: SubjectKey[]): string {
  return subjs.map((s) => SUBJECTS[s]?.name || s).join('·');
}

export function todayImmunityDate(): string {
  return todayIso();
}
