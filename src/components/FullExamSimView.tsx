import React, { useState } from 'react';
import { useExamBank } from '../data/examBank';
import {
  FullSimItemGrade,
  FullSimPaper,
  FullSimPresetId,
  FullSimulationRecord,
  WorkbenchState,
} from '../types/workbench';
import { buildFullSimulationPaper } from '../utils/fullExamEngine';
import { MistakePayload, SimActiveDesk } from './exam/SimActiveDesk';
import { SimLobbyPanel } from './exam/SimLobbyPanel';
import { SimReportPanel } from './exam/SimReportPanel';

interface FullExamSimViewProps {
  state: WorkbenchState;
  initialPresetId?: FullSimPresetId | null;
  onSaveSimulationRecord: (
    record: FullSimulationRecord,
    mistakePayloads: MistakePayload[]
  ) => void;
  onOpenLesson: (lessonId: string | null) => void;
  onOpenImmunity: () => void;
  onOpenTwin?: () => void;
}

export const FullExamSimView: React.FC<FullExamSimViewProps> = ({
  state,
  initialPresetId,
  onSaveSimulationRecord,
  onOpenLesson,
  onOpenImmunity,
  onOpenTwin,
}) => {
  const { bank, loaded: bankLoaded, error: bankError } = useExamBank();
  const [phase, setPhase] = useState<'lobby' | 'exam' | 'report'>('lobby');
  const [prevInitialPreset, setPrevInitialPreset] = useState(initialPresetId);
  const [selectedPreset, setSelectedPreset] = useState<FullSimPresetId>(
    initialPresetId || 'phy-sc2026'
  );
  const [clockSpeed, setClockSpeed] = useState<1 | 10>(1);
  const [stressTestMode, setStressTestMode] = useState(true);
  const [stuckDrillEnabled, setStuckDrillEnabled] = useState(true);
  const [paper, setPaper] = useState<FullSimPaper | null>(null);
  const [reportData, setReportData] = useState<{
    itemGrades: FullSimItemGrade[];
    record: FullSimulationRecord;
    mistakeCount: number;
  } | null>(null);

  if (initialPresetId && initialPresetId !== prevInitialPreset) {
    setPrevInitialPreset(initialPresetId);
    if (phase === 'lobby') {
      setSelectedPreset(initialPresetId);
    }
  }

  const startSimulation = () => {
    if (!bank) return;
    const built = buildFullSimulationPaper(selectedPreset, state, {
      realExams: bank.realExams,
      municipalMocks: bank.municipalMocks,
    });
    setPaper(built);
    setPhase('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishExam = (graded: {
    itemGrades: FullSimItemGrade[];
    record: FullSimulationRecord;
    mistakePayloads: MistakePayload[];
  }) => {
    onSaveSimulationRecord(graded.record, graded.mistakePayloads);
    setReportData({
      itemGrades: graded.itemGrades,
      record: graded.record,
      mistakeCount: graded.mistakePayloads.length,
    });
    setPhase('report');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (phase === 'exam' && paper) {
    return (
      <SimActiveDesk
        key={`${paper.presetId}-${paper.totalScore}`}
        paper={paper}
        state={state}
        clockSpeed={clockSpeed}
        stressTestMode={stressTestMode}
        stuckDrillEnabled={stuckDrillEnabled}
        onFinish={handleFinishExam}
      />
    );
  }

  if (phase === 'report' && reportData && paper) {
    return (
      <SimReportPanel
        paper={paper}
        state={state}
        reportData={reportData}
        onOpenLesson={onOpenLesson}
        onOpenTwin={onOpenTwin}
        onOpenImmunity={onOpenImmunity}
        onReturnLobby={() => setPhase('lobby')}
      />
    );
  }

  return (
    <SimLobbyPanel
      selectedPreset={selectedPreset}
      clockSpeed={clockSpeed}
      stressTestMode={stressTestMode}
      stuckDrillEnabled={stuckDrillEnabled}
      simHistory={state.simulationHistory || []}
      bankLoaded={bankLoaded && Boolean(bank)}
      bankError={bankError}
      onSelectPreset={setSelectedPreset}
      onChangeClockSpeed={setClockSpeed}
      onToggleStressMode={() => setStressTestMode((v) => !v)}
      onToggleStuckDrill={() => setStuckDrillEnabled((v) => !v)}
      onStartSimulation={startSimulation}
    />
  );
};
