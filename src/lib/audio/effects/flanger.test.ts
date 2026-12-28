import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_FLANGER_PARAMS,
  MAX_FLANGER_FEEDBACK,
  createFlangerController,
  evaluateFlangerGoal,
} from './flanger';

describe('Flanger DSP controller', () => {
  it('creates a short LFO-modulated delay with safely bounded feedback', async () => {
    const rig = createFakeAudioRig();
    const controller = createFlangerController(rig.audioService);

    await controller.start();
    expect(rig.delays).toHaveLength(1);
    expect(rig.oscillators.length).toBeGreaterThanOrEqual(1);

    controller.setParams({ ...DEFAULT_FLANGER_PARAMS, feedback: 0.99, rateHz: 0.4, depthMs: 3.5 });
    expect(controller.getParams().feedback).toBeLessThanOrEqual(MAX_FLANGER_FEEDBACK);

    controller.dispose();
    expect(rig.delays[0].disconnect).toHaveBeenCalledTimes(1);
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
  });

  it('warns on harsh metallic feedback and accepts musical jet-plane sweep', () => {
    expect(evaluateFlangerGoal(DEFAULT_FLANGER_PARAMS).status).toBe('adjust');
    expect(
      evaluateFlangerGoal({ rateHz: 0.5, depthMs: 3.5, feedback: 0.8, wetMix: 0.5 }).status,
    ).toBe('warning');
    expect(
      evaluateFlangerGoal({ rateHz: 0.35, depthMs: 3.5, feedback: 0.45, wetMix: 0.45 }).status,
    ).toBe('achieved');
  });
});
