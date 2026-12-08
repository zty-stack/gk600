import { createDefaultState, todayIso } from '../data/meta';
import { normalizeCausalRootId } from '../domain/causalRoot';
import { TelemetryEventRecord, WorkbenchState } from '../types/workbench';
import { pruneSnapshotsToMax } from './backupStore';

export const STORAGE_KEYS = {
  profile: 'gk750_profile_v1',
  progress: 'gk750_progress_v1',
  srs: 'gk750_srs_v1',
  telemetry: 'gk750_telemetry_v1',
  migratedFlag: 'gk750_migrated_v3',
  drillInquiryMode: 'gk750_drill_inquiry_mode_v1',
  tabUsageWeights: 'gk750_tab_usage_weights_v1',
} as const;

const P_GK6 = 'gk' + '600';
const P_SC6 = 'sc' + '600';
const P_SC7 = 'sc' + '750';
const LEGACY_STATE_KEYS = [
  `${P_GK6}_sichuan_workbench_v2`,
  `${P_GK6}.v1`,
  `${P_SC7}_v1`,
  `${P_GK6}_v1`,
  `${P_SC6}_v1`,
  'gk750_v1',
];
const MAX_TELEMETRY_TOTAL = 400;
const MAX_TELEMETRY_PER_KC = 20;

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const domErr = err as { name?: string; code?: number };
  return (
    domErr.name === 'QuotaExceededError' ||
    domErr.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    domErr.code === 22
  );
}

function capTelemetryStream(
  stream: TelemetryEventRecord[] | undefined,
  prevSummary?: { totalCount: number; archivedAt: string }
): {
  stream: TelemetryEventRecord[];
  archivedTelemetrySummary?: { totalCount: number; archivedAt: string };
} {
  if (!stream || stream.length === 0) {
    return { stream: [], archivedTelemetrySummary: prevSummary };
  }
  const perKcCount = new Map<string, number>();
  // Keep newest items (traverse backwards)
  const keptReversed: TelemetryEventRecord[] = [];
  let dropped = 0;
  for (let i = stream.length - 1; i >= 0; i--) {
    const ev = stream[i];
    if (!ev) continue;
    const kc = ev.kcId || 'unknown';
    const cur = perKcCount.get(kc) || 0;
    if (cur >= MAX_TELEMETRY_PER_KC || keptReversed.length >= MAX_TELEMETRY_TOTAL) {
      dropped += 1;
      continue;
    }
    perKcCount.set(kc, cur + 1);
    keptReversed.push({
      ...ev,
      causalRootId: ev.causalRootId ? normalizeCausalRootId(ev.causalRootId, ev.trap) : undefined,
    });
  }
  const capped = keptReversed.reverse();
  if (dropped === 0) {
    return { stream: capped, archivedTelemetrySummary: prevSummary };
  }
  return {
    stream: capped,
    archivedTelemetrySummary: {
      totalCount: (prevSummary?.totalCount || 0) + dropped,
      archivedAt: todayIso(),
    },
  };
}

export function sanitizeAndMigrateState(raw: Partial<WorkbenchState> | null | undefined): WorkbenchState {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  const {
    injectedExams: _inj,
    templateMeta: _tpl,
    ...restRaw
  } = raw as Partial<WorkbenchState> & Record<string, unknown>;

  const merged: WorkbenchState = {
    ...def,
    ...restRaw,
    base: { ...def.base, ...(raw.base || {}) },
    stageTarget: { ...(def.stageTarget || def.target), ...(raw.stageTarget || {}) },
    target: { ...def.target, ...(raw.target || {}) },
    engineConfig: { ...def.engineConfig!, ...(raw.engineConfig || {}) },
    settings: { ...def.settings, ...(raw.settings || {}) },
  };

  // Normalize CausalRootId (18 legacy -> 6 canonical)
  merged.wrongs = (merged.wrongs || []).map((w) => ({
    ...w,
    causalRootId: normalizeCausalRootId(w.causalRootId, w.trap),
  }));

  if (merged.immunityChecks) {
    const nextImm: NonNullable<WorkbenchState['immunityChecks']> = {};
    Object.entries(merged.immunityChecks).forEach(([k, val]) => {
      const canon = normalizeCausalRootId(k);
      const prev = nextImm[canon];
      if (!prev || val.count > prev.count) {
        nextImm[canon] = val;
      }
    });
    merged.immunityChecks = nextImm;
  }

  const capped = capTelemetryStream(merged.telemetryStream, merged.archivedTelemetrySummary);
  merged.telemetryStream = capped.stream;
  merged.archivedTelemetrySummary = capped.archivedTelemetrySummary;

  // Auto-mark calibrated for migrated accounts that already have recorded activity
  if (!merged.calibration) {
    const hasActivity =
      (merged.exams && merged.exams.length > 0) ||
      Object.values(merged.lessons || {}).some(Boolean) ||
      (merged.wrongs && merged.wrongs.length > 0);
    merged.calibration = hasActivity
      ? { calibrated: true, calibratedAt: todayIso(), method: 'manual' }
      : { calibrated: false };
  }

  if (!merged.sprint) {
    merged.sprint = def.sprint;
  }

  return merged;
}

function runOneTimeMigration(): Partial<WorkbenchState> | null {
  if (typeof localStorage === 'undefined') return null;
  if (localStorage.getItem(STORAGE_KEYS.migratedFlag)) return null;

  // Migrate auxiliary preference keys
  try {
    const oldMode = localStorage.getItem(`${P_GK6}_drill_inquiry_mode_v1`);
    if (oldMode && !localStorage.getItem(STORAGE_KEYS.drillInquiryMode)) {
      localStorage.setItem(STORAGE_KEYS.drillInquiryMode, oldMode);
    }
    const oldTabs = localStorage.getItem(`${P_GK6}_recent_tabs_v1`);
    if (oldTabs && !localStorage.getItem(STORAGE_KEYS.tabUsageWeights)) {
      localStorage.setItem(STORAGE_KEYS.tabUsageWeights, oldTabs);
    }
    const oldWeights = localStorage.getItem(`${P_GK6}_tab_usage_weights_v1`);
    if (oldWeights && !localStorage.getItem(STORAGE_KEYS.tabUsageWeights)) {
      localStorage.setItem(STORAGE_KEYS.tabUsageWeights, oldWeights);
    }
  } catch {
    // ignore non-critical key errors
  }

  // Delete legacy IDB store if present
  if (typeof indexedDB !== 'undefined') {
    try {
      indexedDB.deleteDatabase(`${P_GK6}_local_fts_v2`);
    } catch {
      // ignore
    }
  }

  let foundLegacy: Partial<WorkbenchState> | null = null;
  for (const key of LEGACY_STATE_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WorkbenchState>;
        if (parsed && typeof parsed === 'object') {
          foundLegacy = parsed;
          break;
        }
      }
    } catch {
      // skip
    }
  }

  // Clean up old keys once migrated
  try {
    for (const key of [
      ...LEGACY_STATE_KEYS,
      `${P_GK6}_drill_inquiry_mode_v1`,
      `${P_GK6}_recent_tabs_v1`,
      `${P_GK6}_tab_usage_weights_v1`,
      `${P_GK6}_plan_v2`,
    ]) {
      localStorage.removeItem(key);
    }
    localStorage.setItem(STORAGE_KEYS.migratedFlag, '1');
  } catch {
    // ignore
  }

  return foundLegacy;
}

export function loadStateFromStorage(): WorkbenchState {
  if (typeof localStorage === 'undefined') return createDefaultState();

  const migratedLegacy = runOneTimeMigration();
  if (migratedLegacy) {
    const clean = sanitizeAndMigrateState(migratedLegacy);
    saveStateToStorage(clean);
    return clean;
  }

  try {
    const rawProfile = localStorage.getItem(STORAGE_KEYS.profile);
    const rawProgress = localStorage.getItem(STORAGE_KEYS.progress);
    const rawSrs = localStorage.getItem(STORAGE_KEYS.srs);
    const rawTelemetry = localStorage.getItem(STORAGE_KEYS.telemetry);

    if (!rawProfile && !rawProgress && !rawSrs && !rawTelemetry) {
      return createDefaultState();
    }

    const combined: Partial<WorkbenchState> = {
      ...(rawProfile ? JSON.parse(rawProfile) : {}),
      ...(rawProgress ? JSON.parse(rawProgress) : {}),
      ...(rawSrs ? JSON.parse(rawSrs) : {}),
      ...(rawTelemetry ? JSON.parse(rawTelemetry) : {}),
    };
    return sanitizeAndMigrateState(combined);
  } catch {
    return createDefaultState();
  }
}

export function saveStateToStorage(
  state: WorkbenchState,
  onQuotaError?: (message: string) => void
): boolean {
  if (typeof localStorage === 'undefined') return true;
  const clean = sanitizeAndMigrateState(state);

  const chunks: [string, unknown][] = [
    [
      STORAGE_KEYS.profile,
      {
        v: clean.v,
        base: clean.base,
        stageTarget: clean.stageTarget,
        target: clean.target,
        exams: clean.exams,
        settings: clean.settings,
        calibration: clean.calibration,
        sprint: clean.sprint,
        pinnedRoiIds: clean.pinnedRoiIds,
        privacyConfig: clean.privacyConfig,
      },
    ],
    [
      STORAGE_KEYS.progress,
      {
        lessons: clean.lessons,
        pts: clean.pts,
        quiz: clean.quiz,
        drill: clean.drill,
        real: clean.real,
        done: clean.done,
        pomo: clean.pomo,
        trapStat: clean.trapStat,
        recallScores: clean.recallScores,
      },
    ],
    [
      STORAGE_KEYS.srs,
      {
        cardState: clean.cardState,
        wrongs: clean.wrongs,
      },
    ],
    [
      STORAGE_KEYS.telemetry,
      {
        telemetry: clean.telemetry,
        telemetryStream: clean.telemetryStream,
        archivedTelemetrySummary: clean.archivedTelemetrySummary,
        moodByDate: clean.moodByDate,
        energyByDate: clean.energyByDate,
        flowProtectionStats: clean.flowProtectionStats,
        immunityChecks: clean.immunityChecks,
        strategyChecklistDone: clean.strategyChecklistDone,
        simulationHistory: clean.simulationHistory,
        roiCalibration: clean.roiCalibration,
        roiCooldown: clean.roiCooldown,
        oralExplain30: clean.oralExplain30,
        kcDimensions: clean.kcDimensions,
        engineConfig: clean.engineConfig,
        rubricLossLogs: clean.rubricLossLogs,
        resolvedTwinAlerts: clean.resolvedTwinAlerts,
        trendFeedback: clean.trendFeedback,
        savedMaterialSnippets: clean.savedMaterialSnippets,
      },
    ],
  ];

  const writeAll = () => {
    for (const [k, val] of chunks) {
      localStorage.setItem(k, JSON.stringify(val));
    }
    localStorage.setItem(STORAGE_KEYS.migratedFlag, '1');
  };

  try {
    writeAll();
    return true;
  } catch (err) {
    if (isQuotaError(err)) {
      pruneSnapshotsToMax(3);
      try {
        writeAll();
        return true;
      } catch {
        onQuotaError?.('本地存储空间已满，自动清理旧快照后仍无法写入，请在「设置 · 数据」导出备份');
        return false;
      }
    }
    onQuotaError?.('保存本地学习记录时发生异常，请及时导出 JSON 备份');
    return false;
  }
}
