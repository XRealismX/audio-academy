import { describe, expect, it, vi } from 'vitest';
import { createEffectController } from './effectRunner';
import type { MasterGainSource } from './settings.svelte';
import { createFakeAudioRig } from './testAudioFake';

function createStubMasterGain(initial = 1): MasterGainSource & { setMultiplier(v: number): void } {
  let value = initial;
  const listeners = new Set<(m: number) => void>();
  return {
    getMultiplier: () => value,
    subscribe(listener) {
      listeners.add(listener);
      listener(value);
      return () => listeners.delete(listener);
    },
    setMultiplier(next: number) {
      value = next;
      for (const listener of listeners) listener(next);
    },
  };
}

describe('createEffectController', () => {
  it('wires dry and wet paths, switches bypass live without stopping, honors masterGain, and disposes cleanly', async () => {
    const rig = createFakeAudioRig();
    const masterGain = createStubMasterGain(0.5);
    const cleanupSpy = vi.fn();

    const controller = createEffectController(rig.audioService, {
      initialParams: { gain: 1 },
      masterGain,
      buildGraph(ctx, params) {
        const source = ctx.createBufferSource();
        source.buffer = ctx.createBuffer(1, 64, ctx.sampleRate);
        const wetGain = ctx.createGain();
        wetGain.gain.value = params.gain;
        source.connect(wetGain);
        source.start();

        return {
          dryOutput: source,
          wetOutput: wetGain,
          updateParams(next) {
            wetGain.gain.setValueAtTime(next.gain, ctx.currentTime);
          },
          stop() {
            source.stop();
            source.disconnect();
            wetGain.disconnect();
            cleanupSpy();
          },
        };
      },
    });

    expect(controller.isPlaying()).toBe(false);
    expect(controller.isBypassed()).toBe(false);

    await controller.start();
    expect(controller.isPlaying()).toBe(true);
    expect(rig.createContext).toHaveBeenCalledTimes(1);

    // Master output gain = SAFE_OUTPUT_GAIN (0.25) * 0.5 = 0.125
    const outputGain = rig.gains[rig.gains.length - 1];
    expect(outputGain.gain.value).toBeCloseTo(0.125, 4);

    masterGain.setMultiplier(1.0);
    expect(outputGain.gain.value).toBeCloseTo(0.25, 4);

    // Toggle bypass live (dry=1, wet=0)
    const dryGate = rig.gains[rig.gains.length - 3];
    const wetGate = rig.gains[rig.gains.length - 2];
    expect(dryGate.gain.value).toBe(0);
    expect(wetGate.gain.value).toBe(1);

    controller.setBypassed(true);
    expect(controller.isBypassed()).toBe(true);
    expect(dryGate.gain.value).toBe(1);
    expect(wetGate.gain.value).toBe(0);

    // Updating params while playing forwards to graph
    controller.setParams({ gain: 0.75 });
    expect(rig.gains[0].gain.value).toBe(0.75);

    // Peak dBFS calculation from analyser
    rig.setTimeDomainWave([0, 0.5, -0.25]);
    expect(controller.getPeakDbfs()).toBeCloseTo(-6.02, 1);

    controller.dispose();
    expect(controller.isPlaying()).toBe(false);
    expect(cleanupSpy).toHaveBeenCalledTimes(1);
  });

  it('guards against stop() called while acquireContext() is still pending', async () => {
    const rig = createFakeAudioRig();
    let resolveAcquire!: () => void;
    const delayedService = {
      acquireContext: () =>
        new Promise<typeof rig.context>((resolve) => {
          resolveAcquire = () => resolve(rig.context);
        }),
    };
    const buildGraph = vi.fn();

    const controller = createEffectController(delayedService, {
      initialParams: {},
      buildGraph,
    });

    const startPromise = controller.start();
    controller.stop();
    resolveAcquire();
    await startPromise;

    expect(controller.isPlaying()).toBe(false);
    expect(buildGraph).not.toHaveBeenCalled();
  });
});
