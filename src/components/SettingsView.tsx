import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArchiveRestore,
  Calendar,
  Check,
  Download,
  History,
  Info,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { SettingsSubTab } from '../app/routes';
import {
  ALL_CARDS,
  LESSONS,
  REAL_EXAMS,
  isOfficialOrSupplementItem,
  mergeRealExamsWithInjected,
} from '../data/curriculum';
import {
  STAGE_TARGET_600,
  SUBJECTS,
  SUBJECT_ORDER,
  baseTotalScore,
  clamp,
  stageTargetTotalScore,
  targetTotalScore,
  todayIso,
} from '../data/meta';
import { PrivacySharingConfig, SubjectKey, WorkbenchState } from '../types/workbench';
import { SnapshotSummary, listSnapshots } from '../utils/backupStore';
import { sanitizeAndMigrateState } from '../utils/storage';
import { Modal } from './Modal';
import { PWAInstallWidget } from './PWAInstallWidget';

interface SettingsViewProps {
  state: WorkbenchState;
  activeSubTab: SettingsSubTab;
  onChangeSubTab: (sub: SettingsSubTab) => void;
  onUpdateScores: (kind: 'base' | 'stageTarget' | 'target', subj: SubjectKey, val: number) => void;
  onUpdateSprint: (sprint: { startDate: string; examDate: string }) => void;
  onUpdatePrivacyConfig?: (patch: Partial<PrivacySharingConfig>) => void;
  onOpenCalibration: () => void;
  onExport: () => void;
  onApplyImport: (raw: Partial<WorkbenchState>) => void;
  onRestoreSnapshot: (snapState: WorkbenchState) => void;
  onCreateSnapshot: () => void;
  onConfirmReset: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

interface ImportPreviewDiff {
  raw: Partial<WorkbenchState>;
  oldLessons: number;
  newLessons: number;
  oldWrongs: number;
  newWrongs: number;
  oldCards: number;
  newCards: number;
  oldLatestScore: string;
  newLatestScore: string;
}

function summarizeStateMetrics(s: Partial<WorkbenchState>) {
  const lessons = Object.values(s.lessons || {}).filter(Boolean).length;
  const wrongs = (s.wrongs || []).length;
  const cards = Object.keys(s.cardState || {}).length;
  const telemetry =
    (s.telemetryStream || []).length + Object.keys(s.telemetry || {}).length;
  let latestScore = '未录入模考';
  if (s.exams && s.exams.length > 0) {
    const last = s.exams[s.exams.length - 1];
    if (last?.scores) {
      const total = SUBJECT_ORDER.reduce((acc, k) => acc + (Number(last.scores[k]) || 0), 0);
      latestScore = `${total} 分`;
    }
  } else if (s.base) {
    const baseSum = SUBJECT_ORDER.reduce((acc, k) => acc + (Number(s.base?.[k]) || 0), 0);
    latestScore = `${baseSum} 分（摸底）`;
  }
  return { lessons, wrongs, cards, telemetry, latestScore };
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  activeSubTab,
  onChangeSubTab,
  onUpdateScores,
  onUpdateSprint,
  onUpdatePrivacyConfig,
  onOpenCalibration,
  onExport,
  onApplyImport,
  onRestoreSnapshot,
  onCreateSnapshot,
  onConfirmReset,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<ImportPreviewDiff | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmInput, setResetConfirmInput] = useState('');
  const [snapRefreshTick, setSnapRefreshTick] = useState(0);

  const [sprintStart, setSprintStart] = useState(state.sprint?.startDate || todayIso());
  const [sprintExam, setSprintExam] = useState(state.sprint?.examDate || '2026-06-07');

  const snapshots: SnapshotSummary[] = useMemo(() => {
    void snapRefreshTick;
    return listSnapshots();
  }, [snapRefreshTick]);

  const currentStats = useMemo(() => summarizeStateMetrics(state), [state]);
  const officialExamCount = useMemo(
    () =>
      Object.values(mergeRealExamsWithInjected(REAL_EXAMS)).reduce(
        (sum, paper) =>
          sum +
          paper.items.filter((it) => isOfficialOrSupplementItem(it, String(paper.year))).length,
        0
      ),
    []
  );
  const privacyConfig: PrivacySharingConfig = state.privacyConfig ?? {
    teacherCanViewErrors: true,
    teacherCanViewScoreBand: true,
    teacherCanAssign: false,
    parentMode: 'trend_only',
    peerShowRank: false,
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<WorkbenchState>;
        if (!parsed || typeof parsed !== 'object' || !parsed.base || !parsed.target) {
          onNotify('导入校验失败：请选择有效的 750 作战台备份 JSON 文件', 'error');
          return;
        }
        const cleaned = sanitizeAndMigrateState(parsed);
        const curM = summarizeStateMetrics(state);
        const nextM = summarizeStateMetrics(cleaned);
        setImportPreview({
          raw: parsed,
          oldLessons: curM.lessons,
          newLessons: nextM.lessons,
          oldWrongs: curM.wrongs,
          newWrongs: nextM.wrongs,
          oldCards: curM.cards,
          newCards: nextM.cards,
          oldLatestScore: curM.latestScore,
          newLatestScore: nextM.latestScore,
        });
      } catch {
        onNotify('导入失败：JSON 文件解析错误', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: 'profile', label: '基线与冲刺日历' },
              { id: 'data', label: '备份、快照与重置' },
              { id: 'about', label: '客户端与说明' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeSubTab(t.id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeSubTab === t.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenCalibration}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600" />
          <span>打开 90 秒校准向导</span>
        </button>
      </div>

      {activeSubTab === 'profile' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">冲刺周期日历</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  全站倒计时、每日计划窗口与考前两周节奏均动态读取此处起止日期
                </p>
              </div>
              <div className="text-xs text-slate-500 font-mono-num">
                当前倒计时基准：{state.sprint?.examDate || '2026-06-07'}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  冲刺起始日期
                </span>
                <input
                  type="date"
                  value={sprintStart}
                  onChange={(e) => setSprintStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-xs text-slate-900"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-700">目标考试日期</span>
                <input
                  type="date"
                  value={sprintExam}
                  onChange={(e) => setSprintExam(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-xs text-slate-900"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpdateSprint({
                    startDate: sprintStart || todayIso(),
                    examDate: sprintExam || '2026-06-07',
                  })
                }
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                保存冲刺周期
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">六科基线与双轨目标分</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  摸底合计 <span className="font-mono-num font-bold text-slate-900">{baseTotalScore(state)}</span> ·
                  阶段目标 <span className="font-mono-num font-bold text-blue-700">{stageTargetTotalScore(state)}</span> ·
                  终极目标 <span className="font-mono-num font-bold text-slate-900">{targetTotalScore(state)}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {SUBJECT_ORDER.map((sk) => {
                const s = SUBJECTS[sk];
                const st = (state.stageTarget || STAGE_TARGET_600)[sk];
                return (
                  <div key={sk} className="rounded-lg border border-slate-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                      <span>{s.name}</span>
                      <span className="font-mono-num text-slate-500">满分 {s.full}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <label className="space-y-1">
                        <span className="block text-[11px] text-slate-500">最近摸底</span>
                        <input
                          type="number"
                          min={0}
                          max={s.full}
                          value={state.base[sk]}
                          onChange={(e) =>
                            onUpdateScores('base', sk, clamp(Number(e.target.value) || 0, 0, s.full))
                          }
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono-num text-xs"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[11px] text-slate-500">阶段目标</span>
                        <input
                          type="number"
                          min={0}
                          max={s.full}
                          value={st}
                          onChange={(e) =>
                            onUpdateScores('stageTarget', sk, clamp(Number(e.target.value) || 0, 0, s.full))
                          }
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono-num text-xs text-blue-700"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[11px] text-slate-500">终极目标</span>
                        <input
                          type="number"
                          min={0}
                          max={s.full}
                          value={state.target[sk]}
                          onChange={(e) =>
                            onUpdateScores('target', sk, clamp(Number(e.target.value) || 0, 0, s.full))
                          }
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono-num text-xs"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">数据与隐私</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    默认仅保存在本机浏览器与本地 IndexedDB，无云端账号强制上传；以下开关仅作用于导出协作视图与协同可见范围。
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {(
                [
                  {
                    key: 'teacherCanViewErrors',
                    label: '允许老师查看薄弱考点与错因汇总',
                    hint: '仅导出高频错因标签，不含个人笔记原文',
                  },
                  {
                    key: 'teacherCanViewScoreBand',
                    label: '允许老师查看各科目标与模考分数段',
                    hint: '用于诊断性备考评估',
                  },
                  {
                    key: 'teacherCanAssign',
                    label: '允许接收老师布置的定向加练单',
                    hint: '可随时在今日作战台取消固定',
                  },
                  {
                    key: 'peerShowRank',
                    label: '同伴对照中显示匿名进度分位',
                    hint: '关闭则仅显示绝对掌握度与达标线',
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3 cursor-pointer hover:bg-slate-50"
                >
                  <div>
                    <div className="font-semibold text-slate-800">{item.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{item.hint}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(privacyConfig[item.key])}
                    onChange={(e) => onUpdatePrivacyConfig?.({ [item.key]: e.target.checked })}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs">
              <div>
                <div className="font-semibold text-slate-800">家长端只读汇报粒度</div>
                <div className="text-[11px] text-slate-500">控制生成家长摘要时展示的细节程度</div>
              </div>
              <select
                value={privacyConfig.parentMode}
                onChange={(e) =>
                  onUpdatePrivacyConfig?.({
                    parentMode: e.target.value as PrivacySharingConfig['parentMode'],
                  })
                }
                aria-label="家长端汇报粒度"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
              >
                <option value="trend_only">仅展示总分趋势</option>
                <option value="trend_plus_focus">总分趋势 + 本周重点学科</option>
                <option value="full_readonly">完整只读备考报告</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'data' && (
        <div className="space-y-6">
          {/* Export / Import */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">档案导出与差异确认导入</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  导入前会自动弹窗对比新旧数据，并在覆盖写入前为你留存一份历史回滚快照
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onExport}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>导出 JSON 备份</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>导入备份文件</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3.5 text-xs">
              <div>
                <span className="text-slate-500">已学讲数</span>
                <div className="font-mono-num font-bold text-slate-900 text-sm mt-0.5">
                  {currentStats.lessons} 讲
                </div>
              </div>
              <div>
                <span className="text-slate-500">错题本</span>
                <div className="font-mono-num font-bold text-slate-900 text-sm mt-0.5">
                  {currentStats.wrongs} 道
                </div>
              </div>
              <div>
                <span className="text-slate-500">记忆卡记录</span>
                <div className="font-mono-num font-bold text-slate-900 text-sm mt-0.5">
                  {currentStats.cards} 条
                </div>
              </div>
              <div>
                <span className="text-slate-500">最近总分</span>
                <div className="font-mono-num font-bold text-slate-900 text-sm mt-0.5">
                  {currentStats.latestScore}
                </div>
              </div>
            </div>
          </div>

          {/* Local Snapshots */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <History className="h-4 w-4 text-slate-600" />
                  <span>本地历史快照（最多保留 8 份）</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  每次重置、导入或每日首次修改前自动留存，支持随时一键回滚
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCreateSnapshot();
                  setSnapRefreshTick((t) => t + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>立即创建快照</span>
              </button>
            </div>

            {snapshots.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                暂无本地快照记录。点击右上角可手动留存当前进度快照。
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs bg-white hover:bg-slate-50"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-slate-900">
                        {snap.reason} · <span className="font-mono-num text-slate-500">{snap.createdAt}</span>
                      </div>
                      <div className="text-slate-500 font-mono-num">
                        {snap.lessonCount} 讲 / {snap.wrongCount} 错题 / {snap.cardCount} 卡
                        {snap.latestScore !== null ? ` / 最近总分 ${snap.latestScore}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const restored = listSnapshots().find((s) => s.id === snap.id);
                        if (!restored) return;
                        import('../utils/backupStore').then(({ restoreSnapshot }) => {
                          const loaded = restoreSnapshot(snap.id);
                          if (loaded) {
                            onRestoreSnapshot(loaded);
                            setSnapRefreshTick((t) => t + 1);
                          } else {
                            onNotify('快照读取失败或已损坏', 'error');
                          }
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                    >
                      <ArchiveRestore className="h-3.5 w-3.5 text-blue-600" />
                      <span>回滚到此快照</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dangerous Reset Zone */}
          <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-rose-900">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                <span>危险操作：清空并重置学习档案</span>
              </div>
              <p className="text-xs text-rose-800">
                将清空 {currentStats.lessons} 讲 / {currentStats.wrongs} 道错题 / {currentStats.cards} 条卡片记录 / {currentStats.telemetry} 条遥测。需手动输入「重置」二次确认。
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setResetConfirmInput('');
                setResetModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重置全部档案</span>
            </button>
          </div>
        </div>
      )}

      {activeSubTab === 'about' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Info className="h-4 w-4 text-blue-600" />
                <span>关于 750 作战台</span>
              </div>
              <span className="font-mono-num text-[11px] font-semibold text-slate-500">
                版本 v{state.v}.0
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              面向四川新高考 3+1+2 的全科复习作战系统：所有学习记录均按领域拆分保存在本地浏览器存储中，支持离线 PWA 使用与跨设备 JSON 迁移备份。
            </p>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1.5">
              <div>
                内容规模：当前收录{' '}
                <span className="font-mono-num font-semibold text-slate-900">{LESSONS.length}</span> 讲 ·{' '}
                <span className="font-mono-num font-semibold text-slate-900">{officialExamCount}</span> 道真题/补充题 ·{' '}
                <span className="font-mono-num font-semibold text-slate-900">{ALL_CARDS.length}</span> 张记忆卡。
              </div>
              <div>核心引擎：性价比排序（F × E × S × (1-M) / T）、FSRS 提取调度、六类错因诊断、采分点阅卷。</div>
              <div>
                来源口径：<strong>真题原文 / 同类补充</strong>计入真题覆盖与正确率；<strong>地市风格仿真卷 / 考生回忆版 / 生成练习·非真题</strong>单独标识，不混入真题统计。
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">桌面客户端 / 离线安装</h3>
            <p className="text-xs text-slate-600">
              安装为桌面独立窗口应用后，无网络环境也可随时刷真题、查讲义与复习 FSRS 卡片。
            </p>
            <PWAInstallWidget />
          </div>
        </div>
      )}

      {/* Import Diff Preview Modal */}
      <Modal
        open={Boolean(importPreview)}
        title="确认覆盖导入档案"
        subtitle="请核对以下新旧档案差异；确认后将先为您创建导入前快照"
        onClose={() => setImportPreview(null)}
        maxWidthClass="max-w-md"
      >
        {importPreview && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 divide-y divide-slate-100 text-xs">
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-slate-600">已学讲数</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {importPreview.oldLessons} 讲 → {importPreview.newLessons} 讲
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-slate-600">错题数量</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {importPreview.oldWrongs} 道 → {importPreview.newWrongs} 道
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-slate-600">卡片记录</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {importPreview.oldCards} 条 → {importPreview.newCards} 条
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-slate-600">最近总分</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {importPreview.oldLatestScore} → {importPreview.newLatestScore}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyImport(importPreview.raw);
                  setImportPreview(null);
                  setSnapRefreshTick((t) => t + 1);
                }}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                覆盖导入
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Safe Typed Reset Modal */}
      <Modal
        open={resetModalOpen}
        title="确认清空全部学习档案"
        subtitle="此操作不可撤销（系统将自动留存重置前快照以便紧急回滚）"
        onClose={() => setResetModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 leading-relaxed">
            将清空：
            <strong className="font-mono-num">
              {currentStats.lessons} 讲 / {currentStats.wrongs} 道错题 / {currentStats.cards} 条卡片记录 / {currentStats.telemetry} 条遥测
            </strong>
            ，不可撤销。请输入「<strong>重置</strong>」两字以激活确认按钮：
          </div>

          <input
            type="text"
            value={resetConfirmInput}
            onChange={(e) => setResetConfirmInput(e.target.value)}
            placeholder="请输入 重置"
            aria-label="输入重置确认"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              disabled={resetConfirmInput.trim() !== '重置'}
              onClick={() => {
                onConfirmReset();
                setResetModalOpen(false);
                setSnapRefreshTick((t) => t + 1);
              }}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-40 cursor-pointer"
            >
              确认清空并重置
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
