import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_SATURATION_PARAMS,
  createSaturationController,
  createSaturationCurve,
  evaluateSaturationGoal,
} from './saturation';

describe('Saturation transfer curves and controller', () => {
  it('generates distinct bounded curves for tape, tube (asymmetric), and transistor', () => {
    const tape = createSaturationCurve('tape', 4);
    const tube = createSaturationCurve('tube', 4);
    const transistor = createSaturationCurve('transistor', 4);

    for (const curve of [tape, tube, transistor]) {
      for (let i = 0; i < curve.length; i++) {
        expect(Math.abs(curve[i])).toBeLessThanOrEqual(1);
      }
    }

    // Tape is odd-symmetric, tube adds even-harmonic asymmetry
    expect(tape[100] + tape[tape.length - 101]).toBeCloseTo(0, 3);
    expect(Math.abs(tube[150] + tube[tube.length - 151])).toBeGreaterThan(0.01);
    expect(transistor[700]).not.toBeCloseTo(tape[700], 3);
  });

  it('wires drive -> WaveShaperNode -> makeup gain and cleans up on dispose', async () => {
    const rig = createFakeAudioRig();
    const controller = createSaturationController(rig.audioService);

    await controller.start();
    expect(rig.waveShapers).toHaveLength(1);
    expect(rig.waveShapers[0].curve).not.toBeNull();
    expect(rig.gains[0].connections).toContain(rig.waveShapers[0]);

    controller.setParams({ ...DEFAULT_SATURATION_PARAMS, drive: 3, mode: 'tube', wetMix: 0.45 });
    expect(rig.gains[0].gain.value).toBe(3);
    controller.dispose();
    expect(rig.waveShapers[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('evaluates goal feedback for gentle warmth versus harsh overdrive', () => {
    expect(evaluateSaturationGoal(DEFAULT_SATURATION_PARAMS).status).toBe('adjust');
    expect(
      evaluateSaturationGoal({ mode: 'transistor', drive: 9, makeupGainDb: 0, wetMix: 1 }).status,
    ).toBe('warning');
    expect(
      evaluateSaturationGoal({ mode: 'tape', drive: 3.5, makeupGainDb: -1, wetMix: 0.5 }).status,
    ).toBe('achieved');
  });
});
