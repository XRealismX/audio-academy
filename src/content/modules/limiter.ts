import LimiterWidget from '../../components/widgets/LimiterWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const limiterPeaksSvg = `<svg viewBox="0 0 640 190" role="img" aria-label="Limiter clamping loud transient peaks cleanly beneath the ceiling line compared to over-limited flattened dynamics" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="190" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Gentle limiting vs. over-limited flattened peaks</text>
  <line x1="36" y1="62" x2="604" y2="62" stroke="#f87171" stroke-width="1.5" stroke-dasharray="5 4" />
  <text x="530" y="52" fill="#fca5a5" font-size="10" font-family="ui-sans-serif, system-ui, sans-serif">Ceiling (-1 dB)</text>
  <path d="M36 136 L76 112 L116 136 L146 66 L176 136 L220 108 L260 136" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <path d="M340 136 L360 66 L410 66 L425 84 L445 66 L510 66 L530 82 L550 66 L596 66" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <text x="148" y="164" text-anchor="middle" fill="#6ee7b7" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Healthy limiting (peaks intact)</text>
  <text x="468" y="164" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Over-limited (flattened, pumping)</text>
</svg>`;

export const limiterLesson: Lesson = {
  id: 'limiter-loudness',
  title: 'Limiter',
  summary:
    'Protect digital headroom and safely raise overall loudness using a brick-wall ceiling, input drive, and release control.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Sudden loud crash cymbal',
      text: 'A drummer hits an unexpected, very loud crash on a master bus approaching 0 dBFS. Predict what a limiter does to that single sharp peak.',
    },
    {
      kind: 'paragraph',
      text: 'A limiter is brick-wall compression with a very high ratio and fast attack designed to prevent any signal peak from exceeding a set ceiling. Mix and mastering engineers place limiters last in the chain on the master bus (or occasionally on spiky individual tracks) in any DAW to stop digital clipping while lifting perceived loudness.',
    },
    {
      kind: 'paragraph',
      text: 'In professional mastering, engineers often set the ceiling to -1.0 dBTP (true peak) to leave margin for inter-sample peaks created during digital-to-analog conversion or MP3/AAC encoding. This Widget enforces and meters a sample-peak dBFS ceiling (for example -1.0 dBFS) to demonstrate the exact same loudness-versus-ceiling trade-off cleanly without heavy oversampling.',
    },
    {
      kind: 'diagram',
      title: 'Healthy Limiting vs. Over-Limiting',
      caption:
        'Gentle limiting catches only stray transients below the ceiling, while pushing drive too far flattens the entire dynamic range.',
      svg: limiterPeaksSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'If you push a limiter too hard on a dynamic mix, pumping, flattened dynamics, and crunchy distortion take over quickly. In practice, a limiter protects against clipping and raises loudness only up to a point before it damages the music.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Toggle Bypass (Dry/Wet) to compare the unlimited and limited master mini-mix below. Which sounds louder, and what punch or breathing space did you give up to get that loudness?',
    },
  ],
  widgets: [
    {
      id: 'limiter-master-rack',
      title: 'Master Brick-Wall Limiter',
      description:
        'Raise loudness on a dynamic master mini-mix with loud drum crash peaks while watching sample-peak dBFS and gain reduction.',
      component: LimiterWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'limiter-main-purpose',
      prompt: 'What is the main purpose of a brick-wall limiter at the end of a signal chain?',
      options: [
        {
          id: 'prevent-exceeding-ceiling',
          label: 'To prevent the signal from exceeding a set ceiling, stopping digital clipping',
          feedback:
            'Correct — limiters guard the peak ceiling so you can safely raise loudness without clipping.',
        },
        {
          id: 'create-room-space',
          label: 'To simulate decaying reflections in a large church or hall',
          feedback:
            'Not quite — room simulations come from reverb; a limiter controls final peak ceilings.',
        },
        {
          id: 'widen-mono-guitar',
          label: 'To split a mono guitar into modulated left and right copies',
          feedback:
            'Not quite — stereo modulation width belongs to chorus, whereas a limiter manages master peaks.',
        },
      ],
      correctOptionId: 'prevent-exceeding-ceiling',
    },
    {
      id: 'limiter-pushed-too-hard',
      prompt: 'What happens when a limiter is pushed too hard on a dynamic mix?',
      options: [
        {
          id: 'pumping-distortion',
          label: 'Audible pumping, flattened dynamics, and distortion',
          feedback:
            'Correct — constant heavy gain reduction destroys transients and makes loud passages feel squashed.',
        },
        {
          id: 'wider-dynamics',
          label: 'Greater contrast between the quietest and loudest sections',
          feedback:
            'Not quite — heavy limiting shrinks dynamic contrast rather than widening it.',
        },
        {
          id: 'cleaner-low-mids',
          label: 'Automatic EQ cutting of kick-and-bass overlap at 100 Hz',
          feedback:
            'Not quite — frequency separation requires EQ; a limiter reacts to peak level across the whole bus.',
        },
      ],
      correctOptionId: 'pumping-distortion',
    },
    {
      kind: 'scenario',
      id: 'limiter-transfer-vs-compressor',
      prompt: 'How should you split responsibilities between channel compression and a master limiter?',
      scenario:
        'A dynamic indie mix has a bouncy drum bus and a vocal with uneven phrases, plus one loud crash cymbal spike approaching 0 dBFS on the master bus.',
      options: [
        {
          id: 'ceiling-guard-vs-shaping',
          label: 'Use gentle compression on tracks for groove and place a brick-wall limiter last to catch the master peak',
          feedback:
            'Correct — channel compressors sculpt feel earlier in the chain, while limiters protect the ceiling last.',
        },
        {
          id: 'limiter-before-eq',
          label: 'Place the limiter first before gain staging and EQ on every channel',
          feedback:
            'Not quite — limiters belong at the end of the chain after balance, EQ, and dynamics are already sorted.',
        },
        {
          id: 'identical-ratios',
          label: 'Use a gentle 1.5:1 ratio on the limiter so peaks still cross 0 dBFS freely',
          feedback:
            'Not quite — limiters use very high ratios (often 10:1 to brick-wall) specifically to catch stray peaks firmly.',
        },
      ],
      correctOptionId: 'ceiling-guard-vs-shaping',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'limiter-widget-challenge',
    title: 'Protect the master ceiling live',
    prompt:
      'Set Ceiling between -0.8 and -2.5 dBFS and raise Input Drive gently (+2 to +6.5 dB) in the Master Brick-Wall Limiter above without over-limiting, then verify.',
    widgetId: 'limiter-master-rack',
    passFeedback:
      'Verified — loud crash peaks stay safely below the ceiling while dynamics stay punchy.',
    failFeedback: 'Adjust ceiling or ease input drive so peaks stay controlled without pumping.',
  },
};

export const limiterModule: Module = {
  id: 'limiter',
  title: 'Limiter',
  description:
    'Prevent clipping and safely raise final loudness using brick-wall ceiling control and gain-reduction metering.',
  lessons: [limiterLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'ceiling-guardian',
      name: 'Ceiling Guardian',
      description: 'Complete the Limiter Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'limiter-bonus',
    title: 'Streaming-Ready Master Ceiling',
    prompt:
      'Toggle Bonus Target on the Master Brick-Wall Limiter and set ceiling -1.0 to -1.5 dBFS, input drive +3.0 to +5.0 dB, and release 80–160 ms.',
    widgetId: 'limiter-master-rack',
    passFeedback:
      'Mastered — streaming-safe peak ceiling with clean, punchy transient recovery.',
    failFeedback:
      'Refine ceiling, input drive, and release inside the Bonus Goal target window.',
  },
};
