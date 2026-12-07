import React, { useEffect, useMemo, useState } from 'react';
import { SICHUAN_DRILLS } from '../data/curriculum';
import { useExamBank } from '../data/examBank';
import type {
  MockRound,
  MunicipalMockItem,
  MunicipalMockPaper,
  SichuanCity,
} from '../data/municipalMocks';
import { useDigitalTwin } from '../hooks/useDigitalTwin';
import {
  QuestionTelemetryInput,
  RealExamItem,
  RealExamPaper,
  SichuanDrillItem,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { useQuestionTelemetryController } from '../utils/questionTelemetry';
import {
  DrillFilterState,
  DrillFilterToolbar,
  MunicipalFilterState,
} from './paper/DrillFilterToolbar';
import { MunicipalMockPanel } from './paper/MunicipalMockPanel';
import { RealExamPaperPanel } from './paper/RealExamPaperPanel';
import { SichuanDrillPanel } from './paper/SichuanDrillPanel';
import {
  DrillInquiryMode,
  readStoredInquiryMode,
  writeStoredInquiryMode,
} from './paper/drillShared';

export interface RealDrillViewProps {
  state: WorkbenchState;
  navTarget?: {
    mode?: 'sichuan' | 'real' | 'municipal';
    year?: string;
    lessonId?: string;
  } | null;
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

const AVAILABLE_CITIES: SichuanCity[] = ['成都', '绵阳', '德阳', '南充', '泸州', '宜宾'];
const AVAILABLE_ROUNDS: MockRound[] = ['一诊', '二诊', '三诊', '适应性联考'];

export const RealDrillView: React.FC<RealDrillViewProps> = ({
  state,
  navTarget,
  onAnswerDrill,
  onAnswerRealMcq,
  onLogMistake,
  onOpenLesson,
  onOpenGenes,
}) => {
  const { loaded, bank, error } = useExamBank();
  const twinByQKey = useDigitalTwin(state).byQKey;
  const telemetryCtrl = useQuestionTelemetryController();

  const [filters, setFilters] = useState<DrillFilterState>(() => ({
    mode: navTarget?.mode || 'real',
    trackFilter: 'all',
    subjFilter: 'all',
    typeFilter: 'all',
    year: navTarget?.year || '2025',
    visibleLimit: 60,
    blindMode: true,
    inquiryMode: readStoredInquiryMode(),
    highlightLessonId: navTarget?.lessonId || null,
    crossYearLessonOnly: Boolean(navTarget?.lessonId),
  }));

  const [municipalFilters, setMunicipalFilters] = useState<MunicipalFilterState>({
    cityFilter: 'all',
    roundFilter: 'all',
    selectedPaperId: 'all',
  });

  const [deskUi, setDeskUi] = useState<{
    openMaterials: Record<string, boolean>;
    municipalAnswers: Record<string, number | number[]>;
    openDrafts: Record<string, string>;
    openRefVisible: Record<string, boolean>;
    municipalOpenRefVisible: Record<string, boolean>;
    openGraderVisible: Record<string, boolean>;
  }>({
    openMaterials: {},
    municipalAnswers: {},
    openDrafts: {},
    openRefVisible: {},
    municipalOpenRefVisible: {},
    openGraderVisible: {},
  });

  useEffect(() => {
    if (!navTarget) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setFilters((prev) => ({
        ...prev,
        mode: navTarget.mode || prev.mode,
        year: navTarget.year || prev.year,
        ...(navTarget.lessonId
          ? {
              highlightLessonId: navTarget.lessonId,
              subjFilter: 'all' as const,
              typeFilter: 'all' as const,
              crossYearLessonOnly: true,
              visibleLimit: 60,
            }
          : {}),
      }));
    });
    return () => {
      active = false;
    };
  }, [navTarget]);

  const effectiveRealExams = useMemo(() => {
    if (!bank) return {} as Record<string, RealExamPaper>;
    return bank.realExams;
  }, [bank]);

  const availableYears = useMemo(
    () => Object.keys(effectiveRealExams).sort((a, b) => Number(b) - Number(a)),
    [effectiveRealExams]
  );

  const coverageAudit = useMemo(() => {
    if (!bank) return null;
    return bank.auditExamCoverageMatrix(effectiveRealExams);
  }, [bank, effectiveRealExams]);

  const {
    mode,
    trackFilter,
    subjFilter,
    typeFilter,
    year,
    visibleLimit,
    blindMode,
    inquiryMode,
    highlightLessonId,
    crossYearLessonOnly,
  } = filters;
  const { cityFilter, roundFilter, selectedPaperId } = municipalFilters;

  const firstAvailableYear = availableYears[0];
  const activePaper =
    year === 'all'
      ? undefined
      : effectiveRealExams[year] ||
        (firstAvailableYear ? effectiveRealExams[firstAvailableYear] : undefined);

  const trackCounts = useMemo(() => {
    let sichuan = 0;
    let gaokao1 = 0;
    availableYears.forEach((yr) => {
      effectiveRealExams[yr]?.items.forEach((it) => {
        if (it.track === 'gaokao1') gaokao1 += 1;
        else sichuan += 1;
      });
    });
    return { sichuan, gaokao1, all: sichuan + gaokao1 };
  }, [availableYears, effectiveRealExams]);

  const filteredDrills = useMemo(() => {
    return SICHUAN_DRILLS.filter((d) => {
      if (subjFilter !== 'all' && d.subj !== subjFilter) return false;
      if (highlightLessonId && crossYearLessonOnly && d.lessonId !== highlightLessonId) return false;
      return true;
    });
  }, [subjFilter, highlightLessonId, crossYearLessonOnly]);

  const filteredRealEntries = useMemo(() => {
    const matchesItem = (it: RealExamItem) => {
      if (trackFilter !== 'all' && (it.track || 'sichuan') !== trackFilter) return false;
      if (subjFilter !== 'all' && it.subj !== subjFilter) return false;
      if (typeFilter !== 'all' && it.type !== typeFilter) return false;
      return true;
    };
    if ((highlightLessonId && crossYearLessonOnly) || year === 'all') {
      const list: { paperYear: number; paper: RealExamPaper; item: RealExamItem }[] = [];
      availableYears.forEach((yr) => {
        const p = effectiveRealExams[yr];
        if (!p) return;
        p.items.forEach((it) => {
          if (highlightLessonId && crossYearLessonOnly && it.lesson !== highlightLessonId) return;
          if (matchesItem(it)) list.push({ paperYear: p.year, paper: p, item: it });
        });
      });
      return list;
    }
    if (!activePaper) return [];
    return activePaper.items
      .filter(matchesItem)
      .map((item) => ({ paperYear: activePaper.year, paper: activePaper, item }));
  }, [
    activePaper,
    availableYears,
    effectiveRealExams,
    trackFilter,
    subjFilter,
    typeFilter,
    year,
    highlightLessonId,
    crossYearLessonOnly,
  ]);

  const displayedRealEntries = useMemo(
    () => filteredRealEntries.slice(0, visibleLimit),
    [filteredRealEntries, visibleLimit]
  );

  const realStats = useMemo(() => {
    const mcqs = filteredRealEntries.filter((e) => e.item.type !== 'open');
    let done = 0;
    let right = 0;
    mcqs.forEach(({ item }) => {
      const rec = state.real[item.id];
      if (rec !== undefined) {
        done += 1;
        const correctArr = Array.isArray(item.a) ? item.a : [item.a as number];
        const pickedArr = Array.isArray(rec) ? rec : typeof rec === 'number' ? [rec] : [];
        if (correctArr.length === pickedArr.length && correctArr.every((v) => pickedArr.includes(v))) {
          right += 1;
        }
      }
    });
    return {
      totalMcq: mcqs.length,
      done,
      right,
      acc: done > 0 ? Math.round((right / done) * 100) : 0,
    };
  }, [filteredRealEntries, state.real]);

  const totalRealBankCount = useMemo(
    () => availableYears.reduce((sum, y) => sum + (effectiveRealExams[y]?.items.length || 0), 0),
    [availableYears, effectiveRealExams]
  );

  const allMunicipalPapers = useMemo(
    () => (bank ? Object.values(bank.municipalMocks) : []),
    [bank]
  );

  const filteredMunicipalPapers = useMemo(() => {
    return allMunicipalPapers.filter((p) => {
      if (cityFilter !== 'all' && p.city !== cityFilter) return false;
      if (roundFilter !== 'all' && p.round !== roundFilter) return false;
      return true;
    });
  }, [allMunicipalPapers, cityFilter, roundFilter]);

  const filteredMunicipalEntries = useMemo(() => {
    const list: { paper: MunicipalMockPaper; item: MunicipalMockItem }[] = [];
    const papersToSearch =
      selectedPaperId !== 'all'
        ? filteredMunicipalPapers.filter((p) => p.id === selectedPaperId)
        : filteredMunicipalPapers;
    papersToSearch.forEach((p) => {
      p.items.forEach((item) => {
        if (subjFilter !== 'all' && item.subj !== subjFilter) return;
        if (typeFilter !== 'all' && item.type !== typeFilter) return;
        list.push({ paper: p, item });
      });
    });
    return list;
  }, [filteredMunicipalPapers, selectedPaperId, subjFilter, typeFilter]);

  const totalMunicipalCount = useMemo(
    () => allMunicipalPapers.reduce((sum, p) => sum + p.items.length, 0),
    [allMunicipalPapers]
  );

  const municipalStats = useMemo(() => {
    const mcqs = filteredMunicipalEntries.filter((e) => e.item.type !== 'open');
    let done = 0;
    let right = 0;
    mcqs.forEach(({ item }) => {
      const rec = state.real[item.id] ?? deskUi.municipalAnswers[item.id];
      if (rec !== undefined) {
        done += 1;
        const correctArr = Array.isArray(item.a) ? item.a : [item.a as number];
        const pickedArr = Array.isArray(rec) ? rec : typeof rec === 'number' ? [rec] : [];
        if (correctArr.length === pickedArr.length && correctArr.every((v) => pickedArr.includes(v))) {
          right += 1;
        }
      }
    });
    return {
      totalMcq: mcqs.length,
      done,
      right,
      acc: done > 0 ? Math.round((right / done) * 100) : 0,
    };
  }, [filteredMunicipalEntries, deskUi.municipalAnswers, state.real]);

  const handleChangeInquiryMode = (next: DrillInquiryMode) => {
    setFilters((p) => ({ ...p, inquiryMode: next }));
    writeStoredInquiryMode(next);
  };

  return (
    <div className="space-y-5">
      <DrillFilterToolbar
        loaded={loaded}
        filters={filters}
        municipalFilters={municipalFilters}
        totalRealBankCount={totalRealBankCount}
        totalMunicipalCount={totalMunicipalCount}
        coverageAudit={coverageAudit}
        trackCounts={trackCounts}
        availableYears={availableYears}
        effectiveRealExams={effectiveRealExams}
        availableCities={AVAILABLE_CITIES}
        availableRounds={AVAILABLE_ROUNDS}
        allMunicipalPapers={allMunicipalPapers}
        filteredMunicipalPapers={filteredMunicipalPapers}
        filteredMunicipalCount={filteredMunicipalEntries.length}
        onPatchFilters={(patch) => setFilters((p) => ({ ...p, ...patch }))}
        onChangeInquiryMode={handleChangeInquiryMode}
        onPatchMunicipal={(patch) => setMunicipalFilters((p) => ({ ...p, ...patch }))}
      />

      {mode === 'sichuan' && (
        <SichuanDrillPanel
          state={state}
          drills={filteredDrills}
          blindMode={blindMode}
          inquiryMode={inquiryMode}
          twinByQKey={twinByQKey}
          telemetryCtrl={telemetryCtrl}
          onAnswerDrill={onAnswerDrill}
          onOpenLesson={onOpenLesson}
          onOpenGenes={onOpenGenes}
        />
      )}

      {mode !== 'sichuan' && !loaded && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          {error ? `题库加载失败：${error}` : '正在按需加载历年真题与地市仿真数据包…'}
        </div>
      )}

      {mode === 'real' && loaded && bank && (
        <RealExamPaperPanel
          state={state}
          bank={bank}
          year={year}
          trackFilter={trackFilter}
          highlightLessonId={highlightLessonId}
          crossYearLessonOnly={crossYearLessonOnly}
          blindMode={blindMode}
          inquiryMode={inquiryMode}
          activePaper={activePaper}
          displayedRealEntries={displayedRealEntries}
          filteredCount={filteredRealEntries.length}
          realStats={realStats}
          twinByQKey={twinByQKey}
          telemetryCtrl={telemetryCtrl}
          openMaterials={deskUi.openMaterials}
          openDrafts={deskUi.openDrafts}
          openRefVisible={deskUi.openRefVisible}
          openGraderVisible={deskUi.openGraderVisible}
          onToggleMaterial={(id) =>
            setDeskUi((p) => ({
              ...p,
              openMaterials: { ...p.openMaterials, [id]: !p.openMaterials[id] },
            }))
          }
          onChangeOpenDraft={(id, val) =>
            setDeskUi((p) => ({
              ...p,
              openDrafts: { ...p.openDrafts, [id]: val },
            }))
          }
          onToggleOpenRef={(id) =>
            setDeskUi((p) => ({
              ...p,
              openRefVisible: { ...p.openRefVisible, [id]: !p.openRefVisible[id] },
            }))
          }
          onToggleOpenGrader={(id) =>
            setDeskUi((p) => ({
              ...p,
              openGraderVisible: { ...p.openGraderVisible, [id]: !p.openGraderVisible[id] },
            }))
          }
          onLoadMore={() =>
            setFilters((p) => ({ ...p, visibleLimit: p.visibleLimit + 60 }))
          }
          onExpandAll={() =>
            setFilters((p) => ({ ...p, visibleLimit: filteredRealEntries.length }))
          }
          onAnswerRealMcq={onAnswerRealMcq}
          onLogMistake={onLogMistake}
          onOpenLesson={onOpenLesson}
          onOpenGenes={onOpenGenes}
        />
      )}

      {mode === 'municipal' && loaded && bank && (
        <MunicipalMockPanel
          state={state}
          bank={bank}
          cityFilter={cityFilter}
          roundFilter={roundFilter}
          selectedPaperId={selectedPaperId}
          entries={filteredMunicipalEntries}
          municipalStats={municipalStats}
          municipalAnswers={deskUi.municipalAnswers}
          blindMode={blindMode}
          inquiryMode={inquiryMode}
          twinByQKey={twinByQKey}
          telemetryCtrl={telemetryCtrl}
          openDrafts={deskUi.openDrafts}
          municipalOpenRefVisible={deskUi.municipalOpenRefVisible}
          openGraderVisible={deskUi.openGraderVisible}
          onChangeOpenDraft={(id, val) =>
            setDeskUi((p) => ({
              ...p,
              openDrafts: { ...p.openDrafts, [id]: val },
            }))
          }
          onToggleMunicipalRef={(id) =>
            setDeskUi((p) => ({
              ...p,
              municipalOpenRefVisible: {
                ...p.municipalOpenRefVisible,
                [id]: !p.municipalOpenRefVisible[id],
              },
            }))
          }
          onToggleOpenGrader={(id) =>
            setDeskUi((p) => ({
              ...p,
              openGraderVisible: { ...p.openGraderVisible, [id]: !p.openGraderVisible[id] },
            }))
          }
          onAnswerMunicipalMcq={(item, picked, telemetryInput) => {
            setDeskUi((p) => ({
              ...p,
              municipalAnswers: { ...p.municipalAnswers, [item.id]: picked },
            }));
            onAnswerRealMcq(item, item.mockYear, picked, telemetryInput);
          }}
          onOpenLesson={onOpenLesson}
          onOpenGenes={onOpenGenes}
        />
      )}
    </div>
  );
};
