import {
  CHAINS,
  LESSONS,
  LESSON_MAP,
  LESSON_VISUAL_MAP,
  REAL_EXAMS,
  SICHUAN_DRILLS,
  SUBJECTS,
  getLessonChapters,
} from './curriculum';
import { getLessonDeepGuide } from './lessonEnrichment';
import { Lesson, SubjectKey } from '../types/workbench';
import {
  CuratedSecondarySpec,
  DeepAtomKind,
  DeepAtomNode,
  DeepBranchKind,
  DeepBranchNode,
  HighFreqExamLink,
  SecondaryAtomNode,
  TertiaryFormulaNode,
  TextbookPageMapping,
  TopologyVisualPlaceholder,
  buildCuratedSecondaryNodes,
} from './topology/types';
import { PHYSICS_TOPOLOGY_SPECS } from './topology/physicsTopology';
import { MATH_TOPOLOGY_SPECS } from './topology/mathTopology';
import { CHEM_TOPOLOGY_SPECS } from './topology/chemTopology';
import { BIO_TOPOLOGY_SPECS } from './topology/bioTopology';
import { CHINESE_ENGLISH_TOPOLOGY_SPECS } from './topology/chineseEnglishTopology';
import { MASTERY_750_TOPOLOGY_SPECS } from './mastery750';
import rawPhyAtomicJson from './extracted/phy_atomic_topology.json';
import rawChemAtomicJson from './extracted/chem_atomic_topology.json';
import rawBioAtomicJson from './extracted/bio_atomic_topology.json';

export type {
  CuratedSecondarySpec,
  DeepAtomKind,
  DeepAtomNode,
  DeepBranchKind,
  DeepBranchNode,
  HighFreqExamLink,
  SecondaryAtomNode,
  TertiaryFormulaNode,
  TextbookPageMapping,
  TopologyVisualPlaceholder,
};

export interface JsonTertiaryFormulaEntry {
  id: string;
  nodeTier: '三级应用公式点';
  label: string;
  formula: string;
  applicationRule: string;
  pitfall: string;
  atomKind: DeepAtomKind;
  textbookRef: TextbookPageMapping;
  highFreqExams: HighFreqExamLink;
  visualPlaceholder: TopologyVisualPlaceholder;
}

export interface JsonSecondaryAtomEntry {
  id: string;
  nodeTier: '二级原子知识点';
  label: string;
  subLabel: string;
  branchKind: DeepBranchKind;
  textbookRef: TextbookPageMapping;
  visualPlaceholder: TopologyVisualPlaceholder;
  tertiaryFormulas: JsonTertiaryFormulaEntry[];
}

export interface JsonLessonTopologyEntry {
  lessonId: string;
  lessonNo: string;
  secondaryAtoms: JsonSecondaryAtomEntry[];
}

export interface ScienceSubjectJsonDoc {
  schemaVersion: string;
  depthLevels: number;
  tierNames: string[];
  subjectKey: 'phy' | 'chem' | 'bio';
  subjectName: string;
  textbookEdition: string;
  expandedAtomCount: number;
  lessons: JsonLessonTopologyEntry[];
}

export const SCIENCE_ATOMIC_TOPOLOGY_JSON: Record<
  'phy' | 'chem' | 'bio',
  ScienceSubjectJsonDoc
> = {
  phy: rawPhyAtomicJson as ScienceSubjectJsonDoc,
  chem: rawChemAtomicJson as ScienceSubjectJsonDoc,
  bio: rawBioAtomicJson as ScienceSubjectJsonDoc,
};

const JSON_LESSONS_BY_ID: Record<string, { subjectKey: 'phy' | 'chem' | 'bio'; entry: JsonLessonTopologyEntry }> =
  (() => {
    const map: Record<string, { subjectKey: 'phy' | 'chem' | 'bio'; entry: JsonLessonTopologyEntry }> = {};
    (['phy', 'chem', 'bio'] as const).forEach((sk) => {
      SCIENCE_ATOMIC_TOPOLOGY_JSON[sk].lessons.forEach((entry) => {
        map[entry.lessonId] = { subjectKey: sk, entry };
      });
    });
    return map;
  })();

export interface ScienceExpansionStatItem {
  subjectKey: 'phy' | 'chem' | 'bio';
  subjectName: string;
  textbookEdition: string;
  lessons: number;
  secondaryAtoms: number;
  tertiaryFormulas: number;
  totalExpandedNodes: number;
}

export function getScienceJsonExpansionStats(): Record<'phy' | 'chem' | 'bio', ScienceExpansionStatItem> {
  const result = {} as Record<'phy' | 'chem' | 'bio', ScienceExpansionStatItem>;
  (['phy', 'chem', 'bio'] as const).forEach((sk) => {
    const doc = SCIENCE_ATOMIC_TOPOLOGY_JSON[sk];
    const secondaryAtoms = doc.lessons.reduce((acc, l) => acc + l.secondaryAtoms.length, 0);
    const tertiaryFormulas = doc.lessons.reduce(
      (acc, l) => acc + l.secondaryAtoms.reduce((s, b) => s + b.tertiaryFormulas.length, 0),
      0
    );
    result[sk] = {
      subjectKey: sk,
      subjectName: doc.subjectName,
      textbookEdition: doc.textbookEdition,
      lessons: doc.lessons.length,
      secondaryAtoms,
      tertiaryFormulas,
      totalExpandedNodes: secondaryAtoms + tertiaryFormulas,
    };
  });
  return result;
}

const ALL_CURATED_SPECS: Record<string, CuratedSecondarySpec[]> = {
  ...PHYSICS_TOPOLOGY_SPECS,
  ...MATH_TOPOLOGY_SPECS,
  ...CHEM_TOPOLOGY_SPECS,
  ...BIO_TOPOLOGY_SPECS,
  ...CHINESE_ENGLISH_TOPOLOGY_SPECS,
  ...MASTERY_750_TOPOLOGY_SPECS,
};

const SUBJECT_DEFAULT_BOOK: Record<SubjectKey, string> = {
  chinese: '统编版 语文 必修/选必',
  math: '人教A版 数学 必修/选必',
  english: '外研版 英语 必修/选必',
  phy: '教科版 物理 必修/选必',
  chem: '人教版 化学 必修/选必',
  bio: '人教版 生物 必修/选必',
};

// Pre-index real exam papers by lessonId for high-frequency exam association
const LESSON_REAL_EXAM_INDEX: Record<
  string,
  { years: string[]; tags: string[]; qTypes: string[] }
> = (() => {
  const idx: Record<string, { years: Set<string>; tags: Set<string>; qTypes: Set<string> }> = {};
  Object.entries(REAL_EXAMS).forEach(([yr, paper]) => {
    paper.items.forEach((item) => {
      if (!item.lesson) return;
      if (!idx[item.lesson]) {
        idx[item.lesson] = { years: new Set(), tags: new Set(), qTypes: new Set() };
      }
      idx[item.lesson].years.add(`${yr}真题`);
      if (item.no) idx[item.lesson].tags.add(`${yr}·T${item.no}`);
      item.knowledgeTags?.slice(0, 2).forEach((t) => idx[item.lesson!].tags.add(t));
      const qLabel =
        item.type === 'multi'
          ? '多选题'
          : item.type === 'open'
          ? item.subType || '综合压轴大题'
          : '单选题';
      idx[item.lesson].qTypes.add(qLabel);
    });
  });
  const out: Record<string, { years: string[]; tags: string[]; qTypes: string[] }> = {};
  Object.entries(idx).forEach(([lid, v]) => {
    out[lid] = {
      years: Array.from(v.years).sort().reverse().slice(0, 4),
      tags: Array.from(v.tags).slice(0, 4),
      qTypes: Array.from(v.qTypes).slice(0, 3),
    };
  });
  return out;
})();

function buildHighFreqExamsForLesson(
  lesson: Lesson,
  atomKind: DeepAtomKind,
  label: string,
  section: string,
  pages: string
): HighFreqExamLink {
  const realMeta = LESSON_REAL_EXAM_INDEX[lesson.id];
  const drillMeta = SICHUAN_DRILLS.filter((d) => d.lessonId === lesson.id);
  const subjName = SUBJECTS[lesson.chain].name;

  const frequencyTier: HighFreqExamLink['frequencyTier'] =
    atomKind === 'trap'
      ? '常考易错'
      : atomKind === 'formula' || atomKind === 'lab'
      ? '必考核心'
      : atomKind === 'template' || atomKind === 'model'
      ? '高频压轴'
      : '选填稳分';

  const examTags = [
    ...(realMeta?.tags.slice(0, 2) || []),
    ...drillMeta.slice(0, 2).map((d) => d.tag),
    `${subjName}第${lesson.no}讲`,
  ].filter(Boolean);

  const questionTypes =
    realMeta?.qTypes.length
      ? realMeta.qTypes
      : atomKind === 'lab'
      ? ['实验探究题', '选择题']
      : atomKind === 'template'
      ? ['主观大题', '综合简答']
      : ['选择题', '计算/填空题'];

  const linkedYears =
    realMeta?.years.length ? realMeta.years : ['2025四川', '2024新课标'];

  return {
    frequencyTier,
    examTags: Array.from(new Set(examTags)).slice(0, 4),
    questionTypes,
    sichuanFocus: `紧扣${section}（${pages}）与「${label}」，对标四川新高考及成都/绵阳诊断高频考查方式`,
    linkedYears,
  };
}

function shortAtomLabel(text: string, maxLen = 12): string {
  const cleaned = text
    .replace(/^【[^】]+】/, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .split(/[：:。；;，,]/)[0]
    .trim();
  if (!cleaned) return text.slice(0, maxLen);
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen)}…` : cleaned;
}

function splitFormulaAndRule(raw: string): { formula: string; rule: string } {
  const clean = raw.replace(/\*\*/g, '').trim();
  const eqMatch = clean.match(/([A-Za-zΔπαβγλρηωΦΨ∑∫][A-Za-z0-9_ΔπαβγλρηωΦΨ₀₁₂₃⁺⁻·/×\s()（）]*[=＝≈≥≤><→↔][^\n；;。]{1,38})/);
  if (eqMatch) {
    return {
      formula: eqMatch[1].trim(),
      rule: clean,
    };
  }
  const colonIdx = clean.search(/[：:]/);
  if (colonIdx > 0 && colonIdx < 24) {
    return {
      formula: clean.slice(0, colonIdx).trim(),
      rule: clean.slice(colonIdx + 1).trim() || clean,
    };
  }
  return {
    formula: clean.length > 28 ? `${clean.slice(0, 28)}…` : clean,
    rule: clean,
  };
}

function inferSlotTag(kind: DeepAtomKind, text: string): string {
  if (kind === 'lab') return '实验操作与误差图谱';
  if (kind === 'trap') return '易错边界与反例警戒';
  if (kind === 'formula') return '定量公式与关系推演';
  if (kind === 'derivation') return '步进推导链图示';
  if (kind === 'template') return '规范踩分答题模板';
  if (kind === 'criterion') return '判定判据对照表';
  if (text.includes('图') || text.includes('曲线') || text.includes('斜率')) return '函数/图像几何解读';
  return '教材考纲原子核查';
}

const branchesCache = new Map<string, SecondaryAtomNode[]>();

/**
 * 为任意讲次（全 80 讲）生成四层超细分知识拓扑子树：
 * 0层 学科枢纽 → 1层 80讲专题 → 2层「二级原子知识点」→ 3层「三级应用公式点」（叶子节点）
 * 每个叶子节点均补全 textbookRef（精确教材页码映射）、highFreqExams（高频考点关联）与 visualPlaceholder（视觉占位符）。
 */
export function getLessonDeepBranches(lesson: Lesson): SecondaryAtomNode[] {
  const cached = branchesCache.get(lesson.id);
  if (cached) return cached;

  const branches: SecondaryAtomNode[] = [];
  const specs = ALL_CURATED_SPECS[lesson.id] || [];
  const diagKind = LESSON_VISUAL_MAP[lesson.id]?.kind || specs[0]?.diagramKind || 'default';
  const primarySpec = specs[0];
  const fallbackBook = primarySpec?.book || SUBJECT_DEFAULT_BOOK[lesson.chain];
  const fallbackPages = primarySpec?.pages || '教材核心节次';

  // 0. 挂载理化生分级 JSON 扩充底层原子知识点与公式点（phy 55 + chem 57 + bio 56 叶子）
  const jsonEntry = JSON_LESSONS_BY_ID[lesson.id];
  if (jsonEntry) {
    jsonEntry.entry.secondaryAtoms.forEach((sec) => {
      const atoms: TertiaryFormulaNode[] = sec.tertiaryFormulas.map((leaf) => ({
        id: leaf.id,
        lessonId: lesson.id,
        branchId: sec.id,
        subjectKey: lesson.chain,
        nodeTier: '三级应用公式点',
        label: leaf.label,
        formula: leaf.formula,
        applicationRule: leaf.applicationRule,
        pitfall: leaf.pitfall,
        fullText: `${leaf.formula} ｜ 用法：${leaf.applicationRule} ｜ 避坑：${leaf.pitfall}`,
        atomKind: leaf.atomKind,
        textbookRef: leaf.textbookRef,
        highFreqExams: leaf.highFreqExams,
        visualPlaceholder: leaf.visualPlaceholder,
        isExpandedJsonNode: true,
      }));
      branches.push({
        id: sec.id,
        lessonId: lesson.id,
        subjectKey: lesson.chain,
        nodeTier: '二级原子知识点',
        label: sec.label,
        subLabel: sec.subLabel,
        branchKind: sec.branchKind,
        textbookRef: sec.textbookRef,
        visualPlaceholder: sec.visualPlaceholder,
        isExpandedJsonNode: true,
        atoms,
      });
    });
  }

  // 1. 挂载精编的「二级原子知识点 -> 三级应用公式点」核心分支
  if (specs.length > 0) {
    const curatedBranches = buildCuratedSecondaryNodes(lesson.id, lesson.chain, specs).map((br) => ({
      ...br,
      atoms: br.atoms.map((a) => ({
        ...a,
        highFreqExams: buildHighFreqExamsForLesson(
          lesson,
          a.atomKind,
          a.label,
          a.textbookRef.section,
          a.textbookRef.pages
        ),
      })),
    }));
    branches.push(...curatedBranches);
  }

  // 2. 融合四川对应教材章节（subjects.json 611 条考点 + textbook.json 节次/实验/课后题）
  //    保留 chapId 和 ptIdx，确保在拓扑中点选叶子节点时可同步推进教材考纲掌握度（state.pts）
  const mappedChapters = getLessonChapters(lesson.id);
  mappedChapters.forEach(({ chapter, textbook }) => {
    const branchId = `branch:${lesson.id}:chap:${chapter.id}`;
    const sectionStr = textbook?.sections?.slice(0, 2).join(' / ') || chapter.name;
    const hwAnchor = textbook?.hw || '教材节末练习';
    const chapterPages = primarySpec?.pages || fallbackPages;

    const atoms: TertiaryFormulaNode[] = chapter.pts.map((pt, pi) => {
      const atomKind: DeepAtomKind =
        pt.includes('实验') || pt.includes('测定') || pt.includes('观察')
          ? 'lab'
          : pt.includes('注意') || pt.includes('易错') || pt.includes('陷阱') || pt.includes('坑') || pt.includes('区别')
          ? 'trap'
          : pt.includes('=') || pt.includes('＝') || pt.includes('公式') || pt.includes('定律')
          ? 'formula'
          : pt.includes('判定') || pt.includes('条件') || pt.includes('比较')
          ? 'criterion'
          : 'point';

      const { formula, rule } = splitFormulaAndRule(pt);
      const slotTag = inferSlotTag(atomKind, pt);
      const label = shortAtomLabel(pt, 12);
      const pitfall =
        atomKind === 'trap'
          ? pt
          : `逐字核对前提与适用范围，避免把「${shortAtomLabel(pt, 9)}」误用到边界之外`;

      return {
        id: `atom:${lesson.id}:${chapter.id}:${pi}`,
        lessonId: lesson.id,
        branchId,
        subjectKey: lesson.chain,
        nodeTier: '三级应用公式点',
        label,
        formula,
        applicationRule: rule,
        pitfall,
        fullText: `${pt}（教材锚点：${chapter.book} · ${sectionStr}）`,
        atomKind,
        textbookRef: {
          book: chapter.book || fallbackBook,
          section: sectionStr,
          pages: chapterPages,
          anchor: `考纲第 ${pi + 1} 条 · ${chapter.name}`,
        },
        highFreqExams: buildHighFreqExamsForLesson(
          lesson,
          atomKind,
          label,
          sectionStr,
          chapterPages
        ),
        visualPlaceholder: {
          diagramKind: diagKind,
          slotTag,
          equationGlyph: formula.length > 26 ? `${formula.slice(0, 26)}…` : formula,
          placeholderCaption: `${slotTag} · ${chapter.book} ${chapterPages}`,
        },
        chapId: chapter.id,
        ptIdx: pi,
      };
    });

    if (textbook?.labs && textbook.labs.length > 0) {
      textbook.labs.forEach((lab, li) => {
        const { formula } = splitFormulaAndRule(lab);
        const label = `实验:${shortAtomLabel(lab, 9)}`;
        atoms.push({
          id: `atom:${lesson.id}:${chapter.id}:lab:${li}`,
          lessonId: lesson.id,
          branchId,
          subjectKey: lesson.chain,
          nodeTier: '三级应用公式点',
          label,
          formula,
          applicationRule: `教材必做实验：${lab}`,
          pitfall: '明确实验自变量、控制变量、仪器读数精度与系统误差偏大/偏小方向',
          fullText: `教材必做实验：${lab}`,
          atomKind: 'lab',
          textbookRef: {
            book: chapter.book || fallbackBook,
            section: sectionStr,
            pages: chapterPages,
            anchor: `必做实验 #${li + 1}`,
          },
          highFreqExams: buildHighFreqExamsForLesson(
            lesson,
            'lab',
            label,
            sectionStr,
            chapterPages
          ),
          visualPlaceholder: {
            diagramKind: diagKind,
            slotTag: '教材实验装置与误差图',
            equationGlyph: formula.length > 26 ? `${formula.slice(0, 26)}…` : formula,
            placeholderCaption: `实验图谱 · ${chapter.book} ${chapterPages}`,
          },
        });
      });
    }

    if (atoms.length > 0) {
      branches.push({
        id: branchId,
        lessonId: lesson.id,
        subjectKey: lesson.chain,
        nodeTier: '二级原子知识点',
        label: `教材考纲·${shortAtomLabel(chapter.name, 10)}`,
        subLabel: `${chapterPages} · ${atoms.length}个公式/考点`,
        branchKind: textbook?.labs?.length ? 'lab' : 'chapter',
        textbookRef: {
          book: chapter.book || fallbackBook,
          section: sectionStr,
          pages: chapterPages,
          anchor: hwAnchor,
        },
        visualPlaceholder: {
          diagramKind: diagKind,
          slotTag: '教材节次考纲核查',
          equationGlyph: atoms[0].formula.slice(0, 24),
          placeholderCaption: `${chapter.book} · ${sectionStr}`,
        },
        chapId: chapter.id,
        atoms,
      });
    }
  });

  // 3. 提炼本讲「考场触发动作与例题/步骤推演」作为补充「二级原子知识点」
  const triggerLeaves: TertiaryFormulaNode[] = [];
  const tacticalBranchId = `branch:${lesson.id}:tactical`;
  const deepGuide = getLessonDeepGuide(lesson.id, lesson.chain);
  const tacticalSection = primarySpec?.section || lesson.title;

  deepGuide.triggers.forEach((tr, ti) => {
    const label = `触发:${shortAtomLabel(tr.cue, 10)}`;
    triggerLeaves.push({
      id: `leaf:${lesson.id}:trig:${ti}`,
      lessonId: lesson.id,
      branchId: tacticalBranchId,
      subjectKey: lesson.chain,
      nodeTier: '三级应用公式点',
      label,
      formula: tr.cue,
      applicationRule: tr.action,
      pitfall: deepGuide.contrast.wrongIntuition,
      fullText: `题干触发词「${tr.cue}」 → 标准动作：${tr.action}`,
      atomKind: 'derivation',
      textbookRef: {
        book: fallbackBook,
        section: tacticalSection,
        pages: fallbackPages,
        anchor: `考场触发条件反射 #${ti + 1}`,
      },
      highFreqExams: buildHighFreqExamsForLesson(
        lesson,
        'derivation',
        label,
        tacticalSection,
        fallbackPages
      ),
      visualPlaceholder: {
        diagramKind: diagKind,
        slotTag: '题干信号→动作流程图',
        equationGlyph: tr.cue.length > 26 ? `${tr.cue.slice(0, 26)}…` : tr.cue,
        placeholderCaption: `触发链路 · 第 ${lesson.no} 讲（${fallbackPages}）`,
      },
    });
  });

  const warnBlocks = lesson.blocks.filter((b) => b.t === 'warn' || b.t === 'key');
  warnBlocks.slice(0, 4).forEach((b, bi) => {
    const raw = 'x' in b ? b.x.replace(/\*\*/g, '') : '';
    if (!raw) return;
    const { formula, rule } = splitFormulaAndRule(raw);
    const kind: DeepAtomKind = b.t === 'warn' ? 'trap' : 'formula';
    const label = shortAtomLabel(raw, 12);
    triggerLeaves.push({
      id: `leaf:${lesson.id}:blk:${bi}`,
      lessonId: lesson.id,
      branchId: tacticalBranchId,
      subjectKey: lesson.chain,
      nodeTier: '三级应用公式点',
      label,
      formula,
      applicationRule: rule,
      pitfall: b.t === 'warn' ? raw : `应用「${shortAtomLabel(raw, 8)}」时需核对讲义限定条件`,
      fullText: raw,
      atomKind: kind,
      textbookRef: {
        book: fallbackBook,
        section: tacticalSection,
        pages: fallbackPages,
        anchor: `讲义${b.t === 'warn' ? '避坑警示' : '核心结论'} #${bi + 1}`,
      },
      highFreqExams: buildHighFreqExamsForLesson(
        lesson,
        kind,
        label,
        tacticalSection,
        fallbackPages
      ),
      visualPlaceholder: {
        diagramKind: diagKind,
        slotTag: b.t === 'warn' ? '高频失分雷区警示' : '核心结论公式卡',
        equationGlyph: formula.length > 26 ? `${formula.slice(0, 26)}…` : formula,
        placeholderCaption: `${fallbackBook} ${fallbackPages} · 第${lesson.no}讲讲义`,
      },
    });
  });

  const drills = SICHUAN_DRILLS.filter((d) => d.lessonId === lesson.id);
  drills.slice(0, 2).forEach((d, di) => {
    const label = `母题:${shortAtomLabel(d.tag, 9)}`;
    triggerLeaves.push({
      id: `leaf:${lesson.id}:drill:${di}`,
      lessonId: lesson.id,
      branchId: tacticalBranchId,
      subjectKey: lesson.chain,
      nodeTier: '三级应用公式点',
      label,
      formula: `${d.tag}（${d.difficulty}）`,
      applicationRule: d.why,
      pitfall: d.pitfall,
      fullText: `${d.tag}（${d.difficulty}）：${d.pitfall}`,
      atomKind: 'template',
      textbookRef: {
        book: fallbackBook,
        section: tacticalSection,
        pages: fallbackPages,
        anchor: `四川对标母题：${d.tag}`,
      },
      highFreqExams: {
        frequencyTier: d.difficulty === '难' ? '高频压轴' : '必考核心',
        examTags: [d.tag, `四川特训第${lesson.no}讲`],
        questionTypes: ['选择题', '四川诊断压轴变式'],
        sichuanFocus: `${d.why.slice(0, 48)}${d.why.length > 48 ? '…' : ''}`,
        linkedYears: ['2025四川', '2024新课标'],
      },
      visualPlaceholder: {
        diagramKind: diagKind,
        slotTag: '四川真题命题母题',
        equationGlyph: d.tag,
        placeholderCaption: `母题迁移 · 第${lesson.no}讲 ${fallbackPages}`,
      },
    });
  });

  if (triggerLeaves.length > 0) {
    branches.push({
      id: tacticalBranchId,
      lessonId: lesson.id,
      subjectKey: lesson.chain,
      nodeTier: '二级原子知识点',
      label: '考场触发动作与命题雷区',
      subLabel: `${fallbackPages} · ${triggerLeaves.length}个触发公式点`,
      branchKind: 'trap',
      textbookRef: {
        book: fallbackBook,
        section: tacticalSection,
        pages: fallbackPages,
        anchor: `第 ${lesson.no} 讲 讲义与直觉纠偏`,
      },
      visualPlaceholder: {
        diagramKind: diagKind,
        slotTag: '题干信号→步骤模板',
        equationGlyph: triggerLeaves[0].formula.slice(0, 24),
        placeholderCaption: `${fallbackBook} ${fallbackPages}`,
      },
      atoms: triggerLeaves,
    });
  }

  branchesCache.set(lesson.id, branches);
  return branches;
}

export const getLessonTopologyTree = getLessonDeepBranches;

export interface SubjectTopologyStatsItem {
  lessons: number;
  branches: number;
  atoms: number;
  secondaryAtoms: number;
  tertiaryFormulas: number;
}

/**
 * 统计各科四层拓扑深度：
 * 1层讲次 / 2层二级原子知识点 / 3层三级应用公式点（叶子节点）
 */
export function getSubjectTopologyStats(): Record<SubjectKey, SubjectTopologyStatsItem> {
  const stats = {} as Record<SubjectKey, SubjectTopologyStatsItem>;
  CHAINS.forEach((c) => {
    stats[c.id] = {
      lessons: 0,
      branches: 0,
      atoms: 0,
      secondaryAtoms: 0,
      tertiaryFormulas: 0,
    };
  });
  LESSONS.forEach((l) => {
    const br = getLessonDeepBranches(l);
    const leafCount = br.reduce((acc, b) => acc + b.atoms.length, 0);
    stats[l.chain].lessons += 1;
    stats[l.chain].branches += br.length;
    stats[l.chain].secondaryAtoms += br.length;
    stats[l.chain].atoms += leafCount;
    stats[l.chain].tertiaryFormulas += leafCount;
  });
  return stats;
}

export function findDeepAtomById(atomId: string): TertiaryFormulaNode | null {
  for (const les of LESSONS) {
    const branches = getLessonDeepBranches(les);
    for (const br of branches) {
      const found = br.atoms.find((a) => a.id === atomId);
      if (found) return found;
    }
  }
  return null;
}

export function findDeepBranchById(
  branchId: string
): { branch: SecondaryAtomNode; lesson: Lesson } | null {
  for (const les of LESSONS) {
    const branches = getLessonDeepBranches(les);
    const found = branches.find((b) => b.id === branchId);
    if (found) return { branch: found, lesson: les };
  }
  return null;
}

export function getLessonTotalAtomCount(lessonId: string): number {
  const les = LESSON_MAP[lessonId];
  if (!les) return 0;
  return getLessonDeepBranches(les).reduce((acc, b) => acc + b.atoms.length, 0);
}
