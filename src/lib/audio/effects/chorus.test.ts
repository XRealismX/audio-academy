import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_CHORUS_PARAMS,
  createChorusController,
  evaluateChorusGoal,
} from './chorus';

describe('Chorus DSP controller', () => {
  it('creates stereo LFO-modulated DelayNode voices connected to delayTime AudioParams', async () => {
    const rig = createFakeAudioRig();
    const controller = createChorusController(rig.audioService);

    await controller.start();
    expect(rig.delays).toHaveLength(2);
    expect(rig.stereoPanners).toHaveLength(2);
    expect(rig.oscillators.length).toBeGreaterThanOrEqual(2);
    expect(rig.gains.some((g) => g.paramConnections.includes(rig.delays[0].delayTime))).toBe(true);
    expect(rig.gains.some((g) => g.paramConnections.includes(rig.delays[1].delayTime))).toBe(true);

    controller.setParams({ ...DEFAULT_CHORUS_PARAMS, rateHz: 1.1, depthMs: 3.5, delayMs: 22 });
    expect(rig.oscillators[0].frequency.value).toBeCloseTo(1.1, 2);

    controller.dispose();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.delays[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('warns on excessive wobbly pitch depth and rewards subtle widening', () => {
    expect(evaluateChorusGoal(DEFAULT_CHORUS_PARAMS).status).toBe('adjust');
    expect(
      evaluateChorusGoal({ rateHz: 3.8, depthMs: 9.0, delayMs: 24, wetMix: 0.8 }).status,
    ).toBe('warning');
    expect(
      evaluateChorusGoal({ rateHz: 1.0, depthMs: 3.0, delayMs: 22, wetMix: 0.4 }).status,
    ).toBe('achieved');
  });
});
