import React from 'react';
import { SubjectKey } from '../../types/workbench';
import { SciText } from '../../utils/sciText';
import {
  DeepAtomKind,
  TopologyVisualPlaceholder,
} from '../../data/topology/types';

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

export const SUBJ_ACCENT: Record<SubjectKey, string> = {
  chinese: '#b45309',
  math: '#1d4ed8',
  english: '#6d28d9',
  phy: '#0e7490',
  chem: '#c2410c',
  bio: '#15803d',
};

export const SUBJ_SOFT: Record<SubjectKey, string> = {
  chinese: '#fef3c7',
  math: '#dbeafe',
  english: '#ede9fe',
  phy: '#cffafe',
  chem: '#ffedd5',
  bio: '#dcfce7',
};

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
          <text x="15" y="15.5" textAnchor="middle" fontSize="10" fill={ink} fontWeight="700">×</text>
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

export const MicroSlotBadge: React.FC<{
  visual: TopologyVisualPlaceholder;
  subject: SubjectKey;
}> = ({ visual, subject }) => (
  <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-700 shrink-0">
    <svg viewBox="0 0 28 24" className="h-3.5 w-4 shrink-0" aria-hidden="true">
      <DiagramInnerPaths kind={visual.diagramKind} subject={subject} />
    </svg>
    <span className="truncate max-w-[110px]"><SciText text={visual.slotTag} bold={false} /></span>
  </span>
);
