import React, { useMemo, useState } from 'react';
import { ENGLISH_CONTINUATION_TEMPLATES } from '../../data/expressionLibrary';
import { ExpressionEvalResult, SubjectKey } from '../../types/workbench';
import { evaluateEnglishContinuation } from '../../utils/expressionGrader';
import { EvalResultCard } from './TrendHelpers';

interface ExpressionEnglishTabProps {
  onSaveSnippet?: (subj: SubjectKey, title: string, content: string, category: string) => void;
}

export const ExpressionEnglishTab: React.FC<ExpressionEnglishTabProps> = ({ onSaveSnippet }) => {
  const [enState, setEnState] = useState<{
    sceneId: string;
    draft: string;
    result: ExpressionEvalResult | null;
  }>({
    sceneId: ENGLISH_CONTINUATION_TEMPLATES[0]?.id ?? '',
    draft: '',
    result: null,
  });

  const activeEnTemplate = useMemo(
    () =>
      ENGLISH_CONTINUATION_TEMPLATES.find((t) => t.id === enState.sceneId) ||
      ENGLISH_CONTINUATION_TEMPLATES[0],
    [enState.sceneId]
  );

  if (!activeEnTemplate) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {ENGLISH_CONTINUATION_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setEnState((p) => ({ ...p, sceneId: tpl.id, result: null }))}
                className={`rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  enState.sceneId === tpl.id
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
              常考母题情境：{activeEnTemplate.themeTag}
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

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800">四阶情绪与心理弧光句库</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeEnTemplate.emotionGradient.map((eg) => (
                <div key={eg.level} className="rounded-lg border border-slate-200 p-2.5 text-xs">
                  <span className="inline-block rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-bold text-blue-800 mb-1">
                    {eg.level}
                  </span>
                  <div className="text-slate-800 font-medium leading-relaxed">{eg.phrase}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-slate-800">三阶句式升格对照</div>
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
                    <b>改后高亮 · 五档进阶句：</b>
                    <span className="bg-emerald-200/60 px-1 rounded">{cmp.advanced}</span>
                  </div>
                  {onSaveSnippet && (
                    <button
                      type="button"
                      onClick={() =>
                        onSaveSnippet(
                          'english',
                          `${activeEnTemplate.sceneName} 进阶句`,
                          cmp.advanced,
                          '英语读后续写'
                        )
                      }
                      className="shrink-0 rounded border border-emerald-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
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
          <div className="text-xs font-bold text-slate-900">感官动作链 & 点题升华尾句</div>
          <div className="space-y-2 text-xs">
            {activeEnTemplate.actionChains.map((ac, i) => (
              <div
                key={i}
                className="rounded-md border border-slate-200 bg-[#FDFBF7] p-2.5 text-slate-800"
              >
                {ac}
              </div>
            ))}
          </div>
          <div className="pt-1 space-y-2">
            <div className="text-[11px] font-bold text-emerald-800">点题升华句（可用于段尾）</div>
            {activeEnTemplate.endingSublimation.map((es, i) => (
              <div
                key={i}
                className="rounded-md border border-emerald-200 bg-emerald-50/50 p-2.5 text-xs text-emerald-950 font-medium"
              >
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
                setEnState((p) => ({
                  ...p,
                  draft: `${activeEnTemplate.actionChains.join(' ')} ${
                    activeEnTemplate.emotionGradient[activeEnTemplate.emotionGradient.length - 1]
                      ?.phrase || ''
                  } ${activeEnTemplate.endingSublimation[0] || ''}`,
                }))
              }
              className="text-[11px] text-blue-700 hover:underline cursor-pointer"
            >
              填入五档示范串联
            </button>
          </div>
          <textarea
            rows={6}
            value={enState.draft}
            onChange={(e) => setEnState((p) => ({ ...p, draft: e.target.value }))}
            placeholder="Paste or draft your two continuation paragraphs (target 140-165 words, with sensory verbs + inverted/with-clauses)..."
            className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={!enState.draft.trim()}
            onClick={() =>
              setEnState((p) => ({ ...p, result: evaluateEnglishContinuation(enState.draft) }))
            }
            className="w-full rounded-lg bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            评测读后续写词数、细节与句法亮点
          </button>
          {enState.result && <EvalResultCard res={enState.result} />}
        </div>
      </div>
    </div>
  );
};
