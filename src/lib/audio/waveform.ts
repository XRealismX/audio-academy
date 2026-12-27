export function findRisingZeroCrossing(samples: Float32Array<ArrayBuffer>): number {
  const searchLimit = Math.floor(samples.length / 2);
  for (let i = 1; i < searchLimit; i++) {
    if (samples[i - 1] < 0 && samples[i] >= 0) {
      return i;
    }
  }
  return 0;
}
