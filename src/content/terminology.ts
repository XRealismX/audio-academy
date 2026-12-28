import type { AudioTermDefinition } from '../lib/content/terminology';

export const AUDIO_TERMS: readonly AudioTermDefinition[] = [
  {
    id: 'hertz',
    term: 'Hertz',
    aliases: ['Hz'],
    definition:
      'The unit measuring frequency in full vibration cycles per second. Higher Hz values mean faster oscillation and higher pitch.',
    lessonId: 'frequency-and-pitch',
  },
  {
    id: 'pitch',
    term: 'Pitch',
    definition:
      'How high or low a musical note sounds to our ears, determined primarily by its fundamental frequency.',
    lessonId: 'frequency-and-pitch',
  },
  {
    id: 'octave',
    term: 'Octave',
    aliases: ['octaves'],
    definition:
      'The musical interval created when a frequency doubles or halves, producing the same note name higher or lower.',
    lessonId: 'frequency-and-pitch',
  },
  {
    id: 'waveform',
    term: 'Waveform',
    aliases: ['waveforms'],
    definition:
      'The repeating shape of a sound wave over time, showing both peak height and harmonic character.',
    lessonId: 'waveforms-and-timbre',
  },
  {
    id: 'timbre',
    term: 'Timbre',
    definition:
      'The tonal color that lets listeners distinguish instruments or waveforms even when they play the same pitch and loudness.',
    lessonId: 'waveforms-and-timbre',
  },
  {
    id: 'harmonics',
    term: 'Harmonics',
    aliases: ['harmonic', 'overtones', 'overtone'],
    definition:
      'Additional frequencies ringing above the fundamental frequency that shape brightness, buzz, and overall tone.',
    lessonId: 'waveforms-and-timbre',
  },
  {
    id: 'amplitude',
    term: 'Amplitude',
    definition:
      'How far a wave rises above and drops below its resting centerline, driving perceived loudness without changing pitch.',
    lessonId: 'amplitude-and-loudness',
  },
  {
    id: 'decibels',
    term: 'Decibels',
    aliases: ['decibel', 'dB'],
    definition:
      'A logarithmic ratio scale for audio level that aligns with human hearing: +6 dB roughly doubles amplitude and -6 dB roughly halves it.',
    lessonId: 'decibels',
  },
  {
    id: 'dbfs',
    term: 'dBFS',
    definition:
      'Decibels relative to digital full scale, where 0 dBFS is the ceiling and all clean digital signals sit at negative values.',
    lessonId: 'decibels',
  },
  {
    id: 'gain-staging',
    term: 'Gain Staging',
    definition:
      'Keeping signal levels healthy at every stage of a chain — well above the noise floor with safe margin below 0 dBFS.',
    lessonId: 'gain-staging',
  },
  {
    id: 'headroom',
    term: 'Headroom',
    definition:
      'The clean margin in dB between a signal’s highest peak and the 0 dBFS clipping ceiling.',
    lessonId: 'clipping-and-headroom',
  },
  {
    id: 'clipping',
    term: 'Clipping',
    aliases: ['hard clipping'],
    definition:
      'Distortion caused when a digital waveform exceeds 0 dBFS, flattening its peaks and introducing harsh harmonic grit.',
    lessonId: 'clipping-and-headroom',
  },
  {
    id: 'equalization',
    term: 'Equalization',
    aliases: ['EQ'],
    definition:
      'Adjusting the balance of specific frequency bands to shape tone, remove mud, and separate instruments in a mix.',
    lessonId: 'eq-equalization',
  },
  {
    id: 'q-factor',
    term: 'Q',
    definition:
      'The bandwidth control on a parametric EQ band: low Q shapes a wide range, while high Q targets a narrow frequency slice.',
    lessonId: 'eq-equalization',
  },
  {
    id: 'shelf-filter',
    term: 'Shelf Filter',
    aliases: ['shelf filters', 'low shelf', 'high shelf'],
    definition:
      'An EQ band that boosts or cuts all frequencies below (low shelf) or above (high shelf) a corner frequency.',
    lessonId: 'eq-equalization',
  },
  {
    id: 'resonance',
    term: 'Resonance',
    aliases: ['resonances'],
    definition:
      'A sharp energy buildup at a narrow frequency band, often emphasized by high-Q boosts or ringing feedback.',
    lessonId: 'eq-equalization',
  },
  {
    id: 'compression',
    term: 'Compression',
    aliases: ['compressor'],
    definition:
      'Reducing dynamic range by attenuating signal peaks above a set threshold so loud and quiet parts balance more evenly.',
    lessonId: 'compression-dynamics',
  },
  {
    id: 'threshold',
    term: 'Threshold',
    definition:
      'The signal level in dB where a dynamics processor (compressor, limiter, or gate) begins to act.',
    lessonId: 'compression-dynamics',
  },
  {
    id: 'ratio',
    term: 'Ratio',
    definition:
      'How strongly a compressor attenuates signal above threshold; 4:1 lets 1 dB through for every 4 dB of excess.',
    lessonId: 'compression-dynamics',
  },
  {
    id: 'attack',
    term: 'Attack',
    definition:
      'How quickly a processor reacts after a signal crosses the threshold, shaping transient punch.',
    lessonId: 'compression-dynamics',
  },
  {
    id: 'release',
    term: 'Release',
    definition:
      'How quickly a processor returns to its resting gain after the signal drops back below threshold.',
    lessonId: 'compression-dynamics',
  },
  {
    id: 'makeup-gain',
    term: 'Makeup Gain',
    definition:
      'Output gain applied after compression or saturation to restore perceived loudness once peaks are controlled.',
    lessonId: 'compression-dynamics',
  },
  {
    id: 'gain-reduction',
    term: 'Gain Reduction',
    aliases: ['GR'],
    definition:
      'The amount in dB that a compressor or limiter is actively turning a signal down at any moment.',
    lessonId: 'compression-dynamics',
  },
  {
    id: 'reverb',
    term: 'Reverb',
    definition:
      'Decaying acoustic reflections that place a dry signal inside a simulated room, plate, hall, or large space.',
    lessonId: 'reverb-space',
  },
  {
    id: 'predelay',
    term: 'Predelay',
    definition:
      'The short gap in milliseconds before reverb reflections begin, keeping dry vocals clear and upfront.',
    lessonId: 'reverb-space',
  },
  {
    id: 'decay-time',
    term: 'Decay Time',
    definition:
      'How long a reverb tail continues ringing before fading out into silence.',
    lessonId: 'reverb-space',
  },
  {
    id: 'wet-dry-mix',
    term: 'Wet/Dry Mix',
    definition:
      'The balance between the unprocessed direct signal (dry) and the effected output (wet).',
    lessonId: 'reverb-space',
  },
  {
    id: 'diffusion',
    term: 'Diffusion',
    definition:
      'How densely individual reflections blend together to form a smooth reverb tail.',
    lessonId: 'reverb-space',
  },
  {
    id: 'delay',
    term: 'Delay',
    definition:
      'A time-based effect that plays back repeating copies of a signal at set intervals or note divisions.',
    lessonId: 'delay-echoes',
  },
  {
    id: 'feedback',
    term: 'Feedback',
    definition:
      'Routing a portion of an effect’s output back into its input to control echo repeats or flanger resonance.',
    lessonId: 'delay-echoes',
  },
  {
    id: 'slapback',
    term: 'Slapback',
    definition:
      'A very short single echo (around 80–120 ms) that adds vintage depth and thickness without long tails.',
    lessonId: 'delay-echoes',
  },
  {
    id: 'tempo-sync',
    term: 'Tempo Sync',
    definition:
      'Locking delay timing to musical note divisions derived from the song’s BPM.',
    lessonId: 'delay-echoes',
  },
  {
    id: 'ping-pong-delay',
    term: 'Ping-Pong Delay',
    definition:
      'A stereo delay mode whose repeating echoes alternate cleanly between left and right channels.',
    lessonId: 'delay-echoes',
  },
  {
    id: 'saturation',
    term: 'Saturation',
    definition:
      'Gentle harmonic distortion and soft peak rounding that adds analog-style warmth, body, and presence.',
    lessonId: 'saturation-harmonics',
  },
  {
    id: 'drive',
    term: 'Drive',
    definition:
      'The input gain pushing a signal harder into saturation or limiting to increase harmonic coloration.',
    lessonId: 'saturation-harmonics',
  },
  {
    id: 'soft-clipping',
    term: 'Soft Clipping',
    definition:
      'Gradually rounding waveform peaks instead of chopping them flat, producing smoother harmonic overtones.',
    lessonId: 'saturation-harmonics',
  },
  {
    id: 'chorus',
    term: 'Chorus',
    definition:
      'Thickening and widening a sound by mixing it with slightly delayed, pitch-modulated copies across stereo.',
    lessonId: 'chorus-width',
  },
  {
    id: 'modulation-rate',
    term: 'Modulation Rate',
    definition:
      'How fast an LFO sweeps a chorus, flanger, or other time-based modulation parameter (in Hz).',
    lessonId: 'chorus-width',
  },
  {
    id: 'modulation-depth',
    term: 'Modulation Depth',
    definition:
      'How wide the LFO swings delay time or pitch in a modulation effect such as chorus or flanger.',
    lessonId: 'chorus-width',
  },
  {
    id: 'flanger',
    term: 'Flanger',
    definition:
      'A dramatic sweeping effect created by mixing a signal with a very short (0.5–10 ms) modulated-delay copy.',
    lessonId: 'flanger-comb-filtering',
  },
  {
    id: 'comb-filtering',
    term: 'Comb Filtering',
    definition:
      'A comb-like series of frequency peaks and notches caused by summing a signal with a very short delayed copy.',
    lessonId: 'flanger-comb-filtering',
  },
  {
    id: 'noise-gate',
    term: 'Noise Gate',
    definition:
      'A dynamics processor that mutes or attenuates signal whenever it falls below a chosen threshold.',
    lessonId: 'noise-gate-cleanup',
  },
  {
    id: 'hold',
    term: 'Hold',
    definition:
      'The brief pause a noise gate stays open after level drops below threshold before release begins closing it.',
    lessonId: 'noise-gate-cleanup',
  },
  {
    id: 'gate-range',
    term: 'Gate Range',
    definition:
      'The maximum attenuation in dB applied when a noise gate closes, from subtle reduction to full muting.',
    lessonId: 'noise-gate-cleanup',
  },
  {
    id: 'limiter',
    term: 'Limiter',
    definition:
      'Brick-wall dynamics control that prevents peaks from crossing a ceiling so overall loudness can rise safely.',
    lessonId: 'limiter-loudness',
  },
  {
    id: 'ceiling',
    term: 'Ceiling',
    definition:
      'The maximum allowed peak level at the output of a limiter (such as -1.0 dBFS or -1.0 dBTP).',
    lessonId: 'limiter-loudness',
  },
  {
    id: 'true-peak',
    term: 'True Peak',
    aliases: ['dBTP'],
    definition:
      'An estimate of inter-sample peak height after digital-to-analog reconstruction, typically targeted around -1.0 dBTP.',
    lessonId: 'limiter-loudness',
  },
  {
    id: 'pitch-correction',
    term: 'Pitch Correction',
    definition:
      'Shifting drifting vocal or monophonic instrument notes toward target pitches inside a chosen key and scale.',
    lessonId: 'pitch-correction-tuning',
  },
  {
    id: 'retune-speed',
    term: 'Retune Speed',
    definition:
      'How quickly pitch correction pulls an off-pitch note toward its target scale pitch — slow for natural feel, 0 ms for robotic snap.',
    lessonId: 'pitch-correction-tuning',
  },
  {
    id: 'formant',
    term: 'Formant',
    aliases: ['formants'],
    definition:
      'The resonant frequency peaks of a voice or instrument body that define tonal character independent of pitch.',
    lessonId: 'pitch-correction-tuning',
  },
];
