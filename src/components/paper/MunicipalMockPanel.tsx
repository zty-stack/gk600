import React from 'react';
import { Building2, Check, GitBranch, Scale, Sparkles } from 'lucide-react';
import type { LoadedExamBank } from '../../data/examBank';
import { LESSON_SUMMARY_MAP, SUBJECTS, SUBJECT_INK } from '../../data/meta';
import type { MockRound, MunicipalMockItem, MunicipalMockPaper, SichuanCity } from '../../data/municipalMocks';
import { findMatchedGeneWithMeta } from '../../data/questionGenes';
import { QuestionTelemetryInput, TelemetryEventRecord, WorkbenchState } from '../../types/workbench';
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

interface MunicipalMockPanelProps {
  state: WorkbenchState;
  bank: LoadedExamBank;
  cityFilter: 'all' | SichuanCity;
  roundFilter: 'all' | MockRound;
  selectedPaperId: 'all' | string;
  entries: { paper: MunicipalMockPaper; item: MunicipalMockItem }[];
  municipalStats: { totalMcq: number; done: number; right: number; acc: number };
  municipalAnswers: Record<string, number | number[]>;
  blindMode: boolean;
  inquiryMode: DrillInquiryMode;
  twinByQKey: Record<string, TelemetryEventRecord | TwinEvaluatedItem | undefined>;
  telemetryCtrl: ReturnType<typeof useQuestionTelemetryController>;
  openDrafts: Record<string, string>;
  municipalOpenRefVisible: Record<string, boolean>;
  openGraderVisible: Record<string, boolean>;
  onChangeOpenDraft: (id: string, val: string) => void;
  onToggleMunicipalRef: (id: string) => void;
  onToggleOpenGrader: (id: string) => void;
  onAnswerMunicipalMcq: (
    item: MunicipalMockItem,
    picked: number | number[],
    telemetry?: QuestionTelemetryInput
  ) => void;
  onOpenLesson: (lessonId: string | null) => void;
  onOpenGenes?: (geneId?: string) => void;
}

export const MunicipalMockPanel: React.FC<MunicipalMockPanelProps> = ({
  state,
  bank,
  cityFilter,
  roundFilter,
  selectedPaperId,
  entries,
  municipalStats,
  municipalAnswers,
  blindMode,
  inquiryMode,
  twinByQKey,
  telemetryCtrl,
  openDrafts,
  municipalOpenRefVisible,
  openGraderVisible,
  onChangeOpenDraft,
  onToggleMunicipalRef,
  onToggleOpenGrader,
  onAnswerMunicipalMcq,
  onOpenLesson,
  onOpenGenes,
}) => {
  const selectedPaper = selectedPaperId !== 'all' ? bank.municipalMocks[selectedPaperId] : undefined;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-indigo-200 bg-white p-4 shadow-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-indigo-700" />
            <h3 className="text-sm font-bold text-slate-900">
              {cityFilter === 'all' ? '川内各名市' : `${cityFilter}市`}
              {roundFilter === 'all' ? '全轮次风格仿真训练卷' : `·${roundFilter}风格仿真卷`}
              {selectedPaper && (
                <span className="text-xs font-normal text-slate-500 ml-1.5">
                  ({selectedPaper.title})
                </span>
              )}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num font-semibold text-slate-700">
            <span className="text-indigo-700">
              解答/大题：{entries.filter((e) => e.item.type === 'open').length} 道
            </span>
            <span>
              客观题进度：{municipalStats.done}/{municipalStats.totalMcq} · 正确率{' '}
              <span className={municipalStats.acc >= 75 ? 'text-emerald-700' : 'text-amber-700'}>
                {municipalStats.acc}%
              </span>
            </span>
          </div>
        </div>
        <p className="text-xs text-slate-600">
          {selectedPaper?.sourceNote ||
            '本卷为依据该市命题风格整理的仿真训练，非原卷；支持盲做核对、阅卷采分对比与参考解析自查。'}
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          未找到匹配的试题，请尝试切换城市、轮次或题型筛选条件。
        </div>
      ) : (
        entries.map(({ paper, item }) => {
          const sub = SUBJECTS[item.subj];
          const ink = SUBJECT_INK[item.subj];
          const recorded = state.real[item.id] ?? municipalAnswers[item.id];
          const answered = recorded !== undefined;
          const showSpoiler = !blindMode || answered;
          const muniQKey = `municipal:${item.id}`;
          const muniTele = state.telemetry?.[muniQKey];
          const muniTwinEv = twinByQKey[muniQKey];
          const muniGeneMeta = findMatchedGeneWithMeta(item);
          const provenance = bank.normalizeProvenance(item, { sourceKind: 'mock' });
          const lessonMeta = item.lesson ? LESSON_SUMMARY_MAP[item.lesson] : undefined;

          return (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold" style={{ color: ink }}>
                    {sub.name}
                  </span>
                  <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-900">
                    {item.city} · {item.round}
                  </span>
                  <ProvenanceBadge
                    provenance={provenance}
                    label={bank.PROVENANCE_LABELS[provenance] || '模考仿真'}
                  />
                  <span className="font-mono-num font-bold text-slate-900">{item.no}</span>
                  <span className="text-slate-500">
                    · {item.type === 'open' ? '主观大题/解答' : item.type === 'multi' ? '多选题' : '单选题'}
                  </span>
                  {showSpoiler && item.difficulty && (
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                      {item.difficulty}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {answered && item.type !== 'open' && (
                    <QuestionTwinCornerBadge telemetry={muniTele} resolvedEvent={muniTwinEv} />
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
                      盲做保密（作答后揭晓考点）
                    </span>
                  ) : null}
                </div>
              </div>

              {paper.sourceNote && (
                <div className="text-[11px] text-slate-500">{paper.sourceNote}</div>
              )}

              {showSpoiler && ((item.knowledgeTags && item.knowledgeTags.length > 0) || muniGeneMeta) && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {muniGeneMeta && (
                    <button
                      type="button"
                      onClick={() => onOpenGenes?.(muniGeneMeta.gene.id)}
                      className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-bold text-blue-800 hover:border-blue-500 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>考的是同一个模型：{muniGeneMeta.coreModel}</span>
                    </button>
                  )}
                  {item.knowledgeTags?.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-indigo-100 bg-indigo-50/70 px-2 py-0.5 font-medium text-indigo-800"
                    >
                      考点：<SciText text={tag} />
                    </span>
                  ))}
                  {item.gaokaoFit && (
                    <span className="text-[11px] text-slate-500 self-center">
                      （<SciText text={item.gaokaoFit} />）
                    </span>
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
                const qKey = `municipal:${item.id}`;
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
                        cls = 'border-indigo-600 bg-indigo-50 text-indigo-900 font-semibold';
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
                                (p, tInput) => onAnswerMunicipalMcq(item, p, tInput),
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
                      <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs">
                        <span className="text-slate-700">
                          已勾选多选：
                          <b className="font-mono-num text-indigo-800 ml-1">
                            {draft.pickedMulti.map((i) => ['A', 'B', 'C', 'D'][i] || String(i + 1)).join('')}
                          </b>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            telemetryCtrl.submitMulti(qKey, (arr, tInput) =>
                              onAnswerMunicipalMcq(item, arr, tInput)
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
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
                            : item.gaokaoFit || '先标出临界条件与单位量纲再核对选项。'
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
                              onAnswerMunicipalMcq(item, arr, tInput)
                            );
                          } else {
                            telemetryCtrl.submitSingle(qKey, (p, tInput) =>
                              onAnswerMunicipalMcq(item, p, tInput)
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
                        <TelemetryResultStrip telemetry={tele} resolvedEvent={muniTwinEv} />
                      </div>
                    )}
                  </TelemetryObserverCard>
                );
              })()}

              <div className="pt-1 space-y-2.5">
                {item.type === 'open' && inquiryMode === 'guided' && (
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 space-y-1.5 text-xs">
                    <div className="font-bold text-indigo-950">分步追问支架（引导思考，不剧透答案）：</div>
                    {buildGuidedStepPrompts(item.subj, item.q).map((gs) => (
                      <div key={gs.step} className="flex items-start gap-2 text-slate-700">
                        <span className="shrink-0 font-semibold text-indigo-700">{gs.step}：</span>
                        <span>{gs.prompt}</span>
                      </div>
                    ))}
                  </div>
                )}
                {item.type === 'open' && (
                  <textarea
                    rows={2}
                    value={openDrafts[item.id] || ''}
                    onChange={(e) => onChangeOpenDraft(item.id, e.target.value)}
                    placeholder="写下你的解答要点，再点击下方开启「阅卷人采分模拟 & Diff」核查失分点..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50/70 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-hidden"
                  />
                )}
                <div className="flex flex-wrap items-center gap-2.5">
                  {item.type === 'open' && (
                    <button
                      type="button"
                      onClick={() => onToggleOpenGrader(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        openGraderVisible[item.id]
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      {openGraderVisible[item.id] ? '收起阅卷采分模拟' : '阅卷人采分模拟 & Diff'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleMunicipalRef(item.id)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    {municipalOpenRefVisible[item.id] ? '▲ 收起参考答案' : '▼ 查看参考答案与解析'}
                  </button>
                </div>
                {item.type === 'open' && openGraderVisible[item.id] && (() => {
                  const munRubric = buildRubricForRealExamItem(item);
                  return (
                    <div className="space-y-2">
                      {munRubric.matchedGene && onOpenGenes && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => onOpenGenes(munRubric.matchedGene!.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                          >
                            <GitBranch className="w-3 h-3" />
                            <span>查看同源母题变式（{munRubric.matchedGene.code}）</span>
                          </button>
                        </div>
                      )}
                      <ExaminerGraderPanel
                        rubricKey={`mun-open-${item.id}`}
                        subj={item.subj}
                        steps={munRubric.steps}
                        sampleFlawedAnswer={munRubric.sampleFlawed}
                        sampleStandardAnswer={munRubric.sampleStandard}
                        initialStudentAnswer={openDrafts[item.id] || ''}
                        compact
                      />
                    </div>
                  );
                })()}
                {municipalOpenRefVisible[item.id] && (
                  <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                    <div className="font-bold text-emerald-700">参考答案：</div>
                    <p className="whitespace-pre-wrap text-slate-900">
                      {item.type === 'open' ? (
                        <SciText text={String(item.a)} />
                      ) : (
                        (Array.isArray(item.a) ? item.a : [item.a as number])
                          .map((i) => ['A', 'B', 'C', 'D'][i])
                          .join('')
                      )}
                    </p>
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
            </div>
          );
        })
      )}
    </div>
  );
};
