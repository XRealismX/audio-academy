export interface AudioParamLike {
  value: number;
  setValueAtTime(value: number, startTime: number): unknown;
}

export interface AudioNodeLike {
  connect(destinationNode: AudioNodeLike): unknown;
  disconnect(): void;
}

export interface OscillatorNodeLike extends AudioNodeLike {
  type: OscillatorType;
  readonly frequency: AudioParamLike;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface GainNodeLike extends AudioNodeLike {
  readonly gain: AudioParamLike;
}

export interface AnalyserNodeLike extends AudioNodeLike {
  fftSize: number;
  getFloatTimeDomainData(array: Float32Array<ArrayBuffer>): void;
}

export interface WaveShaperNodeLike extends AudioNodeLike {
  curve: Float32Array<ArrayBuffer> | null;
}

export interface AudioContextLike {
  readonly state: AudioContextState;
  readonly currentTime: number;
  readonly destination: AudioNodeLike;
  resume(): Promise<void>;
  createOscillator(): OscillatorNodeLike;
  createGain(): GainNodeLike;
  createAnalyser(): AnalyserNodeLike;
  createWaveShaper(): WaveShaperNodeLike;
}

export interface AudioService {
  acquireContext(): Promise<AudioContextLike>;
}

function defaultCreateContext(): AudioContextLike {
  const AudioContextCtor = globalThis.AudioContext;
  if (!AudioContextCtor) {
    throw new Error('Web Audio API is not available in this environment.');
  }
  return new AudioContextCtor();
}

export function createSharedAudioService(
  createContext: () => AudioContextLike = defaultCreateContext,
): AudioService {
  let context: AudioContextLike | null = null;

  return {
    async acquireContext(): Promise<AudioContextLike> {
      if (!context) {
        context = createContext();
      }
      if (context.state === 'suspended') {
        await context.resume();
      }
      return context;
    },
  };
}

export const sharedAudioService: AudioService = createSharedAudioService();
