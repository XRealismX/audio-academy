import SaturationWidget from '../../components/widgets/SaturationWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const saturationCurvesSvg = `<svg viewBox="0 0 640 184" role="img" aria-label="Transfer curves comparing linear clean gain, smooth soft-clipping saturation, and flat hard digital clipping" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="184" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Input-to-output transfer curves</text>
  <line x1="60" y1="138" x2="580" y2="138" stroke="#27272a" stroke-width="1" />
  <path d="M80 132 L180 52" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round" />
  <path d="M260 132 Q285 110, 320 92 Q355 74, 380 52" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round" />
  <path d="M460 132 L485 128 L535 56 L560 52" fill="none" stroke="#f87171" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <text x="130" y="164" text-anchor="middle" fill="#93c5fd" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Linear (clean)</text>
  <text x="320" y="164" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Soft clipping (saturation)</text>
  <text x="510" y="164" text-anchor="middle" fill="#fca5a5" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Hard clipping (harsh)</text>
</svg>`;

export const saturationLesson: Lesson = {
  id: 'saturation-harmonics',
  title: 'Saturation',
  summary:
    'Add analog-inspired warmth, harmonic thickness, and gentle soft clipping using drive, saturation type, makeup gain, and wet/dry mix.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: A clean sine wave into tape',
      text: 'A pure sine wave has only one frequency (its fundamental). Predict what changes in its tone when you gently push it into an analog tape-style saturator.',
    },
    {
      kind: 'paragraph',
      text: 'Saturation adds gentle harmonic distortion and soft peak rounding reminiscent of analog tape, vacuum tubes, or transistor circuits. Mix engineers insert saturation on thin basses, vocals, buses, or the master, typically after gain staging and before heavy limiting, in any DAW to add warmth, density, glue, and perceived loudness without heavy compression.',
    },
    {
      kind: 'paragraph',
      text: 'Drive controls how hard the signal pushes into the nonlinear curve, Output / Makeup compensates for level change, Wet/Dry Mix blends parallel grit beneath the clean signal, and Saturation Type changes the harmonic character (symmetric tape smoothing, asymmetric tube warmth, or firmer transistor bite).',
    },
    {
      kind: 'diagram',
      title: 'Linear vs. Soft Clipping vs. Hard Clipping',
      caption:
        'Soft clipping rounds peaks gradually to add musical harmonics, unlike hard clipping which snaps flat with harsh distortion.',
      svg: saturationCurvesSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'If you push drive too hard on a clean acoustic guitar, warmth turns into fuzzy, harsh distortion that masks string clarity. In practice, subtle saturation helps thin instruments cut through dense mixes musically, often on small speakers too.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Toggle Bypass (Dry/Wet) on the synth bass below once you dial in gentle drive. What harmonics did saturation add, and where in the frequency range do you hear the extra body?',
    },
  ],
  widgets: [
    {
      id: 'saturation-analog-rack',
      title: 'Tape, Tube & Transistor Saturator',
      description:
        'Drive a thin synth bass through soft-clipping curves with output makeup and parallel wet/dry blending.',
      component: SaturationWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'saturation-adds-harmonics',
      prompt: 'What does gentle saturation primarily add to an audio signal?',
      options: [
        {
          id: 'harmonic-overtones',
          label: 'Harmonic overtones above the fundamental frequency',
          feedback:
            'Correct — those added overtones thicken tone and help low instruments translate on smaller speakers.',
        },
        {
          id: 'echo-repeats',
          label: 'Rhythmic echoes spaced at eighth-note intervals',
          feedback:
            'Not quite — repeating echoes come from delay; saturation reshapes the waveform to generate harmonics.',
        },
        {
          id: 'silent-gaps',
          label: 'Complete muting of background hum during quiet passages',
          feedback:
            'Not quite — muting silence is the job of a noise gate; saturation enriches tone continuously.',
        },
      ],
      correctOptionId: 'harmonic-overtones',
    },
    {
      id: 'saturation-too-much-drive',
      prompt: 'What happens when you push saturation drive too far on a mix or clean instrument?',
      options: [
        {
          id: 'harsh-distortion',
          label: 'Warmth crosses into audible fuzz, harshness, and loss of clarity',
          feedback:
            'Correct — excessive drive flattens peaks aggressively and overwhelms the source with dense distortion.',
        },
        {
          id: 'cleaner-headroom',
          label: 'It increases clean dynamic range and lowers the noise floor',
          feedback:
            'Not quite — heavy saturation compresses peaks and raises harmonic content rather than opening dynamics.',
        },
        {
          id: 'stereo-reverb',
          label: 'It automatically pans the signal across a cathedral reverb',
          feedback:
            'Not quite — spatial width and room tails belong to reverb and modulation effects, not drive.',
        },
      ],
      correctOptionId: 'harsh-distortion',
    },
    {
      id: 'saturation-transfer-acoustic',
      prompt:
        'You want subtle warmth on a clean acoustic guitar without making strums sound fuzzy. How does saturation compare to hard clipping?',
      options: [
        {
          id: 'soft-clip-low-drive',
          label: 'Gentle saturation rounds peaks softly to add musical warmth, whereas hard clipping creates jagged harsh grit',
          feedback:
            'Correct — low-drive soft clipping preserves acoustic clarity while gently enriching harmonic color.',
        },
        {
          id: 'hard-clip-warmer',
          label: 'Hard clipping above 0 dBFS is warmer and cleaner than tape saturation',
          feedback:
            'Not quite — digital hard clipping chops peaks flat and produces brittle, unpleasant distortion.',
        },
        {
          id: 'identical-sound',
          label: 'Soft clipping and hard clipping generate identical harmonic spectra at all levels',
          feedback:
            'Not quite — their curve shapes differ substantially, giving soft clipping smoother, lower-order harmonics.',
        },
      ],
      correctOptionId: 'soft-clip-low-drive',
    },
    {
      kind: 'true-false',
      id: 'saturation-soft-vs-hard-tf',
      prompt: 'Soft clipping saturation chops peaks flat with the exact same jagged corners as digital hard clipping.',
      isTrue: false,
      correctionOptions: [
        {
          id: 'rounds-peaks',
          label: 'Soft clipping rounds peaks gradually to add smoother harmonic overtones.',
          feedback:
            'Right — gradual rounding adds warm musical harmonics instead of abrupt flat-top clipping.',
        },
        {
          id: 'mutes-peaks',
          label: 'Soft clipping drops peaks straight to silence whenever they cross 0 dBFS.',
          feedback:
            'Not quite — soft clipping reshapes peaks smoothly rather than muting them to silence.',
        },
      ],
      correctCorrectionId: 'rounds-peaks',
      correctFeedback:
        'Good catch — soft clipping bends peaks smoothly rather than slicing them flat.',
      incorrectFeedback:
        'That statement is false — digital hard clipping slices peaks flat, while saturation rounds them gradually.',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'saturation-widget-challenge',
    title: 'Add warm harmonic body live',
    prompt:
      'Raise Drive into 2.2–6.0× and blend Wet/Dry Mix between 25% and 75% in the Tape, Tube & Transistor Saturator above without crossing into harsh fuzz, then verify.',
    widgetId: 'saturation-analog-rack',
    passFeedback:
      'Verified — the synth bass gains smooth harmonic thickness without losing definition to fuzz.',
    failFeedback: 'The saturator still needs balanced drive and wet/dry mix for musical warmth.',
  },
};

export const saturationModule: Module = {
  id: 'saturation',
  title: 'Saturation',
  description:
    'Add harmonic warmth, thickness, and musical presence using tape, tube, and transistor soft-clipping curves.',
  lessons: [saturationLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'harmonic-warmth',
      name: 'Harmonic Warmth',
      description: 'Complete the Saturation Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'saturation-bonus',
    title: 'Gain-Matched Tube Bass',
    prompt:
      'Toggle Bonus Target on the Saturator, switch to Tube mode, set drive 3.0–4.8×, wet/dry mix 35%–55%, and pull output makeup between -3 and 0 dB.',
    widgetId: 'saturation-analog-rack',
    passFeedback:
      'Mastered — parallel tube harmonics thicken the bass cleanly with honest level matching.',
    failFeedback:
      'Dial Tube mode, drive, wet/dry mix, and output makeup inside the Bonus Goal range.',
  },
};
