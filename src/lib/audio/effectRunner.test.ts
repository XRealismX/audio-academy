import { describe, expect, it, vi } from 'vitest';
import { createEffectController, type EffectGraphHandle } from './effectRunner';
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

  it('stops a late async buildGraph if stop() was called mid-load', async () => {
    const rig = createFakeAudioRig();
    const lateStop = vi.fn();
    let resolveBuild!: () => void;

    const controller = createEffectController(rig.audioService, {
      initialParams: {},
      initialSourceKind: 'dry-vocal',
      buildGraph(ctx) {
        const src = ctx.createBufferSource();
        return new Promise<EffectGraphHandle<Record<string, never>>>((resolve) => {
          resolveBuild = () =>
            resolve({
              dryOutput: src,
              wetOutput: src,
              sourceOrigin: 'sample',
              updateParams() {},
              stop: lateStop,
            });
        });
      },
    });

    const startPromise = controller.start();
    await Promise.resolve();
    await Promise.resolve();
    controller.stop();
    resolveBuild();
    await startPromise;

    expect(controller.isPlaying()).toBe(false);
    expect(lateStop).toHaveBeenCalledTimes(1);
    expect(controller.getSourceOrigin?.()).toBeNull();
  });

  it('switches source kind while stopped and live while playing without resetting bypassed', async () => {
    const rig = createFakeAudioRig();
    const seenSources: string[] = [];
    const stops: string[] = [];

    const controller = createEffectController(rig.audioService, {
      initialParams: {},
      initialSourceKind: 'dry-vocal',
      async buildGraph(ctx, _params, kind) {
        const label = kind ?? 'dry-vocal';
        seenSources.push(label);
        const src = ctx.createBufferSource();
        return {
          dryOutput: src,
          wetOutput: src,
          sourceOrigin: label === 'drum-fill' ? 'sample' : 'synthesized',
          updateParams() {},
          stop() {
            stops.push(label);
          },
        };
      },
    });

    expect(controller.getSourceKind?.()).toBe('dry-vocal');
    await controller.setSourceKind?.('mono-guitar');
    expect(controller.getSourceKind?.()).toBe('mono-guitar');
    expect(seenSources).toEqual([]);

    controller.setBypassed(true);
    await controller.start();
    expect(seenSources).toEqual(['mono-guitar']);
    expect(controller.getSourceOrigin?.()).toBe('synthesized');

    await controller.setSourceKind?.('drum-fill');
    expect(controller.isPlaying()).toBe(true);
    expect(controller.isBypassed()).toBe(true);
    expect(controller.getSourceKind?.()).toBe('drum-fill');
    expect(controller.getSourceOrigin?.()).toBe('sample');
    expect(stops).toEqual(['mono-guitar']);
    expect(seenSources).toEqual(['mono-guitar', 'drum-fill']);

    controller.dispose();
    expect(stops).toEqual(['mono-guitar', 'drum-fill']);
  });

  it('applies parameter updates made while async buildGraph is pending', async () => {
    const rig = createFakeAudioRig();
    const updateParams = vi.fn();
    let resolveBuild!: () => void;

    const controller = createEffectController(rig.audioService, {
      initialParams: { gain: 1 },
      initialSourceKind: 'dry-vocal',
      buildGraph(ctx) {
        const src = ctx.createBufferSource();
        return new Promise<EffectGraphHandle<{ gain: number }>>((resolve) => {
          resolveBuild = () =>
            resolve({
              dryOutput: src,
              wetOutput: src,
              updateParams,
              stop() {},
            });
        });
      },
    });

    const startPromise = controller.start();
    await Promise.resolve();
    await Promise.resolve();
    controller.setParams({ gain: 0.4 });
    resolveBuild();
    await startPromise;

    expect(updateParams).toHaveBeenCalledWith({ gain: 0.4 }, rig.context);
    controller.dispose();
  });
});
