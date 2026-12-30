import type { ProceduralSourceKind } from './proceduralSources';

export type PublicDomainLicenseKind = 'CC0 1.0 Universal' | 'Public Domain';
export type AttributionLicenseKind = 'CC-BY 4.0';
export type AudioLicenseKind = PublicDomainLicenseKind | AttributionLicenseKind;

export const ALLOWED_AUDIO_LICENSES: readonly AudioLicenseKind[] = [
  'CC0 1.0 Universal',
  'Public Domain',
  'CC-BY 4.0',
];

export const CC_BY_4_DEED_URL = 'https://creativecommons.org/licenses/by/4.0/';

interface BaseAudioCreditEntry {
  readonly id: ProceduralSourceKind;
  readonly label: string;
  readonly file: string;
  readonly defaultWidget: string;
  readonly author: string;
  readonly sourceUrls: readonly string[];
}

export type AudioCreditEntry =
  | (BaseAudioCreditEntry & {
      readonly license: PublicDomainLicenseKind;
      readonly attribution: null;
      readonly licenseUrl: null;
    })
  | (BaseAudioCreditEntry & {
      readonly license: AttributionLicenseKind;
      readonly attribution: string;
      readonly licenseUrl: string;
    });

export const AUDIO_CREDITS: readonly AudioCreditEntry[] = [
  {
    id: 'bass-vocal-mix',
    label: 'Bass + Vocal Mix',
    file: 'public/audio/samples/bass-vocal-mix.ogg',
    defaultWidget: 'EQ',
    author: 'Houstonbassdemo & Cary Bass-Deschenes (Wikimedia Commons)',
    license: 'CC-BY 4.0',
    licenseUrl: CC_BY_4_DEED_URL,
    attribution:
      'Electric bass by Houstonbassdemo & vocals by Cary Bass-Deschenes (CC-BY 4.0, Wikimedia Commons; edited and mixed)',
    sourceUrls: [
      'https://commons.wikimedia.org/wiki/File:Bass_played_with_a_pick.ogg',
      'https://commons.wikimedia.org/wiki/File:Singin%27_in_the_Rain.mp3',
    ],
  },
  {
    id: 'dynamic-vocal',
    label: 'Dynamic Vocal',
    file: 'public/audio/samples/dynamic-vocal.ogg',
    defaultWidget: 'Compression',
    author: 'Cary Bass-Deschenes (Wikimedia Commons)',
    license: 'CC-BY 4.0',
    licenseUrl: CC_BY_4_DEED_URL,
    attribution:
      'Vocals by Cary Bass-Deschenes (CC-BY 4.0, Wikimedia Commons; excerpted and level-contoured)',
    sourceUrls: ['https://commons.wikimedia.org/wiki/File:Singin%27_in_the_Rain.mp3'],
  },
  {
    id: 'dry-vocal',
    label: 'Dry Vocal',
    file: 'public/audio/samples/dry-vocal.ogg',
    defaultWidget: 'Reverb',
    author: 'Cary Bass-Deschenes (Wikimedia Commons)',
    license: 'CC-BY 4.0',
    licenseUrl: CC_BY_4_DEED_URL,
    attribution: 'Vocals by Cary Bass-Deschenes (CC-BY 4.0, Wikimedia Commons; excerpted)',
    sourceUrls: ['https://commons.wikimedia.org/wiki/File:Singin%27_in_the_Rain.mp3'],
  },
  {
    id: 'rhythmic-groove',
    label: 'Rhythmic Groove (120 BPM)',
    file: 'public/audio/samples/rhythmic-groove.ogg',
    defaultWidget: 'Delay',
    author: 'Maqsudjonpolatov (Nullsample Multitrack)',
    license: 'CC-BY 4.0',
    licenseUrl: CC_BY_4_DEED_URL,
    attribution:
      'Nullsample Multitrack stems (NULL-0001) by Maqsudjonpolatov (CC-BY 4.0; time-stretched to 120 BPM)',
    sourceUrls: ['https://huggingface.co/datasets/Maqsudjonpolatov/nullsample-multitrack'],
  },
  {
    id: 'mono-guitar',
    label: 'Mono Electric Guitar',
    file: 'public/audio/samples/mono-guitar.ogg',
    defaultWidget: 'Chorus',
    author: 'Julian-br (GuitarJam)',
    license: 'CC0 1.0 Universal',
    licenseUrl: null,
    attribution: null,
    sourceUrls: ['https://huggingface.co/datasets/Julian-br/GuitarJam'],
  },
  {
    id: 'thin-synth-bass',
    label: 'Synth Bass',
    file: 'public/audio/samples/thin-synth-bass.ogg',
    defaultWidget: 'Saturation',
    author: 'Maqsudjonpolatov (Nullsample Multitrack)',
    license: 'CC-BY 4.0',
    licenseUrl: CC_BY_4_DEED_URL,
    attribution:
      'Nullsample Multitrack 808 bass stem (SINE-WAVE7) by Maqsudjonpolatov (CC-BY 4.0; excerpted and low-passed)',
    sourceUrls: ['https://huggingface.co/datasets/Maqsudjonpolatov/nullsample-multitrack'],
  },
  {
    id: 'drum-fill',
    label: 'Drum Fill',
    file: 'public/audio/samples/drum-fill.ogg',
    defaultWidget: 'Flanger',
    author: 'imakepitart (Wikimedia Commons)',
    license: 'Public Domain',
    licenseUrl: null,
    attribution: null,
    sourceUrls: ['https://commons.wikimedia.org/wiki/File:Drums.ogg'],
  },
  {
    id: 'noisy-guitar',
    label: 'Noisy Guitar (Hum)',
    file: 'public/audio/samples/noisy-guitar.ogg',
    defaultWidget: 'Noise Gate',
    author: 'Julian-br (GuitarJam)',
    license: 'CC0 1.0 Universal',
    licenseUrl: null,
    attribution: null,
    sourceUrls: ['https://huggingface.co/datasets/Julian-br/GuitarJam'],
  },
  {
    id: 'master-mix',
    label: 'Master Mini-Mix',
    file: 'public/audio/samples/master-mix.ogg',
    defaultWidget: 'Limiter',
    author: 'Silver Wings, United States Air Force Band',
    license: 'Public Domain',
    licenseUrl: null,
    attribution: null,
    sourceUrls: [
      'https://commons.wikimedia.org/wiki/File:Dance_the_Night_Away_-_Silver_Wings_-_United_States_Air_Force_Band.mp3',
    ],
  },
];
