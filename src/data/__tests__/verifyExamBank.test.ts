import { describe, expect, it } from 'vitest';
import {
  cleanExamStemForSimilarity,
  computeExamStemSimilarity,
  getBaseMergedRealExams,
  normalizeExamNo,
} from '../examTemplateGenerator';
import { CHAPTER_MAP, LESSON_SUMMARY_MAP } from '../meta';

describe('exam bank consistency', () => {
  it('ensures unique year|subj|no, valid answers/options, valid lesson/chapId refs, and <2% stem duplicates', () => {
    const papers = getBaseMergedRealExams();
    const noSet = new Set<string>();
    let totalItems = 0;
    let stemDupPairs = 0;

    for (const [yr, paper] of Object.entries(papers)) {
      const stemsBySubj: Record<string, { q: string; opts?: string[] }[]> = {};

      for (const it of paper.items) {
        totalItems += 1;
        const noKey = `${yr}|${it.subj}|${normalizeExamNo(it.no)}`;
        expect(noSet.has(noKey)).toBe(false);
        noSet.add(noKey);

        expect(it.q.trim().length).toBeGreaterThan(0);

        if (it.type !== 'open') {
          const optsLen = it.opts?.length ?? 0;
          expect(optsLen).toBeGreaterThanOrEqual(2);
          if (typeof it.a === 'number') {
            expect(it.a).toBeGreaterThanOrEqual(0);
            expect(it.a).toBeLessThan(optsLen);
          } else if (Array.isArray(it.a)) {
            expect(it.a.length).toBeGreaterThan(0);
            for (const idx of it.a) {
              expect(idx).toBeGreaterThanOrEqual(0);
              expect(idx).toBeLessThan(optsLen);
            }
          } else {
            throw new Error(`Invalid answer type for ${yr} ${it.id}`);
          }
        }

        if (it.lesson) {
          expect(LESSON_SUMMARY_MAP[it.lesson]).toBeDefined();
        }
        if (it.chapId) {
          expect(CHAPTER_MAP[it.chapId]).toBeDefined();
        }

        const arr = (stemsBySubj[it.subj] ||= []);
        for (const prev of arr) {
          const sim = computeExamStemSimilarity(prev.q, it.q);
          if (sim >= 0.9) {
            const prevOpts = new Set((prev.opts || []).map(cleanExamStemForSimilarity));
            const curOpts = it.opts || [];
            const sharedOpts = curOpts.filter((o) => prevOpts.has(cleanExamStemForSimilarity(o))).length;
            if (!(prev.opts?.length && curOpts.length && sharedOpts === 0)) {
              stemDupPairs += 1;
            }
          }
        }
        arr.push({ q: it.q, opts: it.opts });
      }
    }

    const dupRatePct = totalItems > 0 ? (stemDupPairs / totalItems) * 100 : 0;
    expect(totalItems).toBeGreaterThan(50);
    expect(dupRatePct).toBeLessThan(2);

    const allItems = Object.values(papers).flatMap((p) => p.items);
    expect(allItems.filter((it) => it.no === '全国I语 17')).toHaveLength(1);
    expect(allItems.filter((it) => it.no === '全国III语 17')).toHaveLength(1);
  });
});
