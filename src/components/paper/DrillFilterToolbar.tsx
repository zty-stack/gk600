import React from 'react';
import { Building2, Eye, EyeOff, Filter, MapPin, X } from 'lucide-react';
import { SICHUAN_DRILLS } from '../../data/curriculum';
import type { LoadedExamBank } from '../../data/examBank';
import { LESSON_SUMMARY_MAP, SUBJECTS, SUBJECT_ORDER } from '../../data/meta';
import type { MockRound, MunicipalMockPaper, SichuanCity } from '../../data/municipalMocks';
import { RealExamPaper, SubjectKey } from '../../types/workbench';
import type { DrillInquiryMode } from './drillShared';

export interface DrillFilterState {
  mode: 'sichuan' | 'real' | 'municipal';
  trackFilter: 'all' | 'sichuan' | 'gaokao1';
  subjFilter: 'all' | SubjectKey;
  typeFilter: 'all' | 'single' | 'multi' | 'open';
  year: string;
  visibleLimit: number;
  blindMode: boolean;
  inquiryMode: DrillInquiryMode;
  highlightLessonId: string | null;
  crossYearLessonOnly: boolean;
}

export interface MunicipalFilterState {
  cityFilter: 'all' | SichuanCity;
  roundFilter: 'all' | MockRound;
  selectedPaperId: 'all' | string;
}

interface DrillFilterToolbarProps {
  loaded: boolean;
  filters: DrillFilterState;
  municipalFilters: MunicipalFilterState;
  totalRealBankCount: number;
  totalMunicipalCount: number;
  coverageAudit: ReturnType<LoadedExamBank['auditExamCoverageMatrix']> | null;
  trackCounts: { sichuan: number; gaokao1: number; all: number };
  availableYears: string[];
  effectiveRealExams: Record<string, RealExamPaper>;
  availableCities: SichuanCity[];
  availableRounds: MockRound[];
  allMunicipalPapers: MunicipalMockPaper[];
  filteredMunicipalPapers: MunicipalMockPaper[];
  filteredMunicipalCount: number;
  onPatchFilters: (patch: Partial<DrillFilterState>) => void;
  onChangeInquiryMode: (next: DrillInquiryMode) => void;
  onPatchMunicipal: (patch: Partial<MunicipalFilterState>) => void;
}

export const DrillFilterToolbar: React.FC<DrillFilterToolbarProps> = ({
  loaded,
  filters,
  municipalFilters,
  totalRealBankCount,
  totalMunicipalCount,
  coverageAudit,
  trackCounts,
  availableYears,
  effectiveRealExams,
  availableCities,
  availableRounds,
  allMunicipalPapers,
  filteredMunicipalPapers,
  filteredMunicipalCount,
  onPatchFilters,
  onChangeInquiryMode,
  onPatchMunicipal,
}) => {
  const {
    mode,
    trackFilter,
    subjFilter,
    typeFilter,
    year,
    blindMode,
    inquiryMode,
    highlightLessonId,
    crossYearLessonOnly,
  } = filters;
  const { cityFilter, roundFilter, selectedPaperId } = municipalFilters;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100 p-1 gap-1">
          <button
            type="button"
            onClick={() => onPatchFilters({ mode: 'real' })}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              mode === 'real' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2011–2026 真题盲做库 {loaded ? `(${totalRealBankCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => onPatchFilters({ mode: 'sichuan' })}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              mode === 'sichuan' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            四川对标专项特训 ({SICHUAN_DRILLS.length})
          </button>
          <button
            type="button"
            onClick={() => onPatchFilters({ mode: 'municipal' })}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              mode === 'municipal'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>川内名市仿真库 {loaded ? `(${totalMunicipalCount})` : ''}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <span className="px-2 text-[11px] font-semibold text-slate-500 hidden sm:inline">
              询问方式：
            </span>
            <button
              type="button"
              onClick={() => onChangeInquiryMode('direct')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                inquiryMode === 'direct'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              原卷直答（即点即判）
            </button>
            <button
              type="button"
              onClick={() => onChangeInquiryMode('guided')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                inquiryMode === 'guided'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              遥测追问（把握度+分步支架）
            </button>
          </div>
          <button
            type="button"
            onClick={() => onPatchFilters({ blindMode: !blindMode })}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              blindMode
                ? 'border-amber-400 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
            }`}
          >
            {blindMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{blindMode ? '盲做模式已开启（隐藏考点提示）' : '切回盲做模式'}</span>
          </button>
        </div>
      </div>

      {mode === 'real' && coverageAudit && (
        <div className="text-[11px] font-mono-num text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
          真题覆盖：{coverageAudit.yearsCovered}/16 年 · {coverageAudit.subjectsCovered}/6 科 · 共{' '}
          {coverageAudit.officialCount} 道（每年每科平均 {coverageAudit.avgPerYearSubject} 道）
        </div>
      )}

      {mode === 'real' && loaded && (
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">卷区归属：</span>
              {(
                [
                  { k: 'all' as const, label: `全部卷区 (${trackCounts.all})` },
                  {
                    k: 'sichuan' as const,
                    label: `四川历年真题 2011–2026 (${trackCounts.sichuan})`,
                  },
                  {
                    k: 'gaokao1' as const,
                    label: `近10年新高考I卷区 2017–2026 (${trackCounts.gaokao1})`,
                  },
                ]
              ).map((t) => (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => {
                    onPatchFilters({
                      trackFilter: t.k,
                      year:
                        t.k === 'gaokao1' && year !== 'all' && Number(year) < 2017 ? '2025' : year,
                      visibleLimit: 60,
                    });
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    trackFilter === t.k
                      ? t.k === 'gaokao1'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { k: 'all', label: '全题型' },
                  { k: 'open', label: '主观/解答' },
                  { k: 'single', label: '单选' },
                  { k: 'multi', label: '多选' },
                ] as const
              ).map((t) => (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => onPatchFilters({ typeFilter: t.k, visibleLimit: 60 })}
                  className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    typeFilter === t.k
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100/80">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">年份卷别：</span>
            <button
              type="button"
              onClick={() =>
                onPatchFilters({ year: 'all', crossYearLessonOnly: false, visibleLimit: 60 })
              }
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                !crossYearLessonOnly && year === 'all'
                  ? 'bg-amber-50 text-amber-800 border border-amber-300'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
              }`}
            >
              全部年份 (
              {trackFilter === 'all'
                ? trackCounts.all
                : trackFilter === 'sichuan'
                  ? trackCounts.sichuan
                  : trackCounts.gaokao1}
              )
            </button>
            {availableYears.map((y) => {
              const itemsForYear = effectiveRealExams[y]?.items || [];
              const cnt =
                trackFilter === 'all'
                  ? itemsForYear.length
                  : itemsForYear.filter((it) => (it.track || 'sichuan') === trackFilter).length;
              if (cnt === 0) return null;
              const isActive = !crossYearLessonOnly && year === y;
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() =>
                    onPatchFilters({ year: y, crossYearLessonOnly: false, visibleLimit: 60 })
                  }
                  className={`rounded-lg px-2.5 py-1 text-xs font-mono-num font-bold cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-50 text-amber-800 border border-amber-300'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
                  }`}
                >
                  {y}年 <span className="text-[11px] font-normal opacity-75">({cnt})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {mode === 'municipal' && loaded && (
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-indigo-600" /> 川内名市：
              </span>
              <button
                type="button"
                onClick={() => onPatchMunicipal({ cityFilter: 'all', selectedPaperId: 'all' })}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  cityFilter === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                }`}
              >
                全部名市 ({totalMunicipalCount})
              </button>
              {availableCities.map((c) => {
                const cnt = allMunicipalPapers
                  .filter((p) => p.city === c)
                  .reduce((sum, p) => sum + p.items.length, 0);
                if (cnt === 0) return null;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onPatchMunicipal({ cityFilter: c, selectedPaperId: 'all' })}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      cityFilter === c
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                    }`}
                  >
                    {c}市 ({cnt})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { k: 'all', label: '全题型' },
                  { k: 'open', label: '主观/大题' },
                  { k: 'single', label: '单选' },
                  { k: 'multi', label: '多选' },
                ] as const
              ).map((t) => (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => onPatchFilters({ typeFilter: t.k })}
                  className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    typeFilter === t.k
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100/80">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="h-3.5 w-3.5 text-indigo-600" /> 诊断轮次：
              </span>
              <button
                type="button"
                onClick={() => onPatchMunicipal({ roundFilter: 'all', selectedPaperId: 'all' })}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap ${
                  roundFilter === 'all'
                    ? 'bg-indigo-100 text-indigo-900 font-bold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                全部轮次
              </button>
              {availableRounds.map((r) => {
                const cnt = allMunicipalPapers
                  .filter((p) => (cityFilter === 'all' || p.city === cityFilter) && p.round === r)
                  .reduce((sum, p) => sum + p.items.length, 0);
                if (cnt === 0) return null;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onPatchMunicipal({ roundFilter: r, selectedPaperId: 'all' })}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap ${
                      roundFilter === r
                        ? 'bg-indigo-100 text-indigo-900 font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {r} ({cnt})
                  </button>
                );
              })}
            </div>

            {filteredMunicipalPapers.length > 1 && (
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500 text-[11px]">试卷切换：</span>
                <select
                  value={selectedPaperId}
                  onChange={(e) => onPatchMunicipal({ selectedPaperId: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800"
                >
                  <option value="all">全卷合并 ({filteredMunicipalCount} 题)</option>
                  {filteredMunicipalPapers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.items.length} 题)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onPatchFilters({ subjFilter: 'all', visibleLimit: 60 })}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subjFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            全科
          </button>
          {SUBJECT_ORDER.map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => onPatchFilters({ subjFilter: sk, visibleLimit: 60 })}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                subjFilter === sk ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {SUBJECTS[sk].name}
            </button>
          ))}
        </div>

        {highlightLessonId && LESSON_SUMMARY_MAP[highlightLessonId] && (
          <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs text-blue-800">
            <span>
              正在聚焦拓扑节点：<b>第 {LESSON_SUMMARY_MAP[highlightLessonId].no} 讲</b>
            </span>
            <button
              type="button"
              onClick={() =>
                onPatchFilters({
                  crossYearLessonOnly: !crossYearLessonOnly,
                  visibleLimit: 60,
                })
              }
              className="font-semibold underline cursor-pointer"
            >
              {crossYearLessonOnly ? '仅看当前年份' : '看全部年份该讲真题'}
            </button>
            <button
              type="button"
              onClick={() =>
                onPatchFilters({
                  crossYearLessonOnly: false,
                  highlightLessonId: null,
                  visibleLimit: 60,
                })
              }
              className="text-blue-600 hover:text-blue-900 cursor-pointer"
              aria-label="取消节点筛选"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
