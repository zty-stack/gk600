import React from 'react';
import { RealExamItem, SubjectKey } from '../../types/workbench';

export type DrillInquiryMode = 'direct' | 'guided';

const INQUIRY_MODE_STORAGE_KEY = 'gk750_drill_inquiry_mode_v1';

export function readStoredInquiryMode(): DrillInquiryMode {
  try {
    const raw = window.localStorage.getItem(INQUIRY_MODE_STORAGE_KEY);
    return raw === 'guided' ? 'guided' : 'direct';
  } catch {
    return 'direct';
  }
}

export function writeStoredInquiryMode(next: DrillInquiryMode): void {
  try {
    window.localStorage.setItem(INQUIRY_MODE_STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
}

export function buildGuidedStepPrompts(
  subj: SubjectKey,
  qText: string
): { step: string; prompt: string }[] {
  const subMatches = qText.match(/[（(][1-4][）)][^\n]+/g) || [];
  const baseSteps: Record<SubjectKey, { step: string; prompt: string }[]> = {
    phy: [
      { step: '第①问 · 建模受力', prompt: '先确定研究对象与各阶段运动性质（临界速度/加速度/磁场圆心在哪？）。' },
      { step: '第②问 · 原始方程', prompt: '逐条写出原始定律方程（牛二/动能定理/动量守恒/电磁感应），切忌直接写合并结果。' },
      { step: '第③问 · 边界与单位', prompt: '核查刹车时间、矢量正负号及最终物理量单位。' },
    ],
    chem: [
      { step: '第①问 · 核心反应与配平', prompt: '找准氧化剂/还原剂或沉淀/络合反应物，确认反应条件与配平。' },
      { step: '第②问 · 守恒与定量依据', prompt: '结合三大守恒、Ksp 或均摊权重列关系式，标出调 pH/温度控制理由。' },
      { step: '第③问 · 规范化学用语', prompt: '检查离子符号、可逆号、气体/沉淀箭头与实验操作关键词。' },
    ],
    bio: [
      { step: '第①问 · 实验/生理定位', prompt: '明确自变量、因变量或系谱显隐性/染色体位置。' },
      { step: '第②问 · 因果三段式', prompt: '按“处理方式 → 细胞/分子直接变化 → 宏观结果”组织语言，不跳步。' },
      { step: '第③问 · 教材核心术语', prompt: '确保出现关键专业名词（如负反馈、配子比例、对照原则）。' },
    ],
    math: [
      { step: '第①问 · 定义域与几何转化', prompt: '先标出定义域、空集或曲线定义/切点坐标，避免漏掉端点边界。' },
      { step: '第②问 · 核心代数变形', prompt: '求导判单调、联立韦达判 Δ>0，或按参数区间分类讨论。' },
      { step: '第③问 · 结论回代检验', prompt: '检验等号成立条件、增根舍去及最终集合/范围表达。' },
    ],
    chinese: [
      { step: '第①问 · 原文锚点定位', prompt: '先回到题干指定段落/诗句，划出意象词、核心概念或人物动作。' },
      { step: '第②问 · 手法与语境拆解', prompt: '点明具体修辞/表现手法/论证方法，并结合语境分析其作用。' },
      { step: '第③问 · 主旨情感落点', prompt: '分条标号作答，落到人物形象、情感基调或文章中心论点。' },
    ],
    english: [
      { step: '第①问 · 要点与语境锁定', prompt: '先列出题目要求的 2–3 个核心信息要点，或分析空格前后句法成分。' },
      { step: '第②问 · 句型升级与纠错', prompt: '优先使用非谓语、定语从句、无灵主语或地道衔接词组织句链。' },
      { step: '第③问 · 时态主谓核验', prompt: '检查人称、时态呼应、拼写与礼仪格式（称呼/落款）。' },
    ],
  };
  if (subMatches.length >= 2) {
    return subMatches.slice(0, 3).map((line, i) => ({
      step: `拆解第 ${i + 1} 问`,
      prompt: `${line.slice(0, 48)}${line.length > 48 ? '…' : ''} —— ${baseSteps[subj][Math.min(i, 2)]?.prompt ?? ''}`,
    }));
  }
  return baseSteps[subj];
}

const PROVENANCE_STYLE: Record<NonNullable<RealExamItem['provenance']>, string> = {
  official: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  supplement: 'border-blue-200 bg-blue-50 text-blue-800',
  mock: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  template: 'border-slate-200 bg-slate-100 text-slate-700',
  recall: 'border-amber-300 bg-amber-50 text-amber-900',
};

export const ProvenanceBadge: React.FC<{
  provenance: NonNullable<RealExamItem['provenance']>;
  label: string;
}> = ({ provenance, label }) => (
  <span
    className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${PROVENANCE_STYLE[provenance]}`}
  >
    {label}
  </span>
);
