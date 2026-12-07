import { SUBJECTS } from '../data/meta';
import { LocalSearchDoc, LocalSearchHit, MistakeRecord } from '../types/workbench';

const IDB_NAME = 'gk750_local_fts_v3';
const IDB_VERSION = 1;
const STORE_DOCS = 'docs';
const STORE_META = 'meta';

let cachedDocs: LocalSearchDoc[] = [];
let cachedLower: { doc: LocalSearchDoc; titleLow: string; subLow: string; bodyLow: string }[] = [];
let idbPersisted = false;
let indexingMs = 0;

function extractTokens(q: string): string[] {
  const cleaned = q.trim().toLowerCase();
  if (!cleaned) return [];
  const words = cleaned.split(/\s+/).filter(Boolean);
  const bigrams: string[] = [];
  for (const w of words) {
    bigrams.push(w);
    if (/[\u4e00-\u9fa5]/.test(w) && w.length > 2) {
      for (let i = 0; i < w.length - 1; i++) {
        bigrams.push(w.slice(i, i + 2));
      }
    }
  }
  return Array.from(new Set(bigrams));
}

let staticDocsCache: LocalSearchDoc[] | null = null;
let staticLowerCache: { doc: LocalSearchDoc; titleLow: string; subLow: string; bodyLow: string }[] | null = null;
let loadPromise: Promise<{
  docs: LocalSearchDoc[];
  lower: { doc: LocalSearchDoc; titleLow: string; subLow: string; bodyLow: string }[];
}> | null = null;
let warmTimerId: number | null = null;

async function buildStaticSearchDocsAsync(): Promise<{
  docs: LocalSearchDoc[];
  lower: { doc: LocalSearchDoc; titleLow: string; subLow: string; bodyLow: string }[];
}> {
  if (staticDocsCache && staticLowerCache) {
    return { docs: staticDocsCache, lower: staticLowerCache };
  }
  if (loadPromise) return loadPromise;

  loadPromise = Promise.all([
    import('../data/curriculum'),
    import('../data/municipalMocks'),
    import('../data/questionGenes'),
  ]).then(([curr, muni, genes]) => {
    const docs: LocalSearchDoc[] = [];

    for (const l of curr.LESSONS) {
      docs.push({
        id: `lesson:${l.id}`,
        kind: 'lesson',
        subj: l.chain,
        title: `第 ${l.no} 讲 · ${l.title}`,
        subtitle: `${SUBJECTS[l.chain].name} · ${l.sub}`,
        body: `${l.hook.q} ${l.nail} ${l.blocks
          .map((b) => ('x' in b ? b.x : 'items' in b ? b.items.join(' ') : ''))
          .join(' ')}`.slice(0, 420),
        navTarget: { route: 'learn', lessonId: l.id },
      });
    }

    for (const ch of curr.ALL_CHAPTERS) {
      const subj = ch.subj || 'phy';
      docs.push({
        id: `chapter:${ch.id}`,
        kind: 'chapter',
        subj,
        title: ch.name,
        subtitle: `${SUBJECTS[subj].name} · ${ch.book}`,
        body: ch.pts.join(' · '),
        navTarget: { route: 'learn', sub: 'diag' },
      });
    }

    curr.ALL_CARDS.forEach((c, idx) => {
      docs.push({
        id: `card:${idx}`,
        kind: 'card',
        subj: c.s,
        title: c.q,
        subtitle: `${SUBJECTS[c.s].name} 记忆卡 · 章节 ${c.c}`,
        body: c.a,
        navTarget: { route: 'review', sub: 'cards' },
      });
    });

    for (const g of genes.QUESTION_GENES) {
      docs.push({
        id: `gene:${g.id}`,
        kind: 'gene',
        subj: g.subj,
        title: `${g.code} · ${g.title}`,
        subtitle: `${SUBJECTS[g.subj].name} · ${g.examFreqLabel} · 占分 ${g.scoreStake} 分`,
        body: `${g.corePattern} ${g.invariantLaw} ${g.triggerKeywords.join(' ')} ${g.motherStem.slice(0, 160)}`,
        navTarget: { route: 'practice', sub: 'genes', geneId: g.id },
      });
    }

    Object.entries(curr.REAL_EXAMS).forEach(([yr, paper]) => {
      for (const item of paper.items) {
        if (!curr.isOfficialOrSupplementItem(item, yr)) continue;
        docs.push({
          id: `real:${yr}:${item.id}`,
          kind: 'real',
          subj: item.subj,
          title: `${yr} ${paper.title} · 第${item.no}题`,
          subtitle: `${SUBJECTS[item.subj].name} · ${(item.knowledgeTags || []).slice(0, 3).join(' / ') || '高考真题'}`,
          body: `${item.q} ${item.why || ''}`.slice(0, 360),
          navTarget: { route: 'practice', sub: 'real', year: yr, lessonId: item.lesson },
        });
      }
    });

    Object.values(muni.MUNICIPAL_MOCKS).forEach((paper) => {
      for (const item of paper.items) {
        docs.push({
          id: `muni:${paper.id}:${item.id}`,
          kind: 'municipal',
          subj: item.subj,
          title: `${paper.title} · 第${item.no}题`,
          subtitle: `${SUBJECTS[item.subj].name} · 名市模考 (${paper.city}·${paper.round})`,
          body: `${item.q} ${item.why || ''}`.slice(0, 320),
          navTarget: { route: 'practice', sub: 'real' },
        });
      }
    });

    staticDocsCache = docs;
    staticLowerCache = docs.map((doc) => ({
      doc,
      titleLow: doc.title.toLowerCase(),
      subLow: doc.subtitle.toLowerCase(),
      bodyLow: doc.body.toLowerCase(),
    }));
    return { docs: staticDocsCache, lower: staticLowerCache };
  });

  return loadPromise;
}

export async function ensureSearchDocsLoaded(
  wrongs: MistakeRecord[] = []
): Promise<LocalSearchDoc[]> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const base = await buildStaticSearchDocsAsync();
  const wrongDocs: LocalSearchDoc[] = wrongs.map((w) => ({
    id: `mistake:${w.id}`,
    kind: 'mistake',
    subj: w.subj,
    title: `错题本：${w.q.slice(0, 64)}`,
    subtitle: `${SUBJECTS[w.subj].name} · ${w.trap} · ${w.source}`,
    body: `${w.correctChoice} ${w.why}`,
    navTarget: { route: 'review', sub: 'mistakes' },
  }));

  cachedDocs = [...base.docs, ...wrongDocs];
  cachedLower = [
    ...base.lower,
    ...wrongDocs.map((doc) => ({
      doc,
      titleLow: doc.title.toLowerCase(),
      subLow: doc.subtitle.toLowerCase(),
      bodyLow: doc.body.toLowerCase(),
    })),
  ];

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  indexingMs = Math.max(1, Math.round(t1 - t0));
  return cachedDocs;
}

export async function persistSearchDocsToIndexedDb(docs: LocalSearchDoc[]): Promise<boolean> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return false;
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_DOCS)) {
          db.createObjectStore(STORE_DOCS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        try {
          const tx = db.transaction([STORE_DOCS, STORE_META], 'readwrite');
          const store = tx.objectStore(STORE_DOCS);
          const meta = tx.objectStore(STORE_META);
          store.clear();
          docs.forEach((d) => store.put(d));
          meta.put({
            key: 'snapshot',
            count: docs.length,
            updatedAt: Date.now(),
          });
          tx.oncomplete = () => {
            idbPersisted = true;
            db.close();
            resolve(true);
          };
          tx.onerror = () => {
            db.close();
            resolve(false);
          };
        } catch {
          db.close();
          resolve(false);
        }
      };
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export function warmLocalSearchIndex(wrongs: MistakeRecord[] = []): void {
  if (typeof window === 'undefined') return;
  if (warmTimerId !== null) {
    window.clearTimeout(warmTimerId);
    warmTimerId = null;
  }
  const runWarm = () => {
    void ensureSearchDocsLoaded(wrongs).then((docs) => {
      void persistSearchDocsToIndexedDb(docs);
    });
  };
  warmTimerId = window.setTimeout(() => {
    warmTimerId = null;
    if ('requestIdleCallback' in window) {
      (
        window as Window & {
          requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback(runWarm, { timeout: 2500 });
    } else {
      runWarm();
    }
  }, 900);
}

export function queryLocalSearch(
  query: string,
  kindFilter: LocalSearchDoc['kind'] | 'all' = 'all',
  limit = 60,
  wrongs: MistakeRecord[] = []
): LocalSearchHit[] {
  if (cachedLower.length === 0) {
    void ensureSearchDocsLoaded(wrongs);
    return [];
  }
  const qRaw = query.trim().toLowerCase();
  const tokens = extractTokens(qRaw);

  if (!qRaw) {
    return cachedLower
      .filter((item) => kindFilter === 'all' || item.doc.kind === kindFilter)
      .slice(0, limit)
      .map((item) => ({
        doc: item.doc,
        score: 10,
        snippet: item.doc.body.slice(0, 96),
      }));
  }

  const hits: LocalSearchHit[] = [];

  for (const entry of cachedLower) {
    if (kindFilter !== 'all' && entry.doc.kind !== kindFilter) continue;

    let score = 0;
    if (entry.titleLow.includes(qRaw)) score += 60;
    if (entry.subLow.includes(qRaw)) score += 35;
    if (entry.bodyLow.includes(qRaw)) score += 22;

    for (const tok of tokens) {
      if (tok.length < 2 && tokens.length > 1) continue;
      if (entry.titleLow.includes(tok)) score += 18;
      if (entry.subLow.includes(tok)) score += 10;
      if (entry.bodyLow.includes(tok)) score += 6;
    }

    if (score > 0) {
      if (entry.doc.kind === 'gene') score += 8;
      if (entry.doc.kind === 'mistake') score += 6;
      if (entry.doc.kind === 'lesson') score += 5;

      const idxInBody = entry.bodyLow.indexOf(tokens[0] || qRaw);
      const start = idxInBody > 24 ? idxInBody - 18 : 0;
      const snippet =
        (start > 0 ? '…' : '') +
        entry.doc.body.slice(start, start + 110) +
        (entry.doc.body.length > start + 110 ? '…' : '');

      hits.push({ doc: entry.doc, score, snippet });
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

export function getSearchDbStatus(): {
  docCount: number;
  idbPersisted: boolean;
  indexingMs: number;
} {
  return {
    docCount: cachedDocs.length,
    idbPersisted,
    indexingMs,
  };
}
