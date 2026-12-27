import type {
  AnalyserNodeLike,
  AudioContextLike,
  AudioService,
  GainNodeLike,
  OscillatorNodeLike,
} from './audioContext';

export const MIN_FREQUENCY_HZ = 110;
export const MAX_FREQUENCY_HZ = 1760;
export const DEFAULT_FREQUENCY_HZ = 440;

const SAFE_GAIN = 0.25;
const ANALYSER_FFT_SIZE = 2048;

export interface OscillatorController {
  start(): Promise<void>;
  stop(): void;
  dispose(): void;
  setFrequency(frequencyHz: number): void;
  getFrequency(): number;
  isPlaying(): boolean;
  getWaveformSamples(): Float32Array<ArrayBuffer>;
}

function clampFrequency(frequencyHz: number): number {
  if (!Number.isFinite(frequencyHz)) {
    return DEFAULT_FREQUENCY_HZ;
  }
  return Math.min(MAX_FREQUENCY_HZ, Math.max(MIN_FREQUENCY_HZ, Math.round(frequencyHz)));
}

export function findTriggerIndex(samples: Float32Array<ArrayBuffer>): number {
  const searchLimit = Math.floor(samples.length / 2);
  for (let i = 1; i < searchLimit; i++) {
    if (samples[i - 1] < 0 && samples[i] >= 0) {
      return i;
    }
  }
  return 0;
}

export function createOscillatorController(
  audioService: AudioService,
  initialFrequencyHz = DEFAULT_FREQUENCY_HZ,
): OscillatorController {
  let frequencyHz = clampFrequency(initialFrequencyHz);
  let playing = false;
  let context: AudioContextLike | null = null;
  let oscillator: OscillatorNodeLike | null = null;
  let gain: GainNodeLike | null = null;
  let analyser: AnalyserNodeLike | null = null;
  let waveformBuffer: Float32Array<ArrayBuffer> = new Float32Array(
    new ArrayBuffer(ANALYSER_FFT_SIZE * Float32Array.BYTES_PER_ELEMENT),
  );

  function stop(): void {
    if (!playing && !oscillator && !gain && !analyser) {
      return;
    }

    if (oscillator) {
      try {
        oscillator.stop();
      } catch {
        // Ignore if already stopped by the audio graph
      }
      oscillator.disconnect();
      oscillator = null;
    }

    if (gain) {
      gain.disconnect();
      gain = null;
    }

    if (analyser) {
      analyser.disconnect();
      analyser = null;
    }

    playing = false;
    waveformBuffer.fill(0);
  }

  return {
    async start(): Promise<void> {
      if (playing) {
        return;
      }

      const ctx = await audioService.acquireContext();
      context = ctx;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequencyHz, ctx.currentTime);

      const gainNode = ctx.createGain();
      gainNode.gain.value = SAFE_GAIN;

      const analyserNode = ctx.createAnalyser();
      analyserNode.fftSize = ANALYSER_FFT_SIZE;

      osc.connect(gainNode);
      gainNode.connect(analyserNode);
      analyserNode.connect(ctx.destination);

      oscillator = osc;
      gain = gainNode;
      analyser = analyserNode;

      if (waveformBuffer.length !== analyserNode.fftSize) {
        waveformBuffer = new Float32Array(
          new ArrayBuffer(analyserNode.fftSize * Float32Array.BYTES_PER_ELEMENT),
        );
      }

      osc.start();
      playing = true;
    },

    stop,

    dispose(): void {
      stop();
      context = null;
    },

    setFrequency(nextFrequencyHz: number): void {
      frequencyHz = clampFrequency(nextFrequencyHz);
      if (oscillator && context) {
        oscillator.frequency.setValueAtTime(frequencyHz, context.currentTime);
      }
    },

    getFrequency(): number {
      return frequencyHz;
    },

    isPlaying(): boolean {
      return playing;
    },

    getWaveformSamples(): Float32Array<ArrayBuffer> {
      if (!playing || !analyser) {
        waveformBuffer.fill(0);
        return waveformBuffer;
      }
      analyser.getFloatTimeDomainData(waveformBuffer);
      return waveformBuffer;
    },
  };
}
