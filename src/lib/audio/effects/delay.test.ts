import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_DELAY_PARAMS,
  MAX_SAFE_FEEDBACK,
  computeSyncedDelayMs,
  createDelayController,
  evaluateDelayGoal,
} from './delay';

describe('Delay tempo-sync math and DSP controller', () => {
  it('computes accurate ms values at 120 BPM for musical divisions and slapback', () => {
    expect(computeSyncedDelayMs(120, 'quarter')).toBeCloseTo(500, 1);
    expect(computeSyncedDelayMs(120, 'eighth')).toBeCloseTo(250, 1);
    expect(computeSyncedDelayMs(120, 'dotted-eighth')).toBeCloseTo(375, 1);
    expect(computeSyncedDelayMs(120, 'slapback')).toBeCloseTo(95, 1);
  });

  it('caps feedback safely and supports stereo ping-pong DelayNode routing', async () => {
    const rig = createFakeAudioRig();
    const controller = createDelayController(rig.audioService);

    await controller.start();
    expect(rig.delays.length).toBeGreaterThanOrEqual(2);
    expect(rig.stereoPanners.length).toBeGreaterThanOrEqual(2);

    controller.setParams({
      ...DEFAULT_DELAY_PARAMS,
      division: 'eighth',
      delayMs: 250,
      feedback: 0.99,
      pingPong: true,
    });
    expect(controller.getParams().feedback).toBeLessThanOrEqual(MAX_SAFE_FEEDBACK);
    expect(rig.delays[0].delayTime.value).toBeCloseTo(0.25, 3);

    controller.dispose();
    expect(rig.delays[0].disconnect).toHaveBeenCalled();
  });

  it('warns on runaway feedback and confirms tempo-synced eighth-note delay', () => {
    expect(evaluateDelayGoal(DEFAULT_DELAY_PARAMS).status).toBe('adjust');
    expect(
      evaluateDelayGoal({
        ...DEFAULT_DELAY_PARAMS,
        feedback: 0.82,
      }).status,
    ).toBe('warning');
    expect(
      evaluateDelayGoal({
        mode: 'sync',
        division: 'eighth',
        delayMs: 250,
        feedback: 0.4,
        wetMix: 0.35,
        pingPong: true,
      }).status,
    ).toBe('achieved');
  });
});
