import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Eraser,
  FileCheck2,
  Loader2,
  RotateCcw,
  Scale,
  Sparkles,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_ORDER, todayIso } from '../data/curriculum';
import { getSubjectDeductionRules } from '../data/questionGenes';
import {
  RubricLossLogEntry,
  ScoringBubbleTone,
  ScoringPointStep,
  StepGradeResult,
  SubjectKey,
} from '../types/workbench';
import {
  gradeStudentAnswer,
  parseCustomRubricFromText,
} from '../utils/rubricGrader';
import { SciText } from '../utils/sciText';

interface ExaminerGraderPanelProps {
  rubricKey: string;
  subj?: SubjectKey;
  steps: ScoringPointStep[];
  sampleFlawedAnswer: string;
  sampleSkippedAnswer?: string;
  sampleStandardAnswer: string;
  initialStudentAnswer?: string;
  compact?: boolean;
  onSyncSelfGrade?: (scoreStatus: 0 | 1 | 2) => void;
  rubricLossLogs?: RubricLossLogEntry[];
  onRecordRubricLoss?: (entries: RubricLossLogEntry[]) => void;
}

const CIRCLE_NUMS = ['①', '②', '③', '④', '⑤', '⑥'];

function compressAnswerImage(file: File): Promise<{ base64: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const maxW = 1400;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ base64: dataUrl, previewUrl: dataUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        resolve({ base64: compressed, previewUrl: compressed });
      };
      img.onerror = () => resolve({ base64: dataUrl, previewUrl: dataUrl });
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('读取作答图片失败'));
    reader.readAsDataURL(file);
  });
}

function getBubbleClasses(tone: ScoringBubbleTone, active: boolean, hasText: boolean): string {
  if (!hasText) {
    return active
      ? 'border-[#26231F] bg-[#F8F6F1] text-[#26231F] ring-2 ring-[#26231F]/15'
      : 'border-[#E2DDD4] bg-white text-[#5C564E] hover:border-[#9E978D]';
  }
  if (tone === 'green') {
    return active
      ? 'border-emerald-600 bg-emerald-100 text-emerald-950 ring-2 ring-emerald-500/25'
      : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100/80';
  }
  if (tone === 'yellow') {
    return active
      ? 'border-amber-600 bg-amber-100 text-amber-950 ring-2 ring-amber-500/25'
      : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100/80';
  }
  return active
    ? 'border-rose-600 bg-rose-100 text-rose-950 ring-2 ring-rose-500/25'
    : 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100/80';
}

export const ExaminerGraderPanel: React.FC<ExaminerGraderPanelProps> = ({
  rubricKey,
  subj = 'phy',
  steps,
  sampleFlawedAnswer,
  sampleSkippedAnswer,
  sampleStandardAnswer,
  initialStudentAnswer = '',
  compact = false,
  onSyncSelfGrade,
  rubricLossLogs = [],
  onRecordRubricLoss,
}) => {
  const [studentText, setStudentText] = useState<string>(initialStudentAnswer);
  const [manualOverrides, setManualOverrides] = useState<
    Record<string, 'full' | 'partial' | 'zero'>
  >({});
  const [selectedBubbleId, setSelectedBubbleId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<'rubric' | 'upgrade' | 'phrases' | 'lossmap'>('rubric');
  const [phraseScope, setPhraseScope] = useState<'current' | SubjectKey>('current');
  const [lossRecordedNotice, setLossRecordedNotice] = useState(false);

  // Custom standard answer splitter state
  const [customSplitOpen, setCustomSplitOpen] = useState(false);
  const [customSubj, setCustomSubj] = useState<SubjectKey>(subj);
  const [customStdText, setCustomStdText] = useState('');
  const [customTotalPts, setCustomTotalPts] = useState(10);
  const [customSteps, setCustomSteps] = useState<ScoringPointStep[] | null>(null);

  // Answer OCR upload/paste state
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrNotice, setOcrNotice] = useState<string | null>(null);
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const ocrInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setStudentText(initialStudentAnswer);
    setManualOverrides({});
    setSelectedBubbleId(null);
    setCustomSteps(null);
    setCustomSubj(subj);
    setOcrNotice(null);
    setOcrPreviewUrl(null);
  }, [rubricKey, initialStudentAnswer, subj]);

  const activeSubj = customSteps ? customSubj : subj;
  const activeSteps = customSteps || steps;

  const evalResult = useMemo(
    () => gradeStudentAnswer(studentText, activeSteps, manualOverrides, activeSubj),
    [studentText, activeSteps, manualOverrides, activeSubj]
  );

  // Auto-select first non-green bubble when student text changes if nothing selected or current missing
  useEffect(() => {
    if (!studentText.trim()) {
      setSelectedBubbleId(null);
      return;
    }
    const stillExists = evalResult.stepResults.some((r) => r.step.id === selectedBubbleId);
    if (!stillExists || !selectedBubbleId) {
      const firstDeducted =
        evalResult.stepResults.find((r) => r.bubbleTone === 'red') ||
        evalResult.stepResults.find((r) => r.bubbleTone === 'yellow') ||
        evalResult.stepResults[0];
      if (firstDeducted) {
        setSelectedBubbleId(firstDeducted.step.id);
      }
    }
  }, [studentText, evalResult.stepResults, selectedBubbleId]);

  const activeBubbleResult: StepGradeResult | undefined = useMemo(() => {
    if (!selectedBubbleId) return evalResult.stepResults[0];
    return (
      evalResult.stepResults.find((r) => r.step.id === selectedBubbleId) ||
      evalResult.stepResults[0]
    );
  }, [evalResult.stepResults, selectedBubbleId]);

  const subjectRules = useMemo(() => {
    const targetSubj = phraseScope === 'current' ? activeSubj : phraseScope;
    return getSubjectDeductionRules(targetSubj);
  }, [phraseScope, activeSubj]);

  const aggregatedLossMap = useMemo(() => {
    const sourceLogs: RubricLossLogEntry[] =
      rubricLossLogs.length > 0
        ? rubricLossLogs
        : evalResult.stepResults
            .filter((r) => studentText.trim().length > 0 && r.lostPoints > 0)
            .map((r, idx) => ({
              id: `live-${rubricKey}-${r.step.id}-${idx}`,
              date: todayIso(),
              subj: activeSubj,
              rubricTitle: rubricKey,
              stageLabel: r.step.stageLabel || r.step.title,
              stepTitle: r.step.title,
              lostPoints: r.lostPoints,
              totalPoints: r.step.points,
              diagnosisLabel: r.diagnosisLabel,
              reason: r.whyDeducted,
            }));

    const grouped = new Map<
      string,
      {
        stageLabel: string;
        totalLost: number;
        occurrences: number;
        topDiagnosis: string;
        topReason: string;
        subjs: Set<SubjectKey>;
      }
    >();

    sourceLogs.forEach((entry) => {
      const key = entry.stageLabel || '过程步骤';
      const cur = grouped.get(key) || {
        stageLabel: key,
        totalLost: 0,
        occurrences: 0,
        topDiagnosis: entry.diagnosisLabel,
        topReason: entry.reason,
        subjs: new Set<SubjectKey>(),
      };
      cur.totalLost = Math.round((cur.totalLost + entry.lostPoints) * 10) / 10;
      cur.occurrences += 1;
      cur.subjs.add(entry.subj);
      if (!cur.topReason) cur.topReason = entry.reason;
      grouped.set(key, cur);
    });

    return {
      isLivePreviewOnly: rubricLossLogs.length === 0,
      totalEntries: sourceLogs.length,
      buckets: Array.from(grouped.values()).sort((a, b) => b.totalLost - a.totalLost),
    };
  }, [rubricLossLogs, evalResult.stepResults, studentText, rubricKey, activeSubj]);

  const handleSaveLossMap = () => {
    if (!onRecordRubricLoss || !studentText.trim()) return;
    const deducted = evalResult.stepResults.filter((r) => r.lostPoints > 0);
    if (deducted.length === 0) return;
    const today = todayIso();
    const entries: RubricLossLogEntry[] = deducted.map((r, idx) => ({
      id: `loss-${Date.now()}-${idx}`,
      date: today,
      subj: activeSubj,
      rubricTitle: rubricKey,
      stageLabel: r.step.stageLabel || r.step.title,
      stepTitle: r.step.title,
      lostPoints: r.lostPoints,
      totalPoints: r.step.points,
      diagnosisLabel: r.diagnosisLabel,
      reason: r.whyDeducted,
    }));
    onRecordRubricLoss(entries);
    setLossRecordedNotice(true);
    setRightTab('lossmap');
    window.setTimeout(() => setLossRecordedNotice(false), 2600);
  };

  const handleOverride = (
    stepId: string,
    mode: 'auto' | 'full' | 'partial' | 'zero'
  ) => {
    setManualOverrides((prev) => {
      const next = { ...prev };
      if (mode === 'auto') {
        delete next[stepId];
      } else {
        next[stepId] = mode;
      }
      return next;
    });
  };

  const processAnswerImage = async (file: File) => {
    setOcrLoading(true);
    setOcrNotice(null);
    try {
      const { base64, previewUrl } = await compressAnswerImage(file);
      setOcrPreviewUrl(previewUrl);
      const resp = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: 'image/jpeg',
          mode: 'answer',
        }),
      });
      const json = (await resp.json()) as {
        ok?: boolean;
        message?: string;
        result?: { text?: string };
      };
      if (json.ok && json.result?.text) {
        setStudentText(json.result.text);
        setManualOverrides({});
        setOcrNotice('已原样转录手写作答内容并完成三色采分点匹配，点击气泡可查看逐点扣分原因。');
      } else {
        setOcrNotice(
          json.message || '未配置在线 OCR 密钥：已展示作答原图供对照，可直接输入或粘贴作答文本。'
        );
      }
    } catch {
      setOcrNotice('当前网络离线，已保留作答图片预览，请直接对照输入或点击示例答法。');
    } finally {
      setOcrLoading(false);
    }
  };

  const handlePasteAnswerImage = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void processAnswerImage(file);
          break;
        }
      }
    }
  };

  const handleApplyStepUpgrade = (stepRes: StepGradeResult) => {
    const addition = stepRes.step.standardExpression;
    setStudentText((prev) => {
      const base = prev.trim();
      if (!base) return addition;
      return `${base}\n${addition}`;
    });
    setManualOverrides((prev) => {
      const next = { ...prev };
      delete next[stepRes.step.id];
      return next;
    });
  };

  const handleApplyCustomSplit = () => {
    if (!customStdText.trim()) return;
    const parsed = parseCustomRubricFromText({
      subj: customSubj,
      standardAnswer: customStdText,
      totalScore: customTotalPts,
      rubricId: `${rubricKey}-custom-${Date.now()}`,
    });
    setCustomSteps(parsed);
    setManualOverrides({});
    setCustomSplitOpen(false);
    setSelectedBubbleId(parsed[0]?.id || null);
  };

  const hasText = studentText.trim().length > 0;
  const totalScore = Math.max(1, evalResult.totalScore);
  const earnedPct = Math.round((evalResult.earnedScore / totalScore) * 100);
  const deductedPct = Math.max(0, 100 - earnedPct);

  const suggestedSelfStatus: 0 | 1 | 2 =
    evalResult.scoreRatioPct >= 85 ? 2 : evalResult.scoreRatioPct >= 45 ? 1 : 0;

  const synthesizedSkipSample = useMemo(() => {
    if (sampleSkippedAnswer) return sampleSkippedAnswer;
    const lastStep = activeSteps[activeSteps.length - 1];
    const firstNums = lastStep?.standardExpression.match(/[A-Za-z0-9_=/.]+/g)?.slice(0, 3).join(' ') || '直接写结论';
    return `${firstNums}（跳过前面原始方程与条件）`;
  }, [sampleSkippedAnswer, activeSteps]);

  const greenCount = evalResult.stepResults.filter((r) => r.bubbleTone === 'green').length;
  const yellowCount = evalResult.stepResults.filter((r) => r.bubbleTone === 'yellow').length;
  const redCount = evalResult.stepResults.filter((r) => r.bubbleTone === 'red').length;

  return (
    <div
      className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl overflow-hidden"
      onPaste={handlePasteAnswerImage}
    >
      {/* Top Bar */}
      <div className="px-4 py-3 bg-[#F8F6F1] border-b border-[#E2DDD4] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Scale className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            <span className="text-xs font-semibold text-[#26231F] tracking-wide">
              阅卷人采分诊断 · 三色气泡与标答升格
            </span>
            <span className="text-[11px] text-[#5C564E] font-mono-num">
              {SUBJECTS[activeSubj].name} · {activeSteps.length} 个采分点 · 满分 {evalResult.totalScore} 分
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => ocrInputRef.current?.click()}
              disabled={ocrLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border border-blue-300 bg-blue-50 text-blue-900 hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {ocrLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Camera className="w-3 h-3" />
              )}
              上传作答图 OCR
            </button>
            <input
              ref={ocrInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void processAnswerImage(file);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => {
                setStudentText(synthesizedSkipSample);
                setManualOverrides({});
              }}
              className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              填入跳步/合并式答法
            </button>
            <button
              type="button"
              onClick={() => {
                setStudentText(sampleFlawedAnswer);
                setManualOverrides({});
              }}
              className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              填入缺条件/不规范答法
            </button>
            <button
              type="button"
              onClick={() => {
                setStudentText(sampleStandardAnswer);
                setManualOverrides({});
              }}
              className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              填入满分规范答法
            </button>
            <button
              type="button"
              onClick={() => setCustomSplitOpen((v) => !v)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                customSplitOpen || customSteps
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                  : 'border-[#E2DDD4] bg-white text-[#26231F] hover:border-[#9E978D]'
              }`}
            >
              {customSteps ? '已启用自定义拆解' : '拆解自定义标答'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStudentText('');
                setManualOverrides({});
                setOcrNotice(null);
                setOcrPreviewUrl(null);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded-md border border-[#E2DDD4] bg-[#FFFFFF] text-[#5C564E] hover:text-[#26231F] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Eraser className="w-3 h-3" />
              清空
            </button>
          </div>
        </div>

        {/* Ordered Scoring Pipeline Strip */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-[#5C564E] font-medium mr-1">有序采分链：</span>
          {activeSteps.map((st, idx) => (
            <React.Fragment key={st.id}>
              <button
                type="button"
                onClick={() => setSelectedBubbleId(st.id)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#E2DDD4] bg-white text-[#26231F] hover:border-[#1D4ED8] cursor-pointer transition-colors"
                title={st.strictRule || st.deductionNote}
              >
                <span className="font-semibold">
                  {CIRCLE_NUMS[idx] || `${idx + 1}.`} {st.stageLabel || st.title.replace(/^[①②③④⑤⑥\d.\s]+/, '').slice(0, 10)}
                </span>
                <span className="font-mono-num text-[#1D4ED8] font-semibold">
                  {st.points}分
                </span>
              </button>
              {idx < activeSteps.length - 1 && (
                <ArrowRight className="w-3 h-3 text-[#9E978D] shrink-0" />
              )}
            </React.Fragment>
          ))}
          {activeSteps.some((s) => s.strictRule) && (
            <span className="ml-auto text-[11px] font-medium text-rose-700">
              红线：{activeSteps.find((s) => s.strictRule?.includes('原始公式'))?.strictRule || activeSteps.find((s) => s.strictRule)?.strictRule}
            </span>
          )}
        </div>
      </div>

      <div className={compact ? 'p-3.5 space-y-3.5' : 'p-4 space-y-4'}>
        {/* Optional Custom Standard Answer Splitter */}
        {customSplitOpen && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#26231F]">
                把任意标准答案拆成有序采分点
              </span>
              <div className="flex items-center gap-2 text-xs">
                <select
                  value={customSubj}
                  onChange={(e) => setCustomSubj(e.target.value as SubjectKey)}
                  className="rounded border border-[#E2DDD4] bg-white px-2 py-1 text-xs text-[#26231F]"
                >
                  {SUBJECT_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {SUBJECTS[s].name}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1 text-[11px] text-[#5C564E]">
                  总分
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={customTotalPts}
                    onChange={(e) => setCustomTotalPts(Math.max(2, Number(e.target.value) || 10))}
                    className="w-14 rounded border border-[#E2DDD4] bg-white px-1.5 py-0.5 text-xs font-mono-num text-[#26231F]"
                  />
                </label>
              </div>
            </div>
            <textarea
              rows={3}
              value={customStdText}
              onChange={(e) => setCustomStdText(e.target.value)}
              placeholder="粘贴标准答案（建议用换行、分号或 ①②③④ 分段，例如：① 对物块受力分析（2分）；② 由牛顿第二定律 F = ma（3分）；③ 代入得 a = 5（3分）；④ 结论 v = 15 m/s（2分））"
              className="w-full rounded-md border border-[#E2DDD4] bg-white px-3 py-2 text-xs text-[#26231F] focus:outline-none focus:border-[#1D4ED8]"
            />
            <div className="flex items-center justify-end gap-2">
              {customSteps && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomSteps(null);
                    setCustomSplitOpen(false);
                  }}
                  className="px-2.5 py-1 text-[11px] rounded border border-[#E2DDD4] bg-white text-[#5C564E] hover:text-[#26231F] cursor-pointer"
                >
                  恢复当前题目采分点
                </button>
              )}
              <button
                type="button"
                onClick={handleApplyCustomSplit}
                disabled={!customStdText.trim()}
                className="px-3 py-1 text-[11px] font-semibold rounded bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
              >
                立即拆解并启用判分
              </button>
            </div>
          </div>
        )}

        {/* Student Input + OCR Preview */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-[11px] font-semibold text-[#5C564E]">
              学生作答输入（支持直接输入、Ctrl+V 粘贴答题卡截图或点上方「上传作答图 OCR」）
            </label>
            {Object.keys(manualOverrides).length > 0 && (
              <button
                type="button"
                onClick={() => setManualOverrides({})}
                className="inline-flex items-center gap-1 text-[11px] text-[#1D4ED8] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                恢复自动判分
              </button>
            )}
          </div>

          <div className={ocrPreviewUrl ? 'grid grid-cols-1 md:grid-cols-12 gap-3' : ''}>
            {ocrPreviewUrl && (
              <div className="md:col-span-4 rounded-lg border border-[#E2DDD4] bg-[#F8F6F1] p-2 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#5C564E]">
                  <span>作答原图对照</span>
                  <button
                    type="button"
                    onClick={() => setOcrPreviewUrl(null)}
                    className="text-[#5C564E] hover:text-[#26231F] cursor-pointer"
                    aria-label="关闭原图"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <img
                  src={ocrPreviewUrl}
                  alt="学生手写作答图"
                  className="w-full max-h-36 object-contain rounded border border-[#E2DDD4] bg-white"
                />
              </div>
            )}
            <div className={ocrPreviewUrl ? 'md:col-span-8' : ''}>
              <textarea
                value={studentText}
                onChange={(e) => setStudentText(e.target.value)}
                rows={compact ? 3 : 4}
                placeholder="输入或粘贴你的作答过程（也可点击右上角「填入跳步/合并式答法」体验：第②步只写结果未写原始方程如何触发红色跳步气泡扣分）"
                className="w-full rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] px-3 py-2 text-xs text-[#26231F] leading-relaxed focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {ocrNotice && (
            <div className="rounded-md border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-[11px] text-blue-950">
              {ocrNotice}
            </div>
          )}
        </div>

        {/* Visual Score Bar & 4-State Verdict */}
        <div className="rounded-lg border border-[#E2DDD4] bg-[#F8F6F1] p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-xs font-semibold text-[#5C564E]">模拟阅卷得分</span>
              <span className="text-xl font-bold text-[#26231F] font-mono-num">
                {evalResult.earnedScore}
                <span className="text-xs font-normal text-[#5C564E] ml-0.5">
                  / {evalResult.totalScore} 分
                </span>
              </span>
              <span
                className={`text-xs font-semibold font-mono-num ${
                  !hasText
                    ? 'text-[#5C564E]'
                    : evalResult.deductedScore === 0
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                }`}
              >
                {hasText
                  ? evalResult.deductedScore === 0
                    ? '全点命中 · 0 扣分'
                    : `合计被扣 -${evalResult.deductedScore} 分`
                  : '待输入判分'}
              </span>
              {hasText && (
                <span className="text-[11px] text-[#5C564E] font-mono-num">
                  命中 {greenCount} · 瑕疵/缺条件 {yellowCount} · 跳步 {redCount}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasText && evalResult.deductedScore > 0 && onRecordRubricLoss && (
                <button
                  type="button"
                  onClick={handleSaveLossMap}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{lossRecordedNotice ? '已写入丢分地图 ✓' : '写入「丢分地图」'}</span>
                </button>
              )}
              {hasText && onSyncSelfGrade && (
                <button
                  type="button"
                  onClick={() => onSyncSelfGrade(suggestedSelfStatus)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  按本次模拟得分同步题目成绩（
                  {suggestedSelfStatus === 2
                    ? '完全掌握'
                    : suggestedSelfStatus === 1
                      ? '半对补漏'
                      : '未掌握'}
                  ）
                </button>
              )}
            </div>
          </div>

          <div className="h-3 w-full rounded-md overflow-hidden bg-[#E2DDD4] flex">
            {evalResult.stepResults.map((res) => {
              const stepPct = (res.step.points / totalScore) * 100;
              const earnedSubPct = (res.earnedPoints / res.step.points) * 100;
              const lostSubPct = 100 - earnedSubPct;
              return (
                <button
                  key={res.step.id}
                  type="button"
                  onClick={() => setSelectedBubbleId(res.step.id)}
                  style={{ width: `${stepPct}%` }}
                  className="h-full flex border-r border-white/80 last:border-r-0 cursor-pointer"
                  title={`${res.step.stageLabel || res.step.title}: ${res.diagnosisLabel} (${res.earnedPoints}/${res.step.points}分)`}
                >
                  {earnedSubPct > 0 && (
                    <div
                      style={{ width: `${earnedSubPct}%` }}
                      className={
                        res.bubbleTone === 'green' ? 'bg-emerald-600' : 'bg-amber-500'
                      }
                    />
                  )}
                  {lostSubPct > 0 && (
                    <div
                      style={{ width: `${lostSubPct}%` }}
                      className={hasText ? 'bg-rose-400/85' : 'bg-[#D8D1C5]'}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C564E]">
            <p className="text-[#26231F] font-medium">{evalResult.summaryVerdict}</p>
            <span className="font-mono-num">
              得分率 {earnedPct}% · 失分率 {hasText ? deductedPct : 0}%
            </span>
          </div>
        </div>

        {/* Main Split: Left = Student Answer + Tri-Color Clickable Bubbles; Right = Ordered Rubric / Upgrade / Subject Phrases */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* Left 7 Cols: Answer + Adjacent Tri-Color Bubbles + "Why Deducted" Popover Card */}
          <div className="lg:col-span-7 rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2DDD4]">
              <span className="text-xs font-semibold text-[#26231F]">
                答案透视与三色采分点气泡（点气泡看“为什么扣”与升格方案）
              </span>
              <div className="flex items-center gap-2 text-[10px] text-[#5C564E]">
                <span className="inline-flex items-center gap-1 text-emerald-800">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  绿·命中
                </span>
                <span className="inline-flex items-center gap-1 text-amber-800">
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                  黄·缺条件/不规范
                </span>
                <span className="inline-flex items-center gap-1 text-rose-800">
                  <XCircle className="w-3 h-3 text-rose-600" />
                  红·跳步/漏点
                </span>
              </div>
            </div>

            {/* Answer text + Adjacent Bubble Column */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              {/* Student answer highlighted */}
              <div className="sm:col-span-7 rounded-md border border-[#E2DDD4] bg-white p-3 min-h-[130px]">
                <div className="text-[10px] font-semibold text-[#7C756A] mb-1.5">
                  作答内容高亮（绿底 = 踩中采分元素）
                </div>
                {hasText ? (
                  <div className="text-xs leading-relaxed text-[#26231F] whitespace-pre-wrap">
                    {evalResult.studentHighlights.map((seg, i) =>
                      seg.matched ? (
                        <mark
                          key={i}
                          className="bg-emerald-100 text-emerald-950 px-0.5 rounded border-b border-emerald-500 font-medium"
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <span key={i} className="text-[#5C564E]">
                          {seg.text}
                        </span>
                      )
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-[#7C756A] py-6 text-center">
                    输入或 OCR 识别作答后，答案旁将实时挂出三色采分点气泡。
                  </div>
                )}
              </div>

              {/* Adjacent Tri-Color Scoring Point Bubbles */}
              <div className="sm:col-span-5 space-y-1.5">
                <div className="text-[10px] font-semibold text-[#7C756A] mb-1">
                  答案旁采分点气泡（点击展开诊断）
                </div>
                {evalResult.stepResults.map((res, idx) => {
                  const isActive = activeBubbleResult?.step.id === res.step.id;
                  const circle = CIRCLE_NUMS[idx] || `${res.step.order}.`;
                  const label = res.step.stageLabel || res.step.title.replace(/^[①②③④⑤⑥\d.\s]+/, '').slice(0, 12);

                  return (
                    <button
                      key={res.step.id}
                      type="button"
                      onClick={() => setSelectedBubbleId(res.step.id)}
                      className={`w-full text-left rounded-lg border px-2.5 py-2 transition-all cursor-pointer flex items-center justify-between gap-2 ${getBubbleClasses(
                        res.bubbleTone,
                        isActive,
                        hasText
                      )}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {!hasText ? (
                          <span className="w-3.5 h-3.5 rounded-full border border-[#9E978D] shrink-0" />
                        ) : res.bubbleTone === 'green' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : res.bubbleTone === 'yellow' ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold truncate">
                            {circle} {label}
                          </div>
                          <div className="text-[10px] opacity-85 truncate">
                            {hasText ? res.diagnosisLabel : '等待匹配'}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold font-mono-num shrink-0">
                        {hasText ? `${res.earnedPoints}/${res.step.points}分` : `${res.step.points}分`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Bubble "Why Deducted" Diagnostic Card */}
            {activeBubbleResult && (
              <div
                className={`rounded-lg border p-3 space-y-2 text-xs ${
                  !hasText
                    ? 'border-[#E2DDD4] bg-white'
                    : activeBubbleResult.bubbleTone === 'green'
                      ? 'border-emerald-300 bg-emerald-50/70'
                      : activeBubbleResult.bubbleTone === 'yellow'
                        ? 'border-amber-300 bg-amber-50/70'
                        : 'border-rose-300 bg-rose-50/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-[#26231F]">
                    {hasText && activeBubbleResult.bubbleTone === 'green' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    {hasText && activeBubbleResult.bubbleTone === 'yellow' && (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    {hasText && activeBubbleResult.bubbleTone === 'red' && (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>
                      为什么扣 · 第{CIRCLE_NUMS[activeBubbleResult.step.order - 1] || activeBubbleResult.step.order}步「
                      {activeBubbleResult.step.stageLabel || activeBubbleResult.step.title}」
                    </span>
                    {hasText && (
                      <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-white/90 border border-[#E2DDD4]">
                        {activeBubbleResult.diagnosisLabel}
                      </span>
                    )}
                  </div>
                  <span className="font-mono-num font-bold text-[#26231F]">
                    {hasText
                      ? activeBubbleResult.lostPoints > 0
                        ? `得分 ${activeBubbleResult.earnedPoints}/${activeBubbleResult.step.points}（扣 -${activeBubbleResult.lostPoints}分）`
                        : `得分 ${activeBubbleResult.earnedPoints}/${activeBubbleResult.step.points}（满分）`
                      : `分值 ${activeBubbleResult.step.points} 分`}
                  </span>
                </div>

                <p className="text-[#26231F] leading-relaxed">
                  <span className="font-semibold">判分诊断：</span>
                  <SciText text={activeBubbleResult.whyDeducted} />
                </p>

                {activeBubbleResult.step.strictRule && (
                  <p className="text-[11px] text-rose-800 bg-white/80 rounded border border-rose-200/80 px-2.5 py-1.5">
                    <span className="font-semibold">阅卷红线：</span>
                    <SciText text={activeBubbleResult.step.strictRule} />
                  </p>
                )}

                <div className="rounded-md border border-[#E2DDD4] bg-white p-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#1D4ED8] inline-flex items-center gap-1">
                      <Wand2 className="w-3.5 h-3.5" />
                      标答升格建议
                    </span>
                    {hasText && activeBubbleResult.diagnosis !== 'hit' && (
                      <button
                        type="button"
                        onClick={() => handleApplyStepUpgrade(activeBubbleResult)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[10px] font-semibold hover:bg-[#1E40AF] cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-3 h-3" />
                        一键按升格句补写到作答区
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#26231F] leading-relaxed">
                    <SciText text={activeBubbleResult.upgradeSuggestion} />
                  </p>
                  <div className="text-[11px] text-[#5C564E] bg-[#F8F6F1] rounded px-2 py-1 border border-[#E2DDD4]">
                    <span className="font-medium text-[#26231F]">标答规范句：</span>
                    <SciText text={activeBubbleResult.step.standardExpression} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right 5 Cols: Tabbed Rubric Checklist / Standard Answer Upgrade / Subject Deduction Phrases */}
          <div className="lg:col-span-5 rounded-lg border border-[#E2DDD4] bg-[#FFFFFF] p-3 space-y-2.5">
            <div className="flex items-center gap-1 bg-[#F8F6F1] p-1 rounded-md border border-[#E2DDD4]">
              <button
                type="button"
                onClick={() => setRightTab('rubric')}
                className={`flex-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  rightTab === 'rubric'
                    ? 'bg-[#26231F] text-white'
                    : 'text-[#5C564E] hover:text-[#26231F]'
                }`}
              >
                采分清单 ({activeSteps.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab('upgrade')}
                className={`flex-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  rightTab === 'upgrade'
                    ? 'bg-[#26231F] text-white'
                    : 'text-[#5C564E] hover:text-[#26231F]'
                }`}
              >
                标答升格 ({evalResult.upgradeSuggestions.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab('phrases')}
                className={`flex-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  rightTab === 'phrases'
                    ? 'bg-[#26231F] text-white'
                    : 'text-[#5C564E] hover:text-[#26231F]'
                }`}
              >
                学科话术库
              </button>
              <button
                type="button"
                onClick={() => setRightTab('lossmap')}
                className={`flex-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  rightTab === 'lossmap'
                    ? 'bg-[#26231F] text-white'
                    : 'text-[#5C564E] hover:text-[#26231F]'
                }`}
              >
                丢分地图 ({aggregatedLossMap.buckets.length})
              </button>
            </div>

            {rightTab === 'rubric' && (
              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
                {evalResult.stepResults.map((res) => {
                  const isOverridden = Boolean(manualOverrides[res.step.id]);
                  const isFocused = activeBubbleResult?.step.id === res.step.id;
                  const boxTone = !hasText
                    ? 'border-[#E2DDD4] bg-[#FDFBF7]'
                    : res.bubbleTone === 'green'
                      ? 'border-emerald-200 bg-emerald-50/45'
                      : res.bubbleTone === 'yellow'
                        ? 'border-amber-200 bg-amber-50/45'
                        : 'border-rose-200 bg-rose-50/45';

                  return (
                    <div
                      key={res.step.id}
                      onClick={() => setSelectedBubbleId(res.step.id)}
                      className={`rounded-md border p-2.5 text-xs cursor-pointer transition-all ${boxTone} ${
                        isFocused ? 'ring-1 ring-[#1D4ED8]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#26231F]">
                            {res.step.order}. <SciText text={res.step.title} />
                          </div>
                          <div className="mt-1 text-[11px] text-[#26231F] bg-white/85 border border-[#E2DDD4] rounded px-2 py-1">
                            <span className="text-[#5C564E] font-medium">标答踩分句：</span>
                            <SciText text={res.step.standardExpression} />
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-bold font-mono-num text-[#26231F]">
                            +{res.earnedPoints}
                            <span className="text-[11px] font-normal text-[#5C564E]">
                              /{res.step.points}分
                            </span>
                          </div>
                          {hasText && res.lostPoints > 0 && (
                            <div className="text-[11px] font-semibold text-rose-700 font-mono-num">
                              -{res.lostPoints}分
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                        <span className="text-[#5C564E] leading-snug flex-1 min-w-[140px]">
                          {hasText ? res.diagnosisLabel : '待判'} · {res.step.deductionNote}
                        </span>
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {(['full', 'partial', 'zero'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() =>
                                handleOverride(
                                  res.step.id,
                                  manualOverrides[res.step.id] === m ? 'auto' : m
                                )
                              }
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
                                manualOverrides[res.step.id] === m
                                  ? 'bg-[#26231F] text-white border-[#26231F]'
                                  : 'bg-white text-[#5C564E] border-[#E2DDD4] hover:border-[#9E978D]'
                              }`}
                            >
                              {m === 'full' ? (
                                <span className="inline-flex items-center gap-0.5">
                                  <Check className="w-2.5 h-2.5" />全分
                                </span>
                              ) : m === 'partial' ? (
                                '半分'
                              ) : (
                                '0分'
                              )}
                            </button>
                          ))}
                          {isOverridden && (
                            <span className="text-[10px] text-[#1D4ED8]">已微调</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {rightTab === 'upgrade' && (
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-0.5">
                <div className="rounded-md border border-[#E2DDD4] bg-[#F8F6F1] p-2.5 text-[11px] text-[#26231F] leading-relaxed">
                  <span className="font-semibold text-[#1D4ED8]">总升格路径：</span>
                  {evalResult.overallUpgradeAdvice}
                </div>

                {evalResult.upgradeSuggestions.length > 0 ? (
                  <>
                    {evalResult.upgradeSuggestions.map((sug) => (
                      <div
                        key={sug.stepId}
                        className="rounded-md border border-[#E2DDD4] bg-[#FDFBF7] p-2.5 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#26231F]">
                            {CIRCLE_NUMS[sug.stepOrder - 1] || sug.stepOrder} {sug.stageLabel}
                          </span>
                          <span className="text-[10px] font-semibold text-rose-700">
                            {sug.diagnosisLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5C564E] leading-snug">
                          <SciText text={sug.currentGap} />
                        </p>
                        <div className="rounded border border-emerald-200 bg-emerald-50/60 p-2 text-[11px] text-emerald-950">
                          <span className="font-semibold">升格为标答：</span>
                          <SciText text={sug.upgradedExpression} />
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setStudentText(sampleStandardAnswer);
                        setManualOverrides({});
                      }}
                      className="w-full py-1.5 rounded-md bg-emerald-700 text-white text-[11px] font-semibold hover:bg-emerald-800 cursor-pointer transition-colors"
                    >
                      一键对比满分标答规范写法
                    </button>
                  </>
                ) : (
                  <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-4 text-center text-xs text-emerald-900">
                    {hasText
                      ? '当前作答所有采分点均已命中，无需额外升格！'
                      : '输入作答或点击“填入跳步/合并式答法”，即可在此生成逐点升格清单。'}
                  </div>
                )}
              </div>
            )}

            {rightTab === 'phrases' && (
              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPhraseScope('current')}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium border cursor-pointer ${
                      phraseScope === 'current'
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-[#F8F6F1] text-[#5C564E] border-[#E2DDD4]'
                    }`}
                  >
                    当前学科（{SUBJECTS[activeSubj].name}）
                  </button>
                  {(['phy', 'chem', 'bio', 'chinese', 'math', 'english'] as SubjectKey[]).map(
                    (s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setPhraseScope(s)}
                        className={`px-2 py-0.5 rounded text-[10px] font-medium border cursor-pointer ${
                          phraseScope === s
                            ? 'bg-[#26231F] text-white border-[#26231F]'
                            : 'bg-white text-[#5C564E] border-[#E2DDD4]'
                        }`}
                      >
                        {SUBJECTS[s].name}
                      </button>
                    )
                  )}
                </div>

                {subjectRules.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-md border border-[#E2DDD4] bg-[#FDFBF7] p-2.5 space-y-1.5 text-[11px]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#26231F]">{entry.title}</span>
                      <span className="text-[10px] font-mono-num text-rose-700 shrink-0">
                        {entry.typicalLoss}
                      </span>
                    </div>
                    <div className="text-[#5C564E]">
                      <span className="font-medium text-rose-800">踩坑写法：</span>
                      <SciText text={entry.studentFlawedPhrase} />
                    </div>
                    <div className="text-[#26231F] bg-emerald-50/60 border border-emerald-200 rounded px-2 py-1">
                      <span className="font-medium text-emerald-800 inline-flex items-center gap-0.5">
                        <BookOpen className="w-3 h-3" />
                        升格规范：
                      </span>
                      <SciText text={entry.examinerStandardPhrase} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {rightTab === 'lossmap' && (
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-0.5 text-xs">
                <div className="rounded-md border border-[#E2DDD4] bg-[#F8F6F1] px-3 py-2 text-[11px] text-[#5C564E]">
                  {aggregatedLossMap.isLivePreviewOnly
                    ? '按采分点类型聚合实时扣分分布；点击上方「写入丢分地图」可跨题长期累积追踪。'
                    : `已持久化累积 ${aggregatedLossMap.totalEntries} 条采分点失分记录，按高频丢分阶段降序排列：`}
                </div>
                {aggregatedLossMap.buckets.length === 0 ? (
                  <div className="rounded-md border border-dashed border-[#E2DDD4] p-5 text-center text-xs text-[#7C756A]">
                    暂无扣分聚集项。点击上方「填入跳步/合并式答法」或批改真实作答后即可生成丢分地图。
                  </div>
                ) : (
                  aggregatedLossMap.buckets.map((b) => (
                    <div
                      key={b.stageLabel}
                      className="rounded-md border border-rose-200 bg-rose-50/40 p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#26231F]">{b.stageLabel}</span>
                        <span className="font-mono-num font-bold text-rose-700">
                          累计失分 -{b.totalLost} 分 · {b.occurrences} 次
                        </span>
                      </div>
                      <div className="text-[11px] text-rose-900">
                        高频判因：{b.topDiagnosis}
                      </div>
                      <p className="text-[11px] text-[#5C564E] leading-snug">
                        <SciText text={b.topReason} />
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
