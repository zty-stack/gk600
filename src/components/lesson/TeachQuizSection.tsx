import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Target,
} from 'lucide-react';
import { LESSONS, type LessonConnections } from '../../data/curriculum';
import {
  Lesson,
  OralExplain30Record,
  QuestionTelemetryInput,
  RealExamItem,
  SichuanDrillItem,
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
import { SciText } from '../../utils/sciText';
import type { TwinEvaluatedItem } from '../../utils/digitalTwinEngine';
import { TeachOralRecallCard } from './TeachOralRecallCard';

interface TeachQuizSectionProps {
  state: WorkbenchState;
  curLesson: Lesson;
  connections: LessonConnections | null;
  twinByQKey: Record<string, TelemetryEventRecord | TwinEvaluatedItem | undefined>;
  onSelectLesson: (id: string | null) => void;
  onAnswerQuiz: (
    lesson: Lesson,
    quizIdx: number,
    pickedIdx: number,
    telemetry?: QuestionTelemetryInput
  ) => void;
  onAnswerDrill: (
    item: SichuanDrillItem,
    pickedIdx: number,
    telemetry?: QuestionTelemetryInput
  ) => void;
  onAnswerRealMcq: (
    item: RealExamItem,
    year: number,
    picked: number | number[],
    telemetry?: QuestionTelemetryInput
  ) => void;
  onSaveRecallScore: (lessonId: string, score: number, verdict: string) => void;
  onSaveOralExplain30?: (
    lessonId: string,
    payload: Omit<OralExplain30Record, 'lessonId' | 'date'>
  ) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
}

export const TeachQuizSection: React.FC<TeachQuizSectionProps> = ({
  state,
  curLesson,
  connections,
  twinByQKey,
  onSelectLesson,
  onAnswerQuiz,
  onAnswerDrill,
  onAnswerRealMcq,
  onSaveRecallScore,
  onSaveOralExplain30,
  onOpenRealExam,
}) => {
  const telemetryCtrl = useQuestionTelemetryController();
  const [blindEmbeddedExam, setBlindEmbeddedExam] = useState(true);

  const lessonSummaryText = useMemo(() => {
    const keys = curLesson.blocks
      .filter((b) => b.t === 'key' || b.t === 'warn' || b.t === 'h')
      .map((b) => ('x' in b ? b.x : ''))
      .join('\n');
    return `${keys}\n钉死一句话：\n${curLesson.nail || ''}`;
  }, [curLesson]);

  const curIdx = LESSONS.findIndex((l) => l.id === curLesson.id);
  const prevLesson = curIdx > 0 ? LESSONS[curIdx - 1] : null;
  const nextLesson = curIdx >= 0 && curIdx < LESSONS.length - 1 ? LESSONS[curIdx + 1] : null;

  return (
    <>
      {/* Stage 2: 自查 — Self Quiz + 30s Oral Check & White-Paper Recall */}
      <div id="sec-check" className="space-y-6 scroll-mt-28">
        {curLesson.quiz.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                随堂自测（易 · 中 · 难三阶检验）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                答错选项将自动触发错因标签并收入「错题回炉」与「错因画像」
              </p>
            </div>

            {curLesson.quiz.map((q, qi) => {
              const ansRecord = state.quiz[`${curLesson.id}:${qi}`];
              const qKey = `quiz:${curLesson.id}:${qi}`;
              const draft = telemetryCtrl.getDraft(qKey);
              const tele = state.telemetry?.[qKey];
              const twinEv = twinByQKey[qKey];
              const diffLabel = q.d === 1 ? '基础' : q.d === 2 ? '中档' : '进阶';
              return (
                <TelemetryObserverCard
                  key={qi}
                  qKey={qKey}
                  active={!ansRecord}
                  onVisibilityChange={telemetryCtrl.setCardVisible}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 leading-relaxed min-w-0">
                      <span className="mr-2 font-mono-num text-xs font-bold text-blue-700">
                        Q{qi + 1} [{diffLabel}]
                      </span>
                      <SciText text={q.q} />
                    </p>
                    {ansRecord && (
                      <QuestionTwinCornerBadge telemetry={tele} resolvedEvent={twinEv} />
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {q.opts.map((opt, oi) => {
                      const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                      const isPicked = ansRecord?.picked === oi;
                      const isPreselected = !ansRecord && draft.pickedSingle === oi;
                      const isCorrect = oi === q.a;
                      let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                      if (ansRecord) {
                        if (isCorrect) {
                          cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                        } else if (isPicked) {
                          cls = 'border-red-400 bg-red-50 text-red-900';
                        } else {
                          cls = 'border-slate-200 bg-slate-50 text-slate-400';
                        }
                      } else if (isPreselected) {
                        cls = 'border-blue-600 bg-blue-50 text-blue-950 font-semibold';
                      }
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={Boolean(ansRecord)}
                          onMouseEnter={() => telemetryCtrl.onHoverOption(qKey, oi, Boolean(ansRecord))}
                          onClick={() =>
                            telemetryCtrl.handleSingleClick(qKey, oi, (picked, tInput) =>
                              onAnswerQuiz(curLesson, qi, picked, tInput)
                            )
                          }
                          className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors flex items-start gap-2.5 ${cls} ${
                            ansRecord ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                          <span>
                            <SciText text={opt} />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {!ansRecord && (
                    <TelemetryConfirmBar
                      qKey={qKey}
                      draft={draft}
                      elapsedSec={telemetryCtrl.getElapsedSec(qKey)}
                      helpHintText={
                        curLesson.nail ||
                        '先圈出题干限定条件，并确认本题属于哪一条前置定律或边界条件。'
                      }
                      explanationText={q.why}
                      onSelectConfidence={(c) => telemetryCtrl.setConfidence(qKey, c)}
                      onRequestHelp={(ht) => telemetryCtrl.markHelpRequested(qKey, ht)}
                      onViewExplanation={(open) => telemetryCtrl.markExplanationViewed(qKey, open)}
                      onAddScratchStroke={(st) => telemetryCtrl.appendScratchpadStroke(qKey, st)}
                      onClearScratchpad={() => telemetryCtrl.clearScratchpad(qKey)}
                      onChangeScratchNote={(note) => telemetryCtrl.setScratchpadNote(qKey, note)}
                      onSubmit={() =>
                        telemetryCtrl.submitSingle(qKey, (picked, tInput) =>
                          onAnswerQuiz(curLesson, qi, picked, tInput)
                        )
                      }
                    />
                  )}

                  {ansRecord && (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
                      <div className="font-bold">
                        {ansRecord.ok ? (
                          <span className="text-emerald-700">回答正确</span>
                        ) : (
                          (() => {
                            const tr = q.traps?.find((item) => item.oi === ansRecord.picked);
                            return (
                              <span className="text-red-600">
                                已自动归入错题回炉
                                {tr ? (
                                  <>
                                    {' '}
                                    · 错因：{tr.t}（<SciText text={tr.x} />）
                                  </>
                                ) : (
                                  ''
                                )}
                              </span>
                            );
                          })()
                        )}
                      </div>
                      <p className="leading-relaxed text-slate-700">
                        <SciText text={q.why} />
                      </p>
                      <TelemetryResultStrip telemetry={tele} resolvedEvent={twinEv} />
                    </div>
                  )}
                </TelemetryObserverCard>
              );
            })}
          </div>
        )}

        <TeachOralRecallCard
          curLesson={curLesson}
          state={state}
          lessonSummaryText={lessonSummaryText}
          onSaveRecallScore={onSaveRecallScore}
          onSaveOralExplain30={onSaveOralExplain30}
        />
      </div>

      {/* Stage 3: 练透 — Embedded Sichuan Drills & Verbatim Real Exams */}
      <div id="sec-practice" className="space-y-6 scroll-mt-28">
        {connections && (connections.drills.length > 0 || connections.realItems.length > 0) && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Target className="h-4 w-4 text-orange-700" /> 本讲直通 2011–2026 真题与四川对标实战（
                  {connections.drills.length + connections.allRealItems.length} 题）
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  学完本讲立刻用真题盲做验血，并自动采集用时、犹豫与改选行为写入数字孪生
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBlindEmbeddedExam((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    blindEmbeddedExam
                      ? 'border-amber-400 bg-amber-50 text-amber-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  {blindEmbeddedExam ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span>{blindEmbeddedExam ? '盲做中' : '显示年份'}</span>
                </button>
                {(() => {
                  const firstRealItem = connections.allRealItems[0];
                  if (!onOpenRealExam || !firstRealItem) return null;
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRealExam(String(firstRealItem.year), curLesson.id)
                      }
                      className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                    >
                      进全真盲做库 ({connections.allRealItems.length}) →
                    </button>
                  );
                })()}
              </div>
            </div>

            {connections.drills.map((item) => {
              const ans = state.drill[item.id];
              const qKey = `drill:${item.id}`;
              const draft = telemetryCtrl.getDraft(qKey);
              const tele = state.telemetry?.[qKey];
              const twinEv = twinByQKey[qKey];
              return (
                <TelemetryObserverCard
                  key={item.id}
                  qKey={qKey}
                  active={!ans}
                  onVisibilityChange={telemetryCtrl.setCardVisible}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-orange-700">
                      {blindEmbeddedExam && !ans
                        ? '盲做对标特训（作答后揭晓难度与标签）'
                        : `四川对标特训 · ${item.tag}（${item.difficulty}）`}
                    </span>
                    {ans && <QuestionTwinCornerBadge telemetry={tele} resolvedEvent={twinEv} />}
                  </div>
                  <p className="text-sm font-medium text-slate-900 leading-relaxed">
                    <SciText text={item.q} />
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {item.opts.map((opt, oi) => {
                      const letter = ['A', 'B', 'C', 'D'][oi];
                      const picked = ans?.picked === oi;
                      const isPreselected = !ans && draft.pickedSingle === oi;
                      const correct = oi === item.a;
                      let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                      if (ans) {
                        if (correct) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                        else if (picked) cls = 'border-red-400 bg-red-50 text-red-900';
                        else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                      } else if (isPreselected) {
                        cls = 'border-blue-600 bg-blue-50 text-blue-950 font-semibold';
                      }
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={Boolean(ans)}
                          onMouseEnter={() => telemetryCtrl.onHoverOption(qKey, oi, Boolean(ans))}
                          onClick={() =>
                            telemetryCtrl.handleSingleClick(qKey, oi, (p, tInput) =>
                              onAnswerDrill(item, p, tInput)
                            )
                          }
                          className={`w-full rounded-lg border px-3.5 py-2 text-left text-xs flex items-start gap-2 ${cls} ${
                            ans ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                          <span>
                            <SciText text={opt} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {!ans && (
                    <TelemetryConfirmBar
                      qKey={qKey}
                      draft={draft}
                      elapsedSec={telemetryCtrl.getElapsedSec(qKey)}
                      helpHintText={item.pitfall}
                      explanationText={item.why}
                      onSelectConfidence={(c) => telemetryCtrl.setConfidence(qKey, c)}
                      onRequestHelp={(ht) => telemetryCtrl.markHelpRequested(qKey, ht)}
                      onViewExplanation={(open) => telemetryCtrl.markExplanationViewed(qKey, open)}
                      onAddScratchStroke={(st) => telemetryCtrl.appendScratchpadStroke(qKey, st)}
                      onClearScratchpad={() => telemetryCtrl.clearScratchpad(qKey)}
                      onChangeScratchNote={(note) => telemetryCtrl.setScratchpadNote(qKey, note)}
                      onSubmit={() =>
                        telemetryCtrl.submitSingle(qKey, (p, tInput) =>
                          onAnswerDrill(item, p, tInput)
                        )
                      }
                    />
                  )}
                  {ans && (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
                      <div className={`font-bold ${ans.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                        {ans.ok
                          ? '回答正确'
                          : `已自动收入错题回炉（错因：${item.traps[ans.picked] || '概念混淆'}）`}
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        <SciText text={item.why} />
                      </p>
                      <p className="text-amber-800 font-medium">
                        避坑：<SciText text={item.pitfall} />
                      </p>
                      <TelemetryResultStrip telemetry={tele} resolvedEvent={twinEv} />
                    </div>
                  )}
                </TelemetryObserverCard>
              );
            })}

            {connections.realItems.map(({ year, item }) => {
              const recorded = state.real[item.id];
              const answered = recorded !== undefined;
              const isMulti = item.type === 'multi';
              const qKey = `real:${item.id}`;
              const draft = telemetryCtrl.getDraft(qKey);
              const tele = state.telemetry?.[qKey];
              const twinEv = twinByQKey[qKey];
              const correctSet = Array.isArray(item.a) ? item.a : [item.a as number];
              const pickedSet = Array.isArray(recorded)
                ? recorded
                : typeof recorded === 'number'
                ? [recorded]
                : [];

              return (
                <TelemetryObserverCard
                  key={item.id}
                  qKey={qKey}
                  active={!answered}
                  onVisibilityChange={telemetryCtrl.setCardVisible}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="font-bold text-blue-700">
                      {blindEmbeddedExam && !answered
                        ? `盲做真题（${isMulti ? '多选' : '单选'} · 提交后揭晓年份）`
                        : `${year} 高考真题 · 第 ${item.no} 题（${isMulti ? '多选' : '单选'}）`}
                    </div>
                    {answered && <QuestionTwinCornerBadge telemetry={tele} resolvedEvent={twinEv} />}
                  </div>
                  <p className="text-sm font-medium text-slate-900 leading-relaxed whitespace-pre-wrap">
                    <SciText text={item.q} />
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {item.opts?.map((opt, oi) => {
                      const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                      let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                      if (answered) {
                        if (correctSet.includes(oi))
                          cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                        else if (pickedSet.includes(oi))
                          cls = 'border-red-400 bg-red-50 text-red-900';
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
                              telemetryCtrl.handleSingleClick(qKey, oi, (p, tInput) =>
                                onAnswerRealMcq(item, year, p, tInput)
                              );
                            }
                          }}
                          className={`w-full rounded-lg border px-3.5 py-2 text-left text-xs flex items-start gap-2 ${cls} ${
                            answered ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                          <span>
                            <SciText text={opt} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {!answered && (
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
                            onAnswerRealMcq(item, year, arr, tInput)
                          );
                        } else {
                          telemetryCtrl.submitSingle(qKey, (p, tInput) =>
                            onAnswerRealMcq(item, year, p, tInput)
                          );
                        }
                      }}
                    />
                  )}
                  {answered && (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
                      <div className="font-bold text-emerald-700">
                        参考答案：{correctSet.map((i) => ['A', 'B', 'C', 'D'][i]).join('')}
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        <SciText text={item.why} />
                      </p>
                      <TelemetryResultStrip telemetry={tele} resolvedEvent={twinEv} />
                    </div>
                  )}
                </TelemetryObserverCard>
              );
            })}
          </div>
        )}

        {/* Bottom Prev/Next Navigation */}
        <div className="flex items-center justify-between gap-3">
          {prevLesson ? (
            <button
              type="button"
              onClick={() => onSelectLesson(prevLesson.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                上一讲：{prevLesson.no} {prevLesson.title}
              </span>
            </button>
          ) : (
            <div />
          )}
          {nextLesson && (
            <button
              type="button"
              onClick={() => onSelectLesson(nextLesson.id)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <span>
                下一讲：{nextLesson.no} {nextLesson.title}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </>
  );
};
