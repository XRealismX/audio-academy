import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_PITCH_CORRECTION_PARAMS,
  DETUNED_PHRASE_HZ,
  computeRetunedFrequency,
  createPitchCorrectionController,
  evaluatePitchCorrectionGoal,
  snapFrequencyToScale,
} from './pitchCorrection';

describe('Pitch Correction scale quantization and controller', () => {
  it('snaps the detuned phrase accurately to C Major and distinguishes D Minor on B4 vs Bb4', () => {
    const cMajor = DETUNED_PHRASE_HZ.map((hz) => Math.round(snapFrequencyToScale(hz, 'C', 'major')));
    const dMinor = DETUNED_PHRASE_HZ.map((hz) => Math.round(snapFrequencyToScale(hz, 'D', 'minor')));
    expect(cMajor).toEqual([262, 294, 330, 494, 440, 392]);
    expect(dMinor).toEqual([262, 294, 330, 466, 440, 392]);

    // Instant retune snaps all the way immediately
    expect(computeRetunedFrequency(428, 440, 0, 16)).toBeCloseTo(440, 2);
    // Slow retune pulls partway toward target
    const partial = computeRetunedFrequency(428, 440, 120, 16);
    expect(partial).toBeGreaterThan(428);
    expect(partial).toBeLessThan(440);
  });

  it('drives the procedural detuned formant voice source and cleans up on dispose', async () => {
    const rig = createFakeAudioRig();
    const controller = createPitchCorrectionController(rig.audioService);

    await controller.start();
    expect(rig.oscillators).toHaveLength(1);
    expect(rig.biquadFilters.length).toBeGreaterThanOrEqual(2);

    controller.stepPhrase(100);
    controller.setParams({
      ...DEFAULT_PITCH_CORRECTION_PARAMS,
      key: 'C',
      scale: 'major',
      retuneSpeedMs: 75,
      formantShift: 1.05,
    });

    controller.dispose();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
  });

  it('warns on instant robotic hard-tune and accepts transparent C Major correction', () => {
    expect(evaluatePitchCorrectionGoal(DEFAULT_PITCH_CORRECTION_PARAMS).status).toBe('adjust');
    expect(
      evaluatePitchCorrectionGoal({
        key: 'C',
        scale: 'major',
        retuneSpeedMs: 0,
        formantShift: 1.0,
        mode: 'hard',
      }).status,
    ).toBe('warning');
    expect(
      evaluatePitchCorrectionGoal({
        key: 'C',
        scale: 'major',
        retuneSpeedMs: 75,
        formantShift: 1.0,
        mode: 'natural',
      }).status,
    ).toBe('achieved');
  });
});
