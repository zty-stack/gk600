import React, { useState } from 'react';
import { BookOpen, Maximize2 } from 'lucide-react';
import { SubjectKey } from '../types/workbench';
import { SciSvgText, SciText } from '../utils/sciText';
import { DiagramLightboxModal } from './diagrams/DiagramShell';
import {
  BioCellDivDiagram,
  BioGeneEngineeringDiagram,
  BioImmuneDiagram,
  BioNeuroHormoneDiagram,
  BioPedigreeAndLinkageDiagram,
  BioPhotoMetabolismDiagram,
  BioTopicDiagram,
} from './diagrams/BioDiagrams';
import { PhyTopicDiagram } from './diagrams/PhyDiagrams';
import { MathTopicDiagram } from './diagrams/MathDiagrams';
import {
  DeepAtomKind,
  TertiaryFormulaNode,
  TextbookPageMapping,
  TopologyVisualPlaceholder,
} from '../data/topology/types';

/**
 * 覆盖六科全部 80 讲的高清矢量教学图解与节点微缩图（离线 PWA 零延迟渲染）
 */

export const LESSON_TO_DIAGRAM_KIND: Record<string, string> = {
  // Physics (18)
  p1: 'vt',
  p2: 'incline',
  p3: 'proj',
  p4: 'energy',
  p5: 'collide',
  p6: 'centripetal',
  phy8: 'efield',
  phy9: 'circuits',
  phy10: 'lorentz',
  phy11: 'emind',
  phy12: 'ac',
  phy13: 'thermo',
  phy14: 'wave',
  phy15: 'atom',
  phy16: 'optics',
  phy17: 'lab_phy',
  phy18: 'sensor',
  phy19: 'relativity',
  phy22: 'critical_mech',
  phy23: 'compound_field',
  phy24: 'exp_opt_thermo_pro',

  // Chemistry (21)
  ch1: 'classify',
  ch2: 'mole',
  c2: 'ionic',
  c1: 'redox',
  ch5: 'metal',
  ch6: 'nonmetal',
  ch7: 'periodic',
  ch15: 'orbital',
  ch16: 'vsepr',
  ch17: 'crystal',
  c3: 'enthalpy',
  c4: 'eq',
  ch10: 'titration',
  ch11: 'electrochem',
  ch12: 'organic_base',
  ch18: 'organicnet',
  ch19: 'polymer',
  ch13: 'chem_lab',
  ch14: 'flow',
  ch20: 'dist_titration',
  ch21: 'crystal_synth',
  ch22: 'bipolar_process_pro',

  // Biology (20)
  bi18: 'microscope',
  bi1: 'biomol',
  b1: 'organelle',
  bi3: 'membrane',
  bi4: 'enzyme',
  b2: 'photocurve',
  bi7: 'celldiv',
  bi8: 'pedigree',
  bi9: 'dna',
  bi10: 'evolution',
  b3: 'loop',
  bi11: 'neuro',
  bi12: 'immune',
  bi13: 'hormone',
  bi14: 'ecology',
  bi15: 'biotech',
  bi17: 'celleng',
  bi16: 'bio_lab',
  bi19: 'linkage_pedigree',
  bi20: 'pcr_mutagenesis',
  bi21: 'metabolic_eco_pro',

  // Math (12)
  ma1: 'setlogic',
  ma2: 'func',
  ma4: 'trig',
  ma5: 'vector',
  ma7: 'solid3d',
  ma6: 'sequence',
  ma9: 'normal',
  ma10: 'counting',
  ma8: 'conic',
  ma3: 'deriv',
  ma11: 'deriv_homomorph',
  ma12: 'conic_new19',
  ma13: 'geo_comb_pro',

  // Chinese (9)
  cn1: 'cn_info',
  cn2: 'cn_lit',
  cn3: 'cn_wenyan',
  cn4: 'cn_poem',
  cn5: 'cn_quote',
  cn6: 'cn_lang',
  cn7: 'cn_essay',
  cn8: 'cn_narrative',
  cn9: 'cn_dialectic',
  cn10: 'cn_classics_logic',

  // English (10)
  en1: 'en_vocab',
  en2: 'en_read',
  en3: 'en_gap7',
  en4: 'en_cloze',
  en5: 'en_grammar',
  en6: 'en_letter',
  en7: 'en_story',
  en8: 'en_listen',
  en9: 'en_academic',
  en10: 'en_continuation_pro',
  en11: 'en_listening_payoff',
};

const SUBJ_ACCENT: Record<SubjectKey, string> = {
  chinese: '#b45309',
  math: '#1d4ed8',
  english: '#6d28d9',
  phy: '#0e7490',
  chem: '#c2410c',
  bio: '#15803d',
};

const SUBJ_SOFT: Record<SubjectKey, string> = {
  chinese: '#fef3c7',
  math: '#dbeafe',
  english: '#ede9fe',
  phy: '#cffafe',
  chem: '#ffedd5',
  bio: '#dcfce7',
};

/**
 * 纯 SVG 内部微缩图形元素（可直接嵌入 D3 SVG 节点 <g> 内，也可用于 HTML 卡片缩略图）
 * 坐标系：0..28 x 0..24
 */
export const DiagramInnerPaths: React.FC<{
  kind: string;
  subject: SubjectKey;
}> = React.memo(({ kind, subject }) => {
  const ink = SUBJ_ACCENT[subject] || '#1d4ed8';
  const soft = SUBJ_SOFT[subject] || '#eff6ff';

  switch (kind) {
    case 'vt':
      return (
        <g>
          <path d="M3,20 L3,4 M3,20 L25,20" stroke="#64748b" strokeWidth="1.2" />
          <polygon points="4,19 4,9 18,15 18,19" fill={soft} stroke={ink} strokeWidth="1.2" />
          <line x1="4" y1="9" x2="22" y2="17" stroke={ink} strokeWidth="1.5" />
        </g>
      );
    case 'incline':
      return (
        <g>
          <polygon points="3,20 24,20 24,7" fill={soft} stroke={ink} strokeWidth="1.3" />
          <rect x="11" y="9" width="6" height="5" transform="rotate(-31 14 11)" fill="#ffffff" stroke={ink} strokeWidth="1.2" />
          <line x1="14" y1="11" x2="14" y2="19" stroke="#dc2626" strokeWidth="1.2" />
        </g>
      );
    case 'proj':
      return (
        <g>
          <line x1="3" y1="6" x2="8" y2="6" stroke={ink} strokeWidth="1.4" />
          <path d="M5,6 Q16,6 23,20" fill="none" stroke={ink} strokeWidth="1.6" />
          <circle cx="5" cy="6" r="2" fill={ink} />
          <line x1="3" y1="20" x2="25" y2="20" stroke="#64748b" strokeWidth="1" />
        </g>
      );
    case 'energy':
      return (
        <g>
          <rect x="4" y="6" width="5" height="14" rx="1" fill={ink} fillOpacity="0.85" />
          <rect x="12" y="10" width="5" height="10" rx="1" fill="#059669" />
          <rect x="20" y="13" width="5" height="7" rx="1" fill="#d97706" />
          <line x1="2" y1="20" x2="26" y2="20" stroke="#64748b" strokeWidth="1.1" />
        </g>
      );
    case 'collide':
      return (
        <g>
          <circle cx="9" cy="12" r="4.5" fill={soft} stroke={ink} strokeWidth="1.4" />
          <circle cx="19" cy="12" r="4.5" fill="#fee2e2" stroke="#dc2626" strokeWidth="1.4" />
          <path d="M3,12 L6,12 M22,12 L25,12" stroke={ink} strokeWidth="1.3" />
        </g>
      );
    case 'centripetal':
      return (
        <g>
          <ellipse cx="14" cy="12" rx="10" ry="7" fill="none" stroke={ink} strokeWidth="1.3" strokeDasharray="2.5 1.5" />
          <circle cx="14" cy="12" r="2.6" fill="#d97706" />
          <circle cx="22" cy="8" r="2" fill={ink} />
        </g>
      );
    case 'efield':
      return (
        <g>
          <circle cx="14" cy="12" r="2.5" fill="#dc2626" />
          <circle cx="14" cy="12" r="6.5" fill="none" stroke={ink} strokeWidth="1" strokeDasharray="2 2" />
          <path d="M14,3 L14,7 M14,17 L14,21 M4,12 L9,12 M19,12 L24,12" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case 'circuits':
      return (
        <g>
          <rect x="5" y="5" width="18" height="14" rx="1.5" fill="none" stroke={ink} strokeWidth="1.3" />
          <rect x="10" y="3" width="8" height="4" fill={soft} stroke={ink} strokeWidth="1.1" />
          <circle cx="14" cy="19" r="3.2" fill="#ffffff" stroke="#dc2626" strokeWidth="1.2" />
        </g>
      );
    case 'lorentz':
      return (
        <g>
          <circle cx="15" cy="12" r="7" fill="none" stroke={ink} strokeWidth="1.5" />
          <line x1="3" y1="19" x2="15" y2="19" stroke="#d97706" strokeWidth="1.4" />
          <text x="15" y="14.5" textAnchor="middle" fontSize="8" fill={ink} fontWeight="700">×</text>
        </g>
      );
    case 'emind':
      return (
        <g>
          <path d="M5,6 L23,6 L23,18 L5,18" fill="none" stroke={ink} strokeWidth="1.3" />
          <line x1="14" y1="4" x2="14" y2="20" stroke="#dc2626" strokeWidth="2" />
          <path d="M16,12 L21,12" stroke="#059669" strokeWidth="1.4" />
        </g>
      );
    case 'ac':
      return (
        <g>
          <path d="M3,12 Q6.5,4 10,12 T17,12 T24,12" fill="none" stroke={ink} strokeWidth="1.6" />
          <line x1="2" y1="12" x2="26" y2="12" stroke="#94a3b8" strokeWidth="0.9" />
        </g>
      );
    case 'thermo':
      return (
        <g>
          <rect x="5" y="5" width="16" height="14" rx="1.5" fill={soft} stroke={ink} strokeWidth="1.2" />
          <line x1="15" y1="5" x2="15" y2="19" stroke="#0f172a" strokeWidth="2" />
          <circle cx="9" cy="10" r="1.3" fill={ink} />
          <circle cx="11" cy="15" r="1.3" fill={ink} />
        </g>
      );
    case 'wave':
      return (
        <g>
          <path d="M3,14 Q7,5 11,14 T19,14 T25,14" fill="none" stroke={ink} strokeWidth="1.6" />
          <circle cx="7" cy="9" r="1.6" fill="#dc2626" />
          <circle cx="15" cy="19" r="1.6" fill="#059669" />
        </g>
      );
    case 'atom':
      return (
        <g>
          <circle cx="14" cy="12" r="2.2" fill="#dc2626" />
          <circle cx="14" cy="12" r="5.5" fill="none" stroke={ink} strokeWidth="1.1" />
          <circle cx="14" cy="12" r="9" fill="none" stroke={ink} strokeWidth="1" strokeDasharray="2 1.5" />
          <circle cx="23" cy="12" r="1.4" fill="#d97706" />
        </g>
      );
    case 'optics':
      return (
        <g>
          <polygon points="14,4 7,19 21,19" fill={soft} stroke={ink} strokeWidth="1.3" />
          <line x1="3" y1="11" x2="11" y2="11" stroke="#dc2626" strokeWidth="1.4" />
          <line x1="17" y1="12" x2="25" y2="16" stroke="#2563eb" strokeWidth="1.4" />
        </g>
      );
    case 'lab_phy':
    case 'chem_lab':
    case 'bio_lab':
      return (
        <g>
          <path d="M11,4 L17,4 L16,10 L21,19 L7,19 L12,10 Z" fill={soft} stroke={ink} strokeWidth="1.3" />
          <line x1="9" y1="15" x2="19" y2="15" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case 'sensor':
    case 'relativity':
      return (
        <g>
          <circle cx="14" cy="12" r="7.5" fill={soft} stroke={ink} strokeWidth="1.3" />
          <path d="M14,7 L14,12 L18,14" fill="none" stroke="#dc2626" strokeWidth="1.4" />
        </g>
      );
    case 'redox':
    case 'electrochem':
      return (
        <g>
          <rect x="4" y="8" width="7" height="12" rx="1" fill={soft} stroke={ink} strokeWidth="1.2" />
          <rect x="17" y="8" width="7" height="12" rx="1" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.2" />
          <path d="M7.5,8 Q14,2 20.5,8" fill="none" stroke="#dc2626" strokeWidth="1.3" />
        </g>
      );
    case 'eq':
    case 'titration':
    case 'enthalpy':
      return (
        <g>
          <path d="M3,20 L3,4 M3,20 L25,20" stroke="#64748b" strokeWidth="1.1" />
          <path d="M4,6 Q11,16 24,14" fill="none" stroke={ink} strokeWidth="1.5" />
          <path d="M4,18 Q11,12 24,14" fill="none" stroke="#059669" strokeWidth="1.5" />
        </g>
      );
    case 'vsepr':
    case 'crystal':
    case 'orbital':
      return (
        <g>
          <polygon points="14,4 5,18 23,18" fill={soft} stroke={ink} strokeWidth="1.3" />
          <line x1="14" y1="4" x2="14" y2="14" stroke={ink} strokeWidth="1.1" />
          <circle cx="14" cy="14" r="2" fill="#dc2626" />
        </g>
      );
    case 'organicnet':
    case 'organic_base':
    case 'polymer':
      return (
        <g>
          <polygon points="14,4 21,8 21,16 14,20 7,16 7,8" fill={soft} stroke={ink} strokeWidth="1.4" />
          <circle cx="14" cy="12" r="3.5" fill="none" stroke={ink} strokeWidth="1.1" />
        </g>
      );
    case 'flow':
    case 'classify':
    case 'mole':
    case 'ionic':
    case 'metal':
    case 'nonmetal':
    case 'periodic':
      return (
        <g>
          <rect x="3" y="5" width="8" height="6" rx="1" fill={soft} stroke={ink} strokeWidth="1.1" />
          <rect x="17" y="5" width="8" height="6" rx="1" fill={soft} stroke={ink} strokeWidth="1.1" />
          <rect x="10" y="14" width="8" height="6" rx="1" fill="#ffffff" stroke={ink} strokeWidth="1.1" />
          <path d="M11,8 L17,8 M14,11 L14,14" stroke={ink} strokeWidth="1.1" />
        </g>
      );
    case 'photocurve':
    case 'enzyme':
    case 'celldiv':
      return (
        <g>
          <path d="M3,20 L3,4 M3,20 L25,20" stroke="#64748b" strokeWidth="1.1" />
          <path d="M4,18 Q10,6 23,6" fill="none" stroke={ink} strokeWidth="1.6" />
          <circle cx="9" cy="12" r="2" fill="#d97706" />
        </g>
      );
    case 'pedigree':
      return (
        <g>
          <rect x="6" y="4" width="5" height="5" fill="#ffffff" stroke={ink} strokeWidth="1.2" />
          <circle cx="19" cy="6.5" r="2.6" fill={ink} />
          <path d="M11,6.5 L16.4,6.5 M14,6.5 L14,13 M9,13 L19,13 M9,13 L9,16 M19,13 L19,16" stroke={ink} strokeWidth="1.1" />
          <circle cx="9" cy="18" r="2.3" fill={soft} stroke={ink} strokeWidth="1.1" />
          <rect x="16.5" y="16" width="5" height="4.5" fill={ink} />
        </g>
      );
    case 'neuro':
    case 'loop':
    case 'immune':
    case 'hormone':
      return (
        <g>
          <polyline points="2,16 8,16 12,4 16,20 20,16 26,16" fill="none" stroke={ink} strokeWidth="1.6" />
        </g>
      );
    case 'dna':
    case 'evolution':
    case 'biotech':
    case 'celleng':
    case 'microscope':
    case 'biomol':
    case 'organelle':
    case 'membrane':
    case 'ecology':
      return (
        <g>
          <path d="M7,4 C18,8 10,16 21,20 M21,4 C10,8 18,16 7,20" fill="none" stroke={ink} strokeWidth="1.4" />
          <line x1="9" y1="8" x2="19" y2="8" stroke="#d97706" strokeWidth="1.1" />
          <line x1="9" y1="16" x2="19" y2="16" stroke="#059669" strokeWidth="1.1" />
        </g>
      );
    case 'deriv':
    case 'func':
      return (
        <g>
          <path d="M4,18 Q10,3 15,12 T24,6" fill="none" stroke={ink} strokeWidth="1.6" />
          <line x1="6" y1="8" x2="16" y2="8" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="2 1" />
          <circle cx="10.5" cy="8" r="1.8" fill="#dc2626" />
        </g>
      );
    case 'conic':
      return (
        <g>
          <ellipse cx="14" cy="12" rx="10" ry="6.5" fill={soft} stroke={ink} strokeWidth="1.4" />
          <circle cx="9" cy="12" r="1.6" fill="#dc2626" />
          <circle cx="19" cy="12" r="1.6" fill="#dc2626" />
        </g>
      );
    case 'normal':
      return (
        <g>
          <path d="M3,19 Q8,18 11,10 Q14,4 17,10 Q20,18 25,19" fill={soft} stroke={ink} strokeWidth="1.5" />
          <line x1="14" y1="5" x2="14" y2="19" stroke="#d97706" strokeWidth="1.1" strokeDasharray="2 1" />
        </g>
      );
    case 'trig':
      return (
        <g>
          <path d="M3,12 Q8,3 14,12 T25,12" fill="none" stroke={ink} strokeWidth="1.6" />
          <line x1="2" y1="12" x2="26" y2="12" stroke="#94a3b8" strokeWidth="1" />
        </g>
      );
    case 'setlogic':
    case 'vector':
    case 'solid3d':
    case 'sequence':
    case 'counting':
      return (
        <g>
          <circle cx="11" cy="12" r="6" fill={soft} fillOpacity="0.8" stroke={ink} strokeWidth="1.3" />
          <circle cx="17" cy="12" r="6" fill="#fee2e2" fillOpacity="0.5" stroke="#dc2626" strokeWidth="1.2" />
        </g>
      );
    case 'cn_info':
    case 'cn_lit':
    case 'cn_wenyan':
    case 'cn_poem':
    case 'cn_quote':
    case 'cn_lang':
    case 'cn_essay':
    case 'cn_narrative':
    case 'cn_dialectic':
    case 'cn_classics_logic':
      return (
        <g>
          <rect x="4" y="4" width="20" height="16" rx="2" fill={soft} stroke={ink} strokeWidth="1.3" />
          <line x1="8" y1="9" x2="20" y2="9" stroke={ink} strokeWidth="1.4" />
          <line x1="8" y1="13" x2="18" y2="13" stroke={ink} strokeWidth="1.1" />
          <line x1="8" y1="16.5" x2="15" y2="16.5" stroke="#dc2626" strokeWidth="1.1" />
        </g>
      );
    case 'critical_mech':
    case 'compound_field':
    case 'exp_opt_thermo_pro':
      return (
        <g>
          <rect x="3" y="15" width="22" height="4" rx="1" fill={soft} stroke={ink} strokeWidth="1.2" />
          <rect x="7" y="9" width="7" height="5" rx="0.8" fill="#ffffff" stroke="#dc2626" strokeWidth="1.2" />
          <path d="M16,11.5 L24,11.5 M21,9 L24,11.5 L21,14" fill="none" stroke={ink} strokeWidth="1.3" />
        </g>
      );
    case 'dist_titration':
    case 'crystal_synth':
    case 'bipolar_process_pro':
      return (
        <g>
          <path d="M3,19 L25,19 M4,5 Q12,15 24,17 M4,17 Q14,8 24,6" fill="none" stroke={ink} strokeWidth="1.3" />
          <circle cx="13.5" cy="12" r="2.1" fill="#dc2626" />
        </g>
      );
    case 'linkage_pedigree':
    case 'pcr_mutagenesis':
    case 'metabolic_eco_pro':
      return (
        <g>
          <line x1="7" y1="4" x2="7" y2="20" stroke={ink} strokeWidth="2.2" />
          <line x1="21" y1="4" x2="21" y2="20" stroke="#059669" strokeWidth="2.2" />
          <path d="M7,9 L21,14 M21,9 L7,14" stroke="#dc2626" strokeWidth="1.2" />
        </g>
      );
    case 'deriv_homomorph':
    case 'conic_new19':
    case 'geo_comb_pro':
      return (
        <g>
          <ellipse cx="14" cy="12" rx="9.5" ry="6" fill={soft} stroke={ink} strokeWidth="1.3" />
          <path d="M5,16 L23,7" stroke="#dc2626" strokeWidth="1.3" />
          <circle cx="8" cy="14.5" r="1.7" fill="#dc2626" />
          <circle cx="20" cy="8.5" r="1.7" fill="#dc2626" />
        </g>
      );
    case 'en_vocab':
    case 'en_read':
    case 'en_gap7':
    case 'en_cloze':
    case 'en_grammar':
    case 'en_letter':
    case 'en_story':
    case 'en_listen':
    case 'en_academic':
    case 'en_continuation_pro':
    case 'en_listening_payoff':
      return (
        <g>
          <rect x="4" y="4" width="20" height="16" rx="2" fill={soft} stroke={ink} strokeWidth="1.3" />
          <path d="M7,10 L11,10 M13,10 L21,10 M7,14.5 L19,14.5" stroke={ink} strokeWidth="1.3" />
          <circle cx="20" cy="7" r="1.6" fill="#059669" />
        </g>
      );
    default:
      return (
        <g>
          <rect x="4" y="4" width="20" height="16" rx="2.5" fill={soft} stroke={ink} strokeWidth="1.3" />
          <path d="M8,15 L12,9 L16,13 L20,7" fill="none" stroke={ink} strokeWidth="1.5" />
        </g>
      );
  }
});

/**
 * HTML 卡片左侧微缩图解组件（在课程目录、因果链列表、连线端点中显示）
 */
export const LessonDiagramThumb: React.FC<{
  lessonId: string;
  subject: SubjectKey;
  size?: 'sm' | 'md';
}> = ({ lessonId, subject, size = 'sm' }) => {
  const kind = LESSON_TO_DIAGRAM_KIND[lessonId] || 'default';
  const dim = size === 'md' ? 'h-9 w-11' : 'h-7 w-8';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white ${dim} overflow-hidden`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 28 24" className="h-full w-full p-0.5">
        <DiagramInnerPaths kind={kind} subject={subject} />
      </svg>
    </span>
  );
};

/**
 * 全 80 讲缺失的 49 讲高清教学矢量图（直接补齐语文、英语、数学及物化生剩余讲次）
 */
export const ExtendedDiagramSvg: React.FC<{ kind: string }> = ({ kind }) => {
  switch (kind) {
    // 物理补充与750进阶 (全转接高清矢量交互组件)
    case 'vt':
    case 'proj':
    case 'incline':
    case 'energy':
    case 'collide':
    case 'centripetal':
    case 'efield':
    case 'circuits':
    case 'lorentz':
    case 'emind':
    case 'ac':
    case 'wave':
    case 'optics':
    case 'thermo':
    case 'atom':
    case 'lab_phy':
    case 'sensor':
    case 'relativity':
    case 'critical_mech':
    case 'compound_field':
    case 'exp_opt_thermo_pro':
      return <PhyTopicDiagram kind={kind} />;

    // 化学补充 (11)
    case 'classify':
    case 'mole':
    case 'ionic':
    case 'metal':
    case 'nonmetal':
    case 'periodic':
    case 'orbital':
    case 'enthalpy':
    case 'organic_base':
    case 'polymer':
    case 'chem_lab':
      return (
        <DiagramFrame>
          <svg viewBox="0 0 440 118" className="w-full max-w-[500px]">
            <rect x="18" y="18" width="404" height="82" rx="8" fill="#ffffff" stroke="#c2410c" strokeWidth="1.3" />
            <text x="34" y="42" fill="#c2410c" fontSize="12" fontWeight="700">
              <SciSvgText
                text={
                  kind === 'mole'
                    ? '物质的量核心枢纽：m/M = n = V/Vm = c·V = N/NA'
                    : kind === 'ionic'
                    ? '离子共存 & 反应顺序：先酸碱中和，再强氧化先与强还原反应'
                    : kind === 'periodic'
                    ? '位-构-性三角推演：金属性/非金属性 · 半径 · 第一电离能反常'
                    : kind === 'orbital'
                    ? '基态电子排布三原则：能量最低 + 泡利 + 洪特（Cr 3d⁵4s¹ / Cu 3d¹⁰4s¹）'
                    : kind === 'enthalpy'
                    ? '盖斯定律与活化能：ΔH = E正 − E逆 = 反应物总键能 − 生成物总键能'
                    : kind === 'metal'
                    ? 'Na / Al / Fe / Cu 四大金属价态转化与两性 Al(OH)₃ 图像'
                    : kind === 'nonmetal'
                    ? 'Cl / S / N 价态-类别二维图：歧化归中 + 浓稀酸氧化性差异'
                    : kind === 'classify'
                    ? '电解质/胶体丁达尔效应/酸性碱性氧化物定义精准辨析'
                    : kind === 'organic_base'
                    ? '甲烷/乙烯/苯/乙醇/乙酸空间共面判断与同分异构体等效氢数法'
                    : kind === 'polymer'
                    ? '加聚（打开双键）vs 缩聚（脱小分子）逆推单体断键法'
                    : '除杂防倒吸气密性检查 · 仪器选型（滴定管/容量瓶/分液漏斗）'
                }
              />
            </text>
            <text x="34" y="65" fill="#334155" fontSize="11">
              • 紧扣人教版教材实验原理与四川卷选择题“正误判断高频踩分句”
            </text>
            <text x="34" y="85" fill="#0e7490" fontSize="11" fontWeight="600">
              • 建议同步点开下方知识分支与原子考点节点，逐条排查盲区
            </text>
          </svg>
        </DiagramFrame>
      );

    // 生物核心与 750 进阶 (全转接复杂高清交互大图)
    case 'photocurve':
      return <BioPhotoMetabolismDiagram initialTab="curve" />;
    case 'metabolic_eco_pro':
      return <BioPhotoMetabolismDiagram initialTab="chloroplast" />;
    case 'pedigree':
      return <BioPedigreeAndLinkageDiagram initialTab="pedigree" />;
    case 'linkage_pedigree':
      return <BioPedigreeAndLinkageDiagram initialTab="linkage" />;
    case 'neuro':
      return <BioNeuroHormoneDiagram initialTab="potential" />;
    case 'loop':
      return <BioNeuroHormoneDiagram initialTab="synapse" />;
    case 'hormone':
      return <BioNeuroHormoneDiagram initialTab="axis" />;
    case 'immune':
      return <BioImmuneDiagram />;
    case 'biotech':
      return <BioGeneEngineeringDiagram initialTab="ligation" />;
    case 'pcr_mutagenesis':
      return <BioGeneEngineeringDiagram initialTab="pcr" />;
    case 'celldiv':
      return <BioCellDivDiagram />;
    case 'microscope':
    case 'biomol':
    case 'organelle':
    case 'membrane':
    case 'enzyme':
    case 'dna':
    case 'evolution':
    case 'ecology':
    case 'celleng':
    case 'bio_lab':
      return <BioTopicDiagram kind={kind} />;

    // 数学核心与 750 进阶
    case 'trig':
    case 'deriv':
    case 'conic':
    case 'normal':
    case 'setlogic':
    case 'func':
    case 'vector':
    case 'solid3d':
    case 'sequence':
    case 'counting':
    case 'deriv_homomorph':
    case 'conic_new19':
    case 'geo_comb_pro':
      return <MathTopicDiagram kind={kind} />;

    // 语文 (7)
    case 'cn_info':
    case 'cn_lit':
    case 'cn_wenyan':
    case 'cn_poem':
    case 'cn_quote':
    case 'cn_lang':
    case 'cn_essay':
      return (
        <DiagramFrame>
          <svg viewBox="0 0 440 118" className="w-full max-w-[500px]">
            <rect x="18" y="16" width="404" height="86" rx="8" fill="#ffffff" stroke="#b45309" strokeWidth="1.3" />
            <text x="34" y="40" fill="#b45309" fontSize="12" fontWeight="700">
              {kind === 'cn_info' && '信息类文本阅读：观点→论据→论证方法（比对偷换概念/强加因果）'}
              {kind === 'cn_lit' && '文学类散文小说：环境 + 人物 + 情节 + 主旨“四维采分网格”'}
              {kind === 'cn_wenyan' && '文言文断句翻译：主谓宾切分 + 实词语境推断 + 采分字逐字落实'}
              {kind === 'cn_poem' && '古代诗歌鉴赏：意象意境 + 修辞表现手法 + 知人论世情感锚点'}
              {kind === 'cn_quote' && '名篇名句情境默写：审准语境提示词 + 零错别字易混字攻克'}
              {kind === 'cn_lang' && '语言文字运用：语病六大类 + 语句补写承前启后 + 成语语境褒贬'}
              {kind === 'cn_essay' && '二元思辨作文：精准破题立意 + 递进式分论点骨架 + 鲜活素材论证'}
            </text>
            <text x="34" y="64" fill="#334155" fontSize="11">
              • 统编版教材单元导语与新课标 II 卷真题评分细则逐条映射
            </text>
            <text x="34" y="84" fill="#1d4ed8" fontSize="11" fontWeight="600">
              • 点开拓扑子分支，可查看每道题型的规范踩分答题模板
            </text>
          </svg>
        </DiagramFrame>
      );

    // 英语 (8)
    case 'en_vocab':
    case 'en_read':
    case 'en_gap7':
    case 'en_cloze':
    case 'en_grammar':
    case 'en_letter':
    case 'en_story':
    case 'en_listen':
      return (
        <DiagramFrame>
          <svg viewBox="0 0 440 118" className="w-full max-w-[500px]">
            <rect x="18" y="16" width="404" height="86" rx="8" fill="#ffffff" stroke="#6d28d9" strokeWidth="1.3" />
            <text x="34" y="40" fill="#6d28d9" fontSize="12" fontWeight="700">
              {kind === 'en_vocab' && '3500 核心词工程：高频动词优先 + 熟词生义语境突破'}
              {kind === 'en_read' && '阅读理解 ABCD：题干定位 → 同义替换 → 排除绝对化/偷换概念'}
              {kind === 'en_gap7' && '七选五语篇衔接：段首主旨 + 词汇复现 + 指代逻辑链'}
              {kind === 'en_cloze' && '完形填空三遍法：抓首句基调 → 找上下文复现与转折 → 核查搭配'}
              {kind === 'en_grammar' && '语法填空双分支：有提示词（词性/非谓语/时态）vs 无提示词（介冠连代）'}
              {kind === 'en_letter' && '应用文三段式：写作目的 → 2-3个要点覆盖 → 期待回复（零拼写失误）'}
              {kind === 'en_story' && '读后续写双线闭环：动作细节 + 心理描写 + 末段正能量升华'}
              {kind === 'en_listen' && '高考听力 30 分：试音预读圈疑问词 + 抓转折词 but/actually 锁定同义替换'}
            </text>
            <text x="34" y="64" fill="#334155" fontSize="11">
              • 对标外研版教材与全国新课标 II 卷 150 分题型限时得分策略
            </text>
            <text x="34" y="84" fill="#059669" fontSize="11" fontWeight="600">
              • 点击下方细分考点分支，按解题步骤逐点打卡过关
            </text>
          </svg>
        </DiagramFrame>
      );

    // 750 压轴进阶扩展图解：化/语/英保留摘要，理/生/数已在上方路由高清交互图
    case 'dist_titration':
    case 'crystal_synth':
    case 'bipolar_process_pro':
    case 'cn_narrative':
    case 'cn_dialectic':
    case 'cn_classics_logic':
    case 'en_academic':
    case 'en_continuation_pro':
    case 'en_listening_payoff': {
      const accentColor =
        kind === 'dist_titration' || kind === 'crystal_synth' || kind === 'bipolar_process_pro'
          ? '#c2410c'
          : kind === 'cn_narrative' || kind === 'cn_dialectic' || kind === 'cn_classics_logic'
          ? '#b45309'
          : '#6d28d9';
      const line1 =
        kind === 'dist_titration'
          ? '750进阶·δ-pH 与竞争平衡：交叉点直读 pKa，双指示剂 V₁ < V₂ 锁定混合碱'
          : kind === 'crystal_synth'
          ? '750进阶·晶胞 1/8 坐标 {¼,¾} 与酚/胺成醚酰胺保护合成链'
          : kind === 'bipolar_process_pro'
          ? '750进阶·双极膜 1 mol e⁻ 拆 1 mol H₂O + 流程双边界 pH 控域与 Πₘⁿ'
          : kind === 'cn_narrative'
          ? '750进阶·有限/全知叙事视角张力 + 信息迁移“理论术语⇄案例细节”绑定'
          : kind === 'cn_dialectic'
          ? '750进阶·55+ 一类文“概念界定 + 诚然…然而…让步深化” + 语用整散句'
          : kind === 'cn_classics_logic'
          ? '750进阶·信息四大篡改排雷 + 古诗正反用典 + 《乡土中国》《论语》跨域融通'
          : kind === 'en_academic'
          ? '750进阶·C/D 篇括号剥壳抓 SVO 主干 + cautious/objective 态度 + 熟词生义'
          : kind === 'en_continuation_pro'
          ? '750进阶·读后续写 23+ 五感微动作独立主格 + 强调句 that 与垂悬分词扫雷'
          : '750进阶·听力 30/30 同义重构 + 七选五过渡桥 + 续写伏笔闭环与倒装虚拟';
      const line2 =
        kind === 'dist_titration' || kind === 'crystal_synth' || kind === 'bipolar_process_pro'
          ? '• 压轴规范：多反应 Kp 用平衡瞬时总 n_总；流程上限代主金属真实浓度；双极膜Δm扣气固'
          : '• 高分升档线：严查时态/模态/因果篡改、古诗用典双层对照、续写回扣首段物象伏笔';
      return (
        <DiagramFrame>
          <svg viewBox="0 0 460 116" className="w-full max-w-[520px]">
            <rect x="16" y="14" width="428" height="88" rx="8" fill="#ffffff" stroke={accentColor} strokeWidth="1.4" />
            <text x="30" y="38" fill={accentColor} fontSize="11.5" fontWeight="700">
              <SciSvgText text={line1} />
            </text>
            <text x="30" y="62" fill="#334155" fontSize="10.5">
              <SciSvgText text={line2} />
            </text>
            <text x="30" y="84" fill="#0f172a" fontSize="10.5" fontWeight="600">
              • 对标总计划 750 分满分突破模块 · 点开下方原子分支逐点打通压轴最后 150 分
            </text>
          </svg>
        </DiagramFrame>
      );
    }

    default:
      return null;
  }
};

const DiagramFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">{children}</div>
);

export const ATOM_KIND_META: Record<
  DeepAtomKind,
  { short: string; label: string; bg: string; text: string; border: string }
> = {
  formula: { short: '式', label: '应用公式点', bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
  trap: { short: '坑', label: '高频雷区', bg: 'bg-red-50', text: 'text-red-800', border: 'border-red-200' },
  lab: { short: '验', label: '实验操作', bg: 'bg-cyan-50', text: 'text-cyan-800', border: 'border-cyan-200' },
  criterion: { short: '判', label: '判定准则', bg: 'bg-violet-50', text: 'text-violet-800', border: 'border-violet-200' },
  derivation: { short: '推', label: '推导步骤', bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200' },
  template: { short: '模', label: '踩分模板', bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  model: { short: '型', label: '命题模型', bg: 'bg-indigo-50', text: 'text-indigo-800', border: 'border-indigo-200' },
  point: { short: '点', label: '教材考点', bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200' },
};

/**
 * 紧凑型微缩视觉图谱占位徽章（用于树形列表右侧或叶卡片顶部）
 */
export const MicroSlotBadge: React.FC<{
  visual: TopologyVisualPlaceholder;
  subject: SubjectKey;
}> = ({ visual, subject }) => (
  <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-700 shrink-0">
    <svg viewBox="0 0 28 24" className="h-3.5 w-4 shrink-0" aria-hidden="true">
      <DiagramInnerPaths kind={visual.diagramKind} subject={subject} />
    </svg>
    <span className="truncate max-w-[110px]"><SciText text={visual.slotTag} bold={false} /></span>
  </span>
);

/**
 * 三级应用公式点（叶子节点）的完整视觉占位符 + 公式卡 + 教材页码映射卡片
 */
export const LeafVisualPlaceholderCard: React.FC<{
  leaf: TertiaryFormulaNode;
  masteryVal?: 0 | 1 | 2;
  onToggleMastery?: () => void;
  compact?: boolean;
}> = ({ leaf, masteryVal = 0, onToggleMastery, compact = false }) => {
  const [previewOpen, setPreviewOpen] = useState(false);
  const kindMeta = ATOM_KIND_META[leaf.atomKind] || ATOM_KIND_META.point;
  const ink = SUBJ_ACCENT[leaf.subjectKey] || '#1d4ed8';
  const tb: TextbookPageMapping = leaf.textbookRef;
  const vis: TopologyVisualPlaceholder = leaf.visualPlaceholder;
  const hf = leaf.highFreqExams;

  const tierTone =
    hf.frequencyTier === '高频压轴'
      ? 'text-violet-800 border-violet-200 bg-violet-50/70'
      : hf.frequencyTier === '必考核心'
      ? 'text-blue-800 border-blue-200 bg-blue-50/70'
      : hf.frequencyTier === '常考易错'
      ? 'text-amber-800 border-amber-200 bg-amber-50/70'
      : 'text-emerald-800 border-emerald-200 bg-emerald-50/70';

  return (
    <>
      <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-3.5 space-y-2.5 text-xs shadow-2xs">
      {/* Header Row: Tier + Title + Mastery Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            <span className={`font-bold ${kindMeta.text}`}>
              {leaf.nodeTier} · {kindMeta.label}
            </span>
            <span className="text-slate-300">·</span>
            <span className="font-mono-num font-semibold text-cyan-800">{tb.pages}</span>
            {leaf.isExpandedJsonNode && (
              <>
                <span className="text-slate-300">·</span>
                <span className="font-semibold text-indigo-700">JSON原子扩充</span>
              </>
            )}
          </div>
          <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
            <SciText text={leaf.label} />
          </div>
        </div>
        {onToggleMastery && (
          <button
            type="button"
            onClick={onToggleMastery}
            className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold cursor-pointer transition-colors ${
              masteryVal === 2
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : masteryVal === 1
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {masteryVal === 2 ? '✓ 已熟' : masteryVal === 1 ? '◐ 模糊' : '标记掌握'}
          </button>
        )}
      </div>

      {/* Visual Topology Preview Trigger + Formula Preview */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          title="点击打开本考点高清原理大图"
          className="group relative flex h-12 w-14 shrink-0 flex-col items-center justify-center rounded-md border border-slate-200 bg-white p-1 hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer transition-colors"
        >
          <svg viewBox="0 0 28 24" className="h-8 w-10" aria-hidden="true">
            <DiagramInnerPaths kind={vis.diagramKind} subject={leaf.subjectKey} />
          </svg>
        </button>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer text-left"
              style={{ color: ink }}
            >
              <Maximize2 className="h-3 w-3 shrink-0" />
              <span>
                图解：<SciText text={vis.slotTag} bold={false} />（点击看大图）
              </span>
            </button>
            <span className="font-mono-num">{tb.anchor}</span>
          </div>
          <div className="rounded bg-white border border-slate-200 px-2 py-1 font-mono-num text-[11px] font-semibold text-slate-900 break-words">
            <SciText text={leaf.formula} />
          </div>
        </div>
      </div>

      {/* High-Frequency Exam Link Strip */}
      <div className={`rounded-lg border px-2.5 py-1.5 text-[11px] space-y-1 ${tierTone}`}>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <span className="font-bold">
            高频考点 · {hf.frequencyTier} · {hf.questionTypes.join(' / ')}
          </span>
          <span className="font-mono-num text-[10px] opacity-85">
            {hf.linkedYears.join(' · ')}
          </span>
        </div>
        <div className="text-[10px] text-slate-700 leading-relaxed">
          <span className="font-semibold text-slate-800">{hf.examTags.slice(0, 3).join(' · ')}</span>
          {!compact && hf.sichuanFocus ? <> — <SciText text={hf.sichuanFocus} /></> : null}
        </div>
      </div>

      {/* Application Rule & Pitfall */}
      {!compact && (
        <div className="space-y-1.5 text-[11px] leading-relaxed">
          <div className="text-slate-700">
            <span className="font-bold text-emerald-800 mr-1">应用法则：</span>
            <SciText text={leaf.applicationRule} />
          </div>
          <div className="text-red-800 bg-red-50/60 border border-red-100 rounded-md px-2 py-1">
            <span className="font-bold mr-1">考场防错：</span>
            <SciText text={leaf.pitfall} />
          </div>
        </div>
      )}

      {/* Exact Textbook Page Mapping Footer */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2 text-[10px] text-slate-600">
        <BookOpen className="h-3 w-3 text-cyan-700 shrink-0" />
        <span className="font-semibold text-cyan-900">{tb.book}</span>
        <span className="text-slate-300">·</span>
        <span>{tb.section}</span>
        <span className="text-slate-300">·</span>
        <span className="font-mono-num font-bold text-slate-800">{tb.pages}</span>
      </div>
    </div>

      <DiagramLightboxModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`${leaf.label} — ${vis.slotTag}`}
        caption={`${leaf.formula} · ${leaf.applicationRule}`}
      >
        <ExtendedDiagramSvg kind={vis.diagramKind} />
      </DiagramLightboxModal>
    </>
  );
};
