import { describe, expect, it } from 'vitest';
import { DEFAULT_CHORUS_PARAMS, evaluateChorusBonusGoal } from './chorus';
import { DEFAULT_COMPRESSION_PARAMS, evaluateCompressionBonusGoal } from './compression';
import { DEFAULT_DELAY_PARAMS, evaluateDelayBonusGoal } from './delay';
import { DEFAULT_EQ_PARAMS, evaluateEqBonusGoal } from './eq';
import { DEFAULT_FLANGER_PARAMS, evaluateFlangerBonusGoal } from './flanger';
import { DEFAULT_LIMITER_PARAMS, evaluateLimiterBonusGoal } from './limiter';
import { DEFAULT_NOISE_GATE_PARAMS, evaluateNoiseGateBonusGoal } from './noiseGate';
import { DEFAULT_PITCH_CORRECTION_PARAMS, evaluatePitchCorrectionBonusGoal } from './pitchCorrection';
import { DEFAULT_REVERB_PARAMS, evaluateReverbBonusGoal } from './reverb';
import { DEFAULT_SATURATION_PARAMS, evaluateSaturationBonusGoal } from './saturation';

describe('audio effect Bonus Challenge evaluators', () => {
  it('evaluates adjust, warning, and achieved states for all 10 Audio Effects bonus goals', () => {
    expect(evaluateEqBonusGoal(DEFAULT_EQ_PARAMS).status).toBe('adjust');
    expect(evaluateEqBonusGoal({ ...DEFAULT_EQ_PARAMS, midGainDb: 10, midQ: 4 }).status).toBe('warning');
    expect(
      evaluateEqBonusGoal({
        ...DEFAULT_EQ_PARAMS,
        lowMidFreqHz: 220,
        lowMidGainDb: -5,
        lowMidQ: 2,
        midFreqHz: 3000,
        midGainDb: 3,
        highShelfFreqHz: 10000,
        highShelfGainDb: 2.5,
      }).status,
    ).toBe('achieved');

    expect(evaluateCompressionBonusGoal(DEFAULT_COMPRESSION_PARAMS).status).toBe('adjust');
    expect(
      evaluateCompressionBonusGoal({ ...DEFAULT_COMPRESSION_PARAMS, thresholdDb: -34, ratio: 10 }).status,
    ).toBe('warning');
    expect(
      evaluateCompressionBonusGoal({
        thresholdDb: -20,
        ratio: 3.5,
        attackMs: 18,
        releaseMs: 120,
        makeupGainDb: 4,
      }).status,
    ).toBe('achieved');

    expect(evaluateReverbBonusGoal(DEFAULT_REVERB_PARAMS).status).toBe('adjust');
    expect(
      evaluateReverbBonusGoal({ ...DEFAULT_REVERB_PARAMS, wetMix: 0.75, decaySeconds: 2.8 }).status,
    ).toBe('warning');
    expect(
      evaluateReverbBonusGoal({
        preset: 'hall',
        decaySeconds: 1.8,
        roomSize: 0.7,
        predelayMs: 35,
        wetMix: 0.28,
      }).status,
    ).toBe('achieved');

    expect(evaluateDelayBonusGoal(DEFAULT_DELAY_PARAMS).status).toBe('adjust');
    expect(evaluateDelayBonusGoal({ ...DEFAULT_DELAY_PARAMS, feedback: 0.8 }).status).toBe('warning');
    expect(
      evaluateDelayBonusGoal({
        mode: 'sync',
        division: 'dotted-eighth',
        delayMs: 375,
        pingPong: true,
        feedback: 0.4,
        wetMix: 0.3,
      }).status,
    ).toBe('achieved');

    expect(evaluateSaturationBonusGoal(DEFAULT_SATURATION_PARAMS).status).toBe('adjust');
    expect(
      evaluateSaturationBonusGoal({ ...DEFAULT_SATURATION_PARAMS, drive: 8, wetMix: 0.7 }).status,
    ).toBe('warning');
    expect(
      evaluateSaturationBonusGoal({
        mode: 'tube',
        drive: 3.8,
        wetMix: 0.45,
        makeupGainDb: -1.5,
      }).status,
    ).toBe('achieved');

    expect(evaluateChorusBonusGoal(DEFAULT_CHORUS_PARAMS).status).toBe('adjust');
    expect(evaluateChorusBonusGoal({ ...DEFAULT_CHORUS_PARAMS, depthMs: 7 }).status).toBe('warning');
    expect(
      evaluateChorusBonusGoal({
        rateHz: 0.8,
        depthMs: 2.6,
        delayMs: 22,
        wetMix: 0.38,
      }).status,
    ).toBe('achieved');

    expect(evaluateFlangerBonusGoal(DEFAULT_FLANGER_PARAMS).status).toBe('adjust');
    expect(evaluateFlangerBonusGoal({ ...DEFAULT_FLANGER_PARAMS, feedback: 0.78 }).status).toBe('warning');
    expect(
      evaluateFlangerBonusGoal({
        rateHz: 0.3,
        depthMs: 3.5,
        feedback: 0.48,
        wetMix: 0.5,
      }).status,
    ).toBe('achieved');

    expect(evaluateNoiseGateBonusGoal(DEFAULT_NOISE_GATE_PARAMS).status).toBe('adjust');
    expect(
      evaluateNoiseGateBonusGoal({ ...DEFAULT_NOISE_GATE_PARAMS, releaseMs: 15, thresholdDb: -25 }).status,
    ).toBe('warning');
    expect(
      evaluateNoiseGateBonusGoal({
        thresholdDb: -25,
        attackMs: 5,
        holdMs: 70,
        releaseMs: 180,
        rangeDb: -28,
      }).status,
    ).toBe('achieved');

    expect(evaluateLimiterBonusGoal(DEFAULT_LIMITER_PARAMS).status).toBe('adjust');
    expect(evaluateLimiterBonusGoal({ ...DEFAULT_LIMITER_PARAMS, driveDb: 9 }).status).toBe('warning');
    expect(
      evaluateLimiterBonusGoal({
        ceilingDb: -1.2,
        driveDb: 4,
        releaseMs: 120,
      }).status,
    ).toBe('achieved');

    expect(evaluatePitchCorrectionBonusGoal(DEFAULT_PITCH_CORRECTION_PARAMS).status).toBe('adjust');
    expect(
      evaluatePitchCorrectionBonusGoal({ ...DEFAULT_PITCH_CORRECTION_PARAMS, mode: 'hard' }).status,
    ).toBe('warning');
    expect(
      evaluatePitchCorrectionBonusGoal({
        key: 'C',
        scale: 'major',
        mode: 'natural',
        retuneSpeedMs: 70,
        formantShift: 0.75,
      }).status,
    ).toBe('adjust');
    expect(
      evaluatePitchCorrectionBonusGoal({
        key: 'C',
        scale: 'major',
        mode: 'natural',
        retuneSpeedMs: 70,
        formantShift: 1.15,
      }).status,
    ).toBe('adjust');
    expect(
      evaluatePitchCorrectionBonusGoal({
        key: 'C',
        scale: 'major',
        mode: 'natural',
        retuneSpeedMs: 70,
        formantShift: 1.0,
      }).status,
    ).toBe('achieved');
  });
});
