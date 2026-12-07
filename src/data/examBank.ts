import { useEffect, useState } from 'react';
import { RealExamItem, RealExamPaper } from '../types/workbench';
import type { MunicipalMockPaper } from './municipalMocks';

export interface LoadedExamBank {
  realExams: Record<string, RealExamPaper>;
  municipalMocks: Record<string, MunicipalMockPaper>;
  getBaseMergedRealExams: () => Record<string, RealExamPaper>;
  mergeRealExamsWithInjected: (
    baseMap: Record<string, RealExamPaper>,
    injected?: Record<string, RealExamPaper>
  ) => Record<string, RealExamPaper>;
  getTemplatePracticeItems: () => Record<string, RealExamPaper>;
  auditExamCoverageMatrix: (papers: Record<string, RealExamPaper>) => {
    yearsCovered: number;
    subjectsCovered: number;
    officialCount: number;
    officialAndSupplementCount: number;
    avgPerYearSubject: number;
    coveredLessonCount: number;
    totalLessons: number;
    coveredChapterCount: number;
    totalChapters: number;
  };
  normalizeProvenance: (
    item: Pick<RealExamItem, 'id' | 'isTemplate' | 'provenance'>,
    options?: { year?: string; sourceKind?: 'official' | 'supplement' | 'mock' }
  ) => NonNullable<RealExamItem['provenance']>;
  isOfficialOrSupplementItem: (item: RealExamItem, year?: string) => boolean;
  PROVENANCE_LABELS: Record<NonNullable<RealExamItem['provenance']>, string>;
}

let cachedBank: LoadedExamBank | null = null;
let inflightLoad: Promise<LoadedExamBank> | null = null;

export function getCachedExamBank(): LoadedExamBank | null {
  return cachedBank;
}

export async function loadExamBank(): Promise<LoadedExamBank> {
  if (cachedBank) return cachedBank;
  if (!inflightLoad) {
    inflightLoad = Promise.all([
      import('./examTemplateGenerator'),
      import('./municipalMocks'),
    ]).then(([gen, mocks]) => {
      const realExams = gen.getBaseMergedRealExams();
      cachedBank = {
        realExams,
        municipalMocks: mocks.MUNICIPAL_MOCKS,
        getBaseMergedRealExams: gen.getBaseMergedRealExams,
        mergeRealExamsWithInjected: gen.mergeRealExamsWithInjected,
        getTemplatePracticeItems: gen.getTemplatePracticeItems,
        auditExamCoverageMatrix: gen.auditExamCoverageMatrix,
        normalizeProvenance: gen.normalizeProvenance,
        isOfficialOrSupplementItem: gen.isOfficialOrSupplementItem,
        PROVENANCE_LABELS: gen.PROVENANCE_LABELS,
      };
      return cachedBank;
    });
  }
  return inflightLoad;
}

export function useExamBank(): { loaded: boolean; bank: LoadedExamBank | null; error: string | null } {
  const [bank, setBank] = useState<LoadedExamBank | null>(() => cachedBank);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cachedBank) {
      setBank(cachedBank);
      return;
    }
    let cancelled = false;
    loadExamBank()
      .then((res) => {
        if (!cancelled) setBank(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '题库加载失败');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { loaded: Boolean(bank), bank, error };
}
