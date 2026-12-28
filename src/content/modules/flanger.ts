import FlangerWidget from '../../components/widgets/FlangerWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const combFilteringSvg = `<svg viewBox="0 0 640 184" role="img" aria-label="Flanger comb-filtering peaks and deep notches sweeping across frequency" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="184" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Sweeping comb-filtering spectrum (short 0.5–10 ms delay)</text>
  <line x1="36" y1="140" x2="604" y2="140" stroke="#27272a" stroke-width="1" />
  <path d="M36 62 L92 134 L148 62 L204 134 L260 62 L316 134 L372 62 L428 134 L484 62 L540 134 L596 62" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <text x="320" y="166" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Alternating phase cancellations (notches) and reinforcements (peaks) sweep upward and downward</text>
</svg>`;

export const flangerLesson: Lesson = {
  id: 'flanger-comb-filtering',
  title: 'Flanger',
  summary:
    'Create dramatic jet-plane whooshes by sweeping a very short modulated-delay copy with controlled comb-filtering feedback.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Tiny shifting delay',
      text: 'Predict what happens when you mix a sound with a copy of itself delayed by only 1 to 10 milliseconds while that delay constantly sweeps longer and shorter.',
    },
    {
      kind: 'paragraph',
      text: 'A flanger mixes the dry signal with a very short modulated-delay copy (roughly 0.5–10 ms), causing alternating phase cancellations and reinforcements called comb filtering. Mix engineers place flanger on drum fills, guitars, or synth transitions in any DAW when a dramatic whoosh or jet-plane moment helps highlight a section change.',
    },
    {
      kind: 'paragraph',
      text: 'Because its delay time is much shorter than chorus (which uses ~15–35 ms), flanger creates sharper, swooping resonant peaks instead of subtle ensemble doubling. Rate controls sweep speed, depth controls sweep range, and feedback intensifies the metallic whistle of each comb peak.',
    },
    {
      kind: 'diagram',
      title: 'Comb-Filtering Peaks & Notches',
      caption:
        'A comb-shaped frequency response slides back and forth as the short delay time moves, producing the signature jet-plane whoosh.',
      svg: combFilteringSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'When feedback is cranked too high, comb peaks ring like harsh metallic sirens that fatigue the ear. In practice, flanger is a bold creative effect rather than an everyday utility, so reserve it for moments that deserve attention.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Toggle Bypass (Dry/Wet) on the drum fill below. How does the sweeping movement accentuate the fill, and does your feedback setting feel musical rather than piercing?',
    },
  ],
  widgets: [
    {
      id: 'flanger-sweep-rack',
      title: 'Stereo Comb Flanger',
      description:
        'Sweep a short modulated-delay copy with bounded feedback across a procedural drum fill.',
      component: FlangerWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'flanger-vs-chorus',
      prompt: 'How does a flanger primarily differ from a chorus effect?',
      options: [
        {
          id: 'shorter-delay-comb',
          label: 'Flanger uses much shorter delays (0.5–10 ms), producing sweeping comb-filtering resonance',
          feedback:
            'Correct — short delay times cause strong phase cancellation notches that sweep dramatically.',
        },
        {
          id: 'brickwall-ceiling',
          label: 'Flanger prevents master peaks from crossing 0 dBFS',
          feedback:
            'Not quite — ceiling protection belongs to limiters; flanger modulates very short delays.',
        },
        {
          id: 'tempo-echoes',
          label: 'Flanger produces discrete quarter-note canyon echoes',
          feedback:
            'Not quite — distinct echoes belong to delay, which operates at much longer times (tens to hundreds of ms).',
        },
      ],
      correctOptionId: 'shorter-delay-comb',
    },
    {
      id: 'flanger-high-feedback',
      prompt: 'What does pushing feedback too high on a flanger cause?',
      options: [
        {
          id: 'metallic-ringing',
          label: 'Harsh metallic ringing and exaggerated resonant peaks',
          feedback:
            'Correct — reinforcing comb peaks repeatedly turns a smooth whoosh into a sharp whistle.',
        },
        {
          id: 'quieter-noise-floor',
          label: 'Clean muting of background hum between hits',
          feedback:
            'Not quite — muting quiet passages is what a noise gate does; high flanger feedback adds ringing.',
        },
        {
          id: 'flat-eq-response',
          label: 'A completely flat, transparent frequency response',
          feedback:
            'Not quite — feedback makes the comb peaks and notches far steeper, not flatter.',
        },
      ],
      correctOptionId: 'metallic-ringing',
    },
    {
      id: 'flanger-transfer-arrangement',
      prompt:
        'You want subtle width on a lead acoustic guitar throughout an entire song versus a dramatic two-bar drum transition. Which pairing fits best?',
      options: [
        {
          id: 'chorus-guitar-flanger-transition',
          label: 'Use gentle chorus for ongoing guitar width and save flanger for the short drum transition',
          feedback:
            'Correct — chorus stays supportive across whole sections, while flanger excels as a focused spotlight effect.',
        },
        {
          id: 'heavy-flanger-everything',
          label: 'Run high-feedback flanger across the acoustic guitar and every drum track for the entire song',
          feedback:
            'Not quite — constant sweeping comb peaks fatigue listeners and blur pitch focus across the whole mix.',
        },
        {
          id: 'skip-both-clip',
          label: 'Hard-clip the transition instead because flanger only affects volume level',
          feedback:
            'Not quite — flanger sweeps comb-filtering resonances across frequency rather than merely shifting level.',
        },
      ],
      correctOptionId: 'chorus-guitar-flanger-transition',
    },
    {
      kind: 'fill-in-blank',
      id: 'flanger-comb-term',
      prompt: 'What term describes the sweeping peaks and phase-cancellation notches created by a flanger?',
      acceptedAnswers: ['comb filtering', 'comb filter', 'comb-filtering'],
      placeholder: 'e.g. two-word phrase',
      correctFeedback:
        'Correct — comb filtering creates the alternating notches and resonant peaks behind the jet-plane sweep.',
      incorrectFeedback:
        'Hint: look at the diagram caption above — the alternating peaks and notches are called comb filtering.',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'flanger-widget-challenge',
    title: 'Dial a musical jet sweep live',
    prompt:
      'Set Depth ≥ 2.0 ms, Rate 0.15–1.2 Hz, Feedback 25–65%, and Wet/Dry Mix 30–75% in the Stereo Comb Flanger above, then verify.',
    widgetId: 'flanger-sweep-rack',
    passFeedback:
      'Verified — the drum fill sweeps cleanly with musical comb-filtering resonance.',
    failFeedback: 'Adjust depth, rate, feedback, or mix to create a clean sweep without ringing.',
  },
};

export const flangerModule: Module = {
  id: 'flanger',
  title: 'Flanger',
  description:
    'Shape dramatic jet-plane sweeps and comb-filtering motion using very short modulated delays.',
  lessons: [flangerLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'jet-sweep',
      name: 'Jet Sweep',
      description: 'Complete the Flanger Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'flanger-bonus',
    title: 'Controlled Jet-Plane Transition',
    prompt:
      'Toggle Bonus Target on the Stereo Comb Flanger and dial rate 0.2–0.5 Hz, depth 2.8–4.4 ms, feedback 40%–58%, and wet/dry mix 45%–60%.',
    widgetId: 'flanger-sweep-rack',
    passFeedback:
      'Mastered — a slow, wide comb sweep elevates the fill without metallic ringing.',
    failFeedback:
      'Dial rate, depth, feedback, and wet/dry mix inside the Bonus Goal window.',
  },
};
