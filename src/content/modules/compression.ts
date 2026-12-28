import CompressionWidget from '../../components/widgets/CompressionWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const compressionCurveSvg = `<svg viewBox="0 0 640 200" role="img" aria-label="Compressor transfer curve comparing uncompressed 1:1 line against 4:1 compression above the threshold" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="200" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Input level vs. output level (4:1 ratio above threshold)</text>
  <line x1="80" y1="164" x2="540" y2="164" stroke="#3f3f46" stroke-width="1" />
  <line x1="80" y1="42" x2="80" y2="164" stroke="#3f3f46" stroke-width="1" />
  <line x1="290" y1="42" x2="290" y2="164" stroke="#52525b" stroke-width="1" stroke-dasharray="4 4" />
  <path d="M80 164 L520 44" fill="none" stroke="#52525b" stroke-width="2" stroke-dasharray="5 5" />
  <path d="M80 164 L290 107 L520 91" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />
  <text x="290" y="184" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Threshold</text>
  <text x="530" y="48" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">1:1</text>
  <text x="530" y="95" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">4:1</text>
</svg>`;

export const compressionLesson: Lesson = {
  id: 'compression-dynamics',
  title: 'Compression',
  summary:
    'Control dynamic range with threshold, ratio, attack, release, and makeup gain so loud peaks sit smoothly alongside quiet details.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Whisper to shout',
      text: 'A singer goes from a soft whisper to a loud shout in one phrase. Predict what a compressor should do during the quiet part versus the loud peak.',
    },
    {
      kind: 'paragraph',
      text: 'Compression reduces dynamic range by turning down audio that rises above a set threshold. Mix engineers insert compression on individual tracks, buses, or the master, commonly after corrective EQ, in any DAW or hardware rack to even out performances, tame stray peaks, glue instruments together, or shape punch and sustain.',
    },
    {
      kind: 'paragraph',
      text: 'Threshold sets the level where gain reduction starts, Ratio determines how firmly excess level is attenuated (4:1 means 4 dB above threshold leaves only 1 dB higher), Attack controls how quickly the compressor reacts to transients, Release sets how fast it recovers, and Makeup Gain lifts the whole signal back up once peaks are tamed.',
    },
    {
      kind: 'diagram',
      title: 'Static Compression Transfer Curve',
      caption:
        'Below threshold the signal passes unchanged (1:1). Above threshold, a 4:1 ratio bends the slope flatter so peaks rise more gently.',
      svg: compressionCurveSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'When attack is set too fast on a drum bus, the compressor clamps the very start of every hit, dulling the punch and flattening transients. In practice, compression shapes the feel, energy, and groove of a track, not just its volume meter.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Toggle Bypass (Dry/Wet) while playing the whisper-to-shout phrase below. What stayed consistent, what changed between the quiet and loud words, and which version feels steadier?',
    },
  ],
  widgets: [
    {
      id: 'compression-vocal-rack',
      title: 'Vocal Dynamics Compressor',
      description:
        'Dial threshold, ratio, attack, release, and makeup gain on a dynamic vocal phrase while watching the gain-reduction meter.',
      component: CompressionWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'compression-ratio-4-1',
      prompt: 'What does a compression ratio of 4:1 mean once a signal crosses the threshold?',
      options: [
        {
          id: 'four-to-one',
          label: 'For every 4 dB above threshold, the output rises by only 1 dB',
          feedback:
            'Correct — 4:1 reduces the amount above threshold to one-quarter of the excess.',
        },
        {
          id: 'four-times-louder',
          label: 'The compressor boosts the signal four times louder overall',
          feedback:
            'Not quite — compression attenuates peaks above threshold; makeup gain is what restores level afterward.',
        },
        {
          id: 'four-second-delay',
          label: 'The compressor waits 4 seconds before lowering volume',
          feedback:
            'Not quite — reaction timing is governed by attack and release (in milliseconds), not ratio.',
        },
      ],
      correctOptionId: 'four-to-one',
    },
    {
      id: 'compression-fast-attack-drums',
      prompt: 'What does an extremely fast attack typically do to drum transients?',
      options: [
        {
          id: 'dulls-punch',
          label: 'It clamps down on the initial hit, reducing and dulling the punch',
          feedback:
            'Correct — slower attacks let the initial transient snap through before gain reduction engages.',
        },
        {
          id: 'adds-reverb',
          label: 'It adds long room reflections after each snare hit',
          feedback:
            'Not quite — room reflections come from reverb; attack time sets how quickly gain reduction catches a peak.',
        },
        {
          id: 'raises-pitch',
          label: 'It shifts the drum pitch up by an octave',
          feedback:
            'Not quite — compression changes level over time rather than pitch or frequency.',
        },
      ],
      correctOptionId: 'dulls-punch',
    },
    {
      id: 'compression-transfer-bass',
      prompt:
        'A bass guitar plays evenly except for a few loud popped notes. Which approach evens it out cleanly?',
      options: [
        {
          id: 'catch-peaks-only',
          label: 'Set threshold so only the loud popped notes trigger gain reduction, then apply modest makeup gain',
          feedback:
            'Correct — leaving steady notes uncompressed preserves feel while bringing peaks back in line.',
        },
        {
          id: 'compress-everything-hard',
          label: 'Drop threshold all the way down with 16:1 ratio so every note is heavily reduced',
          feedback:
            'Not quite — clamping every note flattens groove and life instead of controlling only the loud pops.',
        },
        {
          id: 'cut-attack-to-zero',
          label: 'Skip threshold completely and turn makeup gain up by +12 dB',
          feedback:
            'Not quite — boosting without gain reduction makes the loud popped notes clip even sooner.',
        },
      ],
      correctOptionId: 'catch-peaks-only',
    },
    {
      kind: 'matching',
      id: 'compression-controls-match',
      prompt: 'Match each compressor control to its primary job.',
      pairs: [
        {
          id: 'threshold',
          prompt: 'Threshold',
          answer: 'Level where gain reduction begins',
        },
        {
          id: 'ratio',
          prompt: 'Ratio',
          answer: 'Strength of attenuation above the threshold',
        },
        {
          id: 'attack',
          prompt: 'Attack',
          answer: 'How fast gain reduction grabs a transient',
        },
        {
          id: 'release',
          prompt: 'Release',
          answer: 'How quickly gain returns to normal after a peak',
        },
      ],
      correctFeedback:
        'Spot on — knowing how Threshold, Ratio, Attack, and Release interact makes every compressor predictable.',
      incorrectFeedback:
        'Double-check which knob sets the trigger level, which scales reduction strength, and which two control timing.',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'compression-widget-challenge',
    title: 'Smooth the dynamic vocal live',
    prompt:
      'Dial Threshold (-30 to -14 dB), Ratio (3:1–5:1), Attack (≥ 8 ms), and Makeup Gain (+2 to +8 dB) in the Vocal Dynamics Compressor above, then verify.',
    widgetId: 'compression-vocal-rack',
    passFeedback:
      'Verified — loud peaks are tamed smoothly while consonants stay crisp and makeup gain lifts quiet details.',
    failFeedback: 'The compressor settings have not hit balanced vocal control yet.',
  },
};

export const compressionModule: Module = {
  id: 'compression',
  title: 'Compression',
  description:
    'Tame loud peaks, lift quiet details, and shape punch using threshold, ratio, attack, release, and makeup gain.',
  lessons: [compressionLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'dynamic-control',
      name: 'Dynamic Control',
      description: 'Complete the Compression Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'compression-bonus',
    title: 'Transparent Vocal Leveling',
    prompt:
      'Toggle Bonus Target on the Vocal Dynamics Compressor and dial threshold -24 to -18 dB, ratio 3:1–4.5:1, attack 12–28 ms, release 80–180 ms, and makeup gain +3 to +6 dB.',
    widgetId: 'compression-vocal-rack',
    passFeedback:
      'Mastered — smooth peak control with crisp consonants, natural release recovery, and matched output level.',
    failFeedback:
      'Keep dialing until threshold, ratio, attack, release, and makeup gain all sit inside the Bonus Goal window.',
  },
};
