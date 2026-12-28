import { vi } from 'vitest';
import {
  createSharedAudioService,
  type AnalyserNodeLike,
  type AudioBufferLike,
  type AudioBufferSourceNodeLike,
  type AudioContextLike,
  type AudioNodeLike,
  type AudioParamLike,
  type AudioService,
  type BiquadFilterNodeLike,
  type ChannelMergerNodeLike,
  type ChannelSplitterNodeLike,
  type ConvolverNodeLike,
  type DelayNodeLike,
  type DynamicsCompressorNodeLike,
  type GainNodeLike,
  type OscillatorNodeLike,
  type StereoPannerNodeLike,
  type WaveShaperNodeLike,
} from './audioContext';

export type FakeAudioParam = AudioParamLike & {
  setValueAtTime: ReturnType<typeof vi.fn<(value: number, startTime: number) => void>>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn<(value: number, endTime: number) => void>>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn<(value: number, endTime: number) => void>>;
  setTargetAtTime: ReturnType<
    typeof vi.fn<(target: number, startTime: number, timeConstant: number) => void>
  >;
  cancelScheduledValues: ReturnType<typeof vi.fn<(cancelTime: number) => void>>;
};

function createParamFake(initialValue: number): FakeAudioParam {
  let value = initialValue;
  return {
    get value() {
      return value;
    },
    set value(next: number) {
      value = next;
    },
    setValueAtTime: vi.fn((next: number) => {
      value = next;
    }),
    linearRampToValueAtTime: vi.fn((next: number) => {
      value = next;
    }),
    exponentialRampToValueAtTime: vi.fn((next: number) => {
      value = next;
    }),
    setTargetAtTime: vi.fn((target: number) => {
      value = target;
    }),
    cancelScheduledValues: vi.fn(),
  };
}

function approximateFilterMagnitude(
  type: BiquadFilterType,
  freq: number,
  centerFreq: number,
  gainDb: number,
  q: number,
): number {
  const safeFreq = Math.max(10, freq);
  const safeCenter = Math.max(10, centerFreq);
  const logRatio = Math.log2(safeFreq / safeCenter);

  if (type === 'peaking') {
    const bandwidthOct = Math.max(0.15, 1.5 / Math.max(0.2, q));
    const weight = Math.exp(-((logRatio / bandwidthOct) ** 2));
    return Math.pow(10, (gainDb * weight) / 20);
  }
  if (type === 'lowshelf') {
    const weight = 1 / (1 + Math.exp(logRatio * 3));
    return Math.pow(10, (gainDb * weight) / 20);
  }
  if (type === 'highshelf') {
    const weight = 1 / (1 + Math.exp(-logRatio * 3));
    return Math.pow(10, (gainDb * weight) / 20);
  }
  if (type === 'lowpass') {
    const ratio = safeFreq / safeCenter;
    return 1 / Math.sqrt(1 + Math.pow(ratio, 4));
  }
  if (type === 'highpass') {
    const ratio = safeCenter / safeFreq;
    return 1 / Math.sqrt(1 + Math.pow(ratio, 4));
  }
  if (type === 'bandpass') {
    const bandwidthOct = Math.max(0.15, 1.5 / Math.max(0.2, q));
    return Math.exp(-((logRatio / bandwidthOct) ** 2));
  }
  return 1;
}

interface ConnectionTracker {
  readonly connections: AudioNodeLike[];
  readonly paramConnections: AudioParamLike[];
  readonly connect: AudioNodeLike['connect'];
  readonly disconnect: ReturnType<typeof vi.fn<() => void>>;
}

function isAudioParam(target: AudioNodeLike | AudioParamLike): target is AudioParamLike {
  return 'setValueAtTime' in target;
}

function createConnectionTracker(): ConnectionTracker {
  const connections: AudioNodeLike[] = [];
  const paramConnections: AudioParamLike[] = [];
  const connect = vi.fn((dest: AudioNodeLike | AudioParamLike) => {
    if (isAudioParam(dest)) {
      paramConnections.push(dest);
      return undefined;
    }
    connections.push(dest);
    return dest;
  }) as unknown as AudioNodeLike['connect'];

  return {
    connections,
    paramConnections,
    connect,
    disconnect: vi.fn(),
  };
}

export interface FakeAudioRig {
  readonly audioService: AudioService;
  readonly createContext: ReturnType<typeof vi.fn<() => AudioContextLike>>;
  readonly context: AudioContextLike;
  readonly oscillators: Array<
    OscillatorNodeLike &
      ConnectionTracker & {
        readonly frequency: FakeAudioParam;
        readonly start: ReturnType<typeof vi.fn<() => void>>;
        readonly stop: ReturnType<typeof vi.fn<() => void>>;
      }
  >;
  readonly gains: Array<GainNodeLike & ConnectionTracker & { readonly gain: FakeAudioParam }>;
  readonly analysers: Array<AnalyserNodeLike & ConnectionTracker>;
  readonly waveShapers: Array<WaveShaperNodeLike & ConnectionTracker>;
  readonly biquadFilters: Array<
    BiquadFilterNodeLike &
      ConnectionTracker & {
        readonly frequency: FakeAudioParam;
        readonly Q: FakeAudioParam;
        readonly gain: FakeAudioParam;
      }
  >;
  readonly compressors: Array<
    DynamicsCompressorNodeLike &
      ConnectionTracker & {
        readonly threshold: FakeAudioParam;
        readonly knee: FakeAudioParam;
        readonly ratio: FakeAudioParam;
        readonly attack: FakeAudioParam;
        readonly release: FakeAudioParam;
        reduction: number;
      }
  >;
  readonly delays: Array<DelayNodeLike & ConnectionTracker & { readonly delayTime: FakeAudioParam }>;
  readonly convolvers: Array<ConvolverNodeLike & ConnectionTracker>;
  readonly stereoPanners: Array<StereoPannerNodeLike & ConnectionTracker & { readonly pan: FakeAudioParam }>;
  readonly splitters: Array<ChannelSplitterNodeLike & ConnectionTracker>;
  readonly mergers: Array<ChannelMergerNodeLike & ConnectionTracker>;
  readonly bufferSources: Array<
    AudioBufferSourceNodeLike &
      ConnectionTracker & {
        readonly playbackRate: FakeAudioParam;
        readonly start: ReturnType<typeof vi.fn<() => void>>;
        readonly stop: ReturnType<typeof vi.fn<() => void>>;
      }
  >;
  readonly buffers: AudioBufferLike[];
  readonly decodeAudioData: ReturnType<typeof vi.fn<(audioData: ArrayBuffer) => Promise<AudioBufferLike>>>;
  setTimeDomainWave(samples: readonly number[]): void;
}

export function createFakeAudioRig(options?: {
  initialState?: AudioContextState;
  currentTime?: number;
  sampleRate?: number;
  decodeAudioData?: (audioData: ArrayBuffer) => Promise<AudioBufferLike>;
}): FakeAudioRig {
  let state: AudioContextState = options?.initialState ?? 'suspended';
  const currentTime = options?.currentTime ?? 1.25;
  const sampleRate = options?.sampleRate ?? 44100;
  let waveformSource: readonly number[] = [];

  const destination: AudioNodeLike = {
    connect: vi.fn() as unknown as AudioNodeLike['connect'],
    disconnect: vi.fn(),
  };

  const oscillators: FakeAudioRig['oscillators'] = [];
  const gains: FakeAudioRig['gains'] = [];
  const analysers: FakeAudioRig['analysers'] = [];
  const waveShapers: FakeAudioRig['waveShapers'] = [];
  const biquadFilters: FakeAudioRig['biquadFilters'] = [];
  const compressors: FakeAudioRig['compressors'] = [];
  const delays: FakeAudioRig['delays'] = [];
  const convolvers: FakeAudioRig['convolvers'] = [];
  const stereoPanners: FakeAudioRig['stereoPanners'] = [];
  const splitters: FakeAudioRig['splitters'] = [];
  const mergers: FakeAudioRig['mergers'] = [];
  const bufferSources: FakeAudioRig['bufferSources'] = [];
  const buffers: FakeAudioRig['buffers'] = [];

  const decodeAudioData = vi.fn(async (audioData: ArrayBuffer) => {
    if (options?.decodeAudioData) {
      return options.decodeAudioData(audioData);
    }
    return context.createBuffer(1, 256, sampleRate);
  });

  const context: AudioContextLike = {
    get state() {
      return state;
    },
    currentTime,
    sampleRate,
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
    createBiquadFilter() {
      const node = {
        type: 'lowpass' as BiquadFilterType,
        frequency: createParamFake(350),
        Q: createParamFake(1),
        gain: createParamFake(0),
        ...createConnectionTracker(),
        getFrequencyResponse(
          frequencyHz: Float32Array<ArrayBuffer>,
          magResponse: Float32Array<ArrayBuffer>,
          phaseResponse: Float32Array<ArrayBuffer>,
        ) {
          for (let i = 0; i < frequencyHz.length; i++) {
            magResponse[i] = approximateFilterMagnitude(
              node.type,
              frequencyHz[i],
              node.frequency.value,
              node.gain.value,
              node.Q.value,
            );
            phaseResponse[i] = 0;
          }
        },
      };
      biquadFilters.push(node);
      return node;
    },
    createDynamicsCompressor() {
      const node = {
        threshold: createParamFake(-24),
        knee: createParamFake(30),
        ratio: createParamFake(12),
        attack: createParamFake(0.003),
        release: createParamFake(0.25),
        reduction: 0,
        ...createConnectionTracker(),
      };
      compressors.push(node);
      return node;
    },
    createDelay() {
      const node = {
        delayTime: createParamFake(0),
        ...createConnectionTracker(),
      };
      delays.push(node);
      return node;
    },
    createConvolver() {
      const node = {
        buffer: null as AudioBufferLike | null,
        normalize: true,
        ...createConnectionTracker(),
      };
      convolvers.push(node);
      return node;
    },
    createStereoPanner() {
      const node = {
        pan: createParamFake(0),
        ...createConnectionTracker(),
      };
      stereoPanners.push(node);
      return node;
    },
    createChannelSplitter() {
      const node = { ...createConnectionTracker() };
      splitters.push(node);
      return node;
    },
    createChannelMerger() {
      const node = { ...createConnectionTracker() };
      mergers.push(node);
      return node;
    },
    createBuffer(numberOfChannels: number, length: number, bufSampleRate: number) {
      const channels = Array.from(
        { length: numberOfChannels },
        () => new Float32Array(new ArrayBuffer(length * Float32Array.BYTES_PER_ELEMENT)),
      );
      const buffer: AudioBufferLike = {
        sampleRate: bufSampleRate,
        length,
        duration: length / bufSampleRate,
        numberOfChannels,
        getChannelData(channel: number) {
          return channels[channel];
        },
      };
      buffers.push(buffer);
      return buffer;
    },
    createBufferSource() {
      const node = {
        buffer: null as AudioBufferLike | null,
        loop: false,
        loopStart: 0,
        loopEnd: 0,
        playbackRate: createParamFake(1),
        ...createConnectionTracker(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      bufferSources.push(node);
      return node;
    },
    decodeAudioData,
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
    biquadFilters,
    compressors,
    delays,
    convolvers,
    stereoPanners,
    splitters,
    mergers,
    bufferSources,
    buffers,
    decodeAudioData,
    setTimeDomainWave(samples: readonly number[]) {
      waveformSource = samples;
    },
  };
}
