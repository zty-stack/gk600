import React from 'react';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { LESSON_SUMMARY_MAP, SUBJECTS, SUBJECT_INK } from '../../data/meta';
import { findMatchedGeneWithMeta } from '../../data/questionGenes';
import {
  QuestionTelemetryInput,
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
import { QuestionExplanationFigure, QuestionFigure } from '../QuestionFigures';
import { DrillInquiryMode, ProvenanceBadge } from './drillShared';

interface SichuanDrillPanelProps {
  state: WorkbenchState;
  drills: SichuanDrillItem[];
  blindMode: boolean;
  inquiryMode: DrillInquiryMode;
  twinByQKey: Record<string, TelemetryEventRecord | TwinEvaluatedItem | undefined>;
  telemetryCtrl: ReturnType<typeof useQuestionTelemetryController>;
  onAnswerDrill: (
    item: SichuanDrillItem,
    pickedIdx: number,
    telemetry?: QuestionTelemetryInput
  ) => void;
  onOpenLesson: (lessonId: string | null) => void;
  onOpenGenes?: (geneId?: string) => void;
}

export const SichuanDrillPanel: React.FC<SichuanDrillPanelProps> = ({
  state,
  drills,
  blindMode,
  inquiryMode,
  twinByQKey,
  telemetryCtrl,
  onAnswerDrill,
  onOpenLesson,
  onOpenGenes,
}) => {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-slate-700">
        本区严格对标 <b className="text-slate-900">2025/2026 四川自主命题（教科版物理、人教版化生）与新课标 II 卷 19 题数学结构</b>。开启盲做模式后会在交卷前隐藏标签与关联讲次提示，答错自动进入「错题回炉」。
      </div>

      {drills.map((item, idx) => {
        const ans = state.drill[item.id];
        const qKey = `drill:${item.id}`;
        const draft = telemetryCtrl.getDraft(qKey);
        const tele = state.telemetry?.[qKey];
        const twinEv = twinByQKey[qKey];
        const sub = SUBJECTS[item.subj];
        const ink = SUBJECT_INK[item.subj];
        const showMeta = !blindMode || Boolean(ans);
        const lessonMeta = item.lessonId ? LESSON_SUMMARY_MAP[item.lessonId] : undefined;
        const drillGeneMeta = findMatchedGeneWithMeta({
          id: item.id,
          subj: item.subj,
          no: item.tag,
          q: item.q,
          why: item.why,
          a: String(item.a),
          knowledgeTags: [item.tag],
          lesson: item.lessonId,
          chapId: item.chapId,
        });

        return (
          <TelemetryObserverCard
            key={item.id}
            qKey={qKey}
            active={!ans}
            onVisibilityChange={telemetryCtrl.setCardVisible}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-slate-500">#{idx + 1}</span>
                <span className="font-bold" style={{ color: ink }}>
                  {sub.name}
                </span>
                <ProvenanceBadge provenance="supplement" label="同类补充" />
                {showMeta ? (
                  <>
                    <span className="text-slate-600">· <SciText text={item.tag} /></span>
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                      {item.difficulty}
                    </span>
                    {drillGeneMeta && (
                      <button
                        type="button"
                        onClick={() => onOpenGenes?.(drillGeneMeta.gene.id)}
                        className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[11px] font-bold text-blue-800 hover:border-blue-500 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>考的是同一个模型：{drillGeneMeta.coreModel}</span>
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-[11px] text-amber-700 font-medium">
                    · 盲做题（作答后揭晓考点标签）
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {ans && (
                  <QuestionTwinCornerBadge telemetry={tele} resolvedEvent={twinEv} />
                )}
                {showMeta && item.lessonId && lessonMeta && (
                  <button
                    type="button"
                    onClick={() => onOpenLesson(item.lessonId!)}
                    className="font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    对应第 {lessonMeta.no} 讲 →
                  </button>
                )}
              </div>
            </div>

            <SciText as="p" className="text-sm font-medium leading-relaxed text-slate-900" text={item.q} />
            <QuestionFigure
              itemId={item.id}
              subject={item.subj}
              item={{
                q: item.q,
                subType: item.tag,
                knowledgeTags: showMeta ? [item.tag] : undefined,
                type: 'single',
              }}
            />

            <div className="grid grid-cols-1 gap-2">
              {item.opts.map((opt, oi) => {
                const letter = ['A', 'B', 'C', 'D'][oi];
                const picked = ans?.picked === oi;
                const isPreselected = !ans && draft.pickedSingle === oi;
                const correct = oi === item.a;
                let cls = 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-white';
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
                      telemetryCtrl.handleSingleClick(
                        qKey,
                        oi,
                        (p, tInput) => onAnswerDrill(item, p, tInput),
                        undefined,
                        inquiryMode === 'direct'
                      )
                    }
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs flex items-start gap-2.5 ${cls} ${
                      ans ? 'cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    <span className="font-mono-num font-bold shrink-0">{letter}.</span>
                    <SciText text={opt} />
                  </button>
                );
              })}
            </div>

            {!ans && inquiryMode === 'guided' && (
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
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  {ans.ok ? (
                    <span className="text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 回答正确
                    </span>
                  ) : (
                    <span className="text-red-600 flex items-center gap-1">
                      <XCircle className="h-3.5 w-3.5" /> 已收入错题回炉
                      {item.traps[ans.picked] ? (
                        <>
                          （错因：<SciText text={item.traps[ans.picked]} />）
                        </>
                      ) : null}
                    </span>
                  )}
                </div>
                <SciText as="p" className="leading-relaxed text-slate-700" text={item.why} />
                <p className="text-amber-800 font-medium">
                  避坑提醒：<SciText text={item.pitfall} />
                </p>
                <QuestionExplanationFigure
                  itemId={item.id}
                  subject={item.subj}
                  item={{
                    q: item.q,
                    subType: item.tag,
                    knowledgeTags: [item.tag],
                    type: 'single',
                  }}
                />
                <TelemetryResultStrip telemetry={tele} resolvedEvent={twinEv} />
              </div>
            )}
          </TelemetryObserverCard>
        );
      })}
    </div>
  );
};
