import LoudnessWidget from '../../components/widgets/LoudnessWidget.svelte';
import OscillatorWidget from '../../components/widgets/OscillatorWidget.svelte';
import WaveformWidget from '../../components/widgets/WaveformWidget.svelte';
import type { Lesson, Module } from '../../lib/content/schema';

const lowVsHighFrequencySvg = `<svg viewBox="0 0 640 216" role="img" aria-label="Comparison of a low-frequency sine wave and a high-frequency sine wave over the same time window" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="216" rx="10" fill="#18181b" />
  <text x="20" y="24" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Low frequency (2 cycles) — lower pitch</text>
  <line x1="20" y1="66" x2="620" y2="66" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <path d="M20 66 C70 36, 120 36, 170 66 S270 96, 320 66 S420 36, 470 66 S570 96, 620 66" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round" />
  <text x="20" y="128" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">High frequency (6 cycles) — higher pitch</text>
  <line x1="20" y1="170" x2="620" y2="170" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <path d="M20 170 C37 140, 53 140, 70 170 S103 200, 120 170 S153 140, 170 170 S203 200, 220 170 S253 140, 270 170 S303 200, 320 170 S353 140, 370 170 S403 200, 420 170 S453 140, 470 170 S503 200, 520 170 S553 140, 570 170 S603 200, 620 170" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" />
</svg>`;

const octaveDoublingSvg = `<svg viewBox="0 0 640 160" role="img" aria-label="Octave doubling from 110 Hz A2 to 220 Hz A3 to 440 Hz A4 to 880 Hz A5" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="160" rx="10" fill="#18181b" />
  <line x1="64" y1="88" x2="576" y2="88" stroke="#3f3f46" stroke-width="2" />
  <circle cx="80" cy="88" r="9" fill="#fbbf24" />
  <circle cx="240" cy="88" r="9" fill="#fbbf24" />
  <circle cx="400" cy="88" r="9" fill="#fbbf24" />
  <circle cx="560" cy="88" r="9" fill="#fbbf24" />
  <text x="80" y="118" text-anchor="middle" fill="#f4f4f5" font-size="13" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">110 Hz</text>
  <text x="80" y="136" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">A2</text>
  <text x="240" y="118" text-anchor="middle" fill="#f4f4f5" font-size="13" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">220 Hz</text>
  <text x="240" y="136" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">A3</text>
  <text x="400" y="118" text-anchor="middle" fill="#f4f4f5" font-size="13" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">440 Hz</text>
  <text x="400" y="136" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">A4</text>
  <text x="560" y="118" text-anchor="middle" fill="#f4f4f5" font-size="13" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">880 Hz</text>
  <text x="560" y="136" text-anchor="middle" fill="#a1a1aa" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">A5</text>
  <path d="M96 72 Q160 28 224 72" fill="none" stroke="#60a5fa" stroke-width="2" />
  <text x="160" y="42" text-anchor="middle" fill="#93c5fd" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">×2 (+1 octave)</text>
  <path d="M256 72 Q320 28 384 72" fill="none" stroke="#60a5fa" stroke-width="2" />
  <text x="320" y="42" text-anchor="middle" fill="#93c5fd" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">×2 (+1 octave)</text>
  <path d="M416 72 Q480 28 544 72" fill="none" stroke="#60a5fa" stroke-width="2" />
  <text x="480" y="42" text-anchor="middle" fill="#93c5fd" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">×2 (+1 octave)</text>
</svg>`;

const fourWaveformsSvg = `<svg viewBox="0 0 640 190" role="img" aria-label="Comparison of sine, triangle, square, and sawtooth waveforms each showing two full cycles" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="190" rx="10" fill="#18181b" />
  <line x1="28" y1="54" x2="268" y2="54" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="368" y1="54" x2="608" y2="54" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="28" y1="142" x2="268" y2="142" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <line x1="368" y1="142" x2="608" y2="142" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <text x="28" y="24" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Sine — fundamental only</text>
  <path d="M28 54 C48 24, 68 24, 88 54 S128 84, 148 54 S188 24, 208 54 S248 84, 268 54" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" />
  <text x="368" y="24" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Triangle — soft odd harmonics</text>
  <path d="M368 54 L398 32 L458 76 L488 54 L518 32 L578 76 L608 54" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <text x="28" y="112" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Square — strong odd harmonics</text>
  <path d="M28 142 L28 120 L88 120 L88 164 L148 164 L148 120 L208 120 L208 164 L268 164 L268 142" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
  <text x="368" y="112" fill="#a1a1aa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Sawtooth — all harmonics</text>
  <path d="M368 164 L488 120 L488 164 L608 120 L608 164" fill="none" stroke="#f472b6" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
</svg>`;

const amplitudeComparisonSvg = `<svg viewBox="0 0 640 184" role="img" aria-label="Comparison of low amplitude and high amplitude sine waves at the same frequency" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="640" height="184" rx="10" fill="#18181b" />
  <text x="20" y="22" fill="#fbbf24" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">High amplitude (taller peaks — louder)</text>
  <line x1="20" y1="92" x2="620" y2="92" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
  <path d="M20 92 C70 36, 120 36, 170 92 S270 148, 320 92 S420 36, 470 92 S570 148, 620 92" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" />
  <path d="M20 92 C70 71, 120 71, 170 92 S270 113, 320 92 S420 71, 470 92 S570 113, 620 92" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round" />
  <text x="20" y="170" fill="#60a5fa" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Low amplitude (shorter peaks — quieter, same pitch)</text>
</svg>`;

export const frequencyAndPitchLesson: Lesson = {
  id: 'frequency-and-pitch',
  title: 'Frequency & Pitch',
  summary:
    'Understand how repeating vibrations create sound, why frequency is measured in Hertz (Hz), and how doubling frequency produces an octave.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Faster vs. slower vibrations',
      text: 'Before reading the terms below, picture a guitar string or speaker cone vibrating slowly versus rapidly. Predict what changes in the sound you hear when it speeds up, does it get louder, longer, or higher?',
    },
    {
      kind: 'paragraph',
      text: 'Sound travels through air as repeating waves of compression and rarefaction. When a vibrating source completes one full back-and-forth motion, that is a single cycle. Frequency measures how many cycles happen every second, expressed in Hertz (Hz).',
    },
    {
      kind: 'paragraph',
      text: 'Pitch is how listeners and mix engineers perceive frequency across any acoustic instrument or digital audio source (roughly 20 Hz to 20,000 Hz for most human hearing). Faster vibrations make the sound higher, not louder or longer: bass notes around 60 Hz sound low, while crisp cymbal shimmer above 6,000 Hz sounds high. Understanding Hz helps you tune sources, spot low-end rumble, and communicate exact pitch regions without guessing.',
    },
    {
      kind: 'diagram',
      title: 'Low vs. High Frequency Over the Same Time Window',
      caption:
        'More cycles squeezed into the same span of time means a higher frequency in Hz and a higher perceived pitch.',
      svg: lowVsHighFrequencySvg,
    },
    {
      kind: 'callout',
      title: 'Pitch is logarithmic, not linear',
      text: 'Human pitch perception scales by ratio, so moving up one octave always doubles the frequency. Adding +110 Hz to 110 Hz doubles it to 220 Hz (a full octave jump), while adding +110 Hz to 880 Hz yields 990 Hz (just over two semitones). Because of this, EQ bands and musical pitch scales space frequencies logarithmically (by equal ratios or fractions of an octave), so sweeping a knob an equal distance across the scale sounds like a balanced shift in both low and high registers.',
    },
    {
      kind: 'diagram',
      title: 'Octave Doubling on the A Scale',
      caption:
        'Each time you multiply a note’s frequency by 2, the pitch rises by one octave.',
      svg: octaveDoublingSvg,
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'As you explore the Oscillator & Waveform Visualizer below, notice how you recognize a higher pitch from a lower one by ear and by cycle density. For a fresh check, start at 330 Hz and predict the exact frequency one octave higher before sweeping the slider up to confirm.',
    },
  ],
  widgets: [
    {
      id: 'oscillator-visualizer',
      title: 'Oscillator & Waveform Visualizer',
      description:
        'Sweep frequency in Hz to hear pitch change and watch the live waveform update in real time.',
      component: OscillatorWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'frequency-hertz-meaning',
      prompt: 'What does a sound wave’s frequency in Hertz (Hz) measure?',
      options: [
        {
          id: 'cycles-per-second',
          label: 'How many full vibration cycles occur per second',
          feedback: 'Correct: 1 Hz means one full cycle per second, and higher Hz means a higher pitch.',
        },
        {
          id: 'perceived-loudness',
          label: 'How loud the sound feels to the listener',
          feedback: 'Not quite: loudness relates to amplitude (commonly expressed in decibels), not Hertz.',
        },
        {
          id: 'speed-through-air',
          label: 'How fast the wave travels across a room',
          feedback: 'Not quite: the speed of sound depends on the medium (such as air temperature), not the frequency of the source.',
        },
        {
          id: 'note-duration',
          label: 'How long a note rings out before stopping',
          feedback: 'Not quite: duration is measured in seconds or beats; Hertz counts repeating cycles within each second.',
        },
      ],
      correctOptionId: 'cycles-per-second',
    },
    {
      id: 'octave-doubling-440-880',
      prompt: 'If you raise a tone from 440 Hz to 880 Hz, how does its pitch change?',
      options: [
        {
          id: 'one-octave-up',
          label: 'It rises by one octave',
          feedback: 'Correct: doubling frequency always moves the pitch up by one octave.',
        },
        {
          id: 'twice-as-loud',
          label: 'It becomes twice as loud without changing pitch',
          feedback: 'Not quite: frequency controls pitch, while amplitude controls loudness.',
        },
        {
          id: 'one-octave-down',
          label: 'It drops by one octave',
          feedback: 'Close, wrong direction, halving 440 Hz to 220 Hz drops an octave; doubling to 880 Hz raises it.',
        },
        {
          id: 'two-octaves-up',
          label: 'It rises by two octaves',
          feedback: 'Not quite: two octaves requires quadrupling the frequency (440 Hz × 4 = 1,760 Hz).',
        },
      ],
      correctOptionId: 'one-octave-up',
    },
  ],
  appliedChallenge: {
    kind: 'scenario',
    id: 'frequency-octave-studio-challenge',
    title: 'Match the octave harmonic',
    prompt: 'Pick the frequency that sits one octave above the fundamental guitar note.',
    scenario:
      'You are tuning a bright octave layer to sit cleanly one octave above a sustained 330 Hz guitar note (E4) without changing volume.',
    options: [
      {
        id: '660-hz',
        label: '660 Hz',
        feedback: 'Spot on — doubling 330 Hz gives 660 Hz, exactly one octave higher.',
      },
      {
        id: '440-hz',
        label: '440 Hz',
        feedback:
          'Not quite — adding +110 Hz does not produce an octave; pitch perception doubles by ratio (330 × 2 = 660 Hz).',
      },
      {
        id: '165-hz',
        label: '165 Hz',
        feedback:
          'Close, opposite direction — halving 330 Hz to 165 Hz drops the layer one octave below instead of above.',
      },
    ],
    correctOptionId: '660-hz',
  },
};

export const waveformsAndTimbreLesson: Lesson = {
  id: 'waveforms-and-timbre',
  title: 'Waveforms & Timbre',
  summary:
    'Hear and see why a sine, triangle, square, and sawtooth wave at the exact same pitch still have distinct tonal characters.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Same note, different sound',
      text: 'Before reading the terms below, imagine a piano and a guitar playing the exact same 220 Hz note at the same loudness. Predict why your ears can still tell them apart right away.',
    },
    {
      kind: 'paragraph',
      text: 'Two instruments playing the exact same 220 Hz note share the same fundamental frequency, yet you can instantly tell them apart because of waveform shape. That tonal color is called timbre. Whenever listeners or mix engineers compare sounds at identical pitch, whether acoustic instruments, voices, or synthesizers, timbre comes from which extra overtones (harmonics) ride above the fundamental frequency.',
    },
    {
      kind: 'diagram',
      title: 'Four Classic Waveforms (2 Cycles Each)',
      caption:
        'Each shape repeats at the exact same rate, so pitch is identical — only the harmonic recipe changes.',
      svg: fourWaveformsSvg,
    },
    {
      kind: 'callout',
      title: 'Harmonics shape brightness',
      text: 'A sine wave contains only the fundamental frequency. Triangle waves add soft odd harmonics, square waves carry strong odd harmonics for a hollow bite, and sawtooth waves include both even and odd harmonics for a bright, buzzy tone. What if you stack several bright, harmonic-rich sounds at the same time? Their upper harmonics pile up and compete for attention, reducing clarity. In practice, pairing simpler waveforms (sine or triangle) with richer ones (square or sawtooth) gives a mix natural contrast and separation.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'While toggling the Waveform Switcher below, notice which visual shape or tonal clue told each waveform apart while the 220 Hz pitch stayed locked. Next time you hear an unfamiliar synth or instrument playing a higher or lower note, try classifying it as pure (sine-like), soft (triangle-like), hollow (square-like), or bright and buzzy (sawtooth-like).',
    },
  ],
  widgets: [
    {
      id: 'waveform-switcher',
      title: 'Waveform Switcher',
      description:
        'Hold a constant 220 Hz pitch and toggle between sine, triangle, square, and sawtooth waves to compare timbre.',
      component: WaveformWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'waveform-pure-tone',
      prompt: 'Which waveform consists of a pure fundamental with no added overtones?',
      options: [
        {
          id: 'sine',
          label: 'A sine wave — fundamental with no added overtones',
          feedback: 'Correct: a sine wave is a single frequency with zero extra harmonics.',
        },
        {
          id: 'sawtooth',
          label: 'A sawtooth wave',
          feedback: 'Not quite: sawtooth waves are rich with both even and odd harmonics.',
        },
        {
          id: 'square',
          label: 'A square wave',
          feedback: 'Not quite: square waves carry strong odd harmonics that create a hollow tone.',
        },
        {
          id: 'triangle',
          label: 'A triangle wave',
          feedback: 'Close, though triangle waves still add soft odd harmonics above the fundamental.',
        },
      ],
      correctOptionId: 'sine',
    },
    {
      id: 'waveform-timbre-cause',
      prompt: 'Why does a square wave sound brighter and harsher than a sine wave at the same 220 Hz pitch?',
      options: [
        {
          id: 'harmonic-overtones',
          label: 'Its sharp corners add strong harmonic overtones above the fundamental',
          feedback: 'Correct: timbre comes from the extra harmonics riding above the shared fundamental pitch.',
        },
        {
          id: 'higher-frequency',
          label: 'It vibrates at a higher fundamental frequency',
          feedback: 'Not quite: both waves are at 220 Hz, so their fundamental pitch is identical.',
        },
        {
          id: 'longer-duration',
          label: 'Each cycle lasts longer than a sine cycle',
          feedback: 'Not quite: if the cycle lasted longer, the pitch would be lower.',
        },
      ],
      correctOptionId: 'harmonic-overtones',
    },
  ],
  appliedChallenge: {
    kind: 'scenario',
    id: 'timbre-layering-challenge',
    title: 'Pick a complementary bass layer',
    prompt: 'Choose the waveform pairing that keeps the low end clear beneath a bright lead.',
    scenario:
      'A dense synth lead already uses a buzzy sawtooth wave packed with even and odd upper harmonics. You need a solid low bass layer at 110 Hz that will not clash with the lead.',
    options: [
      {
        id: 'sine-sub',
        label: 'A pure sine wave at 110 Hz for clean fundamental weight',
        feedback:
          'Great choice — a sine wave anchors the low end without stacking extra upper harmonics against the lead.',
      },
      {
        id: 'second-saw',
        label: 'Another bright sawtooth wave with extra upper harmonics',
        feedback:
          'Not quite — stacking multiple sawtooth layers crowds the same upper harmonics and reduces mix clarity.',
      },
      {
        id: 'raise-pitch-only',
        label: 'A square wave raised two octaves up into the lead range',
        feedback:
          'Not quite — a bright square wave in the same octave adds competing hollow overtones right over the lead.',
      },
    ],
    correctOptionId: 'sine-sub',
  },
};

export const amplitudeAndLoudnessLesson: Lesson = {
  id: 'amplitude-and-loudness',
  title: 'Amplitude & Loudness',
  summary:
    'Connect wave height (amplitude) to perceived loudness while keeping frequency and pitch unchanged.',
  explainer: [
    {
      kind: 'callout',
      title: 'Picture this: Taller waves at the same pitch',
      text: 'Before reading the terms below, picture a sine wave growing twice as tall while its left-to-right cycle count stays completely fixed. Predict what changes in the sound: does it get higher in pitch, louder, or buzzier?',
    },
    {
      kind: 'paragraph',
      text: 'While frequency counts how fast a wave repeats left-to-right, amplitude measures how far the wave rises above and drops below its resting centerline. Listeners and mix engineers control amplitude across acoustic sources, digital audio channels, mix buses, and playback outputs whenever balancing level without changing tuning or tone: scaling amplitude from 0% (0.00, silent) to 100% (1.00, full output) moves more air pressure and generally sounds louder, not higher or buzzier.',
    },
    {
      kind: 'diagram',
      title: 'Low vs. High Amplitude at the Same Frequency',
      caption:
        'Both waves complete two full cycles in the same time window, so pitch stays constant while peak height changes loudness.',
      svg: amplitudeComparisonSvg,
    },
    {
      kind: 'callout',
      title: 'Amplitude vs. perceived loudness',
      text: 'What if you assume adding 40% amplitude always adds the same bump in loudness, or keep pushing amplitude past a system’s ceiling? Our ears do not perceive amplitude linearly, a move from 10% to 20% feels far more dramatic than 80% to 90%, and pushing peaks above full scale eventually distorts rather than staying cleanly louder. That is why mix engineers balance amplitude per source first, leave room below the ceiling, and use decibels (dB) next to match how human hearing actually works.',
    },
    {
      kind: 'callout',
      title: 'Listening note',
      text: 'Compare your opening prediction with what you hear as you slide the Amplitude & Loudness Control below from 20% to 80%: which visual clue on the waveform confirmed that loudness changed without shifting pitch or tone? Next, picture a bright sawtooth at 110 Hz moving from 15% to 60% amplitude with its frequency locked, predict what stays fixed, what changes, and why that +45% jump feels much larger than moving from 60% to 100%.',
    },
  ],
  widgets: [
    {
      id: 'loudness-control',
      title: 'Amplitude & Loudness Control',
      description:
        'Slide amplitude from silent to maximum output level to watch wave height and perceived loudness move together.',
      component: LoudnessWidget,
    },
  ],
  knowledgeChecks: [
    {
      id: 'amplitude-definition',
      prompt: 'What does a sound wave’s amplitude measure?',
      options: [
        {
          id: 'peak-displacement',
          label: 'Its peak displacement from the centerline',
          feedback: 'Correct: taller peaks above and below zero represent greater amplitude.',
        },
        {
          id: 'cycles-count',
          label: 'How many cycles finish each second',
          feedback: 'Not quite: cycles per second is frequency (Hz), which determines pitch.',
        },
        {
          id: 'harmonic-count',
          label: 'How many overtones sit above the fundamental',
          feedback: 'Not quite: overtone balance determines timbre rather than amplitude.',
        },
      ],
      correctOptionId: 'peak-displacement',
    },
    {
      id: 'amplitude-height-effect',
      prompt: 'If you keep frequency fixed and double a wave’s height on a visualizer, you hear:',
      options: [
        {
          id: 'louder-same-pitch',
          label: 'Higher amplitude and louder playback at the same pitch',
          feedback: 'Correct: changing height affects amplitude and loudness without changing frequency or pitch.',
        },
        {
          id: 'one-octave-higher',
          label: 'A pitch one octave higher',
          feedback: 'Not quite: doubling frequency raises pitch by an octave; doubling height increases amplitude.',
        },
        {
          id: 'different-waveform',
          label: 'A switch from a sine wave to a square wave',
          feedback: 'Not quite: scaling height uniformly leaves the wave shape and timbre intact.',
        },
      ],
      correctOptionId: 'louder-same-pitch',
    },
  ],
  appliedChallenge: {
    kind: 'scenario',
    id: 'amplitude-headroom-challenge',
    title: 'Predict a level change safely',
    prompt: 'Pick the outcome that matches what happens on a fixed-pitch synth tone.',
    scenario:
      'A 110 Hz sawtooth wave plays at 15% amplitude with frequency and waveform locked. You raise its amplitude slider to 60% while staying below the clipping ceiling.',
    options: [
      {
        id: 'louder-fixed-pitch-tone',
        label: 'It plays noticeably louder while pitch and sawtooth timbre stay unchanged',
        feedback:
          'Right — raising amplitude safely increases peak height and loudness without shifting pitch or waveform shape.',
      },
      {
        id: 'higher-and-brighter',
        label: 'It jumps up in pitch and becomes a brighter waveform',
        feedback:
          'Not quite — amplitude changes height and loudness alone; frequency sets pitch and waveform shape sets timbre.',
      },
      {
        id: 'same-as-60-to-100',
        label: 'It sounds the exact same step size as moving from 60% to 100%',
        feedback:
          'Not quite — human hearing is logarithmic, so multiplying 15% to 60% (4×) feels far bigger than 60% to 100%.',
      },
    ],
    correctOptionId: 'louder-fixed-pitch-tone',
  },
};

export const whatIsSoundModule: Module = {
  id: 'what-is-sound',
  title: 'What is Sound?',
  description:
    'Learn the core physics behind audio signals — frequency, waveforms, and amplitude — in a DAW-agnostic way.',
  lessons: [frequencyAndPitchLesson, waveformsAndTimbreLesson, amplitudeAndLoudnessLesson],
  completionAward: {
    xp: 100,
    badge: {
      id: 'sound-foundations',
      name: 'Sound Foundations',
      description: 'Complete every Lesson in the "What is Sound?" Module.',
    },
  },
  bonusChallenge: {
    kind: 'scenario',
    id: 'what-is-sound-bonus',
    title: 'Layered Synth Diagnosis',
    prompt: 'Diagnose which parameter change solves all three problems at once.',
    scenario:
      'A bass synth plays a bright sawtooth at 220 Hz and 80% amplitude. It sits an octave too high, crowds the vocal with upper harmonics, and blasts louder than the drums.',
    options: [
      {
        id: 'halve-sine-lower-amp',
        label: 'Halve frequency to 110 Hz, switch to a pure sine (or soft triangle), and reduce amplitude to ~40%',
        feedback:
          'Mastered — 110 Hz drops exactly one octave, a simpler waveform removes clashing harmonics, and lower amplitude pulls back loudness cleanly.',
      },
      {
        id: 'raise-square-raise-amp',
        label: 'Raise frequency to 440 Hz, switch to a square wave, and push amplitude to 95%',
        feedback:
          'Not quite — doubling frequency moves an octave higher, square adds harsh odd harmonics, and higher amplitude makes it louder still.',
      },
      {
        id: 'subtract-110-only',
        label: 'Keep the sawtooth at 80% amplitude and drop frequency by 50 Hz to 170 Hz',
        feedback:
          'Not quite — 170 Hz is not an octave below 220 Hz (half is 110 Hz), and neither the harmonic clutter nor the excessive loudness is fixed.',
      },
    ],
    correctOptionId: 'halve-sine-lower-amp',
  },
};
