import {
  ALL_CARDS,
  ALL_CHAPTERS,
  CHAP_TO_LESSON,
  LESSONS,
  REAL_EXAMS,
  SICHUAN_DRILLS,
  SUBJECTS,
  clamp,
  mergeRealExamsWithInjected,
  todayIso,
} from '../data/curriculum';
import { KcGraphIndex, buildKcGraphIndex } from '../data/kcGraph';
import {
  CausalRootId,
  CognitiveMasteryClass,
  KcErrorBankEntry,
  KcMemoryDimensions,
  KcNode,
  MistakeRecord,
  PseudoCriterionId,
  QuestionAttemptTelemetry,
  RealExamItem,
  SubjectKey,
  TelemetryEventRecord,
  WorkbenchState,
} from '../types/workbench';

const TRANSFER_CONTEXT_RE =
  /情境|实际|生活|科学前沿|新材料|航天|新能源|生物工程|工艺|流程|实验设计|实验探究|图像|曲线|新高考|模型|迁移/;

function isTransferStemText(text: string): boolean {
  return TRANSFER_CONTEXT_RE.test(text);
}

export interface KcUnifiedMetrics {
  node: KcNode;
  events: TelemetryEventRecord[];
  mistakes: MistakeRecord[];
  attempts: number;
  corrects: number;
  wrongs: number;
  unmasteredWrongs: number;
  avgTimeSec: number;
  totalPauses: number;
  avgPauses: number;
  longestPauseSec: number;
  totalSwitches: number;
  explainViewCount: number;
  helpRequestCount: number;
  scratchpadCount: number;
  trueMasteryCount: number;
  pseudoMasteryCount: number;
  luckyGuessCount: number;
  unmasteredCount: number;
  pointMasteryPct: number;
  effectiveMasteryPct: number;
  prereqHealthPct: number;
  weakPrereqKcIds: string[];
  dimensions: KcMemoryDimensions;
}

export interface UnifiedKnowledgeTelemetrySnapshot {
  kcGraph: KcGraphIndex;
  events: TelemetryEventRecord[];
  byKcId: Record<string, KcUnifiedMetrics>;
  kcErrorBank: KcErrorBankEntry[];
  summary: {
    totalKcCount: number;
    coveredKcCount: number;
    totalEventsCount: number;
    liveStreamEventsCount: number;
    totalPauseCount: number;
    helpRequestRatePct: number;
    explainViewRatePct: number;
    scratchpadRatePct: number;
    totalErrorsAttachedToKc: number;
    affectedKcCount: number;
  };
}

export const CAUSAL_ROOT_LABELS: Record<CausalRootId, string> = {
  'know-concept': '概念边界 / 反例盲区',
  'know-formula': '公式 / 反应机理记混',
  'know-model': '物理模型 / 生活直觉误用',
  'read-qualifier': '限定词 / 否定词漏看',
  'read-condition': '图像坐标 / 隐含过程误读',
  'read-ask': '设问对象答非所问',
  'calc-algebra': '正负号 / 移项 / 代数运算失误',
  'calc-unit': '单位换算 / 数量级 / 矢量方向',
  'calc-balance': '化学配平 / 守恒系数遗漏',
  'expr-skip': '大题关键方程 / 因果链跳步',
  'expr-term': '专有名词 / 化学状态符号错漏',
  'expr-struct': '实验设计缺对照 / 单一变量模板',
  'time-stall': '单题恋战超时挤占后卷',
  'time-rush': '末段急躁扫题与匆忙涂卡',
  'time-sequence': '开卷题序节奏失衡',
  'mind-switch': '反复犹豫改选把对改错',
  'mind-panic': '新情境 / 长题干畏难跳帧',
  'mind-overconf': '熟题大意轻敌漏看变形',
};

export function inferCausalRootIdFromMistakeRecord(m: MistakeRecord): CausalRootId {
  if (m.causalRootId && CAUSAL_ROOT_LABELS[m.causalRootId]) {
    return m.causalRootId;
  }
  const text = `${m.source} ${m.q} ${m.why} ${m.trap}`.toLowerCase();

  if (/单位|量纲|正方向|符号|焦耳|ev|cm|ml|摄氏度/.test(text) || m.trap === '单位与符号') {
    return 'calc-unit';
  }
  if (/配平|守恒|计量数|电荷|电子转移|mno4|cr2o7/.test(text)) {
    return 'calc-balance';
  }
  if (/超时|时间不够|来不及|没时间|涂卡/.test(text)) {
    return /涂卡|最后/.test(text) ? 'time-rush' : 'time-stall';
  }
  if (/改选|改错|犹豫|后悔/.test(text)) {
    return 'mind-switch';
  }
  if (/对照组|单一变量|等量|适宜|实验设计/.test(text)) {
    return 'expr-struct';
  }
  if (/错别字|沉淀|可逆|气体符号|↑|↓|状态|名称|专有/.test(text)) {
    return 'expr-term';
  }
  if (/跳步|过程|采分点|公式书写/.test(text) || m.trap === '推导跳步') {
    return 'expr-skip';
  }
  if (/图像|纵轴|横轴|坐标|斜率|截距|隐含|恰好|刚好/.test(text)) {
    return 'read-condition';
  }
  if (/答非所问|求的是|看成|名称还是|质量分数/.test(text)) {
    return 'read-ask';
  }
  if (
    /不正确|错误的是|至少|最多|标况|恒容|过量|少量|忽略|审题|限定词/.test(text) ||
    m.trap === '审题失误'
  ) {
    return 'read-qualifier';
  }
  if (/算错|移项|开方|正负|通分|约分|计算/.test(text) || m.trap === '计算失误') {
    return 'calc-algebra';
  }
  if (/公式|方程|机理|定律/.test(text) || m.trap === '公式记错') {
    return 'know-formula';
  }
  if (/直觉|生活经验|误以为/.test(text) || m.trap === '经验误用') {
    return 'know-model';
  }
  if (/新情境|新信息|阅读|看不懂/.test(text)) {
    return 'mind-panic';
  }
  if (/大意|眼熟|习惯性/.test(text)) {
    return 'mind-overconf';
  }
  return 'know-concept';
}

export function inferCausalRootIdFromTelemetryEvent(
  ev: Pick<
    TelemetryEventRecord,
    | 'qKey'
    | 'subj'
    | 'label'
    | 'ok'
    | 'timeSec'
    | 'answerSwitches'
    | 'pauseCount'
    | 'helpRequested'
    | 'masteryClass'
    | 'confidence'
    | 'trap'
    | 'reasonText'
    | 'recordedAt'
  > & { key?: string }
): CausalRootId | null {
  if (ev.answerSwitches > 0 && !ev.ok) {
    return 'mind-switch';
  }
  if ((ev.timeSec >= 75 || ev.pauseCount >= 3) && !ev.ok) {
    return 'time-stall';
  }
  if (ev.masteryClass === 'pseudo_mastery' && ev.confidence === 'sure' && !ev.ok) {
    return 'mind-overconf';
  }
  if (!ev.ok && ev.trap) {
    return inferCausalRootIdFromMistakeRecord({
      id: ev.qKey || ev.key || 'ev',
      subj: ev.subj,
      source: ev.label,
      q: ev.reasonText,
      correctChoice: '',
      why: ev.reasonText,
      trap: ev.trap,
      addedAt: ev.recordedAt,
      nextReviewAt: ev.recordedAt,
      reviewCount: 0,
      mastered: false,
    });
  }
  if (ev.ok && ev.helpRequested) {
    return 'know-formula';
  }
  return null;
}

export function resolveKcIdFromGraph(
  graph: KcGraphIndex,
  opts: {
    kcId?: string;
    chapId?: string;
    lessonId?: string;
    realId?: string;
    drillId?: string;
    subj?: SubjectKey;
    textHint?: string;
  }
): string {
  if (opts.kcId && graph.byKcId[opts.kcId]) return opts.kcId;
  if (opts.chapId && graph.byChapId[opts.chapId]) return graph.byChapId[opts.chapId].kcId;
  if (opts.lessonId && graph.byLessonId[opts.lessonId]) {
    return graph.byLessonId[opts.lessonId].kcId;
  }
  if (opts.realId && graph.byRealId[opts.realId]) return graph.byRealId[opts.realId];
  if (opts.drillId && graph.byDrillId[opts.drillId]) return graph.byDrillId[opts.drillId];

  if (opts.textHint) {
    const clean = opts.textHint.toLowerCase();
    const candidates = opts.subj
      ? graph.nodes.filter((n) => n.subj === opts.subj)
      : graph.nodes;
    const hit = candidates.find(
      (n) =>
        clean.includes(n.title.slice(0, 3).toLowerCase()) ||
        n.questionTypes.some((qt) => clean.includes(qt.slice(0, 3).toLowerCase())) ||
        n.atomicPoints.some((pt) => {
          const seg = pt.replace(/[①②③④⑤⑥：:，,]/g, '').slice(0, 4).toLowerCase();
          return seg.length >= 2 && clean.includes(seg);
        })
    );
    if (hit) return hit.kcId;
  }

  const first = opts.subj
    ? graph.nodes.find((n) => n.subj === opts.subj)
    : graph.nodes[0];
  return first ? first.kcId : 'KC-MATH-01';
}

function isRealPickCorrect(item: RealExamItem, picked: number | number[]): boolean {
  const correctArr = Array.isArray(item.a) ? item.a : [item.a as number];
  const pickedArr = Array.isArray(picked) ? picked : [picked];
  return (
    correctArr.length === pickedArr.length &&
    correctArr.every((v) => pickedArr.includes(v))
  );
}

const UNIFIED_SNAPSHOT_CACHE = new WeakMap<
  WorkbenchState,
  UnifiedKnowledgeTelemetrySnapshot
>();

export function buildUnifiedKnowledgeTelemetrySnapshot(
  state: WorkbenchState
): UnifiedKnowledgeTelemetrySnapshot {
  const cached = UNIFIED_SNAPSHOT_CACHE.get(state);
  if (cached) return cached;
  const kcGraph = buildKcGraphIndex(state.injectedExams);
  const events: TelemetryEventRecord[] = [];
  const seenQKeys = new Set<string>();
  const today = todayIso();

  // 1. Ingest append-only live telemetryStream (richest source: pauses, switches, explain, help, scratchpad)
  const stream = state.telemetryStream || [];
  stream.forEach((ev) => {
    const kcId = resolveKcIdFromGraph(kcGraph, {
      kcId: ev.kcId,
      chapId: ev.chapId,
      lessonId: ev.lessonId,
      subj: ev.subj,
      textHint: ev.label,
    });
    seenQKeys.add(ev.qKey);
    events.push({
      ...ev,
      kcId,
      pausePoints: ev.pausePoints || [],
      pauseCount: ev.pauseCount ?? (ev.pausePoints?.length || 0),
      longestPauseSec: ev.longestPauseSec ?? 0,
      helpTypes: ev.helpTypes || [],
      scratchpadStrokeCount:
        ev.scratchpadStrokeCount ?? (ev.scratchpadStrokes?.length || 0),
      causalRootId:
        ev.causalRootId ||
        inferCausalRootIdFromTelemetryEvent({ ...ev, key: ev.qKey }) ||
        undefined,
    });
  });

  // 2. Backfill from state.telemetry dictionary if any record isn't in telemetryStream yet
  (Object.values(state.telemetry || {}) as QuestionAttemptTelemetry[]).forEach((rec) => {
    if (seenQKeys.has(rec.key)) return;
    seenQKeys.add(rec.key);
    const kcId = resolveKcIdFromGraph(kcGraph, {
      kcId: rec.kcId,
      chapId: rec.chapId,
      lessonId: rec.lessonId,
      subj: rec.subj,
      textHint: rec.label,
    });
    const pauseCount = rec.pauseCount ?? Math.floor(rec.hesitationCount / 2);
    const longestPauseSec =
      rec.longestPauseSec ?? (pauseCount > 0 ? Math.min(28, Math.round(rec.timeSec * 0.35)) : 0);
    const ev: TelemetryEventRecord = {
      id: `ev-${rec.key}`,
      qKey: rec.key,
      kcId,
      subj: rec.subj,
      chapId: rec.chapId,
      lessonId: rec.lessonId,
      sourceKind: rec.sourceKind,
      label: rec.label,
      ok: rec.ok,
      timeSec: rec.timeSec,
      pausePoints: rec.pausePoints || [],
      pauseCount,
      longestPauseSec,
      hesitationCount: rec.hesitationCount,
      answerSwitches: rec.answerSwitches,
      viewedExplanation: Boolean(rec.viewedExplanation),
      explanationViewSec: rec.explanationViewSec ?? 0,
      helpRequested: Boolean(rec.helpRequested),
      helpCount: rec.helpCount ?? 0,
      helpTypes: rec.helpTypes || [],
      hasScratchpad: Boolean(rec.hasScratchpad),
      scratchpadStrokeCount:
        rec.scratchpadStrokeCount ?? (rec.scratchpadStrokes?.length || 0),
      scratchpadStrokes: rec.scratchpadStrokes,
      scratchpadNote: rec.scratchpadNote,
      confidence: rec.confidence,
      trap: rec.trap,
      masteryClass: rec.masteryClass,
      stabilityScore: rec.stabilityScore,
      reasonText: rec.reasonText,
      recordedAt: rec.recordedAt,
    };
    ev.causalRootId =
      inferCausalRootIdFromTelemetryEvent({ ...ev, key: rec.key }) || undefined;
    events.push(ev);
  });

  // 3. Normalize historical quiz / drill / real attempts so all engines share one dataset
  LESSONS.forEach((lesson) => {
    lesson.quiz.forEach((q, qi) => {
      const qKey = `quiz:${lesson.id}:${qi}`;
      if (seenQKeys.has(qKey)) return;
      const rec = state.quiz[`${lesson.id}:${qi}`];
      if (!rec) return;
      seenQKeys.add(qKey);

      const linkedChap = ALL_CHAPTERS.find((c) => CHAP_TO_LESSON[c.id] === lesson.id)?.id;
      const kcId = resolveKcIdFromGraph(kcGraph, {
        chapId: linkedChap,
        lessonId: lesson.id,
        subj: lesson.chain,
      });
      const priorFamiliar =
        !!state.lessons[lesson.id] ||
        (!!linkedChap &&
          Object.entries(state.pts).some(
            ([k, v]) => k.startsWith(`${linkedChap}:`) && v === 2
          ));

      let masteryClass: CognitiveMasteryClass = rec.ok
        ? 'true_mastery'
        : priorFamiliar
        ? 'pseudo_mastery'
        : 'unmastered';
      let reasonText = rec.ok
        ? '历史自测作对（已归入 KC 遥测基线）'
        : priorFamiliar
        ? '已标熟/读过讲义但自测出错'
        : '自测未作对';
      let stabilityScore = rec.ok ? 78 : 18;

      if (rec.ok && q.d === 1) {
        const harderWrong = lesson.quiz.some(
          (oq, oqi) => oq.d > 1 && state.quiz[`${lesson.id}:${oqi}`]?.ok === false
        );
        if (harderWrong) {
          masteryClass = 'pseudo_mastery';
          stabilityScore = 46;
          reasonText = '基础题答对但同讲中档/进阶变形失守';
        }
      }

      const trap = !rec.ok
        ? q.traps?.find((t) => t.oi === rec.picked)?.t || '概念混淆'
        : undefined;

      const ev: TelemetryEventRecord = {
        id: `legacy-${qKey}`,
        qKey,
        kcId,
        subj: lesson.chain,
        chapId: linkedChap,
        lessonId: lesson.id,
        sourceKind: 'quiz',
        label: `第 ${lesson.no} 讲自测 Q${qi + 1}`,
        ok: rec.ok,
        timeSec: q.d === 3 ? 42 : 24,
        pausePoints: [],
        pauseCount: 0,
        longestPauseSec: 0,
        hesitationCount: 0,
        answerSwitches: 0,
        viewedExplanation: !rec.ok,
        explanationViewSec: !rec.ok ? 12 : 0,
        helpRequested: false,
        helpCount: 0,
        helpTypes: [],
        hasScratchpad: false,
        scratchpadStrokeCount: 0,
        confidence: 'sure',
        trap,
        isVariant: q.d >= 2,
        isTransferContext: q.d === 3 || isTransferStemText(q.q),
        difficulty: q.d,
        masteryClass,
        stabilityScore,
        reasonText,
        recordedAt: today,
        isNormalizedLegacy: true,
      };
      ev.causalRootId =
        inferCausalRootIdFromTelemetryEvent({ ...ev, key: qKey }) || undefined;
      events.push(ev);
    });
  });

  const drillLookup = new Map(SICHUAN_DRILLS.map((d) => [d.id, d]));
  Object.entries(state.drill).forEach(([drillId, rec]) => {
    const qKey = `drill:${drillId}`;
    if (seenQKeys.has(qKey)) return;
    const item = drillLookup.get(drillId);
    if (!item) return;
    seenQKeys.add(qKey);

    const kcId = resolveKcIdFromGraph(kcGraph, {
      drillId,
      chapId: item.chapId,
      lessonId: item.lessonId,
      subj: item.subj,
    });
    const priorFamiliar = Object.entries(state.pts).some(
      ([k, v]) => k.startsWith(`${item.chapId}:`) && v === 2
    );
    const masteryClass: CognitiveMasteryClass = rec.ok
      ? 'true_mastery'
      : priorFamiliar
      ? 'pseudo_mastery'
      : 'unmastered';
    const trap = !rec.ok ? item.traps[rec.picked] || '概念混淆' : undefined;

    const ev: TelemetryEventRecord = {
      id: `legacy-${qKey}`,
      qKey,
      kcId,
      subj: item.subj,
      chapId: item.chapId,
      lessonId: item.lessonId,
      sourceKind: 'drill',
      label: `四川对标 · ${item.tag}`,
      ok: rec.ok,
      timeSec: 36,
      pausePoints: [],
      pauseCount: 0,
      longestPauseSec: 0,
      hesitationCount: 0,
      answerSwitches: 0,
      viewedExplanation: !rec.ok,
      explanationViewSec: !rec.ok ? 15 : 0,
      helpRequested: false,
      helpCount: 0,
      helpTypes: [],
      hasScratchpad: false,
      scratchpadStrokeCount: 0,
      confidence: 'sure',
      trap,
      isVariant: item.difficulty !== '易',
      isTransferContext:
        item.difficulty === '难' || isTransferStemText(`${item.tag} ${item.q}`),
      difficulty: item.difficulty,
      masteryClass,
      stabilityScore: rec.ok ? 80 : 20,
      reasonText: rec.ok
        ? '历史对标特训答对'
        : priorFamiliar
        ? '本章曾自评熟，但在对标变式失误'
        : '对标特训答错',
      recordedAt: today,
      isNormalizedLegacy: true,
    };
    ev.causalRootId =
      inferCausalRootIdFromTelemetryEvent({ ...ev, key: qKey }) || undefined;
    events.push(ev);
  });

  const mergedExams = mergeRealExamsWithInjected(REAL_EXAMS, state.injectedExams);
  const realItemLookup = new Map<string, { year: string; item: RealExamItem }>();
  Object.entries(mergedExams).forEach(([yr, paper]) => {
    paper.items.forEach((it) => realItemLookup.set(it.id, { year: yr, item: it }));
  });

  Object.entries(state.real).forEach(([realId, picked]) => {
    if (seenQKeys.has(`real:${realId}`) || seenQKeys.has(`municipal:${realId}`)) {
      return;
    }
    const found = realItemLookup.get(realId);
    if (!found) return;
    const { year, item } = found;
    seenQKeys.add(`real:${realId}`);

    const ok = isRealPickCorrect(item, picked);
    const kcId = resolveKcIdFromGraph(kcGraph, {
      realId,
      chapId: item.chapId,
      lessonId: item.lesson,
      subj: item.subj,
    });
    const priorFamiliar =
      (!!item.lesson && !!state.lessons[item.lesson]) ||
      (!!item.chapId &&
        Object.entries(state.pts).some(
          ([k, v]) => k.startsWith(`${item.chapId}:`) && v === 2
        ));
    const masteryClass: CognitiveMasteryClass = ok
      ? 'true_mastery'
      : priorFamiliar
      ? 'pseudo_mastery'
      : 'unmastered';
    const trap = !ok ? '审题失误' : undefined;

    const ev: TelemetryEventRecord = {
      id: `legacy-real:${realId}`,
      qKey: `real:${realId}`,
      kcId,
      subj: item.subj,
      chapId: item.chapId,
      lessonId: item.lesson,
      sourceKind: 'real',
      label: `${year}真题 · 第${item.no}题`,
      ok,
      timeSec: 48,
      pausePoints: [],
      pauseCount: 0,
      longestPauseSec: 0,
      hesitationCount: 0,
      answerSwitches: 0,
      viewedExplanation: !ok,
      explanationViewSec: !ok ? 18 : 0,
      helpRequested: false,
      helpCount: 0,
      helpTypes: [],
      hasScratchpad: false,
      scratchpadStrokeCount: 0,
      confidence: 'sure',
      trap,
      isVariant: true,
      isTransferContext:
        Number(year) >= 2020 ||
        item.track === 'gaokao1' ||
        Boolean(item.mat) ||
        isTransferStemText(`${item.subType || ''} ${item.q}`),
      difficulty: item.difficulty,
      masteryClass,
      stabilityScore: ok ? 82 : 18,
      reasonText: ok
        ? '历史真题作对'
        : priorFamiliar
        ? '自评或讲义已学过，但真题实测出错'
        : '真题实测出错',
      recordedAt: today,
      isNormalizedLegacy: true,
    };
    ev.causalRootId =
      inferCausalRootIdFromTelemetryEvent({ ...ev, key: ev.qKey }) || undefined;
    events.push(ev);
  });

  // Sort chronological newest first (with live non-legacy prioritized for equal timestamps)
  events.sort((a, b) => {
    if (a.recordedAt !== b.recordedAt) return a.recordedAt < b.recordedAt ? 1 : -1;
    if (Boolean(a.isNormalizedLegacy) !== Boolean(b.isNormalizedLegacy)) {
      return a.isNormalizedLegacy ? 1 : -1;
    }
    return 0;
  });

  // 4. Attach every personal MistakeRecord to its canonical KC
  const mistakesByKc: Record<string, MistakeRecord[]> = {};
  state.wrongs.forEach((m) => {
    const kcId = resolveKcIdFromGraph(kcGraph, {
      kcId: m.kcId,
      chapId: m.chapId,
      lessonId: m.lessonId,
      subj: m.subj,
      textHint: `${m.source} ${m.q}`,
    });
    if (!mistakesByKc[kcId]) mistakesByKc[kcId] = [];
    mistakesByKc[kcId].push({ ...m, kcId });
  });

  // 5. Build per-KC unified metrics
  const eventsByKc: Record<string, TelemetryEventRecord[]> = {};
  events.forEach((ev) => {
    if (!eventsByKc[ev.kcId]) eventsByKc[ev.kcId] = [];
    eventsByKc[ev.kcId].push(ev);
  });

  // Precompute FSRS card memory stats grouped by chapId
  const cardStatsByChap: Record<
    string,
    { total: number; reviewed: number; avgCardStability: number; lapses: number }
  > = {};
  ALL_CARDS.forEach((card, idx) => {
    const st = state.cardState[String(idx)];
    if (!cardStatsByChap[card.c]) {
      cardStatsByChap[card.c] = { total: 0, reviewed: 0, avgCardStability: 0, lapses: 0 };
    }
    const bucket = cardStatsByChap[card.c];
    bucket.total += 1;
    if (st) {
      bucket.reviewed += 1;
      bucket.avgCardStability += st.stability || 0;
      bucket.lapses += st.lapses || 0;
    }
  });

  const byKcId: Record<string, KcUnifiedMetrics> = {};
  kcGraph.nodes.forEach((node) => {
    const rawKcEvents = eventsByKc[node.kcId] || [];
    const kcMistakes = mistakesByKc[node.kcId] || [];

    // Infer isVariant / isTransferContext for live events missing tags
    const kcEvents = rawKcEvents.map((ev) => {
      const inferredVariant =
        ev.isVariant ??
        (ev.sourceKind === 'drill' ||
          ev.sourceKind === 'real' ||
          ev.sourceKind === 'municipal' ||
          /Q[23]|变式|真题|特训|压轴/.test(ev.label));
      const inferredTransfer =
        ev.isTransferContext ??
        (ev.sourceKind === 'real' ||
          ev.sourceKind === 'municipal' ||
          /Q3|新情境|迁移|科学前沿|实验/.test(ev.label));
      return {
        ...ev,
        isVariant: inferredVariant,
        isTransferContext: inferredTransfer,
      };
    });

    const variantFailureCount =
      kcEvents.filter((e) => !e.ok && e.isVariant).length +
      kcMistakes.filter((m) => !m.mastered && /变式|真题|特训|Q[23]/.test(m.source)).length;
    const anyKcFailure =
      kcEvents.some((e) => !e.ok) || kcMistakes.some((m) => !m.mastered);

    // Cross-KC detection rule:
    // 蒙对 = 用时异常短 + 正确 + 同 KC 变式失败
    kcEvents.forEach((ev) => {
      const rushCutoff = ev.difficulty === '难' || ev.difficulty === 3 ? 14 : 11;
      if (
        ev.ok &&
        !ev.isNormalizedLegacy &&
        ev.timeSec > 0 &&
        ev.timeSec <= rushCutoff &&
        !ev.hasScratchpad &&
        (variantFailureCount > 0 || (anyKcFailure && !ev.isVariant)) &&
        ev.masteryClass !== 'lucky_guess'
      ) {
        ev.masteryClass = 'lucky_guess';
        ev.stabilityScore = Math.min(ev.stabilityScore, 26);
        ev.reasonText = `用时异常短(${ev.timeSec}s)+做对 且同 KC 变式失守 → 判定「这题你蒙对了」`;
      }
    });

    // Replace normalized reference so snapshot events also carry retroactive lucky_guess
    eventsByKc[node.kcId] = kcEvents;
    for (let i = 0; i < events.length; i++) {
      const updated = kcEvents.find((u) => u.id === events[i].id);
      if (updated) events[i] = updated;
    }

    const attempts = kcEvents.length;
    const corrects = kcEvents.filter((e) => e.ok).length;
    const wrongs = attempts - corrects;
    const unmasteredWrongs = kcMistakes.filter((m) => !m.mastered).length;

    const avgTimeSec =
      attempts > 0
        ? Math.round(kcEvents.reduce((a, e) => a + e.timeSec, 0) / attempts)
        : 0;
    const totalPauses = kcEvents.reduce((a, e) => a + e.pauseCount, 0);
    const avgPauses =
      attempts > 0 ? Math.round((totalPauses / attempts) * 10) / 10 : 0;
    const longestPauseSec = kcEvents.reduce(
      (mx, e) => Math.max(mx, e.longestPauseSec || 0),
      0
    );
    const totalSwitches = kcEvents.reduce((a, e) => a + e.answerSwitches, 0);
    const explainViewCount = kcEvents.filter((e) => e.viewedExplanation).length;
    const helpRequestCount = kcEvents.filter((e) => e.helpRequested).length;
    const scratchpadCount = kcEvents.filter((e) => e.hasScratchpad).length;

    const trueMasteryCount = kcEvents.filter((e) => e.masteryClass === 'true_mastery').length;
    const pseudoMasteryCount = kcEvents.filter((e) => e.masteryClass === 'pseudo_mastery').length;
    const luckyGuessCount = kcEvents.filter((e) => e.masteryClass === 'lucky_guess').length;
    const unmasteredCount = kcEvents.filter((e) => e.masteryClass === 'unmastered').length;

    const totalPts = Math.max(1, node.atomicPoints.length) * 2;
    const earnedPts = node.atomicPoints.reduce(
      (a, _, pi) => a + (state.pts[`${node.chapId}:${pi}`] || 0),
      0
    );
    const pointMasteryPct = Math.round((earnedPts / totalPts) * 100);
    const lessonDone = Boolean(node.lessonId && state.lessons[node.lessonId]);

    // Effective KC mastery blends self-rated points + live telemetry stability + KC error penalty
    let effectiveMasteryPct = pointMasteryPct;
    if (attempts > 0) {
      const avgStability =
        kcEvents.reduce((a, e) => a + e.stabilityScore, 0) / attempts;
      const frictionPenalty =
        helpRequestCount * 4 + pseudoMasteryCount * 6 + unmasteredWrongs * 9;
      effectiveMasteryPct = Math.round(
        clamp(pointMasteryPct * 0.45 + avgStability * 0.55 - frictionPenalty, 5, 99)
      );
    } else if (unmasteredWrongs > 0) {
      effectiveMasteryPct = Math.max(8, pointMasteryPct - unmasteredWrongs * 14);
    }

    // ---- Compute 4D KC Cognitive Dimensions ----
    // 存储强度 / 提取强度 / 迁移强度 / 稳定性
    const cardStats = cardStatsByChap[node.chapId];
    const cardLapses = cardStats?.lapses || 0;
    const avgCardStab =
      cardStats && cardStats.reviewed > 0
        ? clamp(Math.round((cardStats.avgCardStability / cardStats.reviewed) * 6), 15, 96)
        : 0;

    const oralRec =
      (node.lessonId ? state.oralExplain30?.[node.lessonId] : undefined) ||
      state.oralExplain30?.[node.kcId];
    const recallRec = node.lessonId ? state.recallScores[node.lessonId] : undefined;
    const oralUnclear =
      Boolean(oralRec?.unclear) ||
      (typeof oralRec?.score === 'number' && oralRec.score < 75) ||
      (typeof recallRec?.score === 'number' && recallRec.score < 75);

    const reviewFailedWrongs = kcMistakes.filter((m) => !m.mastered && m.reviewCount > 0).length;
    // Detect chronological cross-day regression (earlier correct -> later wrong)
    let crossDayOkThenFail = 0;
    const sortedChrono = kcEvents
      .slice()
      .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
    for (let i = 0; i < sortedChrono.length; i++) {
      if (sortedChrono[i].ok) {
        const laterFail = sortedChrono.some(
          (e2, j) => j > i && !e2.ok && e2.recordedAt > sortedChrono[i].recordedAt
        );
        if (laterFail) {
          crossDayOkThenFail += 1;
          break;
        }
      }
    }
    const spacedFailureCount = cardLapses + reviewFailedWrongs + crossDayOkThenFail;

    const transferEvents = kcEvents.filter((e) => e.isTransferContext);
    const transferFailureCount =
      transferEvents.filter((e) => !e.ok).length +
      kcMistakes.filter((m) => !m.mastered && isTransferStemText(`${m.source} ${m.q}`)).length;
    const routineCorrectCount = kcEvents.filter((e) => e.ok && !e.isTransferContext).length;
    const origRightCount = kcEvents.filter((e) => e.ok && !e.isVariant).length;
    const luckyRatio = clamp(state.engineConfig?.twinLuckyGuessRatio ?? 0.3, 0.15, 0.5);
    const liveTimes = kcEvents
      .filter((e) => !e.isNormalizedLegacy && e.timeSec > 0)
      .map((e) => e.timeSec)
      .sort((a, b) => a - b);
    const medianTimeSec =
      liveTimes.length > 0 ? liveTimes[Math.floor(liveTimes.length / 2)] : 36;
    const rushCutoffSec = Math.max(4, Math.round(medianTimeSec * luckyRatio));
    const rushCorrectCount = kcEvents.filter(
      (e) => e.ok && !e.isNormalizedLegacy && e.timeSec > 0 && e.timeSec <= rushCutoffSec
    ).length;

    const triggeredCriteria: PseudoCriterionId[] = [];
    if (
      luckyGuessCount > 0 ||
      (rushCorrectCount > 0 && variantFailureCount > 0)
    ) {
      triggeredCriteria.push('rush_plus_variant_fail');
    }
    if (
      (origRightCount > 0 || pointMasteryPct >= 65 || lessonDone) &&
      (variantFailureCount > 0 || unmasteredWrongs > 0)
    ) {
      triggeredCriteria.push('orig_right_variant_wrong');
    }
    if (oralUnclear) {
      triggeredCriteria.push('oral_30s_unclear');
    }
    if (spacedFailureCount > 0) {
      triggeredCriteria.push('spaced_retrieval_fail');
    }
    if (
      (routineCorrectCount > 0 || pointMasteryPct >= 60 || lessonDone) &&
      transferFailureCount > 0
    ) {
      triggeredCriteria.push('context_transfer_collapse');
    }

    // 1) 存储强度 (Storage Strength)
    const rawStorage = Math.round(
      clamp(
        pointMasteryPct * 0.45 +
          (lessonDone ? 24 : 8) +
          (attempts > 0 ? Math.min(24, attempts * 6) : 0) +
          avgCardStab * 0.16,
        pointMasteryPct === 0 && attempts === 0 && !lessonDone ? 10 : 22,
        98
      )
    );

    // 2) 提取强度 (Retrieval Strength)
    const baseRetrieval =
      attempts > 0
        ? Math.round((corrects / attempts) * 75 + (oralRec ? oralRec.score * 0.25 : recallRec ? recallRec.score * 0.25 : 15))
        : oralRec
        ? oralRec.score
        : recallRec
        ? recallRec.score
        : Math.round(pointMasteryPct * 0.65);
    const retrievalPenalty =
      helpRequestCount * 10 +
      explainViewCount * 6 +
      (oralUnclear ? 26 : 0) +
      spacedFailureCount * 16 +
      unmasteredWrongs * 8;
    const rawRetrieval = Math.round(clamp(baseRetrieval - retrievalPenalty, 8, 97));

    // 3) 迁移强度 (Transfer Strength)
    const variantAndTransferPool = kcEvents.filter((e) => e.isVariant || e.isTransferContext);
    let rawTransfer: number;
    if (variantAndTransferPool.length > 0) {
      const vtOk = variantAndTransferPool.filter((e) => e.ok).length;
      const vtRate = Math.round((vtOk / variantAndTransferPool.length) * 100);
      rawTransfer = Math.round(
        clamp(vtRate - transferFailureCount * 22 - variantFailureCount * 10, 6, 97)
      );
    } else {
      rawTransfer = Math.round(
        clamp(
          Math.min(68, rawStorage * 0.72) - transferFailureCount * 25 - unmasteredWrongs * 14,
          10,
          75
        )
      );
    }

    // 4) 稳定性 (Stability)
    const avgTelStab =
      attempts > 0
        ? kcEvents.reduce((a, e) => a + e.stabilityScore, 0) / attempts
        : Math.round(pointMasteryPct * 0.65);
    const rawStability = Math.round(
      clamp(
        avgTelStab -
          luckyGuessCount * 14 -
          spacedFailureCount * 10 -
          totalSwitches * 4 -
          Math.min(18, unmasteredWrongs * 7),
        8,
        98
      )
    );

    const hasEvidence =
      attempts > 0 ||
      kcMistakes.length > 0 ||
      Boolean(oralRec) ||
      Boolean(recallRec) ||
      pointMasteryPct > 0 ||
      lessonDone ||
      (cardStats?.reviewed || 0) > 0 ||
      triggeredCriteria.length > 0;
    let verdict: KcMemoryDimensions['verdict'] = 'untested';
    let verdictLabel: KcMemoryDimensions['verdictLabel'] = '待采集';

    if (hasEvidence) {
      if (triggeredCriteria.includes('context_transfer_collapse')) {
        verdict = 'transfer_failure';
        verdictLabel = '迁移失败';
      } else if (luckyGuessCount > 0 || triggeredCriteria.includes('rush_plus_variant_fail')) {
        verdict = 'lucky_guess';
        verdictLabel = '蒙对';
      } else if (
        triggeredCriteria.length > 0 ||
        pseudoMasteryCount > 0 ||
        unmasteredCount > 0 ||
        rawStability < 64
      ) {
        verdict = 'pseudo_mastery';
        verdictLabel = '假会';
      } else if (
        attempts > 0 &&
        rawStorage >= 65 &&
        rawRetrieval >= 66 &&
        rawTransfer >= 60 &&
        rawStability >= 72
      ) {
        verdict = 'true_mastery';
        verdictLabel = '真会';
      } else if (attempts === 0 && !oralRec && !recallRec) {
        verdict = 'untested';
        verdictLabel = '待采集';
      } else {
        verdict = 'pseudo_mastery';
        verdictLabel = '假会';
      }
    }

    const dimensions: KcMemoryDimensions = {
      kcId: node.kcId,
      storageStrength: rawStorage,
      retrievalStrength: rawRetrieval,
      transferStrength: rawTransfer,
      stability: rawStability,
      verdict,
      verdictLabel,
      triggeredCriteria,
      oralCheckScore: oralRec?.score ?? recallRec?.score,
      oralCheckDate: oralRec?.date ?? recallRec?.date,
      oralElapsedSec: oralRec?.durationSec,
      spacedFailureCount,
      variantFailureCount,
      transferFailureCount,
      rushCorrectCount,
    };

    byKcId[node.kcId] = {
      node,
      events: kcEvents,
      mistakes: kcMistakes,
      attempts,
      corrects,
      wrongs,
      unmasteredWrongs,
      avgTimeSec,
      totalPauses,
      avgPauses,
      longestPauseSec,
      totalSwitches,
      explainViewCount,
      helpRequestCount,
      scratchpadCount,
      trueMasteryCount,
      pseudoMasteryCount,
      luckyGuessCount,
      unmasteredCount,
      pointMasteryPct,
      effectiveMasteryPct,
      prereqHealthPct: 100,
      weakPrereqKcIds: [],
      dimensions,
    };
  });

  // Second pass: evaluate prerequisite health for every KC
  kcGraph.nodes.forEach((node) => {
    const cur = byKcId[node.kcId];
    if (node.prereqKcIds.length === 0) {
      cur.prereqHealthPct = 100;
      cur.weakPrereqKcIds = [];
      return;
    }
    const prereqScores = node.prereqKcIds.map((pid) => {
      const pm = byKcId[pid];
      return pm ? pm.effectiveMasteryPct : 50;
    });
    cur.prereqHealthPct = Math.round(
      prereqScores.reduce((a, b) => a + b, 0) / prereqScores.length
    );
    cur.weakPrereqKcIds = node.prereqKcIds.filter((pid) => {
      const pm = byKcId[pid];
      return pm && (pm.unmasteredWrongs > 0 || pm.effectiveMasteryPct < 55);
    });
  });

  // 6. Build KC-Bound Personal Error Bank (错因挂到 KC 上，而不是挂到题上)
  const kcErrorBank: KcErrorBankEntry[] = [];
  kcGraph.nodes.forEach((node) => {
    const m = byKcId[node.kcId];
    const errorEvents = m.events.filter(
      (e) => !e.ok || e.masteryClass === 'pseudo_mastery' || e.helpRequested
    );
    if (m.mistakes.length === 0 && errorEvents.length === 0) return;

    const rootCounts = new Map<CausalRootId, number>();
    m.mistakes.forEach((w) => {
      const rId = inferCausalRootIdFromMistakeRecord(w);
      rootCounts.set(rId, (rootCounts.get(rId) || 0) + (w.mastered ? 1 : 2));
    });
    errorEvents.forEach((ev) => {
      const rId = ev.causalRootId || inferCausalRootIdFromTelemetryEvent(ev);
      if (rId) {
        rootCounts.set(rId, (rootCounts.get(rId) || 0) + 1);
      }
    });

    const rootBreakdown = Array.from(rootCounts.entries())
      .map(([rootId, count]) => ({
        rootId,
        label: CAUSAL_ROOT_LABELS[rootId],
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const dominant = rootBreakdown[0] || {
      rootId: 'know-concept' as CausalRootId,
      label: CAUSAL_ROOT_LABELS['know-concept'],
      count: 1,
    };

    const totalErrorEvents = Math.max(
      m.mistakes.length,
      m.wrongs + m.pseudoMasteryCount + m.helpRequestCount
    );

    const weakPre = m.weakPrereqKcIds[0]
      ? kcGraph.byKcId[m.weakPrereqKcIds[0]]
      : undefined;

    kcErrorBank.push({
      kcId: node.kcId,
      kcTitle: node.title,
      subj: node.subj,
      chapId: node.chapId,
      lessonId: node.lessonId,
      textbookPages: node.textbookPages,
      prereqKcIds: node.prereqKcIds,
      totalErrorEvents,
      unmasteredCount: m.unmasteredWrongs + m.unmasteredCount,
      dominantRootId: dominant.rootId,
      dominantRootLabel: dominant.label,
      rootBreakdown,
      telemetryFriction: {
        attempts: m.attempts,
        avgTimeSec: m.avgTimeSec,
        avgPauses: m.avgPauses,
        avgSwitches:
          m.attempts > 0
            ? Math.round((m.totalSwitches / m.attempts) * 10) / 10
            : 0,
        helpRatePct:
          m.attempts > 0 ? Math.round((m.helpRequestCount / m.attempts) * 100) : 0,
        explainViewPct:
          m.attempts > 0 ? Math.round((m.explainViewCount / m.attempts) * 100) : 0,
        scratchpadPct:
          m.attempts > 0 ? Math.round((m.scratchpadCount / m.attempts) * 100) : 0,
      },
      linkedMistakeIds: m.mistakes.map((w) => w.id),
      prereqWarning: weakPre
        ? `前置依赖 ${weakPre.kcId}（${weakPre.title}）存在薄弱/未清错因，建议先回 ${weakPre.textbookPages}`
        : undefined,
    });
  });

  kcErrorBank.sort(
    (a, b) =>
      b.unmasteredCount - a.unmasteredCount ||
      b.totalErrorEvents - a.totalErrorEvents
  );

  const liveStreamEventsCount = events.filter((e) => !e.isNormalizedLegacy).length;
  const totalEventsCount = events.length;
  const totalPauseCount = events.reduce((a, e) => a + e.pauseCount, 0);
  const helpReqCount = events.filter((e) => e.helpRequested).length;
  const explainCount = events.filter((e) => e.viewedExplanation).length;
  const scratchCount = events.filter((e) => e.hasScratchpad).length;
  const coveredKcCount = kcGraph.nodes.filter(
    (n) => byKcId[n.kcId].attempts > 0 || byKcId[n.kcId].mistakes.length > 0
  ).length;

  const snapshot: UnifiedKnowledgeTelemetrySnapshot = {
    kcGraph,
    events,
    byKcId,
    kcErrorBank,
    summary: {
      totalKcCount: kcGraph.nodes.length,
      coveredKcCount,
      totalEventsCount,
      liveStreamEventsCount,
      totalPauseCount,
      helpRequestRatePct:
        totalEventsCount > 0 ? Math.round((helpReqCount / totalEventsCount) * 100) : 0,
      explainViewRatePct:
        totalEventsCount > 0 ? Math.round((explainCount / totalEventsCount) * 100) : 0,
      scratchpadRatePct:
        totalEventsCount > 0 ? Math.round((scratchCount / totalEventsCount) * 100) : 0,
      totalErrorsAttachedToKc: kcErrorBank.reduce(
        (a, b) => a + b.totalErrorEvents,
        0
      ),
      affectedKcCount: kcErrorBank.length,
    },
  };
  UNIFIED_SNAPSHOT_CACHE.set(state, snapshot);
  return snapshot;
}

export function getKcBreadcrumbLabel(kcId?: string, subj?: SubjectKey): string {
  if (!kcId) return subj ? SUBJECTS[subj].name : '';
  const g = buildKcGraphIndex();
  const node = g.byKcId[kcId];
  if (!node) return kcId;
  return `${node.kcId} · ${node.title} · ${node.textbookPages}`;
}

export function buildKcDimensionsMap(
  state: WorkbenchState
): Record<string, KcMemoryDimensions> {
  const snap = buildUnifiedKnowledgeTelemetrySnapshot(state);
  const out: Record<string, KcMemoryDimensions> = {};
  Object.values(snap.byKcId).forEach((m) => {
    out[m.node.kcId] = m.dimensions;
  });
  return out;
}

