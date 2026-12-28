export interface AudioParamLike {
  value: number;
  setValueAtTime(value: number, startTime: number): unknown;
  linearRampToValueAtTime(value: number, endTime: number): unknown;
  exponentialRampToValueAtTime(value: number, endTime: number): unknown;
  setTargetAtTime(target: number, startTime: number, timeConstant: number): unknown;
  cancelScheduledValues(cancelTime: number): unknown;
}

export interface AudioNodeLike {
  connect(destinationNode: AudioNodeLike, output?: number, input?: number): unknown;
  connect(destinationParam: AudioParamLike, output?: number): unknown;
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

export interface BiquadFilterNodeLike extends AudioNodeLike {
  type: BiquadFilterType;
  readonly frequency: AudioParamLike;
  readonly Q: AudioParamLike;
  readonly gain: AudioParamLike;
  getFrequencyResponse(
    frequencyHz: Float32Array<ArrayBuffer>,
    magResponse: Float32Array<ArrayBuffer>,
    phaseResponse: Float32Array<ArrayBuffer>,
  ): void;
}

export interface DynamicsCompressorNodeLike extends AudioNodeLike {
  readonly threshold: AudioParamLike;
  readonly knee: AudioParamLike;
  readonly ratio: AudioParamLike;
  readonly attack: AudioParamLike;
  readonly release: AudioParamLike;
  readonly reduction: number;
}

export interface DelayNodeLike extends AudioNodeLike {
  readonly delayTime: AudioParamLike;
}

export interface AudioBufferLike {
  readonly sampleRate: number;
  readonly length: number;
  readonly duration: number;
  readonly numberOfChannels: number;
  getChannelData(channel: number): Float32Array<ArrayBuffer>;
}

export interface AudioBufferSourceNodeLike extends AudioNodeLike {
  buffer: AudioBufferLike | null;
  loop: boolean;
  loopStart: number;
  loopEnd: number;
  readonly playbackRate: AudioParamLike;
  start(when?: number, offset?: number, duration?: number): void;
  stop(when?: number): void;
}

export interface ConvolverNodeLike extends AudioNodeLike {
  buffer: AudioBufferLike | null;
  normalize: boolean;
}

export interface StereoPannerNodeLike extends AudioNodeLike {
  readonly pan: AudioParamLike;
}

export type ChannelSplitterNodeLike = AudioNodeLike;
export type ChannelMergerNodeLike = AudioNodeLike;

export interface AudioContextLike {
  readonly state: AudioContextState;
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly destination: AudioNodeLike;
  resume(): Promise<void>;
  createOscillator(): OscillatorNodeLike;
  createGain(): GainNodeLike;
  createAnalyser(): AnalyserNodeLike;
  createWaveShaper(): WaveShaperNodeLike;
  createBiquadFilter(): BiquadFilterNodeLike;
  createDynamicsCompressor(): DynamicsCompressorNodeLike;
  createDelay(maxDelayTime?: number): DelayNodeLike;
  createConvolver(): ConvolverNodeLike;
  createStereoPanner(): StereoPannerNodeLike;
  createChannelSplitter(numberOfOutputs?: number): ChannelSplitterNodeLike;
  createChannelMerger(numberOfInputs?: number): ChannelMergerNodeLike;
  createBuffer(numberOfChannels: number, length: number, sampleRate: number): AudioBufferLike;
  createBufferSource(): AudioBufferSourceNodeLike;
  decodeAudioData(audioData: ArrayBuffer): Promise<AudioBufferLike>;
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
