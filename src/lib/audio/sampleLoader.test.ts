import { describe, expect, it, vi } from 'vitest';
import {
  AUDIO_SOURCE_CATALOG,
  createLoopingSampleSource,
  createSampleLoader,
} from './sampleLoader';
import { createFakeAudioRig } from './testAudioFake';

function createOkResponse(bytes: Uint8Array, contentType = 'audio/ogg'): Response {
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: { 'content-type': contentType },
  });
}

describe('sampleLoader', () => {
  it('catalogs all 9 real-world Audio Effects source slots', () => {
    expect(AUDIO_SOURCE_CATALOG).toHaveLength(9);
    const ids = new Set(AUDIO_SOURCE_CATALOG.map((item) => item.id));
    expect(ids.size).toBe(9);
    const groove = AUDIO_SOURCE_CATALOG.find((item) => item.id === 'rhythmic-groove');
    expect(groove?.bpm).toBe(120);
  });

  it('fetches and decodes bundled sample clips once per AudioContext and caches results', async () => {
    const rigA = createFakeAudioRig();
    const rigB = createFakeAudioRig();
    const fetchFn = vi.fn<typeof fetch>(async () =>
      createOkResponse(new Uint8Array([79, 103, 103, 83])),
    );

    const loader = createSampleLoader({ fetchFn, basePath: '/audio/samples' });

    const first = await loader.load(rigA.context, 'dry-vocal');
    const second = await loader.load(rigA.context, 'dry-vocal');
    expect(first.origin).toBe('sample');
    expect(second).toBe(first);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn).toHaveBeenCalledWith('/audio/samples/dry-vocal.ogg');
    expect(rigA.decodeAudioData).toHaveBeenCalledTimes(1);

    // Distinct AudioContext decodes into its own context cache
    const third = await loader.load(rigB.context, 'dry-vocal');
    expect(third.origin).toBe('sample');
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(rigB.decodeAudioData).toHaveBeenCalledTimes(1);
  });

  it('falls back cleanly to synthesized procedural buffers on 404, network error, SPA HTML, empty body, or decode failure', async () => {
    const rig = createFakeAudioRig({
      decodeAudioData: async () => {
        throw new Error('decode failed');
      },
    });

    const cases: Array<() => Promise<Response>> = [
      async () => new Response('missing', { status: 404 }),
      async () => {
        throw new Error('offline');
      },
      async () => createOkResponse(new Uint8Array([60, 104, 116]), 'text/html; charset=utf-8'),
      async () => createOkResponse(new Uint8Array([]), 'audio/ogg'),
      async () => createOkResponse(new Uint8Array([1, 2, 3, 4]), 'audio/ogg'),
    ];

    for (const impl of cases) {
      const loader = createSampleLoader({ fetchFn: vi.fn<typeof fetch>(impl) });
      const loaded = await loader.load(rig.context, 'drum-fill');
      expect(loaded.origin).toBe('synthesized');
      expect(loaded.buffer.length).toBeGreaterThan(0);
    }
  });

  it('creates a looping AudioBufferSourceNode wired with the loaded sample buffer', async () => {
    const rig = createFakeAudioRig();
    const fetchFn = vi.fn<typeof fetch>(async () => createOkResponse(new Uint8Array([1, 2, 3, 4])));
    const loader = createSampleLoader({ fetchFn });

    const source = await createLoopingSampleSource(rig.context, 'mono-guitar', loader);
    expect(source.origin).toBe('sample');
    expect(source.sourceNode.loop).toBe(true);
    expect(source.sourceNode.buffer).not.toBeNull();

    source.start();
    expect(rig.bufferSources[0].start).toHaveBeenCalledTimes(1);
    source.stop();
    expect(rig.bufferSources[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.bufferSources[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
