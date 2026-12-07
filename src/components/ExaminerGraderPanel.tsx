import React, { useMemo, useRef, useState } from 'react';
import {
  FileCheck2,
  RotateCcw,
  X,
} from 'lucide-react';
import { todayIso } from '../data/curriculum';
import {
  RubricLossLogEntry,
  ScoringPointStep,
  StepGradeResult,
  SubjectKey,
} from '../types/workbench';
import {
  gradeStudentAnswer,
  parseCustomRubricFromText,
} from '../utils/rubricGrader';
import {
  AggregatedLossMap,
  ExaminerRightTab,
  ExaminerRightTabs,
} from './genes/ExaminerRightTabs';
import {
  CustomRubricState,
  ExaminerToolbarAndRubric,
} from './genes/ExaminerToolbarAndRubric';
import { ExaminerHighlightsCol } from './genes/ExaminerHighlightsCol';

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

function compressAnswerImage(
  file: File
): Promise<{ base64: string; previewUrl: string }> {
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
  const [graderState, setGraderState] = useState<{
    prevKey: string;
    studentText: string;
    manualOverrides: Record<string, 'full' | 'partial' | 'zero'>;
    selectedBubbleId: string | null;
    rightTab: ExaminerRightTab;
    lossRecordedNotice: boolean;
  }>({
    prevKey: rubricKey,
    studentText: initialStudentAnswer,
    manualOverrides: {},
    selectedBubbleId: null,
    rightTab: 'rubric',
    lossRecordedNotice: false,
  });

  const [customRubric, setCustomRubric] = useState<CustomRubricState>({
    open: false,
    subj,
    stdText: '',
    totalPts: 10,
    steps: null,
  });

  const [ocrState, setOcrState] = useState<{
    loading: boolean;
    notice: string | null;
    previewUrl: string | null;
  }>({
    loading: false,
    notice: null,
    previewUrl: null,
  });

  const ocrInputRef = useRef<HTMLInputElement | null>(null);

  if (graderState.prevKey !== rubricKey) {
    setGraderState({
      prevKey: rubricKey,
      studentText: initialStudentAnswer,
      manualOverrides: {},
      selectedBubbleId: null,
      rightTab: 'rubric',
      lossRecordedNotice: false,
    });
    setCustomRubric((prev) => ({ ...prev, steps: null, subj }));
    setOcrState({ loading: false, notice: null, previewUrl: null });
  }

  const activeSubj = customRubric.steps ? customRubric.subj : subj;
  const activeSteps = customRubric.steps || steps;
  const { studentText, manualOverrides, selectedBubbleId, rightTab, lossRecordedNotice } =
    graderState;

  const evalResult = useMemo(
    () => gradeStudentAnswer(studentText, activeSteps, manualOverrides, activeSubj),
    [studentText, activeSteps, manualOverrides, activeSubj]
  );

  const activeBubbleResult: StepGradeResult | undefined = useMemo(() => {
    if (selectedBubbleId) {
      const found = evalResult.stepResults.find((r) => r.step.id === selectedBubbleId);
      if (found) return found;
    }
    if (!studentText.trim()) return evalResult.stepResults[0];
    return (
      evalResult.stepResults.find((r) => r.bubbleTone === 'red') ||
      evalResult.stepResults.find((r) => r.bubbleTone === 'yellow') ||
      evalResult.stepResults[0]
    );
  }, [evalResult.stepResults, selectedBubbleId, studentText]);

  const aggregatedLossMap: AggregatedLossMap = useMemo(() => {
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
      };
      cur.totalLost = Math.round((cur.totalLost + entry.lostPoints) * 10) / 10;
      cur.occurrences += 1;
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
    setGraderState((prev) => ({
      ...prev,
      lossRecordedNotice: true,
      rightTab: 'lossmap',
    }));
    window.setTimeout(
      () => setGraderState((prev) => ({ ...prev, lossRecordedNotice: false })),
      2600
    );
  };

  const handleOverride = (
    stepId: string,
    mode: 'auto' | 'full' | 'partial' | 'zero'
  ) => {
    setGraderState((prev) => {
      const nextOverrides = { ...prev.manualOverrides };
      if (mode === 'auto') delete nextOverrides[stepId];
      else nextOverrides[stepId] = mode;
      return { ...prev, manualOverrides: nextOverrides };
    });
  };

  const processAnswerImage = async (file: File) => {
    setOcrState((prev) => ({ ...prev, loading: true, notice: null }));
    try {
      const { base64, previewUrl } = await compressAnswerImage(file);
      setOcrState((prev) => ({ ...prev, previewUrl }));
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
        const recognizedText = json.result.text;
        setGraderState((prev) => ({
          ...prev,
          studentText: recognizedText,
          manualOverrides: {},
        }));
        setOcrState((prev) => ({
          ...prev,
          notice:
            '已原样转录手写作答内容并完成三色采分点匹配，点击气泡可查看逐点扣分原因。',
        }));
      } else {
        setOcrState((prev) => ({
          ...prev,
          notice:
            json.message ||
            '未配置在线 OCR 密钥：已展示作答原图供对照，可直接输入或粘贴作答文本。',
        }));
      }
    } catch {
      setOcrState((prev) => ({
        ...prev,
        notice: '当前网络离线，已保留作答图片预览，请直接对照输入或点击示例答法。',
      }));
    } finally {
      setOcrState((prev) => ({ ...prev, loading: false }));
    }
  };

  const handlePasteAnswerImage = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item && item.type.startsWith('image/')) {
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
    setGraderState((prev) => {
      const base = prev.studentText.trim();
      const nextOverrides = { ...prev.manualOverrides };
      delete nextOverrides[stepRes.step.id];
      return {
        ...prev,
        studentText: base ? `${base}\n${addition}` : addition,
        manualOverrides: nextOverrides,
      };
    });
  };

  const handleApplyCustomSplit = () => {
    if (!customRubric.stdText.trim()) return;
    const parsed = parseCustomRubricFromText({
      subj: customRubric.subj,
      standardAnswer: customRubric.stdText,
      totalScore: customRubric.totalPts,
      rubricId: `${rubricKey}-custom-${Date.now()}`,
    });
    setCustomRubric((prev) => ({ ...prev, steps: parsed, open: false }));
    setGraderState((prev) => ({
      ...prev,
      manualOverrides: {},
      selectedBubbleId: parsed[0]?.id || null,
    }));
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
    const firstNums =
      lastStep?.standardExpression.match(/[A-Za-z0-9_=/.]+/g)?.slice(0, 3).join(' ') ||
      '直接写结论';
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
      <ExaminerToolbarAndRubric
        activeSubj={activeSubj}
        activeSteps={activeSteps}
        totalScore={evalResult.totalScore}
        ocrLoading={ocrState.loading}
        ocrInputRef={ocrInputRef}
        customRubric={customRubric}
        onProcessAnswerImage={(file) => void processAnswerImage(file)}
        onFillText={(text) =>
          setGraderState((prev) => ({ ...prev, studentText: text, manualOverrides: {} }))
        }
        onClearAll={() => {
          setGraderState((prev) => ({ ...prev, studentText: '', manualOverrides: {} }));
          setOcrState((prev) => ({ ...prev, notice: null, previewUrl: null }));
        }}
        onSelectBubble={(id) => setGraderState((prev) => ({ ...prev, selectedBubbleId: id }))}
        onToggleCustomOpen={() => setCustomRubric((prev) => ({ ...prev, open: !prev.open }))}
        onChangeCustomRubric={setCustomRubric}
        onApplyCustomSplit={handleApplyCustomSplit}
        onRestoreDefaultSteps={() =>
          setCustomRubric((prev) => ({ ...prev, steps: null, open: false }))
        }
        synthesizedSkipSample={synthesizedSkipSample}
        sampleFlawedAnswer={sampleFlawedAnswer}
        sampleStandardAnswer={sampleStandardAnswer}
      />

      <div className={compact ? 'p-3.5 space-y-3.5' : 'p-4 space-y-4'}>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-[11px] font-semibold text-[#5C564E]">
              学生作答输入（支持直接输入、Ctrl+V 粘贴答题卡截图或点上方「上传作答图 OCR」）
            </label>
            {Object.keys(manualOverrides).length > 0 && (
              <button
                type="button"
                onClick={() => setGraderState((prev) => ({ ...prev, manualOverrides: {} }))}
                className="inline-flex items-center gap-1 text-[11px] text-[#1D4ED8] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                恢复自动判分
              </button>
            )}
          </div>

          <div className={ocrState.previewUrl ? 'grid grid-cols-1 md:grid-cols-12 gap-3' : ''}>
            {ocrState.previewUrl && (
              <div className="md:col-span-4 rounded-lg border border-[#E2DDD4] bg-[#F8F6F1] p-2 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#5C564E]">
                  <span>作答原图对照</span>
                  <button
                    type="button"
                    onClick={() => setOcrState((prev) => ({ ...prev, previewUrl: null }))}
                    className="text-[#5C564E] hover:text-[#26231F] cursor-pointer"
                    aria-label="关闭原图"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <img
                  src={ocrState.previewUrl}
                  alt="学生手写作答图"
                  className="w-full max-h-36 object-contain rounded border border-[#E2DDD4] bg-white"
                />
              </div>
            )}
            <div className={ocrState.previewUrl ? 'md:col-span-8' : ''}>
              <textarea
                value={studentText}
                onChange={(e) =>
                  setGraderState((prev) => ({ ...prev, studentText: e.target.value }))
                }
                rows={compact ? 3 : 4}
                placeholder="输入或粘贴你的作答过程（也可点击右上角「填入跳步/合并式答法」体验：第②步只写结果未写原始方程如何触发红色跳步气泡扣分）"
                className="w-full rounded-lg border border-[#E2DDD4] bg-[#FDFBF7] px-3 py-2 text-xs text-[#26231F] leading-relaxed focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {ocrState.notice && (
            <div className="rounded-md border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-[11px] text-blue-950">
              {ocrState.notice}
            </div>
          )}
        </div>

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
                  <span>
                    {lossRecordedNotice ? '已写入丢分地图 ✓' : '写入「丢分地图」'}
                  </span>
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
                  onClick={() =>
                    setGraderState((prev) => ({ ...prev, selectedBubbleId: res.step.id }))
                  }
                  style={{ width: `${stepPct}%` }}
                  className="h-full flex border-r border-white/80 last:border-r-0 cursor-pointer"
                  title={`${res.step.stageLabel || res.step.title}: ${res.diagnosisLabel} (${res.earnedPoints}/${res.step.points}分)`}
                >
                  {earnedSubPct > 0 && (
                    <div
                      style={{ width: `${earnedSubPct}%` }}
                      className={res.bubbleTone === 'green' ? 'bg-emerald-600' : 'bg-amber-500'}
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          <ExaminerHighlightsCol
            hasText={hasText}
            evalResult={evalResult}
            activeBubbleResult={activeBubbleResult}
            onSelectBubble={(id) =>
              setGraderState((prev) => ({ ...prev, selectedBubbleId: id }))
            }
            onApplyStepUpgrade={handleApplyStepUpgrade}
          />

          <ExaminerRightTabs
            rightTab={rightTab}
            onChangeTab={(tab) => setGraderState((prev) => ({ ...prev, rightTab: tab }))}
            activeSubj={activeSubj}
            activeStepsCount={activeSteps.length}
            evalResult={evalResult}
            activeBubbleResult={activeBubbleResult}
            manualOverrides={manualOverrides}
            hasText={hasText}
            sampleStandardAnswer={sampleStandardAnswer}
            aggregatedLossMap={aggregatedLossMap}
            onSelectStep={(id) =>
              setGraderState((prev) => ({ ...prev, selectedBubbleId: id }))
            }
            onOverride={handleOverride}
            onApplyStandardSample={(text) =>
              setGraderState((prev) => ({
                ...prev,
                studentText: text,
                manualOverrides: {},
              }))
            }
          />
        </div>
      </div>
    </div>
  );
};
