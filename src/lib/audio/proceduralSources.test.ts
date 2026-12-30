import { describe, expect, it } from 'vitest';
import {
  createDetunedVoiceSource,
  createLoopingProceduralSource,
  createProceduralBuffer,
  createProceduralImpulseResponse,
  type ProceduralSourceKind,
} from './proceduralSources';
import { createFakeAudioRig } from './testAudioFake';

const ALL_SOURCE_KINDS: readonly ProceduralSourceKind[] = [
  'bass-vocal-mix',
  'dynamic-vocal',
  'dry-vocal',
  'rhythmic-groove',
  'mono-guitar',
  'thin-synth-bass',
  'drum-fill',
  'noisy-guitar',
  'master-mix',
];

describe('proceduralSources', () => {
  it('generates deterministic, bounded, non-silent buffers for every effect source kind', async () => {
    const rigA = createFakeAudioRig();
    const rigB = createFakeAudioRig();
    const ctxA = await rigA.audioService.acquireContext();
    const ctxB = await rigB.audioService.acquireContext();

    for (const kind of ALL_SOURCE_KINDS) {
      const bufA = createProceduralBuffer(ctxA, kind);
      const bufB = createProceduralBuffer(ctxB, kind);

      expect(bufA.length, kind).toBeGreaterThanOrEqual(Math.floor(ctxA.sampleRate * 7.5));
      expect(bufA.duration, kind).toBeGreaterThanOrEqual(7.5);
      expect(bufA.numberOfChannels, kind).toBe(1);
      const dataA = bufA.getChannelData(0);
      const dataB = bufB.getChannelData(0);
      expect(dataA.length, kind).toBe(dataB.length);

      let maxAbs = 0;
      let mismatchIndex = -1;
      for (let i = 0; i < dataA.length; i++) {
        if (mismatchIndex === -1 && dataA[i] !== dataB[i]) {
          mismatchIndex = i;
        }
        const abs = Math.abs(dataA[i]);
        if (abs > maxAbs) maxAbs = abs;
      }
      expect(mismatchIndex, `${kind} should be deterministic`).toBe(-1);
      expect(maxAbs, `${kind} should be audible`).toBeGreaterThan(0.05);
      expect(maxAbs, `${kind} should stay bounded`).toBeLessThanOrEqual(0.95);

      const edgeWindow = Math.min(dataA.length, Math.floor(ctxA.sampleRate * 0.5));
      let headSumSq = 0;
      let tailSumSq = 0;
      for (let i = 0; i < edgeWindow; i++) {
        const head = dataA[i];
        const tail = dataA[dataA.length - edgeWindow + i];
        headSumSq += head * head;
        tailSumSq += tail * tail;
      }
      const headRms = Math.sqrt(headSumSq / edgeWindow);
      const tailRms = Math.sqrt(tailSumSq / edgeWindow);
      expect(headRms, `${kind} head should not be dead silence`).toBeGreaterThan(0.01);
      expect(tailRms, `${kind} tail should not be dead silence`).toBeGreaterThan(0.01);
    }
  });

  it('creates a looping buffer source that starts and stops cleanly', async () => {
    const rig = createFakeAudioRig();
    const ctx = await rig.audioService.acquireContext();
    const source = createLoopingProceduralSource(ctx, 'mono-guitar');

    expect(rig.bufferSources).toHaveLength(1);
    expect(rig.bufferSources[0].loop).toBe(true);

    source.start();
    expect(rig.bufferSources[0].start).toHaveBeenCalledTimes(1);

    source.stop();
    expect(rig.bufferSources[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.bufferSources[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('creates longer deterministic stereo impulse responses for larger presets', async () => {
    const rig = createFakeAudioRig();
    const ctx = await rig.audioService.acquireContext();

    const smallRoom = createProceduralImpulseResponse(ctx, {
      decaySeconds: 0.4,
      roomSize: 0.25,
      preset: 'small-room',
    });
    const church = createProceduralImpulseResponse(ctx, {
      decaySeconds: 2.5,
      roomSize: 0.9,
      preset: 'church',
    });

    expect(smallRoom.numberOfChannels).toBe(2);
    expect(church.numberOfChannels).toBe(2);
    expect(church.length).toBeGreaterThan(smallRoom.length);

    const smallAgain = createProceduralImpulseResponse(ctx, {
      decaySeconds: 0.4,
      roomSize: 0.25,
      preset: 'small-room',
    });
    expect(smallAgain.getChannelData(0)[10]).toBe(smallRoom.getChannelData(0)[10]);
  });

  it('creates a controllable detuned formant voice source that cleans up on stop', async () => {
    const rig = createFakeAudioRig();
    const ctx = await rig.audioService.acquireContext();
    const voice = createDetunedVoiceSource(ctx);

    voice.start();
    voice.setTargetPitchHz(440, 0.02, ctx.currentTime);
    voice.setFormantShift(1.2, ctx.currentTime);

    expect(rig.oscillators.length).toBe(1);
    expect(rig.biquadFilters.length).toBeGreaterThanOrEqual(4); // 3 formants + warmth lowpass
    expect(rig.oscillators[0].frequency.setTargetAtTime).toHaveBeenCalled();

    voice.stop();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.oscillators[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
