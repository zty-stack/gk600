import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  GitBranch,
  Layers,
  Scale,
  Search,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_INK, SUBJECT_ORDER } from '../data/curriculum';
import { getGeneMotherStructure } from '../data/motherStructureRegistry';
import {
  DEDUCTION_PHRASE_LIBRARY,
  QUESTION_GENES,
  clusterItemsToGenes,
} from '../data/questionGenes';
import {
  RubricLossLogEntry,
  SixAxisSliderValues,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import { DEFAULT_SIX_AXIS_SLIDERS } from '../utils/motherVariantEngine';
import { SUBJECT_RUBRIC_PRESETS } from '../utils/rubricGrader';
import { GeneCatalogPanel } from './genes/GeneCatalogPanel';
import { GeneDeductionsTab } from './genes/GeneDeductionsTab';
import { GeneRubricSandboxTab } from './genes/GeneRubricSandboxTab';
import { GeneVariantSandbox, MistakeLogPayload } from './genes/GeneVariantSandbox';

interface GeneWorkbenchViewProps {
  state: WorkbenchState;
  initialGeneId?: string | null;
  onOpenLesson?: (lessonId: string | null) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onOpenRealDrill?: (subj?: SubjectKey) => void;
  onLogMistake?: (payload: MistakeLogPayload) => void;
  onRecordRubricLoss?: (entries: RubricLossLogEntry[]) => void;
}

type WorkbenchSubTab = 'genes' | 'grader' | 'deductions';

export const GeneWorkbenchView: React.FC<GeneWorkbenchViewProps> = ({
  state,
  initialGeneId,
  onOpenLesson,
  onOpenRealExam,
  onOpenRealDrill,
  onLogMistake,
  onRecordRubricLoss,
}) => {
  const [subTab, setSubTab] = useState<WorkbenchSubTab>('genes');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    SUBJECT_RUBRIC_PRESETS[0]?.id || ''
  );
  const [subjFilter, setSubjFilter] = useState<'all' | SubjectKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [prevInitialGeneId, setPrevInitialGeneId] = useState(initialGeneId);
  const [selectedGeneId, setSelectedGeneId] = useState<string>(
    initialGeneId || QUESTION_GENES[0]?.id || ''
  );
  const [sliders, setSliders] = useState<SixAxisSliderValues>(DEFAULT_SIX_AXIS_SLIDERS);
  const [pickedOptionLetter, setPickedOptionLetter] = useState<string | null>(null);
  const [showSolution, setShowSolution] = useState(false);

  if (
    initialGeneId &&
    initialGeneId !== prevInitialGeneId &&
    QUESTION_GENES.some((g) => g.id === initialGeneId)
  ) {
    setPrevInitialGeneId(initialGeneId);
    setSelectedGeneId(initialGeneId);
    setSliders(DEFAULT_SIX_AXIS_SLIDERS);
    setPickedOptionLetter(null);
    setShowSolution(false);
    setSubTab('genes');
  }

  const activePreset = useMemo(
    () =>
      SUBJECT_RUBRIC_PRESETS.find((p) => p.id === selectedPresetId) ||
      SUBJECT_RUBRIC_PRESETS[0],
    [selectedPresetId]
  );

  const clustersByGene = useMemo(() => clusterItemsToGenes(state), [state]);

  const subjectCounts = useMemo(() => {
    const counts: Record<'all' | SubjectKey, number> = {
      all: QUESTION_GENES.length,
      phy: 0,
      chem: 0,
      bio: 0,
      math: 0,
      chinese: 0,
      english: 0,
    };
    QUESTION_GENES.forEach((g) => {
      counts[g.subj] += 1;
    });
    return counts;
  }, []);

  const filteredGenes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return QUESTION_GENES.filter((g) => {
      if (subjFilter !== 'all' && g.subj !== subjFilter) return false;
      if (!q) return true;
      const ms = getGeneMotherStructure(g);
      return (
        g.code.toLowerCase().includes(q) ||
        g.title.toLowerCase().includes(q) ||
        g.corePattern.toLowerCase().includes(q) ||
        ms.coreModel.toLowerCase().includes(q) ||
        g.triggerKeywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [subjFilter, searchQuery]);

  const activeGene = useMemo(() => {
    const found = filteredGenes.find((g) => g.id === selectedGeneId);
    return found || filteredGenes[0] || QUESTION_GENES[0];
  }, [filteredGenes, selectedGeneId]);

  const filteredDeductions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DEDUCTION_PHRASE_LIBRARY.filter((d) => {
      if (subjFilter !== 'all' && d.subj !== subjFilter) return false;
      if (!q) return true;
      return (
        d.category.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.studentFlawedPhrase.toLowerCase().includes(q) ||
        d.examinerStandardPhrase.toLowerCase().includes(q) ||
        d.gradingRule.toLowerCase().includes(q)
      );
    });
  }, [subjFilter, searchQuery]);

  const totalClusterMetrics = useMemo(() => {
    let total = 0;
    let seed = 0;
    let rule = 0;
    let vector = 0;
    Object.values(clustersByGene).forEach((c) => {
      total += c.clusteredItems.length;
      seed += c.seedCount;
      rule += c.ruleCount;
      vector += c.vectorCount;
    });
    return { total, seed, rule, vector };
  }, [clustersByGene]);

  const handleSelectGene = (gid: string) => {
    setSelectedGeneId(gid);
    setSliders(DEFAULT_SIX_AXIS_SLIDERS);
    setPickedOptionLetter(null);
    setShowSolution(false);
  };

  const updateSlider = (key: keyof SixAxisSliderValues, val: number) => {
    setSliders((prev) => ({ ...prev, [key]: val }));
    setPickedOptionLetter(null);
  };

  const applyOneClickSixAxis = () => {
    setSliders({
      numericPerturb: 1,
      conditionToggle: 1,
      questionFlip: 1,
      contextSwap: 1,
      distractorIntensity: 3,
      multiSolutionLevel: 1,
    });
    setPickedOptionLetter(null);
  };

  const resetToMotherBase = () => {
    setSliders(DEFAULT_SIX_AXIS_SLIDERS);
    setPickedOptionLetter(null);
    setShowSolution(false);
  };

  if (!activeGene || !activePreset) return null;

  return (
    <div className="space-y-4">
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="text-base font-bold text-[#26231F]">
                题根母题结构（36 母题 × 六轴滑块变式）与科学硬校验引擎
              </h2>
            </div>
            <p className="text-xs text-[#5C564E] mt-1 font-mono-num">
              三阶聚拢全库 {totalClusterMetrics.total} 题（人工种子{' '}
              {totalClusterMetrics.seed} · 规则匹配 {totalClusterMetrics.rule} ·
              向量聚类补齐 {totalClusterMetrics.vector}） · 一题顶十题
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#F8F6F1] p-1 rounded-lg border border-[#E2DDD4]">
            <button
              type="button"
              onClick={() => setSubTab('genes')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === 'genes'
                  ? 'bg-[#26231F] text-white'
                  : 'text-[#5C564E] hover:text-[#26231F]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              母题卡与六轴滑块变式
            </button>
            <button
              type="button"
              onClick={() => setSubTab('grader')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === 'grader'
                  ? 'bg-[#26231F] text-white'
                  : 'text-[#5C564E] hover:text-[#26231F]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              采分点气泡阅卷台
            </button>
            <button
              type="button"
              onClick={() => setSubTab('deductions')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === 'deductions'
                  ? 'bg-[#26231F] text-white'
                  : 'text-[#5C564E] hover:text-[#26231F]'
              }`}
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              常见扣分话术库（{DEDUCTION_PHRASE_LIBRARY.length} 条）
            </button>
          </div>
        </div>

        {subTab !== 'grader' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2DDD4]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSubjFilter('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer font-mono-num whitespace-nowrap shrink-0 ${
                  subjFilter === 'all'
                    ? 'bg-[#26231F] text-white border-[#26231F]'
                    : 'bg-[#F8F6F1] text-[#5C564E] border-[#E2DDD4] hover:text-[#26231F]'
                }`}
              >
                全科 ({subjectCounts.all})
              </button>
              {SUBJECT_ORDER.map((s) => {
                const active = subjFilter === s;
                const ink = SUBJECT_INK[s];
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubjFilter(s)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer font-mono-num whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-white border-transparent'
                        : 'bg-[#FFFFFF] text-[#5C564E] border-[#E2DDD4] hover:text-[#26231F]'
                    }`}
                    style={active ? { backgroundColor: ink } : undefined}
                  >
                    {SUBJECTS[s].name} ({subjectCounts[s]})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#7C756A] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜核心模型/基因号（如 动量守恒、分离比）"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-[#E2DDD4] bg-[#FDFBF7] text-[#26231F] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>
        )}
      </div>

      {subTab === 'genes' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <GeneCatalogPanel
            genes={filteredGenes}
            activeGeneId={activeGene.id}
            clustersByGene={clustersByGene}
            onSelectGene={handleSelectGene}
          />
          <GeneVariantSandbox
            activeGene={activeGene}
            activeCluster={clustersByGene[activeGene.id]}
            sliders={sliders}
            pickedOptionLetter={pickedOptionLetter}
            showSolution={showSolution}
            rubricLossLogs={state.rubricLossLogs}
            onUpdateSlider={updateSlider}
            onApplyOneClickSixAxis={applyOneClickSixAxis}
            onResetToMotherBase={resetToMotherBase}
            onPickOption={setPickedOptionLetter}
            onToggleSolution={() => setShowSolution((v) => !v)}
            onOpenLesson={onOpenLesson}
            onOpenRealExam={onOpenRealExam}
            onOpenRealDrill={onOpenRealDrill}
            onLogMistake={onLogMistake}
            onRecordRubricLoss={onRecordRubricLoss}
          />
        </div>
      ) : subTab === 'grader' ? (
        <GeneRubricSandboxTab
          activePreset={activePreset}
          onSelectPreset={setSelectedPresetId}
          rubricLossLogs={state.rubricLossLogs}
          onRecordRubricLoss={onRecordRubricLoss}
        />
      ) : (
        <GeneDeductionsTab entries={filteredDeductions} />
      )}
    </div>
  );
};
