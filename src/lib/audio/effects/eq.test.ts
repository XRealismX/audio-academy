import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../testAudioFake';
import {
  DEFAULT_EQ_PARAMS,
  EQ_RESPONSE_FREQUENCIES,
  computeEqCurveDb,
  createEqController,
  evaluateEqGoal,
} from './eq';

describe('EQ DSP controller and curve math', () => {
  it('computes a combined dB frequency response reflecting low-shelf cut and mid boost', async () => {
    const rig = createFakeAudioRig();
    const ctx = await rig.audioService.acquireContext();
    const filters = [
      ctx.createBiquadFilter(),
      ctx.createBiquadFilter(),
      ctx.createBiquadFilter(),
      ctx.createBiquadFilter(),
    ];
    filters[0].type = 'lowshelf';
    filters[0].frequency.value = 120;
    filters[0].gain.value = -6;
    filters[1].type = 'peaking';
    filters[1].frequency.value = 250;
    filters[1].gain.value = 0;
    filters[2].type = 'peaking';
    filters[2].frequency.value = 2500;
    filters[2].gain.value = 4;
    filters[3].type = 'highshelf';
    filters[3].frequency.value = 8000;
    filters[3].gain.value = 0;

    const curve = computeEqCurveDb(filters, EQ_RESPONSE_FREQUENCIES);
    expect(curve.length).toBe(EQ_RESPONSE_FREQUENCIES.length);
    expect(curve[0]).toBeLessThan(-3);
    const presenceIdx = EQ_RESPONSE_FREQUENCIES.findIndex((f) => f >= 2500);
    expect(curve[presenceIdx]).toBeGreaterThan(2);
  });

  it('evaluates EQ goal feedback for muddy defaults, extreme narrow boosts, and balanced separation', () => {
    expect(evaluateEqGoal(DEFAULT_EQ_PARAMS).status).toBe('adjust');

    const harsh = evaluateEqGoal({
      ...DEFAULT_EQ_PARAMS,
      lowMidGainDb: -4,
      midGainDb: 12,
      midQ: 6,
    });
    expect(harsh.status).toBe('warning');

    const balanced = evaluateEqGoal({
      ...DEFAULT_EQ_PARAMS,
      lowMidFreqHz: 180,
      lowMidGainDb: -5,
      midFreqHz: 2800,
      midGainDb: 3,
      midQ: 1.4,
    });
    expect(balanced.status).toBe('achieved');
  });

  it('builds 4 cascaded BiquadFilterNodes and updates parameters live', async () => {
    const rig = createFakeAudioRig();
    const controller = createEqController(rig.audioService);

    await controller.start();
    expect(rig.biquadFilters).toHaveLength(4);
    expect(rig.biquadFilters.map((f) => f.type)).toEqual([
      'lowshelf',
      'peaking',
      'peaking',
      'highshelf',
    ]);

    controller.setParams({ ...DEFAULT_EQ_PARAMS, lowMidGainDb: -6 });
    expect(rig.biquadFilters[1].gain.value).toBe(-6);

    controller.dispose();
    expect(rig.biquadFilters[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
