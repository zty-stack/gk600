import React from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { NAV_ITEMS, RouteId } from '../app/routes';
import { RouteCompletionInfo, preloadTab } from '../hooks/useTabPreload';
import { WorkbenchState } from '../types/workbench';

interface AppSidebarProps {
  route: RouteId;
  examDate: string;
  daysLeft: number;
  calibrated: boolean;
  curLessonId: string | null;
  stateRef: { readonly current: WorkbenchState };
  completionMap: Record<RouteId, RouteCompletionInfo>;
  mobileNavOpen: boolean;
  onCloseMobileNav: () => void;
  onSwitchRoute: (nextRoute: RouteId) => void;
  onOpenCalibration: () => void;
  onOpenPalette: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  route,
  examDate,
  daysLeft,
  calibrated,
  curLessonId,
  stateRef,
  completionMap,
  mobileNavOpen,
  onCloseMobileNav,
  onSwitchRoute,
  onOpenCalibration,
  onOpenPalette,
}) => {
  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4 bg-white text-slate-900">
      <div className="space-y-6">
        <div className="px-2.5 pt-1 pb-3 border-b border-slate-100">
          <div className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            750 作战台
          </div>
          <p className="mt-1 text-xs text-slate-500 font-mono-num">
            {examDate} <span aria-hidden="true">·</span> D-{daysLeft}
          </p>
        </div>

        <nav className="space-y-1" aria-label="主导航">
          {NAV_ITEMS.map((it) => {
            const Icon = it.icon;
            const active = route === it.id;
            return (
              <button
                key={it.id}
                type="button"
                onMouseEnter={() =>
                  preloadTab(it.id, {
                    lessonId: curLessonId,
                    includeCompanions: true,
                    mode: 'hover',
                    state: stateRef.current,
                    completionMap,
                  })
                }
                onFocus={() =>
                  preloadTab(it.id, {
                    lessonId: curLessonId,
                    includeCompanions: true,
                    mode: 'hover',
                    state: stateRef.current,
                    completionMap,
                  })
                }
                onClick={() => onSwitchRoute(it.id)}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-500'}`} />
                <span className="truncate">{it.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={onOpenCalibration}
          className="w-full flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600 shrink-0" />
          <span>{calibrated ? '重校摸底基线' : '60 秒摸底校准'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenPalette}
          className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-slate-500" />
            <span>全局检索</span>
          </span>
          <span className="font-mono-num text-[11px] text-slate-400">Ctrl+K</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/40 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobileNav();
          }}
        >
          <div className="w-64 bg-white h-full shadow-xl border-r border-slate-200">
            <div className="flex justify-end p-2 border-b border-slate-100">
              <button
                type="button"
                onClick={onCloseMobileNav}
                aria-label="关闭导航"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
