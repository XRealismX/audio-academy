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
});
