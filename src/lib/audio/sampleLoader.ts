import type { AudioBufferLike, AudioBufferSourceNodeLike, AudioContextLike } from './audioContext';
import {
  createProceduralBuffer,
  RHYTHMIC_GROOVE_BPM,
  type ProceduralSourceKind,
} from './proceduralSources';

export type SampleSourceOrigin = 'sample' | 'synthesized';

export interface AudioSourceDescriptor {
  readonly id: ProceduralSourceKind;
  readonly label: string;
  readonly description: string;
  readonly sampleUrl: string;
  readonly bpm?: number;
}

export const AUDIO_SOURCE_CATALOG: readonly AudioSourceDescriptor[] = [
  {
    id: 'bass-vocal-mix',
    label: 'Bass + Vocal Mix',
    description: 'Low-end bass and vocal overlap for EQ separation.',
    sampleUrl: '/audio/samples/bass-vocal-mix.ogg',
  },
  {
    id: 'dynamic-vocal',
    label: 'Dynamic Vocal',
    description: 'Quiet-to-loud vocal phrase for compression control.',
    sampleUrl: '/audio/samples/dynamic-vocal.ogg',
  },
  {
    id: 'dry-vocal',
    label: 'Dry Vocal',
    description: 'Unprocessed dry vocal phrase for reverb placement.',
    sampleUrl: '/audio/samples/dry-vocal.ogg',
  },
  {
    id: 'rhythmic-groove',
    label: 'Rhythmic Groove (120 BPM)',
    description: 'Syncopated chord groove at 120 BPM for tempo-synced delay.',
    sampleUrl: '/audio/samples/rhythmic-groove.ogg',
    bpm: RHYTHMIC_GROOVE_BPM,
  },
  {
    id: 'mono-guitar',
    label: 'Mono Electric Guitar',
    description: 'Clean mono guitar phrase for stereo chorus widening.',
    sampleUrl: '/audio/samples/mono-guitar.ogg',
  },
  {
    id: 'thin-synth-bass',
    label: 'Synth Bass',
    description: 'Thin synth bass phrase for harmonic saturation.',
    sampleUrl: '/audio/samples/thin-synth-bass.ogg',
  },
  {
    id: 'drum-fill',
    label: 'Drum Fill',
    description: 'Punchy drum fill for sweeping flanger resonance.',
    sampleUrl: '/audio/samples/drum-fill.ogg',
  },
  {
    id: 'noisy-guitar',
    label: 'Noisy Guitar (Hum)',
    description: 'Electric guitar chords with audible hum between phrases.',
    sampleUrl: '/audio/samples/noisy-guitar.ogg',
  },
  {
    id: 'master-mix',
    label: 'Master Mini-Mix',
    description: 'Dynamic full mix with transient peaks for brick-wall limiting.',
    sampleUrl: '/audio/samples/master-mix.ogg',
  },
];

export interface LoadedAudioSample {
  readonly buffer: AudioBufferLike;
  readonly origin: SampleSourceOrigin;
}

export interface SampleLoader {
  load(ctx: AudioContextLike, kind: ProceduralSourceKind): Promise<LoadedAudioSample>;
}

export interface CreateSampleLoaderOptions {
  readonly fetchFn?: typeof fetch;
  readonly basePath?: string;
}

export function createSampleLoader(options: CreateSampleLoaderOptions = {}): SampleLoader {
  const basePath = (options.basePath ?? '/audio/samples').replace(/\/+$/, '');
  const fetchImpl = options.fetchFn ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch : undefined);
  const cacheByContext = new WeakMap<
    AudioContextLike,
    Map<ProceduralSourceKind, Promise<LoadedAudioSample>>
  >();

  async function loadUncached(
    ctx: AudioContextLike,
    kind: ProceduralSourceKind,
  ): Promise<LoadedAudioSample> {
    const fallback = (): LoadedAudioSample => ({
      buffer: createProceduralBuffer(ctx, kind),
      origin: 'synthesized',
    });

    if (!fetchImpl) {
      return fallback();
    }

    try {
      const response = await fetchImpl(`${basePath}/${kind}.ogg`);
      if (!response.ok) {
        return fallback();
      }

      const contentType = (response.headers?.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        // Vite/Tauri SPA fallback serves index.html for missing static assets
        return fallback();
      }

      const audioData = await response.arrayBuffer();
      if (audioData.byteLength === 0) {
        return fallback();
      }

      const decoded = await ctx.decodeAudioData(audioData);
      return { buffer: decoded, origin: 'sample' };
    } catch {
      return fallback();
    }
  }

  return {
    load(ctx: AudioContextLike, kind: ProceduralSourceKind): Promise<LoadedAudioSample> {
      let contextCache = cacheByContext.get(ctx);
      if (!contextCache) {
        contextCache = new Map();
        cacheByContext.set(ctx, contextCache);
      }
      const existing = contextCache.get(kind);
      if (existing) {
        return existing;
      }
      const pending = loadUncached(ctx, kind);
      contextCache.set(kind, pending);
      return pending;
    },
  };
}

export const sharedSampleLoader: SampleLoader = createSampleLoader();

export interface LoopingSampleSource {
  readonly sourceNode: AudioBufferSourceNodeLike;
  readonly origin: SampleSourceOrigin;
  start(): void;
  stop(): void;
}

export async function createLoopingSampleSource(
  ctx: AudioContextLike,
  kind: ProceduralSourceKind,
  loader: SampleLoader = sharedSampleLoader,
): Promise<LoopingSampleSource> {
  const loaded = await loader.load(ctx, kind);
  const sourceNode = ctx.createBufferSource();
  sourceNode.buffer = loaded.buffer;
  sourceNode.loop = true;

  let started = false;
  let stopped = false;

  return {
    sourceNode,
    origin: loaded.origin,
    start() {
      if (started || stopped) return;
      started = true;
      sourceNode.start(ctx.currentTime);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      if (started) {
        try {
          sourceNode.stop();
        } catch {
          // Ignore duplicate stop calls on ended sources
        }
      }
      sourceNode.disconnect();
    },
  };
}
