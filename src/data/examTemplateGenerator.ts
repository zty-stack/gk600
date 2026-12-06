import rawSubjects from './extracted/subjects.json';
import rawLessons from './extracted/lessons.json';
import rawTextbook from './extracted/textbook.json';
import rawRealExams from './extracted/real_exams.json';
import { SICHUAN_DRILLS as BASE_SICHUAN_DRILLS } from './enrichment';
import {
  MASTERY_750_CHAPTERS,
  MASTERY_750_DRILLS,
  MASTERY_750_LESSONS,
  MASTERY_750_LESSON_CHAP,
  MASTERY_750_TEXTBOOK,
} from './mastery750';
import { REAL_EXAMS_2020_2023, REAL_EXAM_SUPPLEMENTS } from './realExams2020_2026';
import {
  SICHUAN_2017_2026_SUPPLEMENTS,
  SICHUAN_REAL_EXAMS_2011_2019,
} from './sichuanRealExams2011_2019';
import { GAOKAO1_EXAMS_2017_2026 } from './gaokao1Exams2017_2026';
import { SICHUAN_SUPPLEMENTS_2011_2016 } from './sichuanRealExamsPart1_2011_2016';
import { SICHUAN_SUPPLEMENTS_2018_2026 } from './sichuanRealExamsPart2_2018_2026';
import { GAOKAO1_EXPANSION_2017_2026 } from './gaokao1ExamsExpansion_2017_2026';
import { getLessonDeepGuide } from './lessonEnrichment';
import {
  ChapterItem,
  Lesson,
  RealExamItem,
  RealExamPaper,
  SubjectData,
  SubjectKey,
  TextbookEntry,
} from '../types/workbench';

export const TARGET_TEMPLATE_YEARS = [
  '2011',
  '2012',
  '2013',
  '2014',
  '2015',
  '2016',
  '2017',
  '2018',
  '2019',
  '2020',
  '2021',
  '2022',
  '2023',
  '2024',
  '2025',
  '2026',
] as const;
export const ALL_SUBJECT_KEYS: SubjectKey[] = ['chinese', 'math', 'english', 'phy', 'chem', 'bio'];

export interface QuestionSlotSpec {
  type: 'single' | 'multi' | 'open';
  subType: string;
  noPrefix: string;
  score: number;
  difficulty: '易' | '中' | '难';
  promptFrame: string;
}

/**
 * 四川新高考（3+1+2 + 全国新课标 II 卷）六科全题型蓝图
 */
export const SICHUAN_QUESTION_BLUEPRINTS: Record<SubjectKey, QuestionSlotSpec[]> = {
  chinese: [
    {
      type: 'single',
      subType: '信息类与语用单选',
      noPrefix: '语·单选',
      score: 3,
      difficulty: '易',
      promptFrame: '围绕信息类文本逻辑关系、成语病句与语境衔接，辨析下列关于该考点的表述最准确的一项',
    },
    {
      type: 'multi',
      subType: '文本与古诗文双选',
      noPrefix: '语·双选',
      score: 6,
      difficulty: '中',
      promptFrame: '依据四川新课标 II 卷现代文与古诗文比对原则，下列关于该考点论证/鉴赏判断正确的两项是',
    },
    {
      type: 'open',
      subType: '现代文探究与古诗文翻译默写',
      noPrefix: '语·主观',
      score: 12,
      difficulty: '难',
      promptFrame: '结合统编教材篇目与文本分析要求，按“手法定位 + 语境拆解 + 主旨落点”分条作答',
    },
  ],
  math: [
    {
      type: 'single',
      subType: '新课标核心单选',
      noPrefix: '数·单选',
      score: 5,
      difficulty: '易',
      promptFrame: '紧扣全国新课标 II 卷第 1–8 题定位，完成下列概念辨析与快速求解',
    },
    {
      type: 'multi',
      subType: '新高考多选（6分）',
      noPrefix: '数·多选',
      score: 6,
      difficulty: '中',
      promptFrame: '【新课标 II 卷多选题型】下列关于该专题性质与等价条件的判断中，全部正确的是',
    },
    {
      type: 'open',
      subType: '填空与解答压轴大题',
      noPrefix: '数·解答',
      score: 15,
      difficulty: '难',
      promptFrame: '对照人教 A 版教材母题与新课标 19 题解答结构，写出完整关键步骤与分类讨论边界',
    },
  ],
  english: [
    {
      type: 'single',
      subType: '阅读理解与完形/七选五单选',
      noPrefix: '英·单选',
      score: 2.5,
      difficulty: '易',
      promptFrame: '依据新课标 II 卷语篇同义替换、主旨推断与七选五衔接原则，选出最佳选项',
    },
    {
      type: 'multi',
      subType: '长难句与命题干扰项双判',
      noPrefix: '英·双选',
      score: 5,
      difficulty: '中',
      promptFrame: '围绕外研版核心语法与高考阅读高频设错类型（偷换/过度推断/张冠李戴），选出正确判断',
    },
    {
      type: 'open',
      subType: '语法填空 / 应用文与读后续写',
      noPrefix: '英·写作语填',
      score: 20,
      difficulty: '难',
      promptFrame: '请完成该考点的无提示词/有提示词语填规则推演，或按读后续写情绪—动作链给出高分英文表达',
    },
  ],
  phy: [
    {
      type: 'single',
      subType: '四川物理核心单选',
      noPrefix: '物·单选',
      score: 4,
      difficulty: '易',
      promptFrame: '紧扣教科版物理核心模型，判断下列物理过程与矢量关系的唯一正确结论',
    },
    {
      type: 'multi',
      subType: '四川物理必考多选',
      noPrefix: '物·多选',
      score: 5,
      difficulty: '中',
      promptFrame: '【四川自主命题物理多选题型】结合临界约束与守恒前提，下列说法中正确的有',
    },
    {
      type: 'open',
      subType: '力电实验与压轴计算大题',
      noPrefix: '物·实验计算',
      score: 14,
      difficulty: '难',
      promptFrame: '依托教科版必做实验误差分析或物理大题多过程建模，写出核心原始方程与分步得分点',
    },
  ],
  chem: [
    {
      type: 'single',
      subType: '四川化学核心单选',
      noPrefix: '化·单选',
      score: 3,
      difficulty: '易',
      promptFrame: '对照人教版化学实验事实与定量边界条件，选出下列叙述完全正确的一项',
    },
    {
      type: 'multi',
      subType: '反应原理与粒子守恒双选',
      noPrefix: '化·双维辨析',
      score: 6,
      difficulty: '中',
      promptFrame: '综合检验平衡移动、三大守恒与氧化还原计量关系，下列判断正确的组合是',
    },
    {
      type: 'open',
      subType: '工艺流程 / 原理 / 实验 / 有机推断',
      noPrefix: '化·综合大题',
      score: 14,
      difficulty: '难',
      promptFrame: '模拟四川自主命题化学 55 分非选择题采分标准，完整回答方程式配平、除杂调 pH 与实验评价要点',
    },
  ],
  bio: [
    {
      type: 'single',
      subType: '人教教材原文与概念单选',
      noPrefix: '生·单选',
      score: 3,
      difficulty: '易',
      promptFrame: '紧扣人教版生物黑体字、旁栏小字与科学思维，选出下列叙述最严谨的一项',
    },
    {
      type: 'multi',
      subType: '实验对照与遗传概念双选',
      noPrefix: '生·双选强化',
      score: 6,
      difficulty: '中',
      promptFrame: '精准排查生物常见绝对化偷换陷阱（“都/一定/直接/唯一”），下列正确说法是',
    },
    {
      type: 'open',
      subType: '代谢曲线 / 遗传系谱 / 实验设计大题',
      noPrefix: '生·长句实验',
      score: 12,
      difficulty: '难',
      promptFrame: '使用“处理方式 → 生理/遗传直接变化 → 宏观结果”三段式生物因果长句规范作答',
    },
  ],
};

export interface TemplateGenerationOptions {
  years?: string[];
  subjects?: SubjectKey[];
  types?: ('single' | 'multi' | 'open')[];
  mode?: 'fill_gaps' | 'full_matrix';
}

export interface CoverageRow {
  year: string;
  bySubj: Record<SubjectKey, { single: number; multi: number; open: number; total: number }>;
  total: number;
}

export interface TemplateGenerationResult {
  papers: Record<string, RealExamPaper>;
  generatedCount: number;
  coveredYears: number[];
  coveredLessonsCount: number;
  coveredChaptersCount: number;
  knowledgeTagsCount: number;
  generatedAt: string;
}

const BASE_SUBJECTS_DATA = rawSubjects as Record<SubjectKey, SubjectData>;
const SUBJECTS_DATA: Record<SubjectKey, SubjectData> = ALL_SUBJECT_KEYS.reduce((acc, sk) => {
  acc[sk] = {
    ...BASE_SUBJECTS_DATA[sk],
    chapters: [...BASE_SUBJECTS_DATA[sk].chapters, ...(MASTERY_750_CHAPTERS[sk] || [])],
  };
  return acc;
}, {} as Record<SubjectKey, SubjectData>);
const LESSONS_LIST: Lesson[] = [...(rawLessons.lessons as Lesson[]), ...MASTERY_750_LESSONS];
const LESSON_CHAP_MAP: Record<string, string[]> = {
  ...(rawLessons.lessonChap as Record<string, string[]>),
  b3: ['bi11', 'bi12', 'bi13'],
  ...MASTERY_750_LESSON_CHAP,
};
const TEXTBOOK_DATA: Record<string, TextbookEntry> = {
  ...(rawTextbook as Record<string, TextbookEntry>),
  ...MASTERY_750_TEXTBOOK,
};
const SICHUAN_DRILLS = [...BASE_SICHUAN_DRILLS, ...MASTERY_750_DRILLS];

function appendDedupedItems(
  targetPaper: RealExamPaper,
  extraItems: RealExamItem[],
  defaultTrack?: 'sichuan' | 'gaokao1'
) {
  const seen = new Set(targetPaper.items.map((x) => x.id));
  extraItems.forEach((item) => {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      targetPaper.items.push(
        defaultTrack && !item.track ? { ...item, track: defaultTrack } : item
      );
    }
  });
}

export function getBaseMergedRealExams(): Record<string, RealExamPaper> {
  const base = rawRealExams as Record<string, RealExamPaper>;
  const merged: Record<string, RealExamPaper> = {};
  Object.entries(base).forEach(([yr, paper]) => {
    const seen = new Set<string>();
    const dedupedItems: RealExamItem[] = [];
    paper.items.forEach((it) => {
      if (!seen.has(it.id)) {
        seen.add(it.id);
        dedupedItems.push(it.track ? it : { ...it, track: 'sichuan' });
      }
    });
    merged[yr] = {
      ...paper,
      materials: { ...(paper.materials || {}) },
      items: dedupedItems,
    };
  });
  const mergePapersMap = (
    papersMap: Record<string, RealExamPaper>,
    defaultTrack: 'sichuan' | 'gaokao1'
  ) => {
    Object.entries(papersMap).forEach(([yr, paper]) => {
      const taggedItems = paper.items.map((it) =>
        it.track ? it : { ...it, track: defaultTrack }
      );
      if (merged[yr]) {
        appendDedupedItems(merged[yr], taggedItems, defaultTrack);
        merged[yr].materials = { ...merged[yr].materials, ...(paper.materials || {}) };
      } else {
        merged[yr] = {
          ...paper,
          materials: { ...(paper.materials || {}) },
          items: taggedItems,
        };
      }
    });
  };
  mergePapersMap(SICHUAN_REAL_EXAMS_2011_2019, 'sichuan');
  mergePapersMap(REAL_EXAMS_2020_2023, 'sichuan');
  Object.entries(SICHUAN_2017_2026_SUPPLEMENTS).forEach(([yr, extra]) => {
    if (merged[yr]) appendDedupedItems(merged[yr], extra, 'sichuan');
  });
  Object.entries(SICHUAN_SUPPLEMENTS_2011_2016).forEach(([yr, extra]) => {
    if (merged[yr]) appendDedupedItems(merged[yr], extra, 'sichuan');
  });
  Object.entries(SICHUAN_SUPPLEMENTS_2018_2026).forEach(([yr, extra]) => {
    if (merged[yr]) appendDedupedItems(merged[yr], extra, 'sichuan');
  });
  Object.entries(REAL_EXAM_SUPPLEMENTS).forEach(([yr, extra]) => {
    if (merged[yr]) appendDedupedItems(merged[yr], extra, 'sichuan');
  });
  Object.entries(GAOKAO1_EXAMS_2017_2026).forEach(([yr, extra]) => {
    if (merged[yr]) {
      appendDedupedItems(merged[yr], extra, 'gaokao1');
      if (!merged[yr].note.includes('新高考 I 卷')) {
        merged[yr].note = `${merged[yr].note}（已同步汇聚同年全国 I 卷 / 新高考 I 卷地区真题）`;
      }
    }
  });
  Object.entries(GAOKAO1_EXPANSION_2017_2026).forEach(([yr, extra]) => {
    if (merged[yr]) {
      appendDedupedItems(merged[yr], extra, 'gaokao1');
      if (!merged[yr].note.includes('新高考 I 卷')) {
        merged[yr].note = `${merged[yr].note}（已同步汇聚同年全国 I 卷 / 新高考 I 卷地区真题）`;
      }
    }
  });
  return merged;
}

function getAllChaptersMap(): Record<string, ChapterItem & { subj: SubjectKey }> {
  const map: Record<string, ChapterItem & { subj: SubjectKey }> = {};
  ALL_SUBJECT_KEYS.forEach((sk) => {
    SUBJECTS_DATA[sk].chapters.forEach((ch) => {
      map[ch.id] = { ...ch, subj: sk };
    });
  });
  return map;
}

function getChaptersForLesson(
  lessonId: string,
  chapMap: Record<string, ChapterItem & { subj: SubjectKey }>
): (ChapterItem & { subj: SubjectKey })[] {
  const ids = new Set<string>();
  if (chapMap[lessonId]) ids.add(lessonId);
  (LESSON_CHAP_MAP[lessonId] || []).forEach((cid) => ids.add(cid));
  return Array.from(ids)
    .map((cid) => chapMap[cid])
    .filter(Boolean);
}

function cleanText(raw: string): string {
  return raw.replace(/\*\*/g, '').trim();
}

function withEndPeriod(raw: string): string {
  const s = cleanText(raw).replace(/[。.;；]+$/, '');
  return s ? `${s}。` : '';
}

function normalizePunctuation(raw: string): string {
  return raw.replace(/。。+/g, '。');
}

function buildKnowledgeTags(lesson: Lesson, chap?: ChapterItem): string[] {
  const tags = new Set<string>();
  tags.add(`第${lesson.no}讲·${lesson.short || lesson.title.slice(0, 10)}`);
  if (chap) {
    tags.add(chap.name.replace(/^[^·]*·\s*/, ''));
    chap.pts.slice(0, 2).forEach((pt) => {
      if (pt.length <= 20) tags.add(pt);
    });
  }
  return Array.from(tags).slice(0, 4);
}

function buildSingleTemplateItem(
  year: string,
  subj: SubjectKey,
  slot: QuestionSlotSpec,
  lesson: Lesson,
  chap: (ChapterItem & { subj: SubjectKey }) | undefined,
  tb: TextbookEntry | undefined,
  variantIdx: number
): RealExamItem {
  const deep = getLessonDeepGuide(lesson.id, subj);
  const quizMatch = lesson.quiz[variantIdx % Math.max(1, lesson.quiz.length)];
  const drillMatch = SICHUAN_DRILLS.find((d) => d.lessonId === lesson.id);
  const knowledgeTags = buildKnowledgeTags(lesson, chap);
  const id = `tpl-${year}-${subj}-single-${lesson.id}-${variantIdx}`;

  // Prefer grounded high-precision statement discrimination anchored to deepGuide + nail + textbook
  const truthA = cleanText(deep.contrast.rigorousTruth);
  const truthB = cleanText(lesson.nail || deep.firstPrinciple);
  const trap1 = cleanText(deep.contrast.wrongIntuition);
  const trap2 = deep.triggers[1]
    ? `面对「${cleanText(deep.triggers[1].cue)}」时只需凭直觉套用常见结论，无需核验推导前提`
    : '只要记住常规结论口诀，任何变式条件都无需重新验证适用前提';
  const trap3 =
    deep.triggers[0]
      ? `遇到「${cleanText(deep.triggers[0].cue)}」时不需要分析前提，直接忽略边界条件套用常规结论即可`
      : '只要记住最终二级推论，中间推导的适用条件与守恒边界可一并省略';
  const trap4 =
    tb?.hw
      ? `该模块在考试中从不结合教材实验或课后题（${cleanText(tb.hw).slice(0, 16)}）设问，仅靠纯记忆即可拿满分`
      : '该专题属于孤立冷门考点，与上下游知识链及其他学科规律毫无关联';

  // Rotate correct answer deterministically across A/B/C/D so blind-solve has zero position bias
  const yearNum = Number(year);
  const targetIdx = (yearNum + variantIdx + lesson.no.charCodeAt(0)) % 4;

  // For variety, even variants can synthesize from trigger+truth, odd variants use lesson quiz/drill variant when available
  if (variantIdx % 2 === 1 && quizMatch && quizMatch.opts.length >= 4) {
    return {
      id,
      subj,
      no: `${slot.noPrefix}${variantIdx + 1}`,
      type: 'single',
      subType: slot.subType,
      lesson: lesson.id,
      chapId: chap?.id,
      knowledgeTags,
      difficulty: slot.difficulty,
      isTemplate: true,
      score: slot.score,
      q: `【${year} 四川对标模板 · ${slot.subType}】围绕「${lesson.title}」核心考点（${knowledgeTags[0]}）：${quizMatch.q}`,
      opts: quizMatch.opts.slice(0, 4),
      a: quizMatch.a,
      why: normalizePunctuation(
        `【模板核验解析｜考点：${knowledgeTags.join(' / ')}】${quizMatch.why}｜教材溯源：${withEndPeriod(chap?.book || SUBJECTS_DATA[subj].note)}`
      ),
    };
  }

  if (variantIdx % 3 === 2 && drillMatch && drillMatch.opts.length >= 4) {
    return {
      id,
      subj,
      no: `${slot.noPrefix}${variantIdx + 1}`,
      type: 'single',
      subType: slot.subType,
      lesson: lesson.id,
      chapId: chap?.id,
      knowledgeTags,
      difficulty: slot.difficulty,
      isTemplate: true,
      score: slot.score,
      q: `【${year} 四川仿真模板 · ${slot.subType}】${drillMatch.q}`,
      opts: drillMatch.opts.slice(0, 4),
      a: drillMatch.a,
      why: normalizePunctuation(`【模板核验解析｜避坑：${drillMatch.pitfall}】${drillMatch.why}`),
    };
  }

  const distractors = [trap1, trap2, trap3, trap4];
  const correctStatement = variantIdx % 2 === 0 ? truthA : truthB;
  const opts: string[] = [];
  let dPtr = 0;
  for (let i = 0; i < 4; i++) {
    if (i === targetIdx) {
      opts.push(correctStatement);
    } else {
      opts.push(distractors[dPtr++]);
    }
  }

  const secHint = tb?.sections?.[0] ? `（教材定位：${chap?.book} · ${tb.sections[0]}）` : '';
  return {
    id,
    subj,
    no: `${slot.noPrefix}${variantIdx + 1}`,
    type: 'single',
    subType: slot.subType,
    lesson: lesson.id,
    chapId: chap?.id,
    knowledgeTags,
    difficulty: slot.difficulty,
    isTemplate: true,
    score: slot.score,
    q: `【${year} 四川命题模板 · ${slot.subType}】${slot.promptFrame}（对应专题：第 ${lesson.no} 讲「${lesson.title}」${secHint}）：`,
    opts,
    a: targetIdx,
    why: normalizePunctuation(
      `【正确答案：${['A', 'B', 'C', 'D'][targetIdx]}｜第一性原理】${deep.firstPrinciple}｜易错对比：${deep.contrast.wrongIntuition} → 正解应为：${deep.contrast.rigorousTruth}`
    ),
  };
}

function buildMultiTemplateItem(
  year: string,
  subj: SubjectKey,
  slot: QuestionSlotSpec,
  lesson: Lesson,
  chap: (ChapterItem & { subj: SubjectKey }) | undefined,
  tb: TextbookEntry | undefined,
  variantIdx: number
): RealExamItem {
  const deep = getLessonDeepGuide(lesson.id, subj);
  const knowledgeTags = buildKnowledgeTags(lesson, chap);
  const id = `tpl-${year}-${subj}-multi-${lesson.id}-${variantIdx}`;

  const t1 = cleanText(deep.contrast.rigorousTruth);
  const t2 = deep.triggers[0]
    ? `遇到「${cleanText(deep.triggers[0].cue)}」时，标准动作是：${cleanText(deep.triggers[0].action)}`
    : cleanText(lesson.nail || deep.firstPrinciple);
  const t3 = deep.triggers[1]
    ? `遇到「${cleanText(deep.triggers[1].cue)}」时，标准动作是：${cleanText(deep.triggers[1].action)}`
    : cleanText(deep.firstPrinciple);

  const w1 = cleanText(deep.contrast.wrongIntuition);
  const w2 = deep.triggers[0]
    ? `遇到「${cleanText(deep.triggers[0].cue)}」时不需要分析约束条件，可以直接按单一固定模板套算到底`
    : '该专题所有规律在任意条件下均无例外地直接成立，可忽略边界限定词';

  // Strictly honor 2-choice prompt frames ("两项" / "双选"), otherwise allow 2- or 3-choice valid sets
  const requiresTwoChoices =
    slot.promptFrame.includes('两项') || slot.subType.includes('双选');
  let opts: string[];
  let ans: number[];

  if (requiresTwoChoices) {
    const pattern2 = (Number(year) + variantIdx) % 4;
    if (pattern2 === 0) {
      opts = [t1, w1, t2, w2];
      ans = [0, 2];
    } else if (pattern2 === 1) {
      opts = [w1, t1, w2, t2];
      ans = [1, 3];
    } else if (pattern2 === 2) {
      opts = [t1, w1, w2, t2];
      ans = [0, 3];
    } else {
      opts = [w1, t1, t2, w2];
      ans = [1, 2];
    }
  } else {
    const pattern = (Number(year) + variantIdx) % 3;
    if (pattern === 0) {
      // A, C correct (0, 2)
      opts = [t1, w1, t2, w2];
      ans = [0, 2];
    } else if (pattern === 1) {
      // B, D correct (1, 3)
      opts = [w1, t1, w2, t2];
      ans = [1, 3];
    } else {
      // A, B, D correct (0, 1, 3)
      opts = [t1, t2, w1, t3];
      ans = [0, 1, 3];
    }
  }

  const chapPtStr = chap?.pts?.slice(0, 2).join('；') || lesson.sub;

  return {
    id,
    subj,
    no: `${slot.noPrefix}${variantIdx + 1}`,
    type: 'multi',
    subType: slot.subType,
    lesson: lesson.id,
    chapId: chap?.id,
    knowledgeTags,
    difficulty: slot.difficulty,
    isTemplate: true,
    score: slot.score,
    q: `【${year} 四川多选模板 · ${slot.subType}】${slot.promptFrame}（考查考点：${chapPtStr}；${tb?.sections?.[0] || lesson.title}）：`,
    opts,
    a: ans,
    why: normalizePunctuation(
      `【多选核验解析｜正确选项：${ans.map((i) => ['A', 'B', 'C', 'D'][i]).join('')}】核心原理：${deep.firstPrinciple}｜排雷关键：${deep.contrast.wrongIntuition}。演化规律：${deep.mutationPath}`
    ),
  };
}

function buildOpenTemplateItem(
  year: string,
  subj: SubjectKey,
  slot: QuestionSlotSpec,
  lesson: Lesson,
  chap: (ChapterItem & { subj: SubjectKey }) | undefined,
  tb: TextbookEntry | undefined,
  variantIdx: number
): RealExamItem {
  const deep = getLessonDeepGuide(lesson.id, subj);
  const knowledgeTags = buildKnowledgeTags(lesson, chap);
  const id = `tpl-${year}-${subj}-open-${lesson.id}-${variantIdx}`;

  const stepsBlock = lesson.blocks.find((b): b is { t: 'steps'; title: string; items: string[] } => b.t === 'steps');
  const keyBlocks = lesson.blocks
    .filter((b): b is { t: 'key'; x: string } => b.t === 'key')
    .map((b) => cleanText(b.x));

  const isScienceSubj = subj === 'phy' || subj === 'chem' || subj === 'bio';
  const labPrefix = isScienceSubj ? '必做实验原型：' : '教材活动/情境原型：';
  const labInfo = tb?.labs?.length ? `${labPrefix}${withEndPeriod(tb.labs.join('；'))}` : '';
  const hwInfo = tb?.hw ? `教材母题来源：${withEndPeriod(tb.hw)}` : '';
  const triggerList = deep.triggers
    .map((tr, i) => `（${i + 1}）若出现「${tr.cue}」→ ${tr.action}`)
    .join('\n');

  const refSteps = stepsBlock
    ? stepsBlock.items.map((st, i) => `${i + 1}. ${cleanText(st)}`).join('\n')
    : keyBlocks.map((k, i) => `${i + 1}. ${k}`).join('\n');

  const refAnswer = normalizePunctuation(
    [
      `【采分点 1 · 核心模型/第一性原理（4分）】${deep.firstPrinciple}`,
      `【采分点 2 · 标准化推导与动作链（6分）】\n${refSteps || cleanText(lesson.nail)}`,
      `【采分点 3 · 边界条件与防扣分检查（${Math.max(2, slot.score - 10)}分）】${deep.contrast.rigorousTruth}`,
    ].join('\n')
  );

  return {
    id,
    subj,
    no: `${slot.noPrefix}${variantIdx + 1}`,
    type: 'open',
    subType: slot.subType,
    lesson: lesson.id,
    chapId: chap?.id,
    knowledgeTags,
    difficulty: slot.difficulty,
    isTemplate: true,
    score: slot.score,
    q: normalizePunctuation(
      `【${year} 四川主观大题模板 · ${slot.subType} · ${slot.score}分】\n专题：第 ${lesson.no} 讲《${lesson.title}》（${chap?.name || SUBJECTS_DATA[subj].name}）\n${labInfo}${hwInfo}\n结合考场演化链（${deep.mutationPath}），${slot.promptFrame}：\n① 写出本题最底层的守恒/推导出发点（第一性原理）；\n② 针对下列关键触发条件写出对应得分步骤：\n${triggerList}\n③ 指出本题最容易丢步骤分的边界限定词。`
    ),
    a: refAnswer,
    why: normalizePunctuation(
      `【四川阅卷细则与失分排查】90% 丢分点在于「${deep.contrast.wrongIntuition}」。请对照下方参考答案检验自己的规范作答是否命中全部得分关键词。`
    ),
  };
}

/**
 * 审计当前题库（或合并注入状态后的题库）在 2011-2026 年各科各题型上的数量矩阵
 */
const AUDIT_MATRIX_CACHE = new WeakMap<
  Record<string, RealExamPaper>,
  {
    matrix: CoverageRow[];
    coveredLessonCount: number;
    totalLessons: number;
    coveredChapterCount: number;
    totalChapters: number;
    missingSlots: { year: string; subj: SubjectKey; type: 'single' | 'multi' | 'open' }[];
  }
>();

export function auditExamCoverageMatrix(
  papers: Record<string, RealExamPaper>
): {
  matrix: CoverageRow[];
  coveredLessonCount: number;
  totalLessons: number;
  coveredChapterCount: number;
  totalChapters: number;
  missingSlots: { year: string; subj: SubjectKey; type: 'single' | 'multi' | 'open' }[];
} {
  const cached = AUDIT_MATRIX_CACHE.get(papers);
  if (cached) return cached;
  const chapMap = getAllChaptersMap();
  const lessonHits = new Set<string>();
  const chapHits = new Set<string>();
  const missingSlots: { year: string; subj: SubjectKey; type: 'single' | 'multi' | 'open' }[] = [];

  const matrix: CoverageRow[] = TARGET_TEMPLATE_YEARS.map((year) => {
    const paper = papers[year];
    const items = paper?.items || [];
    const bySubj = {} as CoverageRow['bySubj'];

    ALL_SUBJECT_KEYS.forEach((sk) => {
      const subItems = items.filter((it) => it.subj === sk);
      const single = subItems.filter((it) => it.type === 'single').length;
      const multi = subItems.filter((it) => it.type === 'multi').length;
      const open = subItems.filter((it) => it.type === 'open').length;

      if (single === 0) missingSlots.push({ year, subj: sk, type: 'single' });
      if (multi === 0) missingSlots.push({ year, subj: sk, type: 'multi' });
      if (open === 0) missingSlots.push({ year, subj: sk, type: 'open' });

      bySubj[sk] = { single, multi, open, total: subItems.length };
    });

    items.forEach((it) => {
      if (it.lesson) {
        lessonHits.add(it.lesson);
        getChaptersForLesson(it.lesson, chapMap).forEach((ch) => chapHits.add(ch.id));
      }
      if (it.chapId) chapHits.add(it.chapId);
    });

    return {
      year,
      bySubj,
      total: items.length,
    };
  });

  const res = {
    matrix,
    coveredLessonCount: lessonHits.size,
    totalLessons: LESSONS_LIST.length,
    coveredChapterCount: chapHits.size,
    totalChapters: Object.keys(chapMap).length,
    missingSlots,
  };
  AUDIT_MATRIX_CACHE.set(papers, res);
  return res;
}

/**
 * 核心生成脚本引擎：
 * 自动生成 2011-2026 四川高考真题数据模板，确保涵盖语数英、物化生全部题型与全量考点标签，
 * 可直接注入应用状态 WorkbenchState.injectedExams 中。
 */
export function generateSichuanExamTemplates(
  options: TemplateGenerationOptions = {}
): TemplateGenerationResult {
  const years = (options.years && options.years.length > 0
    ? options.years
    : [...TARGET_TEMPLATE_YEARS]
  ).filter((y) => TARGET_TEMPLATE_YEARS.includes(y as (typeof TARGET_TEMPLATE_YEARS)[number]));

  const subjects =
    options.subjects && options.subjects.length > 0 ? options.subjects : ALL_SUBJECT_KEYS;
  const types =
    options.types && options.types.length > 0 ? options.types : (['single', 'multi', 'open'] as const);
  const mode = options.mode || 'fill_gaps';

  const baseExams = getBaseMergedRealExams();
  const chapMap = getAllChaptersMap();

  const lessonsBySubj: Record<SubjectKey, Lesson[]> = {
    chinese: LESSONS_LIST.filter((l) => l.chain === 'chinese'),
    math: LESSONS_LIST.filter((l) => l.chain === 'math'),
    english: LESSONS_LIST.filter((l) => l.chain === 'english'),
    phy: LESSONS_LIST.filter((l) => l.chain === 'phy'),
    chem: LESSONS_LIST.filter((l) => l.chain === 'chem'),
    bio: LESSONS_LIST.filter((l) => l.chain === 'bio'),
  };

  const outPapers: Record<string, RealExamPaper> = {};
  let generatedCount = 0;
  const coveredLessons = new Set<string>();
  const coveredChapters = new Set<string>();
  const allTags = new Set<string>();

  years.forEach((year, yIdx) => {
    const basePaper = baseExams[year];
    const existingItems = basePaper?.items || [];
    const generatedItems: RealExamItem[] = [];

    subjects.forEach((subj) => {
      const subjLessons = lessonsBySubj[subj];
      const blueprints = SICHUAN_QUESTION_BLUEPRINTS[subj];

      types.forEach((qType) => {
        const slot = blueprints.find((b) => b.type === qType);
        if (!slot) return;

        const existingOfSlot = existingItems.filter(
          (it) => it.subj === subj && it.type === qType
        );

        // Determine how many template items to generate for this (year, subj, qType) slot
        let targetItemsForSlot = 0;
        if (mode === 'full_matrix') {
          // Ensure rich multi-topic coverage across every year/subject/type
          targetItemsForSlot = qType === 'single' ? 3 : qType === 'multi' ? 2 : 2;
        } else {
          // fill_gaps: guarantee at least 2 single, 1 multi, 1 open per (year, subj)
          const minNeeded = qType === 'single' ? 2 : 1;
          targetItemsForSlot = Math.max(0, minNeeded - existingOfSlot.length);
        }

        for (let v = 0; v < targetItemsForSlot; v++) {
          const lesson = subjLessons[(yIdx * 3 + v * 2 + (qType === 'multi' ? 1 : qType === 'open' ? 2 : 0)) % subjLessons.length];
          const chaps = getChaptersForLesson(lesson.id, chapMap);
          const chap = chaps[v % Math.max(1, chaps.length)];
          const tb = chap ? TEXTBOOK_DATA[chap.id] : undefined;

          let item: RealExamItem;
          if (qType === 'single') {
            item = buildSingleTemplateItem(year, subj, slot, lesson, chap, tb, v);
          } else if (qType === 'multi') {
            item = buildMultiTemplateItem(year, subj, slot, lesson, chap, tb, v);
          } else {
            item = buildOpenTemplateItem(year, subj, slot, lesson, chap, tb, v);
          }

          generatedItems.push(item);
          generatedCount += 1;
          if (item.lesson) coveredLessons.add(item.lesson);
          if (item.chapId) coveredChapters.add(item.chapId);
          (item.knowledgeTags || []).forEach((t) => allTags.add(t));
        }
      });
    });

    // Also guarantee any unrepresented lesson in the global 80-lesson map gets at least 1 template across 2024-2026
    if (year === '2025' || year === '2026') {
      subjects.forEach((subj) => {
        const allowedSlots = SICHUAN_QUESTION_BLUEPRINTS[subj].filter((b) =>
          types.includes(b.type)
        );
        if (allowedSlots.length === 0) return;
        subjLessonsForGapCheck(lessonsBySubj[subj], existingItems, generatedItems).forEach(
          (missingLes, idx) => {
            const chaps = getChaptersForLesson(missingLes.id, chapMap);
            const chap = chaps[0];
            const tb = chap ? TEXTBOOK_DATA[chap.id] : undefined;
            const slot = allowedSlots[idx % allowedSlots.length];
            const extraItem =
              slot.type === 'multi'
                ? buildMultiTemplateItem(year, subj, slot, missingLes, chap, tb, 10 + idx)
                : slot.type === 'open'
                ? buildOpenTemplateItem(year, subj, slot, missingLes, chap, tb, 10 + idx)
                : buildSingleTemplateItem(year, subj, slot, missingLes, chap, tb, 10 + idx);
            generatedItems.push(extraItem);
            generatedCount += 1;
            if (extraItem.lesson) coveredLessons.add(extraItem.lesson);
            if (extraItem.chapId) coveredChapters.add(extraItem.chapId);
            (extraItem.knowledgeTags || []).forEach((t) => allTags.add(t));
          }
        );
      });
    }

    if (generatedItems.length > 0) {
      outPapers[year] = {
        year: Number(year),
        title:
          basePaper?.title ||
          `${year} 年四川高考真题与题型全覆盖模板库（语数英+物化生）`,
        note: `已自动补齐 ${year} 年语数英、物化生全题型（单选/多选/主观解答）与高频考点标签模板，可直接盲做并对照参考答案自查。`,
        materials: {},
        items: generatedItems,
      };
    }
  });

  return {
    papers: outPapers,
    generatedCount,
    coveredYears: years.map(Number),
    coveredLessonsCount: coveredLessons.size,
    coveredChaptersCount: coveredChapters.size,
    knowledgeTagsCount: allTags.size,
    generatedAt: new Date().toISOString(),
  };
}

function subjLessonsForGapCheck(
  subjLessons: Lesson[],
  existingItems: RealExamItem[],
  generatedItems: RealExamItem[]
): Lesson[] {
  const covered = new Set<string>();
  existingItems.forEach((it) => it.lesson && covered.add(it.lesson));
  generatedItems.forEach((it) => it.lesson && covered.add(it.lesson));
  return subjLessons.filter((l) => !covered.has(l.id));
}

/**
 * 将基础真题库与注入到应用状态 state.injectedExams 中的数据模板无缝合并
 */
const MERGE_REAL_CACHE = new WeakMap<
  Record<string, RealExamPaper>,
  WeakMap<Record<string, RealExamPaper>, Record<string, RealExamPaper>>
>();
const NO_INJECTED_SENTINEL: Record<string, RealExamPaper> = {};

export function mergeRealExamsWithInjected(
  baseMap: Record<string, RealExamPaper>,
  injected?: Record<string, RealExamPaper>
): Record<string, RealExamPaper> {
  const injKey = injected || NO_INJECTED_SENTINEL;
  let inner = MERGE_REAL_CACHE.get(baseMap);
  if (!inner) {
    inner = new WeakMap();
    MERGE_REAL_CACHE.set(baseMap, inner);
  }
  const hit = inner.get(injKey);
  if (hit) return hit;

  const out: Record<string, RealExamPaper> = {};
  Object.entries(baseMap).forEach(([yr, paper]) => {
    out[yr] = {
      ...paper,
      materials: { ...(paper.materials || {}) },
      items: [...paper.items],
    };
  });

  if (!injected) {
    inner.set(injKey, out);
    return out;
  }

  Object.entries(injected).forEach(([yr, tplPaper]) => {
    if (!tplPaper || !Array.isArray(tplPaper.items)) return;
    if (!out[yr]) {
      out[yr] = {
        ...tplPaper,
        materials: { ...(tplPaper.materials || {}) },
        items: [...tplPaper.items],
      };
    } else {
      const seen = new Set(out[yr].items.map((it) => it.id));
      const newItems = tplPaper.items.filter((it) => !seen.has(it.id));
      out[yr].items = [...out[yr].items, ...newItems];
      out[yr].materials = { ...out[yr].materials, ...(tplPaper.materials || {}) };
    }
  });

  inner.set(injKey, out);
  return out;
}
