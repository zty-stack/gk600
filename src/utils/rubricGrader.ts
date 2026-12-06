import {
  GraderEvaluationResult,
  QuestionGene,
  RealExamItem,
  ScoringPointStep,
  StepGradeResult,
} from '../types/workbench';
import { findMatchedGeneForItem } from '../data/questionGenes';

function normalizeForMatch(raw: string): string {
  return raw
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/：/g, ':')
    .replace(/，/g, ',')
    .replace(/；/g, ';')
    .replace(/。/g, '.')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/−/g, '-')
    .replace(/＝/g, '=')
    .replace(/\s+/g, ' ')
    .trim();
}

function compactNoSpace(raw: string): string {
  return normalizeForMatch(raw).replace(/\s+/g, '').toLowerCase();
}

function tokenMatches(studentNorm: string, studentCompact: string, token: string): boolean {
  const tNorm = normalizeForMatch(token).toLowerCase();
  const tCompact = compactNoSpace(token);
  if (!tCompact) return false;

  // For short pure numeric tokens like "4" or "1", require boundary-aware match so "14" doesn't match "4" trivially unless exact decimal/unit
  if (/^-?\d+(\.\d+)?$/.test(tCompact) && tCompact.length <= 2) {
    const escaped = tCompact.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^0-9.])${escaped}([^0-9.]|$)`, 'i');
    return re.test(studentNorm.toLowerCase());
  }

  return studentNorm.toLowerCase().includes(tNorm) || studentCompact.includes(tCompact);
}

export function buildStudentDiffSegments(
  studentText: string,
  allMatchedTokens: string[]
): { text: string; matched: boolean }[] {
  if (!studentText.trim()) return [];
  const uniqueTokens = Array.from(
    new Set(
      allMatchedTokens
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 || /[^\x00-\x7F]/.test(t))
    )
  ).sort((a, b) => b.length - a.length);

  if (uniqueTokens.length === 0) {
    return [{ text: studentText, matched: false }];
  }

  // Case-insensitive search while preserving original characters in studentText
  const lower = studentText.toLowerCase();
  const marks = new Array<boolean>(studentText.length).fill(false);

  for (const tok of uniqueTokens) {
    const tLow = tok.toLowerCase();
    let idx = lower.indexOf(tLow);
    while (idx !== -1) {
      for (let k = idx; k < idx + tok.length; k++) {
        marks[k] = true;
      }
      idx = lower.indexOf(tLow, idx + tok.length);
    }
  }

  const segments: { text: string; matched: boolean }[] = [];
  let curMatched = marks[0];
  let buf = studentText[0];
  for (let i = 1; i < studentText.length; i++) {
    if (marks[i] === curMatched) {
      buf += studentText[i];
    } else {
      segments.push({ text: buf, matched: curMatched });
      curMatched = marks[i];
      buf = studentText[i];
    }
  }
  segments.push({ text: buf, matched: curMatched });
  return segments;
}

export function gradeStudentAnswer(
  studentText: string,
  steps: ScoringPointStep[],
  manualOverrides?: Record<string, 'full' | 'partial' | 'zero'>
): GraderEvaluationResult {
  const totalScore = steps.reduce((s, st) => s + st.points, 0);
  const trimmed = studentText.trim();
  const studentNorm = normalizeForMatch(trimmed);
  const studentCompact = compactNoSpace(trimmed);

  const stepResults: StepGradeResult[] = [];
  const allMatchedTokens: string[] = [];
  const triggeredDeductions: string[] = [];

  for (const step of steps) {
    const matchedTokens: string[] = [];
    const missingHints: string[] = [];
    let groupsHit = 0;

    if (trimmed.length > 0) {
      for (const group of step.keywordGroups) {
        let hitToken: string | null = null;
        for (const syn of group) {
          if (tokenMatches(studentNorm, studentCompact, syn)) {
            hitToken = syn;
            break;
          }
        }
        if (hitToken) {
          groupsHit += 1;
          matchedTokens.push(hitToken);
        } else if (group[0]) {
          missingHints.push(group[0]);
        }
      }

      if (step.numericOrFormulaCue && step.numericOrFormulaCue.length > 0) {
        let cueHits = 0;
        for (const cue of step.numericOrFormulaCue) {
          if (tokenMatches(studentNorm, studentCompact, cue)) {
            cueHits += 1;
            matchedTokens.push(cue);
          } else {
            missingHints.push(`必备符号/单位「${cue}」`);
          }
        }
        // If formula/unit cues exist and none hit, degrade full to partial
        if (cueHits === 0 && groupsHit > 0) {
          groupsHit = Math.max(1, groupsHit - 1);
        }
      }
    } else {
      for (const group of step.keywordGroups) {
        if (group[0]) missingHints.push(group[0]);
      }
    }

    const totalGroups = Math.max(1, step.keywordGroups.length);
    const threshold = step.minGroupsToFull ?? totalGroups;
    const cueMissed =
      trimmed.length > 0 &&
      Boolean(step.numericOrFormulaCue?.length) &&
      step.numericOrFormulaCue!.some((c) => !tokenMatches(studentNorm, studentCompact, c));

    let status: 'full' | 'partial' | 'zero' = 'zero';
    if (trimmed.length === 0) {
      status = 'zero';
    } else if (groupsHit >= threshold && !cueMissed) {
      status = 'full';
    } else if (groupsHit >= 1) {
      status = 'partial';
    } else {
      status = 'zero';
    }

    if (manualOverrides && manualOverrides[step.id]) {
      status = manualOverrides[step.id];
    }

    let earnedPoints = 0;
    if (status === 'full') {
      earnedPoints = step.points;
    } else if (status === 'partial') {
      earnedPoints = Math.max(1, Math.round(step.points * 0.5));
      if (earnedPoints >= step.points && step.points > 1) {
        earnedPoints = step.points - 1;
      }
    }
    const lostPoints = Math.max(0, step.points - earnedPoints);

    let reason = '';
    if (!trimmed) {
      reason = '尚未作答，暂未踩中该采分点关键词。';
    } else if (status === 'full') {
      reason = `已命中关键采分要素（${matchedTokens.slice(0, 3).join(' · ')}），全额给分。`;
    } else if (status === 'partial') {
      reason = `仅命中部分要点，缺失 ${missingHints.slice(0, 2).join('、')}；${step.deductionNote}`;
      triggeredDeductions.push(`【${step.title}】-${lostPoints}分：${step.deductionNote}`);
    } else {
      reason = `未检测到核心采分表达（缺少 ${missingHints.slice(0, 2).join('、')}）；${step.deductionNote}`;
      triggeredDeductions.push(`【${step.title}】-${lostPoints}分：${step.deductionNote}`);
    }

    allMatchedTokens.push(...matchedTokens);
    stepResults.push({
      step,
      status,
      earnedPoints,
      lostPoints,
      matchedTokens,
      missingHints,
      reason,
    });
  }

  const earnedScore = stepResults.reduce((s, r) => s + r.earnedPoints, 0);
  const deductedScore = Math.max(0, totalScore - earnedScore);
  const scoreRatioPct = totalScore > 0 ? Math.round((earnedScore / totalScore) * 100) : 0;

  let summaryVerdict = '请先输入作答或点击上方示例答法开始阅卷评分。';
  if (trimmed) {
    if (scoreRatioPct >= 90) {
      summaryVerdict = '阅卷判定：规范高分卷（原始方程/采分短语与细节闭环完整，基本不丢冤枉分）。';
    } else if (scoreRatioPct >= 60) {
      summaryVerdict = '阅卷判定：典型“会做但丢步骤分”中档卷——思路大体对，但漏关键条件、单位或踩分话术！';
    } else {
      summaryVerdict = '阅卷判定：严重踩坑低分档——关键公式/科学机制表述缺失，按高考步骤给分会被连续扣分。';
    }
  }

  return {
    earnedScore,
    totalScore,
    deductedScore,
    scoreRatioPct,
    stepResults,
    studentHighlights: buildStudentDiffSegments(trimmed, allMatchedTokens),
    triggeredDeductions,
    summaryVerdict,
  };
}

function extractCuesFromClause(clause: string): string[][] {
  const groups: string[][] = [];
  const mathOrNum = clause.match(/[A-Za-z0-9_]+\s*=\s*[^，。；\s]+|-?\d+(?:\.\d+)?(?:\/\d+)?/g) || [];
  for (const tok of mathOrNum.slice(0, 3)) {
    const clean = tok.trim();
    if (clean.length >= 2 || /\d/.test(clean)) {
      groups.push([clean]);
    }
  }

  const keywords = [
    '牛顿第二定律',
    '动量守恒',
    '能量守恒',
    '洛伦兹力',
    '法拉第',
    '定义域',
    '单调递增',
    '单调递减',
    '正弦定理',
    '余弦定理',
    '韦达定理',
    '下丘脑',
    '垂体',
    '抗利尿激素',
    '单一变量',
    '随机均分',
    '最后一次洗涤液',
    '半分钟',
    '不褪色',
    '不引入新杂质',
    'Ksp',
    'Kp',
    '电荷守恒',
    '同位',
    '非谓语',
  ];

  for (const kw of keywords) {
    if (clause.includes(kw) && groups.length < 4) {
      groups.push([kw]);
    }
  }

  if (groups.length === 0) {
    // Fallback extract crisp 2-4 char Chinese segments
    const cnPhrases = clause.match(/[\u4e00-\u9fa5]{2,5}/g) || [];
    for (const p of cnPhrases.slice(0, 3)) {
      if (!['因为', '所以', '因此', '答案', '解析', '可以', '得出', '或者'].includes(p)) {
        groups.push([p]);
      }
    }
  }
  return groups.length > 0 ? groups : [[clause.slice(0, 8).trim() || '关键结论']];
}

/**
 * Dynamically construct step-by-step scoring rubrics for any open-ended question in REAL_EXAMS / MUNICIPAL_MOCKS
 */
export function buildRubricForRealExamItem(item: RealExamItem): {
  steps: ScoringPointStep[];
  totalScore: number;
  sampleFlawed: string;
  sampleStandard: string;
  matchedGene?: QuestionGene;
} {
  const matchedGene = findMatchedGeneForItem(item);
  const rawAns =
    typeof item.a === 'string'
      ? item.a.trim()
      : Array.isArray(item.a)
        ? item.a.join(', ')
        : String(item.a ?? '').trim();
  const rawWhy = (item.why || '').trim();

  // Split by numbered subquestions `(1) ... (2) ...` or `；` / newlines
  let clauses: string[] = rawAns
    .split(/(?=\(\d+\))|(?=\n)|[；;]+/)
    .map((s: string) => s.trim())
    .filter((s: string) => s.length >= 2);

  if (clauses.length < 2 && rawWhy.length > 10) {
    const whyParts: string[] = rawWhy
      .split(/[；;。\n]+/)
      .map((s: string) => s.trim())
      .filter((s: string) => s.length >= 6)
      .slice(0, 3);
    clauses = [...clauses, ...whyParts].slice(0, 4);
  }

  if (clauses.length === 0) {
    clauses = [rawAns || rawWhy || '写出核心结论与规范表达式'];
  }

  const basePts =
    item.subj === 'phy'
      ? 12
      : item.subj === 'chem'
        ? 12
        : item.subj === 'math'
          ? 12
          : item.subj === 'bio'
            ? 10
            : item.subj === 'chinese'
              ? 6
              : 15;

  const limitedClauses = clauses.slice(0, 4);
  const perStepPts = Math.max(2, Math.round(basePts / limitedClauses.length));

  const subjDeductionHint: Record<RealExamItem['subj'], string> = {
    phy: '物理大题若只写结果数值而缺少原始定律方程、正方向/临界判据或单位，直接扣步骤分。',
    chem: '化学大题常见扣分：方程式漏写沉淀/气体符号、离子未配平、实验/流程答因未具体到试剂或“不引入新杂质”。',
    bio: '生物简答常见扣分：因果链缺桥接词、激素/细胞主体张冠李戴、实验缺“随机均分/等量/相同且适宜”。',
    math: '数学解答常见扣分：缺定义域、未检 n=1 或斜率不存在、导数/解三角形约去因子未交待非零符号。',
    chinese: '语文主观常见扣分：仅贴手法或性格空标签而未紧扣原文具体分析，文言漏补主语或意译未直译实词。',
    english: '英语写作与填空常见扣分：语法未分清谓语与非谓语、写作只贴空洞形容词而缺动作感官细节。',
  };

  const steps: ScoringPointStep[] = limitedClauses.map((clause: string, idx: number) => {
    const cues = extractCuesFromClause(clause);
    return {
      id: `${item.id}-rub-${idx + 1}`,
      order: idx + 1,
      title: `采分点 ${idx + 1}：${clause.length > 34 ? `${clause.slice(0, 34)}…` : clause}`,
      points: perStepPts,
      standardExpression: clause,
      keywordGroups: cues,
      minGroupsToFull: Math.max(1, Math.min(2, cues.length)),
      deductionNote: matchedGene?.motherRubric[idx]?.deductionNote || subjDeductionHint[item.subj],
    };
  });

  const totalScore = steps.reduce((s, st) => s + st.points, 0);
  const sampleStandard = rawAns
    ? `${rawAns}${rawWhy ? `\n（阅卷逻辑：${rawWhy.slice(0, 120)}）` : ''}`
    : rawWhy;

  // Synthesize realistic flawed answer (keeps rough result/idea, strips formal cues)
  const flawedSnippet =
    matchedGene?.sampleFlawedAnswer && rawAns.length < 15
      ? matchedGene.sampleFlawedAnswer
      : `${limitedClauses[0]?.slice(0, 18) || '思路大致对'}（跳步未写原始条件与关键规范术语，结果直接略写）`;

  return {
    steps,
    totalScore,
    sampleFlawed: flawedSnippet,
    sampleStandard: sampleStandard || '请参考上方标准采分步骤逐条作答。',
    matchedGene,
  };
}
