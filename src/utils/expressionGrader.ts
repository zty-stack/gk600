import {
  ExpressionEvalResult,
  StemSentencePattern,
} from '../types/workbench';

function countChineseChars(s: string): number {
  return (s.match(/[\u4e00-\u9fa5]/g) || []).length;
}

export function evaluateChineseParagraph(text: string): ExpressionEvalResult {
  const clean = text.trim();
  const len = countChineseChars(clean);
  const matchedSignals: string[] = [];
  const missingSignals: string[] = [];

  const logicConnectors = ['并非', '而是', '正因如此', '由是观之', '因而', '故而', '不仅在于', '更在于'];
  const dialecticalMarkers = ['诚然', '固然', '然而', '但若', '诚然……然而', '哪怕', '纵使', '抑或'];
  const elevateWords = ['主体性', '边界', '试错', '定力', '工具', '张力', '温度', '底气', '锚', '守望', '深耕'];

  const hitLogic = logicConnectors.filter((k) => clean.includes(k));
  const hitDialect = dialecticalMarkers.filter((k) => clean.includes(k));
  const hitElevate = elevateWords.filter((k) => clean.includes(k));

  if (hitLogic.length > 0) matchedSignals.push(`因果过渡词(${hitLogic.slice(0, 3).join('·')})`);
  else missingSignals.push('缺少“并非…而是…/由是观之/更在于”等显性说理因果桥梁');

  if (hitDialect.length > 0) matchedSignals.push(`辩证让步词(${hitDialect.slice(0, 2).join('·')})`);
  else missingSignals.push('缺少“诚然…然而…/固然…但若…”辩证让步结构，易落入单向绝对化');

  if (hitElevate.length >= 2) matchedSignals.push(`思辨核心概念词(${hitElevate.slice(0, 3).join('·')})`);
  else missingSignals.push('核心词略显口水化，建议升级为“主体性/张力/定力/守望”等概念词');

  if (len >= 120) matchedSignals.push(`段落充实度(${len}字)`);
  else missingSignals.push('字数偏少（议论文主力阐释段建议 140–220 字，需有“引例+析理+回扣”）');

  let score = 36;
  score += Math.min(8, hitLogic.length * 3);
  score += Math.min(7, hitDialect.length * 3.5);
  score += Math.min(6, hitElevate.length * 2);
  if (len >= 120) score += 3;
  if (len < 50) score = Math.min(score, 32);
  score = Math.round(Math.max(25, Math.min(59, score)));

  const tierLabel =
    score >= 52
      ? '一类文升格档 (52–59/60)'
      : score >= 45
        ? '二类稳健说理档 (45–51/60)'
        : '三类基础表达档 (需加因果与让步)';

  const diagnosis =
    score >= 52
      ? '结构清晰且兼顾思辨张力与精确例证，可直接作为考场主论证段范本。'
      : '具备基本观点，但“从例子到结论”之间缺少因果拆解与反面让步，容易被阅卷归为“例证堆砌”。';

  const suggestedUpgradeLine =
    hitDialect.length === 0
      ? '推荐插入让步升格句：“诚然，＿＿＿固然有其现实之效；然而若将其推向极致，人便极易失却＿＿＿的独立尺度。”'
      : '推荐收束对仗句：“故而，唯有用＿＿＿之快，护住＿＿＿之慢，方能行稳致远。”';

  return {
    score,
    maxScore: 60,
    tierLabel,
    matchedSignals,
    missingSignals,
    diagnosis,
    suggestedUpgradeLine,
  };
}

export function evaluateEnglishContinuation(text: string): ExpressionEvalResult {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const wc = words.length;
  const low = text.toLowerCase();

  const matchedSignals: string[] = [];
  const missingSignals: string[] = [];

  const sensoryVerbs = ['trembl', 'whisper', 'stared', 'gazed', 'hammer', 'gripp', 'glanc', 'tears', 'breath', 'relief', 'warmth'];
  const advancedGrammar = ['no sooner', 'not only', 'scarcely', 'had ', 'with ', 'dawned on', 'it was ', 'caught sight'];
  const coherence = ['however', 'meanwhile', 'eventually', 'gradually', 'suddenly', 'immediately', 'from that day'];

  const hitSensory = sensoryVerbs.filter((v) => low.includes(v));
  const hitAdv = advancedGrammar.filter((v) => low.includes(v));
  const hitCoh = coherence.filter((v) => low.includes(v));

  if (wc >= 115 && wc <= 185) matchedSignals.push(`篇幅恰当(${wc}词)`);
  else if (wc < 115) missingSignals.push(`当前 ${wc} 词偏短，读后续写两段合计建议 140–165 词`);
  else matchedSignals.push(`篇幅充足(${wc}词)`);

  if (hitSensory.length >= 2) matchedSignals.push(`动作与情绪细节描写(${hitSensory.slice(0, 3).join(', ')})`);
  else missingSignals.push('缺少具体动作链/神态细节描写（Show, Don’t Tell：可加 trembled / whispered / relief washed over）');

  if (hitAdv.length >= 1) matchedSignals.push(`高阶句法亮点(${hitAdv.slice(0, 2).join(' / ')})`);
  else missingSignals.push('缺少满分句法亮点（建议加 1 处 with 伴随结构、分词作状语或倒装句）');

  if (hitCoh.length >= 1) matchedSignals.push('段落衔接自然');
  else missingSignals.push('可补充 Gradually / Eventually / It dawned on me 等起承转合词');

  let score = 12;
  if (wc >= 100) score += 3;
  if (wc >= 135) score += 2;
  score += Math.min(4, hitSensory.length * 1.5);
  score += Math.min(3, hitAdv.length * 2);
  score += Math.min(1, hitCoh.length);
  if (wc < 30) score = Math.min(score, 7);
  score = Math.round(Math.max(4, Math.min(25, score)));

  const tierLabel =
    score >= 21
      ? '五档一类高分卷 (21–25/25)'
      : score >= 16
        ? '四档稳妥卷 (16–20/25)'
        : '三档及以下 (需补动作细节与高级句式)';

  const diagnosis =
    score >= 21
      ? '情节推进连贯，兼具“动作链细节”与“高分句型结构”，情感升华点题自然。'
      : '大意可读，但仍偏“平铺叙述（I was happy / I did...）”，需用具体动作与无灵主语替换空泛形容词。';

  const suggestedUpgradeLine =
    hitAdv.length === 0
      ? '升级句式示例：Not until that moment did I realize that a single act of warmth could illuminate someone’s darkest hour.'
      : '点睛句式示例：Caught in the warm golden glow, we knew that courage and kindness had built a bridge between our hearts.';

  return {
    score,
    maxScore: 25,
    tierLabel,
    matchedSignals,
    missingSignals,
    diagnosis,
    suggestedUpgradeLine,
  };
}

export function evaluateStemSentence(
  pattern: StemSentencePattern,
  studentText: string
): ExpressionEvalResult {
  const norm = studentText.trim().toLowerCase();
  const matchedSignals: string[] = [];
  const missingSignals: string[] = [];

  for (const tokenGroup of pattern.requiredLogicTokens) {
    const alts = tokenGroup.split('|').map((s) => s.trim().toLowerCase());
    const found = alts.find((a) => norm.includes(a));
    if (found) {
      matchedSignals.push(found);
    } else {
      missingSignals.push(alts[0] ?? tokenGroup);
    }
  }

  const ratio =
    pattern.requiredLogicTokens.length > 0
      ? matchedSignals.length / pattern.requiredLogicTokens.length
      : 0;
  const maxScore = 6;
  const score = Math.round(ratio * maxScore);

  const tierLabel =
    score >= maxScore
      ? '满分标答级表述 (6/6 分)'
      : score >= 4
        ? '接近规范 · 缺局部关键词'
        : '口水话失分风险高 (缺核心因果节点)';

  const diagnosis =
    missingSignals.length === 0
      ? '全部关键采分逻辑链与专业术语均已精确写全，阅卷老师可一步给满分！'
      : `缺少关键采分逻辑节点：${missingSignals.join('、')}。${pattern.examinerTrapNote}`;

  return {
    score,
    maxScore,
    tierLabel,
    matchedSignals,
    missingSignals,
    diagnosis,
    suggestedUpgradeLine: pattern.standardTemplate,
  };
}
