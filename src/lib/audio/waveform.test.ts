import { describe, expect, it } from 'vitest';
import { findRisingZeroCrossing } from './waveform';

function toSamples(values: readonly number[]): Float32Array<ArrayBuffer> {
  const buffer = new Float32Array(new ArrayBuffer(values.length * Float32Array.BYTES_PER_ELEMENT));
  buffer.set(values);
  return buffer;
}

describe('findRisingZeroCrossing', () => {
  it('returns the index of the first negative-to-non-negative transition in the first half', () => {
    const samples = toSamples([0.5, 0.2, -0.1, -0.4, 0, 0.4, 0.8, 0.3, -0.2, 0.2]);
    expect(findRisingZeroCrossing(samples)).toBe(4);
  });

  it('returns 0 when no rising zero-crossing exists in the first half', () => {
    const samples = toSamples([0.1, 0.2, 0.3, 0.4, -0.5, 0.5, 0.2, 0.1]);
    expect(findRisingZeroCrossing(samples)).toBe(0);
  });
});
