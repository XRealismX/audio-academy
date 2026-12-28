import { describe, expect, it } from 'vitest';
import { createInlineExampleController, type InlineExamplePreset } from './inlineExamples';
import { createFakeAudioRig } from './testAudioFake';

const ALL_PRESETS: readonly InlineExamplePreset[] = [
  'frequency-octave',
  'waveform-harmonics',
  'amplitude-level',
  'decibels-half',
  'gain-staging-headroom',
  'clipping-peaks',
  'eq-mud-cut',
  'compression-vocal',
  'reverb-room',
  'delay-echo',
  'saturation-warmth',
  'chorus-width',
  'flanger-sweep',
  'noise-gate-hum',
  'limiter-peaks',
  'pitch-correction-snap',
];

describe('createInlineExampleController', () => {
  it('starts, toggles before/after live, and disposes cleanly for every preset', async () => {
    for (const preset of ALL_PRESETS) {
      const rig = createFakeAudioRig();
      const controller = createInlineExampleController(rig.audioService, preset);

      expect(rig.createContext).not.toHaveBeenCalled();
      await controller.start();
      expect(controller.isPlaying(), preset).toBe(true);

      controller.setParams({ after: true });
      expect(controller.getParams().after).toBe(true);

      controller.dispose();
      expect(controller.isPlaying(), preset).toBe(false);
    }
  });

  it('uses an LFO-modulated gain gate rather than a highpass filter for noise-gate-hum', async () => {
    const rig = createFakeAudioRig();
    const controller = createInlineExampleController(rig.audioService, 'noise-gate-hum');
    await controller.start();

    expect(rig.oscillators.length).toBeGreaterThanOrEqual(1);
    expect(rig.oscillators[0].type).toBe('square');
    controller.setParams({ after: true });
    expect(rig.gains.some((g) => g.paramConnections.length > 0)).toBe(true);

    controller.dispose();
  });

  it('loads curated sample slots for the 9 real-world effect presets and keeps pure-tone/pitch presets synthesized', async () => {
    const samplePresetToSlot: Readonly<Record<string, string>> = {
      'eq-mud-cut': 'bass-vocal-mix',
      'compression-vocal': 'dynamic-vocal',
      'reverb-room': 'dry-vocal',
      'delay-echo': 'rhythmic-groove',
      'saturation-warmth': 'thin-synth-bass',
      'chorus-width': 'mono-guitar',
      'flanger-sweep': 'drum-fill',
      'noise-gate-hum': 'noisy-guitar',
      'limiter-peaks': 'master-mix',
    };
    const synthesizedPresets: readonly InlineExamplePreset[] = [
      'frequency-octave',
      'waveform-harmonics',
      'amplitude-level',
      'decibels-half',
      'gain-staging-headroom',
      'clipping-peaks',
      'pitch-correction-snap',
    ];

    for (const [preset, expectedSlot] of Object.entries(samplePresetToSlot)) {
      const rig = createFakeAudioRig();
      const requestedSlots: string[] = [];
      const loader = {
        load: async (ctx: typeof rig.context, kind: string) => {
          requestedSlots.push(kind);
          return { buffer: ctx.createBuffer(1, 64, ctx.sampleRate), origin: 'sample' as const };
        },
      };
      const controller = createInlineExampleController(
        rig.audioService,
        preset as InlineExamplePreset,
        loader,
      );
      await controller.start();
      expect(requestedSlots, preset).toEqual([expectedSlot]);
      controller.dispose();
    }

    for (const preset of synthesizedPresets) {
      const rig = createFakeAudioRig();
      const requestedSlots: string[] = [];
      const loader = {
        load: async (ctx: typeof rig.context, kind: string) => {
          requestedSlots.push(kind);
          return { buffer: ctx.createBuffer(1, 64, ctx.sampleRate), origin: 'sample' as const };
        },
      };
      const controller = createInlineExampleController(rig.audioService, preset, loader);
      await controller.start();
      expect(requestedSlots, preset).toEqual([]);
      controller.dispose();
    }
  });
});
