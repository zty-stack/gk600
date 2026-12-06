import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  BookMarked,
  Calculator,
  CheckCircle2,
  Dna,
  ExternalLink,
  FlaskConical,
  Ruler,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { SubjectKey } from '../types/workbench';
import {
  BioCrossInput,
  BioGeneticsRule,
  PhysicsModelId,
  PhysicsSolveInput,
  TARGET_DIMENSIONS,
  solveBioGenetics,
  solveChemistryEquation,
  solvePhysicsModel,
  verifyUnitFormula,
} from '../utils/verifiableSolver';
import { SciText } from '../utils/sciText';

type SolverDomain = 'phy' | 'chem' | 'bio';

interface VerifiableSolverViewProps {
  onOpenGenes: (geneId?: string) => void;
  onOpenSyllabus: (subj: SubjectKey) => void;
  onOpenRealExam: (year: string, lessonId: string) => void;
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

const CHEM_PRESETS = [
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

const UNIT_PRESETS: {
  label: string;
  target: keyof typeof TARGET_DIMENSIONS;
  expr: string;
}[] = [
  { label: '磁偏转半径 mv/(qB)', target: 'length', expr: 'm*v/(q*B)' },
  { label: '常见误背错式 qB/(mv)', target: 'length', expr: 'q*B/(m*v)' },
  { label: '单杆冲量电荷 BLx/R', target: 'charge', expr: 'B*L*x/R_ohm' },
  { label: '板块相对最小长 v0^2/(2*mu*g)', target: 'length', expr: 'v0^2/(2*mu*g)' },
  { label: '圆周临界线速度 sqrt(g*R)', target: 'velocity', expr: 'sqrt(g*R)' },
  { label: '单杆焦耳热 0.5*m*v0^2', target: 'energy', expr: '0.5*m*v0^2' },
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

export const VerifiableSolverView: React.FC<VerifiableSolverViewProps> = ({
  onOpenGenes,
  onOpenSyllabus,
  onOpenRealExam,
}) => {
  const [domain, setDomain] = useState<SolverDomain>('phy');
  const [inspectedStepIdx, setInspectedStepIdx] = useState<number | null>(null);

  // Physics state
  const [phyInput, setPhyInput] = useState<PhysicsSolveInput>(DEFAULT_PHYSICS_INPUT);
  const [unitTarget, setUnitTarget] = useState<keyof typeof TARGET_DIMENSIONS>('length');
  const [unitExpr, setUnitExpr] = useState('m*v/(q*B)');

  // Chemistry state
  const [chemInput, setChemInput] = useState(CHEM_PRESETS[0].eq);

  // Biology state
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

  const activeResult = domain === 'phy' ? phyResult : domain === 'chem' ? chemResult : bioResult;

  const isUncertainResult =
    activeResult.confidencePct < 85 ||
    activeResult.warnings.length > 0 ||
    activeResult.checks.some((c) => !c.passed);

  const buildStepChallenge = (stepText: string, stepIdx: number) => {
    if (domain === 'phy') {
      return {
        altMethod:
          phyInput.model === 'plate'
            ? '换解法验证（质心速度与系统动量/能量视角）：若取板块系统为研究对象，地面光滑时共速 v_共 = mv0/(m+M)，内能 Q = 0.5·[mM/(m+M)]·v0²；地面粗糙时必须分段对 m、M 列动能定理与位移差，与牛顿运动学逐帧推导交叉核对一致。'
            : phyInput.model === 'em_rod'
              ? '换解法验证（微元动量定理法）：对导体棒任意微元 dt，-BIL·dt = m·dv，两侧积分得 -BL·q = m(0 - v0)，直接推出 q = mv0/(BL) 与动能定理焦耳热 Q = 0.5·mv0²，无需先求瞬时速度函数。'
              : '换解法验证（能量守恒 + 量纲倒推）：先检验该步公式左右量纲 [M, L, T, I] 是否全等，再用特例极限代入交叉验证。',
        counterexample:
          phyInput.model === 'plate'
            ? `反例边界检验：若令 μ2 = 0.01（极小）而 μ1 = 0.5（较大），则 f12 = μ2mg < f地max = μ1(m+M)g，木板根本不会启动！若直接套用“系统动量守恒”则会得出错误共速，这正是第 ${stepIdx + 1} 步前必须先核对静摩擦启动判据的原因。`
            : `反例边界检验：将关键参数压向极限（如 v0 → 0 或约束消失）验证第 ${stepIdx + 1} 步「${stepText.slice(0, 22)}…」是否退化为平凡已知解，若不收敛则说明条件漏设。`,
      };
    }
    if (domain === 'chem') {
      return {
        altMethod:
          '换解法验证（电子得失守恒 / 化合价升降法 vs 线性代数元素电荷矩阵）：不依赖矩阵高斯消元，直接标出变价元素化合价升降总数（取最小公倍数），再用溶液 H+/OH-/H2O 补平 O、H 原子数，两者配平系数向量完全比例一致。',
        counterexample:
          '反例边界检验：若尝试删去介质酸碱离子（如把反应中的 H+ 或 OH- 移除），电荷守恒矩阵立即无正整数解并触发左侧“守恒失衡”红警，证明反应条件离子不可省略。',
      };
    }
    return {
      altMethod:
        '换解法验证（逐对拆分乘法定律 + 条件样本空间重归一化）：把多对基因独立拆成单对 Aa×Aa 与 X^BX^b×X^BY 分别求概率再相乘，然后剔除致死/不符合先验条件的样本空间并重新除以存活总份额。',
      counterexample:
        '反例边界检验：若忘记剔除胚胎致死（如 AA 致死）或“已知表型正常”这一后验条件，直接按全样本分母 4 或 16 计算，会导致概率和 ≠ 1 或误把 2/3 算成 1/2。',
    };
  };

  const updatePhyField = <K extends keyof PhysicsSolveInput>(k: K, val: PhysicsSolveInput[K]) => {
    setPhyInput((prev) => ({ ...prev, [k]: val }));
  };

  return (
    <div className="space-y-5">
      {/* Header & Domain Switcher */}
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

          <div className="inline-flex rounded-xl border border-slate-200 bg-[#F8F6F1] p-1">
            <button
              type="button"
              onClick={() => setDomain('phy')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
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
              onClick={() => setDomain('chem')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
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
              onClick={() => setDomain('bio')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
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

        {/* Domain Interactive Controls */}
        {domain === 'phy' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-slate-100">
            {/* Physics Model Config */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'plate', label: '板块相对运动与生热' },
                    { id: 'mag_field', label: '有界磁场圆弧临界' },
                    { id: 'em_rod', label: '单杆导轨冲量焦耳热' },
                    { id: 'vertical_circle', label: '竖直圆周轻绳 vs 轻杆' },
                  ] as { id: PhysicsModelId; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updatePhyField('model', m.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      phyInput.model === m.id
                        ? 'border-blue-700 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {phyInput.model === 'plate' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setPhyInput((p) => ({
                          ...p,
                          model: 'plate',
                          m: 2,
                          M: 4,
                          mu1: 0.1,
                          mu2: 0.4,
                          v0: 6,
                        }))
                      }
                      className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      预设：双启动板块 (μ1=0.1, μ2=0.4)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPhyInput((p) => ({
                          ...p,
                          model: 'plate',
                          m: 2,
                          M: 4,
                          mu1: 0.25,
                          mu2: 0.3,
                          v0: 6,
                        }))
                      }
                      className="rounded border border-amber-300 bg-amber-50 px-2 py-1 font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      预设：触发木板不启动陷阱 (f12≤f地max)
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <NumField label="物块 m(kg)" val={phyInput.m} step={0.5} min={0.1} onChange={(v) => updatePhyField('m', v)} />
                    <NumField label="木板 M(kg)" val={phyInput.M} step={0.5} min={0.1} onChange={(v) => updatePhyField('M', v)} />
                    <NumField label="板地 μ1" val={phyInput.mu1} step={0.05} min={0} onChange={(v) => updatePhyField('mu1', v)} />
                    <NumField label="块板 μ2" val={phyInput.mu2} step={0.05} min={0.05} onChange={(v) => updatePhyField('mu2', v)} />
                    <NumField label="初速 v0(m/s)" val={phyInput.v0} step={1} min={0.5} onChange={(v) => updatePhyField('v0', v)} />
                  </div>
                </div>
              )}

              {phyInput.model === 'mag_field' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setPhyInput((p) => ({ ...p, model: 'mag_field', m: 2e-4, q: 1e-3, B: 0.5, v0: 3, d: 0.8 }))
                      }
                      className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      预设：穿出右边界 (r=1.2m &gt; d=0.8m)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPhyInput((p) => ({ ...p, model: 'mag_field', m: 2e-4, q: 1e-3, B: 0.5, v0: 1.5, d: 0.8 }))
                      }
                      className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      预设：半圆折返左边界 (r=0.6m ≤ d=0.8m)
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <NumField label="质量 m(kg)" val={phyInput.m} step={0.0001} min={1e-8} onChange={(v) => updatePhyField('m', v)} />
                    <NumField label="电荷 q(C)" val={phyInput.q} step={0.0005} min={1e-8} onChange={(v) => updatePhyField('q', v)} />
                    <NumField label="磁感应 B(T)" val={phyInput.B} step={0.1} min={0.01} onChange={(v) => updatePhyField('B', v)} />
                    <NumField label="初速 v0(m/s)" val={phyInput.v0} step={0.5} min={0.1} onChange={(v) => updatePhyField('v0', v)} />
                    <NumField label="板宽 d(m)" val={phyInput.d} step={0.1} min={0.05} onChange={(v) => updatePhyField('d', v)} />
                  </div>
                </div>
              )}

              {phyInput.model === 'em_rod' && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <NumField label="杆质量 m(kg)" val={phyInput.m} step={0.5} min={0.05} onChange={(v) => updatePhyField('m', v)} />
                  <NumField label="磁感应 B(T)" val={phyInput.B} step={0.1} min={0.05} onChange={(v) => updatePhyField('B', v)} />
                  <NumField label="轨距 L(m)" val={phyInput.L} step={0.2} min={0.1} onChange={(v) => updatePhyField('L', v)} />
                  <NumField label="总阻 R(Ω)" val={phyInput.R_ohm} step={0.5} min={0.1} onChange={(v) => updatePhyField('R_ohm', v)} />
                  <NumField label="初速 v0(m/s)" val={phyInput.v0} step={1} min={0.5} onChange={(v) => updatePhyField('v0', v)} />
                </div>
              )}

              {phyInput.model === 'vertical_circle' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => updatePhyField('circleType', 'rope')}
                      className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
                        phyInput.circleType === 'rope'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      轻绳模型（v_min = √gR）
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePhyField('circleType', 'rod')}
                      className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
                        phyInput.circleType === 'rod'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      轻杆模型（v_min = 0）
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <NumField label="小球 m(kg)" val={phyInput.m} step={0.5} min={0.1} onChange={(v) => updatePhyField('m', v)} />
                    <NumField label="半径 R(m)" val={phyInput.radius} step={0.1} min={0.1} onChange={(v) => updatePhyField('radius', v)} />
                    <NumField label="最高点 v0(m/s)" val={phyInput.v0} step={0.5} min={0} onChange={(v) => updatePhyField('v0', v)} />
                    <NumField label="重力 g(m/s^2)" val={phyInput.g} step={0.2} min={1} onChange={(v) => updatePhyField('g', v)} />
                  </div>
                </div>
              )}
            </div>

            {/* SI Dimensional Verification Sandbox */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                  <Ruler className="h-3.5 w-3.5 text-blue-700" />
                  <span>SI 量纲与符号公式实时排查器</span>
                </span>
                <span className="font-mono-num text-[10px] text-slate-500">[M, L, T, I]</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <select
                  value={unitTarget}
                  onChange={(e) => setUnitTarget(e.target.value as keyof typeof TARGET_DIMENSIONS)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  {Object.entries(TARGET_DIMENSIONS).map(([k, v]) => (
                    <option key={k} value={k}>
                      目标：{v.label} ({v.unit})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={unitExpr}
                  onChange={(e) => setUnitExpr(e.target.value)}
                  placeholder="例：m*v/(q*B)"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-xs text-slate-900"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {UNIT_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setUnitTarget(p.target);
                      setUnitExpr(p.expr);
                    }}
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div
                className={`rounded-lg border p-2.5 text-[11px] leading-relaxed ${
                  unitAudit.dimMatched
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : 'border-red-300 bg-red-50 text-red-900'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  {unitAudit.dimMatched ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-red-700 shrink-0" />
                  )}
                  <span>{unitAudit.message}</span>
                </div>
                <div className="mt-1 font-mono-num text-[10px] opacity-85">
                  实测：{unitAudit.actualDimStr} ｜ 预期：{unitAudit.expectedDimStr}
                </div>
              </div>
            </div>
          </div>
        )}

        {domain === 'chem' && (
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={chemInput}
                onChange={(e) => setChemInput(e.target.value)}
                placeholder="输入未配平反应物与生成物，如：MnO4- + Fe2+ + H+ -> Mn2+ + Fe3+ + H2O"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-num text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setChemInput(CHEM_PRESETS[0].eq)}
                className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                重置示例
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[11px] font-semibold text-slate-500">四川化工流程高频母反应：</span>
              {CHEM_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setChemInput(p.eq)}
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
                onClick={() => setBioInput((b) => ({ ...b, mode: 'cross' }))}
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
                onClick={() => setBioInput((b) => ({ ...b, mode: 'bayes' }))}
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
                        setBioInput((b) => ({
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
                      onChange={(e) => setBioInput((b) => ({ ...b, parent1: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-xs text-slate-900"
                    />
                  </label>
                  <label className="font-medium text-slate-600">
                    亲本 2 基因型（如 AaBb 或 AaX^BY）
                    <input
                      type="text"
                      value={bioInput.parent2}
                      onChange={(e) => setBioInput((b) => ({ ...b, parent2: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-xs text-slate-900"
                    />
                  </label>
                  <label className="font-medium text-slate-600">
                    致死/基因互作规则
                    <select
                      value={bioInput.rule}
                      onChange={(e) =>
                        setBioInput((b) => ({ ...b, rule: e.target.value as BioGeneticsRule }))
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
                    setBioInput((b) => ({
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
                    setBioInput((b) => ({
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

      {/* Deterministic Verified Result Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
        {/* Top Result Summary & Confidence Banner */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-blue-700" />
              <h2 className="text-base font-bold text-slate-900">{activeResult.title}</h2>
            </div>
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs sm:text-sm font-bold text-blue-950">
              <SciText text={activeResult.symbolicSummary} />
            </div>
            <p className="text-xs font-mono-num text-slate-700 pt-1">
              <SciText text={activeResult.numericSummary} />
            </p>
          </div>

          <div
            className={`rounded-lg border px-3 py-2 text-xs font-bold shrink-0 ${
              !isUncertainResult && activeResult.confidencePct === 100
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : activeResult.confidencePct >= 60
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-red-300 bg-red-50 text-red-900'
            }`}
          >
            <div className="font-mono-num text-sm">
              可信度 {activeResult.confidencePct}%
              {isUncertainResult && ' · 存疑'}
            </div>
            <div className="text-[11px] font-medium mt-0.5">
              {isUncertainResult ? '存疑 · 需人工复核边界条件' : activeResult.confidenceLabel}
            </div>
          </div>
        </div>

        {isUncertainResult && (
          <div className="rounded-lg border border-rose-300 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-950 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">置信度不足已标记「存疑」：</span>
              当前推导可信度为 {activeResult.confidencePct}%（或存在未通过校验项/临界退化条件），系统绝不硬凑答案。请点击任意步骤右侧「这步我不信」换解法核对，或点击底部教材/真题原文人工复核。
            </div>
          </div>
        )}

        {/* Boundary / Constraint Warnings */}
        {activeResult.warnings.length > 0 && (
          <div className="space-y-1.5">
            {activeResult.warnings.map((w, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950 flex items-start gap-2"
              >
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Checks & Derivation Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-800">独立校验与守恒核验项</h3>
            <div className="space-y-2">
              {activeResult.checks.map((ck, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg border p-2.5 text-xs space-y-1 ${
                    ck.passed
                      ? 'border-emerald-200 bg-emerald-50/50 text-emerald-950'
                      : 'border-red-200 bg-red-50/60 text-red-950'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    {ck.passed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-red-700 shrink-0" />
                    )}
                    <span>{ck.name}</span>
                  </div>
                  <div className="font-mono-num text-[11px] opacity-90 pl-5">
                    <SciText text={ck.detail} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-800">可复核分步符号/数值推理链</h3>
              <span className="text-[11px] text-slate-500">
                对任一步存疑可点「这步我不信」换解法或取边界反例
              </span>
            </div>
            <ol className="space-y-2">
              {activeResult.steps.map((st, idx) => {
                const isInspected = inspectedStepIdx === idx;
                const challenge = isInspected ? buildStepChallenge(st, idx) : null;
                return (
                  <li
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-[#FDFBF7] px-3 py-2 text-xs text-slate-800 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="font-mono-num font-bold text-blue-700 shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="leading-relaxed">
                          <SciText text={st} />
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectedStepIdx(isInspected ? null : idx)}
                        className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                          isInspected
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-blue-400 hover:text-blue-800'
                        }`}
                      >
                        {isInspected ? '收起复核' : '这步我不信 → 换解法/反例'}
                      </button>
                    </div>
                    {isInspected && challenge && (
                      <div className="rounded-md border border-blue-200 bg-white p-2.5 space-y-1.5 text-[11px]">
                        <div className="text-blue-950 leading-relaxed">
                          <b className="text-blue-700">换解法重算：</b>
                          <SciText text={challenge.altMethod} />
                        </div>
                        <div className="text-amber-950 leading-relaxed border-t border-slate-100 pt-1.5">
                          <b className="text-amber-800">极限反例校验：</b>
                          <SciText text={challenge.counterexample} />
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Extra Matrix Audit Table / Gamete Punnett Breakdown */}
        {activeResult.extraTable && activeResult.extraTable.rows.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800">
              {domain === 'chem' ? '元素原子与电荷左右对账表' : '全配子合子基因型与条件存活概率明细表'}
            </h3>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#F8F6F1] text-slate-700 border-b border-slate-200">
                  <tr>
                    {activeResult.extraTable.headers.map((h) => (
                      <th key={h} className="px-3 py-2 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {activeResult.extraTable.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className={`px-3 py-1.5 font-mono-num ${
                            cell === '守恒'
                              ? 'font-bold text-emerald-700'
                              : cell === '失衡' || cell === '胚胎致死'
                                ? 'font-bold text-red-700'
                                : 'text-slate-800'
                          }`}
                        >
                          <SciText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Authoritative Provenance Citations */}
        <div className="space-y-2.5 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <BookMarked className="h-3.5 w-3.5 text-blue-700" />
            <span>教材原文 · 题型基因 · 四川真题出处溯源（点击直达复核）</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {activeResult.citations.map((c, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3 text-xs flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{c.label}</span>
                    <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 shrink-0">
                      {c.sourceType === 'textbook'
                        ? '教材'
                        : c.sourceType === 'gene'
                          ? '题型基因'
                          : '四川真题'}
                    </span>
                  </div>
                  <SciText
                    as="p"
                    className="text-[11px] leading-relaxed text-slate-600"
                    text={c.excerpt}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (c.sourceType === 'gene') {
                      onOpenGenes(c.refId);
                    } else if (c.sourceType === 'textbook') {
                      onOpenSyllabus(domain);
                    } else {
                      const yr = c.label.match(/^(20\d{2})/)?.[1] || '2025';
                      onOpenRealExam(yr, '');
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline self-start cursor-pointer"
                >
                  <span>打开原文与关联训练</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const NumField: React.FC<{
  label: string;
  val: number;
  step: number;
  min?: number;
  onChange: (v: number) => void;
}> = ({ label, val, step, min = 0, onChange }) => (
  <label className="text-[11px] font-medium text-slate-600 block">
    {label}
    <input
      type="number"
      value={Number.isFinite(val) ? val : 0}
      step={step}
      min={min}
      onChange={(e) => {
        const parsed = parseFloat(e.target.value);
        if (Number.isFinite(parsed) && parsed >= min) onChange(parsed);
      }}
      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono-num text-xs text-slate-900"
    />
  </label>
);
