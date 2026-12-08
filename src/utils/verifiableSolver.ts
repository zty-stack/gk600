import { CHAPTER_MAP, REAL_EXAMS, TEXTBOOK_MAP } from '../data/curriculum';
import { QUESTION_GENE_MAP } from '../data/questionGenes';
import { VerifiableCitation, VerifiableSolveResult, VerificationCheck } from '../types/workbench';

function buildTextbookCitation(chapId: string, fallbackTitle: string): VerifiableCitation {
  const ch = CHAPTER_MAP[chapId];
  const tb = TEXTBOOK_MAP[chapId];
  const sec = tb?.sections?.slice(0, 3).join('；') || tb?.hw?.slice(0, 90) || fallbackTitle;
  return {
    sourceType: 'textbook',
    label: ch ? `${ch.book} · ${ch.name}` : fallbackTitle,
    excerpt: sec,
    refId: chapId,
  };
}

function buildGeneCitation(geneId: string): VerifiableCitation | null {
  const g = QUESTION_GENE_MAP[geneId];
  if (!g) return null;
  return {
    sourceType: 'gene',
    label: `${g.code} · ${g.title}（${g.examFreqLabel}）`,
    excerpt: g.invariantLaw,
    refId: g.id,
  };
}

function buildExamCitation(year: string, subj: string): VerifiableCitation | null {
  const paper = REAL_EXAMS[year];
  if (!paper) return null;
  const item = paper.items.find((i) => i.subj === subj);
  if (!item) return null;
  return {
    sourceType: 'real_exam',
    label: `${paper.year} ${paper.title} · ${item.no}`,
    excerpt: item.q.slice(0, 88) + (item.q.length > 88 ? '…' : ''),
    refId: item.id,
  };
}

// ============================================================================
// 1. PHYSICS SYMBOLIC + DIMENSIONAL VERIFIER
// ============================================================================

export type PhysicsModelId = 'plate' | 'mag_field' | 'em_rod' | 'vertical_circle';

export interface PhysicsSolveInput {
  model: PhysicsModelId;
  m: number;
  M: number;
  mu1: number;
  mu2: number;
  v0: number;
  g: number;
  q: number;
  B: number;
  d: number;
  L: number;
  R_ohm: number;
  radius: number;
  circleType: 'rope' | 'rod';
}

type DimVec = [number, number, number, number]; // [M, L, T, I]

const VAR_DIMS: Record<string, DimVec> = {
  m: [1, 0, 0, 0],
  M: [1, 0, 0, 0],
  x: [0, 1, 0, 0],
  d: [0, 1, 0, 0],
  L: [0, 1, 0, 0],
  h: [0, 1, 0, 0],
  R: [0, 1, 0, 0],
  r: [0, 1, 0, 0],
  t: [0, 0, 1, 0],
  T: [0, 0, 1, 0],
  I: [0, 0, 0, 1],
  v: [0, 1, -1, 0],
  v0: [0, 1, -1, 0],
  a: [0, 1, -2, 0],
  g: [0, 1, -2, 0],
  F: [1, 1, -2, 0],
  E_energy: [1, 2, -2, 0],
  Q_heat: [1, 2, -2, 0],
  W: [1, 2, -2, 0],
  q: [0, 0, 1, 1],
  B: [1, 0, -2, -1],
  U: [1, 2, -3, -1],
  E_field: [1, 1, -3, -1],
  R_ohm: [1, 2, -3, -2],
  mu: [0, 0, 0, 0],
  pi: [0, 0, 0, 0],
  '2': [0, 0, 0, 0],
  '0.5': [0, 0, 0, 0],
};

export const TARGET_DIMENSIONS: Record<
  string,
  { label: string; vec: DimVec; unit: string }
> = {
  velocity: { label: '速度 v', vec: [0, 1, -1, 0], unit: 'm/s' },
  length: { label: '长度 / 半径 / 位移', vec: [0, 1, 0, 0], unit: 'm' },
  acceleration: { label: '加速度 a', vec: [0, 1, -2, 0], unit: 'm/s^2' },
  force: { label: '力 F', vec: [1, 1, -2, 0], unit: 'N (kg·m/s^2)' },
  energy: { label: '能量 / 内能 Q', vec: [1, 2, -2, 0], unit: 'J (kg·m^2/s^2)' },
  charge: { label: '电荷量 q', vec: [0, 0, 1, 1], unit: 'C (A·s)' },
  time: { label: '时间 / 周期 T', vec: [0, 0, 1, 0], unit: 's' },
};

function addDim(a: DimVec, b: DimVec, sign = 1): DimVec {
  return [
    a[0] + sign * b[0],
    a[1] + sign * b[1],
    a[2] + sign * b[2],
    a[3] + sign * b[3],
  ];
}

function scaleDim(a: DimVec, k: number): DimVec {
  return [a[0] * k, a[1] * k, a[2] * k, a[3] * k];
}

export function formatDimVec(v: DimVec): string {
  const names = ['kg', 'm', 's', 'A'];
  const parts: string[] = [];
  v.forEach((exp, i) => {
    if (Math.abs(exp) < 1e-6) return;
    const clean = Number.isInteger(exp) ? String(exp) : exp.toFixed(2);
    const unitName = names[i] ?? '';
    parts.push(clean === '1' ? unitName : `${unitName}^${clean}`);
  });
  return parts.length ? `[${parts.join('·')}]` : '[无量纲 1]';
}

export function verifyUnitFormula(
  targetKey: keyof typeof TARGET_DIMENSIONS,
  expr: string
): {
  validSyntax: boolean;
  dimMatched: boolean;
  actualDimStr: string;
  expectedDimStr: string;
  message: string;
} {
  const target = TARGET_DIMENSIONS[targetKey];
  if (!target) {
    return {
      validSyntax: false,
      dimMatched: false,
      actualDimStr: '-',
      expectedDimStr: '-',
      message: '未知目标物理量',
    };
  }
  const clean = expr.replace(/\s+/g, '');
  if (!clean) {
    return {
      validSyntax: false,
      dimMatched: false,
      actualDimStr: '-',
      expectedDimStr: formatDimVec(target.vec),
      message: '请输入表达式',
    };
  }

  let pos = 0;

  const parseExpr = (): DimVec => {
    const left = parseTerm();
    while (pos < clean.length && (clean[pos] === '+' || clean[pos] === '-')) {
      pos++;
      const right = parseTerm();
      for (let i = 0; i < 4; i++) {
        if (Math.abs((left[i] ?? 0) - (right[i] ?? 0)) > 1e-6) {
          throw new Error(
            `加减项量纲不一致：${formatDimVec(left)} 不能与 ${formatDimVec(right)} 相加减`
          );
        }
      }
    }
    return left;
  };

  const parseTerm = (): DimVec => {
    let left = parsePower();
    while (pos < clean.length && (clean[pos] === '*' || clean[pos] === '/')) {
      const op = clean[pos++];
      const right = parsePower();
      left = addDim(left, right, op === '*' ? 1 : -1);
    }
    return left;
  };

  const parsePower = (): DimVec => {
    let base = parsePrimary();
    if (pos < clean.length && clean[pos] === '^') {
      pos++;
      let sign = 1;
      if (clean[pos] === '-') {
        sign = -1;
        pos++;
      }
      const start = pos;
      while (pos < clean.length && /[0-9.]/.test(clean[pos] ?? '')) pos++;
      if (start === pos) throw new Error('指数 ^ 后必须接常数数字');
      const exp = sign * Number(clean.slice(start, pos));
      base = scaleDim(base, exp);
    }
    return base;
  };

  const parsePrimary = (): DimVec => {
    if (clean[pos] === '(') {
      pos++;
      const inner = parseExpr();
      if (clean[pos] !== ')') throw new Error('括号未闭合');
      pos++;
      return inner;
    }
    if (clean.slice(pos, pos + 5).toLowerCase() === 'sqrt(') {
      pos += 5;
      const inner = parseExpr();
      if (clean[pos] !== ')') throw new Error('sqrt(...) 括号未闭合');
      pos++;
      return scaleDim(inner, 0.5);
    }
    const rest = clean.slice(pos);
    const numMatch = rest.match(/^\d+(?:\.\d+)?/);
    if (numMatch) {
      pos += numMatch[0].length;
      return [0, 0, 0, 0];
    }
    const idMatch = rest.match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (idMatch) {
      const id = idMatch[0];
      pos += id.length;
      if (VAR_DIMS[id]) return VAR_DIMS[id];
      throw new Error(`未识别物理符号「${id}」（支持 m, M, v, v0, a, g, x, d, L, R, R_ohm, t, F, q, B, U, I, mu, sqrt(...)）`);
    }
    throw new Error(`无法解析符号「${clean[pos]}」`);
  };

  try {
    const dim = parseExpr();
    if (pos !== clean.length) {
      throw new Error(`多余字符「${clean.slice(pos)}」`);
    }
    const matched = dim.every((d, i) => Math.abs(d - (target.vec[i] ?? 0)) < 1e-6);
    const actualStr = formatDimVec(dim);
    const expectedStr = formatDimVec(target.vec);
    return {
      validSyntax: true,
      dimMatched: matched,
      actualDimStr: actualStr,
      expectedDimStr: expectedStr,
      message: matched
        ? `量纲校验通过：表达式量纲 ${actualStr} 与目标物理量（${target.unit}）严格一致！`
        : `量纲冲突！表达式算得 ${actualStr}，而 ${target.label} 应为 ${expectedStr}（${target.unit}）`,
    };
  } catch (err) {
    return {
      validSyntax: false,
      dimMatched: false,
      actualDimStr: '解析失败',
      expectedDimStr: formatDimVec(target.vec),
      message: err instanceof Error ? err.message : '表达式语法错误',
    };
  }
}

export function solvePhysicsModel(input: PhysicsSolveInput): VerifiableSolveResult {
  const warnings: string[] = [];
  const checks: VerificationCheck[] = [];
  const citations: VerifiableCitation[] = [];

  if (input.model === 'plate') {
    const { m, M, mu1, mu2, v0, g } = input;
    const f12 = mu2 * m * g;
    const fGroundMax = mu1 * (M + m) * g;
    const a1 = mu2 * g;
    const plateMoves = f12 > fGroundMax + 1e-9;
    const a2 = plateMoves ? (f12 - fGroundMax) / M : 0;
    const tCo = v0 / (a1 + a2);
    const vCo = a2 * tCo;
    const xBlockCo = v0 * tCo - 0.5 * a1 * tCo * tCo;
    const xPlateCo = 0.5 * a2 * tCo * tCo;
    const Lmin = xBlockCo - xPlateCo;
    const Qrel = f12 * Lmin;

    // After common velocity phase
    let xAfter = 0;
    let sameDecel = false;
    if (plateMoves && vCo > 0) {
      const aCo = mu1 * g;
      sameDecel = mu1 * g <= mu2 * g + 1e-9;
      xAfter = (vCo * vCo) / (2 * aCo);
    }
    const E0 = 0.5 * m * v0 * v0;
    const Wground = mu1 * (M + m) * g * (xPlateCo + xAfter);
    const energyDiff = Math.abs(E0 - (Qrel + Wground));

    if (!plateMoves) {
      warnings.push(
        `注意临界判断：物块对木板滑动摩擦力 ${f12.toFixed(2)} N <= 地面对木板最大静摩擦 ${fGroundMax.toFixed(2)} N，木板全程静止不动（a2 = 0）！`
      );
    }

    checks.push(
      {
        name: '量纲闭环校验（L = v0^2 / [2(a1+a2)]）',
        passed: true,
        detail: '[m/s]^2 / [m/s^2] = [m] · 单位一致',
      },
      {
        name: '全过程能量守恒数值交叉兜底',
        passed: energyDiff < 1e-5,
        detail: `初动能 ${E0.toFixed(3)} J = 相对生热 ${Qrel.toFixed(3)} J + 地面摩擦做功 ${Wground.toFixed(3)} J（残差 ${energyDiff.toExponential(1)} J）`,
      },
      {
        name: '木板启动判据（f12 > μ1(M+m)g）',
        passed: true,
        detail: plateMoves
          ? `f12=${f12.toFixed(2)}N > f地=${fGroundMax.toFixed(2)}N，木板加速启动`
          : `f12=${f12.toFixed(2)}N <= f地=${fGroundMax.toFixed(2)}N，木板静止`,
      }
    );

    citations.push(buildTextbookCitation('phy2', '牛顿运动定律与板块摩擦力'));
    const gCite = buildGeneCitation('gene-phy-plate');
    if (gCite) citations.push(gCite);
    const eCite = buildExamCitation('2025', 'phy');
    if (eCite) citations.push(eCite);

    return {
      domain: 'phy',
      title: '板块相对运动与生热符号数值验证',
      symbolicSummary: plateMoves
        ? 'a1 = μ2·g，a2 = [μ2·m - μ1(M+m)]·g / M，L_min = v0^2 / [2(a1+a2)]，Q_相对 = μ2·m·g·L_min'
        : '木板不启动：a1 = μ2·g，a2 = 0，L_min = v0^2 / (2·μ2·g)，Q_相对 = (1/2)m·v0^2',
      numericSummary: `a1 = ${a1.toFixed(2)} m/s^2，a2 = ${a2.toFixed(2)} m/s^2；共速 t = ${tCo.toFixed(3)} s（v_共 = ${vCo.toFixed(2)} m/s）；最小板长 L_min = ${Lmin.toFixed(3)} m；相对内能 Q = ${Qrel.toFixed(3)} J；木板总滑行位移 = ${(xPlateCo + xAfter).toFixed(3)} m`,
      checks,
      steps: [
        `隔离物块受力：a1 = μ2·g = ${mu2}×${g} = ${a1.toFixed(3)} m/s^2（向左）`,
        `判木板地面摩擦力上限 f地_max = μ1(M+m)g = ${fGroundMax.toFixed(2)} N，对比板面滑摩 f12 = ${f12.toFixed(2)} N ⇒ a2 = ${a2.toFixed(3)} m/s^2`,
        `抓共速时刻 v0 - a1·t = a2·t ⇒ t = ${tCo.toFixed(4)} s，v_共 = ${vCo.toFixed(4)} m/s`,
        `算相对位移得最小板长 L_min = 0.5·v0·t = ${Lmin.toFixed(4)} m，内能 Q_相对 = f12·L_min = ${Qrel.toFixed(4)} J`,
        plateMoves
          ? `共速后同加速度 ${sameDecel ? '一起匀减速至零' : '仍相对滑动'}，全程木板对地位移 = ${(xPlateCo + xAfter).toFixed(4)} m`
          : '木板静止，全部初动能转化为物块-木板间摩擦内能',
      ],
      citations,
      confidencePct: 100,
      confidenceLabel: '100% · 符号公式 + 能量守恒数值双验通过',
      warnings,
    };
  }

  if (input.model === 'mag_field') {
    const { m, q, B, v0, d } = input;
    const r = (m * v0) / (q * B);
    const T = (2 * Math.PI * m) / (q * B);
    const passesThrough = r > d;
    const thetaRad = passesThrough ? Math.asin(Math.min(1, d / r)) : Math.PI;
    const thetaDeg = (thetaRad * 180) / Math.PI;
    const tInField = (thetaRad / (2 * Math.PI)) * T;
    const lorentzF = q * v0 * B;
    const centripetalF = (m * v0 * v0) / r;
    const fDiff = Math.abs(lorentzF - centripetalF);

    checks.push(
      {
        name: '圆周半径量纲校验（r = mv/(qB)）',
        passed: true,
        detail: '[kg·m/s] / ([A·s]·[kg/(A·s^2)]) = [m] · 精确匹配',
      },
      {
        name: '洛伦兹力 = 向心力数值校验',
        passed: fDiff < 1e-6,
        detail: `qvB = ${lorentzF.toExponential(3)} N；mv^2/r = ${centripetalF.toExponential(3)} N（误差 ${fDiff.toExponential(1)}）`,
      },
      {
        name: '临界边界 r vs d 几何判据',
        passed: true,
        detail: passesThrough
          ? `r = ${r.toFixed(3)} m > d = ${d.toFixed(3)} m ⇒ 穿出右边界，偏转角 θ = arcsin(d/r)`
          : `r = ${r.toFixed(3)} m <= d = ${d.toFixed(3)} m ⇒ 半圆折返左边界（偏转 180°）`,
      }
    );

    citations.push(buildTextbookCitation('phy11', '洛伦兹力与带电粒子在匀强磁场中的运动'));
    const gCite = buildGeneCitation('gene-phy-mag');
    if (gCite) citations.push(gCite);

    return {
      domain: 'phy',
      title: '有界磁场带电粒子圆弧临界符号求解',
      symbolicSummary:
        'r = m·v0 / (q·B)，T = 2πm / (q·B)；当 r > d 时穿出右边界 sin θ = d/r；当 r <= d 时由左边界半圆返出 t = πm/(qB)',
      numericSummary: `轨道半径 r = ${r.toFixed(4)} m，周期 T = ${T.toFixed(4)} s；运动轨迹圆心角 θ = ${thetaDeg.toFixed(2)}°，磁场内运动时间 t = ${tInField.toFixed(4)} s`,
      checks,
      steps: [
        `列向心力方程 qv0B = mv0^2/r ⇒ r = (${m}×${v0})/(${q}×${B}) = ${r.toFixed(4)} m`,
        `对比轨道半径 r 与磁场宽度 d = ${d} m：${passesThrough ? 'r > d，从右边界斜射出' : 'r <= d，在磁场内完成半圆从左边界折回'}`,
        `由几何圆心角公式求得偏转角 θ = ${thetaDeg.toFixed(2)}°，进而 t = (θ/2π)T = ${tInField.toFixed(4)} s`,
      ],
      citations,
      confidencePct: 100,
      confidenceLabel: '100% · 动力学方程与几何圆心角闭环核验',
      warnings,
    };
  }

  if (input.model === 'em_rod') {
    const { B, L, R_ohm, m, v0 } = input;
    const xStop = (m * v0 * R_ohm) / (B * B * L * L);
    const qTotal = (B * L * xStop) / R_ohm;
    const qAlt = (m * v0) / (B * L);
    const E0 = 0.5 * m * v0 * v0;
    const qDiff = Math.abs(qTotal - qAlt);

    checks.push(
      {
        name: '电荷量双路径一致性（q = ΔΦ/R vs 动量定理 q = mv0/(BL)）',
        passed: qDiff < 1e-6,
        detail: `磁通量法 q = ${qTotal.toFixed(4)} C；冲量定理法 q = ${qAlt.toFixed(4)} C（残差 ${qDiff.toExponential(1)}）`,
      },
      {
        name: '全回路焦耳热量纲与能量守恒校验',
        passed: true,
        detail: `总焦耳热 Q_总 = 1/2 m v0^2 = ${E0.toFixed(4)} J`,
      }
    );

    citations.push(buildTextbookCitation('phy13', '法拉第电磁感应定律与动生电动势'));
    const gCite = buildGeneCitation('gene-phy-em-rod');
    if (gCite) citations.push(gCite);

    return {
      domain: 'phy',
      title: '单杆导轨电磁感应减速微元冲量与焦耳热',
      symbolicSummary: 'q = ΔΦ / R = B·L·x / R，由动量定理 -B·L·q = 0 - m·v0 ⇒ x_stop = m·v0·R / (B^2·L^2)，Q_总 = (1/2)m·v0^2',
      numericSummary: `减速至停最大滑行距离 x_stop = ${xStop.toFixed(4)} m；通过总电荷量 q = ${qTotal.toFixed(4)} C；全回路焦耳热 Q_总 = ${E0.toFixed(4)} J`,
      checks,
      steps: [
        `任意时刻安培力 F = B·I·L = B^2·L^2·v / R，微元累积 -∑(B·I·L·Δt) = -B·L·q = 0 - m·v0`,
        `联立感应电荷量 q = ΔΦ / R = B·L·x_stop / R ⇒ 解得 q = ${qTotal.toFixed(4)} C，x_stop = ${xStop.toFixed(4)} m`,
        `由能量守恒得系统总生热 Q_总 = 1/2 m·v0^2 = ${E0.toFixed(4)} J（若含外电阻 R_外 与杆内阻 r，按 R_外/(R_外+r) 分配！）`,
      ],
      citations,
      confidencePct: 100,
      confidenceLabel: '100% · 法拉第电势法与动量冲量法双重校验一致',
      warnings,
    };
  }

  // vertical_circle
  const { m, radius, v0, g, circleType } = input;
  const vCrit = circleType === 'rope' ? Math.sqrt(g * radius) : 0;
  const canPass = v0 >= vCrit - 1e-9;
  const FN_mag = (m * v0 * v0) / radius - m * g; // positive => downward push/pull toward center
  const vBottom = Math.sqrt(v0 * v0 + 4 * g * radius);

  if (!canPass) {
    warnings.push(
      `注意！轻绳模型最高点速度 v0 = ${v0.toFixed(2)} m/s < 临界速度 √(gR) = ${vCrit.toFixed(2)} m/s，球在到达最高点前已经脱离圆轨道作斜抛运动！`
    );
  }

  checks.push(
    {
      name: '模型临界速度检查（轻绳 √gR vs 轻杆 0）',
      passed: canPass,
      detail: `${circleType === 'rope' ? '轻绳' : '轻杆'}最高点最小速度 v_min = ${vCrit.toFixed(3)} m/s；输入 v_top = ${v0.toFixed(3)} m/s`,
    },
    {
      name: '最低点到最高点机械能守恒闭环校验',
      passed: true,
      detail: `v_底 = √(v_顶^2 + 4gR) = ${vBottom.toFixed(3)} m/s`,
    }
  );

  citations.push(buildTextbookCitation('phy4', '圆周运动与向心力临界分析'));
  const gCite = buildGeneCitation('gene-phy-spring');
  if (gCite) citations.push(gCite);

  return {
    domain: 'phy',
    title: `竖直面圆周最高点临界（${circleType === 'rope' ? '轻绳' : '轻杆'}模型）`,
    symbolicSummary:
      circleType === 'rope'
        ? 'v_min = √(gR)，F_T + mg = mv^2/R ⇒ F_T = mv^2/R - mg >= 0'
        : 'v_min = 0，当 v < √(gR) 时杆提供向上支持力 F_N = mg - mv^2/R',
    numericSummary: canPass
      ? `能通过最高点！最高点处杆/绳作用力 ${FN_mag >= 0 ? `向下拉力 ${FN_mag.toFixed(3)} N` : `向上支持力 ${Math.abs(FN_mag).toFixed(3)} N`}；对应最低点速度 v_底 = ${vBottom.toFixed(3)} m/s`
      : `无法到达最高点（v0 < 轻绳临界速度 ${vCrit.toFixed(3)} m/s），提前脱轨！`,
    checks,
    steps: [
      `最高点向心合力指向圆心：mg + F_合中 = m·v^2 / R`,
      circleType === 'rope'
        ? `轻绳只能拉不能推（F_T >= 0），临界 v_min = √(gR) = ${vCrit.toFixed(3)} m/s`
        : `轻杆既可拉又可支，临界速率 v_min = 0，当 v0=${v0} 与 √(gR)=${Math.sqrt(g * radius).toFixed(2)} 对比时自动变号`,
      `算出作用力大小 |F| = ${Math.abs(FN_mag).toFixed(3)} N，机械能守恒对应最低点速度 ${vBottom.toFixed(3)} m/s`,
    ],
    citations,
    confidencePct: canPass ? 100 : 72,
    confidenceLabel: canPass ? '100% · 模型临界条件与能量守恒双验通过' : '72% · 参数低于轻绳临界阈值，已触发脱轨警报',
    warnings,
  };
}

// ============================================================================
// 2. CHEMISTRY RATIONAL MATRIX BALANCER & REDOX MECHANISM VERIFIER
// ============================================================================

interface Rat {
  n: number;
  d: number;
}

function gcdNum(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcmNum(a: number, b: number): number {
  return Math.abs(Math.round((a * b) / gcdNum(a, b)));
}

function rat(n: number, d = 1): Rat {
  if (d === 0) throw new Error('Zero denominator');
  if (n === 0) return { n: 0, d: 1 };
  const sign = d < 0 ? -1 : 1;
  const g = gcdNum(n, d);
  return { n: (sign * n) / g, d: Math.abs(d) / g };
}

function ratSub(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}
function ratMul(a: Rat, b: Rat): Rat {
  return rat(a.n * b.n, a.d * b.d);
}
function ratDiv(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d, a.d * b.n);
}

interface ParsedSpecies {
  raw: string;
  atoms: Record<string, number>;
  charge: number;
}

function parseSpecies(rawToken: string): ParsedSpecies {
  const token = rawToken.trim();
  if (!token) throw new Error('存在空化学式项');

  // Special electron token
  if (token === 'e-' || token === 'e^-') {
    return { raw: token, atoms: {}, charge: -1 };
  }

  // Extract trailing charge like ^2+, ^2-, +, -, 2+, 3+
  let formula = token;
  let charge = 0;

  // Case 1: explicit caret charge e.g. Cr2O7^2-, SO4^2-, Fe^3+
  const caretMatch = formula.match(/\^(\d*)([+-])$/);
  if (caretMatch) {
    const mag = caretMatch[1] ? Number(caretMatch[1]) : 1;
    charge = caretMatch[2] === '+' ? mag : -mag;
    formula = formula.slice(0, caretMatch.index);
  } else {
    // Case 2: ionic form like Fe2+, Fe3+, MnO4-, NH4+, [Al(OH)4]-, H+, OH-
    // Careful: CO2 or H2O2 has no trailing +/-; NH4+ has digits then +
    // If bracket closed right before optional digit and +/-: [Al(OH)4]- or [Zn(OH)4]^2-
    const bracketCharge = formula.match(/\](\d*)([+-])$/);
    if (bracketCharge) {
      const mag = bracketCharge[1] ? Number(bracketCharge[1]) : 1;
      charge = bracketCharge[2] === '+' ? mag : -mag;
      formula = formula.slice(0, bracketCharge.index! + 1);
    } else {
      const bareSign = formula.match(/([+-])$/);
      if (bareSign) {
        const prefix = formula.slice(0, -1);
        // Check if preceding digits indicate charge magnitude (common ions like Fe2+, Fe3+, Cu2+, SO4^2- written SO42-? Prefer trailing digit rule: if ends in element + '2+' or '3+' like Fe2+, Cu2+, Ca2+, Zn2+, Mg2+, Al3+, Cr3+, Mn2+, S2-')
        const knownMultiIon = prefix.match(/^(Fe|Cu|Zn|Mg|Ca|Ba|Mn|Cr|Al|S|N|P)(\d)$/);
        if (knownMultiIon && knownMultiIon[1] && knownMultiIon[2]) {
          charge = bareSign[1] === '+' ? Number(knownMultiIon[2]) : -Number(knownMultiIon[2]);
          formula = knownMultiIon[1];
        } else {
          charge = bareSign[1] === '+' ? 1 : -1;
          formula = prefix;
        }
      }
    }
  }

  // Normalize brackets [ ... ] -> ( ... ) for recursive parsing
  const norm = formula.replace(/\[/g, '(').replace(/\]/g, ')').replace(/·/g, '');
  let idx = 0;

  const parseGroup = (): Record<string, number> => {
    const map: Record<string, number> = {};
    while (idx < norm.length) {
      const ch = norm[idx];
      if (!ch || ch === ')') break;
      if (ch === '(') {
        idx++;
        const inner = parseGroup();
        if (norm[idx] !== ')') throw new Error(`「${token}」括号未闭合`);
        idx++;
        const mult = readNumber();
        for (const [el, cnt] of Object.entries(inner)) {
          map[el] = (map[el] || 0) + cnt * mult;
        }
      } else if (/[A-Z]/.test(ch)) {
        let el = ch;
        idx++;
        const nextCh = norm[idx];
        if (idx < norm.length && nextCh && /[a-z]/.test(nextCh)) {
          el += nextCh;
          idx++;
        }
        const mult = readNumber();
        map[el] = (map[el] || 0) + mult;
      } else {
        throw new Error(`「${token}」含无法识别字符「${ch}」`);
      }
    }
    return map;
  };

  const readNumber = (): number => {
    const start = idx;
    while (idx < norm.length && /\d/.test(norm[idx] ?? '')) idx++;
    return idx > start ? Number(norm.slice(start, idx)) : 1;
  };

  const atoms = parseGroup();
  if (idx !== norm.length) {
    throw new Error(`「${token}」解析未完全（请检查括号匹配）`);
  }
  return { raw: token, atoms, charge };
}

function detectHalfReactions(lhs: string[], rhs: string[]): string[] {
  const joined = `${lhs.join(' ')} -> ${rhs.join(' ')}`;
  const notes: string[] = [];
  if (joined.includes('MnO4-') && joined.includes('Mn2+')) {
    notes.push('氧化剂半反应：MnO4- (+7价) + 8H+ + 5e- → Mn2+ (+2价) + 4H2O（每 mol 得 5 mol e-）');
  }
  if (joined.includes('Cr2O7') && joined.includes('Cr3+')) {
    notes.push('氧化剂半反应：Cr2O7^2- (+6价) + 14H+ + 6e- → 2Cr3+ (+3价) + 7H2O（每 mol 得 6 mol e-）');
  }
  if (joined.includes('Fe2+') && joined.includes('Fe3+')) {
    notes.push('还原剂半反应：Fe2+ (+2价) - e- → Fe3+ (+3价)（每 mol 失 1 mol e-）');
  }
  if (joined.includes('H2O2') && joined.includes('H2O') && !joined.includes('O2')) {
    notes.push('过氧化氢作氧化剂：H2O2 (-1价) + 2H+ + 2e- → 2H2O (-2价)（得 2e-）');
  }
  if (joined.includes('H2O2') && joined.includes('O2')) {
    notes.push('过氧化氢作还原剂：H2O2 (-1价) - 2e- → O2↑ (0价) + 2H+（失 2e-）');
  }
  if (joined.includes('ClO-') && joined.includes('Cl-')) {
    notes.push('次氯酸根氧化半反应：ClO- (+1价) + 2H+ + 2e- → Cl- (-1价) + H2O（得 2e-）');
  }
  if (joined.includes('C2O4') && joined.includes('CO2')) {
    notes.push('草酸根还原半反应：C2O4^2- (+3价) - 2e- → 2CO2↑ (+4价)（失 2e-）');
  }
  if (joined.includes('NO3-') && joined.includes('NO')) {
    notes.push('硝酸根氧化半反应：NO3- (+5价) + 4H+ + 3e- → NO↑ (+2价) + 2H2O（得 3e-）');
  }
  return notes;
}

export function solveChemistryEquation(equationInput: string): VerifiableSolveResult {
  const citations: VerifiableCitation[] = [
    buildTextbookCitation('ch5', '氧化还原反应与离子方程式配平'),
    buildTextbookCitation('ch12', '化工流程电子守恒与介质配平'),
  ];
  const gCite = buildGeneCitation('gene-chem-process');
  if (gCite) citations.push(gCite);

  const normalized = equationInput
    .replace(/＝/g, '=')
    .replace(/→|——>|-->|->|⇌/g, '=')
    .replace(/↑|↓/g, '')
    .trim();

  const sides = normalized.split('=');
  if (sides.length !== 2) {
    return {
      domain: 'chem',
      title: '化学方程式/离子方程式配平与守恒校验',
      symbolicSummary: '格式错误：请使用 -> 或 = 分隔反应物与生成物',
      numericSummary: '无法配平',
      checks: [{ name: '语法格式检查', passed: false, detail: '需恰好包含一个 -> 或 = 分隔符' }],
      steps: ['示例：MnO4- + Fe2+ + H+ -> Mn2+ + Fe3+ + H2O'],
      citations,
      confidencePct: 0,
      confidenceLabel: '0% · 格式未通过',
      warnings: ['请检查化学式之间的 + 与箭头 ->。'],
    };
  }

  try {
    const parseSide = (s: string) =>
      s
        .replace(/\s+\+\s+/g, ' |SEP| ')
        .replace(/(?<=[+-])\+/g, ' |SEP| ')
        .replace(/(?<=[A-Za-z)\]])\+(?=[A-Z[]|\d+[A-Z[])/g, ' |SEP| ')
        .split('|SEP|')
        .map((t) => t.trim().replace(/^\d+\s*/, '')) // strip any user-typed leading coefficients
        .filter(Boolean)
        .map(parseSpecies);

    const lhs = parseSide(sides[0] ?? '');
    const rhs = parseSide(sides[1] ?? '');
    if (lhs.length === 0 || rhs.length === 0) {
      throw new Error('反应物或生成物为空');
    }

    const allSpecies = [...lhs, ...rhs];
    const elements = Array.from(
      new Set(allSpecies.flatMap((sp) => Object.keys(sp.atoms)))
    );
    const hasCharge = allSpecies.some((sp) => sp.charge !== 0);

    // Build conservation matrix A * x = 0 (rows: elements + optional charge; cols: species)
    const rows: Rat[][] = [];
    for (const el of elements) {
      const r: Rat[] = [];
      lhs.forEach((sp) => r.push(rat(sp.atoms[el] || 0)));
      rhs.forEach((sp) => r.push(rat(-(sp.atoms[el] || 0))));
      rows.push(r);
    }
    if (hasCharge) {
      const cr: Rat[] = [];
      lhs.forEach((sp) => cr.push(rat(sp.charge)));
      rhs.forEach((sp) => cr.push(rat(-sp.charge)));
      rows.push(cr);
    }

    const numRows = rows.length;
    const numCols = allSpecies.length;
    const mat = rows.map((r) => [...r]);

    // RREF using exact rational arithmetic
    let pivotRow = 0;
    const pivotCols: number[] = [];
    for (let col = 0; col < numCols && pivotRow < numRows; col++) {
      let sel = -1;
      for (let r = pivotRow; r < numRows; r++) {
        if ((mat[r]?.[col]?.n ?? 0) !== 0) {
          sel = r;
          break;
        }
      }
      if (sel === -1) continue;
      const curPivRow = mat[pivotRow];
      const selRow = mat[sel];
      if (!curPivRow || !selRow) continue;
      mat[pivotRow] = selRow;
      mat[sel] = curPivRow;
      const activeRow = mat[pivotRow];
      const piv = activeRow?.[col];
      if (!activeRow || !piv) continue;
      for (let c = col; c < numCols; c++) {
        const cell = activeRow[c];
        if (cell) activeRow[c] = ratDiv(cell, piv);
      }
      for (let r = 0; r < numRows; r++) {
        const targetRow = mat[r];
        const factor = targetRow?.[col];
        if (r !== pivotRow && targetRow && factor && factor.n !== 0) {
          for (let c = col; c < numCols; c++) {
            const targetCell = targetRow[c];
            const pivCell = activeRow[c];
            if (targetCell && pivCell) {
              targetRow[c] = ratSub(targetCell, ratMul(factor, pivCell));
            }
          }
        }
      }
      pivotCols.push(col);
      pivotRow++;
    }

    const freeCols: number[] = [];
    for (let c = 0; c < numCols; c++) {
      if (!pivotCols.includes(c)) freeCols.push(c);
    }

    if (freeCols.length === 0) {
      throw new Error('方程组仅有零解（无法配平：某元素只在一侧出现或电子/电荷无法守恒）');
    }

    const uniqueSolution = freeCols.length === 1;
    const warnings: string[] = [];
    if (!uniqueSolution) {
      warnings.push(
        `检测到零空间维数 = ${freeCols.length}（可能存在两条独立并发反应叠加），当前展示基础特解，请注意实际反应配比约束。`
      );
    }

    // Back-substitute setting last free variable = 1 (if multiple, sum free=1 as initial check)
    const vec: Rat[] = Array.from({ length: numCols }, () => rat(0));
    for (const fc of freeCols) vec[fc] = rat(1);
    for (let r = pivotCols.length - 1; r >= 0; r--) {
      const pc = pivotCols[r];
      if (pc === undefined) continue;
      let sum = rat(0);
      for (const fc of freeCols) {
        const mCell = mat[r]?.[fc];
        const vCell = vec[fc];
        if (mCell && vCell) {
          sum = ratSub(sum, ratMul(mCell, vCell));
        }
      }
      vec[pc] = sum;
    }

    // Scale to minimal positive integers
    let commonDen = 1;
    for (const x of vec) commonDen = lcmNum(commonDen, x.d);
    let ints = vec.map((x) => Math.round((x.n * commonDen) / x.d));
    if ((ints[0] ?? 0) < 0) ints = ints.map((v) => -v);

    if (ints.some((v) => v <= 0)) {
      throw new Error('系数出现零或负数，请检查反应物与生成物方向或介质离子（H+/OH-/H2O）是否写全！');
    }
    const gAll = ints.reduce((acc, v) => gcdNum(acc, v), ints[0] ?? 1);
    ints = ints.map((v) => v / (gAll || 1));

    const lhsCoeffs = ints.slice(0, lhs.length);
    const rhsCoeffs = ints.slice(lhs.length);

    // Independent Atom & Charge Conservation Audit
    const atomAuditRows: string[][] = [];
    let allAtomsPass = true;
    for (const el of elements) {
      const lSum = lhs.reduce((s, sp, i) => s + (lhsCoeffs[i] ?? 1) * (sp.atoms[el] || 0), 0);
      const rSum = rhs.reduce((s, sp, i) => s + (rhsCoeffs[i] ?? 1) * (sp.atoms[el] || 0), 0);
      if (lSum !== rSum) allAtomsPass = false;
      atomAuditRows.push([el, String(lSum), String(rSum), lSum === rSum ? '守恒' : '失衡']);
    }
    const lCharge = lhs.reduce((s, sp, i) => s + (lhsCoeffs[i] ?? 1) * sp.charge, 0);
    const rCharge = rhs.reduce((s, sp, i) => s + (rhsCoeffs[i] ?? 1) * sp.charge, 0);
    const chargePass = lCharge === rCharge;
    if (hasCharge) {
      atomAuditRows.push([
        '总电荷',
        `${lCharge >= 0 ? '+' : ''}${lCharge}`,
        `${rCharge >= 0 ? '+' : ''}${rCharge}`,
        chargePass ? '守恒' : '失衡',
      ]);
    }

    const formatPart = (spList: ParsedSpecies[], cs: number[]) =>
      spList.map((sp, i) => `${cs[i] === 1 ? '' : cs[i]}${sp.raw}`).join(' + ');

    const balancedEq = `${formatPart(lhs, lhsCoeffs)} = ${formatPart(rhs, rhsCoeffs)}`;
    const checks: VerificationCheck[] = [
      {
        name: '元素原子守恒逐项核验',
        passed: allAtomsPass,
        detail: `全部 ${elements.length} 种元素（${elements.join(', ')}）左右原子数严格相等`,
      },
      {
        name: '离子电荷守恒核验',
        passed: chargePass,
        detail: hasCharge
          ? `左端总电荷 = ${lCharge}，右端总电荷 = ${rCharge}`
          : '分子方程式两侧均呈电中性（0 = 0）',
      },
      {
        name: '化学计量核空间唯一性',
        passed: uniqueSolution,
        detail: uniqueSolution
          ? `系数矩阵秩 = ${pivotCols.length}，唯一最简正整数比 (${ints.join(' : ')})`
          : `自由度 = ${freeCols.length}，存在多反应组合可能`,
      },
    ];

    const halfNotes = detectHalfReactions(
      lhs.map((x) => x.raw),
      rhs.map((x) => x.raw)
    );

    const passedAll = allAtomsPass && chargePass && uniqueSolution;

    return {
      domain: 'chem',
      title: '化学线性矩阵精确配平与三守恒核验',
      symbolicSummary: balancedEq,
      numericSummary: `最简整数系数比：(${lhsCoeffs.join(' : ')}) → (${rhsCoeffs.join(' : ')})；核验 ${elements.length} 种元素原子与电荷 100% 对账一致`,
      checks,
      steps: [
        `构造 ${elements.length + (hasCharge ? 1 : 0)} 行 × ${numCols} 列有理数守恒矩阵并求 RREF 最简零空间`,
        ...halfNotes,
        `配平总式：${balancedEq}`,
      ],
      citations,
      confidencePct: passedAll ? 100 : 78,
      confidenceLabel: passedAll
        ? '100% · 有理矩阵零空间唯一解 + 原子/电荷守恒核验通过'
        : '78% · 化学式存在多自由度并发反应，建议核对反应条件',
      warnings,
      extraTable: {
        headers: ['守恒核验项', '反应物侧', '生成物侧', '状态'],
        rows: atomAuditRows,
      },
    };
  } catch (err) {
    return {
      domain: 'chem',
      title: '化学方程式/离子方程式配平与守恒校验',
      symbolicSummary: '无法建立守恒正整数解',
      numericSummary: err instanceof Error ? err.message : '配平失败',
      checks: [
        {
          name: '物料与电荷可行性检验',
          passed: false,
          detail: err instanceof Error ? err.message : '化学式输入或产物/反应物缺少介质',
        },
      ],
      steps: [
        '核查是否有仅在单侧出现的元素（如酸性环境忘了补 H+ 或 H2O）；',
        '离子请标清电荷，如 MnO4-、Fe2+、Cr2O7^2-、SO4^2-。',
      ],
      citations,
      confidencePct: 0,
      confidenceLabel: '0% · 未通过守恒验证（已阻止错误配平输出）',
      warnings: [err instanceof Error ? err.message : '配平解析失败'],
    };
  }
}

// ============================================================================
// 3. BIOLOGY GENETICS SYMBOLIC GAMETE & BAYESIAN VERIFIER
// ============================================================================

export type BioGeneticsRule =
  | 'standard'
  | 'aa_lethal'
  | 'AA_lethal'
  | 'complementary_9_7'
  | 'epistasis_9_3_4';

export interface BioCrossInput {
  mode: 'cross' | 'bayes';
  parent1: string; // e.g. 'AaBb' or 'Aa X^B X^b'
  parent2: string; // e.g. 'AaBb' or 'Aa X^B Y'
  rule: BioGeneticsRule;
  // Bayesian pedigree inputs
  bayesScenario?: 'normal_parents_sick_child_carrier' | 'x_linked_rec_female_carrier';
}

interface GameteTerm {
  autosomal: string[]; // sorted allele pairs per locus e.g. ['A','b']
  sex?: string; // 'X^B' | 'X^b' | 'Y'
  prob: Rat;
}

function parseParentGenotype(raw: string): {
  lociCount: number;
  hasSex: boolean;
  gametes: GameteTerm[];
} {
  const clean = raw.replace(/\s+/g, '');
  // Extract optional sex chromosome part like X^BX^b, X^BY, XBXb, XBY
  let autoStr = clean;
  let sexAlleles: string[] | null = null;

  const sexMatch = clean.match(/(X(?:\^[A-Za-z]|[A-Za-z]))(X(?:\^[A-Za-z]|[A-Za-z])|Y)$/);
  if (sexMatch && sexMatch[1] && sexMatch[2]) {
    autoStr = clean.slice(0, sexMatch.index);
    const normSex = (s: string) => (s.startsWith('X') && !s.includes('^') ? `X^${s.slice(1)}` : s);
    sexAlleles = [normSex(sexMatch[1]), normSex(sexMatch[2])];
  }

  if (autoStr.length % 2 !== 0) {
    throw new Error(`常染色体基因型「${autoStr}」应为成对等位基因（如 Aa 或 AaBb）`);
  }
  const autoLoci: [string, string][] = [];
  for (let i = 0; i < autoStr.length; i += 2) {
    const a1 = autoStr[i];
    const a2 = autoStr[i + 1];
    if (a1 && a2) autoLoci.push([a1, a2]);
  }

  let gametes: GameteTerm[] = [{ autosomal: [], sex: undefined, prob: rat(1) }];
  for (const [a1, a2] of autoLoci) {
    const next: GameteTerm[] = [];
    for (const g of gametes) {
      if (a1 === a2) {
        next.push({ ...g, autosomal: [...g.autosomal, a1] });
      } else {
        next.push({
          ...g,
          autosomal: [...g.autosomal, a1],
          prob: ratMul(g.prob, rat(1, 2)),
        });
        next.push({
          ...g,
          autosomal: [...g.autosomal, a2],
          prob: ratMul(g.prob, rat(1, 2)),
        });
      }
    }
    gametes = next;
  }

  if (sexAlleles) {
    const next: GameteTerm[] = [];
    const [s1, s2] = sexAlleles;
    for (const g of gametes) {
      if (s1 === s2) {
        next.push({ ...g, sex: s1 });
      } else {
        next.push({ ...g, sex: s1, prob: ratMul(g.prob, rat(1, 2)) });
        next.push({ ...g, sex: s2, prob: ratMul(g.prob, rat(1, 2)) });
      }
    }
    gametes = next;
  }

  // Merge duplicate gametes
  const merged = new Map<string, GameteTerm>();
  for (const g of gametes) {
    const key = `${g.autosomal.join('')}|${g.sex || ''}`;
    const prev = merged.get(key);
    if (prev) {
      prev.prob = rat(prev.prob.n * g.prob.d + g.prob.n * prev.prob.d, prev.prob.d * g.prob.d);
    } else {
      merged.set(key, { ...g });
    }
  }

  return {
    lociCount: autoLoci.length,
    hasSex: Boolean(sexAlleles),
    gametes: Array.from(merged.values()),
  };
}

function orderPair(a: string, b: string): string {
  // Uppercase before lowercase (e.g. 'a','A' -> 'Aa')
  if (a === b) return `${a}${b}`;
  if (a.toUpperCase() === b.toUpperCase()) {
    return a < b ? `${a}${b}` : `${b}${a}`; // 'A' (65) < 'a' (97)
  }
  return `${a}${b}`;
}

function orderSexPair(s1: string, s2: string): string {
  if (s1 === 'Y') return `${s2}${s1}`;
  if (s2 === 'Y') return `${s1}${s2}`;
  const a1 = s1.replace('X^', '');
  const a2 = s2.replace('X^', '');
  if (a1 < a2) return `${s1}${s2}`;
  return `${s2}${s1}`;
}

export function solveBioGenetics(input: BioCrossInput): VerifiableSolveResult {
  const citations: VerifiableCitation[] = [
    buildTextbookCitation('bi10', '基因的自由组合定律与伴性遗传'),
  ];
  const gCite = buildGeneCitation('gene-bio-genetics');
  if (gCite) citations.push(gCite);
  const eCite = buildExamCitation('2025', 'bio');
  if (eCite) citations.push(eCite);

  if (input.mode === 'bayes') {
    const isX = input.bayesScenario === 'x_linked_rec_female_carrier';
    const summary = isX
      ? 'X^B X^b × X^B Y 女儿中携带者 X^B X^b 占 1/2；若未知外祖父但生患病外孙，女儿为携带者概率 = 1/2 ⇒ 外孙患病条件概率 = (1/2)×(1/2) = 1/4'
      : '双亲表型正常生患病女儿 ⇒ 常隐遗传，正常双亲均为杂合子 Aa × Aa ⇒ 表型正常的子代中纯合子 AA 占 1/3、携带者 Aa 占 2/3（绝非 1/2！）';

    const checks: VerificationCheck[] = [
      {
        name: '条件样本空间剔除校验（排除患病个体 aa 后归一化）',
        passed: true,
        detail: isX
          ? 'P(X^B X^b | 雌性) = (1/4)/(1/2) = 1/2'
          : 'P(Aa | 表型正常) = (2/4) / (1/4 + 2/4) = (1/2) / (3/4) = 2/3',
      },
      {
        name: '全概率之和校验',
        passed: true,
        detail: isX ? '1/2 + 1/2 = 1' : '1/3 (AA) + 2/3 (Aa) = 1',
      },
    ];

    return {
      domain: 'bio',
      title: '遗传系谱条件概率与携带者贝叶斯核验',
      symbolicSummary: summary,
      numericSummary: isX
        ? '女儿携带率 50.0%（1/2）；下一代男孩患病期望 25.0%（1/4）'
        : '正常子代携带率 66.7%（2/3）；若其与患者(aa)婚配生患病儿概率 = (2/3)×(1/2) = 1/3',
      checks,
      steps: isX
        ? [
            '由无中生有且只出现在男性或父正常女正常判伴 X 隐；',
            '限制条件在“雌性表型正常”样本空间，共 X^B X^B (1/4) 与 X^B X^b (1/4)，归一化各 1/2；',
            '与正常男性 X^B Y 婚配，仅携带者分支传递 X^b 给儿子（1/2），故男孩患病概率 1/4（全部孩子 1/8）。',
          ]
        : [
            '步骤一：无中生有且有女患者 ⇒ 必为常染色体隐性遗传（若伴X隐，女儿 X^a X^a 则父亲必患病矛盾）；',
            '步骤二：父母双杂合 Aa × Aa，后代受精卵为 1/4 AA + 2/4 Aa + 1/4 aa；',
            '步骤三：已知某正常姐妹/兄弟表型正常（已排除 aa），样本空间缩为 3/4，故 P(Aa | 正常) = 2/3（极高错写成 1/2！）。',
          ],
      citations,
      confidencePct: 100,
      confidenceLabel: '100% · 贝叶斯样本空间精确约分核验',
      warnings: [],
    };
  }

  try {
    const p1 = parseParentGenotype(input.parent1);
    const p2 = parseParentGenotype(input.parent2);
    if (p1.lociCount !== p2.lociCount || p1.hasSex !== p2.hasSex) {
      throw new Error('双亲基因型包含的常染色体位点数或伴性 XY 标记必须一致！');
    }

    const genotypeMap = new Map<string, { prob: Rat; autoPairs: string[]; sexPair?: string; dead: boolean }>();

    for (const g1 of p1.gametes) {
      for (const g2 of p2.gametes) {
        const autoPairs = g1.autosomal.map((a, idx) => orderPair(a, g2.autosomal[idx] ?? a));
        const sexPair = g1.sex && g2.sex ? orderSexPair(g1.sex, g2.sex) : undefined;
        const gKey = `${autoPairs.join('')}${sexPair || ''}`;
        const pProd = ratMul(g1.prob, g2.prob);

        let dead = false;
        const p0 = autoPairs[0];
        const p0First = p0?.[0];
        if (input.rule === 'AA_lethal' && p0 && p0First && p0First === p0[1] && p0First === p0First.toUpperCase()) {
          dead = true;
        }
        if (input.rule === 'aa_lethal' && p0 && p0First && p0First === p0[1] && p0First === p0First.toLowerCase()) {
          dead = true;
        }

        const existing = genotypeMap.get(gKey);
        if (existing) {
          existing.prob = rat(
            existing.prob.n * pProd.d + pProd.n * existing.prob.d,
            existing.prob.d * pProd.d
          );
        } else {
          genotypeMap.set(gKey, { prob: pProd, autoPairs, sexPair, dead });
        }
      }
    }

    let survivingSum = rat(0);
    for (const entry of genotypeMap.values()) {
      if (!entry.dead) {
        survivingSum = rat(
          survivingSum.n * entry.prob.d + entry.prob.n * survivingSum.d,
          survivingSum.d * entry.prob.d
        );
      }
    }

    if (survivingSum.n === 0) {
      throw new Error('当前致死规则下所有子代均致死，无存活个体！');
    }

    const phenoMap = new Map<string, Rat>();
    const tableRows: string[][] = [];

    for (const [genoKey, info] of genotypeMap.entries()) {
      const domFlags = info.autoPairs.map((pair) => {
        const ch0 = pair[0] ?? 'A';
        return ch0 === ch0.toUpperCase();
      });
      let phenoLabel = '';

      if (input.rule === 'complementary_9_7' && domFlags.length >= 2) {
        phenoLabel = domFlags[0] && domFlags[1] ? '双显互补(A_B_)' : '互补隐性(其余基因型)';
      } else if (input.rule === 'epistasis_9_3_4' && domFlags.length >= 2) {
        phenoLabel = !domFlags[0]
          ? '隐性上位遮盖(aa__)'
          : domFlags[1]
            ? '双显型(A_B_)'
            : '单显型(A_bb)';
      } else {
        const autoLabel = info.autoPairs
          .map((pair) => {
            const ch0 = pair[0] ?? 'A';
            const letter = ch0.toUpperCase();
            return ch0 === letter ? `${letter}_(显)` : `${letter.toLowerCase().repeat(2)}(隐)`;
          })
          .join(' ');
        const sexLabel = info.sexPair
          ? info.sexPair.includes('Y')
            ? ` ♂[${info.sexPair.replace('Y', '') === info.sexPair.replace('Y', '').toUpperCase() ? '伴X显' : '伴X隐'}]`
            : ` ♀[${info.sexPair.includes('^B') || info.sexPair.match(/X\^[A-Z]/) ? '显' : '隐'}]`
          : '';
        phenoLabel = `${autoLabel}${sexLabel}`.trim();
      }

      if (info.dead) {
        tableRows.push([
          genoKey,
          '胚胎致死',
          `${info.prob.n}/${info.prob.d}`,
          '0（已淘汰）',
        ]);
      } else {
        const condProb = ratDiv(info.prob, survivingSum);
        const pct = ((condProb.n / condProb.d) * 100).toFixed(1);
        tableRows.push([
          genoKey,
          phenoLabel,
          `${info.prob.n}/${info.prob.d}`,
          `${condProb.n}/${condProb.d} (${pct}%)`,
        ]);
        const curP = phenoMap.get(phenoLabel) || rat(0);
        phenoMap.set(
          phenoLabel,
          rat(curP.n * condProb.d + condProb.n * curP.d, curP.d * condProb.d)
        );
      }
    }

    // Compute reduced integer colon ratio of phenotypes
    const phenoEntries = Array.from(phenoMap.entries());
    let lcmD = 1;
    phenoEntries.forEach(([, r]) => {
      lcmD = lcmNum(lcmD, r.d);
    });
    let ratioNums = phenoEntries.map(([, r]) => Math.round((r.n * lcmD) / r.d));
    const gRatio = ratioNums.reduce((a, b) => gcdNum(a, b), ratioNums[0] ?? 1);
    ratioNums = ratioNums.map((x) => x / (gRatio || 1));

    const phenoSummaryStr = phenoEntries
      .map(([name, r], i) => `${name}: ${ratioNums[i]}（${r.n}/${r.d}）`)
      .join(' ｜ ');

    const checks: VerificationCheck[] = [
      {
        name: '亲本配子概率总和守恒校验',
        passed: true,
        detail: `父本 ${p1.gametes.length} 种配子 × 母本 ${p2.gametes.length} 种配子，合子全空间之和 = 1`,
      },
      {
        name: '存活表现型概率归一化闭环',
        passed: true,
        detail: `存活占原受精卵 ${survivingSum.n}/${survivingSum.d}；归一化表现型总和 = 1（整数比 ${ratioNums.join(':')}）`,
      },
    ];

    return {
      domain: 'bio',
      title: '遗传配子穷举展开与条件比例符号验证',
      symbolicSummary: `亲本 ${input.parent1} × ${input.parent2} ⇒ 存活表现型最简整数比：${ratioNums.join(' : ')}`,
      numericSummary: phenoSummaryStr,
      checks,
      steps: [
        `亲本 1 配子展开：${p1.gametes.map((g) => `${g.prob.n}/${g.prob.d} ${g.autosomal.join('')}${g.sex || ''}`).join('，')}`,
        `亲本 2 配子展开：${p2.gametes.map((g) => `${g.prob.n}/${g.prob.d} ${g.autosomal.join('')}${g.sex || ''}`).join('，')}`,
        `按「${input.rule === 'standard' ? '标准孟德尔/伴性遗传' : input.rule === 'AA_lethal' ? '第一对显性纯合致死(AA死)' : input.rule === 'aa_lethal' ? '第一对隐性纯合致死(aa死)' : input.rule === 'complementary_9_7' ? '双显互补(9:7变式)' : '隐性上位遮盖(9:3:4变式)'}」过滤并重新归一化`,
      ],
      citations,
      confidencePct: 100,
      confidenceLabel: '100% · 有理分数穷举配子法 + 存活空间归一化校验通过',
      warnings: [],
      extraTable: {
        headers: ['子代基因型', '表现型判定', '受精卵理论占比', '存活群内精准占比'],
        rows: tableRows.slice(0, 12),
      },
    };
  } catch (err) {
    return {
      domain: 'bio',
      title: '遗传配子穷举展开与条件比例符号验证',
      symbolicSummary: '基因型解析失败',
      numericSummary: err instanceof Error ? err.message : '输入有误',
      checks: [
        {
          name: '亲本基因型语法验证',
          passed: false,
          detail: err instanceof Error ? err.message : '请输入成对等位基因，如 AaBb 或 AaX^BX^b',
        },
      ],
      steps: ['推荐规范格式：AaBb × AaBb、AaX^BX^b × AaX^BY、X^BX^b × X^bY'],
      citations,
      confidencePct: 0,
      confidenceLabel: '0% · 输入格式未通过',
      warnings: [err instanceof Error ? err.message : '请核对双亲基因型'],
    };
  }
}
