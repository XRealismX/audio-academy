export const MIN_DB = -60;
export const MAX_DB = 0;

const CLIP_THRESHOLD = 0.99;

export interface PeakLevel {
  readonly peakLinear: number;
  readonly peakDb: number;
  readonly clipped: boolean;
}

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

export function formatDb(db: number): string {
  if (!Number.isFinite(db) || db <= MIN_DB) {
    return '-∞ dB';
  }
  const rounded = Math.round(db * 10) / 10;
  if (rounded === 0) {
    return '0.0 dB';
  }
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(1)} dB`;
}

export function createHardClipCurve(samples = 1025): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.max(-1, Math.min(1, x));
  }
  return curve;
}

export function computePeakLevel(samples: Float32Array<ArrayBuffer>): PeakLevel {
  let peakLinear = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peakLinear) {
      peakLinear = abs;
    }
  }
  return {
    peakLinear,
    peakDb: linearToDb(peakLinear),
    clipped: peakLinear >= CLIP_THRESHOLD,
  };
}
