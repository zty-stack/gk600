import React, { useMemo, useState } from 'react';
import {
  LESSON_MAP,
  getLessonChapters,
  getLessonConnections,
} from '../data/curriculum';
import { useExamBank } from '../data/examBank';
import { useDigitalTwin } from '../hooks/useDigitalTwin';
import {
  Lesson,
  OralExplain30Record,
  QuestionTelemetryInput,
  RealExamItem,
  SichuanDrillItem,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { KnowledgeMapPanel } from './lesson/KnowledgeMapPanel';
import { TeachLessonView } from './lesson/TeachLessonView';
import { TeachQuizSection } from './lesson/TeachQuizSection';
import { TeachTocRail } from './lesson/TeachTocRail';

interface TeachViewProps {
  state: WorkbenchState;
  curId: string | null;
  initialTreeOnly?: boolean;
  onSelectLesson: (id: string | null) => void;
  onToggleLessonDone: (id: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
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
  onOpenSyllabus?: (subj: SubjectKey) => void;
  onOpenPrinciples?: () => void;
  onNavigate?: (target: string) => void;
}

export const TeachView: React.FC<TeachViewProps> = ({
  state,
  curId,
  initialTreeOnly = false,
  onSelectLesson,
  onToggleLessonDone,
  onTogglePoint,
  onAnswerQuiz,
  onAnswerDrill,
  onAnswerRealMcq,
  onSaveRecallScore,
  onSaveOralExplain30,
  onOpenRealExam,
  onOpenSyllabus,
  onOpenPrinciples,
}) => {
  const curLesson = !initialTreeOnly && curId ? LESSON_MAP[curId] || null : null;
  const [tocSubj, setTocSubj] = useState<SubjectKey>(
    () => (curId && LESSON_MAP[curId]?.chain) || 'phy'
  );
  const [focusTreeLessonId, setFocusTreeLessonId] = useState<string | null>(null);
  const [activeCrossIdx, setActiveCrossIdx] = useState<number | null>(0);

  const { bank } = useExamBank();
  const twinByQKey = useDigitalTwin(state).byQKey;

  const handleOpenLesson = (id: string | null) => {
    if (id && LESSON_MAP[id]) {
      setTocSubj(LESSON_MAP[id].chain);
    }
    onSelectLesson(id);
  };

  const connections = useMemo(
    () => (curLesson ? getLessonConnections(curLesson.id, bank?.realExams) : null),
    [curLesson, bank]
  );

  const mappedChapterInfos = useMemo(
    () => (curLesson ? getLessonChapters(curLesson.id) : []),
    [curLesson]
  );

  if (initialTreeOnly) {
    return (
      <KnowledgeMapPanel
        state={state}
        initialTreeLessonId={focusTreeLessonId || curId}
        activeSubject={tocSubj}
        onChangeActiveSubject={setTocSubj}
        activeCrossIdx={activeCrossIdx}
        onSelectCross={setActiveCrossIdx}
        onSelectLesson={(id) => handleOpenLesson(id)}
        onToggleLessonDone={onToggleLessonDone}
        onTogglePoint={onTogglePoint}
        onAnswerDrill={onAnswerDrill}
        onAnswerRealMcq={onAnswerRealMcq}
        onOpenRealExam={onOpenRealExam}
        onOpenSyllabus={onOpenSyllabus}
        onOpenPrinciples={onOpenPrinciples}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <TeachTocRail
        state={state}
        curLesson={curLesson}
        tocSubj={tocSubj}
        onChangeTocSubj={setTocSubj}
        onSelectLesson={handleOpenLesson}
      />

      <div
        className={`lg:col-span-8 xl:col-span-9 min-w-0 space-y-6 ${
          !curLesson ? 'order-1 lg:order-2' : 'order-2'
        }`}
      >
        {!curLesson ? (
          <KnowledgeMapPanel
            state={state}
            initialTreeLessonId={focusTreeLessonId}
            activeSubject={tocSubj}
            onChangeActiveSubject={setTocSubj}
            activeCrossIdx={activeCrossIdx}
            onSelectCross={setActiveCrossIdx}
            onSelectLesson={(id) => handleOpenLesson(id)}
            onToggleLessonDone={onToggleLessonDone}
            onTogglePoint={onTogglePoint}
            onAnswerDrill={onAnswerDrill}
            onAnswerRealMcq={onAnswerRealMcq}
            onOpenRealExam={onOpenRealExam}
            onOpenSyllabus={onOpenSyllabus}
            onOpenPrinciples={onOpenPrinciples}
          />
        ) : (
          <div className="space-y-6">
            <TeachLessonView
              key={`lesson-${curLesson.id}`}
              state={state}
              curLesson={curLesson}
              connections={connections}
              mappedChapterInfos={mappedChapterInfos}
              onSelectLesson={handleOpenLesson}
              onFocusTreeLesson={(lid) => {
                setFocusTreeLessonId(lid);
                handleOpenLesson(null);
              }}
              onToggleLessonDone={onToggleLessonDone}
              onTogglePoint={onTogglePoint}
              onOpenSyllabus={onOpenSyllabus}
            />
            <TeachQuizSection
              key={`quiz-${curLesson.id}`}
              state={state}
              curLesson={curLesson}
              connections={connections}
              twinByQKey={twinByQKey}
              onSelectLesson={handleOpenLesson}
              onAnswerQuiz={onAnswerQuiz}
              onAnswerDrill={onAnswerDrill}
              onAnswerRealMcq={onAnswerRealMcq}
              onSaveRecallScore={onSaveRecallScore}
              onSaveOralExplain30={onSaveOralExplain30}
              onOpenRealExam={onOpenRealExam}
            />
          </div>
        )}
      </div>
    </div>
  );
};
