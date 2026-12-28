import ClippingWidget from '../../components/widgets/ClippingWidget.svelte';
import DecibelsWidget from '../../components/widgets/DecibelsWidget.svelte';
import GainStagingWidget from '../../components/widgets/GainStagingWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const linearVsDbSvg = `<svg viewBox="0 0 640 170" role="img" aria-label="Alignment of linear amplitude from 0.0 to 1.0 against decibels full scale from negative infinity to 0 dBFS" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="170" rx="10" fill="#18181b" />
  <line x1="48" y1="84" x2="592" y2="84" stroke="#3f3f46" stroke-width="2" />
  <text x="48" y="28" fill="#93c5fd" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Linear amplitude (0.0 to 1.0)</text>
  <text x="48" y="150" fill="#fbbf24" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Logarithmic decibels (dBFS)</text>
  <circle cx="48" cy="84" r="6" fill="#71717a" />
  <text x="48" y="64" text-anchor="middle" fill="#e4e4e7" font-size="12" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">0.00</text>
  <text x="48" y="114" text-anchor="middle" fill="#fbbf24" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">-∞ dB</text>
  <circle cx="102" cy="84" r="6" fill="#60a5fa" />
  <text x="102" y="64" text-anchor="middle" fill="#e4e4e7" font-size="12" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">0.10</text>
  <text x="102" y="114" text-anchor="middle" fill="#fbbf24" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">-20 dB</text>
  <circle cx="184" cy="84" r="6" fill="#60a5fa" />
  <text x="184" y="64" text-anchor="middle" fill="#e4e4e7" font-size="12" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">0.25</text>
  <text x="184" y="114" text-anchor="middle" fill="#fbbf24" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">-12 dB</text>
  <circle cx="320" cy="84" r="6" fill="#60a5fa" />
  <text x="320" y="64" text-anchor="middle" fill="#e4e4e7" font-size="12" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">0.50</text>
  <text x="320" y="114" text-anchor="middle" fill="#fbbf24" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">-6 dB</text>
  <circle cx="592" cy="84" r="6" fill="#fbbf24" />
  <text x="592" y="64" text-anchor="middle" fill="#e4e4e7" font-size="12" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">1.00</text>
  <text x="592" y="114" text-anchor="middle" fill="#fbbf24" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">0 dB</text>
</svg>`;

const gainStagingMeterSvg = `<svg viewBox="0 0 640 150" role="img" aria-label="Digital dBFS meter zones from -60 dBFS noise floor through -18 to -12 dBFS nominal target up to the 0 dBFS ceiling" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="150" rx="10" fill="#18181b" />
  <text x="40" y="30" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Signal level zones (dBFS)</text>
  <rect x="40" y="54" width="392" height="28" rx="4" fill="#27272a" />
  <rect x="432" y="54" width="56" height="28" fill="#10b981" />
  <rect x="488" y="54" width="56" height="28" fill="#3b82f6" />
  <rect x="544" y="54" width="56" height="28" rx="4" fill="#f59e0b" />
  <line x1="600" y1="46" x2="600" y2="90" stroke="#ef4444" stroke-width="3" />
  <text x="40" y="106" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">-60</text>
  <text x="432" y="106" text-anchor="middle" fill="#6ee7b7" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">-18</text>
  <text x="488" y="106" text-anchor="middle" fill="#93c5fd" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">-12</text>
  <text x="544" y="106" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">-6</text>
  <text x="600" y="106" text-anchor="middle" fill="#fca5a5" font-size="11" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">0 dBFS</text>
  <text x="236" y="130" text-anchor="middle" fill="#71717a" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Noise floor margin</text>
  <text x="460" y="130" text-anchor="middle" fill="#6ee7b7" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Nominal</text>
  <text x="544" y="130" text-anchor="middle" fill="#fcd34d" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Headroom</text>
</svg>`;

const cleanVsClippedSvg = `<svg viewBox="0 0 640 204" role="img" aria-label="Comparison of a clean two-cycle sine wave below the ceiling and a hard-clipped two-cycle wave flattened at 0 dBFS" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="204" rx="10" fill="#18181b" />
  <text x="20" y="22" fill="#6ee7b7" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Clean signal — peaks stay below 0 dBFS</text>
  <line x1="20" y1="34" x2="620" y2="34" stroke="#3f3f46" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="20" y1="60" x2="620" y2="60" stroke="#27272a" stroke-width="1" />
  <line x1="20" y1="86" x2="620" y2="86" stroke="#3f3f46" stroke-width="1" stroke-dasharray="4 4" />
  <path d="M20 60 C70 30, 120 30, 170 60 S270 90, 320 60 S420 30, 470 60 S570 90, 620 60" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" />
  <text x="20" y="114" fill="#fca5a5" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Hard-clipped signal — peaks flattened at 0 dBFS ceiling</text>
  <line x1="20" y1="126" x2="620" y2="126" stroke="#ef4444" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="20" y1="148" x2="620" y2="148" stroke="#27272a" stroke-width="1" />
  <line x1="20" y1="170" x2="620" y2="170" stroke="#ef4444" stroke-width="1" stroke-dasharray="4 4" />
  <path d="M20 148 L45 126 L145 126 L170 148 L195 170 L295 170 L320 148 L345 126 L445 126 L470 148 L495 170 L595 170 L620 148" fill="none" stroke="#f87171" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
</svg>`;

export const decibelsLesson: Lesson = {
  id: 'decibels',
  title: 'Decibels',
  summary:
    'See why audio engineers measure level in decibels (dB) instead of linear percentages, and learn what dBFS means in digital systems.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Halving a linear amplitude slider',
      text: 'Before reading the scale below, picture pulling a linear amplitude slider from 1.00 down to 0.50. Predict what that move should read on a decibel meter.',
    },
    {
      kind: 'paragraph',
      text: 'Human hearing spans a huge range of sound pressures, from a quiet whisper to a jet engine, so a linear scale crowds almost every quiet change into the bottom sliver. Listeners and mix engineers read decibels (dB) on digital audio meters, channel faders, and level displays across any DAW, mixer, plugin chain, or hardware interface whenever comparing or adjusting signal levels. Because dB compresses ratios logarithmically, equal moves in dB feel much closer to equal changes in loudness: +6 dB roughly doubles linear amplitude while -6 dB roughly halves it, and +20 dB multiplies amplitude by 10× while -20 dB cuts it to one-tenth.',
    },
    {
      kind: 'diagram',
      title: 'Linear Amplitude vs. dBFS Alignment',
      caption:
        'Halving linear amplitude from 1.00 to 0.50 is a -6 dB drop; dropping from 1.00 to 0.10 is -20 dB.',
      svg: linearVsDbSvg,
    },
    {
      kind: 'callout',
      title: 'What dBFS means',
      text: 'In digital audio, dBFS stands for "decibels relative to digital full scale." The absolute ceiling is 0 dBFS, and anything quieter is written as a negative number such as -24 dBFS or -6 dBFS. If you treat dB as a linear percentage and assume -6 dB removes only 6% of the signal, you actually cut linear amplitude roughly in half (about 50%), which throws off level matching and mix balance fast. Because negative dBFS readings follow the exact same ratios everywhere, you can compare levels consistently across any digital meter.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'In the Decibel Scale Explorer below, slide Linear Amplitude from its starting 50% up to 100% and back down to 25% while watching the decibel readout: what surprised you most about how differently the two scales moved? For a fresh check on a value not shown above, estimate what fraction of linear amplitude -18 dBFS represents and how many dB remain below 0 dBFS, then dial the Decibels (dBFS) slider to -18.0 dB to verify your intuition.',
    },
  ],
  widgets: [
    {
      id: 'decibel-explorer',
      title: 'Decibel Scale Explorer',
      description:
        'Move either the dBFS slider or the linear amplitude slider to hear and watch both scales move together.',
      component: DecibelsWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'db-6-rule',
      prompt: 'What does a change of about 6 dB (plus or minus) do to a signal?',
      options: [
        {
          id: 'double-or-halve',
          label: 'It roughly doubles or halves linear amplitude',
          feedback: 'Correct: +6 dB roughly doubles amplitude (×2) and -6 dB roughly halves it (×0.5).',
        },
        {
          id: 'one-octave',
          label: 'It shifts pitch by one octave',
          feedback: 'Not quite: octaves come from doubling frequency (Hz), not changing dB level.',
        },
        {
          id: 'ten-percent',
          label: 'It changes amplitude by exactly 6%',
          feedback: 'Not quite: dB is logarithmic, so -6 dB cuts amplitude to about 50%, not 94%.',
        },
      ],
      correctOptionId: 'double-or-halve',
    },
    {
      id: 'dbfs-meaning',
      prompt: 'In digital audio meters, what does dBFS stand for?',
      options: [
        {
          id: 'full-scale',
          label: 'Decibels relative to digital full scale (0 dBFS ceiling)',
          feedback: 'Correct: 0 dBFS is the highest clean sample value a digital system can represent.',
        },
        {
          id: 'frequency-shift',
          label: 'Decibels per frequency sweep',
          feedback:
            'Not quite — frequency sweeps measure pitch changes in Hz, whereas dBFS measures digital signal level relative to the 0 dBFS ceiling.',
        },
        {
          id: 'fast-sample',
          label: 'Decibels for fast speakers',
          feedback:
            'Not quite — dBFS describes digital signal levels rather than speaker speed; "FS" stands for Full Scale, the ceiling of digital audio.',
        },
      ],
      correctOptionId: 'full-scale',
    },
  ],
  appliedChallenge: {
    kind: 'scenario',
    id: 'db-ratio-estimate-challenge',
    title: 'Estimate a -12 dB drop',
    prompt: 'Choose the linear amplitude remaining after cutting a 1.00 signal by -12 dB.',
    scenario:
      'You are level-matching a backing track down by -12 dB relative to a full-scale 1.00 test tone to sit comfortably behind a lead vocal.',
    options: [
      {
        id: 'quarter-amp',
        label: 'About 0.25 (one quarter of the original linear amplitude)',
        feedback:
          'Exactly right — two -6 dB halvings equal -12 dB, reducing amplitude to 0.5 × 0.5 = 0.25.',
      },
      {
        id: 'eighty-eight',
        label: 'About 0.88 (only 12% lower than full scale)',
        feedback:
          'Not quite — decibels are logarithmic ratios, not percentages; -12 dB cuts far more than 12%.',
      },
      {
        id: 'silent-zero',
        label: '0.00 (completely muted)',
        feedback:
          'Not quite — 0.00 corresponds to -∞ dBFS; -12 dB is still clearly audible at roughly 25% amplitude.',
      },
    ],
    correctOptionId: 'quarter-amp',
  },
};

export const gainStagingLesson: Lesson = {
  id: 'gain-staging',
  title: 'Gain Staging',
  summary:
    'Balance signal levels across every stage so audio sits cleanly above the noise floor with room left below digital clipping.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Too quiet versus too loud',
      text: 'Before reading the meter guide below, imagine sending a vocal recording into a chain of audio processors. Predict what goes wrong when that input signal enters far too quietly compared with when it enters far too loud.',
    },
    {
      kind: 'paragraph',
      text: 'Gain staging is how mix engineers keep signal levels healthy at every input and output across any DAW, mixer, plugin chain, or hardware path. Before adding EQ, volume-leveling compression, or harmonic saturation, and between each stage afterward, engineers adjust input and output trim so average levels sit around -18 dBFS to -12 dBFS. Send a signal too quietly and background noise rises relative to the audio; send it too loud and sudden brief spikes (transient peaks) crash into the 0 dBFS ceiling.',
    },
    {
      kind: 'diagram',
      title: 'Healthy Levels Between Noise Floor and Ceiling',
      caption:
        'A nominal average near -18 dBFS to -12 dBFS leaves generous headroom for sudden peaks and processing.',
      svg: gainStagingMeterSvg,
    },
    {
      kind: 'callout',
      title: 'Consistent levels make every decision easier',
      text: 'What if you drive one stage too hot straight into the next processor instead of keeping levels balanced? Excess level compounds unwanted distortion or triggers uneven dynamics downstream, forcing you to fight level problems instead of shaping sound. When processors receive consistent input and output levels, you can judge tone changes honestly instead of being fooled by sudden jumps in loudness. Start by trimming each source into the healthy zone before reaching for tone processors.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'As you sweep Gain Trim in the Gain Staging Meter below from its starting +6.0 dB (-12.0 dBFS) up to +12.0 dB and +18.0 dB, compare the too-loud side of your opening prediction with the Healthy, Hot, and Clipping zones (this meter focuses on upper headroom and clipping rather than simulating a noise floor): which meter clue told you headroom was intact before clipping began? For a fresh check outside the diagram, suppose a bass recording enters a two-stage chain at -30 dBFS before an EQ and a compressor, roughly how much trim brings it into the -18 to -12 dBFS target, and what should you check leaving the EQ before it feeds the compressor?',
    },
  ],
  widgets: [
    {
      id: 'gain-staging-meter',
      title: 'Gain Staging Meter',
      description:
        'Adjust gain trim on a -18 dBFS source and watch the meter move from healthy headroom into hot and clipping zones.',
      component: GainStagingWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'gain-staging-balance',
      prompt: 'Good gain staging keeps your signal balanced between:',
      options: [
        {
          id: 'floor-and-ceiling',
          label: 'The noise floor and digital clipping at 0 dBFS',
          feedback: 'Correct: healthy levels stay cleanly above noise while leaving room below the ceiling.',
        },
        {
          id: 'bass-and-treble',
          label: 'Bass frequencies and treble frequencies',
          feedback:
            'Not quite — balancing bass and treble is frequency shaping (EQ), whereas gain staging manages signal level between noise and clipping.',
        },
        {
          id: 'left-and-right',
          label: 'The slowest and fastest tempos',
          feedback:
            'Not quite — tempo controls rhythm and timing rather than signal level; gain staging keeps levels between the noise floor and 0 dBFS.',
        },
      ],
      correctOptionId: 'floor-and-ceiling',
    },
    {
      id: 'gain-staging-nominal-reason',
      prompt: 'Why target an average level around -18 dBFS to -12 dBFS instead of hugging 0 dBFS?',
      options: [
        {
          id: 'headroom-room',
          label: 'It preserves headroom for processing and sudden transient peaks',
          feedback: 'Correct: leaving headroom prevents accidental clipping when peaks or effects add level.',
        },
        {
          id: 'raises-pitch',
          label: 'It raises the pitch of quiet instruments',
          feedback:
            'Not quite — targeting a lower nominal level does not change pitch; level and frequency are independent, and nominal targets preserve headroom against distortion.',
        },
        {
          id: 'removes-harmonics',
          label: 'It turns every waveform into a pure sine wave',
          feedback:
            'Not quite — lower gain does not strip waveforms down to sine waves; clean gain leaves the waveform shape intact.',
        },
      ],
      correctOptionId: 'headroom-room',
    },
  ],
  appliedChallenge: {
    kind: 'scenario',
    id: 'gain-staging-trim-challenge',
    title: 'Trim a quiet bass into the nominal zone',
    prompt: 'Select the input trim adjustment that lands the bass cleanly in the -18 to -12 dBFS window.',
    scenario:
      'A recorded bass guitar enters your channel strip averaging around -30 dBFS before heading into an EQ and compressor.',
    options: [
      {
        id: 'trim-plus-12-18',
        label: 'Apply +12 dB to +18 dB of input trim so it averages -18 to -12 dBFS',
        feedback:
          'Spot on — bringing the source up into the healthy nominal range gives both the EQ and compressor consistent headroom.',
      },
      {
        id: 'trim-plus-30',
        label: 'Boost +30 dB so the average rides right at 0 dBFS',
        feedback:
          'Not quite — averaging at 0 dBFS leaves zero headroom for transient peaks or processing boosts.',
      },
      {
        id: 'trim-minus-12',
        label: 'Cut another -12 dB down to -42 dBFS before processing',
        feedback:
          'Not quite — dropping further toward the noise floor reduces signal clarity and forces excessive makeup gain later.',
      },
    ],
    correctOptionId: 'trim-plus-12-18',
  },
};

export const clippingAndHeadroomLesson: Lesson = {
  id: 'clipping-and-headroom',
  title: 'Clipping & Headroom',
  summary:
    'Hear and see what happens when a signal exceeds 0 dBFS, flattening its peaks and adding harsh distortion.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Smooth peaks hitting a hard ceiling',
      text: 'Before reading the terms below, picture a smooth sine wave growing taller until its rounded peaks hit a strict digital ceiling that refuses to let them pass. Predict what happens to the shape and sound of that wave.',
    },
    {
      kind: 'paragraph',
      text: 'Engineers and producers watch the 0 dBFS ceiling in any digital audio system, DAW, mixer, or converter because digital numbers cannot store peaks above full scale. Whenever a signal tries to rise beyond 0 dBFS, the system chops the top and bottom flat, a distortion called hard clipping. Those flat edges create sharp corners packed with extra harmonics, adding harsh grit. Headroom is the clean margin in dB left between your highest peak and 0 dBFS to prevent unintended distortion.',
    },
    {
      kind: 'diagram',
      title: 'Clean Sine Wave vs. Hard-Clipped Wave',
      caption:
        'Flat tops and bottoms introduce sharp corners, filling a smooth tone with unwanted harmonic grit.',
      svg: cleanVsClippedSvg,
    },
    {
      kind: 'callout',
      title: 'Headroom is your safety margin',
      text: 'What if short, fast transients, like a drum hit or plucked string, spike above 0 dBFS even while an average meter looks completely safe? Those brief peaks still clip at the ceiling and roughen the sound. Keeping clean peak headroom preserves tone through downstream processing and mix summing: leave room below 0 dBFS on every signal, and pull back drive right away whenever peaks start to flatten.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'In the Clean vs. Clipped Signal below (220 Hz), compare the starting Clean (-6.0 dB) state with Clipped (+9.0 dB), then sweep Input Drive from -12.0 dB to +12.0 dB across the 0.0 dB ceiling: which visual clue on the waveform revealed clipping before you focused on the harsh overtones? For a fresh check, picture three unfamiliar signals: one with rounded peaks at -9 dBFS, another with rounded peaks at -3 dBFS, and a third with flat tops at 0 dBFS, which ones are clean, how many dB of headroom remain on each clean signal, and what separates the clipped wave from a loud clean wave?',
    },
  ],
  widgets: [
    {
      id: 'clipping-explorer',
      title: 'Clean vs. Clipped Signal',
      description:
        'Toggle between clean headroom (-6 dB) and hard-clipped overdrive (+9 dB), or sweep drive across the 0 dB ceiling.',
      component: ClippingWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'clipping-visual-effect',
      prompt: 'What happens to a sine wave when it hard clips?',
      options: [
        {
          id: 'peaks-flattened',
          label: 'Its peaks are flattened at 0 dBFS, adding harsh harmonic distortion',
          feedback: 'Correct: flattened peaks create sharp corners packed with extra harmonics.',
        },
        {
          id: 'drops-silent',
          label: 'It immediately fades to complete silence',
          feedback:
            'Not quite — crossing 0 dBFS does not mute the signal; hard clipping chops the peaks flat and adds harsh distortion instead.',
        },
        {
          id: 'pitch-doubles',
          label: 'Its fundamental pitch jumps up an octave',
          feedback:
            'Not quite — flattening peaks does not double the fundamental cycle rate or pitch; the pitch stays fixed while extra overtones are added.',
        },
      ],
      correctOptionId: 'peaks-flattened',
    },
    {
      id: 'headroom-definition',
      prompt: 'What is headroom in an audio signal chain?',
      options: [
        {
          id: 'distance-to-ceiling',
          label: 'The distance between the highest peak and 0 dBFS before clipping starts',
          feedback: 'Correct: headroom tells you how many dB of clean margin remain below the ceiling.',
        },
        {
          id: 'lowest-audible-hz',
          label: 'The lowest frequency human ears can hear',
          feedback:
            'Not quite — frequency in Hz describes pitch range, whereas headroom measures clean level margin in dB below 0 dBFS.',
        },
        {
          id: 'ring-out-duration',
          label: 'The length of time a sound rings out',
          feedback:
            'Not quite — ring-out duration describes decay time rather than signal level; headroom is clean dB margin below the clipping ceiling.',
        },
      ],
      correctOptionId: 'distance-to-ceiling',
    },
  ],
  appliedChallenge: {
    kind: 'scenario',
    id: 'clipping-meter-diagnosis-challenge',
    title: 'Identify clean headroom vs. hard clipping',
    prompt: 'Pick the diagnosis that correctly describes all three recorded waveforms.',
    scenario:
      'Take A has rounded peaks reaching -9 dBFS. Take B has rounded peaks reaching -3 dBFS. Take C has visibly flattened tops hitting 0 dBFS.',
    options: [
      {
        id: 'a-b-clean-c-clipped',
        label: 'Takes A (9 dB headroom) and B (3 dB headroom) are clean; Take C is hard-clipped',
        feedback:
          'Correct — rounded peaks below 0 dBFS retain clean headroom, while flattened tops at 0 dBFS indicate hard clipping.',
      },
      {
        id: 'only-a-clean',
        label: 'Only Take A is clean because anything above -6 dBFS clips automatically',
        feedback:
          'Not quite — digital clipping starts at 0 dBFS, so Take B at -3 dBFS still has 3 dB of clean headroom.',
      },
      {
        id: 'all-three-clean',
        label: 'All three are clean because flattened tops only mean a louder sine wave',
        feedback:
          'Not quite — flat tops at 0 dBFS add sharp corners and harsh unwanted harmonics from clipping.',
      },
    ],
    correctOptionId: 'a-b-clean-c-clipped',
  },
};

export const gainAndDecibelsModule: Module = {
  id: 'gain-and-decibels',
  title: 'Gain & Decibels',
  description:
    'Master decibels, gain staging, headroom, and clipping so your audio signals stay clean and controlled.',
  lessons: [decibelsLesson, gainStagingLesson, clippingAndHeadroomLesson],
  completionAward: {
    xp: 100,
    badge: {
      id: 'level-headed',
      name: 'Level Headed',
      description: 'Complete every Lesson in the "Gain & Decibels" Module.',
    },
  },
  bonusChallenge: {
    kind: 'scenario',
    id: 'gain-and-decibels-bonus',
    title: 'Two-Stage Gain Chain Rescue',
    prompt: 'Pick the gain-staging move that fixes both noise margin and peak clipping.',
    scenario:
      'A snare track enters an EQ at -30 dBFS (far too quiet), leaves the EQ with +22 dB of boost hitting +2 dBFS peaks (hard-clipping into the compressor), and the meter turns red.',
    options: [
      {
        id: 'trim-up-eq-down',
        label: 'Trim input up +12 to +18 dB (to ~-15 dBFS average), cut excessive EQ makeup so peaks stay near -6 dBFS',
        feedback:
          'Mastered — healthy input gain avoids noise buildup and trimming output back preserves ~6 dB of clean headroom before compression.',
      },
      {
        id: 'lower-input-more',
        label: 'Pull input trim down another -12 dB and leave the +22 dB EQ boost untouched',
        feedback:
          'Not quite — feeding an even quieter signal into a massive boost worsens the noise floor while leaving gain staging unbalanced.',
      },
      {
        id: 'keep-clipping-add-makeup',
        label: 'Leave the EQ clipping at +2 dBFS and add +6 dB makeup gain afterward',
        feedback:
          'Not quite — once peaks hard-clip above 0 dBFS, turning them up further only compounds harsh distortion.',
      },
    ],
    correctOptionId: 'trim-up-eq-down',
  },
};
