import OscillatorWidget from '../../components/widgets/OscillatorWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const lowVsHighFrequencySvg = `<svg viewBox="0 0 640 180" role="img" aria-label="Comparison of a low-frequency sine wave and a high-frequency sine wave over the same time window" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="180" rx="10" fill="#18181b" />
  <line x1="20" y1="52" x2="620" y2="52" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="20" y1="128" x2="620" y2="128" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <text x="20" y="24" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Low frequency (2 cycles) — lower pitch</text>
  <path d="M20 52 C70 16, 120 16, 170 52 S270 88, 320 52 S420 16, 470 52 S570 88, 620 52" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round" />
  <text x="20" y="100" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">High frequency (6 cycles) — higher pitch</text>
  <path d="M20 128 C37 94, 53 94, 70 128 S103 162, 120 128 S153 94, 170 128 S203 162, 220 128 S253 94, 270 128 S303 162, 320 128 S353 94, 370 128 S403 162, 420 128 S453 94, 470 128 S503 162, 520 128 S553 94, 570 128 S603 162, 620 128" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" />
</svg>`;

const octaveDoublingSvg = `<svg viewBox="0 0 640 160" role="img" aria-label="Octave doubling from 110 Hz A2 to 220 Hz A3 to 440 Hz A4 to 880 Hz A5" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="160" rx="10" fill="#18181b" />
  <line x1="64" y1="88" x2="576" y2="88" stroke="#3f3f46" stroke-width="2" />
  <circle cx="80" cy="88" r="9" fill="#fbbf24" />
  <circle cx="240" cy="88" r="9" fill="#fbbf24" />
  <circle cx="400" cy="88" r="9" fill="#fbbf24" />
  <circle cx="560" cy="88" r="9" fill="#fbbf24" />
  <text x="80" y="118" text-anchor="middle" fill="#f4f4f5" font-size="13" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">110 Hz</text>
  <text x="80" y="136" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">A2</text>
  <text x="240" y="118" text-anchor="middle" fill="#f4f4f5" font-size="13" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">220 Hz</text>
  <text x="240" y="136" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">A3</text>
  <text x="400" y="118" text-anchor="middle" fill="#f4f4f5" font-size="13" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">440 Hz</text>
  <text x="400" y="136" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">A4</text>
  <text x="560" y="118" text-anchor="middle" fill="#f4f4f5" font-size="13" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">880 Hz</text>
  <text x="560" y="136" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">A5</text>
  <path d="M96 72 Q160 28 224 72" fill="none" stroke="#60a5fa" stroke-width="2" />
  <text x="160" y="42" text-anchor="middle" fill="#93c5fd" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">×2 (+1 octave)</text>
  <path d="M256 72 Q320 28 384 72" fill="none" stroke="#60a5fa" stroke-width="2" />
  <text x="320" y="42" text-anchor="middle" fill="#93c5fd" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">×2 (+1 octave)</text>
  <path d="M416 72 Q480 28 544 72" fill="none" stroke="#60a5fa" stroke-width="2" />
  <text x="480" y="42" text-anchor="middle" fill="#93c5fd" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">×2 (+1 octave)</text>
</svg>`;

export const frequencyAndPitchLesson: Lesson = {
  id: 'frequency-and-pitch',
  title: 'Frequency & Pitch',
  summary:
    'Understand how repeating vibrations create sound, why frequency is measured in Hertz (Hz), and how doubling frequency produces an octave.',
  explainer: [
    {
      kind: 'paragraph',
      text: 'Sound travels through air as repeating waves of compression and rarefaction. When a vibrating source completes one full back-and-forth motion, that is a single cycle. Frequency measures how many cycles happen every second, expressed in Hertz (Hz).',
    },
    {
      kind: 'paragraph',
      text: 'Pitch is how our ears perceive frequency. Slower vibrations produce lower frequencies and lower pitches (like a bass note around 60 Hz), while faster vibrations produce higher frequencies and higher pitches (like a crisp cymbal shimmer above 6,000 Hz). Most human hearing spans roughly 20 Hz to 20,000 Hz.',
    },
    {
      kind: 'diagram',
      title: 'Low vs. High Frequency Over the Same Time Window',
      caption:
        'More cycles squeezed into the same span of time means a higher frequency in Hz and a higher perceived pitch.',
      svg: lowVsHighFrequencySvg,
    },
    {
      kind: 'callout',
      title: 'Pitch is logarithmic, not linear',
      text: 'Moving up one octave always doubles the frequency. The jump from 110 Hz to 220 Hz sounds like the exact same musical interval as jumping from 440 Hz to 880 Hz, even though the second step adds four times as many Hertz.',
    },
    {
      kind: 'diagram',
      title: 'Octave Doubling on the A Scale',
      caption:
        'Each time you multiply a note’s frequency by 2, the pitch rises by one octave.',
      svg: octaveDoublingSvg,
    },
  ],
  widgets: [
    {
      id: 'oscillator-visualizer',
      title: 'Oscillator & Waveform Visualizer',
      description:
        'Sweep frequency in Hz to hear pitch change and watch the live waveform update in real time.',
      component: OscillatorWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'frequency-hertz-meaning',
      prompt: 'What does a sound wave’s frequency in Hertz (Hz) measure?',
      options: [
        {
          id: 'cycles-per-second',
          label: 'How many full vibration cycles occur per second',
          feedback: 'Correct — 1 Hz means one full cycle per second, and higher Hz means a higher pitch.',
        },
        {
          id: 'perceived-loudness',
          label: 'How loud the sound feels to the listener',
          feedback: 'Not quite — loudness relates to amplitude (commonly expressed in decibels), not Hertz.',
        },
        {
          id: 'speed-through-air',
          label: 'How fast the wave travels across a room',
          feedback: 'Not quite — the speed of sound depends on the medium (such as air temperature), not the frequency of the source.',
        },
        {
          id: 'note-duration',
          label: 'How long a note rings out before stopping',
          feedback: 'Not quite — duration is measured in seconds or beats; Hertz counts repeating cycles within each second.',
        },
      ],
      correctOptionId: 'cycles-per-second',
    },
    {
      id: 'octave-doubling-440-880',
      prompt: 'If you raise a tone from 440 Hz to 880 Hz, how does its pitch change?',
      options: [
        {
          id: 'one-octave-up',
          label: 'It rises by one octave',
          feedback: 'Correct — doubling frequency always moves the pitch up by one octave.',
        },
        {
          id: 'twice-as-loud',
          label: 'It becomes twice as loud without changing pitch',
          feedback: 'Not quite — frequency controls pitch, while amplitude controls loudness.',
        },
        {
          id: 'one-octave-down',
          label: 'It drops by one octave',
          feedback: 'Close, wrong direction — halving 440 Hz to 220 Hz drops an octave; doubling to 880 Hz raises it.',
        },
        {
          id: 'two-octaves-up',
          label: 'It rises by two octaves',
          feedback: 'Not quite — two octaves requires quadrupling the frequency (440 Hz × 4 = 1,760 Hz).',
        },
      ],
      correctOptionId: 'one-octave-up',
    },
  ],
};

export const whatIsSoundModule: Module = {
  id: 'what-is-sound',
  title: 'What is Sound?',
  description:
    'Learn the core physics behind audio signals — frequency, waveforms, and amplitude — in a DAW-agnostic way.',
  lessons: [frequencyAndPitchLesson],
};
