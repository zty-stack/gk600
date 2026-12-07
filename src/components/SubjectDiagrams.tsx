import React, { useState } from 'react';
import { BookOpen, Maximize2 } from 'lucide-react';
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
  ATOM_KIND_META,
  DiagramInnerPaths,
  LESSON_TO_DIAGRAM_KIND,
  LessonDiagramThumb,
  MicroSlotBadge,
  SUBJ_ACCENT,
} from './diagrams/DiagramThumbs';
import {
  TertiaryFormulaNode,
  TextbookPageMapping,
  TopologyVisualPlaceholder,
} from '../data/topology/types';

export {
  ATOM_KIND_META,
  DiagramInnerPaths,
  LESSON_TO_DIAGRAM_KIND,
  LessonDiagramThumb,
  MicroSlotBadge,
};

export const ExtendedDiagramSvg: React.FC<{ kind: string }> = ({ kind }) => {
  switch (kind) {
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
      : hf.frequencyTier === '高频核心'
      ? 'text-blue-800 border-blue-200 bg-blue-50/70'
      : hf.frequencyTier === '常考易错'
      ? 'text-amber-800 border-amber-200 bg-amber-50/70'
      : 'text-emerald-800 border-emerald-200 bg-emerald-50/70';

  return (
    <>
      <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-3.5 space-y-2.5 text-xs shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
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
              className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-bold cursor-pointer transition-colors ${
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
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500">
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

        <div className={`rounded-lg border px-2.5 py-1.5 text-[11px] space-y-1 ${tierTone}`}>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
            <span className="font-bold">
              高频考点 · {hf.frequencyTier} · {hf.questionTypes.join(' / ')}
            </span>
            <span className="font-mono-num text-[11px] opacity-85">
              {hf.linkedYears.join(' · ')}
            </span>
          </div>
          <div className="text-[11px] text-slate-700 leading-relaxed">
            <span className="font-semibold text-slate-800">{hf.examTags.slice(0, 3).join(' · ')}</span>
            {!compact && hf.sichuanFocus ? <> — <SciText text={hf.sichuanFocus} /></> : null}
          </div>
        </div>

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

        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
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
