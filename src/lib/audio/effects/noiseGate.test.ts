import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_NOISE_GATE_PARAMS,
  createInitialGateState,
  createNoiseGateController,
  evaluateNoiseGateGoal,
  stepNoiseGateState,
} from './noiseGate';

describe('Noise Gate envelope state machine and controller', () => {
  it('opens above threshold, holds after drop, releases smoothly, and attenuates by range', () => {
    const params = {
      thresholdDb: -30,
      attackMs: 5,
      holdMs: 80,
      releaseMs: 120,
      rangeDb: -40,
    };

    let state = createInitialGateState();
    expect(state.phase).toBe('closed');
    expect(state.gainDb).toBe(-40);

    // Signal crosses above threshold -> opens
    state = stepNoiseGateState(state, -15, params, 10);
    expect(state.phase).toBe('open');
    expect(state.gainDb).toBeGreaterThan(-40);

    // Drop below threshold -> enters hold
    state = stepNoiseGateState(state, -48, params, 10);
    expect(state.phase).toBe('hold');
    expect(state.gainDb).toBeCloseTo(0, 1);

    // Hold expires -> enters release and drops toward range
    state = stepNoiseGateState(state, -48, params, 100);
    expect(state.phase).toBe('release');
    state = stepNoiseGateState(state, -48, params, 200);
    expect(state.phase).toBe('closed');
    expect(state.gainDb).toBeCloseTo(-40, 1);
  });

  it('uses a pure-TS GainNode envelope follower (no AudioWorkletNode) and cleans up', async () => {
    const rig = createFakeAudioRig();
    const controller = createNoiseGateController(rig.audioService);

    await controller.start();
    expect(rig.analysers.length).toBeGreaterThanOrEqual(2);
    expect(rig.gains.length).toBeGreaterThanOrEqual(1);

    rig.setTimeDomainWave([0.5, -0.5]);
    const metrics = controller.stepEnvelope(20);
    expect(metrics.phase).toBe('open');

    controller.dispose();
    expect(controller.isPlaying()).toBe(false);
  });

  it('warns on overly fast release and rewards smooth natural decay gating', () => {
    expect(evaluateNoiseGateGoal(DEFAULT_NOISE_GATE_PARAMS).status).toBe('adjust');
    expect(
      evaluateNoiseGateGoal({
        thresholdDb: -26,
        attackMs: 5,
        holdMs: 60,
        releaseMs: 12,
        rangeDb: -36,
      }).status,
    ).toBe('warning');
    expect(
      evaluateNoiseGateGoal({
        thresholdDb: -26,
        attackMs: 6,
        holdMs: 80,
        releaseMs: 140,
        rangeDb: -36,
      }).status,
    ).toBe('achieved');
  });

  it('keeps envelope follower active if a superseded async source load finishes late', async () => {
    const rig = createFakeAudioRig();
    let resolveFirst!: () => void;
    let loadCalls = 0;
    const loader = {
      load(ctx: typeof rig.context) {
        loadCalls += 1;
        const buf = ctx.createBuffer(1, 64, ctx.sampleRate);
        if (loadCalls === 1) {
          return new Promise<{ buffer: typeof buf; origin: 'synthesized' }>((resolve) => {
            resolveFirst = () => resolve({ buffer: buf, origin: 'synthesized' });
          });
        }
        return Promise.resolve({ buffer: buf, origin: 'sample' as const });
      },
    };

    const controller = createNoiseGateController(rig.audioService, loader);
    const firstStart = controller.start();
    await Promise.resolve();
    await Promise.resolve();
    await controller.setSourceKind?.('drum-fill');

    // Now the stale first load resolves late — must NOT wipe out the active envelope follower
    resolveFirst();
    await firstStart;

    rig.setTimeDomainWave([0.5, -0.5]);
    const metrics = controller.stepEnvelope(20);
    expect(metrics.phase).toBe('open');
    expect(controller.getSourceOrigin?.()).toBe('sample');

    controller.dispose();
  });
});
