import { describe, expect, it, vi } from 'vitest';
import { createSharedAudioService, type AudioContextLike } from './audioContext';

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
