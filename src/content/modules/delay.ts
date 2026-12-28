import DelayWidget from '../../components/widgets/DelayWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const delayTapsSvg = `<svg viewBox="0 0 640 184" role="img" aria-label="Comparison of short slapback delay and rhythmic tempo-synced echoes decaying over time" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="184" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Delay repeat taps spaced over time</text>
  <line x1="36" y1="84" x2="604" y2="84" stroke="#27272a" stroke-width="1" />
  <path d="M56 84 L56 44" fill="none" stroke="#34d399" stroke-width="4" stroke-linecap="round" />
  <path d="M108 84 L108 58" fill="none" stroke="#60a5fa" stroke-width="3" stroke-linecap="round" />
  <text x="200" y="70" fill="#93c5fd" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Slapback — one short repeat for thickness</text>
  <line x1="36" y1="146" x2="604" y2="146" stroke="#27272a" stroke-width="1" />
  <path d="M56 146 L56 106" fill="none" stroke="#34d399" stroke-width="4" stroke-linecap="round" />
  <path d="M180 146 L180 116" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round" />
  <path d="M304 146 L304 126" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round" />
  <path d="M428 146 L428 134" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round" />
  <path d="M552 146 L552 140" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round" />
  <text x="320" y="170" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Tempo-synced rhythmic echoes (even grid spacing + feedback decay)</text>
</svg>`;

export const delayLesson: Lesson = {
  id: 'delay-echoes',
  title: 'Delay',
  summary:
    'Create rhythmic echoes, slapback thickness, and stereo ping-pong movement locked cleanly to a song’s tempo.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Canyon echo',
      text: 'You shout into a canyon and hear your voice echo back. Predict how the time gap between your shout and the echo changes as the canyon wall gets farther away.',
    },
    {
      kind: 'paragraph',
      text: 'Delay plays back one or more delayed copies of a signal at set intervals. Mix engineers place delay on sends or inserts, typically after EQ and dynamics, in any DAW to create rhythmic call-and-response patterns, stereo ping-pong movement, or clean depth without washing out a dry vocal.',
    },
    {
      kind: 'paragraph',
      text: 'Delay time sets the spacing between echoes in milliseconds or tempo-synced note divisions (such as 1/4, 1/8, or dotted 1/8). Feedback feeds part of the output back into the input to control how many repeats trail off, while wet/dry mix balances the echoes against the direct phrase.',
    },
    {
      kind: 'diagram',
      title: 'Slapback vs. Rhythmic Feedback Echoes',
      caption:
        'A short slapback creates a single thickening echo, while tempo-synced feedback builds evenly spaced decaying repeats.',
      svg: delayTapsSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'When feedback creeps toward 100%, echoes stop decaying and build into runaway, ever-louder chaos. In practice, delay serves two distinct musical roles: rhythmic energy locked tightly to tempo, or subtle spatial thickness via slapback.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Play the rhythmic groove below with Bypass toggled off and on. How does adding a tempo-synced eighth-note delay change the perceived bounce and pocket?',
    },
  ],
  widgets: [
    {
      id: 'delay-echo-rack',
      title: 'Tempo-Synced Stereo Delay',
      description:
        'Explore manual ms timing, BPM-synced divisions (1/4, 1/8, dotted 1/8, slapback), bounded feedback, and stereo ping-pong.',
      component: DelayWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'delay-feedback-role',
      prompt: 'What does the feedback control adjust on a delay effect?',
      options: [
        {
          id: 'repeat-count-decay',
          label: 'How many repeats occur and how loudly each echo decays',
          feedback:
            'Correct — feedback routes delayed output back to the input, shaping echo sustain and repeat count.',
        },
        {
          id: 'eq-width',
          label: 'The bandwidth of a peaking filter band',
          feedback:
            'Not quite — Q controls EQ bandwidth; feedback governs the number and decay of echo repeats.',
        },
        {
          id: 'room-predelay',
          label: 'Whether the track plays mono or at a fixed -18 dBFS ceiling',
          feedback:
            'Not quite — stereo routing and gain staging are separate settings; feedback controls repeating echo energy.',
        },
      ],
      correctOptionId: 'repeat-count-decay',
    },
    {
      id: 'delay-tempo-sync-meaning',
      prompt: 'What does syncing a delay to tempo mean?',
      options: [
        {
          id: 'musical-divisions',
          label: 'Setting delay time in musical note divisions (like 1/4, 1/8, or dotted 1/8) tied to BPM',
          feedback:
            'Correct — syncing locks repeat spacing directly to the song’s pulse so echoes groove naturally.',
        },
        {
          id: 'pitch-shift',
          label: 'Tuning every delayed echo to the nearest note in the song’s key',
          feedback:
            'Not quite — note quantization belongs to pitch correction; tempo sync locks timing to BPM.',
        },
        {
          id: 'infinite-feedback',
          label: 'Raising feedback to 100% so echoes never stop repeating',
          feedback:
            'Not quite — near-100% feedback causes runaway buildup rather than rhythmic tempo alignment.',
        },
      ],
      correctOptionId: 'musical-divisions',
    },
    {
      kind: 'scenario',
      id: 'delay-transfer-vocal-slapback',
      prompt: 'Which delay setting fits this retro vocal without cluttering the next lyric?',
      scenario:
        'You are mixing a brisk rockabilly lead vocal that sounds too dry and thin, but every line follows immediately after the previous one.',
      options: [
        {
          id: 'short-slapback-low-fb',
          label: 'A short slapback (~80–120 ms) with minimal feedback',
          feedback:
            'Correct — one tight echo adds instant vintage depth while keeping subsequent lyrics crisp.',
        },
        {
          id: 'half-note-high-fb',
          label: 'A half-note delay with 80% feedback',
          feedback:
            'Not quite — long echoes with heavy feedback overlap the next line and muddy the performance.',
        },
        {
          id: 'dotted-eighth-100-wet',
          label: 'A dotted eighth delay mixed 100% wet with no dry signal',
          feedback:
            'Not quite — removing the dry vocal shifts timing backward and weakens lyrical clarity.',
        },
      ],
      correctOptionId: 'short-slapback-low-fb',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'delay-widget-challenge',
    title: 'Lock rhythmic echoes to the groove',
    prompt:
      'Dial an eighth-note tempo-synced delay at 120 BPM with controlled feedback and a balanced wet/dry mix in the Tempo-Synced Stereo Delay above, then verify.',
    widgetId: 'delay-echo-rack',
    passFeedback:
      'Verified — clean eighth-note echoes bounce with the groove without runaway feedback buildup.',
    failFeedback: 'The delay timing, feedback, or mix is not locked to the rhythmic groove yet.',
  },
};

export const delayModule: Module = {
  id: 'delay',
  title: 'Delay',
  description:
    'Design rhythmic echoes, slapback thickness, and stereo ping-pong space synced to musical tempo.',
  lessons: [delayLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'echo-architect',
      name: 'Echo Architect',
      description: 'Complete the Delay Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'delay-bonus',
    title: 'Stereo Dotted-Eighth Pocket',
    prompt:
      'Toggle Bonus Target on the Tempo-Synced Stereo Delay, select Dotted 1/8 (375 ms at 120 BPM), enable Ping-Pong, set feedback 30%–50%, and mix 25%–40%.',
    widgetId: 'delay-echo-rack',
    passFeedback:
      'Mastered — wide stereo ping-pong repeats lock squarely to the dotted-eighth groove.',
    failFeedback:
      'Check Dotted 1/8 sync, Ping-Pong mode, feedback, and wet/dry mix against the Bonus Goal.',
  },
};
