import EqWidget from '../../components/widgets/EqWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const eqCurveSvg = `<svg viewBox="0 0 640 180" role="img" aria-label="Diagram comparing low-shelf cut, wide peaking bell, narrow peaking resonance, and high-shelf boost" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="180" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Parametric EQ band shapes across frequency</text>
  <line x1="24" y1="96" x2="616" y2="96" stroke="#3f3f46" stroke-width="1" stroke-dasharray="4 4" />
  <path d="M24 126 L110 126 C150 126, 175 96, 215 96 L616 96" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round" />
  <path d="M180 96 C220 96, 240 62, 290 62 C340 62, 360 96, 400 96" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" />
  <path d="M360 96 L385 96 L402 44 L419 96 L444 96" fill="none" stroke="#f87171" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <path d="M440 96 L485 96 C520 96, 540 66, 575 66 L616 66" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" />
  <text x="90" y="156" text-anchor="middle" fill="#93c5fd" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Low shelf cut</text>
  <text x="290" y="156" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Wide peaking (low Q)</text>
  <text x="415" y="156" text-anchor="middle" fill="#fca5a5" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Narrow peak (high Q)</text>
  <text x="555" y="156" text-anchor="middle" fill="#6ee7b7" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">High shelf boost</text>
</svg>`;

export const eqLesson: Lesson = {
  id: 'eq-equalization',
  title: 'EQ (Equalization)',
  summary:
    'Shape tonal balance and carve frequency space using low shelves, peaking mid bands, Q bandwidth, and high shelves.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Two instruments in the same range',
      text: 'A kick drum and a bass guitar both boom loudly around 100 Hz. Predict what happens when both play at the same time without any tone shaping.',
    },
    {
      kind: 'paragraph',
      text: 'Equalization (EQ) adjusts the volume balance of specific frequency bands rather than turning an entire track up or down. Mix engineers insert EQ on channels, buses, or the master, usually right after gain staging and before heavy time-based effects, in any DAW or console to solve masking, tame unwanted resonances, and clarify tonal balance.',
    },
    {
      kind: 'paragraph',
      text: 'Each parametric band gives you up to three core controls: Frequency selects where in the spectrum you are working, Gain (in dB) chooses how much to boost or cut, and Q sets the bandwidth (wide gentle curves at low Q versus surgical narrow notches at high Q). Shelf filters lift or dip everything below or above a corner frequency.',
    },
    {
      kind: 'diagram',
      title: 'Four Core Parametric EQ Shapes',
      caption:
        'Low and high shelves affect whole ends of the spectrum, while peaking bells target a center frequency with width controlled by Q.',
      svg: eqCurveSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'If you boost a narrow band by +12 dB on a harsh vocal, you create a piercing, fatiguing resonance that fights every other element. In practice, treat EQ as your primary tool for separation in a mix, and favor cutting competing buildup before reaching for aggressive boosts.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'After dialing in the 4-band EQ below, toggle Bypass (Dry/Wet) a few times. Did your changes genuinely help the bass and vocal sit apart more clearly, or did they only make the signal louder?',
    },
  ],
  widgets: [
    {
      id: 'eq-parametric-rack',
      title: '4-Band Parametric EQ',
      description:
        'Shape a muddy bass and thin vocal mix using low shelf, two peaking mid bands, and high shelf controls with a live response curve.',
      component: EqWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'eq-q-meaning',
      prompt: 'What does the Q control adjust on a parametric EQ peaking band?',
      options: [
        {
          id: 'bandwidth',
          label: 'The bandwidth — how narrow or wide the affected frequency region is',
          feedback:
            'Correct — low Q produces a wide, musical curve while high Q focuses tightly on a narrow band.',
        },
        {
          id: 'overall-volume',
          label: 'The overall output volume after all bands are summed',
          feedback:
            'Not quite — overall loudness is controlled by output gain or makeup level, whereas Q controls filter width.',
        },
        {
          id: 'echo-time',
          label: 'The time delay between the dry and equalized signals',
          feedback:
            'Not quite — delay time belongs to time-based effects; Q sets how broad or surgical a frequency band is.',
        },
      ],
      correctOptionId: 'bandwidth',
    },
    {
      id: 'eq-kick-bass-masking',
      prompt: 'A kick drum and bass guitar both dominate 100 Hz. What is a typical EQ move?',
      options: [
        {
          id: 'carve-space',
          label: 'Cut 100 Hz slightly on one source so each occupies its own complementary space',
          feedback:
            'Correct — cutting overlapping energy on one track restores clarity and headroom for both.',
        },
        {
          id: 'boost-both',
          label: 'Boost both tracks by +6 dB at 100 Hz so neither gets lost',
          feedback:
            'Not quite — boosting both in the same band doubles the masking and quickly eats up headroom.',
        },
        {
          id: 'narrow-boost-high',
          label: 'Add a narrow +12 dB resonance boost at 3 kHz on both tracks',
          feedback:
            'Not quite — extreme narrow boosts add harsh ringing without resolving the low-end clash around 100 Hz.',
        },
      ],
      correctOptionId: 'carve-space',
    },
    {
      id: 'eq-transfer-harshness',
      prompt:
        'A cymbal track sounds piercing around 6 kHz but lacks sparkle at 12 kHz. Which move fits best?',
      options: [
        {
          id: 'cut-harsh-shelf-air',
          label: 'Make a gentle narrow cut around 6 kHz and optionally add a subtle high shelf above 10 kHz',
          feedback:
            'Correct — taming the offending resonance first and lifting air gently keeps tone balanced.',
        },
        {
          id: 'cut-low-shelf',
          label: 'Cut everything below 200 Hz by -12 dB to reduce cymbal piercing',
          feedback:
            'Not quite — 6 kHz harshness sits far above 200 Hz, so a low-shelf cut leaves the piercing region untouched.',
        },
        {
          id: 'wide-boost-mid',
          label: 'Apply a wide +8 dB boost centered at 5 kHz',
          feedback:
            'Not quite — boosting around 5 kHz intensifies the harshness instead of solving it.',
        },
      ],
      correctOptionId: 'cut-harsh-shelf-air',
    },
    {
      kind: 'ordering',
      id: 'eq-workflow-order',
      prompt: 'Order these four steps into a clean EQ troubleshooting workflow.',
      items: [
        { id: 'lift-presence', label: 'Add a gentle presence lift if the vocal still feels dull' },
        { id: 'gain-stage', label: 'Check gain staging so the input sits cleanly below clipping' },
        { id: 'cut-mud', label: 'Cut competing low-mid buildup (100–320 Hz)' },
        { id: 'tame-resonance', label: 'Attenuate any piercing narrow resonance before boosting' },
      ],
      correctOrder: ['gain-stage', 'cut-mud', 'tame-resonance', 'lift-presence'],
      correctFeedback:
        'Great sequence — healthy input levels and subtractive cleanup first keep boosts subtle and musical.',
      incorrectFeedback:
        'Start with gain staging, then clear competing buildup and harsh resonances before adding any gentle lift.',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'eq-widget-challenge',
    title: 'Clear the muddy mix live',
    prompt:
      'Use the 4-Band Parametric EQ above to cut low-mid mud (100–320 Hz) by at least -3 dB and lift high-mid vocal clarity (1.5–5 kHz) gently, then verify.',
    widgetId: 'eq-parametric-rack',
    passFeedback:
      'Verified — you carved out low-mid buildup and lifted vocal clarity without harsh narrow resonances.',
    failFeedback: 'The EQ curve has not cleared the low-mid mud and balanced vocal presence yet.',
  },
};

export const eqModule: Module = {
  id: 'eq',
  title: 'EQ (Equalization)',
  description:
    'Balance frequencies, clear low-end mud, and separate instruments cleanly using parametric EQ.',
  lessons: [eqLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'tone-shaper',
      name: 'Tone Shaper',
      description: 'Complete the EQ (Equalization) Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'eq-bonus',
    title: 'Broadcast Vocal EQ Polish',
    prompt:
      'Toggle Bonus Target on the 4-Band Parametric EQ, carve 180–260 Hz (-4 to -8 dB, Q 1.2–3.0), lift 2.2–3.8 kHz (+2 to +4.5 dB), and add subtle high-shelf air (≥ 8 kHz, +1.5 to +4 dB).',
    widgetId: 'eq-parametric-rack',
    passFeedback:
      'Mastered — your EQ curve hits broadcast balance with tight mud removal, focused vocal presence, and smooth air.',
    failFeedback:
      'Not quite at the pro EQ target yet — refine all three bands inside the Bonus Goal window.',
  },
};
