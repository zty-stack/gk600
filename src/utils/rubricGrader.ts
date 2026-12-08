import {
  GraderEvaluationResult,
  QuestionGene,
  RealExamItem,
  RubricUpgradeSuggestion,
  ScoringBubbleTone,
  ScoringPointDiagnosisType,
  ScoringPointStep,
  StepGradeResult,
  SubjectKey,
} from '../types/workbench';
import { findMatchedGeneForItem } from '../data/questionGenes';

export interface SubjectRubricPreset {
  id: string;
  subj: SubjectKey;
  label: string;
  questionStem: string;
  standardAnswer: string;
  sampleSkippedAnswer: string;
  sampleFlawedAnswer: string;
  sampleStandardAnswer: string;
  steps: ScoringPointStep[];
}

export const DIAGNOSIS_META: Record<
  ScoringPointDiagnosisType,
  {
    label: '命中' | '缺条件' | '书写不规范' | '跳步';
    tone: ScoringBubbleTone;
    shortTag: string;
  }
> = {
  hit: { label: '命中', tone: 'green', shortTag: '命中给全分' },
  missing_condition: { label: '缺条件', tone: 'yellow', shortTag: '缺适用条件' },
  format_flaw: { label: '书写不规范', tone: 'yellow', shortTag: '规范瑕疵' },
  skip_step: { label: '跳步', tone: 'red', shortTag: '跳步扣过程分' },
};

const STAGE_TITLES_BY_SUBJ: Record<SubjectKey, string[]> = {
  phy: ['建模/受力分析', '原始方程', '代入求解', '结论含单位'],
  chem: ['原理/物质定位', '配平与反应条件', '定量与因果推导', '规范表达与符号'],
  bio: ['主体/实验定位', '配子/对照变量', '因果桥接推导', '完整结论与比例'],
  math: ['定义域与特例边界', '核心通法方程', '推理演算消元', '结论区间规范'],
  chinese: ['核心观点定位', '原文文本支撑', '语境效果拆解', '主旨情感落地'],
  english: ['框架与首句衔接', '动作与感官细节', '高级句式与非谓语', '主旨回扣升华'],
};

const DEFAULT_STRICT_RULES_BY_SUBJ: Record<SubjectKey, string[]> = {
  phy: [
    '需写明研究对象与过程适用条件（如合外力为零、仅重力做功、正方向）',
    '必须写原始公式，合并式不给过程分',
    '代入已知量过程需有物理量符号衔接，不可凭空跳数',
    '最终结果须带国际制单位与方向/状态说明',
  ],
  chem: [
    '需指明具体反应物/试剂名称，不可用“某物质”笼统代替',
    '化学/离子方程式必须配平并写明反应条件（△/高温/催化剂/可逆号）',
    '计算过程需体现物质的量转化与过量判断或单位换算（如 10^-30）',
    '沉淀/气体符号（↓/↑）及终态结论表述必须完整规范',
  ],
  bio: [
    '须写明亲本 P 基因型与表现型，或实验“生理状态相同且随机均分”',
    '遗传图解必须完整写出配子类型及比例，不可跳过配子直接写 F1',
    '代谢/稳态因果须兼顾“去路变化 + 另一路短时仍继续进行”双边链条',
    '最终表现型比例或探究性实验双分支结论不可残缺',
  ],
  math: [
    '函数/导数题先写定义域，数列作差先验 n=1，直线设式考虑斜率不存在',
    '须写出核心原始定理公式或构造函数表达式，禁用超纲洛必达代替证明',
    '关键消元与分类讨论临界点需有等式或不等式依据',
    '解集/取值范围须写规范区间与端点开闭，均值不等式需验等号成立',
  ],
  chinese: [
    '观点句必须明确回应题干设问，不可含糊两可',
    '观点必须有原文具体词句或细节作为文本支撑，空贴标签不给全分',
    '手法/人物分析须落实到表达效果或心理变化层面',
    '主旨/情感总结须扣合文章深层立意与时代语境',
  ],
  english: [
    '续写需紧扣所给段首句语境推进情节，不可另起炉灶',
    '用具体动作与感官神态描写代替干瘪情绪形容词（如 very nervous）',
    '注意时态一致与非谓语动词句法，避免双谓语语法硬伤',
    '结尾需自然回扣前文伏笔与正向主题升华',
  ],
};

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
): { text: string; matched: boolean; tone?: ScoringBubbleTone }[] {
  if (!studentText.trim()) return [];
  const uniqueTokens = Array.from(
    new Set(
      allMatchedTokens
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 || Array.from(t).some((ch) => ch.charCodeAt(0) > 127))
    )
  ).sort((a, b) => b.length - a.length);

  if (uniqueTokens.length === 0) {
    return [{ text: studentText, matched: false }];
  }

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

  const segments: { text: string; matched: boolean; tone?: ScoringBubbleTone }[] = [];
  let curMatched = Boolean(marks[0]);
  let buf = studentText[0] ?? '';
  for (let i = 1; i < studentText.length; i++) {
    const ch = studentText[i] ?? '';
    const mFlag = Boolean(marks[i]);
    if (mFlag === curMatched) {
      buf += ch;
    } else {
      segments.push({
        text: buf,
        matched: curMatched,
        tone: curMatched ? 'green' : undefined,
      });
      curMatched = mFlag;
      buf = ch;
    }
  }
  segments.push({
    text: buf,
    matched: curMatched,
    tone: curMatched ? 'green' : undefined,
  });
  return segments;
}

function findBestLineForTokens(
  lines: string[],
  tokens: string[],
  fallbackIdx: number
): number {
  if (lines.length === 0) return 0;
  if (tokens.length === 0) {
    return Math.min(lines.length - 1, Math.max(0, fallbackIdx));
  }
  let bestLine = Math.min(lines.length - 1, Math.max(0, fallbackIdx));
  let bestHits = 0;
  lines.forEach((line, idx) => {
    const lineNorm = normalizeForMatch(line);
    const lineCompact = compactNoSpace(line);
    let hits = 0;
    for (const tok of tokens) {
      if (tokenMatches(lineNorm, lineCompact, tok)) {
        hits += 1;
      }
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestLine = idx;
    }
  });
  return bestLine;
}

function inferDiagnosisForStep(opts: {
  step: ScoringPointStep;
  trimmed: string;
  studentNorm: string;
  studentCompact: string;
  groupsHit: number;
  threshold: number;
  cueMissed: boolean;
  conditionMissed: boolean;
  shortcutHit: string | null;
  hasLaterOrNumericResult: boolean;
  subj?: SubjectKey;
}): ScoringPointDiagnosisType {
  const {
    step,
    trimmed,
    groupsHit,
    threshold,
    cueMissed,
    conditionMissed,
    shortcutHit,
    hasLaterOrNumericResult,
  } = opts;

  if (!trimmed) return 'skip_step';
  if (shortcutHit) return 'skip_step';
  if (groupsHit === 0) return 'skip_step';

  // If raw formula is required and student only wrote numeric answer without '=' or raw symbols
  if (
    step.strictRule?.includes('原始公式') &&
    groupsHit < threshold &&
    hasLaterOrNumericResult &&
    !/=|ma|mg|mv|1\/2|动量|动能|牛顿/i.test(opts.studentCompact)
  ) {
    return 'skip_step';
  }

  if (conditionMissed) return 'missing_condition';
  if (cueMissed) return 'format_flaw';

  if (groupsHit >= threshold) {
    return 'hit';
  }

  // Partial hit: classify between missing_condition vs format_flaw by step semantics
  const combinedHint = `${step.title} ${step.stageLabel || ''} ${step.deductionNote} ${step.strictRule || ''}`;
  if (/条件|对象|正方向|定义域|配子|文本|支撑|分支|对照/.test(combinedHint)) {
    return 'missing_condition';
  }
  return 'format_flaw';
}

export function gradeStudentAnswer(
  studentText: string,
  steps: ScoringPointStep[],
  manualOverrides?: Record<string, 'full' | 'partial' | 'zero'>,
  subj?: SubjectKey
): GraderEvaluationResult {
  const totalScore = steps.reduce((s, st) => s + st.points, 0);
  const trimmed = studentText.trim();
  const studentNorm = normalizeForMatch(trimmed);
  const studentCompact = compactNoSpace(trimmed);
  const lines = trimmed ? trimmed.split(/\n+/) : [];
  const hasLaterOrNumericResult = /\d/.test(studentCompact);

  const stepResults: StepGradeResult[] = [];
  const allMatchedTokens: string[] = [];
  const triggeredDeductions: string[] = [];
  const upgradeSuggestions: RubricUpgradeSuggestion[] = [];

  steps.forEach((step, idx) => {
    const matchedTokens: string[] = [];
    const missingHints: string[] = [];
    const missingConditions: string[] = [];
    const missingFormats: string[] = [];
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

      if (step.conditionCues && step.conditionCues.length > 0) {
        for (const cond of step.conditionCues) {
          if (tokenMatches(studentNorm, studentCompact, cond)) {
            matchedTokens.push(cond);
          } else {
            missingConditions.push(cond);
            missingHints.push(`条件「${cond}」`);
          }
        }
      }

      if (step.numericOrFormulaCue && step.numericOrFormulaCue.length > 0) {
        let cueHits = 0;
        for (const cue of step.numericOrFormulaCue) {
          if (tokenMatches(studentNorm, studentCompact, cue)) {
            cueHits += 1;
            matchedTokens.push(cue);
          } else {
            missingFormats.push(cue);
            missingHints.push(`必备符号/单位「${cue}」`);
          }
        }
        if (cueHits === 0 && groupsHit > 0) {
          groupsHit = Math.max(1, groupsHit - 1);
        }
      }
    } else {
      for (const group of step.keywordGroups) {
        if (group[0]) missingHints.push(group[0]);
      }
    }

    const shortcutHit =
      trimmed.length > 0 && step.mergedShortcutPatterns
        ? step.mergedShortcutPatterns.find((p) =>
            tokenMatches(studentNorm, studentCompact, p)
          ) || null
        : null;

    const totalGroups = Math.max(1, step.keywordGroups.length);
    const threshold = step.minGroupsToFull ?? totalGroups;
    const cueMissed =
      trimmed.length > 0 &&
      Boolean(step.numericOrFormulaCue?.length) &&
      missingFormats.length > 0;
    const conditionMissed =
      trimmed.length > 0 &&
      Boolean(step.conditionCues?.length) &&
      missingConditions.length > 0;

    let diagnosis = inferDiagnosisForStep({
      step,
      trimmed,
      studentNorm,
      studentCompact,
      groupsHit,
      threshold,
      cueMissed,
      conditionMissed,
      shortcutHit,
      hasLaterOrNumericResult,
      subj,
    });

    let status: 'full' | 'partial' | 'zero' =
      diagnosis === 'hit'
        ? 'full'
        : diagnosis === 'skip_step'
          ? 'zero'
          : 'partial';

    const ov = manualOverrides?.[step.id];
    if (ov) {
      status = ov;
      diagnosis = ov === 'full' ? 'hit' : ov === 'partial' ? 'format_flaw' : 'skip_step';
    }

    const diagMeta = DIAGNOSIS_META[diagnosis];
    const bubbleTone = diagMeta.tone;
    const diagnosisLabel = diagMeta.label;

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

    const stageName = step.stageLabel || step.title;
    const stepNoBadge = `第${['①', '②', '③', '④', '⑤', '⑥'][step.order - 1] || step.order}步`;
    const ruleTail = step.strictRule ? `（细则红线：${step.strictRule}）` : '';

    let reason: string;
    let whyDeducted: string;
    let upgradeSuggestion =
      step.upgradeTip ||
      `建议按标答规范改写为：「${step.standardExpression}」${step.strictRule ? `，务必落实“${step.strictRule}”。` : '。'}`;

    if (!trimmed) {
      reason = '尚未作答，暂未踩中该采分点关键词。';
      whyDeducted = '等待输入或上传作答图片后，系统将逐点比对并定位扣分原因。';
    } else if (diagnosis === 'hit') {
      reason = `已命中关键采分要素（${matchedTokens.slice(0, 3).join(' · ') || stageName}），全额给分。`;
      whyDeducted = `${stepNoBadge}「${stageName}」表述完整且符合阅卷规范，得满 ${step.points} 分，无扣分。`;
      upgradeSuggestion = '本步已达标答水准，考场继续保持原始公式与单位/条件同行写清的习惯。';
    } else if (diagnosis === 'skip_step') {
      const shortcutNote = shortcutHit
        ? `检测到合并式/二级结论「${shortcutHit}」，未写原始方程`
        : hasLaterOrNumericResult
          ? '只写结果或跳步略写，未写出本步原始表达式/关键推导'
          : `未检测到核心采分要素（缺少 ${missingHints.slice(0, 2).join('、')}）`;
      whyDeducted = `${stepNoBadge}（${stageName}）${shortcutNote}，按细则扣过程分（-${lostPoints} 分）${ruleTail}。`;
      reason = whyDeducted;
      triggeredDeductions.push(`【${stepNoBadge} ${stageName} · 跳步】-${lostPoints}分：${whyDeducted}`);
    } else if (diagnosis === 'missing_condition') {
      const missingStr =
        missingConditions.length > 0
          ? missingConditions.slice(0, 2).join('、')
          : missingHints.slice(0, 2).join('、');
      whyDeducted = `${stepNoBadge}（${stageName}）主体有涉及，但未交代适用条件/关键依据（缺 ${missingStr}），按细则扣条件分（-${lostPoints} 分）${ruleTail}。`;
      reason = whyDeducted;
      triggeredDeductions.push(`【${stepNoBadge} ${stageName} · 缺条件】-${lostPoints}分：${whyDeducted}`);
    } else {
      const fmtStr =
        missingFormats.length > 0
          ? `缺少规范符号/单位 ${missingFormats.slice(0, 2).join('、')}`
          : `表达不够规范（缺 ${missingHints.slice(0, 2).join('、')}）`;
      whyDeducted = `${stepNoBadge}（${stageName}）方向正确但书写不规范：${fmtStr}，按细则扣规范分（-${lostPoints} 分）${ruleTail}。`;
      reason = whyDeducted;
      triggeredDeductions.push(`【${stepNoBadge} ${stageName} · 书写不规范】-${lostPoints}分：${whyDeducted}`);
    }

    if (trimmed && diagnosis !== 'hit') {
      upgradeSuggestions.push({
        stepId: step.id,
        stepOrder: step.order,
        stageLabel: stageName,
        diagnosisLabel,
        currentGap: whyDeducted,
        upgradedExpression: step.standardExpression,
        ruleRef: step.strictRule || step.deductionNote,
      });
    }

    const matchedLineHint = findBestLineForTokens(lines, matchedTokens, idx);

    allMatchedTokens.push(...matchedTokens);
    stepResults.push({
      step,
      status,
      diagnosis,
      diagnosisLabel,
      bubbleTone,
      earnedPoints,
      lostPoints,
      matchedTokens,
      missingHints,
      reason,
      whyDeducted,
      upgradeSuggestion,
      matchedLineHint,
    });
  });

  const earnedScore = stepResults.reduce((s, r) => s + r.earnedPoints, 0);
  const deductedScore = Math.max(0, totalScore - earnedScore);
  const scoreRatioPct = totalScore > 0 ? Math.round((earnedScore / totalScore) * 100) : 0;

  let summaryVerdict = '请先输入作答、粘贴/上传作答图片，或点击示例答法开始采分诊断。';
  let overallUpgradeAdvice = '建议先完成作答输入，再查看逐点扣分诊断与标答升格方案。';

  if (trimmed) {
    const skipCount = stepResults.filter((r) => r.diagnosis === 'skip_step').length;
    const warnCount = stepResults.filter(
      (r) => r.diagnosis === 'missing_condition' || r.diagnosis === 'format_flaw'
    ).length;

    if (scoreRatioPct >= 90 && skipCount === 0 && warnCount === 0) {
      summaryVerdict = '阅卷判定：全采分点命中（过程完整、原始方程与条件单位闭环，满分规范卷）。';
      overallUpgradeAdvice = '作答已达到高考阅卷满分规范，无需额外补写；建议对照红线规则保持稳定输出。';
    } else if (skipCount > 0) {
      summaryVerdict = `阅卷判定：存在 ${skipCount} 处跳步失分${warnCount > 0 ? ` + ${warnCount} 处条件/书写瑕疵` : ''}——属于“会做但白丢过程分”的高危失分结构。`;
      overallUpgradeAdvice = `优先补齐标红的跳步环节：${upgradeSuggestions
        .map((u) => `第${u.stepOrder}步【${u.stageLabel}】`)
        .join('、')}；先写原始公式与前提条件，再代数求值并加单位。`;
    } else {
      summaryVerdict = `阅卷判定：思路基本到位，但存在 ${warnCount} 处缺条件或书写不规范，共被扣 -${deductedScore} 分。`;
      overallUpgradeAdvice = `补全标黄气泡对应的条件与规范符号即可原地提回 ${deductedScore} 分。`;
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
    upgradeSuggestions,
    overallUpgradeAdvice,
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
    '动能定理',
    '机械能守恒',
    '洛伦兹力',
    '法拉第',
    '受力分析',
    '合外力',
    '正方向',
    '定义域',
    '单调递增',
    '单调递减',
    '正弦定理',
    '余弦定理',
    '韦达定理',
    '下丘脑',
    '垂体',
    '抗利尿激素',
    '配子',
    '表现型',
    '基因型',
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
    const cnPhrases = clause.match(/[\u4e00-\u9fa5]{2,5}/g) || [];
    for (const p of cnPhrases.slice(0, 3)) {
      if (!['因为', '所以', '因此', '答案', '解析', '可以', '得出', '或者'].includes(p)) {
        groups.push([p]);
      }
    }
  }
  return groups.length > 0 ? groups : [[clause.slice(0, 8).trim() || '关键结论']];
}

function inferUnitOrFormatCues(clause: string, subj: SubjectKey): string[] | undefined {
  const cues: string[] = [];
  const unitMatches = clause.match(/(m\/s\^?2|m\/s|kg|N·s|J|V|A|Ω|T|mol\/L|mol|kJ\/mol|g\/cm\^?3|m(?![a-zA-Z])|s(?![a-zA-Z]))/g);
  if (unitMatches && unitMatches.length > 0) {
    cues.push(unitMatches[0]);
  }
  if (subj === 'chem') {
    if (clause.includes('↑')) cues.push('↑');
    if (clause.includes('↓')) cues.push('↓');
  }
  return cues.length > 0 ? Array.from(new Set(cues)) : undefined;
}

function inferConditionCues(clause: string, subj: SubjectKey, stageIdx: number): string[] | undefined {
  if (subj === 'phy' && stageIdx === 0) {
    const first = ['受力', '隔离', '光滑', '合外力', '正方向', '仅重力', '临界', '共速'].find((k) =>
      clause.includes(k)
    );
    return first ? [first] : undefined;
  }
  if (subj === 'chem' && /反应|方程|条件|加热|高温|催化剂|酸化/.test(clause)) {
    const first = ['高温', '加热', '△', '催化剂', '浓', '稀', '酸化'].find((k) =>
      clause.includes(k)
    );
    return first ? [first] : undefined;
  }
  if (subj === 'bio' && /配子|遗传|图解|对照|随机/.test(clause)) {
    const first = ['配子', '随机均分', '等量', '相同且适宜'].find((k) => clause.includes(k));
    return first ? [first] : undefined;
  }
  if (subj === 'chinese' && /原文|文中|如“|“/.test(clause)) {
    return ['“'];
  }
  return undefined;
}

/**
 * Built-in subject rubric presets (featuring the canonical Physics 4-step 10-point example + Chem/Bio/Chinese/Math/English)
 */
export const SUBJECT_RUBRIC_PRESETS: SubjectRubricPreset[] = [
  {
    id: 'preset-phy-10',
    subj: 'phy',
    label: '物理大题示范（10分）：①建模受力2分 → ②原始方程3分 → ③代入求解3分 → ④结论含单位2分',
    questionStem:
      '质量 m = 2 kg 的小物块静止于光滑水平面上，在水平恒力 F = 10 N 作用下从静止开始运动，经 t = 3 s 撤去外力。求：(1) 恒力作用期间物块的加速度大小；(2) 第 3 s 末物块的速度大小与位移大小。',
    standardAnswer:
      '① 建模/受力分析（2分）：以物块为研究对象，水平方向仅受恒力 F，竖直方向重力与支持力平衡，取力 F 方向为正方向；\n② 原始方程（3分）：由牛顿第二定律 F = ma；匀变速速度公式 v = at、位移公式 x = 1/2 a t^2；\n③ 代入求解（3分）：a = 10 / 2 = 5，v = 5 × 3 = 15，x = 1/2 × 5 × 3^2 = 22.5；\n④ 结论含单位（2分）：a = 5 m/s^2，v = 15 m/s（方向沿 F 方向），x = 22.5 m。',
    sampleSkippedAnswer:
      '以物块为研究对象，水平受恒力 F。\nv = (F/m)t = 15\nx = 22.5 m',
    sampleFlawedAnswer:
      '物块水平受恒力 F 作用。\nF = ma\n代入得 a = 5，v = at = 15，x = 1/2 a t^2 = 22.5\n所以 a = 5，v = 15，x = 22.5',
    sampleStandardAnswer:
      '以物块为研究对象，水平方向仅受恒力 F，取力 F 方向为正方向。\n由牛顿第二定律原始方程 F = ma，及运动学公式 v = at、x = 1/2 a t^2。\n代入数据解得 a = 10/2 = 5，v = 5×3 = 15，x = 1/2×5×9 = 22.5。\n结论：a = 5 m/s^2，v = 15 m/s（沿 F 正方向），x = 22.5 m。',
    steps: [
      {
        id: 'preset-phy-s1',
        order: 1,
        stageLabel: '建模/受力分析',
        title: '① 建模/受力分析（2 分）',
        points: 2,
        standardExpression: '以物块为研究对象，水平方向仅受恒力 F（重力与支持力平衡），取 F 方向为正方向',
        keywordGroups: [['物块', '研究对象', '受力'], ['恒力 F', '受恒力', 'F']],
        conditionCues: ['正方向', '水平', '仅受'],
        minGroupsToFull: 2,
        strictRule: '必须交代研究对象、受力情况与公式适用条件（如正方向/合外力）',
        upgradeTip: '在开头补写“以物块为研究对象，水平仅受恒力 F，取 F 方向为正方向”，明确力学模型前提。',
        deductionNote: '未交代受力对象与公式适用条件（正方向/光滑无摩擦）直接扣条件分。',
      },
      {
        id: 'preset-phy-s2',
        order: 2,
        stageLabel: '原始方程',
        title: '② 原始方程（3 分）',
        points: 3,
        standardExpression: 'F = ma；v = at；x = 1/2 a t^2',
        keywordGroups: [['F = ma', 'ma = F', '牛顿第二定律'], ['v = at', 'x = 1/2', 'at^2']],
        minGroupsToFull: 2,
        mergedShortcutPatterns: ['v=(F/m)t', 'v=Ft/m', '1/2(F/m)t^2', '直接得'],
        strictRule: '必须写原始公式，合并式不给过程分',
        upgradeTip: '拆出原始方程“F = ma”、“v = at”、“x = 1/2 a t^2”，禁止写 v = (F/m)t 这类合并变形式。',
        deductionNote: '第②步只写结果或合并式未写原始方程，按细则扣过程分。',
      },
      {
        id: 'preset-phy-s3',
        order: 3,
        stageLabel: '代入求解',
        title: '③ 代入求解（3 分）',
        points: 3,
        standardExpression: 'a = 10/2 = 5；v = 5×3 = 15；x = 1/2 × 5 × 3^2 = 22.5',
        keywordGroups: [['5'], ['15'], ['22.5']],
        minGroupsToFull: 2,
        strictRule: '须体现由原始量代入求得中间加速度 a 与目标量数值',
        upgradeTip: '补全“a = 10/2 = 5，v = 5×3 = 15，x = 22.5”的逐步代入过程。',
        deductionNote: '跳过中间量 a 直接写最终数字，若最终结果出错将全步失分。',
      },
      {
        id: 'preset-phy-s4',
        order: 4,
        stageLabel: '结论含单位',
        title: '④ 结论含单位（2 分）',
        points: 2,
        standardExpression: 'a = 5 m/s^2，v = 15 m/s（沿 F 方向），x = 22.5 m',
        keywordGroups: [['15', '22.5']],
        numericOrFormulaCue: ['m/s', 'm'],
        minGroupsToFull: 1,
        strictRule: '物理量最终结论必须完整标明国际单位与矢量方向',
        upgradeTip: '在数值后补齐完整单位（a = 5 m/s^2，v = 15 m/s，x = 22.5 m）并说明方向。',
        deductionNote: '结论漏写单位 m/s^2、m/s 或 m，按规范细则扣 1~2 分。',
      },
    ],
  },
  {
    id: 'preset-chem-10',
    subj: 'chem',
    label: '化学大题示范（10分）：原理定位2分 → 配平与反应条件3分 → 定量因果3分 → 规范符号2分',
    questionStem:
      '工业用 MnO2 与浓盐酸共热制取氯气，并检验沉淀洗涤是否干净。写出核心反应方程式及沉淀洗涤检验标准步骤。',
    standardAnswer:
      '① 原理定位（2分）：浓盐酸作还原剂被 MnO2 氧化为 Cl2；\n② 配平与反应条件（3分）：MnO2 + 4HCl(浓) ==(△)== MnCl2 + Cl2↑ + 2H2O（须标浓、△、配平系数 4 和 2）；\n③ 洗涤检验操作（3分）：取少量最后一次洗涤液于试管中，先滴加稀 HNO3 酸化，再滴加 AgNO3 溶液；\n④ 现象与结论（2分）：若无白色沉淀产生，证明沉淀已洗涤干净（标 Cl2↑）。',
    sampleSkippedAnswer:
      'MnO2 + HCl = MnCl2 + Cl2 + H2O\n直接加硝酸银看有没有沉淀。',
    sampleFlawedAnswer:
      '浓盐酸被氧化。\nMnO2 + 4HCl = MnCl2 + Cl2 + 2H2O\n取洗涤液加稀硝酸和 AgNO3，无白色沉淀则洗净。',
    sampleStandardAnswer:
      '浓盐酸被 MnO2 氧化生成 Cl2。\nMnO2 + 4HCl(浓) ==(△)== MnCl2 + Cl2↑ + 2H2O。\n取少量最后一次洗涤液于试管中，先加稀硝酸酸化，再滴加 AgNO3 溶液，若无白色沉淀产生，说明已洗净。',
    steps: [
      {
        id: 'preset-chem-s1',
        order: 1,
        stageLabel: '原理/物质定位',
        title: '① 原理/物质定位（2 分）',
        points: 2,
        standardExpression: '浓盐酸被 MnO2 氧化为 Cl2',
        keywordGroups: [['浓盐酸', 'HCl(浓)', 'MnO2'], ['Cl2', '氧化']],
        minGroupsToFull: 1,
        strictRule: '必须点明“浓”盐酸及具体氧化还原主体',
        upgradeTip: '明确写明反应物为“HCl(浓)”而非稀盐酸。',
        deductionNote: '未区分浓/稀盐酸或笼统写“发生反应”扣原理分。',
      },
      {
        id: 'preset-chem-s2',
        order: 2,
        stageLabel: '配平与反应条件',
        title: '② 方程式配平与反应条件（3 分）',
        points: 3,
        standardExpression: 'MnO2 + 4HCl(浓) ==(△)== MnCl2 + Cl2↑ + 2H2O',
        keywordGroups: [['4HCl', '2H2O'], ['MnCl2', 'Cl2']],
        conditionCues: ['△', '加热', '浓'],
        numericOrFormulaCue: ['↑'],
        minGroupsToFull: 2,
        strictRule: '未配平/未写反应条件（△/浓）及气体符号 ↑ 不给全分',
        upgradeTip: '补全系数 4HCl(浓) 与 2H2O，并在等号上标注“△”或“加热”，Cl2 后标“↑”。',
        deductionNote: '化学“未配平/未写反应条件”属于硬性红线，漏配平直接扣 2~3 分。',
      },
      {
        id: 'preset-chem-s3',
        order: 3,
        stageLabel: '洗涤检验操作',
        title: '③ 取最后一次洗涤液与酸化检测（3 分）',
        points: 3,
        standardExpression: '取少量最后一次洗涤液，先加稀硝酸酸化，再滴加 AgNO3 溶液',
        keywordGroups: [['最后一次洗涤液'], ['稀硝酸', 'HNO3', 'AgNO3', '硝酸银']],
        conditionCues: ['最后一次洗涤液'],
        minGroupsToFull: 2,
        strictRule: '必须写明“最后一次洗涤液”与酸化试剂，不可笼统写“取洗涤液”',
        upgradeTip: '把“取洗涤液”升格为“取少量最后一次洗涤液于试管中，先滴加稀硝酸酸化，再滴加 AgNO3 溶液”。',
        deductionNote: '漏写“最后一次洗涤液”扣过程规范分。',
      },
      {
        id: 'preset-chem-s4',
        order: 4,
        stageLabel: '现象与结论',
        title: '④ 现象与洗净结论（2 分）',
        points: 2,
        standardExpression: '若无白色沉淀产生，证明沉淀已洗涤干净',
        keywordGroups: [['无白色沉淀', '没有白色沉淀'], ['已洗净', '洗涤干净', '洗干净']],
        minGroupsToFull: 2,
        strictRule: '现象与结论必须一一对应闭合',
        upgradeTip: '完整写出“若无白色沉淀产生，证明已洗涤干净”。',
        deductionNote: '只说现象不写结论或只写结论不写现象扣 1~2 分。',
      },
    ],
  },
  {
    id: 'preset-bio-10',
    subj: 'bio',
    label: '生物大题示范（10分）：亲本P定位2分 → 遗传图解配子3分 → 推导比例3分 → 表型结论2分',
    questionStem:
      '用黄色圆粒豌豆（YyRr）与绿色皱粒豌豆（yyrr）测交，绘制规范遗传图解并写出 F1 基因型与表现型比例。',
    standardAnswer:
      '① 亲本 P（2分）：P：YyRr（黄圆）× yyrr（绿皱）；\n② 配子（3分）：配子：YR、Yr、yR、yr（1:1:1:1） 与 yr；\n③ 箭头与 F1 基因型（3分）：↓ F1 基因型为 YyRr : Yyrr : yyRr : yyrr = 1:1:1:1；\n④ 表现型及比例（2分）：表现型及比例为黄圆 : 黄皱 : 绿圆 : 绿皱 = 1:1:1:1。',
    sampleSkippedAnswer:
      'P：YyRr × yyrr\nF1：YyRr : Yyrr : yyRr : yyrr = 1:1:1:1。',
    sampleFlawedAnswer:
      'P：YyRr × yyrr\n配子：YR、Yr、yR、yr 与 yr\nF1：YyRr : Yyrr : yyRr : yyrr = 1:1:1:1\n表现型 1:1:1:1',
    sampleStandardAnswer:
      'P：YyRr（黄圆）× yyrr（绿皱）\n↓\n配子：YR、Yr、yR、yr（1:1:1:1） 与 yr\n↓\nF1 基因型：YyRr : Yyrr : yyRr : yyrr = 1:1:1:1\n表现型及比例：黄圆 : 黄皱 : 绿圆 : 绿皱 = 1:1:1:1。',
    steps: [
      {
        id: 'preset-bio-s1',
        order: 1,
        stageLabel: '亲本P定位',
        title: '① 亲本 P 基因型与表现型（2 分）',
        points: 2,
        standardExpression: 'P：YyRr（黄圆）× yyrr（绿皱）',
        keywordGroups: [['YyRr', 'yyrr'], ['黄圆', '绿皱']],
        conditionCues: ['P', '×'],
        minGroupsToFull: 2,
        strictRule: '须标注亲本符号 P、杂交符号 × 及表现型文字',
        upgradeTip: '在基因型后加括号注明表现型：P：YyRr（黄圆）× yyrr（绿皱）。',
        deductionNote: '漏写亲本符号 P 或表现型文字扣 1~2 分。',
      },
      {
        id: 'preset-bio-s2',
        order: 2,
        stageLabel: '配子环节',
        title: '② 写出配子种类及比例（3 分）',
        points: 3,
        standardExpression: '配子：YR、Yr、yR、yr（1:1:1:1） 与 yr',
        keywordGroups: [['配子'], ['YR', 'Yr', 'yR', 'yr']],
        minGroupsToFull: 2,
        strictRule: '生物“遗传图解漏配子”直接按细则扣掉图解过程分',
        upgradeTip: '在 P 与 F1 之间必须单列一行“配子：YR、Yr、yR、yr（1:1:1:1） 与 yr”并用箭头 ↓ 连接。',
        deductionNote: '生物“遗传图解漏配子”属高频必扣项，跳过配子直接写 F1 扣 3 分。',
      },
      {
        id: 'preset-bio-s3',
        order: 3,
        stageLabel: 'F1 基因型推导',
        title: '③ F1 基因型与比例（3 分）',
        points: 3,
        standardExpression: 'F1 基因型：YyRr : Yyrr : yyRr : yyrr = 1:1:1:1',
        keywordGroups: [['F1'], ['YyRr', 'Yyrr', 'yyRr', 'yyrr'], ['1:1:1:1']],
        minGroupsToFull: 3,
        strictRule: '须标明 F1 代符号并写出完整四类基因型及比例',
        upgradeTip: '补全 F1 基因型全部 4 种组合及比例 1:1:1:1。',
        deductionNote: '漏写 F1 符号或基因型比例残缺扣步骤分。',
      },
      {
        id: 'preset-bio-s4',
        order: 4,
        stageLabel: '表现型结论',
        title: '④ 表现型及比例（2 分）',
        points: 2,
        standardExpression: '表现型及比例：黄圆 : 黄皱 : 绿圆 : 绿皱 = 1:1:1:1',
        keywordGroups: [['表现型'], ['黄圆', '黄皱', '绿圆', '绿皱']],
        minGroupsToFull: 2,
        strictRule: '表现型须写出具体性状文字并对应比例，不可只写 1:1:1:1',
        upgradeTip: '明确列出“黄圆 : 黄皱 : 绿圆 : 绿皱 = 1:1:1:1”。',
        deductionNote: '只写“表现型 1:1:1:1”未写具体性状名称扣 1~2 分。',
      },
    ],
  },
  {
    id: 'preset-cn-6',
    subj: 'chinese',
    label: '语文主观示范（6分）：观点定位2分 → 原文文本支撑2分 → 效果拆解1分 → 主旨落地1分',
    questionStem:
      '分析文中“老槐树”这一意象的作用及作者情感（6分）。',
    standardAnswer:
      '① 观点定位（2分）：运用借物抒情/象征手法，将老槐树塑造为故乡的精神坐标；\n② 文本支撑（2分）：结合文中“树皮皲裂如祖父的手掌”“每次离家都在树下回望”等具体描写；\n③ 效果拆解（1分）：具象化时间沧桑与家族记忆的厚重感；\n④ 主旨落地（1分）：寄托了作者对故土深沉的眷恋与对传统根脉的守望。',
    sampleSkippedAnswer:
      '运用了象征手法，突出了时间流逝，表达了作者对故乡的思念。',
    sampleFlawedAnswer:
      '运用借物抒情与象征手法。\n体现了时间的沧桑感。\n表达了对故乡的深沉眷恋与守望。',
    sampleStandardAnswer:
      '运用借物抒情与象征手法，将老槐树写为故乡的精神坐标。\n如文中“树皮皲裂如祖父的手掌”及“每次离家都在树下回望”的细节，将时间沧桑与家族记忆具象化。\n最终寄托了作者对故土深沉的眷恋与对精神根脉的守望。',
    steps: [
      {
        id: 'preset-cn-s1',
        order: 1,
        stageLabel: '观点/手法定位',
        title: '① 观点/手法定位（2 分）',
        points: 2,
        standardExpression: '运用借物抒情/象征手法，塑造精神坐标',
        keywordGroups: [['借物抒情', '象征', '比喻'], ['坐标', '意象', '老槐树']],
        minGroupsToFull: 1,
        strictRule: '须准确定位艺术手法或意象作用',
        upgradeTip: '开头直接点明“运用借物抒情/象征手法”。',
        deductionNote: '未准确点明核心手法或观点模糊扣分。',
      },
      {
        id: 'preset-cn-s2',
        order: 2,
        stageLabel: '文本支撑',
        title: '② 原文文本依据支撑（2 分）',
        points: 2,
        standardExpression: '引用文中“树皮皲裂如祖父的手掌”“在树下回望”等具体文本词句',
        keywordGroups: [['文中', '细节', '树皮', '回望', '如']],
        conditionCues: ['“'],
        minGroupsToFull: 1,
        strictRule: '语文“观点无文本支撑”最多得一半分，必须引述或紧扣原文细节',
        upgradeTip: '在手法与情感之间补入原文具体细节引用（如“树皮皲裂如祖父的手掌”“在树下回望”），做到观点与文本互证。',
        deductionNote: '观点无文本支撑：只贴空洞术语标签而未结合原文词句拆解，按细则扣 2 分。',
      },
      {
        id: 'preset-cn-s3',
        order: 3,
        stageLabel: '效果拆解',
        title: '③ 语境表达效果拆解（1 分）',
        points: 1,
        standardExpression: '具象化时间沧桑与家族记忆的厚重感',
        keywordGroups: [['沧桑', '记忆', '厚重', '具象']],
        minGroupsToFull: 1,
        strictRule: '需说明文本细节如何产生审美或情感效果',
        upgradeTip: '补全“将时间沧桑与家族记忆具象化”。',
        deductionNote: '缺“效果分析桥梁”直接过渡到主旨扣 1 分。',
      },
      {
        id: 'preset-cn-s4',
        order: 4,
        stageLabel: '主旨落地',
        title: '④ 情感主旨落地（1 分）',
        points: 1,
        standardExpression: '寄托对故土的眷恋与对精神根脉的守望',
        keywordGroups: [['眷恋', '思念', '根脉', '守望']],
        minGroupsToFull: 1,
        strictRule: '情感概括需精准贴合文章深层立意',
        upgradeTip: '收束到“对故土的眷恋与精神根脉的守望”。',
        deductionNote: '情感拔高空泛或未收束主旨扣 1 分。',
      },
    ],
  },
];

/**
 * Parse ANY user-provided standard answer text into ordered ScoringPointStep[]
 */
export function parseCustomRubricFromText(opts: {
  subj: SubjectKey;
  standardAnswer: string;
  totalScore?: number;
  rubricId?: string;
}): ScoringPointStep[] {
  const { subj, standardAnswer, totalScore = 10, rubricId = 'custom' } = opts;
  const stageTitles = STAGE_TITLES_BY_SUBJ[subj];
  const strictRules = DEFAULT_STRICT_RULES_BY_SUBJ[subj];

  const rawLines = standardAnswer
    .split(/(?=[①②③④⑤⑥])|(?=\(\d+\))|(?=\n)|[；;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);

  const clauses = rawLines.length > 0 ? rawLines.slice(0, 6) : [standardAnswer.trim() || '写出规范解答过程'];
  const count = clauses.length;

  // Allocate integer points summing to totalScore (e.g. 2+3+3+2=10 for 4 steps)
  const weights =
    count === 4 && totalScore === 10
      ? [2, 3, 3, 2]
      : count === 4 && totalScore === 12
        ? [2, 4, 4, 2]
        : count === 4 && totalScore === 6
          ? [2, 2, 1, 1]
          : clauses.map((_, idx) => {
              const base = Math.floor(totalScore / count);
              const rem = totalScore % count;
              return base + (idx < rem ? 1 : 0);
            });

  return clauses.map((clause, idx) => {
    // Extract explicit points like (3分) or 3分 if user specified in standard answer
    const explicitPtMatch = clause.match(/[（(]?\s*(\d+)\s*分[）)]?/);
    const pts = explicitPtMatch ? Math.max(1, Number(explicitPtMatch[1])) : weights[idx] || 2;
    const cleanedExpr = clause
      .replace(/^[①②③④⑤⑥]\s*/, '')
      .replace(/^[^：:]{2,14}[（(]\d+分[)）][：:]\s*/, '')
      .trim();
    const stageLabel = stageTitles[idx] || `采分阶段 ${idx + 1}`;
    const cues = extractCuesFromClause(cleanedExpr);
    const strictRule = strictRules[idx] || strictRules[strictRules.length - 1];

    return {
      id: `${rubricId}-c-${idx + 1}`,
      order: idx + 1,
      stageLabel,
      title: `${['①', '②', '③', '④', '⑤', '⑥'][idx] || idx + 1} ${stageLabel}（${pts} 分）`,
      points: pts,
      standardExpression: cleanedExpr || clause,
      keywordGroups: cues,
      minGroupsToFull: Math.max(1, Math.min(2, cues.length)),
      numericOrFormulaCue: inferUnitOrFormatCues(cleanedExpr, subj),
      conditionCues: inferConditionCues(cleanedExpr, subj, idx),
      strictRule,
      upgradeTip: `请对照「${stageLabel}」规范补全：${cleanedExpr}`,
      deductionNote: `${strictRule}`,
    };
  });
}

/**
 * Dynamically construct ordered step-by-step scoring rubrics for any open-ended question in REAL_EXAMS / MUNICIPAL_MOCKS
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
      ? 10
      : item.subj === 'chem'
        ? 10
        : item.subj === 'math'
          ? 12
          : item.subj === 'bio'
            ? 10
            : item.subj === 'chinese'
              ? 6
              : 15;

  const limitedClauses = clauses.slice(0, 4);
  const stageTitles = STAGE_TITLES_BY_SUBJ[item.subj];
  const strictRules = DEFAULT_STRICT_RULES_BY_SUBJ[item.subj];

  const subjDeductionHint: Record<RealExamItem['subj'], string> = {
    phy: '物理大题必须写原始公式，合并式不给过程分；未交代公式适用条件或漏单位扣步骤分。',
    chem: '化学大题常见扣分：未配平/未写反应条件、漏写沉淀/气体符号、漏写“最后一次洗涤液”。',
    bio: '生物简答常见扣分：遗传图解漏配子、因果链缺桥接词、实验缺“随机均分/等量/相同且适宜”。',
    math: '数学解答常见扣分：缺定义域、未检 n=1 或斜率不存在、约去因子未交待非零符号。',
    chinese: '语文主观常见扣分：观点无文本支撑（空贴标签未引原文）、文言漏补主语或照抄原字。',
    english: '英语写作与填空常见扣分：分不清谓语与非谓语、写作只贴空洞形容词而缺动作细节。',
  };

  const steps: ScoringPointStep[] = limitedClauses.map((clause: string, idx: number) => {
    const base = Math.floor(basePts / limitedClauses.length);
    const rem = basePts % limitedClauses.length;
    const pts = Math.max(1, base + (idx < rem ? 1 : 0));
    const cues = extractCuesFromClause(clause);
    const stageLabel =
      matchedGene?.motherRubric[idx]?.stageLabel || stageTitles[idx] || `采分阶段 ${idx + 1}`;
    const strictRule =
      matchedGene?.motherRubric[idx]?.strictRule ||
      strictRules[idx] ||
      subjDeductionHint[item.subj];

    return {
      id: `${item.id}-rub-${idx + 1}`,
      order: idx + 1,
      stageLabel,
      title: `${['①', '②', '③', '④'][idx] || idx + 1} ${stageLabel}：${clause.length > 28 ? `${clause.slice(0, 28)}…` : clause}`,
      points: pts,
      standardExpression: clause,
      keywordGroups: cues,
      minGroupsToFull: Math.max(1, Math.min(2, cues.length)),
      numericOrFormulaCue: inferUnitOrFormatCues(clause, item.subj),
      conditionCues: inferConditionCues(clause, item.subj, idx),
      strictRule,
      upgradeTip: `补全「${stageLabel}」规范表达：${clause}`,
      deductionNote: matchedGene?.motherRubric[idx]?.deductionNote || strictRule,
    };
  });

  const totalScore = steps.reduce((s, st) => s + st.points, 0);
  const sampleStandard = rawAns
    ? `${rawAns}${rawWhy ? `\n（阅卷逻辑：${rawWhy.slice(0, 120)}）` : ''}`
    : rawWhy;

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
