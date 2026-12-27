export const MIN_DB = -60;
export const MAX_DB = 0;

export function dbToLinear(db: number): number {
  if (!Number.isFinite(db) || db <= MIN_DB) {
    return 0;
  }
  return Math.pow(10, db / 20);
}

export function linearToDb(linear: number): number {
  if (!Number.isFinite(linear) || linear <= 0) {
    return -Infinity;
  }
  return 20 * Math.log10(linear);
}

export function formatDb(db: number, unit: 'dB' | 'dBFS' = 'dB'): string {
  if (!Number.isFinite(db) || db <= MIN_DB) {
    return `-∞ ${unit}`;
  }
  const rounded = Math.round(db * 10) / 10;
  if (rounded === 0) {
    return `0.0 ${unit}`;
  }
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(1)} ${unit}`;
}

export function createHardClipCurve(samples = 1025): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.max(-1, Math.min(1, x));
  }
  return curve;
}
