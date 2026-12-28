import ReverbWidget from '../../components/widgets/ReverbWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const reverbTimelineSvg = `<svg viewBox="0 0 640 190" role="img" aria-label="Reverb timeline showing dry hit, predelay gap, early reflections, and smooth decay tail" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="190" rx="10" fill="#18181b" />
  <text x="24" y="26" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Time response of a sound inside a physical room</text>
  <line x1="32" y1="142" x2="608" y2="142" stroke="#3f3f46" stroke-width="1" />
  <path d="M56 142 L56 54" fill="none" stroke="#34d399" stroke-width="4" stroke-linecap="round" />
  <path d="M132 142 L132 86 L154 142 L154 78 L178 142 L178 96" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round" />
  <path d="M196 142 L196 74 Q340 130, 588 142" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" />
  <text x="56" y="166" text-anchor="middle" fill="#6ee7b7" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Dry</text>
  <text x="96" y="166" text-anchor="middle" fill="#a1a1aa" font-size="10" font-family="ui-sans-serif, system-ui, sans-serif">Predelay</text>
  <text x="166" y="166" text-anchor="middle" fill="#93c5fd" font-size="10" font-family="ui-sans-serif, system-ui, sans-serif">Early reflections</text>
  <text x="392" y="166" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Decay tail (diffusion)</text>
</svg>`;

export const reverbLesson: Lesson = {
  id: 'reverb-space',
  title: 'Reverb',
  summary:
    'Place dry sounds inside virtual physical spaces using decay time, predelay, room size, diffusion, and wet/dry mix.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Bathroom vs. empty gym',
      text: 'Imagine clapping your hands once inside a tiny tiled bathroom versus a huge empty gymnasium. Predict how the reflected sound differs in length and clarity.',
    },
    {
      kind: 'paragraph',
      text: 'Reverb simulates the thousands of decaying reflections a sound creates inside a physical space. Mix engineers commonly run reverb on a send/aux return (or as an insert on individual sound sources) after EQ and dynamics in any DAW to create front-to-back depth, glue dry recordings together, and evoke atmosphere.',
    },
    {
      kind: 'paragraph',
      text: 'Predelay creates a short silent gap before reflections begin so the dry vocal hits first and stays intelligible. Decay time controls how long the tail rings out, room size adjusts perceived dimensions, diffusion controls reflection density (shaped automatically by each room preset below), and wet/dry mix balances the direct sound against the room.',
    },
    {
      kind: 'diagram',
      title: 'Anatomy of a Reverb Response',
      caption:
        'A dry transient arrives first, followed by the predelay gap, distinct early reflections, and a dense decaying reverb tail.',
      svg: reverbTimelineSvg,
    },
    {
      kind: 'callout',
      title: 'Where it can go wrong',
      text: 'If you put a very long decay at high wet mix on a fast, wordy vocal, syllables smear into one another and lose intelligibility. In practice, reverb tells the listener where the performance is happening: an intimate small room up close versus a distant hall or church.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Toggle Bypass (Dry/Wet) while listening to the vocal below. Notice which version feels closer to your ears and which feels set farther back inside the room.',
    },
  ],
  widgets: [
    {
      id: 'reverb-space-rack',
      title: 'Room & Hall Reverb',
      description:
        'Send a dry vocal through room presets with decay time, predelay, room size, and wet/dry mix controls.',
      component: ReverbWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'reverb-predelay-meaning',
      prompt: 'What does predelay control on a reverb processor?',
      options: [
        {
          id: 'gap-before-tail',
          label: 'The short time gap before the reverb reflections begin after the dry sound',
          feedback:
            'Correct — adding modest predelay lets upfront vocal consonants stay clear before the room blooms.',
        },
        {
          id: 'high-freq-boost',
          label: 'The brightness boost above 10 kHz applied to the dry signal',
          feedback:
            'Not quite — high-frequency boost is an EQ shelf; predelay shifts the timing onset of the reverb.',
        },
        {
          id: 'ceiling-limit',
          label: 'The maximum peak ceiling allowed on the master bus',
          feedback:
            'Not quite — peak ceilings belong to limiters; predelay sets when reflections start.',
        },
      ],
      correctOptionId: 'gap-before-tail',
    },
    {
      id: 'reverb-too-much-vocal',
      prompt: 'What happens when too much long reverb is applied to a fast lead vocal?',
      options: [
        {
          id: 'loss-of-clarity',
          label: 'Words blur together, causing loss of clarity and intelligibility',
          feedback:
            'Correct — overlapping tails mask consonants and push the vocal behind the accompaniment.',
        },
        {
          id: 'tighter-silence',
          label: 'Background noise between phrases disappears completely',
          feedback:
            'Not quite — muting silence is what a noise gate does; reverb fills silence with reflections.',
        },
        {
          id: 'pitch-quantization',
          label: 'Flat notes automatically snap into the song’s key',
          feedback:
            'Not quite — pitch correction handles intonation, while reverb controls spatial reflections.',
        },
      ],
      correctOptionId: 'loss-of-clarity',
    },
    {
      id: 'reverb-transfer-ballad-vs-rap',
      prompt:
        'A rapid spoken-word verse needs to stay crisp and upfront compared to a slow atmospheric ballad pad. Which choice works best?',
      options: [
        {
          id: 'short-decay-low-wet',
          label: 'Use a short decay with lower wet mix (and slight predelay) on the rapid verse',
          feedback:
            'Correct — tighter rooms and restraint keep fast articulation clear while pads handle lush long tails.',
        },
        {
          id: 'church-100-wet',
          label: 'Send the rapid verse 100% wet into a 4-second church reverb',
          feedback:
            'Not quite — a long 100% wet tail will smear fast words beyond recognition.',
        },
        {
          id: 'remove-predelay-boost-decay',
          label: 'Set predelay to 0 ms and triple the decay time so the words connect',
          feedback:
            'Not quite — removing predelay while lengthening decay pushes the verse further back and muddies clarity.',
        },
      ],
      correctOptionId: 'short-decay-low-wet',
    },
    {
      kind: 'matching',
      id: 'reverb-controls-match',
      prompt: 'Match each reverb parameter to the spatial cue it controls.',
      pairs: [
        {
          id: 'predelay',
          prompt: 'Predelay',
          answer: 'Silent gap separating dry words from reflections',
        },
        {
          id: 'decay',
          prompt: 'Decay time',
          answer: 'How long the reverb tail rings out',
        },
        {
          id: 'wet-mix',
          prompt: 'Wet/Dry mix',
          answer: 'Balance between direct sound and room reflections',
        },
      ],
      correctFeedback:
        'Exact match — balancing predelay, decay, and wet/dry mix places sounds cleanly front-to-back.',
      incorrectFeedback:
        'Review which parameter shifts reflection onset, which sets tail length, and which sets direct-vs-room blend.',
    },
  ],
  appliedChallenge: {
    kind: 'widget',
    id: 'reverb-widget-challenge',
    title: 'Add clear vocal space live',
    prompt:
      'Set a Plate or Hall decay (1.2–2.8 s), add 15–70 ms of predelay, and blend Wet/Dry Mix between 20% and 45% in the Room & Hall Reverb above, then verify.',
    widgetId: 'reverb-space-rack',
    passFeedback:
      'Verified — the vocal sits inside a wide, natural space while predelay keeps consonants clear.',
    failFeedback: 'The reverb tail still needs balanced decay, predelay, or wet/dry mix.',
  },
};

export const reverbModule: Module = {
  id: 'reverb',
  title: 'Reverb',
  description:
    'Create realistic depth and space while keeping lead sounds clear using decay time, predelay, and wet/dry balance.',
  lessons: [reverbLesson],
  completionAward: {
    xp: 50,
    badge: {
      id: 'space-designer',
      name: 'Space Designer',
      description: 'Complete the Reverb Module.',
    },
  },
  bonusChallenge: {
    kind: 'widget',
    id: 'reverb-bonus',
    title: 'Precision Plate & Hall Depth',
    prompt:
      'Toggle Bonus Target on the Room & Hall Reverb, pick Plate or Hall (decay 1.4–2.2 s, room size ≥ 0.55), set predelay 25–45 ms, and blend wet/dry mix at 22%–35%.',
    widgetId: 'reverb-space-rack',
    passFeedback:
      'Mastered — balanced decay, focused predelay, and restrained mix give the vocal studio depth without blurring lyrics.',
    failFeedback:
      'Refine preset, decay, predelay, or wet/dry mix to match the tighter Bonus Goal window.',
  },
};
