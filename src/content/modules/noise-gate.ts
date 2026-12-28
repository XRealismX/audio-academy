import NoiseGateWidget from '../../components/widgets/NoiseGateWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const gateEnvelopeSvg = `<svg viewBox="0 0 640 190" role="img" aria-label="Noise gate envelope graph showing closed silence, attack opening, hold phase, and smooth release fade below threshold" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="190" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Noise gate open/closed envelope across one chord</text>
  <line x1="36" y1="142" x2="604" y2="142" stroke="#3f3f46" stroke-width="1" />
  <line x1="36" y1="96" x2="604" y2="96" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="5 4" />
  <path d="M36 138 L156 138 L184 56 L360 56 L420 56 L516 138 L604 138" fill="none" stroke="#34d399" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />
  <text x="96" y="166" text-anchor="middle" fill="#a1a1aa" font-size="10" font-family="ui-sans-serif, system-ui, sans-serif">Closed (muted)</text>
  <text x="176" y="166" text-anchor="middle" fill="#6ee7b7" font-size="10" font-family="ui-sans-serif, system-ui, sans-serif">Attack</text>
  <text x="272" y="166" text-anchor="middle" fill="#6ee7b7" font-size="10" font-family="ui-sans-serif, system-ui, sans-serif">Open</text>
  <text x="390" y="166" text-anchor="middle" fill="#93c5fd" font-size="10" font-family="ui-sans-serif, system-ui, sans-serif">Hold</text>
  <text x="468" y="166" text-anchor="middle" fill="#fcd34d" font-size="10" font-family="ui-sans-serif, system-ui, sans-serif">Release</text>
</svg>`;

export const noiseGateLesson: Lesson = {
  id: 'noise-gate-cleanup',
  title: 'Noise Gate',
  summary:
    'Clean up hiss, hum, and mic bleed during quiet gaps using threshold, attack, hold, release, and gate range.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Guitar stops, hum keeps going',
      text: 'A guitarist finishes a chord and stops playing, but the amplifier hum keeps buzzing in the silence. Predict what a noise gate should do during those quiet gaps.',
    },
    {
      kind: 'paragraph',
      text: 'A noise gate mutes or attenuates a signal whenever its level drops below a chosen threshold. Mix engineers insert noise gates on noisy guitar amps, vocal takes with room hiss, or drum mics with cymbal bleed in any DAW so unwanted noise disappears between phrases without altering the loud performance itself.',
    },
    {
      kind: 'paragraph',
      text: 'Threshold sets the boundary between noise and wanted sound, Attack controls how swiftly the gate opens, Hold keeps the gate open briefly after a note dips so quiet sustains do not chatter, Release fades the gate closed smoothly, and Gate Range controls how many dB of attenuation apply when closed (soft reduction versus full silence).',
    },
    {
      kind: 'diagram',
      title: 'Noise Gate Envelope Stages',
      caption:
        'Once signal exceeds threshold, the gate opens rapidly, holds briefly after level drops, then fades closed smoothly over release time.',
      svg: gateEnvelopeSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'When release is set too fast on a gated vocal, the ends of words and breaths clip off abruptly, making the performance sound choppy and robotic. In practice, a well-tuned gate cleans up the silence between sounds so your whole mix feels tighter and quieter.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Toggle Bypass (Dry/Wet) while listening to the guitar chords and amp hum below. What disappeared during the gaps, and did any natural chord decay get cut short?',
    },
  ],
  widgets: [
    {
      id: 'noise-gate-rack',
      title: 'Guitar Hum Noise Gate',
      description:
        'Dial threshold, attack, hold, release, and range on electric guitar chords with background amp hum using a live envelope graph.',
      component: NoiseGateWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'noise-gate-below-threshold',
      prompt: 'What does a noise gate do when the incoming signal stays below the threshold?',
      options: [
        {
          id: 'mute-or-reduce',
          label: 'It mutes the signal or attenuates it by the gate range amount',
          feedback:
            'Correct — noise gates close during quiet gaps to suppress hiss, hum, or unwanted bleed.',
        },
        {
          id: 'boost-quiet-parts',
          label: 'It boosts quiet background hiss up to 0 dBFS',
          feedback:
            'Not quite — lifting quiet noise happens with excessive makeup gain; a gate pulls level down below threshold.',
        },
        {
          id: 'add-comb-filter',
          label: 'It adds a modulated jet-plane comb filter sweep',
          feedback:
            'Not quite — comb sweeps belong to flangers; a noise gate manages level around a threshold.',
        },
      ],
      correctOptionId: 'mute-or-reduce',
    },
    {
      id: 'noise-gate-fast-release',
      prompt: 'What happens when release is set too fast on a gated vocal track?',
      options: [
        {
          id: 'choppy-word-endings',
          label: 'Choppy, unnatural cut-offs at the ends of words and decaying notes',
          feedback:
            'Correct — longer release (plus brief hold) lets natural tails decay smoothly before closing.',
        },
        {
          id: 'infinite-reverb',
          label: 'Words ring out forever inside a large hall reverb',
          feedback:
            'Not quite — fast release cuts tails short rather than adding room reflections.',
        },
        {
          id: 'auto-key-snap',
          label: 'Off-key vocals snap automatically into tune',
          feedback:
            'Not quite — pitch snapping belongs to pitch correction; release controls how slowly a gate closes.',
        },
      ],
      correctOptionId: 'choppy-word-endings',
    },
    {
      id: 'noise-gate-transfer-drums',
      prompt:
        'A floor tom microphone captures loud cymbal bleed between hits. Full muting sounds unnatural — which gate adjustment helps most?',
      options: [
        {
          id: 'moderate-range-and-release',
          label: 'Reduce gate range moderately (for example -15 to -20 dB) with enough release for natural tom ring',
          feedback:
            'Correct — gentler range lowers bleed musically while preserving realistic room cohesion and tom decay.',
        },
        {
          id: 'zero-release-full-mute',
          label: 'Set range to -60 dB and release to 1 ms so hits slam shut immediately',
          feedback:
            'Not quite — instant full muting chops off low-end tom resonance and sounds artificial.',
        },
        {
          id: 'raise-threshold-above-tom',
          label: 'Raise threshold higher than the loudest tom hit',
          feedback:
            'Not quite — setting threshold above the wanted hits prevents the gate from opening when the tom plays.',
        },
      ],
      correctOptionId: 'moderate-range-and-release',
    },
    {
      kind: 'ordering',
      id: 'noise-gate-envelope-order',
      prompt: 'Order the noise gate envelope stages as a guitar chord plays and fades away.',
      items: [
        { id: 'release', label: 'Release (fades smoothly closed)' },
        { id: 'open', label: 'Open (full signal passes)' },
        { id: 'closed', label: 'Closed (hum muted below threshold)' },
        { id: 'hold', label: 'Hold (stays open briefly after dip)' },
        { id: 'attack', label: 'Attack (opens rapidly on pick transient)' },
      ],
      correctOrder: ['closed', 'attack', 'open', 'hold', 'release'],
      correctFeedback:
        'Spot on — closed → attack → open → hold → release preserves natural sustain while muting silence.',
      incorrectFeedback:
        'Trace the chord from silence: closed first, then attack opens, stays open, holds briefly, and releases closed.',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'noise-gate-widget-challenge',
    title: 'Mute the amp hum live',
    prompt:
      'Set Threshold between -32 and -18 dB, Release between 80 and 300 ms, and Range at -20 dB or deeper in the Guitar Hum Noise Gate above, then verify.',
    widgetId: 'noise-gate-rack',
    passFeedback:
      'Verified — amp hum disappears cleanly between chords while guitar tails decay naturally.',
    failFeedback: 'The gate still lets hum through or chops off chord tails too abruptly.',
  },
};

export const noiseGateModule: Module = {
  id: 'noise-gate',
  title: 'Noise Gate',
  description:
    'Suppress unwanted hiss, hum, and bleed between phrases while preserving natural note decays.',
  lessons: [noiseGateLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'clean-silence',
      name: 'Clean Silence',
      description: 'Complete the Noise Gate Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'noise-gate-bonus',
    title: 'Natural Amp Gate Tuning',
    prompt:
      'Toggle Bonus Target on the Guitar Hum Noise Gate and dial threshold -28 to -22 dB, attack ≤ 8 ms, hold 40–120 ms, release 120–240 ms, and range -22 to -35 dB.',
    widgetId: 'noise-gate-rack',
    passFeedback:
      'Mastered — tight transient opening, smooth hold/release decay, and musical hum reduction.',
    failFeedback:
      'Tune threshold, attack, hold, release, and range inside the natural-cleanup Bonus Goal window.',
  },
};
