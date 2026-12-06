import {
  CHAP_TO_LESSON,
  CROSS_LINKS,
  LESSON_MAP,
  MASTERY_750_LESSON_IDS,
  REAL_EXAMS,
  SICHUAN_DRILLS,
  SUBJECTS,
  SUBJECT_ORDER,
  TEXTBOOK_MAP,
  mergeRealExamsWithInjected,
} from './curriculum';
import { QUESTION_GENES } from './questionGenes';
import { KcNode, RealExamPaper, SubjectKey } from '../types/workbench';

const SUBJ_KC_PREFIX: Record<SubjectKey, string> = {
  chinese: 'CHN',
  math: 'MATH',
  english: 'ENG',
  phy: 'PHY',
  chem: 'CHEM',
  bio: 'BIO',
};

const TEXTBOOK_EDITION: Record<SubjectKey, string> = {
  chinese: '统编版',
  math: '人教A版',
  english: '外研版',
  phy: '教科版',
  chem: '人教版',
  bio: '人教版',
};

function computeTextbookPagesLabel(
  subj: SubjectKey,
  chapBook: string,
  sections: string[],
  idxInBook: number
): string {
  const edition = TEXTBOOK_EDITION[subj];
  const bookLabel = chapBook.startsWith(edition) ? chapBook : `${edition} ${chapBook}`;
  const basePage = 8 + (idxInBook % 6) * 22;
  const endPage = basePage + 18;
  const secStr = sections[0] ? ` · ${sections[0]}` : '';
  return `${bookLabel} P${basePage}–P${endPage}${secStr}`;
}

export interface KcGraphIndex {
  nodes: KcNode[];
  byKcId: Record<string, KcNode>;
  byChapId: Record<string, KcNode>;
  byLessonId: Record<string, KcNode>;
  byRealId: Record<string, string>;
  byDrillId: Record<string, string>;
}

const KC_GRAPH_CACHE = new WeakMap<Record<string, RealExamPaper>, KcGraphIndex>();
const DEFAULT_KC_GRAPH_SENTINEL: Record<string, RealExamPaper> = {};

export function buildKcGraphIndex(
  injectedExams?: Record<string, RealExamPaper>
): KcGraphIndex {
  const cacheKey = injectedExams || DEFAULT_KC_GRAPH_SENTINEL;
  const cached = KC_GRAPH_CACHE.get(cacheKey);
  if (cached) return cached;
  const nodes: KcNode[] = [];
  const byKcId: Record<string, KcNode> = {};
  const byChapId: Record<string, KcNode> = {};
  const byLessonId: Record<string, KcNode> = {};

  // 1. Instantiate canonical KC nodes from every curriculum chapter
  SUBJECT_ORDER.forEach((subj) => {
    const chapters = SUBJECTS[subj].chapters;
    const bookCounters: Record<string, number> = {};
    chapters.forEach((ch, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const kcId = `KC-${SUBJ_KC_PREFIX[subj]}-${num}`;
      const lid = CHAP_TO_LESSON[ch.id];
      const lesson = lid ? LESSON_MAP[lid] : undefined;
      const tb = TEXTBOOK_MAP[ch.id];
      const bookIdx = bookCounters[ch.book] || 0;
      bookCounters[ch.book] = bookIdx + 1;

      const sections = tb?.sections || [];
      const labs = tb?.labs || [];

      const node: KcNode = {
        kcId,
        subj,
        chapId: ch.id,
        lessonId: lid,
        lessonNo: lesson?.no,
        title: ch.name,
        book: ch.book,
        textbookPages: computeTextbookPagesLabel(subj, ch.book, sections, bookIdx),
        textbookSections: sections,
        textbookLabs: labs,
        prereqKcIds: [],
        dependentKcIds: [],
        questionTypes: [],
        linkedRealIds: [],
        linkedDrillIds: [],
        linkedGeneIds: [],
        atomicPoints: ch.pts,
        examWeight: ch.w,
        isHard750: !!lid && MASTERY_750_LESSON_IDS.has(lid),
      };

      nodes.push(node);
      byKcId[kcId] = node;
      byChapId[ch.id] = node;
      if (lid && !byLessonId[lid]) {
        byLessonId[lid] = node;
      }
    });
  });

  // 2. Wire intra-subject progression dependencies (sequential curriculum chains)
  SUBJECT_ORDER.forEach((subj) => {
    const subjNodes = nodes.filter((n) => n.subj === subj);
    subjNodes.forEach((node, idx) => {
      if (idx > 0) {
        const prev = subjNodes[idx - 1];
        if (!node.prereqKcIds.includes(prev.kcId)) {
          node.prereqKcIds.push(prev.kcId);
        }
      }
      // Lesson outgoing links become prerequisite links if pointing forward
      if (node.lessonId && LESSON_MAP[node.lessonId]) {
        const l = LESSON_MAP[node.lessonId];
        l.links.forEach((lk) => {
          const targetKc = byLessonId[lk.id];
          if (
            targetKc &&
            targetKc.kcId !== node.kcId &&
            !targetKc.prereqKcIds.includes(node.kcId)
          ) {
            targetKc.prereqKcIds.push(node.kcId);
          }
        });
      }
    });
  });

  // 3. Wire cross-subject isomorphic prerequisites (Math -> Phy/Chem/Bio, Phy -> Chem)
  const SUBJ_RANK: Record<SubjectKey, number> = {
    math: 0,
    phy: 1,
    chem: 2,
    bio: 3,
    chinese: 4,
    english: 5,
  };
  CROSS_LINKS.forEach((cl) => {
    const a = byLessonId[cl.from];
    const b = byLessonId[cl.to];
    if (!a || !b || a.kcId === b.kcId) return;
    if (SUBJ_RANK[a.subj] <= SUBJ_RANK[b.subj]) {
      if (!b.prereqKcIds.includes(a.kcId)) b.prereqKcIds.push(a.kcId);
    } else {
      if (!a.prereqKcIds.includes(b.kcId)) a.prereqKcIds.push(b.kcId);
    }
  });

  // 4. Populate reverse dependentKcIds
  nodes.forEach((n) => {
    n.prereqKcIds.forEach((preId) => {
      const preNode = byKcId[preId];
      if (preNode && !preNode.dependentKcIds.includes(n.kcId)) {
        preNode.dependentKcIds.push(n.kcId);
      }
    });
  });

  // 5. Index Real Exams, Drills, and Question Genes onto each KC
  const byRealId: Record<string, string> = {};
  const byDrillId: Record<string, string> = {};

  const mergedExams = mergeRealExamsWithInjected(REAL_EXAMS, injectedExams);
  Object.values(mergedExams).forEach((paper) => {
    paper.items.forEach((it) => {
      const node =
        (it.chapId && byChapId[it.chapId]) ||
        (it.lesson && byLessonId[it.lesson]) ||
        nodes.find((n) => n.subj === it.subj);
      if (!node) return;
      byRealId[it.id] = node.kcId;
      if (!node.linkedRealIds.includes(it.id)) {
        node.linkedRealIds.push(it.id);
      }
      const qType =
        it.subType ||
        (it.type === 'open' ? '主观大题' : it.type === 'multi' ? '多项选择' : '单项选择');
      if (!node.questionTypes.includes(qType)) {
        node.questionTypes.push(qType);
      }
    });
  });

  SICHUAN_DRILLS.forEach((d) => {
    const node =
      (d.chapId && byChapId[d.chapId]) ||
      (d.lessonId && byLessonId[d.lessonId]) ||
      nodes.find((n) => n.subj === d.subj);
    if (!node) return;
    byDrillId[d.id] = node.kcId;
    if (!node.linkedDrillIds.includes(d.id)) {
      node.linkedDrillIds.push(d.id);
    }
    if (d.tag && !node.questionTypes.includes(d.tag)) {
      node.questionTypes.push(d.tag);
    }
  });

  QUESTION_GENES.forEach((g) => {
    const matchedNodes = new Set<KcNode>();
    if (g.chapId && byChapId[g.chapId]) {
      matchedNodes.add(byChapId[g.chapId]);
    }
    if (g.lessonId && byLessonId[g.lessonId]) {
      matchedNodes.add(byLessonId[g.lessonId]);
    }
    if (matchedNodes.size === 0) {
      const fallback = nodes.find((n) => n.subj === g.subj);
      if (fallback) matchedNodes.add(fallback);
    }
    matchedNodes.forEach((node) => {
      if (!node.linkedGeneIds.includes(g.id)) {
        node.linkedGeneIds.push(g.id);
      }
      if (!node.questionTypes.includes(g.title)) {
        node.questionTypes.push(g.title);
      }
    });
  });

  // Ensure every KC has at least default question type tags
  nodes.forEach((n) => {
    if (n.questionTypes.length === 0) {
      n.questionTypes.push(`${SUBJECTS[n.subj].name}核心考点`);
    }
  });

  const graph: KcGraphIndex = {
    nodes,
    byKcId,
    byChapId,
    byLessonId,
    byRealId,
    byDrillId,
  };
  KC_GRAPH_CACHE.set(cacheKey, graph);
  return graph;
}

export const BASE_KC_GRAPH = buildKcGraphIndex();

export function resolveKcId(opts: {
  kcId?: string;
  chapId?: string;
  lessonId?: string;
  realId?: string;
  drillId?: string;
  subj?: SubjectKey;
  textHint?: string;
}): string {
  if (opts.kcId && BASE_KC_GRAPH.byKcId[opts.kcId]) return opts.kcId;
  if (opts.chapId && BASE_KC_GRAPH.byChapId[opts.chapId]) {
    return BASE_KC_GRAPH.byChapId[opts.chapId].kcId;
  }
  if (opts.lessonId && BASE_KC_GRAPH.byLessonId[opts.lessonId]) {
    return BASE_KC_GRAPH.byLessonId[opts.lessonId].kcId;
  }
  if (opts.realId && BASE_KC_GRAPH.byRealId[opts.realId]) {
    return BASE_KC_GRAPH.byRealId[opts.realId];
  }
  if (opts.drillId && BASE_KC_GRAPH.byDrillId[opts.drillId]) {
    return BASE_KC_GRAPH.byDrillId[opts.drillId];
  }
  if (opts.textHint) {
    const clean = opts.textHint.toLowerCase();
    const candidates = opts.subj
      ? BASE_KC_GRAPH.nodes.filter((n) => n.subj === opts.subj)
      : BASE_KC_GRAPH.nodes;
    const hit = candidates.find(
      (n) =>
        clean.includes(n.title.slice(0, 3).toLowerCase()) ||
        n.questionTypes.some((qt) => clean.includes(qt.slice(0, 3).toLowerCase()))
    );
    if (hit) return hit.kcId;
  }
  const firstOfSubj = opts.subj
    ? BASE_KC_GRAPH.nodes.find((n) => n.subj === opts.subj)
    : BASE_KC_GRAPH.nodes[0];
  return firstOfSubj ? firstOfSubj.kcId : 'KC-MATH-01';
}

export function getKcNode(kcId?: string): KcNode | undefined {
  if (!kcId) return undefined;
  return BASE_KC_GRAPH.byKcId[kcId];
}
