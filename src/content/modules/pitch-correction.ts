import PitchCorrectionWidget from '../../components/widgets/PitchCorrectionWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const pitchCurveSvg = `<svg viewBox="0 0 640 190" role="img" aria-label="Comparison of raw drifting pitch, smooth natural retune, and stepped instant hard-tune against a scale grid" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="190" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Retune speed against a target musical scale</text>
  <line x1="40" y1="68" x2="600" y2="68" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="40" y1="112" x2="600" y2="112" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <path d="M40 120 Q120 116, 200 100 Q280 94, 360 74 Q460 72, 600 76" fill="none" stroke="#71717a" stroke-width="2" />
  <path d="M40 114 Q140 110, 220 90 Q300 76, 390 69 Q490 68, 600 68" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" />
  <path d="M40 112 L200 112 L200 68 L600 68" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <text x="140" y="164" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Uncorrected drift</text>
  <text x="320" y="164" text-anchor="middle" fill="#6ee7b7" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Natural retune (smooth)</text>
  <text x="500" y="164" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Instant hard-tune (snap)</text>
</svg>`;

export const pitchCorrectionLesson: Lesson = {
  id: 'pitch-correction-tuning',
  title: 'Pitch Correction',
  summary:
    'Guide drifting notes cleanly into a song’s key and scale while balancing natural expression against instant hard-tune effects.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: A slightly flat note',
      text: 'A singer holds a melody note slightly flat below the target pitch. Predict how pitch correction adjusts that note, and how fast it should move to sound natural.',
    },
    {
      kind: 'paragraph',
      text: 'Pitch correction shifts off-pitch notes toward the nearest allowed target note in a chosen musical key and scale. Producers and engineers insert pitch correction on vocal or monophonic instrument tracks, after timing edits and before heavy mixing, in any DAW either to polish minor intonation slips transparently or to craft a stylized robotic effect.',
    },
    {
      kind: 'paragraph',
      text: 'Key and Scale define which target notes are allowed, Retune Speed controls how fast drifting pitch snaps onto each target note, and Formant Shift preserves or reshapes vocal resonance character so corrected notes do not sound thin or chipmunk-like. This Widget demonstrates those exact behaviors live using a synthesized detuned formant vocal phrase.',
    },
    {
      kind: 'diagram',
      title: 'Uncorrected vs. Natural Retune vs. Hard-Tune',
      caption:
        'Moderate retune speed preserves expressive slides into each note, whereas 0 ms retune snaps instantly between stepped scale pitches.',
      svg: pitchCurveSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'When retune speed is set to instant/zero milliseconds, even tiny natural vibrato disappears into robotic, stair-stepped pitch-snapping. In practice, pitch correction should support a performance, not erase human expression.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Toggle between Natural and Hard-Tune (and Bypass Dry/Wet) while listening to the phrase below. Which setting feels most human, and when might the robotic sound be an intentional creative choice?',
    },
  ],
  widgets: [
    {
      id: 'pitch-correction-rack',
      title: 'Scale-Quantized Pitch Corrector',
      description:
        'Correct a synthesized detuned vocal phrase to a target key and scale while comparing natural retune speed against instant hard-tune.',
      component: PitchCorrectionWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'pitch-retune-speed-meaning',
      prompt: 'What does retune speed control on a pitch correction processor?',
      options: [
        {
          id: 'snap-speed',
          label: 'How quickly an off-pitch note moves onto the nearest target note in the scale',
          feedback:
            'Correct — slower speeds keep natural scoops and vibrato, while fast speeds lock sharply onto target pitches.',
        },
        {
          id: 'tempo-bpm',
          label: 'The song’s tempo in beats per minute',
          feedback:
            'Not quite — BPM sets rhythmic speed; retune speed sets how fast pitch glides toward a target note.',
        },
        {
          id: 'gate-threshold',
          label: 'The quiet noise level where background hum gets muted',
          feedback:
            'Not quite — muting silence belongs to a noise gate; retune speed governs pitch correction responsiveness.',
        },
      ],
      correctOptionId: 'snap-speed',
    },
    {
      id: 'pitch-instant-retune-effect',
      prompt: 'What sound does an instant (0 ms) retune speed create on a melody?',
      options: [
        {
          id: 'robotic-pitch-snap',
          label: 'A robotic, stepped "hard-tune" pitch-snap effect',
          feedback:
            'Correct — eliminating glide removes subtle human pitch variation and produces unmistakable stair-stepped jumps.',
        },
        {
          id: 'warm-tape-color',
          label: 'Warm analog tape saturation with extra low-end punch',
          feedback:
            'Not quite — harmonic warmth comes from saturation; instant retune snaps pitch transitions sharply.',
        },
        {
          id: 'cathedral-tail',
          label: 'A 4-second decaying cathedral reverb tail',
          feedback:
            'Not quite — long spatial tails come from reverb rather than pitch quantization.',
        },
      ],
      correctOptionId: 'robotic-pitch-snap',
    },
    {
      id: 'pitch-transfer-genre-choice',
      prompt:
        'You are mixing an acoustic singer-songwriter ballad in G Major and only want to gently tighten a few slightly flat phrases. Which setup fits best?',
      options: [
        {
          id: 'matching-key-moderate-speed',
          label: 'Set the processor to G Major with a moderate, natural retune speed',
          feedback:
            'Correct — matching the song’s key prevents wrong-note snaps, and moderate speed keeps vocal emotion intact.',
        },
        {
          id: 'wrong-key-zero-speed',
          label: 'Use A Minor with 0 ms retune speed for maximum correction power',
          feedback:
            'Not quite — choosing the wrong key pulls notes to jarring pitches, and 0 ms creates a robotic ballad artifact.',
        },
        {
          id: 'bypass-key-max-formant',
          label: 'Ignore key/scale and crank formant shift far upward',
          feedback:
            'Not quite — extreme formant shifting alters vocal character unnaturally without solving intonation.',
        },
      ],
      correctOptionId: 'matching-key-moderate-speed',
    },
    {
      kind: 'fill-in-blank',
      id: 'pitch-instant-retune-ms',
      prompt: 'What retune speed in milliseconds creates an instant hard-tune pitch snap?',
      numericAnswer: { target: 0, tolerance: 2 },
      unit: 'ms',
      placeholder: 'e.g. 0',
      correctFeedback:
        'Correct — 0 ms retune speed snaps notes instantaneously with zero natural glide.',
      incorrectFeedback:
        'Not quite — an instant hard-tune snap removes all glide time, setting retune speed to 0 ms.',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'pitch-correction-widget-challenge',
    title: 'Tune the vocal phrase transparently',
    prompt:
      'Switch Key to C and Scale to Major with a natural Retune Speed (35–130 ms) in the Scale-Quantized Pitch Corrector above, then verify.',
    widgetId: 'pitch-correction-rack',
    passFeedback:
      'Verified — drifting notes glide smoothly into C Major while preserving natural human expression.',
    failFeedback: 'Switch to C Major and raise retune speed into the natural range (35–130 ms).',
  },
};

export const pitchCorrectionModule: Module = {
  id: 'pitch-correction',
  title: 'Pitch Correction',
  description:
    'Guide drifting notes cleanly into key and scale while balancing natural expression against stylized hard-tune.',
  lessons: [pitchCorrectionLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'pitch-keeper',
      name: 'Pitch Keeper',
      description: 'Complete the Pitch Correction Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'pitch-correction-bonus',
    title: 'Invisible Vocal Retune',
    prompt:
      'Toggle Bonus Target on the Pitch Corrector, lock to C Major in Natural mode with Retune Speed 55–90 ms, and keep Formant Shift between 0.95× and 1.05×.',
    widgetId: 'pitch-correction-rack',
    passFeedback:
      'Mastered — drifting notes settle seamlessly into C Major while preserving natural formant character.',
    failFeedback:
      'Keep C Major, Natural mode, Retune Speed 55–90 ms, and Formant Shift between 0.95× and 1.05×.',
  },
};
