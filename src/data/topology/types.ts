import { SubjectKey } from '../../types/workbench';
import { truncateSciLabel } from '../../utils/sciText';

export type DeepBranchKind = 'chapter' | 'model' | 'formula' | 'trap' | 'lab' | 'concept' | 'criterion';
export type DeepAtomKind = 'point' | 'formula' | 'trap' | 'lab' | 'criterion' | 'derivation' | 'template' | 'model';

/**
 * 叶子节点（三级应用公式点）及二级原子知识点的精确教材页码映射
 */
export interface TextbookPageMapping {
  book: string;       // 例：教科版 物理 必修第一册 / 人教A版 数学 选择性必修二
  section: string;    // 例：第二章 第2节 匀变速直线运动规律
  pages: string;      // 例：P34–P37
  anchor: string;     // 例：例题2 · 思考与讨论 · 练习与应用T3
}

/**
 * 叶子节点的高频考点与四川真题/地市诊断关联
 */
export interface HighFreqExamLink {
  frequencyTier: '高频核心' | '高频压轴' | '常考易错' | '选填稳分';
  examTags: string[];       // 例：['四川物理T7', '成都一诊', '绵阳二诊']
  questionTypes: string[];  // 例：['多选题', '压轴计算题']
  sichuanFocus: string;     // 四川新高考命题角度与阅卷采分点
  linkedYears: string[];    // 关联真题年份标签，例：['2025四川', '2024新课标']
}

/**
 * 叶子节点知识拓扑视觉占位符（离线高清 SVG 矢量图解 + 公式图示）
 */
export interface TopologyVisualPlaceholder {
  diagramKind: string;          // 映射至 SubjectDiagrams 的矢量图解类型
  slotTag: string;              // 视觉占位符类型标签（如：图像斜率面积 / 矢量三角形 / 反应能垒）
  equationGlyph: string;        // 核心公式/结构式视觉符号预览
  placeholderCaption: string;   // 视觉图谱占位说明
}

/**
 * 三级应用公式点（知识拓扑树最细粒度叶子节点）
 */
export interface TertiaryFormulaNode {
  id: string;
  lessonId: string;
  branchId: string;
  subjectKey: SubjectKey;
  nodeTier: '三级应用公式点';
  label: string;
  formula: string;
  applicationRule: string;
  pitfall: string;
  fullText: string;
  atomKind: DeepAtomKind;
  textbookRef: TextbookPageMapping;
  highFreqExams: HighFreqExamLink;
  visualPlaceholder: TopologyVisualPlaceholder;
  isExpandedJsonNode?: boolean;
  chapId?: string;
  ptIdx?: number;
}

/**
 * 二级原子知识点（挂在 80 讲一级专题下的细分原子概念节点）
 */
export interface SecondaryAtomNode {
  id: string;
  lessonId: string;
  subjectKey: SubjectKey;
  nodeTier: '二级原子知识点';
  label: string;
  subLabel: string;
  branchKind: DeepBranchKind;
  textbookRef: TextbookPageMapping;
  visualPlaceholder: TopologyVisualPlaceholder;
  isExpandedJsonNode?: boolean;
  chapId?: string;
  atoms: TertiaryFormulaNode[];
}

// Backward-compatible type aliases
export type DeepAtomNode = TertiaryFormulaNode;
export type DeepBranchNode = SecondaryAtomNode;

/**
 * 紧凑型三级公式叶子元组：
 * [label, formula, applicationRule, pitfall, atomKind, pages, anchor, slotTag]
 */
export type FormulaLeafTuple = [
  label: string,
  formula: string,
  applicationRule: string,
  pitfall: string,
  atomKind: DeepAtomKind,
  pages: string,
  anchor: string,
  slotTag: string,
];

/**
 * 紧凑型二级原子知识点定义
 */
export interface CuratedSecondarySpec {
  title: string;
  sub: string;
  kind: DeepBranchKind;
  book: string;
  section: string;
  pages: string;
  anchor: string;
  diagramKind: string;
  leaves: FormulaLeafTuple[];
}

export function buildCuratedSecondaryNodes(
  lessonId: string,
  subjectKey: SubjectKey,
  specs: CuratedSecondarySpec[]
): SecondaryAtomNode[] {
  return specs.map((spec, bi) => {
    const branchId = `branch:${lessonId}:atom2:${bi}`;
    const atoms: TertiaryFormulaNode[] = spec.leaves.map((leaf, li) => {
      const [label, formula, applicationRule, pitfall, atomKind, pages, anchor, slotTag] = leaf;
      const fullText = `${formula} ｜ 用法：${applicationRule} ｜ 避坑：${pitfall}`;
      return {
        id: `leaf:${lessonId}:${bi}:${li}`,
        lessonId,
        branchId,
        subjectKey,
        nodeTier: '三级应用公式点',
        label,
        formula,
        applicationRule,
        pitfall,
        fullText,
        atomKind,
        textbookRef: {
          book: spec.book,
          section: spec.section,
          pages,
          anchor,
        },
        highFreqExams: {
          frequencyTier: atomKind === 'trap' ? '常考易错' : atomKind === 'formula' ? '必考核心' : '选填稳分',
          examTags: [`${spec.book.split(' ')[0]}考纲`, `${spec.section.slice(0, 12)}`],
          questionTypes: atomKind === 'lab' ? ['实验探究题'] : ['选择题', '综合计算/简答'],
          sichuanFocus: `${spec.section}（${pages}）${anchor}对应高频命题点`,
          linkedYears: ['2025四川', '2024新课标'],
        },
        visualPlaceholder: {
          diagramKind: spec.diagramKind,
          slotTag,
          equationGlyph: truncateSciLabel(formula, 27),
          placeholderCaption: `${slotTag} · ${spec.book} ${pages}（${anchor}）`,
        },
      };
    });

    return {
      id: branchId,
      lessonId,
      subjectKey,
      nodeTier: '二级原子知识点',
      label: spec.title,
      subLabel: `${spec.pages} · ${atoms.length}个三级公式点`,
      branchKind: spec.kind,
      textbookRef: {
        book: spec.book,
        section: spec.section,
        pages: spec.pages,
        anchor: spec.anchor,
      },
      visualPlaceholder: {
        diagramKind: spec.diagramKind,
        slotTag: spec.sub,
        equationGlyph: atoms[0]?.formula ? truncateSciLabel(atoms[0].formula, 24) : spec.title,
        placeholderCaption: `${spec.book} ${spec.section}（${spec.pages}）`,
      },
      atoms,
    };
  });
}
