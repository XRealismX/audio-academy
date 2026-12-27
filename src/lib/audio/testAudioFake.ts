import { vi } from 'vitest';
import {
  createSharedAudioService,
  type AnalyserNodeLike,
  type AudioContextLike,
  type AudioNodeLike,
  type AudioParamLike,
  type AudioService,
  type GainNodeLike,
  type OscillatorNodeLike,
  type WaveShaperNodeLike,
} from './audioContext';

function createParamFake(initialValue: number): AudioParamLike & {
  setValueAtTime: ReturnType<typeof vi.fn<(value: number, startTime: number) => void>>;
} {
  let value = initialValue;
  const setValueAtTime = vi.fn((next: number) => {
    value = next;
  });
  return {
    get value() {
      return value;
    },
    set value(next: number) {
      value = next;
    },
    setValueAtTime,
  };
}

export interface FakeAudioRig {
  readonly audioService: AudioService;
  readonly createContext: ReturnType<typeof vi.fn<() => AudioContextLike>>;
  readonly context: AudioContextLike;
  readonly oscillators: Array<
    OscillatorNodeLike & {
      readonly connections: AudioNodeLike[];
      readonly start: ReturnType<typeof vi.fn<() => void>>;
      readonly stop: ReturnType<typeof vi.fn<() => void>>;
      readonly disconnect: ReturnType<typeof vi.fn<() => void>>;
    }
  >;
  readonly gains: Array<
    GainNodeLike & {
      readonly gain: AudioParamLike & {
        readonly setValueAtTime: ReturnType<typeof vi.fn<(value: number, startTime: number) => void>>;
      };
      readonly connections: AudioNodeLike[];
      readonly disconnect: ReturnType<typeof vi.fn<() => void>>;
    }
  >;
  readonly analysers: Array<
    AnalyserNodeLike & {
      readonly connections: AudioNodeLike[];
      readonly disconnect: ReturnType<typeof vi.fn<() => void>>;
    }
  >;
  readonly waveShapers: Array<
    WaveShaperNodeLike & {
      readonly connections: AudioNodeLike[];
      readonly disconnect: ReturnType<typeof vi.fn<() => void>>;
    }
  >;
  setTimeDomainWave(samples: readonly number[]): void;
}

export function createFakeAudioRig(options?: {
  initialState?: AudioContextState;
  currentTime?: number;
}): FakeAudioRig {
  let state: AudioContextState = options?.initialState ?? 'suspended';
  const currentTime = options?.currentTime ?? 1.25;
  let waveformSource: readonly number[] = [];

  const destination: AudioNodeLike = {
    connect: vi.fn(),
    disconnect: vi.fn(),
  };

  function createConnectionTracker() {
    const connections: AudioNodeLike[] = [];
    return {
      connections,
      connect: vi.fn((dest: AudioNodeLike) => {
        connections.push(dest);
        return dest;
      }),
      disconnect: vi.fn(),
    };
  }

  const oscillators: FakeAudioRig['oscillators'] = [];
  const gains: FakeAudioRig['gains'] = [];
  const analysers: FakeAudioRig['analysers'] = [];
  const waveShapers: FakeAudioRig['waveShapers'] = [];

  const context: AudioContextLike = {
    get state() {
      return state;
    },
    currentTime,
    destination,
    resume: vi.fn(async () => {
      state = 'running';
    }),
    createOscillator() {
      const node = {
        type: 'sine' as OscillatorType,
        frequency: createParamFake(440),
        ...createConnectionTracker(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(node);
      return node;
    },
    createGain() {
      const node = {
        gain: createParamFake(1),
        ...createConnectionTracker(),
      };
      gains.push(node);
      return node;
    },
    createAnalyser() {
      const node = {
        fftSize: 2048,
        ...createConnectionTracker(),
        getFloatTimeDomainData(target: Float32Array<ArrayBuffer>) {
          for (let i = 0; i < target.length; i++) {
            target[i] = waveformSource.length > 0 ? waveformSource[i % waveformSource.length] : 0;
          }
        },
      };
      analysers.push(node);
      return node;
    },
    createWaveShaper() {
      const node = {
        curve: null as Float32Array<ArrayBuffer> | null,
        ...createConnectionTracker(),
      };
      waveShapers.push(node);
      return node;
    },
  };

  const createContext = vi.fn(() => context);
  const audioService = createSharedAudioService(createContext);

  return {
    audioService,
    createContext,
    context,
    oscillators,
    gains,
    analysers,
    waveShapers,
    setTimeDomainWave(samples: readonly number[]) {
      waveformSource = samples;
    },
  };
}
