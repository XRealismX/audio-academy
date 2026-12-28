import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_LIMITER_PARAMS,
  createLimiterController,
  evaluateLimiterGoal,
} from './limiter';

describe('Limiter DSP controller', () => {
  it('wires drive -> high-ratio fast-attack compressor -> ceiling gain + brick-wall safety shaper', async () => {
    const rig = createFakeAudioRig();
    const controller = createLimiterController(rig.audioService);

    await controller.start();
    expect(rig.compressors).toHaveLength(1);
    expect(rig.compressors[0].ratio.value).toBe(20);
    expect(rig.waveShapers).toHaveLength(1);

    rig.compressors[0].reduction = -3.2;
    expect(controller.getMetrics()?.reductionDb).toBeCloseTo(-3.2, 1);

    controller.setParams({ driveDb: 4, ceilingDb: -1.0, releaseMs: 120 });
    expect(rig.compressors[0].threshold.value).toBe(0);
    // Drive gain (idx 0) and ceiling gain (idx 1) scale independently without double attenuation
    expect(rig.gains[1].gain.value).toBeCloseTo(Math.pow(10, -1.0 / 20), 3);

    controller.dispose();
    expect(rig.compressors[0].disconnect).toHaveBeenCalledTimes(1);
    expect(rig.waveShapers[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('warns on extreme drive/pumping and rewards clean -1 dBFS ceiling limiting', () => {
    expect(evaluateLimiterGoal(DEFAULT_LIMITER_PARAMS).status).toBe('adjust');
    expect(evaluateLimiterGoal({ driveDb: 11, ceilingDb: -1.0, releaseMs: 60 }).status).toBe(
      'warning',
    );
    expect(evaluateLimiterGoal({ driveDb: 3.5, ceilingDb: -1.0, releaseMs: 110 }).status).toBe(
      'achieved',
    );
  });
});
