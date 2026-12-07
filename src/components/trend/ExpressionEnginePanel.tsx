import React, { useState } from 'react';
import { Bookmark } from 'lucide-react';
import { SavedMaterialSnippet, SubjectKey, WorkbenchState } from '../../types/workbench';
import { SciText } from '../../utils/sciText';
import { ExpressionChineseTab } from './ExpressionChineseTab';
import { ExpressionEnglishTab } from './ExpressionEnglishTab';
import { ExpressionStemTab } from './ExpressionStemTab';

interface ExpressionEnginePanelProps {
  state: WorkbenchState;
  onSaveMaterialSnippet?: (snippet: SavedMaterialSnippet) => void;
}

export const ExpressionEnginePanel: React.FC<ExpressionEnginePanelProps> = ({
  state,
  onSaveMaterialSnippet,
}) => {
  const [exprTrack, setExprTrack] = useState<'chinese' | 'english' | 'stem'>('chinese');
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  const savedSnippets = state.savedMaterialSnippets || [];

  const handleSaveSnippet = onSaveMaterialSnippet
    ? (subj: SubjectKey, title: string, content: string, category: string) => {
        onSaveMaterialSnippet({
          id: `snip-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          subj,
          title,
          content,
          category,
          savedAt: new Date().toISOString().slice(0, 10),
        });
      }
    : undefined;

  return (
    <div className="space-y-5">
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
              暂未收藏句式。点击下方任意「点题锚句」「五档句」或「标答句式」旁的收藏按钮即可加入。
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
            sub: '3 类核心场景模板 · 四阶情绪曲线与倒装升格 · 25 分制在线自检',
          },
          {
            id: 'stem' as const,
            title: '生物/化学大题：口水话 vs 标答话术',
            sub: '6 组高频主观长句规范 · 关键因果逻辑词检测 · 防步骤跳分',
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

      {exprTrack === 'chinese' && <ExpressionChineseTab onSaveSnippet={handleSaveSnippet} />}
      {exprTrack === 'english' && <ExpressionEnglishTab onSaveSnippet={handleSaveSnippet} />}
      {exprTrack === 'stem' && <ExpressionStemTab onSaveSnippet={handleSaveSnippet} />}
    </div>
  );
};
