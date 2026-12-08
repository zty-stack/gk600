import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../../data/curriculum';
import { computeAllPointRoi, getTop5RoiTargets } from '../roiEngine';

describe('roiEngine', () => {
  it('excludes mastered (mastery=2) items when selecting Top 5 unmastered targets', () => {
    const state = createDefaultState();
    const initialAll = computeAllPointRoi(state);
    expect(initialAll.length).toBeGreaterThan(10);

    const initialTop5 = getTop5RoiTargets(state);
    expect(initialTop5).toHaveLength(5);

    const blockedIds = new Set(initialTop5.map((t) => t.id));
    const nextState = {
      ...state,
      pts: { ...state.pts },
    };
    for (const id of blockedIds) {
      nextState.pts[id] = 2;
    }

    const updatedTop5 = getTop5RoiTargets(nextState);
    expect(updatedTop5).toHaveLength(5);
    updatedTop5.forEach((item) => {
      expect(item.masteryLevel).toBeLessThan(2);
      expect(blockedIds.has(item.id)).toBe(false);
    });
  });

  it('maintains deterministic sorting and tie-break order across gainPerMin -> roi -> expectedGain', () => {
    const state = createDefaultState();
    const runA = computeAllPointRoi(state, 'phy');
    const runB = computeAllPointRoi({ ...state }, 'phy');

    expect(runA.map((x) => x.id)).toEqual(runB.map((x) => x.id));

    for (let i = 1; i < runA.length; i++) {
      const prev = runA[i - 1];
      const curr = runA[i];
      if (!prev || !curr) continue;
      if (prev.gainPerMin === curr.gainPerMin && prev.roi === curr.roi) {
        expect(prev.expectedGain).toBeGreaterThanOrEqual(curr.expectedGain);
      } else {
        expect(prev.gainPerMin).toBeGreaterThanOrEqual(curr.gainPerMin);
      }
    }
  });
});
