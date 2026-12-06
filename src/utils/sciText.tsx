import React from 'react';

export type SciToken =
  | { type: 'text'; value: string }
  | { type: 'sub'; children: SciToken[] }
  | { type: 'sup'; children: SciToken[] }
  | { type: 'bold'; children: SciToken[] }
  | { type: 'frac'; num: SciToken[]; den: SciToken[] };

export interface TokenizeSciOptions {
  bold?: boolean;
}

export interface RenderSciOptions {
  bold?: boolean;
  strongClassName?: string;
  subClassName?: string;
  supClassName?: string;
}

// Protected spans that must never be split or converted to subscripts/superscripts:
// 1. URLs (e.g. https://v2.ykt.cbern.com.cn/...)
// 2. Cloze / fill-in blanks (e.g. __41__, ____)
// 3. Multi-letter lowercase snake_case identifiers (e.g. fill_gaps, organic_base)
const PROTECTED_RE =
  /https?:\/\/[^\s)）\]"'>]+|_{2,}\d*_{2,}|_{3,}|\b[a-z]{2,}_[a-z]{2,}(?:_[a-z0-9]+)*\b/g;

// Explicit Unicode/ASCII characters valid immediately before ^ or _
const VALID_SUB_BASE_END_RE = /[A-Za-zΔαβγμρσωφΦλ)\]}₀-₉²³\u4e00-\u9fa5]$/;
const VALID_SUP_BASE_END_RE = /[A-Za-z0-9\u4e00-\u9fa5)）\]}₀-₉²³⁺⁻ₙ′']$/;

// Subscript suffix directly after `_` when unbraced:
// - Either known short/multi-char ASCII physics/chem suffixes + optional 1-char CJK qualifier (e.g. R_g测, R_V真, I_L原)
// - Or 1..8 CJK characters + optional max/min (e.g. E_电max, P_出max, I²_有效RT -> stops before RT!)
const PLAIN_SUB_AFTER_RE =
  /^(?:(?:[A-Za-z]?(?:max|min)|end|eff|rms|net|tot|sp|km|ai|ac|AB|III|II|IV|V|[A-Za-z0-9]{1,2})(?:测|真|原|总|外|内|正|逆|共|前|后|初|末)?(?![A-Za-z0-9])|[\u4e00-\u9fa5]{1,8}(?:max|min)?)/;

// Superscript suffix directly after `^` when unbraced:
// - ln + var (e.g. e^ln x)
// - signed decimal/integer with optional trailing +/- ion charge (e.g. ^1.5, ^0.7, ^3+, ^-1)
// - single ASCII letter / * / prime (e.g. X^B, e^x, a^m)
// - signed single letter (e.g. ^-x)
const PLAIN_SUP_AFTER_RE =
  /^(?:ln\s+[A-Za-z0-9]+|[+−-]?\d+(?:\.\d+)?[+−-]?|[+−-][A-Za-z]|[A-Za-z*′'])/;

// Unmarked glued physics/chem CJK-subscript tokens (e.g. v正, v逆, k正, k逆, v共, R总, W总)
const GLUED_CJK_SUB_RE =
  /^(?<![A-Za-z])(?:([vkE])(正|逆)|([va])(共)|(v)(初|末|停|物|绳|船|板)|(t)(停)|(f)(滑)|(F)(合|恒|向|回|安|拉|电|洛|引|斥|推)|(W)(合|总|外|内|重|弹|电)|(R)(总|线|外|内|中)|(I)(线|总|灯|有效)|(U)(有效|总|内|外)|(P)(总|出|入|内|损|输)|([mnNpW])(总)|(m)(余)|(E)(机)|([grV])(测|真))/;

// Unmarked ASCII physics/math constants (word-bounded so DNA/RNA/NADPH/Unit-U2 are untouched)
const ASCII_CONST_SUB_MAP: Record<string, [string, string]> = {
  Ksp: ['K', 'sp'],
  pKa1: ['pK', 'a1'],
  pKa2: ['pK', 'a2'],
  pKa: ['pK', 'a'],
  Ka1: ['K', 'a1'],
  Ka2: ['K', 'a2'],
  Ka: ['K', 'a'],
  Kp: ['K', 'p'],
  Kc: ['K', 'c'],
  Kw: ['K', 'w'],
  Kh: ['K', 'h'],
  Ea: ['E', 'a'],
  Vm: ['V', 'm'],
  NA: ['N', 'A'],
  Ekm: ['E', 'km'],
  Ekmax: ['E', 'kmax'],
  Ek: ['E', 'k'],
  Ep: ['E', 'p'],
  Uc: ['U', 'c'],
  Rx: ['R', 'x'],
  RA: ['R', 'A'],
  RV: ['R', 'V'],
  Rg: ['R', 'g'],
  Ug: ['U', 'g'],
  Ig: ['I', 'g'],
  Em: ['E', 'm'],
  Im: ['I', 'm'],
  Um: ['U', 'm'],
};

const ASCII_CONST_RE = new RegExp(
  `^(?<![A-Za-z0-9])(${Object.keys(ASCII_CONST_SUB_MAP)
    .sort((a, b) => b.length - a.length)
    .join('|')})(?![A-Za-z0-9_])`
);

// Verified multi-element / unambiguous chemical formulas (may be preceded by stoichiometric digit like 4H2O, 2CO2)
const CHEM_FORMULA_RULES: Array<[RegExp, () => SciToken[]]> = [
  // Complex formulas with multiple subscripts/groups first
  [/^(?<![A-Za-z])Fe\(OH\)3(?![A-Za-z0-9])/, () => [t('Fe(OH)'), sub('3')]],
  [/^(?<![A-Za-z])Al\(OH\)3(?![A-Za-z0-9])/, () => [t('Al(OH)'), sub('3')]],
  [/^(?<![A-Za-z])Cu\(OH\)2(?![A-Za-z0-9])/, () => [t('Cu(OH)'), sub('2')]],
  [/^(?<![A-Za-z])Mg\(OH\)2(?![A-Za-z0-9])/, () => [t('Mg(OH)'), sub('2')]],
  [/^(?<![A-Za-z])Ca\(OH\)2(?![A-Za-z0-9])/, () => [t('Ca(OH)'), sub('2')]],
  [/^(?<![A-Za-z])CH3COOH(?![A-Za-z0-9])/, () => [t('CH'), sub('3'), t('COOH')]],
  [/^(?<![A-Za-z])CH3COONa(?![A-Za-z0-9])/, () => [t('CH'), sub('3'), t('COONa')]],
  [/^(?<![A-Za-z])C2H5OH(?![A-Za-z0-9])/, () => [t('C'), sub('2'), t('H'), sub('5'), t('OH')]],
  [/^(?<![A-Za-z])Na2SO4(?![A-Za-z0-9])/, () => [t('Na'), sub('2'), t('SO'), sub('4')]],
  [/^(?<![A-Za-z])H2SO4(?![A-Za-z0-9])/, () => [t('H'), sub('2'), t('SO'), sub('4')]],
  [/^(?<![A-Za-z])Na2CO3(?![A-Za-z0-9])/, () => [t('Na'), sub('2'), t('CO'), sub('3')]],
  [/^(?<![A-Za-z])NaHCO3(?![A-Za-z0-9])/, () => [t('NaHCO'), sub('3')]],
  [/^(?<![A-Za-z])CaCO3(?![A-Za-z0-9])/, () => [t('CaCO'), sub('3')]],
  [/^(?<![A-Za-z])CoCO3(?![A-Za-z0-9])/, () => [t('CoCO'), sub('3')]],
  [/^(?<![A-Za-z])BaSO4(?![A-Za-z0-9])/, () => [t('BaSO'), sub('4')]],
  [/^(?<![A-Za-z])CuSO4(?![A-Za-z0-9])/, () => [t('CuSO'), sub('4')]],
  [/^(?<![A-Za-z])KMnO4(?![A-Za-z0-9])/, () => [t('KMnO'), sub('4')]],
  [/^(?<![A-Za-z])K2Cr2O7(?![A-Za-z0-9])/, () => [t('K'), sub('2'), t('Cr'), sub('2'), t('O'), sub('7')]],
  [/^(?<![A-Za-z])K2SO4(?![A-Za-z0-9])/, () => [t('K'), sub('2'), t('SO'), sub('4')]],
  [/^(?<![A-Za-z])Fe2O3(?![A-Za-z0-9])/, () => [t('Fe'), sub('2'), t('O'), sub('3')]],
  [/^(?<![A-Za-z])Al2O3(?![A-Za-z0-9])/, () => [t('Al'), sub('2'), t('O'), sub('3')]],
  [/^(?<![A-Za-z])LiCoO2(?![A-Za-z0-9])/, () => [t('LiCoO'), sub('2')]],
  [/^(?<![A-Za-z])NH4Cl(?![A-Za-z0-9])/, () => [t('NH'), sub('4'), t('Cl')]],
  [/^(?<![A-Za-z])NH4NO3(?![A-Za-z0-9])/, () => [t('NH'), sub('4'), t('NO'), sub('3')]],
  [/^(?<![A-Za-z])AgNO3(?![A-Za-z0-9])/, () => [t('AgNO'), sub('3')]],
  [/^(?<![A-Za-z])NaNO3(?![A-Za-z0-9])/, () => [t('NaNO'), sub('3')]],
  [/^(?<![A-Za-z])KNO3(?![A-Za-z0-9])/, () => [t('KNO'), sub('3')]],
  [/^(?<![A-Za-z])HNO3(?![A-Za-z0-9])/, () => [t('HNO'), sub('3')]],
  [/^(?<![A-Za-z])HNO2(?![A-Za-z0-9])/, () => [t('HNO'), sub('2')]],
  [/^(?<![A-Za-z])Ag2S(?![A-Za-z0-9])/, () => [t('Ag'), sub('2'), t('S')]],
  [/^(?<![A-Za-z])Na2O2(?![A-Za-z0-9])/, () => [t('Na'), sub('2'), t('O'), sub('2')]],
  [/^(?<![A-Za-z])Na2O(?![A-Za-z0-9])/, () => [t('Na'), sub('2'), t('O')]],
  [/^(?<![A-Za-z])H2O2(?![A-Za-z0-9])/, () => [t('H'), sub('2'), t('O'), sub('2')]],
  [/^(?<![A-Za-z])H2O(?![A-Za-z0-9])/, () => [t('H'), sub('2'), t('O')]],
  [/^(?<![A-Za-z])N2O4(?![A-Za-z0-9])/, () => [t('N'), sub('2'), t('O'), sub('4')]],
  [/^(?<![A-Za-z])N2O(?![A-Za-z0-9])/, () => [t('N'), sub('2'), t('O')]],
  [/^(?<![A-Za-z])P2O5(?![A-Za-z0-9])/, () => [t('P'), sub('2'), t('O'), sub('5')]],
  [/^(?<![A-Za-z])FeCl3(?![A-Za-z0-9])/, () => [t('FeCl'), sub('3')]],
  [/^(?<![A-Za-z])FeCl2(?![A-Za-z0-9])/, () => [t('FeCl'), sub('2')]],
  [/^(?<![A-Za-z])AlCl3(?![A-Za-z0-9])/, () => [t('AlCl'), sub('3')]],
  [/^(?<![A-Za-z])(CO2|SO2|SO3|NO2|SiO2|MnO2|NH3|CH4|Cl2|H2A|C2H4|C2H2)(?![A-Za-z0-9])/, undefined as never],
];

const SIMPLE_CHEM_SUB_RE =
  /^(?<![A-Za-z])(CO2|SO2|SO3|NO2|SiO2|MnO2|NH3|CH4|Cl2|H2A|C2H4|C2H2|H2|N2|O2|C3|C5|F1|F2)(?![A-Za-z0-9_])/;

// Chemistry ions (longest first; lookbehind allows stoichiometric coefficient digit like 2Co2+, 4H+, 4e-)
const CHEM_ION_RULES: Array<{ re: RegExp; build: (m: RegExpExecArray) => SciToken[] }> = [
  { re: /^(?<![A-Za-z])SO42-(?![A-Za-z0-9-])/, build: () => [t('SO'), sub('4'), sup('2−')] },
  { re: /^(?<![A-Za-z])CO32-(?![A-Za-z0-9-])/, build: () => [t('CO'), sub('3'), sup('2−')] },
  { re: /^(?<![A-Za-z])MnO4-(?![A-Za-z0-9-])/, build: () => [t('MnO'), sub('4'), sup('−')] },
  { re: /^(?<![A-Za-z])AlO2-(?![A-Za-z0-9-])/, build: () => [t('AlO'), sub('2'), sup('−')] },
  { re: /^(?<![A-Za-z])HCO3-(?![A-Za-z0-9-])/, build: () => [t('HCO'), sub('3'), sup('−')] },
  { re: /^(?<![A-Za-z])NO3-(?![A-Za-z0-9-])/, build: () => [t('NO'), sub('3'), sup('−')] },
  { re: /^(?<![A-Za-z])NH4\+(?![A-Za-z0-9+])/, build: () => [t('NH'), sub('4'), sup('+')] },
  {
    re: /^(?<![A-Za-z])(Fe|Co|Cu|Mg|Ca|Ba|Zn|Al)([23])([+-])(?![A-Za-z0-9+-])/,
    build: (m) => [t(m[1]), sup(`${m[2]}${m[3] === '-' ? '−' : '+'}`)],
  },
  {
    re: /^(?<![A-Za-z])(A)(2-)(?![A-Za-z0-9-])/,
    build: () => [t('A'), sup('2−')],
  },
  {
    re: /^(?<![A-Za-z])(NADP|Li|Na|Ag|H|K)\+(?![A-Za-z0-9+\d])/,
    build: (m) => [t(m[1]), sup('+')],
  },
  {
    re: /^(?<![A-Za-z])(OH|Cl|Br|HA)-(?![A-Za-z0-9-])/,
    build: (m) => [t(m[1]), sup('−')],
  },
  // Strict e- guard: never match e-mail / A-e-B
  {
    re: /^(?<![A-Za-z-])e-(?![A-Za-z0-9-])/,
    build: () => [t('e'), sup('−')],
  },
];

// Math / physics ratio & sequence & prism patterns (safe in context, won't hit English U2/U3/V1)
const CONTEXT_SUB_RULES: Array<{ re: RegExp; build: (m: RegExpExecArray) => SciToken[] }> = [
  // Transformer / physics ratios: U1/U2, n1/n2, I1/I2, n2/n1
  {
    re: /^(?<![A-Za-z0-9])([UnI])([12])\/([UnI])([12])(?![A-Za-z0-9])/,
    build: (m) => [t(m[1]), sub(m[2]), t(`/${m[3]}`), sub(m[4])],
  },
  // ΔH1, ΔH2
  {
    re: /^ΔH([12])(?![A-Za-z0-9])/,
    build: (m) => [t('ΔH'), sub(m[1])],
  },
  // Sn-1, Sn (e.g. Sn, Sn-1, Sn−1)
  {
    re: /^(?<![A-Za-z0-9])S(n[-−]1|n)(?![A-Za-z0-9])/,
    build: (m) => [t('S'), sub(m[1])],
  },
  // {an}, {bn}, an+1, bn+1
  {
    re: /^\{([ab])n\}/,
    build: (m) => [t(`{${m[1]}`), sub('n'), t('}')],
  },
  {
    re: /^(?<![A-Za-z0-9])([ab])(n\+1|n[-−]1)(?![A-Za-z0-9])/,
    build: (m) => [t(m[1]), sub(m[2])],
  },
  // Math/CJK sequence context for `an` / `bn` (avoids English article "an")
  {
    re: /^(?<![A-Za-z0-9])(b)(n)(?![A-Za-z0-9])/,
    build: () => [t('b'), sub('n')],
  },
  {
    re: /^(?<![A-Za-z0-9])(a)(n)(?=(?:\s*[=<>≤≥+\-−×·*，。；、）)]|[\u4e00-\u9fa5]))/,
    build: () => [t('a'), sub('n')],
  },
  // Velocity / mass subscript pairs m1, m2, v1, v2 (avoid v1/v2 URLs & English grammar V1/V2)
  {
    re: /^(?<![A-Za-z])([mv])([12])(?![A-Za-z0-9.])/,
    build: (m) => [t(m[1]), sub(m[2])],
  },
  // Glued physics momentum/charge + initial velocity (e.g. mv0, mv0^2, qv0B, kv0)
  {
    re: /^(?<![A-Za-z])([mkq])(v)0(?![A-Za-z0-9])/,
    build: (m) => [t(`${m[1]}${m[2]}`), sub('0')],
  },
  // Initial symbols x0, y0, v0, U0
  {
    re: /^(?<![A-Za-z])([xyvU])0(?![A-Za-z0-9])/,
    build: (m) => [t(m[1]), sub('0')],
  },
  // Prism / solid geometry vertices like A1B1C1, AA1B1B (multi-vertex sequence)
  {
    re: /^(?<![A-Za-z0-9])([A-D]1(?:[A-D]1)+|[A-D]{1,2}1[A-D]{1,2}1)(?![A-Za-z0-9])/,
    build: (m) => {
      const out: SciToken[] = [];
      for (const ch of m[1]) {
        if (ch === '1' || ch === '2') out.push(sub(ch));
        else out.push(t(ch));
      }
      return out;
    },
  },
  // Stacked fractions for math/physics formulas: (a)/(b), (a)/b, a/(b), or num/den
  {
    re: /^(?<![A-Za-z0-9])(?:\(([^()]+)\)|\b[A-Za-z0-9₀-₉²³Δαβγπ√_+\-·]+\b)\s*\/\s*(?:\(([^()]+)\)|\b[A-Za-z0-9₀-₉²³Δαβγπ√_+\-·]+\b)(?![A-Za-z0-9])/,
    build: (m) => {
      const full = m[0];
      const slashIdx = full.indexOf('/');
      if (slashIdx === -1) return [t(full)];
      const numPart = full.slice(0, slashIdx).trim();
      const denPart = full.slice(slashIdx + 1).trim();

      if (
        (numPart === 'm' && denPart === 's') ||
        (numPart === 'km' && denPart === 'h') ||
        numPart.includes('http') ||
        denPart.includes('http')
      ) {
        return [t(full)];
      }

      const cleanNum = numPart.startsWith('(') && numPart.endsWith(')') ? numPart.slice(1, -1) : numPart;
      const cleanDen = denPart.startsWith('(') && denPart.endsWith(')') ? denPart.slice(1, -1) : denPart;

      return [
        {
          type: 'frac',
          num: tokenizePlainSci(cleanNum),
          den: tokenizePlainSci(cleanDen),
        },
      ];
    },
  },
];

function t(value: string): SciToken {
  return { type: 'text', value };
}

function sub(value: string): SciToken {
  return { type: 'sub', children: [t(value)] };
}

function sup(value: string): SciToken {
  return { type: 'sup', children: [t(value)] };
}

function pushText(tokens: SciToken[], value: string) {
  if (!value) return;
  const last = tokens[tokens.length - 1];
  if (last && last.type === 'text') {
    last.value += value;
  } else {
    tokens.push({ type: 'text', value });
  }
}

function getLastEmittedTextChar(tokens: SciToken[]): string {
  for (let i = tokens.length - 1; i >= 0; i--) {
    const tok = tokens[i];
    if (tok.type === 'text') {
      if (tok.value.length > 0) return tok.value[tok.value.length - 1];
    } else if (tok.type === 'frac') {
      const inner = getLastEmittedTextChar(tok.den);
      if (inner) return inner;
    } else if (tok.children && tok.children.length > 0) {
      const inner = getLastEmittedTextChar(tok.children);
      if (inner) return inner;
    }
  }
  return '';
}

function extractBalanced(str: string, openIdx: number, openChar: string, closeChar: string): { content: string; endIdx: number } | null {
  if (str[openIdx] !== openChar) return null;
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === openChar) depth++;
    else if (str[i] === closeChar) {
      depth--;
      if (depth === 0) {
        return { content: str.slice(openIdx + 1, i), endIdx: i + 1 };
      }
    }
  }
  return null;
}

function tokenizePlainSci(input: string): SciToken[] {
  if (!input) return [];

  const tokens: SciToken[] = [];
  PROTECTED_RE.lastIndex = 0;
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = PROTECTED_RE.exec(input)) !== null) {
    if (match.index > cursor) {
      tokenizeSegment(input.slice(cursor, match.index), tokens);
    }
    pushText(tokens, match[0]);
    cursor = match.index + match[0].length;
  }
  if (cursor < input.length) {
    tokenizeSegment(input.slice(cursor), tokens);
  }
  return tokens;
}

function tokenizeSegment(seg: string, tokens: SciToken[]) {
  let i = 0;
  const len = seg.length;

  while (i < len) {
    const rest = seg.slice(i);
    const ch = seg[i];

    // 1. Explicit superscript `^`
    if (ch === '^') {
      const prevChar = i > 0 ? seg[i - 1] : getLastEmittedTextChar(tokens);
      if (prevChar && VALID_SUP_BASE_END_RE.test(prevChar)) {
        const nextCh = seg[i + 1];
        if (nextCh === '{') {
          const bal = extractBalanced(seg, i + 1, '{', '}');
          if (bal && bal.content.length > 0) {
            tokens.push({ type: 'sup', children: tokenizePlainSci(bal.content) });
            i = bal.endIdx;
            continue;
          }
        } else if (nextCh === '(') {
          const bal = extractBalanced(seg, i + 1, '(', ')');
          if (bal && bal.content.length > 0) {
            tokens.push({ type: 'sup', children: tokenizePlainSci(bal.content) });
            i = bal.endIdx;
            continue;
          }
        } else if (nextCh === '|') {
          const closePipe = seg.indexOf('|', i + 2);
          if (closePipe !== -1 && closePipe > i + 2) {
            const inner = seg.slice(i + 1, closePipe + 1);
            tokens.push({ type: 'sup', children: tokenizePlainSci(inner) });
            i = closePipe + 1;
            continue;
          }
        } else {
          const supMatch = PLAIN_SUP_AFTER_RE.exec(seg.slice(i + 1));
          if (supMatch) {
            const rawSup = supMatch[0];
            tokens.push({ type: 'sup', children: tokenizePlainSci(rawSup) });
            i += 1 + rawSup.length;
            continue;
          }
        }
      }
    }

    // 2. Explicit subscript `_`
    if (ch === '_') {
      const prevChar = i > 0 ? seg[i - 1] : getLastEmittedTextChar(tokens);
      const nextChar = seg[i + 1];
      if (prevChar && VALID_SUB_BASE_END_RE.test(prevChar) && nextChar && nextChar !== '_') {
        if (nextChar === '{') {
          const bal = extractBalanced(seg, i + 1, '{', '}');
          if (bal && bal.content.length > 0) {
            tokens.push({ type: 'sub', children: tokenizePlainSci(bal.content) });
            i = bal.endIdx;
            continue;
          }
        } else if (nextChar === '(') {
          const bal = extractBalanced(seg, i + 1, '(', ')');
          if (bal && bal.content.length > 0) {
            tokens.push({ type: 'sub', children: tokenizePlainSci(bal.content) });
            i = bal.endIdx;
            continue;
          }
        } else {
          const subMatch = PLAIN_SUB_AFTER_RE.exec(seg.slice(i + 1));
          if (subMatch) {
            const rawSub = subMatch[0];
            tokens.push(sub(rawSub));
            i += 1 + rawSub.length;
            continue;
          }
        }
      }
    }

    // 3. Whitelisted glued CJK-subscript physics/chem tokens (e.g. v正, v逆, R总, v共)
    // Skip if followed directly by `_` or `^` when explicit handling applies to whole symbol
    const gluedCjk = GLUED_CJK_SUB_RE.exec(rest);
    if (gluedCjk) {
      // Make sure we weren't preceded by `[A-Za-z]` in the original segment
      const beforeChar = i > 0 ? seg[i - 1] : getLastEmittedTextChar(tokens);
      if (!/[A-Za-z]/.test(beforeChar)) {
        const matched = gluedCjk[0];
        // Find which capture group matched (base = non-empty letter, suffix = CJK)
        let baseStr = '';
        let subStr = '';
        for (let g = 1; g < gluedCjk.length; g += 2) {
          if (gluedCjk[g] && gluedCjk[g + 1]) {
            baseStr = gluedCjk[g];
            subStr = gluedCjk[g + 1];
            break;
          }
        }
        if (baseStr && subStr) {
          pushText(tokens, baseStr);
          tokens.push(sub(subStr));
          i += matched.length;
          continue;
        }
      }
    }

    // 4. Chemistry ions (before simple chemical formulas so SO42-, HCO3-, NH4+ win cleanly)
    let matchedIon = false;
    for (const rule of CHEM_ION_RULES) {
      const m = rule.re.exec(rest);
      if (m) {
        const beforeChar = i > 0 ? seg[i - 1] : getLastEmittedTextChar(tokens);
        if (
          (rule.re.source.includes('(?<![A-Za-z-])') && !/[A-Za-z-]/.test(beforeChar)) ||
          (!rule.re.source.includes('(?<![A-Za-z-])') && !/[A-Za-z]/.test(beforeChar))
        ) {
          for (const tk of rule.build(m)) {
            if (tk.type === 'text') pushText(tokens, tk.value);
            else tokens.push(tk);
          }
          i += m[0].length;
          matchedIon = true;
          break;
        }
      }
    }
    if (matchedIon) continue;

    // 5. Complex multi-element chemical formulas
    let matchedComplexChem = false;
    for (const [re, builder] of CHEM_FORMULA_RULES) {
      if (!builder) continue;
      const m = re.exec(rest);
      if (m) {
        const beforeChar = i > 0 ? seg[i - 1] : getLastEmittedTextChar(tokens);
        if (!/[A-Za-z]/.test(beforeChar)) {
          for (const tk of builder()) {
            if (tk.type === 'text') pushText(tokens, tk.value);
            else tokens.push(tk);
          }
          i += m[0].length;
          matchedComplexChem = true;
          break;
        }
      }
    }
    if (matchedComplexChem) continue;

    // 6. Simple unambiguous chemical formulas (CO2, H2O, NH3, C3, C5, F1, F2, ...)
    const simpleChem = SIMPLE_CHEM_SUB_RE.exec(rest);
    if (simpleChem) {
      const beforeChar = i > 0 ? seg[i - 1] : getLastEmittedTextChar(tokens);
      if (!/[A-Za-z]/.test(beforeChar)) {
        const formula = simpleChem[1];
        for (const piece of formula.match(/[A-Za-z]+|\d+/g) || [formula]) {
          if (/^\d+$/.test(piece)) tokens.push(sub(piece));
          else pushText(tokens, piece);
        }
        i += simpleChem[0].length;
        continue;
      }
    }

    // 7. Unmarked ASCII physics/chemistry constants (Ksp, pKa, NA, Vm, Ek, Ep, Rx, RA, RV, ...)
    const constMatch = ASCII_CONST_RE.exec(rest);
    if (constMatch) {
      const beforeChar = i > 0 ? seg[i - 1] : getLastEmittedTextChar(tokens);
      if (!/[A-Za-z0-9]/.test(beforeChar)) {
        const key = constMatch[1];
        const pair = ASCII_CONST_SUB_MAP[key];
        if (pair) {
          pushText(tokens, pair[0]);
          tokens.push(sub(pair[1]));
          i += key.length;
          continue;
        }
      }
    }

    // 8. Context-safe math/physics ratios, sequences & initials (U1/U2, ΔH1, Sn, m1/m2, v0, A1B1C1)
    let matchedCtx = false;
    for (const rule of CONTEXT_SUB_RULES) {
      const m = rule.re.exec(rest);
      if (m) {
        const beforeChar = i > 0 ? seg[i - 1] : getLastEmittedTextChar(tokens);
        const allowDigitBefore =
          rule.re.source.startsWith('^(?<![A-Za-z])') || rule.re.source.startsWith('^ΔH') || rule.re.source.startsWith('^\\{');
        const invalidBefore = allowDigitBefore ? /[A-Za-z]/.test(beforeChar) : /[A-Za-z0-9]/.test(beforeChar);
        if (!invalidBefore) {
          for (const tk of rule.build(m)) {
            if (tk.type === 'text') pushText(tokens, tk.value);
            else tokens.push(tk);
          }
          i += m[0].length;
          matchedCtx = true;
          break;
        }
      }
    }
    if (matchedCtx) continue;

    // Fallback: advance 1 character
    pushText(tokens, ch);
    i++;
  }
}

export function tokenizeSci(text: string, options: TokenizeSciOptions = {}): SciToken[] {
  if (!text) return [];
  const { bold = false } = options;

  if (!bold || !text.includes('**')) {
    return tokenizePlainSci(text);
  }

  const out: SciToken[] = [];
  const boldRe = /\*\*((?:(?!\*\*).)+?)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = boldRe.exec(text)) !== null) {
    if (m.index > last) {
      out.push(...tokenizePlainSci(text.slice(last, m.index)));
    }
    out.push({ type: 'bold', children: tokenizePlainSci(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) {
    out.push(...tokenizePlainSci(text.slice(last)));
  }
  return out;
}

function renderTokensDom(
  tokens: SciToken[],
  keyPrefix: string,
  options: RenderSciOptions
): React.ReactNode {
  const subCls =
    options.subClassName ??
    'align-baseline relative -bottom-[0.19em] text-[0.73em] leading-none';
  const supCls =
    options.supClassName ??
    'align-baseline relative -top-[0.40em] text-[0.73em] leading-none';
  const strongCls = options.strongClassName ?? 'font-bold text-slate-950';

  return tokens.map((tok, idx) => {
    const k = `${keyPrefix}-${idx}`;
    switch (tok.type) {
      case 'text':
        return <React.Fragment key={k}>{tok.value}</React.Fragment>;
      case 'sub':
        return (
          <sub key={k} className={subCls}>
            {renderTokensDom(tok.children, k, options)}
          </sub>
        );
      case 'sup':
        return (
          <sup key={k} className={supCls}>
            {renderTokensDom(tok.children, k, options)}
          </sup>
        );
      case 'bold':
        return (
          <strong key={k} className={strongCls}>
            {renderTokensDom(tok.children, k, options)}
          </strong>
        );
      case 'frac':
        return (
          <span
            key={k}
            className="inline-flex flex-col items-center align-middle text-center mx-0.5 leading-none text-[0.88em]"
          >
            <span className="border-b border-current pb-[0.08em] px-0.5 w-full">
              {renderTokensDom(tok.num, `${k}-num`, options)}
            </span>
            <span className="pt-[0.08em] px-0.5 w-full">
              {renderTokensDom(tok.den, `${k}-den`, options)}
            </span>
          </span>
        );
    }
  });
}

export function renderSciText(text: string, options: RenderSciOptions = {}): React.ReactNode {
  if (!text) return null;
  const tokens = tokenizeSci(text, { bold: options.bold ?? true });
  return renderTokensDom(tokens, 'sci', options);
}

export interface SciTextProps {
  text?: string | null;
  bold?: boolean;
  className?: string;
  strongClassName?: string;
  as?: 'span' | 'div' | 'p';
}

export const SciText: React.FC<SciTextProps> = ({
  text,
  bold = true,
  className,
  strongClassName,
  as = 'span',
}) => {
  if (!text) return null;
  const content = renderSciText(text, { bold, strongClassName });
  if (as === 'div') return <div className={className}>{content}</div>;
  if (as === 'p') return <p className={className}>{content}</p>;
  if (className) return <span className={className}>{content}</span>;
  return <>{content}</>;
};

function renderTokensSvg(
  tokens: SciToken[],
  keyPrefix: string,
  depth = 0
): React.ReactNode {
  return tokens.map((tok, idx) => {
    const k = `${keyPrefix}-${idx}`;
    switch (tok.type) {
      case 'text':
        return <React.Fragment key={k}>{tok.value}</React.Fragment>;
      case 'sub':
        return (
          <tspan
            key={k}
            baselineShift="sub"
            fontSize={depth === 0 ? '74%' : '82%'}
          >
            {renderTokensSvg(tok.children, k, depth + 1)}
          </tspan>
        );
      case 'sup':
        return (
          <tspan
            key={k}
            baselineShift="super"
            fontSize={depth === 0 ? '74%' : '82%'}
          >
            {renderTokensSvg(tok.children, k, depth + 1)}
          </tspan>
        );
      case 'bold':
        return (
          <tspan key={k} fontWeight="700">
            {renderTokensSvg(tok.children, k, depth)}
          </tspan>
        );
      case 'frac':
        return (
          <tspan key={k}>
            <tspan baselineShift="super" fontSize="78%">
              {renderTokensSvg(tok.num, `${k}-num`, depth + 1)}
            </tspan>
            <tspan fontSize="85%">⁄</tspan>
            <tspan baselineShift="sub" fontSize="78%">
              {renderTokensSvg(tok.den, `${k}-den`, depth + 1)}
            </tspan>
          </tspan>
        );
    }
  });
}

export function renderSciSvgSpans(text: string): React.ReactNode {
  if (!text) return null;
  const tokens = tokenizeSci(text, { bold: false });
  return renderTokensSvg(tokens, 'svg');
}

export const SciSvgText: React.FC<{ text?: string | null }> = ({ text }) => {
  if (!text) return null;
  return <>{renderSciSvgSpans(text)}</>;
};

// Flatten SciTokens back into plain text (no `_`/`^`/`{`/`}`) to measure visual length
function tokenVisualLength(tokens: SciToken[]): number {
  let len = 0;
  for (const tok of tokens) {
    if (tok.type === 'text') len += tok.value.length;
    else if (tok.type === 'frac') len += tokenVisualLength(tok.num) + 1 + tokenVisualLength(tok.den);
    else len += tokenVisualLength(tok.children);
  }
  return len;
}

function sliceTokens(tokens: SciToken[], maxLen: number): { tokens: SciToken[]; truncated: boolean } {
  const out: SciToken[] = [];
  let remaining = maxLen;

  for (const tok of tokens) {
    if (remaining <= 0) {
      return { tokens: out, truncated: true };
    }
    if (tok.type === 'text') {
      if (tok.value.length <= remaining) {
        out.push(tok);
        remaining -= tok.value.length;
      } else {
        out.push({ type: 'text', value: tok.value.slice(0, remaining) });
        return { tokens: out, truncated: true };
      }
    } else {
      const tokLen =
        tok.type === 'frac'
          ? tokenVisualLength(tok.num) + 1 + tokenVisualLength(tok.den)
          : tokenVisualLength(tok.children);
      if (tokLen <= remaining) {
        out.push(tok);
        remaining -= tokLen;
      } else {
        // Keep atomic sub/sup/frac intact if tiny, or skip if overflowing to avoid broken half-formula
        return { tokens: out, truncated: true };
      }
    }
  }
  return { tokens: out, truncated: false };
}

function serializeTokensToRaw(tokens: SciToken[]): string {
  return tokens
    .map((tok) => {
      if (tok.type === 'text') return tok.value;
      if (tok.type === 'frac') return `${serializeTokensToRaw(tok.num)}/${serializeTokensToRaw(tok.den)}`;
      const inner = serializeTokensToRaw(tok.children);
      if (tok.type === 'sub') return `_{${inner}}`;
      if (tok.type === 'sup') return `^{${inner}}`;
      return `**${inner}**`;
    })
    .join('');
}

/**
 * Truncate scientific string cleanly on visual character count without splitting
 * inside `_{...}` / `^{...}` / `_(...)` / `^(...)` or leaving dangling `_`/`^`.
 */
export function truncateSciLabel(text: string, maxVisualLen: number): string {
  if (!text) return '';
  const tokens = tokenizeSci(text, { bold: false });
  if (tokenVisualLength(tokens) <= maxVisualLen) return text;
  const { tokens: sliced, truncated } = sliceTokens(tokens, Math.max(1, maxVisualLen - 1));
  const raw = serializeTokensToRaw(sliced).replace(/[_^\s]+$/, '');
  return truncated ? `${raw}…` : text;
}
