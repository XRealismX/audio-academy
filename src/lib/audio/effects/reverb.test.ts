import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_REVERB_PARAMS,
  REVERB_PRESETS,
  createReverbController,
  evaluateReverbGoal,
} from './reverb';

describe('Reverb DSP controller', () => {
  it('wires DelayNode predelay into ConvolverNode with stereo IR and wet/dry mix', async () => {
    const rig = createFakeAudioRig();
    const controller = createReverbController(rig.audioService);

    await controller.start();
    expect(rig.delays).toHaveLength(1);
    expect(rig.convolvers).toHaveLength(1);
    expect(rig.convolvers[0].buffer?.numberOfChannels).toBe(2);

    controller.setParams({
      ...DEFAULT_REVERB_PARAMS,
      predelayMs: 40,
      wetMix: 0.35,
      preset: 'hall',
      decaySeconds: REVERB_PRESETS.hall.decaySeconds,
      roomSize: REVERB_PRESETS.hall.roomSize,
    });
    expect(rig.delays[0].delayTime.value).toBeCloseTo(0.04, 4);

    controller.dispose();
    expect(rig.convolvers[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('flags washed-out reverb and accepts balanced space with predelay', () => {
    expect(evaluateReverbGoal(DEFAULT_REVERB_PARAMS).status).toBe('adjust');
    expect(
      evaluateReverbGoal({
        preset: 'church',
        decaySeconds: 4.0,
        predelayMs: 0,
        wetMix: 0.85,
        roomSize: 0.9,
      }).status,
    ).toBe('warning');
    expect(
      evaluateReverbGoal({
        preset: 'hall',
        decaySeconds: 1.8,
        predelayMs: 30,
        wetMix: 0.3,
        roomSize: 0.65,
      }).status,
    ).toBe('achieved');
  });
});
