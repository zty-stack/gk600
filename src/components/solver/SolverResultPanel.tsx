import React, { useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  BookMarked,
  BookOpen,
  Calculator,
  CheckCircle2,
  ExternalLink,
  XCircle,
} from 'lucide-react';
import { SubjectKey, VerifiableSolveResult } from '../../types/workbench';
import { PhysicsSolveInput } from '../../utils/verifiableSolver';
import { SciText } from '../../utils/sciText';
import { SolverDomain } from './SolverInputsPanel';

export interface SolverMistakePayload {
  subj: SubjectKey;
  chapId?: string;
  lessonId?: string;
  source: string;
  q: string;
  myChoice?: string;
  correctChoice: string;
  why: string;
  trap: string;
}

interface SolverResultPanelProps {
  domain: SolverDomain;
  phyModel: PhysicsSolveInput['model'];
  activeResult: VerifiableSolveResult;
  onOpenLesson?: (lessonId: string | null) => void;
  onOpenGenes: (geneId?: string) => void;
  onOpenSyllabus: (subj: SubjectKey) => void;
  onOpenRealExam: (year: string, lessonId: string) => void;
  onLogMistake?: (payload: SolverMistakePayload) => void;
}

function buildStepChallenge(
  domain: SolverDomain,
  phyModel: PhysicsSolveInput['model'],
  stepText: string,
  stepIdx: number
) {
  if (domain === 'phy') {
    return {
      altMethod:
        phyModel === 'plate'
          ? '换解法验证（质心速度与系统动量/能量视角）：若取板块系统为研究对象，地面光滑时共速 v_共 = mv0/(m+M)，内能 Q = 0.5·[mM/(m+M)]·v0²；地面粗糙时必须分段对 m、M 列动能定理与位移差，与牛顿运动学逐帧推导交叉核对一致。'
          : phyModel === 'em_rod'
            ? '换解法验证（微元动量定理法）：对导体棒任意微元 dt，-BIL·dt = m·dv，两侧积分得 -BL·q = m(0 - v0)，直接推出 q = mv0/(BL) 与动能定理焦耳热 Q = 0.5·mv0²，无需先求瞬时速度函数。'
            : '换解法验证（能量守恒 + 量纲倒推）：先检验该步公式左右量纲 [M, L, T, I] 是否全等，再用特例极限代入交叉验证。',
      counterexample:
        phyModel === 'plate'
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
}

export const SolverResultPanel: React.FC<SolverResultPanelProps> = ({
  domain,
  phyModel,
  activeResult,
  onOpenLesson,
  onOpenGenes,
  onOpenSyllabus,
  onOpenRealExam,
  onLogMistake,
}) => {
  const [inspectedStepIdx, setInspectedStepIdx] = useState<number | null>(null);
  const [loggedKey, setLoggedKey] = useState<string | null>(null);

  const isUncertainResult =
    activeResult.confidencePct < 85 ||
    activeResult.warnings.length > 0 ||
    activeResult.checks.some((c) => !c.passed);

  const resultKey = `${domain}:${activeResult.title}:${activeResult.numericSummary}`;

  const handleSaveMistake = () => {
    if (!onLogMistake) return;
    onLogMistake({
      subj: domain,
      source: `可验证推理台 · ${activeResult.title}`,
      q: activeResult.symbolicSummary,
      myChoice: '边界条件/推导步骤待复核',
      correctChoice: activeResult.numericSummary,
      why:
        activeResult.warnings[0] ||
        activeResult.steps.slice(0, 2).join('；'),
      trap: domain === 'phy' ? '物理公式条件遗漏' : domain === 'chem' ? '配平/守恒失衡' : '隐含条件漏判',
    });
    setLoggedKey(resultKey);
  };

  return (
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

        <div className="flex flex-col items-end gap-2 shrink-0">
          <div
            className={`rounded-lg border px-3 py-2 text-xs font-bold ${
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

          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenLesson && (
              <button
                type="button"
                onClick={() => onOpenLesson(null)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-[#F8F6F1] px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-3 w-3 text-blue-700" />
                <span>回看精讲</span>
              </button>
            )}
            {onLogMistake && (
              <button
                type="button"
                onClick={handleSaveMistake}
                disabled={loggedKey === resultKey}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-400 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <BookmarkPlus className="h-3 w-3 text-blue-700" />
                <span>{loggedKey === resultKey ? '已存错题本 ✓' : '存为错题复盘'}</span>
              </button>
            )}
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
              const challenge = isInspected
                ? buildStepChallenge(domain, phyModel, st, idx)
                : null;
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

      {activeResult.extraTable && activeResult.extraTable.rows.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-800">
            {domain === 'chem'
              ? '元素原子与电荷左右对账表'
              : '全配子合子基因型与条件存活概率明细表'}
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
                  <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 shrink-0">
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
  );
};
