import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_COMPRESSION_PARAMS,
  createCompressionController,
  evaluateCompressionGoal,
} from './compression';

describe('Compression DSP controller', () => {
  it('wires DynamicsCompressorNode into makeup GainNode and reports gain reduction', async () => {
    const rig = createFakeAudioRig();
    const controller = createCompressionController(rig.audioService);

    await controller.start();
    expect(rig.compressors).toHaveLength(1);

    rig.compressors[0].reduction = -6.5;
    expect(controller.getMetrics()?.reductionDb).toBeCloseTo(-6.5, 2);

    controller.setParams({
      ...DEFAULT_COMPRESSION_PARAMS,
      thresholdDb: -24,
      ratio: 4,
      attackMs: 15,
      releaseMs: 140,
      makeupGainDb: 4,
    });
    expect(rig.compressors[0].threshold.value).toBe(-24);
    expect(rig.compressors[0].ratio.value).toBe(4);
    expect(rig.compressors[0].attack.value).toBeCloseTo(0.015, 4);
    expect(rig.compressors[0].release.value).toBeCloseTo(0.14, 4);

    controller.dispose();
    expect(rig.compressors[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('evaluates goal feedback for over-squashed, too-fast attack, and balanced vocal control', () => {
    expect(evaluateCompressionGoal(DEFAULT_COMPRESSION_PARAMS).status).toBe('adjust');
    expect(
      evaluateCompressionGoal({
        thresholdDb: -38,
        ratio: 12,
        attackMs: 2,
        releaseMs: 120,
        makeupGainDb: 8,
      }).status,
    ).toBe('warning');
    expect(
      evaluateCompressionGoal({
        thresholdDb: -22,
        ratio: 4,
        attackMs: 15,
        releaseMs: 140,
        makeupGainDb: 4,
      }).status,
    ).toBe('achieved');
  });
});
