import React, { useState } from 'react';
import { PenTool, TrendingUp } from 'lucide-react';
import { SavedMaterialSnippet, WorkbenchState } from '../types/workbench';
import { ExpressionEnginePanel } from './trend/ExpressionEnginePanel';
import { TrendMatrixPanel } from './trend/TrendMatrixPanel';

interface ExpressionTrendViewProps {
  state: WorkbenchState;
  initialSubTab?: 'expression' | 'trend';
  onOpenLesson: (lessonId: string) => void;
  onOpenGenes: (geneId?: string) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onSaveMaterialSnippet?: (snippet: SavedMaterialSnippet) => void;
  onPinToRoi?: (kcOrChapKey: string) => void;
  onUpdateTrendFeedback?: (predictionId: string, status: 'pending' | 'hit' | 'miss') => void;
}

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
  const [subTabOverride, setSubTabOverride] = useState<{
    from: 'expression' | 'trend';
    val: 'expression' | 'trend';
  } | null>(null);
  const subTab =
    subTabOverride && subTabOverride.from === initialSubTab ? subTabOverride.val : initialSubTab;
  const setSubTab = (val: 'expression' | 'trend') =>
    setSubTabOverride({ from: initialSubTab, val });

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-blue-700">
            从「懂」到「写得规范、切中采分」 · 从「刷过去」到「看清趋势」
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            {subTab === 'expression'
              ? '主观表达与作文升格引擎'
              : '历年真题考情趋势图谱与重点关注'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {subTab === 'expression'
              ? '语文二元思辨骨架与段落升格 · 英语读后续写微动作链与 25 分自测 · 生物/化学长句采分关键词精准对标'
              : '动态扫描 2011–2026 真题与川内名市诊断，追踪考点冷热、设问演变、情境迁移与个人薄弱度合成备考关注靶单'}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-[#F8F6F1] p-1 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('expression')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'expression' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            <span>主观表达升格引擎</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('trend')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'trend' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            <span>考情趋势与重点聚焦</span>
          </button>
        </div>
      </div>

      {subTab === 'expression' ? (
        <ExpressionEnginePanel state={state} onSaveMaterialSnippet={onSaveMaterialSnippet} />
      ) : (
        <TrendMatrixPanel
          state={state}
          onOpenLesson={onOpenLesson}
          onOpenGenes={onOpenGenes}
          onOpenRealExam={onOpenRealExam}
          onPinToRoi={onPinToRoi}
          onUpdateTrendFeedback={onUpdateTrendFeedback}
        />
      )}
    </div>
  );
};
