import { describe, expect, it } from 'vitest';
import {
  computePeakLevel,
  createHardClipCurve,
  dbToLinear,
  formatDb,
  linearToDb,
} from './levels';

describe('audio levels helpers', () => {
  it('converts decibels to linear amplitude', () => {
    expect(dbToLinear(0)).toBeCloseTo(1, 5);
    expect(dbToLinear(-6)).toBeCloseTo(0.50119, 4);
    expect(dbToLinear(-20)).toBeCloseTo(0.1, 5);
    expect(dbToLinear(6)).toBeCloseTo(1.99526, 4);
    expect(dbToLinear(-60)).toBe(0);
    expect(dbToLinear(-100)).toBe(0);
  });

  it('converts linear amplitude to decibels', () => {
    expect(linearToDb(1)).toBeCloseTo(0, 5);
    expect(linearToDb(0.5)).toBeCloseTo(-6.0206, 3);
    expect(linearToDb(0.1)).toBeCloseTo(-20, 4);
    expect(linearToDb(0)).toBe(-Infinity);
    expect(linearToDb(-0.5)).toBe(-Infinity);
  });

  it('formats decibel values cleanly without -0.0 dB', () => {
    expect(formatDb(0)).toBe('0.0 dB');
    expect(formatDb(-0.01)).toBe('0.0 dB');
    expect(formatDb(-6)).toBe('-6.0 dB');
    expect(formatDb(6)).toBe('+6.0 dB');
    expect(formatDb(-60)).toBe('-∞ dB');
    expect(formatDb(-Infinity)).toBe('-∞ dB');
  });

  it('creates a symmetric hard-clipping WaveShaper curve clamped to [-1, 1]', () => {
    const curve = createHardClipCurve();
    expect(curve.length).toBeGreaterThanOrEqual(257);
    expect(curve[0]).toBe(-1);
    expect(curve[curve.length - 1]).toBe(1);
    expect(curve[Math.floor(curve.length / 2)]).toBeCloseTo(0, 3);
  });

  it('computes peak linear level, dBFS, and clipping flag from sample buffers', () => {
    const makeBuf = (values: readonly number[]) => {
      const buf = new Float32Array(new ArrayBuffer(values.length * Float32Array.BYTES_PER_ELEMENT));
      buf.set(values);
      return buf;
    };

    const silent = computePeakLevel(makeBuf([0, 0, 0]));
    expect(silent).toEqual({ peakLinear: 0, peakDb: -Infinity, clipped: false });

    const nominal = computePeakLevel(makeBuf([0, 0.25, -0.2]));
    expect(nominal.peakLinear).toBeCloseTo(0.25, 5);
    expect(nominal.peakDb).toBeCloseTo(-12.0412, 3);
    expect(nominal.clipped).toBe(false);

    const hot = computePeakLevel(makeBuf([0.5, -1, 0.8]));
    expect(hot.peakLinear).toBe(1);
    expect(hot.peakDb).toBeCloseTo(0, 5);
    expect(hot.clipped).toBe(true);
  });
});
