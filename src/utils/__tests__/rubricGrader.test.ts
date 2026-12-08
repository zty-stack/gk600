import { describe, expect, it } from 'vitest';
import { SUBJECT_RUBRIC_PRESETS, gradeStudentAnswer } from '../rubricGrader';

describe('rubricGrader', () => {
  it('distinguishes standard answer, flawed answer (missing condition/unit), and skipped-step answer', () => {
    const phyPreset = SUBJECT_RUBRIC_PRESETS.find((p) => p.id === 'preset-phy-10');
    expect(phyPreset).toBeDefined();
    if (!phyPreset) return;

    const standardRes = gradeStudentAnswer(
      phyPreset.sampleStandardAnswer,
      phyPreset.steps,
      undefined,
      'phy'
    );
    const flawedRes = gradeStudentAnswer(
      phyPreset.sampleFlawedAnswer,
      phyPreset.steps,
      undefined,
      'phy'
    );
    const skippedRes = gradeStudentAnswer(
      phyPreset.sampleSkippedAnswer,
      phyPreset.steps,
      undefined,
      'phy'
    );

    expect(standardRes.earnedScore).toBe(standardRes.totalScore);
    expect(standardRes.triggeredDeductions).toHaveLength(0);

    expect(flawedRes.earnedScore).toBeLessThan(standardRes.earnedScore);
    expect(flawedRes.stepResults.some((s) => s.diagnosis === 'missing_condition' || s.diagnosis === 'format_flaw')).toBe(true);

    expect(skippedRes.earnedScore).toBeLessThan(flawedRes.earnedScore);
    expect(skippedRes.stepResults.some((s) => s.diagnosis === 'skip_step')).toBe(true);
    expect(skippedRes.triggeredDeductions.length).toBeGreaterThan(0);
  });

  it('penalizes missing condition and missing unit on chemistry preset', () => {
    const chemPreset = SUBJECT_RUBRIC_PRESETS.find((p) => p.id === 'preset-chem-10');
    expect(chemPreset).toBeDefined();
    if (!chemPreset) return;

    const std = gradeStudentAnswer(chemPreset.sampleStandardAnswer, chemPreset.steps, undefined, 'chem');
    const bad = gradeStudentAnswer(chemPreset.sampleSkippedAnswer, chemPreset.steps, undefined, 'chem');

    expect(std.earnedScore).toBeGreaterThan(bad.earnedScore);
    expect(bad.upgradeSuggestions.length).toBeGreaterThan(0);
  });
});
