import { SUBJECT_ORDER, todayIso } from '../data/meta';
import { WorkbenchState } from '../types/workbench';

const BACKUP_PREFIX = 'gk750_backup_';

export type SnapshotReason = 'manual' | 'before_import' | 'before_reset' | 'auto';

export interface SnapshotSummary {
  id: string;
  key: string;
  ts: number;
  createdAt: string;
  reason: string;
  lessonCount: number;
  wrongCount: number;
  cardCount: number;
  latestScore: number | null;
}

interface StoredSnapshot {
  id: string;
  ts: number;
  createdAt: string;
  reason: string;
  state: WorkbenchState;
}

function summarizeLatestScore(state: WorkbenchState): number | null {
  if (state.exams && state.exams.length > 0) {
    const last = state.exams[state.exams.length - 1];
    if (last) {
      return SUBJECT_ORDER.reduce((acc, sk) => acc + (Number(last.scores[sk]) || 0), 0);
    }
  }
  return null;
}

function safeCloneWithoutHeavyTemplates(state: WorkbenchState): WorkbenchState {
  const { injectedExams: _inj, templateMeta: _tpl, ...rest } = state;
  return rest;
}

export function createSnapshot(state: WorkbenchState, reason: string): SnapshotSummary | null {
  if (typeof localStorage === 'undefined') return null;
  const ts = Date.now();
  const id = `${ts}`;
  const key = `${BACKUP_PREFIX}${id}`;
  const cleanState = safeCloneWithoutHeavyTemplates(state);
  const payload: StoredSnapshot = {
    id,
    ts,
    createdAt: todayIso(),
    reason,
    state: cleanState,
  };
  try {
    localStorage.setItem(key, JSON.stringify(payload));
    pruneSnapshotsToMax(8);
  } catch {
    // Attempt aggressive prune to make room for current critical snapshot
    pruneSnapshotsToMax(2);
    try {
      localStorage.setItem(key, JSON.stringify(payload));
    } catch {
      return null;
    }
  }
  return {
    id,
    key,
    ts,
    createdAt: payload.createdAt,
    reason,
    lessonCount: Object.values(cleanState.lessons || {}).filter(Boolean).length,
    wrongCount: (cleanState.wrongs || []).length,
    cardCount: Object.keys(cleanState.cardState || {}).length,
    latestScore: summarizeLatestScore(cleanState),
  };
}

export function listSnapshots(): SnapshotSummary[] {
  if (typeof localStorage === 'undefined') return [];
  const items: SnapshotSummary[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith(BACKUP_PREFIX)) continue;
    try {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as StoredSnapshot;
      if (!parsed || !parsed.state) continue;
      items.push({
        id: parsed.id || k.replace(BACKUP_PREFIX, ''),
        key: k,
        ts: Number(parsed.ts) || 0,
        createdAt: parsed.createdAt || '',
        reason: parsed.reason || '手动备份',
        lessonCount: Object.values(parsed.state.lessons || {}).filter(Boolean).length,
        wrongCount: (parsed.state.wrongs || []).length,
        cardCount: Object.keys(parsed.state.cardState || {}).length,
        latestScore: summarizeLatestScore(parsed.state),
      });
    } catch {
      // Skip malformed entry
    }
  }
  return items.sort((a, b) => b.ts - a.ts);
}

export function restoreSnapshot(id: string): WorkbenchState | null {
  if (typeof localStorage === 'undefined') return null;
  const key = id.startsWith(BACKUP_PREFIX) ? id : `${BACKUP_PREFIX}${id}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSnapshot;
    if (!parsed || !parsed.state || !parsed.state.base) return null;
    return safeCloneWithoutHeavyTemplates(parsed.state);
  } catch {
    return null;
  }
}

export function pruneSnapshotsToMax(maxKeep = 3): number {
  if (typeof localStorage === 'undefined') return 0;
  const list = listSnapshots();
  if (list.length <= maxKeep) return 0;
  const toDelete = list.slice(Math.max(0, maxKeep));
  toDelete.forEach((snap) => {
    try {
      localStorage.removeItem(snap.key);
    } catch {
      // ignore
    }
  });
  return toDelete.length;
}
