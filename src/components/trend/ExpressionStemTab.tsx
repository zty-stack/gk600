import React, { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { STEM_SENTENCE_PATTERNS } from '../../data/expressionLibrary';
import { SUBJECTS, SUBJECT_BG, SUBJECT_INK } from '../../data/meta';
import { ExpressionEvalResult, SubjectKey } from '../../types/workbench';
import { evaluateStemSentence } from '../../utils/expressionGrader';
import { SciText } from '../../utils/sciText';
import { EvalResultCard, SentenceDiffPanel } from './TrendHelpers';

interface ExpressionStemTabProps {
  onSaveSnippet?: (subj: SubjectKey, title: string, content: string, category: string) => void;
}

export const ExpressionStemTab: React.FC<ExpressionStemTabProps> = ({ onSaveSnippet }) => {
  const [stemState, setStemState] = useState<{
    subjFilter: 'all' | 'bio' | 'chem';
    stemId: string;
    draft: string;
    result: ExpressionEvalResult | null;
    checklist: Record<string, boolean>;
  }>({
    subjFilter: 'all',
    stemId: STEM_SENTENCE_PATTERNS[0]?.id ?? '',
    draft: '',
    result: null,
    checklist: {
      cond: false,
      chain: false,
      control: false,
      unit: false,
    },
  });

  const filteredStemPatterns = useMemo(
    () =>
      STEM_SENTENCE_PATTERNS.filter((p) =>
        stemState.subjFilter === 'all' ? true : p.subj === stemState.subjFilter
      ),
    [stemState.subjFilter]
  );

  const activeStemPattern = useMemo(
    () =>
      filteredStemPatterns.find((p) => p.id === stemState.stemId) ||
      filteredStemPatterns[0] ||
      STEM_SENTENCE_PATTERNS[0],
    [filteredStemPatterns, stemState.stemId]
  );

  if (!activeStemPattern) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 space-y-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-slate-900">生物/化学常考失分句型模板</div>
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
              {[
                { id: 'all' as const, label: '全部' },
                { id: 'bio' as const, label: '生物' },
                { id: 'chem' as const, label: '化学' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStemState((p) => ({ ...p, subjFilter: f.id }))}
                  className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                    stemState.subjFilter === f.id ? 'bg-slate-900 text-white' : 'text-slate-600'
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
                  onClick={() => setStemState((prev) => ({ ...prev, stemId: p.id, result: null }))}
                  className={`w-full rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    active ? 'border-blue-600 bg-blue-50/70' : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span
                      className="rounded px-1.5 py-0.5 font-bold"
                      style={{ backgroundColor: SUBJECT_BG[p.subj], color: SUBJECT_INK[p.subj] }}
                    >
                      {SUBJECTS[p.subj].name}
                    </span>
                    <span className="text-slate-500">
                      {p.category.split('·')[1]?.trim() || p.category}
                    </span>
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
            afterLabel="修改后 · 规范标答句式（绿底高亮采分点）"
            highlightTokens={activeStemPattern.requiredLogicTokens}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-950 flex-1">
              <b>阅卷卡分点：</b>
              <SciText text={activeStemPattern.examinerTrapNote} />
            </div>
            {onSaveSnippet && (
              <button
                type="button"
                onClick={() =>
                  onSaveSnippet(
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

          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3 space-y-2 text-xs">
            <div className="font-bold text-slate-900">理科规范表述考前自检（4 项硬规则）</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
              {[
                { id: 'cond', label: '已交代反应条件 / 温度压强 / 生理前提' },
                { id: 'chain', label: '因果链完整（由…导致…故…）无跳步' },
                { id: 'control', label: '对照实验已写明等量 / 相同且适宜 / 无关变量一致' },
                { id: 'unit', label: '化学式配平/电荷平衡，结论带单位或比例说明' },
              ].map((chk) => {
                const checked = !!stemState.checklist[chk.id];
                return (
                  <button
                    key={chk.id}
                    type="button"
                    onClick={() =>
                      setStemState((prev) => ({
                        ...prev,
                        checklist: { ...prev.checklist, [chk.id]: !prev.checklist[chk.id] },
                      }))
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
            <span className="font-bold text-slate-700">关键采分逻辑节点：</span>
            {activeStemPattern.requiredLogicTokens.map((tok) => (
              <span
                key={tok}
                className="rounded border border-slate-200 bg-[#F8F6F1] px-2 py-0.5 font-mono-num font-semibold text-slate-800"
              >
                <SciText text={tok.replace(/\|/g, ' / ')} />
              </span>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900">
                <SciText text={activeStemPattern.practicePrompt} />
              </div>
              <button
                type="button"
                onClick={() =>
                  setStemState((p) => ({ ...p, draft: activeStemPattern.standardTemplate }))
                }
                className="shrink-0 text-[11px] text-blue-700 hover:underline cursor-pointer"
              >
                填入标答参照
              </button>
            </div>
            <textarea
              rows={4}
              value={stemState.draft}
              onChange={(e) => setStemState((p) => ({ ...p, draft: e.target.value }))}
              placeholder="请按照完整因果链作答，系统将核对专业术语与采分逻辑关键词…"
              className="w-full rounded-lg border border-slate-200 bg-[#FDFBF7] p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={!stemState.draft.trim()}
              onClick={() =>
                setStemState((p) => ({
                  ...p,
                  result: evaluateStemSentence(activeStemPattern, stemState.draft),
                }))
              }
              className="w-full rounded-lg bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              核验采分逻辑词覆盖率（6 分制）
            </button>

            {stemState.result && <EvalResultCard res={stemState.result} />}
          </div>
        </div>
      </div>
    </div>
  );
};
