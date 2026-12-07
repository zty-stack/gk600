import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Command,
  Compass,
  Database,
  Layers,
  Search,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_INK } from '../data/meta';
import { LocalSearchDoc, LocalSearchHit, MistakeRecord } from '../types/workbench';
import {
  ensureSearchDocsLoaded,
  getSearchDbStatus,
  queryLocalSearch,
} from '../utils/localSearchDb';
import { SciText } from '../utils/sciText';
import { VirtualList } from './VirtualList';

export interface CommandPaletteAction {
  id: string;
  label: string;
  sub: string;
  shortcut: string;
  kind: 'capture' | 'tab' | 'search_hit';
  tab?: string;
  hit?: LocalSearchHit;
}

interface CommandPaletteProps {
  open: boolean;
  initialQuery?: string;
  wrongs: MistakeRecord[];
  onClose: () => void;
  onNavigateTab: (tab: string) => void;
  onNavigateSearchHit: (hit: LocalSearchHit) => void;
  onOpenCapture: () => void;
}

const KIND_LABELS: Record<LocalSearchDoc['kind'] | 'all', string> = {
  all: '全部',
  gene: '母题基因',
  lesson: '98 讲义',
  real: '历年真题',
  municipal: '名市模考',
  card: '记忆卡',
  chapter: '考纲章节',
  mistake: '错题本',
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  initialQuery = '',
  wrongs,
  onClose,
  onNavigateTab,
  onNavigateSearchHit,
  onOpenCapture,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [kindFilter, setKindFilter] = useState<LocalSearchDoc['kind'] | 'all'>('all');
  const [activeIdx, setActiveIdx] = useState(0);
  const [dbReadyTick, setDbReadyTick] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      setQuery(initialQuery);
      setActiveIdx(0);
      inputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(id);
  }, [open, initialQuery]);

  useEffect(() => {
    if (!open && !query) return;
    let active = true;
    void ensureSearchDocsLoaded(wrongs).then(() => {
      if (active) setDbReadyTick((n) => n + 1);
    });
    return () => {
      active = false;
    };
  }, [open, query, wrongs]);

  const dbStats = getSearchDbStatus();

  const quickCommands: CommandPaletteAction[] = useMemo(
    () => [
      {
        id: 'cmd-capture',
        label: '拍照 OCR / 语音录错题',
        sub: '支持相机/截图粘贴与口语公式自动转化，一键入错题本',
        shortcut: 'Ctrl+.',
        kind: 'capture',
      },
      {
        id: 'cmd-strategy',
        label: '考场策略引擎（时间切分 / 题序 / 放弃线）',
        sub: '数学 120m + 物化生 75m + 理综 150m 分钟预算与节拍模拟',
        shortcut: '@strategy',
        kind: 'tab',
        tab: 'exam:strategy',
      },
      {
        id: 'cmd-review',
        label: 'KC 知识图谱与遥测底座',
        sub: 'KC 编号与前置依赖、7 维遥测事件流与个人 KC 错因库',
        shortcut: '@kc',
        kind: 'tab',
        tab: 'review:kc',
      },
      {
        id: 'cmd-immunity',
        label: '错因免疫因果树（跨题复发阻断）',
        sub: '6 大标准化根因追踪跨题复发率，过滤偶发只打重复犯根因',
        shortcut: '@immunity',
        kind: 'tab',
        tab: 'review:immunity',
      },
      {
        id: 'cmd-solver',
        label: '可验证理综学科推理台',
        sub: '物理符号+量纲校验 / 化学线性配平 / 生物遗传配子与贝叶斯',
        shortcut: '@solver',
        kind: 'tab',
        tab: 'practice:solver',
      },
      {
        id: 'cmd-cards',
        label: 'FSRS 到期记忆卡调度',
        sub: '交错出题 + 主动提取核对 + 易混对比卡',
        shortcut: '@cards',
        kind: 'tab',
        tab: 'review:cards',
      },
      {
        id: 'cmd-sim',
        label: '限时套题训练与答题卡自测',
        sub: '数学/理综/语英/名市套卷限时训练、主观评估并同步错因免疫树',
        shortcut: '@sim',
        kind: 'tab',
        tab: 'exam:sim',
      },
      {
        id: 'cmd-trend',
        label: '表达升格 & 考情演变趋势',
        sub: '2011–2026 真题冷热演变矩阵 · 设问与情境迁移 · 表达升格规范',
        shortcut: '@trend',
        kind: 'tab',
        tab: 'practice:trend',
      },
      {
        id: 'cmd-principles',
        label: '第一性原理跨科模型网络',
        sub: '守恒、极值、变化率、平衡与正交 5 套底层公理覆盖高频模型',
        shortcut: '@principles',
        kind: 'tab',
        tab: 'learn:principles',
      },
      {
        id: 'cmd-energy',
        label: '今日作战主线与性价比直达',
        sub: '单主线节奏推进、精力状态适配、极简计时与前 5 高回报提分点',
        shortcut: '@today',
        kind: 'tab',
        tab: 'today',
      },
      {
        id: 'cmd-genes',
        label: '36 母题六轴变式与采分阅卷台',
        sub: '改条件/改设问/换情境变形 + 采分点 Diff 评分',
        shortcut: '@genes',
        kind: 'tab',
        tab: 'practice:genes',
      },
    ],
    []
  );

  const searchHits = useMemo(() => {
    if (!open) return [];
    const cleanQ = query.replace(/^[>@!#?]\s*/, '');
    return queryLocalSearch(cleanQ, kindFilter, 120, wrongs);
  }, [open, query, kindFilter, wrongs]);
  void dbReadyTick;

  const visibleRows: CommandPaletteAction[] = useMemo(() => {
    const q = query.trim();
    const filteredCmds =
      !q || q.startsWith('>') || q.startsWith('@') || q.startsWith('!')
        ? quickCommands.filter((c) => {
            const clean = q.replace(/^[>@!]\s*/, '').toLowerCase();
            return (
              !clean ||
              c.label.toLowerCase().includes(clean) ||
              c.sub.toLowerCase().includes(clean) ||
              c.shortcut.toLowerCase().includes(clean)
            );
          })
        : [];

    const hitCmds: CommandPaletteAction[] = searchHits.map((hit) => ({
      id: hit.doc.id,
      label: hit.doc.title,
      sub: hit.doc.subtitle,
      shortcut: KIND_LABELS[hit.doc.kind],
      kind: 'search_hit',
      hit,
    }));

    return [...filteredCmds, ...hitCmds];
  }, [query, quickCommands, searchHits]);

  const executeRow = (item: CommandPaletteAction | undefined) => {
    if (!item) return;
    onClose();
    if (item.kind === 'capture') {
      onOpenCapture();
    } else if (item.kind === 'tab' && item.tab) {
      onNavigateTab(item.tab);
    } else if (item.kind === 'search_hit' && item.hit) {
      onNavigateSearchHit(item.hit);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 pt-12 sm:pt-20 px-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          setActiveIdx((i) => Math.min(visibleRows.length - 1, i + 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActiveIdx((i) => Math.max(0, i - 1));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          executeRow(visibleRows[activeIdx] || visibleRows[0]);
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="全局检索与命令面板"
        className="max-w-3xl w-full rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3 bg-[#FDFBF7]">
          <Search className="h-4 w-4 text-blue-700 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="输入关键词秒搜全库（例：板块、MnO4-、伴X、2025真题），或用 ↑↓ / Enter 键盘跳转…"
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono-num text-[11px] text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-100 bg-white px-4 py-2 text-[11px]">
          {(Object.keys(KIND_LABELS) as (LocalSearchDoc['kind'] | 'all')[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setKindFilter(k);
                setActiveIdx(0);
              }}
              className={`shrink-0 rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                kindFilter === k
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>

        <div className="p-2 bg-white">
          {visibleRows.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              {dbStats.docCount === 0
                ? '正在异步加载本地检索索引，请稍候…'
                : `未匹配到「${query}」，试试搜索学科名词、年份真题或化学式（如 Cr2O7、双杆、光补偿点）。`}
            </div>
          ) : (
            <VirtualList
              items={visibleRows}
              height={390}
              estimatedItemHeight={68}
              overscan={4}
              itemKey={(item) => item.id}
              className="border-none bg-transparent p-0"
              renderItem={(item, idx) => {
                const active = idx === activeIdx;
                const subj = item.hit?.doc.subj;
                return (
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => executeRow(item)}
                    className={`w-full text-left rounded-lg px-3.5 py-2.5 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50/90 border border-blue-300'
                        : 'border border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                        {item.kind === 'capture' ? (
                          <Camera className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                        ) : item.kind === 'tab' ? (
                          item.tab === 'practice:solver' ? (
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                          ) : (
                            <Compass className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                          )
                        ) : item.hit?.doc.kind === 'gene' ? (
                          <Target className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                        ) : (
                          <Layers className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                        )}
                        <span className="truncate">
                          <SciText text={item.label} />
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 truncate pl-5">
                        {subj && subj !== 'mix' && (
                          <span className="font-semibold mr-1.5" style={{ color: SUBJECT_INK[subj] }}>
                            {SUBJECTS[subj].name}
                          </span>
                        )}
                        <SciText text={item.sub} />
                      </div>
                      {item.hit?.snippet && (
                        <div className="text-[11px] text-slate-600 line-clamp-1 pl-5">
                          <SciText text={item.hit.snippet} />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pt-0.5 text-[11px] font-mono-num text-slate-500">
                      <span>{item.shortcut}</span>
                      <ArrowRight className={`h-3.5 w-3.5 ${active ? 'text-blue-700' : 'text-slate-300'}`} />
                    </div>
                  </button>
                );
              }}
            />
          )}
        </div>

        <div className="border-t border-slate-200 bg-[#F8F6F1] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5 font-mono-num">
            <Database className="h-3 w-3 text-slate-500" />
            <span>
              本地全文检索库：{dbStats.docCount} 条文档（建索引 {dbStats.indexingMs}ms ·{' '}
              {dbStats.idbPersisted ? 'IndexedDB 已持久化' : '异步按需加载'}）
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono-num">
            <span>↑↓ 选择</span>
            <span>Enter 跳转</span>
            <span className="inline-flex items-center gap-1">
              <Command className="h-3 w-3" />K 呼出/关闭
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
