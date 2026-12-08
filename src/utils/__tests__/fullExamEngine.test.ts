import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../../data/curriculum';
import { getBaseMergedRealExams } from '../../data/examTemplateGenerator';
import { MUNICIPAL_MOCKS } from '../../data/municipalMocks';
import { FULL_SIM_PRESETS, buildFullSimulationPaper } from '../fullExamEngine';

describe('fullExamEngine', () => {
  it('builds every preset paper with expected item counts, unique IDs, and zero tpl-* template items', () => {
    const state = createDefaultState();
    const realExams = getBaseMergedRealExams();

    for (const preset of FULL_SIM_PRESETS) {
      const paper = buildFullSimulationPaper(preset.id, state, {
        realExams,
        municipalMocks: MUNICIPAL_MOCKS,
      });

      expect(paper.presetId).toBe(preset.id);
      expect(paper.questions.length).toBeGreaterThan(0);
      expect(paper.questions.length).toBeLessThanOrEqual(preset.targetItemCount);
      expect(paper.totalScore).toBeGreaterThan(0);

      const ids = new Set<string>();
      for (const q of paper.questions) {
        expect(ids.has(q.id)).toBe(false);
        ids.add(q.id);
        expect(q.id.startsWith('tpl-')).toBe(false);
      }
    }
  });
});
