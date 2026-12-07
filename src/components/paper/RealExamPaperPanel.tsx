import React from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Scale,
  Sparkles,
} from 'lucide-react';
import type { LoadedExamBank } from '../../data/examBank';
import { LESSON_SUMMARY_MAP, SUBJECTS, SUBJECT_INK } from '../../data/meta';
import { findMatchedGeneWithMeta } from '../../data/questionGenes';
import {
  QuestionTelemetryInput,
  RealExamItem,
  RealExamPaper,
  SubjectKey,
  TelemetryEventRecord,
  WorkbenchState,
} from '../../types/workbench';
import {
  QuestionTwinCornerBadge,
  TelemetryConfirmBar,
  TelemetryObserverCard,
  TelemetryResultStrip,
  useQuestionTelemetryController,
} from '../../utils/questionTelemetry';
import { buildRubricForRealExamItem } from '../../utils/rubricGrader';
import { SciText } from '../../utils/sciText';
import type { TwinEvaluatedItem } from '../../utils/digitalTwinEngine';
import { ExaminerGraderPanel } from '../ExaminerGraderPanel';
import { QuestionExplanationFigure, QuestionFigure } from '../QuestionFigures';
import { DrillInquiryMode, ProvenanceBadge, buildGuidedStepPrompts } from './drillShared';

interface RealExamPaperPanelProps {
  state: WorkbenchState;
  bank: LoadedExamBank;
  year: string;
  trackFilter: 'all' | 'sichuan' | 'gaokao1';
  highlightLessonId: string | null;
  crossYearLessonOnly: boolean;
  blindMode: boolean;
  inquiryMode: DrillInquiryMode;
  activePaper: RealExamPaper | undefined;
  displayedRealEntries: { paperYear: number; paper: RealExamPaper; item: RealExamItem }[];
  filteredCount: number;
  realStats: { totalMcq: number; done: number; right: number; acc: number };
  twinByQKey: Record<string, TelemetryEventRecord | TwinEvaluatedItem | undefined>;
  telemetryCtrl: ReturnType<typeof useQuestionTelemetryController>;
  openMaterials: Record<string, boolean>;
  openDrafts: Record<string, string>;
  openRefVisible: Record<string, boolean>;
  openGraderVisible: Record<string, boolean>;
  onToggleMaterial: (id: string) => void;
  onChangeOpenDraft: (id: string, val: string) => void;
  onToggleOpenRef: (id: string) => void;
  onToggleOpenGrader: (id: string) => void;
  onLoadMore: () => void;
  onExpandAll: () => void;
  onAnswerRealMcq: (
    item: RealExamItem,
    year: number,
    picked: number | number[],
    telemetry?: QuestionTelemetryInput
  ) => void;
  onLogMistake: (payload: {
    subj: SubjectKey;
    chapId?: string;
    lessonId?: string;
    source: string;
    q: string;
    myChoice?: string;
    correctChoice: string;
    why: string;
    trap: string;
  }) => void;
  onOpenLesson: (lessonId: string | null) => void;
  onOpenGenes?: (geneId?: string) => void;
}

export const RealExamPaperPanel: React.FC<RealExamPaperPanelProps> = ({
  state,
  bank,
  year,
  trackFilter,
  highlightLessonId,
  crossYearLessonOnly,
  blindMode,
  inquiryMode,
  activePaper,
  displayedRealEntries,
  filteredCount,
  realStats,
  twinByQKey,
  telemetryCtrl,
  openMaterials,
  openDrafts,
  openRefVisible,
  openGraderVisible,
  onToggleMaterial,
  onChangeOpenDraft,
  onToggleOpenRef,
  onToggleOpenGrader,
  onLoadMore,
  onExpandAll,
  onAnswerRealMcq,
  onLogMistake,
  onOpenLesson,
  onOpenGenes,
}) => {
  const hasRecallItems =
    year === '2026' ||
    displayedRealEntries.some(
      ({ paperYear, item }) =>
        bank.normalizeProvenance(item, { year: String(paperYear) }) === 'recall'
    );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-slate-900">
            {highlightLessonId && crossYearLessonOnly && LESSON_SUMMARY_MAP[highlightLessonId] ? (
              <>
                跨年份专题真题（第 {LESSON_SUMMARY_MAP[highlightLessonId].no} 讲 ·{' '}
                <SciText text={LESSON_SUMMARY_MAP[highlightLessonId].title} />）
              </>
            ) : year === 'all' ? (
              trackFilter === 'gaokao1'
                ? '2017–2026 近10年新高考 I 卷地区真题全库'
                : trackFilter === 'sichuan'
                ? '2011–2026 四川省历年高考真题全库（自主命题 → 全国 III → 全国甲 → 3+1+2）'
                : '2011–2026 四川省 + 近10年新高考 I 卷区全量真题库'
            ) : (
              activePaper?.title
            )}
          </div>
          <div className="font-mono-num text-xs font-semibold text-slate-700">
            客观题进度 {realStats.done}/{realStats.totalMcq} · 正确率{' '}
            <span className={realStats.acc >= 75 ? 'text-emerald-700' : 'text-amber-700'}>
              {realStats.acc}%
            </span>
          </div>
        </div>

        {(!blindMode || !crossYearLessonOnly) && (
          <p className="text-xs text-slate-600">
            {year === 'all'
              ? '汇总 2011–2026 四川自主命题/全国 III/全国甲/新课标 II+选考，以及 2017–2026 全国 I / 新高考 I 卷地区真题。支持盲做、错题回炉与主观大题参考答案对照。'
              : activePaper?.note}
          </p>
        )}

        <p className="text-xs font-semibold text-blue-700">
          当前共匹配 {filteredCount} 题
          {filteredCount > displayedRealEntries.length ? `（已渲染前 ${displayedRealEntries.length} 题）` : ''}
          （{blindMode ? '盲做中：作答后再显示关联讲次与解析' : '已开启讲次透视'}；主观大题可记录草稿并对照参考答案）
        </p>

        {hasRecallItems && (
          <div className="rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <b>考生回忆版 · 待核验：</b>2026 年及标注「考生回忆版」的试题依据考场回忆与教研整理，题干表述与采分口径请以官方最终发布为准。
            </span>
          </div>
        )}
      </div>

      {displayedRealEntries.map(({ paperYear, paper, item }) => {
        const sub = SUBJECTS[item.subj];
        const ink = SUBJECT_INK[item.subj];
        const matObj = item.mat ? paper.materials[item.mat] : undefined;
        const matOpen = item.mat ? !!openMaterials[item.id] : false;
        const recorded = state.real[item.id];
        const answered = recorded !== undefined;
        const showSpoiler = !blindMode || answered;
        const realQKey = `real:${item.id}`;
        const realTele = state.telemetry?.[realQKey];
        const realTwinEv = twinByQKey[realQKey];
        const realGeneMeta = findMatchedGeneWithMeta(item);
        const provenance = bank.normalizeProvenance(item, {
          year: String(paperYear),
          sourceKind: 'official',
        });
        const provenanceLabel = bank.PROVENANCE_LABELS[provenance] || '真题原文';
        const lessonMeta = item.lesson ? LESSON_SUMMARY_MAP[item.lesson] : undefined;

        return (
          <div
            key={item.id}
            className={`rounded-xl border bg-white p-5 shadow-xs space-y-3 ${
              highlightLessonId && item.lesson === highlightLessonId
                ? 'border-blue-300'
                : 'border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold" style={{ color: ink }}>
                  {sub.name}
                </span>
                <span className="font-mono-num font-bold text-slate-900">
                  {paperYear}年 · 第 {item.no} 题
                </span>
                <ProvenanceBadge provenance={provenance} label={provenanceLabel} />
                {(item.paperLabel || item.track === 'gaokao1') && (
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
                      item.track === 'gaokao1'
                        ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {item.paperLabel || `${paperYear} 新高考I卷区`}
                  </span>
                )}
                <span className="text-slate-500">
                  · {item.type === 'open' ? '主观大题/填空' : item.type === 'multi' ? '多选' : '单选'}
                  {item.subType ? `（${item.subType}）` : ''}
                </span>
                {showSpoiler && item.difficulty && (
                  <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                    {item.difficulty}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {answered && item.type !== 'open' && (
                  <QuestionTwinCornerBadge telemetry={realTele} resolvedEvent={realTwinEv} />
                )}
                {showSpoiler && item.lesson && lessonMeta ? (
                  <button
                    type="button"
                    onClick={() => onOpenLesson(item.lesson!)}
                    className="font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    关联第 {lessonMeta.no} 讲 →
                  </button>
                ) : !showSpoiler ? (
                  <span className="text-[11px] font-medium text-amber-700">
                    盲做保密（答题后揭晓考点）
                  </span>
                ) : null}
              </div>
            </div>

            {showSpoiler && ((item.knowledgeTags && item.knowledgeTags.length > 0) || realGeneMeta) && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {realGeneMeta && (
                  <button
                    type="button"
                    onClick={() => onOpenGenes?.(realGeneMeta.gene.id)}
                    className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-bold text-blue-800 hover:border-blue-500 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>考的是同一个模型：{realGeneMeta.coreModel}</span>
                  </button>
                )}
                {item.knowledgeTags?.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600"
                  >
                    考点：<SciText text={tag} />
                  </span>
                ))}
              </div>
            )}

            {matObj && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <button
                  type="button"
                  onClick={() => onToggleMaterial(item.id)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
                >
                  {matOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                  <span>
                    {matOpen ? '收起：' : '展开阅读材料：'}
                    <SciText text={matObj.title} />
                  </span>
                </button>
                {matOpen && (
                  <div className="mt-2.5 max-h-[280px] overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-700 border-t border-slate-200 pt-2.5">
                    <SciText text={matObj.text} />
                  </div>
                )}
              </div>
            )}

            <SciText
              as="p"
              className="text-sm font-medium leading-relaxed whitespace-pre-wrap text-slate-900"
              text={item.q}
            />
            <QuestionFigure
              itemId={item.id}
              subject={item.subj}
              item={{
                q: item.q,
                subType: item.subType,
                knowledgeTags: showSpoiler ? item.knowledgeTags : undefined,
                type: item.type,
              }}
            />

            {item.type !== 'open' && item.opts && (() => {
              const qKey = `real:${item.id}`;
              const draft = telemetryCtrl.getDraft(qKey);
              const tele = state.telemetry?.[qKey];
              const isMulti = item.type === 'multi';
              return (
                <TelemetryObserverCard
                  qKey={qKey}
                  active={!answered}
                  onVisibilityChange={telemetryCtrl.setCardVisible}
                  className="space-y-2"
                >
                  {item.opts.map((opt, oi) => {
                    const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                    const correctSet = Array.isArray(item.a) ? item.a : [item.a as number];
                    const pickedSet = Array.isArray(recorded)
                      ? recorded
                      : typeof recorded === 'number'
                      ? [recorded]
                      : [];

                    let cls = 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-white';
                    if (answered) {
                      if (correctSet.includes(oi)) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                      else if (pickedSet.includes(oi)) cls = 'border-red-400 bg-red-50 text-red-900';
                      else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                    } else if (
                      (isMulti && draft.pickedMulti.includes(oi)) ||
                      (!isMulti && draft.pickedSingle === oi)
                    ) {
                      cls = 'border-blue-600 bg-blue-50 text-blue-900 font-semibold';
                    }

                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={answered}
                        onMouseEnter={() => telemetryCtrl.onHoverOption(qKey, oi, answered)}
                        onClick={() => {
                          if (isMulti) {
                            telemetryCtrl.toggleMultiOption(qKey, oi);
                          } else {
                            telemetryCtrl.handleSingleClick(
                              qKey,
                              oi,
                              (p, tInput) => onAnswerRealMcq(item, paperYear, p, tInput),
                              undefined,
                              inquiryMode === 'direct'
                            );
                          }
                        }}
                        className={`w-full rounded-lg border px-3.5 py-2 text-left text-xs flex items-start gap-2 ${cls} ${
                          answered ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                        <SciText text={opt} />
                      </button>
                    );
                  })}

                  {!answered && inquiryMode === 'direct' && isMulti && draft.pickedMulti.length > 0 && (
                    <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs">
                      <span className="text-slate-700">
                        已勾选多选：
                        <b className="font-mono-num text-blue-800 ml-1">
                          {draft.pickedMulti.map((i) => ['A', 'B', 'C', 'D'][i] || String(i + 1)).join('')}
                        </b>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          telemetryCtrl.submitMulti(qKey, (arr, tInput) =>
                            onAnswerRealMcq(item, paperYear, arr, tInput)
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>提交多选</span>
                      </button>
                    </div>
                  )}

                  {!answered && inquiryMode === 'guided' && (
                    <TelemetryConfirmBar
                      qKey={qKey}
                      draft={draft}
                      isMulti={isMulti}
                      elapsedSec={telemetryCtrl.getElapsedSec(qKey)}
                      helpHintText={
                        item.knowledgeTags && item.knowledgeTags.length > 0
                          ? `关联考点：${item.knowledgeTags.join(' · ')}`
                          : '先核对临界条件、正负号方向与守恒/平衡适用前提。'
                      }
                      explanationText={item.why}
                      onSelectConfidence={(c) => telemetryCtrl.setConfidence(qKey, c)}
                      onRequestHelp={(ht) => telemetryCtrl.markHelpRequested(qKey, ht)}
                      onViewExplanation={(open) => telemetryCtrl.markExplanationViewed(qKey, open)}
                      onAddScratchStroke={(st) => telemetryCtrl.appendScratchpadStroke(qKey, st)}
                      onClearScratchpad={() => telemetryCtrl.clearScratchpad(qKey)}
                      onChangeScratchNote={(note) => telemetryCtrl.setScratchpadNote(qKey, note)}
                      onSubmit={() => {
                        if (isMulti) {
                          telemetryCtrl.submitMulti(qKey, (arr, tInput) =>
                            onAnswerRealMcq(item, paperYear, arr, tInput)
                          );
                        } else {
                          telemetryCtrl.submitSingle(qKey, (p, tInput) =>
                            onAnswerRealMcq(item, paperYear, p, tInput)
                          );
                        }
                      }}
                    />
                  )}

                  {recorded !== undefined && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                      <div className="font-bold text-emerald-700">
                        参考答案：
                        {(Array.isArray(item.a) ? item.a : [item.a as number])
                          .map((i) => ['A', 'B', 'C', 'D'][i])
                          .join('')}
                      </div>
                      <SciText as="p" className="leading-relaxed text-slate-700" text={item.why} />
                      <QuestionExplanationFigure
                        itemId={item.id}
                        subject={item.subj}
                        item={{
                          q: item.q,
                          subType: item.subType,
                          knowledgeTags: item.knowledgeTags,
                          type: item.type,
                        }}
                      />
                      <TelemetryResultStrip telemetry={tele} resolvedEvent={realTwinEv} />
                    </div>
                  )}
                </TelemetryObserverCard>
              );
            })()}

            {item.type === 'open' && (() => {
              const openRubric = openGraderVisible[item.id] ? buildRubricForRealExamItem(item) : null;
              const guidedSteps =
                inquiryMode === 'guided' ? buildGuidedStepPrompts(item.subj, item.q) : [];
              return (
                <div className="space-y-3">
                  {inquiryMode === 'guided' && guidedSteps.length > 0 && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3 space-y-1.5 text-xs">
                      <div className="font-bold text-blue-900">分步追问支架（引导思考，不剧透答案）：</div>
                      {guidedSteps.map((gs) => (
                        <div key={gs.step} className="flex items-start gap-2 text-slate-700">
                          <span className="shrink-0 font-semibold text-blue-700">{gs.step}：</span>
                          <span>{gs.prompt}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <textarea
                    rows={3}
                    value={openDrafts[item.id] || ''}
                    onChange={(e) => onChangeOpenDraft(item.id, e.target.value)}
                    placeholder="输入你的完整思路、方程式/物理方程、生物因果长句或翻译/作文要点..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleOpenGrader(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        openGraderVisible[item.id]
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      {openGraderVisible[item.id] ? '收起阅卷采分模拟' : '阅卷人采分模拟 & Diff'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleOpenRef(item.id)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                    >
                      {openRefVisible[item.id] ? '隐藏官方参考答案' : '查看官方参考答案'}
                    </button>
                    {openRubric?.matchedGene && onOpenGenes && (
                      <button
                        type="button"
                        onClick={() => onOpenGenes(openRubric.matchedGene!.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>同源基因：{openRubric.matchedGene.code}</span>
                      </button>
                    )}
                    {(openDrafts[item.id] || '').trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          onLogMistake({
                            subj: item.subj,
                            chapId: item.chapId,
                            lessonId: item.lesson,
                            source: `${paper?.year || year}真题第${item.no}题（主观大题自检）`,
                            q: item.q,
                            myChoice: openDrafts[item.id],
                            correctChoice: item.a ? String(item.a) : item.why || '',
                            why: item.why || '对照参考答案自查步骤与采分关键词',
                            trap: '推导跳步',
                          })
                        }
                        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                      >
                        归入错题回炉
                      </button>
                    )}
                  </div>

                  {openGraderVisible[item.id] && openRubric && (
                    <ExaminerGraderPanel
                      rubricKey={`real-open-${item.id}`}
                      subj={item.subj}
                      steps={openRubric.steps}
                      sampleFlawedAnswer={openRubric.sampleFlawed}
                      sampleStandardAnswer={openRubric.sampleStandard}
                      initialStudentAnswer={openDrafts[item.id] || ''}
                      compact
                    />
                  )}

                  {openRefVisible[item.id] && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                      <div className="font-bold text-emerald-700">参考答案与解析：</div>
                      {item.a !== undefined && item.a !== '' && (
                        <SciText as="p" className="whitespace-pre-wrap text-slate-900" text={String(item.a)} />
                      )}
                      {item.why && (
                        <SciText
                          as="p"
                          className="text-slate-600 border-t border-slate-200 pt-1.5 whitespace-pre-wrap"
                          text={item.why}
                        />
                      )}
                      <QuestionExplanationFigure
                        itemId={item.id}
                        subject={item.subj}
                        item={{
                          q: item.q,
                          subType: item.subType,
                          knowledgeTags: item.knowledgeTags,
                          type: item.type,
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        );
      })}

      {filteredCount > displayedRealEntries.length && (
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onLoadMore}
            className="rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-xs font-bold text-blue-800 hover:bg-blue-100 cursor-pointer"
          >
            加载更多真题（已展示 {displayedRealEntries.length} / {filteredCount} 题，点击继续展示 60 题）
          </button>
          <button
            type="button"
            onClick={onExpandAll}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            展开全部 ({filteredCount} 题)
          </button>
        </div>
      )}
    </div>
  );
};
