import React from 'react';
import {
  Atom,
  Dna,
  FlaskConical,
  ShieldCheck,
} from 'lucide-react';
import {
  BioCrossInput,
  BioGeneticsRule,
  PhysicsSolveInput,
  TARGET_DIMENSIONS,
  verifyUnitFormula,
} from '../../utils/verifiableSolver';
import { SolverPhyInputs } from './SolverPhyInputs';

export type SolverDomain = 'phy' | 'chem' | 'bio';

export const CHEM_PRESETS = [
  {
    label: '酸性 KMnO4 氧化 Fe2+',
    eq: 'MnO4- + Fe2+ + H+ -> Mn2+ + Fe3+ + H2O',
  },
  {
    label: '重铬酸钾氧化草酸根',
    eq: 'Cr2O7^2- + C2O4^2- + H+ -> Cr3+ + CO2 + H2O',
  },
  {
    label: 'H2O2 酸性氧化 Fe2+',
    eq: 'H2O2 + Fe2+ + H+ -> Fe3+ + H2O',
  },
  {
    label: '实验室制氯气 (MnO2/Cl-)',
    eq: 'MnO2 + H+ + Cl- -> Mn2+ + Cl2 + H2O',
  },
  {
    label: '次氯酸根氧化 Fe2+ 沉淀',
    eq: 'ClO- + Fe2+ + H2O -> Fe(OH)3 + Cl- + H+',
  },
  {
    label: '铝溶于强碱溶液 (四羟基合铝酸根)',
    eq: 'Al + OH- + H2O -> [Al(OH)4]- + H2',
  },
];

const BIO_CROSS_PRESETS: {
  label: string;
  parent1: string;
  parent2: string;
  rule: BioGeneticsRule;
}[] = [
  { label: '两对自由组合 9:3:3:1', parent1: 'AaBb', parent2: 'AaBb', rule: 'standard' },
  { label: '常染 + 伴 X 双性状杂交', parent1: 'AaX^BX^b', parent2: 'AaX^BY', rule: 'standard' },
  { label: '显性纯合致死 (AA 致死 2:1)', parent1: 'Aa', parent2: 'Aa', rule: 'AA_lethal' },
  { label: '两对基因互补 (9:7)', parent1: 'AaBb', parent2: 'AaBb', rule: 'complementary_9_7' },
  { label: '隐性上位遮盖 (9:3:4)', parent1: 'AaBb', parent2: 'AaBb', rule: 'epistasis_9_3_4' },
];

interface SolverInputsPanelProps {
  domain: SolverDomain;
  onChangeDomain: (d: SolverDomain) => void;
  phyInput: PhysicsSolveInput;
  onChangePhyInput: React.Dispatch<React.SetStateAction<PhysicsSolveInput>>;
  unitTarget: keyof typeof TARGET_DIMENSIONS;
  unitExpr: string;
  unitAudit: ReturnType<typeof verifyUnitFormula>;
  onChangeUnitTarget: (t: keyof typeof TARGET_DIMENSIONS) => void;
  onChangeUnitExpr: (expr: string) => void;
  chemInput: string;
  onChangeChemInput: (eq: string) => void;
  bioInput: BioCrossInput;
  onChangeBioInput: React.Dispatch<React.SetStateAction<BioCrossInput>>;
}

export const SolverInputsPanel: React.FC<SolverInputsPanelProps> = ({
  domain,
  onChangeDomain,
  phyInput,
  onChangePhyInput,
  unitTarget,
  unitExpr,
  unitAudit,
  onChangeUnitTarget,
  onChangeUnitExpr,
  chemInput,
  onChangeChemInput,
  bioInput,
  onChangeBioInput,
}) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="h-4.5 w-4.5 text-blue-700" />
            <span>可验证理综学科推理台（零幻觉 · 符号推导 + 量纲/矩阵/配子兜底）</span>
          </div>
          <p className="text-xs text-slate-500">
            所有结果均由前端确定性符号引擎与数值/线性代数/分数算子实时算得，附带逐项校验、置信度评分及四川教材/真题原文出处。
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-[#F8F6F1] p-1">
          <button
            type="button"
            onClick={() => onChangeDomain('phy')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              domain === 'phy'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Atom className="h-3.5 w-3.5" />
            <span>物理建模 + 量纲校验</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeDomain('chem')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              domain === 'chem'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span>化学矩阵配平与机理</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeDomain('bio')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              domain === 'bio'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Dna className="h-3.5 w-3.5" />
            <span>生物遗传配子与贝叶斯</span>
          </button>
        </div>
      </div>

      {domain === 'phy' && (
        <SolverPhyInputs
          phyInput={phyInput}
          onChangePhyInput={onChangePhyInput}
          unitTarget={unitTarget}
          unitExpr={unitExpr}
          unitAudit={unitAudit}
          onChangeUnitTarget={onChangeUnitTarget}
          onChangeUnitExpr={onChangeUnitExpr}
        />
      )}

      {domain === 'chem' && (
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={chemInput}
              onChange={(e) => onChangeChemInput(e.target.value)}
              placeholder="输入未配平反应物与生成物，如：MnO4- + Fe2+ + H+ -> Mn2+ + Fe3+ + H2O"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onChangeChemInput(CHEM_PRESETS[0]?.eq || '')}
              className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              重置示例
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] font-semibold text-slate-500">
              四川化工流程高频母反应：
            </span>
            {CHEM_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChangeChemInput(p.eq)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  chemInput === p.eq
                    ? 'border-blue-700 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {domain === 'bio' && (
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onChangeBioInput((b) => ({ ...b, mode: 'cross' }))}
              className={`rounded-lg border px-3 py-1.5 font-semibold cursor-pointer ${
                bioInput.mode === 'cross'
                  ? 'border-blue-700 bg-blue-50 text-blue-900'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              配子穷举与非常规比例计算
            </button>
            <button
              type="button"
              onClick={() => onChangeBioInput((b) => ({ ...b, mode: 'bayes' }))}
              className={`rounded-lg border px-3 py-1.5 font-semibold cursor-pointer ${
                bioInput.mode === 'bayes'
                  ? 'border-blue-700 bg-blue-50 text-blue-900'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              系谱携带者条件概率（贝叶斯防踩坑）
            </button>
          </div>

          {bioInput.mode === 'cross' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5 text-xs">
                {BIO_CROSS_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      onChangeBioInput((b) => ({
                        ...b,
                        parent1: p.parent1,
                        parent2: p.parent2,
                        rule: p.rule,
                      }))
                    }
                    className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <label className="font-medium text-slate-600">
                  亲本 1 基因型（如 AaBb 或 AaX^BX^b）
                  <input
                    type="text"
                    value={bioInput.parent1}
                    onChange={(e) =>
                      onChangeBioInput((b) => ({ ...b, parent1: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-xs text-slate-900"
                  />
                </label>
                <label className="font-medium text-slate-600">
                  亲本 2 基因型（如 AaBb 或 AaX^BY）
                  <input
                    type="text"
                    value={bioInput.parent2}
                    onChange={(e) =>
                      onChangeBioInput((b) => ({ ...b, parent2: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-xs text-slate-900"
                  />
                </label>
                <label className="font-medium text-slate-600">
                  致死/基因互作规则
                  <select
                    value={bioInput.rule}
                    onChange={(e) =>
                      onChangeBioInput((b) => ({
                        ...b,
                        rule: e.target.value as BioGeneticsRule,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="standard">标准孟德尔显隐性遗传</option>
                    <option value="AA_lethal">显性纯合胚胎致死（首对基因 AA 死）</option>
                    <option value="aa_lethal">隐性纯合胚胎致死（首对基因 aa 死）</option>
                    <option value="complementary_9_7">双显互补效应（9:7）</option>
                    <option value="epistasis_9_3_4">隐性上位遮盖效应（9:3:4）</option>
                  </select>
                </label>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  onChangeBioInput((b) => ({
                    ...b,
                    bayesScenario: 'normal_parents_sick_child_carrier',
                  }))
                }
                className={`rounded-lg border px-3 py-1.5 font-semibold cursor-pointer ${
                  bioInput.bayesScenario === 'normal_parents_sick_child_carrier'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                常隐“无中生有”正常子代携带率 (2/3)
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeBioInput((b) => ({
                    ...b,
                    bayesScenario: 'x_linked_rec_female_carrier',
                  }))
                }
                className={`rounded-lg border px-3 py-1.5 font-semibold cursor-pointer ${
                  bioInput.bayesScenario === 'x_linked_rec_female_carrier'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                伴 X 隐系谱携带者外孙患病期望 (1/4)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
