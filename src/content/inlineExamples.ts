import type { AudioExampleBlock, Lesson } from '../lib/content/schema';

export const INLINE_EXAMPLE_BY_LESSON_ID: Readonly<
  Record<string, Omit<AudioExampleBlock, 'kind'>>
> = {
  'frequency-and-pitch': {
    id: 'ex-frequency-octave',
    title: 'Hear an Octave Doubling',
    caption: 'Compare 220 Hz against 440 Hz (one octave higher) and watch cycle density double.',
    preset: 'frequency-octave',
    beforeLabel: '220 Hz',
    afterLabel: '440 Hz',
  },
  'waveforms-and-timbre': {
    id: 'ex-waveform-harmonics',
    title: 'Same Pitch, Different Timbre',
    caption: 'Switch between a pure sine wave and a bright sawtooth at 220 Hz.',
    preset: 'waveform-harmonics',
    beforeLabel: 'Sine',
    afterLabel: 'Sawtooth',
  },
  'amplitude-and-loudness': {
    id: 'ex-amplitude-level',
    title: 'Height Drives Loudness',
    caption: 'Hear amplitude rise at the exact same 440 Hz pitch.',
    preset: 'amplitude-level',
    beforeLabel: 'Quiet',
    afterLabel: 'Loud',
  },
  decibels: {
    id: 'ex-decibels-half',
    title: 'The -6 dB Halving Rule',
    caption: 'Toggle between 0 dBFS and -6 dBFS (roughly half the linear amplitude).',
    preset: 'decibels-half',
    beforeLabel: '0 dBFS',
    afterLabel: '-6 dBFS',
  },
  'gain-staging': {
    id: 'ex-gain-staging',
    title: 'Too Quiet vs. Healthy Nominal Level',
    caption: 'Compare a low signal (-30 dBFS) against a healthy level (-12 dBFS).',
    preset: 'gain-staging-headroom',
    beforeLabel: '-30 dBFS',
    afterLabel: '-12 dBFS',
  },
  'clipping-and-headroom': {
    id: 'ex-clipping-peaks',
    title: 'Clean Margin vs. Hard Clipping',
    caption: 'Hear peaks flatten with harsh grit when pushed past 0 dBFS.',
    preset: 'clipping-peaks',
    beforeLabel: 'Clean',
    afterLabel: 'Clipped',
  },
  'eq-equalization': {
    id: 'ex-eq-mud',
    title: 'Clearing Low-Mid Mud',
    caption: 'Compare the raw bass and vocal mix against a -6 dB cut at 180 Hz.',
    preset: 'eq-mud-cut',
    beforeLabel: 'Flat',
    afterLabel: '-6 dB @ 180 Hz',
  },
  'compression-dynamics': {
    id: 'ex-comp-vocal',
    title: 'Dynamic Vocal Control',
    caption: 'Compare the raw whisper-to-shout phrase against smooth compression and makeup gain.',
    preset: 'compression-vocal',
    beforeLabel: 'Raw',
    afterLabel: 'Compressed',
  },
  'reverb-space': {
    id: 'ex-reverb-hall',
    title: 'Dry Voice vs. Hall Space',
    caption: 'Hear how decaying reflections push a dry vocal back into a virtual hall.',
    preset: 'reverb-room',
    beforeLabel: 'Dry',
    afterLabel: 'Hall',
  },
  'delay-echoes': {
    id: 'ex-delay-eighth',
    title: 'Dry Groove vs. 1/8 Note Echo',
    caption: 'Hear rhythmic echoes lock into a 120 BPM groove.',
    preset: 'delay-echo',
    beforeLabel: 'Dry',
    afterLabel: '1/8 Echo',
  },
  'saturation-harmonics': {
    id: 'ex-sat-tape',
    title: 'Clean Bass vs. Tape Warmth',
    caption: 'Hear gentle soft clipping add harmonic body to a thin synth bass.',
    preset: 'saturation-warmth',
    beforeLabel: 'Clean',
    afterLabel: 'Saturated',
  },
  'chorus-width': {
    id: 'ex-chorus-guitar',
    title: 'Mono Guitar vs. Chorus Shimmer',
    caption: 'Hear modulated delay thickness turn one guitar voice into an ensemble.',
    preset: 'chorus-width',
    beforeLabel: 'Dry',
    afterLabel: 'Chorus',
  },
  'flanger-comb-filtering': {
    id: 'ex-flanger-drums',
    title: 'Dry Drum Fill vs. Comb Sweep',
    caption: 'Hear short modulated-delay feedback sweep across the drums.',
    preset: 'flanger-sweep',
    beforeLabel: 'Dry',
    afterLabel: 'Flanged',
  },
  'noise-gate-cleanup': {
    id: 'ex-gate-hum',
    title: 'Raw Hum vs. Cleaned Gaps',
    caption: 'Compare audible low-frequency hum against tightened silence between chords.',
    preset: 'noise-gate-hum',
    beforeLabel: 'With Hum',
    afterLabel: 'Cleaned',
  },
  'limiter-loudness': {
    id: 'ex-limiter-master',
    title: 'Dynamic Master vs. Limited Loudness',
    caption: 'Hear peaks held below -1 dBFS while overall loudness rises.',
    preset: 'limiter-peaks',
    beforeLabel: 'Unprocessed',
    afterLabel: 'Limited',
  },
  'pitch-correction-tuning': {
    id: 'ex-pitch-snap',
    title: 'Flat Note vs. Centered Pitch',
    caption: 'Compare a slightly flat 254 Hz note against centered C4 (261.63 Hz).',
    preset: 'pitch-correction-snap',
    beforeLabel: 'Flat',
    afterLabel: 'In Tune',
  },
};

export function attachLessonInlineExample(lesson: Lesson): Lesson {
  const example = INLINE_EXAMPLE_BY_LESSON_ID[lesson.id];
  if (!example) return lesson;
  if (lesson.blocks && lesson.blocks.length > 0) {
    return lesson;
  }
  const idx = Math.min(2, lesson.explainer.length);
  return {
    ...lesson,
    blocks: [
      ...lesson.explainer.slice(0, idx),
      { kind: 'audio-example', ...example },
      ...lesson.explainer.slice(idx),
      ...lesson.widgets.map((widget) => ({ kind: 'widget' as const, widget })),
    ],
  };
}
