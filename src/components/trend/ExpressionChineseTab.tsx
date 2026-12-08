import React, { useMemo, useState } from 'react';
import { Sparkles, Plus } from 'lucide-react';
import { CHINESE_ESSAY_THEMES } from '../../data/expressionLibrary';
import { ExpressionEvalResult, SubjectKey } from '../../types/workbench';
import { evaluateChineseParagraph } from '../../utils/expressionGrader';
import { EvalResultCard, SentenceDiffPanel } from './TrendHelpers';

interface ExpressionChineseTabProps {
  onSaveSnippet?: (subj: SubjectKey, title: string, content: string, category: string) => void;
}

export const ExpressionChineseTab: React.FC<ExpressionChineseTabProps> = ({ onSaveSnippet }) => {
  const [cnState, setCnState] = useState<{
    themeId: string;
    tier: 'low' | 'mid' | 'high';
    showDiff: boolean;
    draft: string;
    result: ExpressionEvalResult | null;
  }>({
    themeId: CHINESE_ESSAY_THEMES[0]?.id ?? '',
    tier: 'high',
    showDiff: true,
    draft: '',
    result: null,
  });

  const activeCnTheme = useMemo(
    () => CHINESE_ESSAY_THEMES.find((t) => t.id === cnState.themeId) || CHINESE_ESSAY_THEMES[0],
    [cnState.themeId]
  );

  if (!activeCnTheme) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {CHINESE_ESSAY_THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => setCnState((p) => ({ ...p, themeId: th.id, result: null }))}
                className={`rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  cnState.themeId === th.id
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

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800">考场 4 步思辨主体段骨架</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeCnTheme.structureSkeleton.map((st) => (
                <div key={st.step} className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span>{st.step}</span>
                    <span className="text-[11px] font-medium text-slate-500">{st.role}</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{st.formula}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800">
              去套路高辨识度素材库（杜绝泛用例子流水账）
            </div>
            <div className="space-y-2">
              {activeCnTheme.materialAnchors.map((m) => (
                <div key={m.figure} className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-900">{m.figure}</div>
                    {onSaveSnippet && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveSnippet(
                            'chinese',
                            m.figure,
                            m.reframeLine,
                            activeCnTheme.title.split('（')[0] ?? activeCnTheme.title
                          )
                        }
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-semibold text-blue-800 hover:border-blue-400 cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="h-3 w-3" />
                        <span>收藏句式进素材卡</span>
                      </button>
                    )}
                  </div>
                  <div className="text-xs text-slate-600">{m.event}</div>
                  <div className="text-xs font-medium text-emerald-800 bg-emerald-50/70 rounded px-2.5 py-1.5 mt-1">
                    点题锚句：{m.reframeLine}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900">三类 → 二类 → 一类段落升格对照</h4>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCnState((p) => ({ ...p, showDiff: !p.showDiff }))}
                className={`rounded border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  cnState.showDiff
                    ? 'border-blue-300 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {cnState.showDiff ? '已开改前/后逐句Diff' : '开启逐句Diff'}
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
                    onClick={() => setCnState((p) => ({ ...p, tier: tab.k }))}
                    className={`rounded px-2 py-1 font-semibold cursor-pointer ${
                      cnState.tier === tab.k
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

          {cnState.showDiff ? (
            <SentenceDiffPanel
              beforeText={activeCnTheme.tierUpgradeDemo.lowTierText}
              afterText={activeCnTheme.tierUpgradeDemo.highTierText}
              beforeLabel="改前 · 三类浅表复述"
              afterLabel="改后 · 一类思辨升格（绿底为新增思辨锚段）"
            />
          ) : (
            <div
              className={`rounded-lg border p-3.5 text-xs leading-relaxed ${
                cnState.tier === 'high'
                  ? 'border-emerald-300 bg-emerald-50/50 text-slate-900'
                  : cnState.tier === 'mid'
                    ? 'border-blue-200 bg-blue-50/40 text-slate-800'
                    : 'border-red-200 bg-red-50/40 text-slate-700'
              }`}
            >
              {cnState.tier === 'high'
                ? activeCnTheme.tierUpgradeDemo.highTierText
                : cnState.tier === 'mid'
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

        <div className="rounded-xl border border-blue-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-blue-700" />
              <span>试写议论段 → 实时阅卷升格诊断</span>
            </h4>
            <div className="flex gap-2 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  setCnState((p) => ({ ...p, draft: activeCnTheme.tierUpgradeDemo.lowTierText }))
                }
                className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                填三类反例
              </button>
              <button
                type="button"
                onClick={() =>
                  setCnState((p) => ({ ...p, draft: activeCnTheme.tierUpgradeDemo.highTierText }))
                }
                className="text-blue-700 hover:text-blue-900 underline cursor-pointer"
              >
                填一类范例
              </button>
            </div>
          </div>
          <textarea
            rows={5}
            value={cnState.draft}
            onChange={(e) => setCnState((p) => ({ ...p, draft: e.target.value }))}
            placeholder="输入你写的 150 字左右中心阐释段（建议包含让步转折与因果桥梁）…"
            className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={!cnState.draft.trim()}
            onClick={() =>
              setCnState((p) => ({ ...p, result: evaluateChineseParagraph(cnState.draft) }))
            }
            className="w-full rounded-lg bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            运行阅卷尺度诊断（60 分制折算）
          </button>

          {cnState.result && <EvalResultCard res={cnState.result} />}
        </div>
      </div>
    </div>
  );
};
