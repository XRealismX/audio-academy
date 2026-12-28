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
];
