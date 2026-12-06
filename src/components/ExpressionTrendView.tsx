import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Flame,
  GitBranch,
  PenTool,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_BG, SUBJECT_INK } from '../data/curriculum';
import { resolveKcId } from '../data/kcGraph';
import {
  CHINESE_ESSAY_THEMES,
  ENGLISH_CONTINUATION_TEMPLATES,
  STEM_SENTENCE_PATTERNS,
} from '../data/expressionLibrary';
import {
  ExpressionEvalResult,
  SavedMaterialSnippet,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import {
  evaluateChineseParagraph,
  evaluateEnglishContinuation,
  evaluateStemSentence,
} from '../utils/expressionGrader';
import { SciText } from '../utils/sciText';
import {
  computeHighProbabilityPredictions,
  computeTrendTagMatrix,
} from '../utils/trendPredictor';

interface ExpressionTrendViewProps {
  state: WorkbenchState;
  initialSubTab?: 'expression' | 'trend';
  onOpenLesson: (lessonId: string) => void;
  onOpenGenes: (geneId?: string) => void;
  onOpenRealExam: (year: string, lessonId: string) => void;
  onSaveMaterialSnippet?: (snippet: SavedMaterialSnippet) => void;
  onPinToRoi?: (kcOrChapKey: string) => void;
  onUpdateTrendFeedback?: (predictionId: string, status: 'pending' | 'hit' | 'miss') => void;
}

const ALL_SUBJ_FILTERS: { id: SubjectKey | 'all'; label: string }[] = [
  { id: 'all', label: '全科融合' },
  { id: 'phy', label: '物理' },
  { id: 'chem', label: '化学' },
  { id: 'bio', label: '生物' },
  { id: 'math', label: '数学' },
  { id: 'chinese', label: '语文' },
  { id: 'english', label: '英语' },
];

export const ExpressionTrendView: React.FC<ExpressionTrendViewProps> = ({
  state,
  initialSubTab = 'expression',
  onOpenLesson,
  onOpenGenes,
  onOpenRealExam,
  onSaveMaterialSnippet,
  onPinToRoi,
  onUpdateTrendFeedback,
}) => {
  const [subTab, setSubTab] = useState<'expression' | 'trend'>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // === Subtab 1: Expression Engine State ===
  const [exprTrack, setExprTrack] = useState<'chinese' | 'english' | 'stem'>('chinese');
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  // Chinese Essay State
  const [cnThemeId, setCnThemeId] = useState(CHINESE_ESSAY_THEMES[0].id);
  const [cnTier, setCnTier] = useState<'low' | 'mid' | 'high'>('high');
  const [cnShowDiff, setCnShowDiff] = useState(true);
  const [cnDraft, setCnDraft] = useState('');
  const [cnResult, setCnResult] = useState<ExpressionEvalResult | null>(null);

  // English Continuation State
  const [enSceneId, setEnSceneId] = useState(ENGLISH_CONTINUATION_TEMPLATES[0].id);
  const [enDraft, setEnDraft] = useState('');
  const [enResult, setEnResult] = useState<ExpressionEvalResult | null>(null);

  // Bio/Chem Long Sentence State
  const [stemSubjFilter, setStemSubjFilter] = useState<'all' | 'bio' | 'chem'>('all');
  const [stemId, setStemId] = useState(STEM_SENTENCE_PATTERNS[0].id);
  const [stemDraft, setStemDraft] = useState('');
  const [stemResult, setStemResult] = useState<ExpressionEvalResult | null>(null);
  const [stemChecklist, setStemChecklist] = useState<Record<string, boolean>>({
    cond: false,
    chain: false,
    control: false,
    unit: false,
  });

  const savedSnippets = state.savedMaterialSnippets || [];

  const handleSaveSnippet = (
    subj: SubjectKey,
    title: string,
    content: string,
    category: string
  ) => {
    if (!onSaveMaterialSnippet) return;
    onSaveMaterialSnippet({
      id: `snip-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      subj,
      title,
      content,
      category,
      savedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const activeCnTheme = useMemo(
    () => CHINESE_ESSAY_THEMES.find((t) => t.id === cnThemeId) || CHINESE_ESSAY_THEMES[0],
    [cnThemeId]
  );

  const activeEnTemplate = useMemo(
    () =>
      ENGLISH_CONTINUATION_TEMPLATES.find((t) => t.id === enSceneId) ||
      ENGLISH_CONTINUATION_TEMPLATES[0],
    [enSceneId]
  );

  const filteredStemPatterns = useMemo(
    () =>
      STEM_SENTENCE_PATTERNS.filter((p) =>
        stemSubjFilter === 'all' ? true : p.subj === stemSubjFilter
      ),
    [stemSubjFilter]
  );

  const activeStemPattern = useMemo(
    () =>
      filteredStemPatterns.find((p) => p.id === stemId) ||
      filteredStemPatterns[0] ||
      STEM_SENTENCE_PATTERNS[0],
    [filteredStemPatterns, stemId]
  );

  // === Subtab 2: Trend & Prediction State ===
  const [trendSubjFilter, setTrendSubjFilter] = useState<SubjectKey | 'all'>('all');

  const predictions = useMemo(
    () => computeHighProbabilityPredictions(state, trendSubjFilter),
    [state, trendSubjFilter]
  );

  const trendMatrix = useMemo(
    () => computeTrendTagMatrix(trendSubjFilter),
    [trendSubjFilter]
  );

  return (
    <div className="space-y-6">
      {/* Top Sub-navigation Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-blue-700">
            从「懂」到「写得对、写得漂亮」 · 从「刷过去」到「押未来」
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            {subTab === 'expression'
              ? '主观表达与作文升格引擎'
              : '历年真题考情趋势图谱与高概率押题'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {subTab === 'expression'
              ? '语文二元思辨骨架与段落升格 · 英语读后续写微动作链与 25 分自测 · 生物/化学长句采分关键词精准对标'
              : '动态扫描 2011–2026 真题与川内名市诊断，追踪考点冷热、设问演变、情境迁移与个人薄弱度合成押题靶单'}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-[#F8F6F1] p-1 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('expression')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'expression'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            <span>主观表达升格引擎</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('trend')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'trend'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            <span>考情趋势 & 押题预测</span>
          </button>
        </div>
      </div>

      {/* ================================================================ */}
      {/* SUBTAB 1: EXPRESSION UPGRADE ENGINE                              */}
      {/* ================================================================ */}
      {subTab === 'expression' && (
        <div className="space-y-5">
          {/* Saved Material Snippets Bar */}
          <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Bookmark className="h-3.5 w-3.5 text-blue-700" />
              <span className="font-bold text-slate-900">考场高分句式素材卡夹</span>
              <span className="font-mono-num text-[11px] text-slate-500">
                已收藏 {savedSnippets.length} 条（可跨科一键引用）
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowSavedDrawer((v) => !v)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-400 cursor-pointer whitespace-nowrap"
            >
              {showSavedDrawer ? '收起素材夹' : `查看已藏素材 (${savedSnippets.length})`}
            </button>
          </div>

          {showSavedDrawer && (
            <div className="rounded-xl border border-blue-200 bg-white p-4 space-y-2.5 text-xs">
              {savedSnippets.length === 0 ? (
                <div className="text-slate-500 py-2">
                  暂未收藏句式。点击下方任意「点题锚句」「满分句」或「标答句式」旁的收藏按钮即可加入。
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {savedSnippets.map((sn) => (
                    <div
                      key={sn.id}
                      className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-slate-900">{sn.title}</span>
                        <span className="font-mono-num text-slate-500">{sn.category}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        <SciText text={sn.content} />
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3 Track Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'chinese' as const,
                title: '语文作文：素材 — 结构 — 升格',
                sub: '3 大高频思辨母题 · 三类→一类段拆解对照 · 60 分制段落诊断',
              },
              {
                id: 'english' as const,
                title: '英语读后续写：动作链 — 情绪 — 升华',
                sub: '3 类黄金场景模板 · 四阶情绪曲线与倒装升格 · 25 分制在线自检',
              },
              {
                id: 'stem' as const,
                title: '生物/化学大题：口水话 vs 标答话术',
                sub: '6 组高频主观长句规范 · 必中因果逻辑词检测 · 防步骤跳分',
              },
            ].map((item) => {
              const active = exprTrack === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setExprTrack(item.id)}
                  className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white hover:border-blue-400 text-slate-900'
                  }`}
                >
                  <div className="text-xs font-bold">{item.title}</div>
                  <div
                    className={`mt-1 text-[11px] leading-relaxed ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {item.sub}
                  </div>
                </button>
              );
            })}
          </div>

          {/* TRACK A: CHINESE ESSAY */}
          {exprTrack === 'chinese' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {CHINESE_ESSAY_THEMES.map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => {
                          setCnThemeId(th.id);
                          setCnResult(null);
                        }}
                        className={`rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          cnThemeId === th.id
                            ? 'border-blue-700 bg-blue-50 text-blue-900'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                        }`}
                      >
                        {th.title.split('（')[0]}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="inline-block rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                      {activeCnTheme.frequencyTag}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{activeCnTheme.title}</h3>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      <b className="text-slate-900">核心命题切口：</b>
                      {activeCnTheme.corePrompt}
                    </p>
                    <p className="text-xs text-blue-900 bg-blue-50/70 border border-blue-200 rounded-lg p-3 leading-relaxed">
                      <b>防偏题思辨张力：</b>
                      {activeCnTheme.dialecticalTension}
                    </p>
                  </div>

                  {/* 4-Step Structure Skeleton */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-800">考场 4 步思辨主体段骨架</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeCnTheme.structureSkeleton.map((st) => (
                        <div
                          key={st.step}
                          className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                            <span>{st.step}</span>
                            <span className="text-[11px] font-medium text-slate-500">{st.role}</span>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{st.formula}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Material Anchors */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-800">
                      去套路高辨识度素材库（杜绝爱迪生/居里夫人万能流水账）
                    </div>
                    <div className="space-y-2">
                      {activeCnTheme.materialAnchors.map((m) => (
                        <div
                          key={m.figure}
                          className="rounded-lg border border-slate-200 bg-white p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs font-bold text-slate-900">{m.figure}</div>
                            {onSaveMaterialSnippet && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSaveSnippet(
                                    'chinese',
                                    m.figure,
                                    m.reframeLine,
                                    activeCnTheme.title.split('（')[0]
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-[#FDFBF7] px-2 py-0.5 text-[10px] font-semibold text-blue-800 hover:border-blue-400 cursor-pointer whitespace-nowrap"
                              >
                                <Plus className="h-3 w-3" />
                                <span>收藏句式进素材卡</span>
                              </button>
                            )}
                          </div>
                          <div className="text-xs text-slate-600">{m.event}</div>
                          <div className="text-xs font-medium text-emerald-800 bg-emerald-50/70 rounded px-2.5 py-1.5 mt-1">
                            高分点题锚句：{m.reframeLine}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Tier Comparison + Live Paragraph Grader */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">三类 → 二类 → 一类段落升格对照</h4>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCnShowDiff((v) => !v)}
                        className={`rounded border px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                          cnShowDiff
                            ? 'border-blue-300 bg-blue-50 text-blue-900'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {cnShowDiff ? '已开改前/后逐句Diff' : '开启逐句Diff'}
                      </button>
                      <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                        {[
                          { k: 'low' as const, label: '三类 38分' },
                          { k: 'mid' as const, label: '二类 46分' },
                          { k: 'high' as const, label: '一类 55分' },
                        ].map((tab) => (
                          <button
                            key={tab.k}
                            type="button"
                            onClick={() => setCnTier(tab.k)}
                            className={`rounded px-2 py-1 font-semibold cursor-pointer ${
                              cnTier === tab.k
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    同一论点：{activeCnTheme.tierUpgradeDemo.topicSentence}
                  </div>

                  {cnShowDiff ? (
                    <SentenceDiffPanel
                      beforeText={activeCnTheme.tierUpgradeDemo.lowTierText}
                      afterText={activeCnTheme.tierUpgradeDemo.highTierText}
                      beforeLabel="改前 · 三类浅表复述"
                      afterLabel="改后 · 一类思辨升格（绿底为新增思辨锚段）"
                    />
                  ) : (
                    <div
                      className={`rounded-lg border p-3.5 text-xs leading-relaxed ${
                        cnTier === 'high'
                          ? 'border-emerald-300 bg-emerald-50/50 text-slate-900'
                          : cnTier === 'mid'
                            ? 'border-blue-200 bg-blue-50/40 text-slate-800'
                            : 'border-red-200 bg-red-50/40 text-slate-700'
                      }`}
                    >
                      {cnTier === 'high'
                        ? activeCnTheme.tierUpgradeDemo.highTierText
                        : cnTier === 'mid'
                          ? activeCnTheme.tierUpgradeDemo.midTierText
                          : activeCnTheme.tierUpgradeDemo.lowTierText}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-700">阅卷升格关键点拆解：</div>
                    {activeCnTheme.tierUpgradeDemo.upgradeBreakdown.map((b, idx) => (
                      <div key={idx} className="text-[11px] text-slate-600 flex items-start gap-1.5">
                        <span className="font-mono-num font-bold text-blue-700">{idx + 1}.</span>
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {activeCnTheme.upgradeVocabulary.map((v) => (
                      <span
                        key={v}
                        className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Live Evaluator */}
                <div className="rounded-xl border border-blue-200 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-blue-700" />
                      <span>试写议论段 → 实时阅卷升格诊断</span>
                    </h4>
                    <div className="flex gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setCnDraft(activeCnTheme.tierUpgradeDemo.lowTierText)}
                        className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
                      >
                        填三类反例
                      </button>
                      <button
                        type="button"
                        onClick={() => setCnDraft(activeCnTheme.tierUpgradeDemo.highTierText)}
                        className="text-blue-700 hover:text-blue-900 underline cursor-pointer"
                      >
                        填一类范例
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={5}
                    value={cnDraft}
                    onChange={(e) => setCnDraft(e.target.value)}
                    placeholder="输入你写的 150 字左右中心阐释段（建议包含“诚然…然而…”让步转折与“并非…而是…”因果桥梁）…"
                    className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!cnDraft.trim()}
                    onClick={() => setCnResult(evaluateChineseParagraph(cnDraft))}
                    className="w-full rounded-lg bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    运行阅卷尺度诊断（60 分制折算）
                  </button>

                  {cnResult && <EvalResultCard res={cnResult} />}
                </div>
              </div>
            </div>
          )}

          {/* TRACK B: ENGLISH CONTINUATION */}
          {exprTrack === 'english' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {ENGLISH_CONTINUATION_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setEnSceneId(tpl.id);
                          setEnResult(null);
                        }}
                        className={`rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          enSceneId === tpl.id
                            ? 'border-blue-700 bg-blue-50 text-blue-900'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                        }`}
                      >
                        {tpl.sceneName}
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    <div className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      高频母题情境：{activeEnTemplate.themeTag}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{activeEnTemplate.sceneName}</h3>
                    <div className="text-xs text-slate-600">{activeEnTemplate.givenCluePattern}</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3">
                        <div className="text-[11px] font-bold text-slate-800">Paragraph 1 推进公式</div>
                        <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                          {activeEnTemplate.para1Plan}
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3">
                        <div className="text-[11px] font-bold text-slate-800">Paragraph 2 推进公式</div>
                        <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                          {activeEnTemplate.para2Plan}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Emotion Gradient */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-800">四阶情绪与心理弧光句库</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeEnTemplate.emotionGradient.map((eg) => (
                        <div key={eg.level} className="rounded-lg border border-slate-200 p-2.5 text-xs">
                          <span className="inline-block rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-800 mb-1">
                            {eg.level}
                          </span>
                          <div className="text-slate-800 font-medium leading-relaxed">{eg.phrase}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Sentence Upgrade Compare */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-slate-800">
                      三阶句式升格对照（告别 I was happy / ran fast）
                    </div>
                    {activeEnTemplate.sentenceUpgradeCompare.map((cmp, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-1.5 text-xs"
                      >
                        <div className="text-red-700">
                          <b>修改前 · 三档口水句：</b>
                          <span className="line-through decoration-red-400/70">{cmp.basic}</span>
                        </div>
                        <div className="text-blue-800">
                          <b>过渡 · 四档稳健句：</b>
                          {cmp.intermediate}
                        </div>
                        <div className="rounded bg-emerald-50 border border-emerald-200 p-2 text-emerald-950 font-medium flex items-start justify-between gap-2">
                          <div>
                            <b>改后高亮 · 五档满分句：</b>
                            <span className="bg-emerald-200/60 px-1 rounded">{cmp.advanced}</span>
                          </div>
                          {onSaveMaterialSnippet && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveSnippet(
                                  'english',
                                  `${activeEnTemplate.sceneName} 满分句`,
                                  cmp.advanced,
                                  '英语读后续写'
                                )
                              }
                              className="shrink-0 rounded border border-emerald-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                            >
                              +收藏
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">语法点睛：{cmp.grammarNote}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                  <div className="text-xs font-bold text-slate-900">感官动作链 & 满分升华尾句</div>
                  <div className="space-y-2 text-xs">
                    {activeEnTemplate.actionChains.map((ac, i) => (
                      <div key={i} className="rounded-md border border-slate-200 bg-[#FDFBF7] p-2.5 text-slate-800">
                        {ac}
                      </div>
                    ))}
                  </div>
                  <div className="pt-1 space-y-2">
                    <div className="text-[11px] font-bold text-emerald-800">点题升华句（直接用于段尾）</div>
                    {activeEnTemplate.endingSublimation.map((es, i) => (
                      <div key={i} className="rounded-md border border-emerald-200 bg-emerald-50/50 p-2.5 text-xs text-emerald-950 font-medium">
                        {es}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-blue-200 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900">读后续写 25 分制诊断</h4>
                    <button
                      type="button"
                      onClick={() =>
                        setEnDraft(
                          `${activeEnTemplate.actionChains.join(' ')} ${activeEnTemplate.emotionGradient[activeEnTemplate.emotionGradient.length - 1]?.phrase || ''} ${activeEnTemplate.endingSublimation[0] || ''}`
                        )
                      }
                      className="text-[11px] text-blue-700 hover:underline cursor-pointer"
                    >
                      填入五档高分示范串联
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={enDraft}
                    onChange={(e) => setEnDraft(e.target.value)}
                    placeholder="Paste or draft your two continuation paragraphs (target 140-165 words, with sensory verbs + inverted/with-clauses)..."
                    className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!enDraft.trim()}
                    onClick={() => setEnResult(evaluateEnglishContinuation(enDraft))}
                    className="w-full rounded-lg bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    评测读后续写词数、细节与句法亮点
                  </button>
                  {enResult && <EvalResultCard res={enResult} />}
                </div>
              </div>
            </div>
          )}

          {/* TRACK C: BIO & CHEM LONG SENTENCES */}
          {exprTrack === 'stem' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-900">生物/化学高频失分句型模板</div>
                    <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                      {[
                        { id: 'all' as const, label: '全部' },
                        { id: 'bio' as const, label: '生物' },
                        { id: 'chem' as const, label: '化学' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setStemSubjFilter(f.id)}
                          className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                            stemSubjFilter === f.id ? 'bg-slate-900 text-white' : 'text-slate-600'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {filteredStemPatterns.map((p) => {
                      const active = activeStemPattern.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setStemId(p.id);
                            setStemResult(null);
                          }}
                          className={`w-full rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-blue-600 bg-blue-50/70'
                              : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className="rounded px-1.5 py-0.5 font-bold"
                              style={{
                                backgroundColor: SUBJECT_BG[p.subj],
                                color: SUBJECT_INK[p.subj],
                              }}
                            >
                              {SUBJECTS[p.subj].name}
                            </span>
                            <span className="text-slate-500">{p.category.split('·')[1]?.trim() || p.category}</span>
                          </div>
                          <div className="mt-1.5 text-xs font-bold text-slate-900">
                            <SciText text={p.title} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {activeStemPattern.category}
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      <SciText text={activeStemPattern.title} />
                    </h3>
                  </div>

                  <SentenceDiffPanel
                    beforeText={activeStemPattern.flawedSpoken}
                    afterText={activeStemPattern.standardTemplate}
                    beforeLabel="修改前 · 失分口水话（因果断链）"
                    afterLabel="修改后 · 阅卷满分标答句式（绿底高亮必中采分点）"
                    highlightTokens={activeStemPattern.requiredLogicTokens}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-950 flex-1">
                      <b>阅卷老师卡分点：</b>
                      <SciText text={activeStemPattern.examinerTrapNote} />
                    </div>
                    {onSaveMaterialSnippet && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveSnippet(
                            activeStemPattern.subj,
                            activeStemPattern.title,
                            activeStemPattern.standardTemplate,
                            SUBJECTS[activeStemPattern.subj].name
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-[#FDFBF7] px-3 py-2 text-[11px] font-semibold text-blue-800 hover:border-blue-400 cursor-pointer whitespace-nowrap"
                      >
                        + 收藏标答模板进素材卡
                      </button>
                    )}
                  </div>

                  {/* STEM Normative Expression Checklist */}
                  <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3 space-y-2 text-xs">
                    <div className="font-bold text-slate-900">理科规范表述考前自检 Checklist（4 项硬规则）</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                      {[
                        { id: 'cond', label: '已交代反应条件 / 温度压强 / 生理前提' },
                        { id: 'chain', label: '「因果链」完整（由…导致…故…）无跳步' },
                        { id: 'control', label: '对照实验已写明「等量 / 相同且适宜 / 无关变量一致」' },
                        { id: 'unit', label: '化学式配平/电荷平衡，结论带单位或比例说明' },
                      ].map((chk) => {
                        const checked = !!stemChecklist[chk.id];
                        return (
                          <button
                            key={chk.id}
                            type="button"
                            onClick={() =>
                              setStemChecklist((prev) => ({ ...prev, [chk.id]: !prev[chk.id] }))
                            }
                            className={`rounded border px-2.5 py-1.5 text-left flex items-center gap-1.5 cursor-pointer ${
                              checked
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            <CheckCircle2
                              className={`h-3.5 w-3.5 shrink-0 ${
                                checked ? 'text-emerald-700' : 'text-slate-300'
                              }`}
                            />
                            <span>{chk.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-slate-700">必中采分逻辑节点：</span>
                    {activeStemPattern.requiredLogicTokens.map((tok) => (
                      <span
                        key={tok}
                        className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-0.5 font-mono-num font-semibold text-slate-800"
                      >
                        <SciText text={tok.replace(/\|/g, ' / ')} />
                      </span>
                    ))}
                  </div>

                  {/* Practice Prompt Grader */}
                  <div className="border-t border-slate-100 pt-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900">
                        <SciText text={activeStemPattern.practicePrompt} />
                      </div>
                      <button
                        type="button"
                        onClick={() => setStemDraft(activeStemPattern.standardTemplate)}
                        className="shrink-0 text-[11px] text-blue-700 hover:underline cursor-pointer"
                      >
                        填入标答参照
                      </button>
                    </div>
                    <textarea
                      rows={4}
                      value={stemDraft}
                      onChange={(e) => setStemDraft(e.target.value)}
                      placeholder="请按照完整因果链作答，系统将逐个核对专业术语与采分逻辑关键词…"
                      className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!stemDraft.trim()}
                      onClick={() =>
                        setStemResult(evaluateStemSentence(activeStemPattern, stemDraft))
                      }
                      className="w-full rounded-lg bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                    >
                      核验采分逻辑词覆盖率（6 分制）
                    </button>

                    {stemResult && <EvalResultCard res={stemResult} />}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* SUBTAB 2: EXAM TREND MATRIX & HIGH-PROBABILITY PREDICTIONS       */}
      {/* ================================================================ */}
      {subTab === 'trend' && (
        <div className="space-y-6">
          {/* Mandatory Probability Disclaimer Banner */}
          <div className="rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div>
              <b>概率提示与口径声明：</b>
              基于 2011–2026 历年四川/新高考真题及川内名市诊断频次统计与你的个人错因加权排序，<b>仅作备考权重参考，不构成押中或保分承诺</b>。考后可点击下方按钮回填实际命题校准。
            </div>
            <span className="font-mono-num text-[11px] font-semibold text-amber-900 shrink-0">
              统计范围：2011–2026 真题 + 名市诊断
            </span>
          </div>

          {/* Subject Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {ALL_SUBJ_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTrendSubjFilter(f.id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  trendSubjFilter === f.id
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Section 1: High-Probability Prediction Cards */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-amber-600" />
                <span>今年高概率押题靶单（真题热度 × 轮动周期 × 你的薄弱度综合排序）</span>
              </h3>
              <span className="text-[11px] font-mono-num text-slate-500">
                Top {predictions.length} 命题靶点
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {predictions.map((card) => {
                const pinKey = card.linkedLessonId
                  ? resolveKcId({ subj: card.subj, lessonId: card.linkedLessonId })
                  : resolveKcId({ subj: card.subj });
                const isPinned = (state.pinnedRoiIds || []).includes(pinKey);
                const fbStatus = state.trendFeedback?.[card.id]?.status || 'pending';
                return (
                <div
                  key={card.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-num rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-bold text-white">
                          #{String(card.rank).padStart(2, '0')}
                        </span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[11px] font-bold shrink-0"
                          style={{
                            backgroundColor: SUBJECT_BG[card.subj],
                            color: SUBJECT_INK[card.subj],
                          }}
                        >
                          {SUBJECTS[card.subj].short}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 truncate">
                          <SciText text={card.title} />
                        </h4>
                      </div>
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold border ${
                          card.predictedType === '持续升温必考'
                            ? 'border-red-200 bg-red-50 text-red-800'
                            : card.predictedType === '轮动回补窗口'
                              ? 'border-amber-200 bg-amber-50 text-amber-900'
                              : 'border-blue-200 bg-blue-50 text-blue-800'
                        }`}
                      >
                        {card.predictedType}
                      </span>
                    </div>

                    {/* Probability & Personal Weakness Meters */}
                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-100 bg-[#F8F6F1] p-2.5 text-center font-mono-num">
                      <div>
                        <div className="text-[10px] text-slate-500">预测考出概率</div>
                        <div className="text-sm font-bold text-red-700">{card.probabilityPct}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">个人薄弱度</div>
                        <div className="text-sm font-bold text-amber-800">
                          {card.personalWeaknessPct}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">押题优先指数</div>
                        <div className="text-sm font-bold text-slate-900">
                          {card.compositePriority}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{card.trendRationale}</p>

                    <div className="space-y-1.5 text-[11px]">
                      <div className="rounded border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-slate-700">
                        <b className="text-slate-900">设问演变：</b>
                        <SciText text={card.framingEvolution} />
                      </div>
                      <div className="rounded border border-blue-200 bg-blue-50/50 px-2.5 py-1.5 text-blue-950">
                        <b>高概率新情境壳：</b>
                        {card.contextMigrationShell}
                      </div>
                    </div>
                  </div>

                  {/* Direct Navigation & Calibration Actions */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {onPinToRoi && (
                        <button
                          type="button"
                          onClick={() => onPinToRoi(pinKey)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-semibold cursor-pointer whitespace-nowrap ${
                            isPinned
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                              : 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
                          }`}
                        >
                          <span>{isPinned ? `已汇入 01 ROI (${pinKey})` : `汇入 01 ROI 候选池`}</span>
                        </button>
                      )}
                      {card.linkedLessonId && (
                        <button
                          type="button"
                          onClick={() => onOpenLesson(card.linkedLessonId!)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-800 hover:border-blue-500 cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-blue-700" />
                          <span>去精讲</span>
                        </button>
                      )}
                      {card.linkedGeneId && (
                        <button
                          type="button"
                          onClick={() => onOpenGenes(card.linkedGeneId)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-800 hover:border-blue-500 cursor-pointer"
                        >
                          <GitBranch className="h-3.5 w-3.5 text-emerald-700" />
                          <span>母题变式</span>
                        </button>
                      )}
                      {card.linkedRealYear && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRealExam(card.linkedRealYear!, card.linkedLessonId || '')
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 font-semibold text-white hover:bg-slate-800 cursor-pointer ml-auto"
                        >
                          <Target className="h-3.5 w-3.5" />
                          <span>练 {card.linkedRealYear} 对标真题</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {onUpdateTrendFeedback && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-slate-100">
                        <span className="text-slate-500">考后命题验证回填校准：</span>
                        <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5">
                          {(
                            [
                              { k: 'pending', label: '待考' },
                              { k: 'hit', label: '真题命中' },
                              { k: 'miss', label: '未命中' },
                            ] as const
                          ).map((st) => (
                            <button
                              key={st.k}
                              type="button"
                              onClick={() => onUpdateTrendFeedback(card.id, st.k)}
                              className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                                fbStatus === st.k
                                  ? st.k === 'hit'
                                    ? 'bg-emerald-700 text-white'
                                    : st.k === 'miss'
                                      ? 'bg-rose-700 text-white'
                                      : 'bg-slate-900 text-white'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: 2011–2026 Cold/Heat Evolution Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  2011–2026 历年考点冷热演变与命题迁移矩阵
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  对比旧考纲时代（2011–16）、全国乙/甲卷转型期（2017–23）与四川新高考实卷期（2024–26）真实频次
                </p>
              </div>
              <span className="font-mono-num text-[11px] text-slate-500">
                共 {trendMatrix.length} 组动态聚类考点
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F8F6F1] text-[11px] font-bold text-slate-600">
                    <th className="py-2.5 px-3">学科 / 考点主题</th>
                    <th className="py-2.5 px-2.5 text-center">2011–16</th>
                    <th className="py-2.5 px-2.5 text-center">2017–23</th>
                    <th className="py-2.5 px-2.5 text-center">2024–26</th>
                    <th className="py-2.5 px-3">态势判断</th>
                    <th className="py-2.5 px-3">最新年份</th>
                    <th className="py-2.5 px-3">直达</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trendMatrix.slice(0, 24).map((row) => (
                    <tr key={`${row.subj}-${row.tag}`} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        <div className="flex items-center gap-2">
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0"
                            style={{
                              backgroundColor: SUBJECT_BG[row.subj],
                              color: SUBJECT_INK[row.subj],
                            }}
                          >
                            {SUBJECTS[row.subj].short}
                          </span>
                          <span>
                            <SciText text={row.tag} />
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono-num text-slate-500">
                        {row.earlyCount}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono-num text-slate-700">
                        {row.midCount}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono-num font-bold text-blue-700">
                        {row.recentCount}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                            row.momentumLabel === '持续升温必考'
                              ? 'bg-red-50 text-red-800 border border-red-200'
                              : row.momentumLabel === '轮动回补窗口'
                                ? 'bg-amber-50 text-amber-900 border border-amber-200'
                                : row.momentumLabel === '新高考稳态高频'
                                  ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {row.momentumLabel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-[11px] text-slate-600">
                        {row.latestYears.join(' · ')}
                      </td>
                      <td className="py-2.5 px-3">
                        {row.linkedRealYear && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenRealExam(row.linkedRealYear!, row.linkedLessonId || '')
                            }
                            className="text-blue-700 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                          >
                            真题 →
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SentenceDiffPanel: React.FC<{
  beforeText: string;
  afterText: string;
  beforeLabel: string;
  afterLabel: string;
  highlightTokens?: string[];
}> = ({ beforeText, afterText, beforeLabel, afterLabel, highlightTokens }) => {
  const beforeSents = beforeText.split(/(?<=[。；！？.!?;])/).filter((s) => s.trim().length > 0);
  const afterSents = afterText.split(/(?<=[。；！？.!?;])/).filter((s) => s.trim().length > 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
      <div className="rounded-lg border border-red-200 bg-red-50/50 p-3 space-y-1.5">
        <div className="font-bold text-red-900">{beforeLabel}</div>
        <div className="space-y-1 text-red-950 leading-relaxed">
          {beforeSents.map((sent, i) => (
            <p key={i} className="rounded bg-red-100/70 px-1.5 py-0.5 line-through decoration-red-400">
              <SciText text={sent} />
            </p>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-1.5">
        <div className="font-bold text-emerald-900">{afterLabel}</div>
        <div className="space-y-1 text-emerald-950 leading-relaxed font-medium">
          {afterSents.map((sent, i) => {
            const matchesToken = highlightTokens?.some((tk) =>
              tk.split('|').some((sub) => sent.includes(sub))
            );
            return (
              <p
                key={i}
                className={`rounded px-1.5 py-0.5 ${
                  matchesToken || !beforeText.includes(sent.slice(0, 6))
                    ? 'bg-emerald-200/70 text-emerald-950'
                    : ''
                }`}
              >
                <SciText text={sent} />
              </p>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const EvalResultCard: React.FC<{ res: ExpressionEvalResult }> = ({ res }) => {
  return (
    <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3.5 space-y-2.5 text-xs">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <span className="font-bold text-slate-900">{res.tierLabel}</span>
        <span className="font-mono-num text-sm font-bold text-blue-800">
          {res.score} / {res.maxScore}
        </span>
      </div>

      <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
        <b>评测稳定性说明：</b>当前基于确定性评分细则引擎计算（同等文本连续 3 次评测中位数与当前分差 ≤ 0，避免随机抖动）。
      </div>

      <p className="text-slate-700 leading-relaxed">
        <SciText text={res.diagnosis} />
      </p>

      {res.matchedSignals.length > 0 && (
        <div className="space-y-1">
          <div className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>已命中采分/亮点信号：</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {res.matchedSignals.map((m) => (
              <span
                key={m}
                className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-900"
              >
                <SciText text={m} />
              </span>
            ))}
          </div>
        </div>
      )}

      {res.missingSignals.length > 0 && (
        <div className="space-y-1">
          <div className="text-[11px] font-bold text-amber-800">缺失扣分风险点：</div>
          <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-950">
            {res.missingSignals.map((m) => (
              <li key={m}>
                <SciText text={m} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded border border-blue-200 bg-white p-2.5 text-[11px] text-slate-800 leading-relaxed">
        <b className="text-blue-800">升格参考句：</b>
        <SciText text={res.suggestedUpgradeLine} />
      </div>
    </div>
  );
};
