import { describe, expect, it } from 'vitest';
import {
  computeNextFsrsState,
  computeRetrievability,
  getCardMetrics,
  nextIntervalFromStability,
  previewFsrsIntervals,
} from '../fsrsEngine';

describe('fsrsEngine', () => {
  it('computes initial FSRS state across all 4 ratings', () => {
    const today = '2026-03-01';
    const r1 = computeNextFsrsState(undefined, 1, today);
    const r2 = computeNextFsrsState(undefined, 2, today);
    const r3 = computeNextFsrsState(undefined, 3, today);
    const r4 = computeNextFsrsState(undefined, 4, today);

    expect(r1.box).toBe(0);
    expect(r1.lapses).toBe(1);
    expect(r1.due).toBe(today);
    expect(r1.reps).toBe(1);

    expect(r2.reps).toBe(1);
    expect(r2.lapses).toBe(0);
    expect(r2.due > today).toBe(true);

    expect(r3.stability ?? 0).toBeGreaterThan(r2.stability ?? 0);
    expect(r4.stability ?? 0).toBeGreaterThan(r3.stability ?? 0);
    expect(r4.due > r3.due).toBe(true);
  });

  it('grows stability & interval on Good/Easy and increases lapses on Again', () => {
    const day0 = '2026-03-01';
    const day5 = '2026-03-06';
    const firstGood = computeNextFsrsState(undefined, 3, day0);
    const secondGood = computeNextFsrsState(firstGood, 3, day5);
    const secondEasy = computeNextFsrsState(firstGood, 4, day5);
    const secondAgain = computeNextFsrsState(firstGood, 1, day5);

    expect(secondGood.reps).toBe(2);
    expect(secondGood.stability ?? 0).toBeGreaterThan(firstGood.stability ?? 0);
    expect(secondEasy.stability ?? 0).toBeGreaterThan(secondGood.stability ?? 0);
    expect(secondAgain.box).toBe(0);
    expect(secondAgain.lapses).toBe(1);
    expect(secondAgain.due).toBe(day5);
    expect(secondAgain.stability ?? 0).toBeLessThanOrEqual(firstGood.stability ?? 0);
  });

  it('handles edge retrievability and interval preview consistently', () => {
    expect(computeRetrievability(0, 5)).toBe(1);
    expect(computeRetrievability(10, 0)).toBeGreaterThan(0);
    expect(computeRetrievability(10, 0)).toBeLessThan(1);
    expect(nextIntervalFromStability(180)).toBeLessThanOrEqual(90);
    expect(nextIntervalFromStability(0.01)).toBeGreaterThanOrEqual(1);

    const preview = previewFsrsIntervals(undefined, '2026-03-01');
    expect(preview[1].days).toBe(0);
    expect(preview[4].days).toBeGreaterThanOrEqual(preview[3].days);
    expect(preview[3].days).toBeGreaterThanOrEqual(preview[2].days);

    const undefinedMetrics = getCardMetrics(undefined, '2026-03-01');
    expect(undefinedMetrics.isDue).toBe(true);
    expect(undefinedMetrics.retrievability).toBe(0);
  });
});
