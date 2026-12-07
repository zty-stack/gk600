import React, { useMemo, useState } from 'react';
import { SubjectKey } from '../types/workbench';
import {
  BioCrossInput,
  PhysicsSolveInput,
  TARGET_DIMENSIONS,
  solveBioGenetics,
  solveChemistryEquation,
  solvePhysicsModel,
  verifyUnitFormula,
} from '../utils/verifiableSolver';
import {
  CHEM_PRESETS,
  SolverDomain,
  SolverInputsPanel,
} from './solver/SolverInputsPanel';
import { SolverMistakePayload, SolverResultPanel } from './solver/SolverResultPanel';

interface VerifiableSolverViewProps {
  onOpenLesson?: (lessonId: string | null) => void;
  onOpenGenes: (geneId?: string) => void;
  onOpenSyllabus: (subj: SubjectKey) => void;
  onOpenRealExam: (year: string, lessonId: string) => void;
  onLogMistake?: (payload: SolverMistakePayload) => void;
}

const DEFAULT_PHYSICS_INPUT: PhysicsSolveInput = {
  model: 'plate',
  m: 2,
  M: 4,
  mu1: 0.1,
  mu2: 0.4,
  v0: 6,
  g: 10,
  q: 1e-3,
  B: 0.5,
  d: 0.8,
  L: 1.2,
  R_ohm: 2,
  radius: 0.9,
  circleType: 'rope',
};

export const VerifiableSolverView: React.FC<VerifiableSolverViewProps> = ({
  onOpenLesson,
  onOpenGenes,
  onOpenSyllabus,
  onOpenRealExam,
  onLogMistake,
}) => {
  const [domain, setDomain] = useState<SolverDomain>('phy');
  const [phyInput, setPhyInput] = useState<PhysicsSolveInput>(DEFAULT_PHYSICS_INPUT);
  const [unitTarget, setUnitTarget] = useState<keyof typeof TARGET_DIMENSIONS>('length');
  const [unitExpr, setUnitExpr] = useState('m*v/(q*B)');
  const [chemInput, setChemInput] = useState(CHEM_PRESETS[0]?.eq || '');
  const [bioInput, setBioInput] = useState<BioCrossInput>({
    mode: 'cross',
    parent1: 'AaX^BX^b',
    parent2: 'AaX^BY',
    rule: 'standard',
    bayesScenario: 'normal_parents_sick_child_carrier',
  });

  const phyResult = useMemo(() => solvePhysicsModel(phyInput), [phyInput]);
  const unitAudit = useMemo(
    () => verifyUnitFormula(unitTarget, unitExpr),
    [unitTarget, unitExpr]
  );
  const chemResult = useMemo(() => solveChemistryEquation(chemInput), [chemInput]);
  const bioResult = useMemo(() => solveBioGenetics(bioInput), [bioInput]);

  const activeResult =
    domain === 'phy' ? phyResult : domain === 'chem' ? chemResult : bioResult;

  return (
    <div className="space-y-5">
      <SolverInputsPanel
        domain={domain}
        onChangeDomain={setDomain}
        phyInput={phyInput}
        onChangePhyInput={setPhyInput}
        unitTarget={unitTarget}
        unitExpr={unitExpr}
        unitAudit={unitAudit}
        onChangeUnitTarget={setUnitTarget}
        onChangeUnitExpr={setUnitExpr}
        chemInput={chemInput}
        onChangeChemInput={setChemInput}
        bioInput={bioInput}
        onChangeBioInput={setBioInput}
      />

      <SolverResultPanel
        domain={domain}
        phyModel={phyInput.model}
        activeResult={activeResult}
        onOpenLesson={onOpenLesson}
        onOpenGenes={onOpenGenes}
        onOpenSyllabus={onOpenSyllabus}
        onOpenRealExam={onOpenRealExam}
        onLogMistake={onLogMistake}
      />
    </div>
  );
};
