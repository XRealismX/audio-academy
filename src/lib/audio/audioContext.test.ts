import { describe, expect, it, vi } from 'vitest';
import { createSharedAudioService, type AudioContextLike } from './audioContext';
import { createFakeAudioRig } from './testAudioFake';

function makeMinimalContext(state: AudioContextState = 'running'): {
  ctx: AudioContextLike;
  resume: ReturnType<typeof vi.fn<() => Promise<void>>>;
} {
  let currentState = state;
  const resume = vi.fn(async () => {
    currentState = 'running';
  });

  const ctx = {
    get state() {
      return currentState;
    },
    currentTime: 0,
    destination: {} as AudioDestinationNode,
    resume,
    createOscillator: vi.fn(),
    createGain: vi.fn(),
    createAnalyser: vi.fn(),
    createWaveShaper: vi.fn(),
  } as unknown as AudioContextLike;

  return { ctx, resume };
}

describe('createSharedAudioService', () => {
  it('does not create an AudioContext before a user gesture calls acquireContext', () => {
    const createContext = vi.fn(() => makeMinimalContext().ctx);
    createSharedAudioService(createContext);

    expect(createContext).not.toHaveBeenCalled();
  });

  it('reuses the same AudioContext instance across repeated acquireContext calls', async () => {
    const { ctx } = makeMinimalContext('running');
    const createContext = vi.fn(() => ctx);
    const service = createSharedAudioService(createContext);

    const first = await service.acquireContext();
    const second = await service.acquireContext();

    expect(first).toBe(ctx);
    expect(second).toBe(ctx);
    expect(createContext).toHaveBeenCalledTimes(1);
  });

  it('resumes a suspended AudioContext and skips resume when already running', async () => {
    const suspended = makeMinimalContext('suspended');
    const suspendedService = createSharedAudioService(() => suspended.ctx);

    await suspendedService.acquireContext();
    expect(suspended.resume).toHaveBeenCalledTimes(1);

    await suspendedService.acquireContext();
    expect(suspended.resume).toHaveBeenCalledTimes(1);

    const running = makeMinimalContext('running');
    const runningService = createSharedAudioService(() => running.ctx);

    await runningService.acquireContext();
    expect(running.resume).not.toHaveBeenCalled();
  });
});

describe('extended AudioContextLike and FakeAudioRig', () => {
  it('supports extended Web Audio nodes, sampleRate, AudioParam ramps, and AudioParam connect', async () => {
    const rig = createFakeAudioRig({ currentTime: 2.0 });
    const ctx = await rig.audioService.acquireContext();

    expect(ctx.sampleRate).toBe(44100);

    const filter = ctx.createBiquadFilter();
    filter.type = 'peaking';
    filter.frequency.setValueAtTime(1000, ctx.currentTime);
    filter.gain.linearRampToValueAtTime(6, ctx.currentTime + 0.1);
    filter.Q.setTargetAtTime(2, ctx.currentTime, 0.05);
    filter.Q.exponentialRampToValueAtTime(4, ctx.currentTime + 0.2);
    filter.Q.cancelScheduledValues(ctx.currentTime + 0.5);

    const freqs = new Float32Array([250, 1000, 4000]);
    const mags = new Float32Array(3);
    const phases = new Float32Array(3);
    filter.getFrequencyResponse(freqs, mags, phases);
    expect(mags[1]).toBeGreaterThan(1.5);
    expect(mags[1]).toBeGreaterThan(mags[0]);
    expect(rig.biquadFilters).toHaveLength(1);

    const compressor = ctx.createDynamicsCompressor();
    expect(typeof compressor.reduction).toBe('number');
    expect(rig.compressors).toHaveLength(1);

    const delay = ctx.createDelay(2);
    const lfo = ctx.createOscillator();
    lfo.connect(delay.delayTime);
    expect(rig.delays).toHaveLength(1);
    expect(rig.oscillators[0].paramConnections).toContain(delay.delayTime);

    const convolver = ctx.createConvolver();
    const panner = ctx.createStereoPanner();
    const splitter = ctx.createChannelSplitter(2);
    const merger = ctx.createChannelMerger(2);
    const buffer = ctx.createBuffer(2, 128, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    convolver.buffer = buffer;

    source.connect(panner);
    panner.connect(splitter);
    splitter.connect(merger, 0, 0);
    merger.connect(convolver);

    expect(rig.convolvers).toHaveLength(1);
    expect(rig.stereoPanners).toHaveLength(1);
    expect(rig.splitters).toHaveLength(1);
    expect(rig.mergers).toHaveLength(1);
    expect(rig.buffers).toHaveLength(1);
    expect(rig.bufferSources).toHaveLength(1);
  });
});
