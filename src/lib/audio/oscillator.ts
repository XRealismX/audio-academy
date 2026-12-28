import type {
  AnalyserNodeLike,
  AudioContextLike,
  AudioService,
  GainNodeLike,
  OscillatorNodeLike,
  WaveShaperNodeLike,
} from './audioContext';
import { createHardClipCurve } from './levels';
import { audioSettingsStore, type MasterGainSource } from './settings.svelte';

export const MIN_FREQUENCY_HZ = 110;
export const MAX_FREQUENCY_HZ = 1760;
export const DEFAULT_FREQUENCY_HZ = 440;
export const DEFAULT_WAVEFORM: OscillatorType = 'sine';
export const DEFAULT_AMPLITUDE = 1;
export const MAX_CLIPPING_DRIVE = 4;

const SAFE_OUTPUT_GAIN = 0.25;
const ANALYSER_FFT_SIZE = 2048;

export interface OscillatorControllerOptions {
  readonly frequencyHz?: number;
  readonly waveform?: OscillatorType;
  readonly amplitude?: number;
  readonly clipping?: boolean;
  readonly masterGain?: MasterGainSource;
}

export interface OscillatorController {
  start(): Promise<void>;
  stop(): void;
  dispose(): void;
  setFrequency(frequencyHz: number): void;
  getFrequency(): number;
  setWaveform(waveform: OscillatorType): void;
  getWaveform(): OscillatorType;
  setAmplitude(amplitude: number): void;
  getAmplitude(): number;
  isPlaying(): boolean;
  getWaveformSamples(): Float32Array<ArrayBuffer>;
}

function clampFrequency(frequencyHz: number): number {
  if (!Number.isFinite(frequencyHz)) {
    return DEFAULT_FREQUENCY_HZ;
  }
  return Math.min(MAX_FREQUENCY_HZ, Math.max(MIN_FREQUENCY_HZ, Math.round(frequencyHz)));
}

function clampAmplitude(amplitude: number, maxAmplitude: number): number {
  if (!Number.isFinite(amplitude)) {
    return DEFAULT_AMPLITUDE;
  }
  return Math.min(maxAmplitude, Math.max(0, amplitude));
}

function allocateSampleBuffer(length: number): Float32Array<ArrayBuffer> {
  return new Float32Array(new ArrayBuffer(length * Float32Array.BYTES_PER_ELEMENT));
}

export function createOscillatorController(
  audioService: AudioService,
  options: OscillatorControllerOptions = {},
): OscillatorController {
  const clipping = options.clipping === true;
  const maxAmplitude = clipping ? MAX_CLIPPING_DRIVE : 1;
  const masterGain = options.masterGain ?? audioSettingsStore;

  let frequencyHz = clampFrequency(options.frequencyHz ?? DEFAULT_FREQUENCY_HZ);
  let waveform: OscillatorType = options.waveform ?? DEFAULT_WAVEFORM;
  let amplitude = clampAmplitude(options.amplitude ?? DEFAULT_AMPLITUDE, maxAmplitude);
  let playing = false;
  let starting = false;
  let generation = 0;
  let context: AudioContextLike | null = null;
  let oscillator: OscillatorNodeLike | null = null;
  let amplitudeGain: GainNodeLike | null = null;
  let waveShaper: WaveShaperNodeLike | null = null;
  let outputGain: GainNodeLike | null = null;
  let analyser: AnalyserNodeLike | null = null;
  let unsubscribeMasterGain: (() => void) | null = null;
  let waveformBuffer = allocateSampleBuffer(ANALYSER_FFT_SIZE);

  function stop(): void {
    generation += 1;
    starting = false;

    if (unsubscribeMasterGain) {
      unsubscribeMasterGain();
      unsubscribeMasterGain = null;
    }

    if (!playing && !oscillator && !amplitudeGain && !waveShaper && !outputGain && !analyser) {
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

    if (amplitudeGain) {
      amplitudeGain.disconnect();
      amplitudeGain = null;
    }

    if (waveShaper) {
      waveShaper.disconnect();
      waveShaper = null;
    }

    if (analyser) {
      analyser.disconnect();
      analyser = null;
    }

    if (outputGain) {
      outputGain.disconnect();
      outputGain = null;
    }

    playing = false;
    waveformBuffer.fill(0);
  }

  return {
    async start(): Promise<void> {
      if (playing || starting) {
        return;
      }

      starting = true;
      const startGeneration = generation;

      try {
        const ctx = await audioService.acquireContext();
        if (startGeneration !== generation) {
          return;
        }

        context = ctx;

        const osc = ctx.createOscillator();
        osc.type = waveform;
        osc.frequency.setValueAtTime(frequencyHz, ctx.currentTime);

        const ampNode = ctx.createGain();
        ampNode.gain.value = amplitude;
        ampNode.gain.setValueAtTime(amplitude, ctx.currentTime);

        const analyserNode = ctx.createAnalyser();
        analyserNode.fftSize = ANALYSER_FFT_SIZE;

        const applyOutputGain = (node: GainNodeLike, multiplier: number) => {
          const scaled = SAFE_OUTPUT_GAIN * multiplier;
          node.gain.value = scaled;
          node.gain.setValueAtTime(scaled, ctx.currentTime);
        };

        const outNode = ctx.createGain();
        applyOutputGain(outNode, masterGain.getMultiplier());

        unsubscribeMasterGain = masterGain.subscribe((multiplier) => {
          if (outputGain && context) {
            applyOutputGain(outputGain, multiplier);
          }
        });

        // Tap analyser after amplitudeGain/waveShaper so amplitude and clipping show visibly
        // while SAFE_OUTPUT_GAIN * masterGain keeps speaker output comfortable.
        osc.connect(ampNode);

        if (clipping) {
          const shaperNode = ctx.createWaveShaper();
          shaperNode.curve = createHardClipCurve();
          ampNode.connect(shaperNode);
          shaperNode.connect(analyserNode);
          waveShaper = shaperNode;
        } else {
          ampNode.connect(analyserNode);
        }

        analyserNode.connect(outNode);
        outNode.connect(ctx.destination);

        oscillator = osc;
        amplitudeGain = ampNode;
        analyser = analyserNode;
        outputGain = outNode;

        if (waveformBuffer.length !== analyserNode.fftSize) {
          waveformBuffer = allocateSampleBuffer(analyserNode.fftSize);
        }

        osc.start();
        playing = true;
      } catch (err) {
        stop();
        throw err;
      } finally {
        if (startGeneration === generation) {
          starting = false;
        }
      }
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

    setWaveform(nextWaveform: OscillatorType): void {
      waveform = nextWaveform;
      if (oscillator) {
        oscillator.type = nextWaveform;
      }
    },

    getWaveform(): OscillatorType {
      return waveform;
    },

    setAmplitude(nextAmplitude: number): void {
      amplitude = clampAmplitude(nextAmplitude, maxAmplitude);
      if (amplitudeGain && context) {
        amplitudeGain.gain.setValueAtTime(amplitude, context.currentTime);
      }
    },

    getAmplitude(): number {
      return amplitude;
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
