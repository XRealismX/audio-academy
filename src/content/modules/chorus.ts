import ChorusWidget from '../../components/widgets/ChorusWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const chorusRoutingSvg = `<svg viewBox="0 0 640 184" role="img" aria-label="Chorus signal flow splitting dry center signal and two stereo LFO-modulated delayed voices" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="184" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Stereo chorus parallel signal path (15–35 ms delays)</text>
  <path d="M56 92 L180 92 L584 92" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" />
  <path d="M180 92 L228 54 L460 54 L512 92" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <path d="M180 92 L228 130 L460 130 L512 92" fill="none" stroke="#f472b6" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <text x="344" y="42" text-anchor="middle" fill="#93c5fd" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Left delayed voice (LFO pitch + time drift)</text>
  <text x="344" y="154" text-anchor="middle" fill="#f9a8d4" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Right delayed voice (offset LFO drift)</text>
  <text x="112" y="114" text-anchor="middle" fill="#6ee7b7" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Mono in</text>
  <text x="556" y="114" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Wide out</text>
</svg>`;

export const chorusLesson: Lesson = {
  id: 'chorus-width',
  title: 'Chorus',
  summary:
    'Turn one mono voice into a lush, wide ensemble using subtly modulated delay copies panned across stereo.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Two singers on the same note',
      text: 'Two singers performing the same melody never match perfectly in timing or pitch. Predict how that tiny human mismatch changes the sound compared to one singer alone.',
    },
    {
      kind: 'paragraph',
      text: 'Chorus duplicates a signal, delays the copies by roughly 15–35 ms, gently modulates their timing (creating subtle pitch shifts), and mixes them back across the stereo field. Mix engineers use chorus on guitars, keys, synths, and backing vocals, typically after EQ and compression, in any DAW to create lush width, thickness, and shimmer.',
    },
    {
      kind: 'paragraph',
      text: 'Modulation rate controls how fast the copies drift, modulation depth sets how far timing and pitch swing, base delay separates copies cleanly from the dry signal without turning into distinct echoes, and wet/dry mix blends subtle ensemble widening versus a pronounced effect.',
    },
    {
      kind: 'diagram',
      title: 'Parallel Stereo Chorus Routing',
      caption:
        'Summing the dry center voice with two slightly offset, LFO-modulated delayed voices creates natural ensemble width.',
      svg: chorusRoutingSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'When chorus depth is pushed too high on a lead vocal, pitch swings wildly and sounds out of tune and seasick. In practice, chorus shines when making one voice feel like a group; keep it subtle on leads so focus stays locked on the melody.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Switch Bypass (Dry/Wet) while listening to the mono electric guitar below. Where does the sound appear to move across the speakers, and how wide does it feel?',
    },
  ],
  widgets: [
    {
      id: 'chorus-stereo-rack',
      title: 'Stereo Modulation Chorus',
      description:
        'Widen a mono electric guitar with dual LFO-modulated delayed voices across stereo.',
      component: ChorusWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'chorus-how-width-works',
      prompt: 'How does chorus create a thicker, wider sound from a single mono track?',
      options: [
        {
          id: 'modulated-copies',
          label: 'It slightly modulates the timing and pitch of duplicated signals and mixes them back in stereo',
          feedback:
            'Correct — subtle pitch and timing variations mimic multiple performers playing together.',
        },
        {
          id: 'hard-limit-peaks',
          label: 'It clamps every peak flat at -1 dBFS with a brick-wall limiter',
          feedback:
            'Not quite — limiting controls loudness ceiling without creating stereo ensemble width.',
        },
        {
          id: 'cut-low-mids',
          label: 'It cuts everything below 200 Hz with a steep shelf filter',
          feedback:
            'Not quite — shelf filtering shapes tonal balance rather than adding modulated stereo copies.',
        },
      ],
      correctOptionId: 'modulated-copies',
    },
    {
      id: 'chorus-too-much-depth',
      prompt: 'What does excessive chorus depth typically cause on a lead vocal?',
      options: [
        {
          id: 'pitch-wobble',
          label: 'Pitch instability — the vocal wobbles and sounds out of tune',
          feedback:
            'Correct — large delay swings bend pitch noticeably and distract listeners from the melody.',
        },
        {
          id: 'tighter-silence',
          label: 'Complete silence between sung phrases',
          feedback:
            'Not quite — muting noise floor gaps is noise gating; high chorus depth causes pitch wobble.',
        },
        {
          id: 'clean-headroom',
          label: 'Zero distortion regardless of input clipping level',
          feedback:
            'Not quite — chorus modulates time and pitch rather than preventing digital clipping.',
        },
      ],
      correctOptionId: 'pitch-wobble',
    },
    {
      id: 'chorus-transfer-vs-volume',
      prompt:
        'A mono synth pad feels narrow in a chorus section. Why is subtle chorus different from simply turning the fader up +3 dB?',
      options: [
        {
          id: 'creates-stereo-motion',
          label: 'Chorus adds offset timing, pitch motion, and stereo spread instead of making the same mono point louder',
          feedback:
            'Correct — turning up volume only makes the pad louder down the center, whereas chorus builds lush width.',
        },
        {
          id: 'removes-harmonics',
          label: 'Chorus strips out all overtones above the fundamental',
          feedback:
            'Not quite — chorus preserves harmonic content while enriching stereo movement and detuned layering.',
        },
        {
          id: 'locks-to-scale',
          label: 'Chorus corrects flat notes to the nearest scale degree automatically',
          feedback:
            'Not quite — pitch quantization belongs to pitch correction; chorus intentionally introduces subtle detuning.',
        },
      ],
      correctOptionId: 'creates-stereo-motion',
    },
    {
      kind: 'true-false',
      id: 'chorus-width-vs-volume-tf',
      prompt: 'Chorus widens a mono guitar purely by turning its center volume up louder.',
      isTrue: false,
      correctionOptions: [
        {
          id: 'offset-modulated-voices',
          label: 'Chorus mixes stereo-panned, slightly delayed copies whose pitch and timing drift subtly.',
          feedback:
            'Exactly right — those modulated offset voices create natural ensemble width across the stereo field.',
        },
        {
          id: 'brickwall-boost',
          label: 'Chorus clamps the guitar at -1 dBFS using a fast limiter.',
          feedback:
            'Not quite — limiting controls peak ceiling without creating stereo ensemble width.',
        },
      ],
      correctCorrectionId: 'offset-modulated-voices',
      correctFeedback:
        'Nice catch — stereo widening requires offset modulated copies, not more center gain.',
      incorrectFeedback:
        'That statement is false — raising mono volume keeps the guitar centered; chorus adds modulated stereo copies.',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'chorus-widget-challenge',
    title: 'Widen the mono guitar live',
    prompt:
      'Set Rate around 0.4–2.2 Hz, Depth between 1.5 and 4.8 ms, and Wet/Dry Mix between 25% and 65% in the Stereo Modulation Chorus above, then verify.',
    widgetId: 'chorus-stereo-rack',
    passFeedback:
      'Verified — the guitar blossoms across stereo with zero distracting pitch wobble.',
    failFeedback: 'Adjust rate, depth, or wet/dry mix to achieve smooth widening without wobble.',
  },
};

export const chorusModule: Module = {
  id: 'chorus',
  title: 'Chorus',
  description:
    'Create lush ensemble width and thickness using subtly modulated stereo delay copies.',
  lessons: [chorusLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'stereo-widener',
      name: 'Stereo Widener',
      description: 'Complete the Chorus Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'chorus-bonus',
    title: 'Invisible Studio Doubler',
    prompt:
      'Toggle Bonus Target on the Stereo Modulation Chorus and dial rate 0.5–1.2 Hz, depth 2.0–3.5 ms, base delay 18–26 ms, and wet/dry mix 30%–45%.',
    widgetId: 'chorus-stereo-rack',
    passFeedback:
      'Mastered — subtle stereo doubling widens the guitar seamlessly with zero audible wobble.',
    failFeedback:
      'Tighten rate, depth, base delay, and wet/dry mix to match the studio-doubler Bonus Goal.',
  },
};
