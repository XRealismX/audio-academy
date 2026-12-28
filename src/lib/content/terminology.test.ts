import { describe, expect, it } from 'vitest';
import { MODULES } from '../../content';
import { AUDIO_TERMS } from '../../content/terminology';
import {
  tokenizeTerminology,
  validateTerminology,
  type AudioTermDefinition,
} from './terminology';

const REQUIRED_TERM_IDS = [
  'hertz',
  'pitch',
  'octave',
  'waveform',
  'timbre',
  'harmonics',
  'amplitude',
  'decibels',
  'dbfs',
  'gain-staging',
  'headroom',
  'clipping',
] as const;

describe('AUDIO_TERMS registry', () => {
  it('contains all required core terms and validates cleanly against MODULES', () => {
    expect(validateTerminology(AUDIO_TERMS, MODULES)).toEqual([]);

    const registeredIds = AUDIO_TERMS.map((entry) => entry.id);
    for (const requiredId of REQUIRED_TERM_IDS) {
      expect(registeredIds).toContain(requiredId);
    }
  });
});

describe('validateTerminology', () => {
  it('reports duplicate IDs, duplicate case-insensitive surface forms, empty fields, and unknown lessonIds', () => {
    const invalid: readonly AudioTermDefinition[] = [
      {
        id: 'dup',
        term: 'Alpha',
        aliases: ['a-alias', '  '],
        definition: 'First definition.',
        lessonId: 'frequency-and-pitch',
      },
      {
        id: 'dup',
        term: '  ',
        aliases: ['ALPHA', 'a-alias'],
        definition: '',
        lessonId: 'does-not-exist',
      },
    ];

    const errors = validateTerminology(invalid, MODULES);
    expect(errors.some((error) => error.includes('duplicate id'))).toBe(true);
    expect(errors.some((error) => error.includes('duplicate term'))).toBe(true);
    expect(errors.some((error) => error.includes('empty term label'))).toBe(true);
    expect(errors.some((error) => error.includes('empty alias'))).toBe(true);
    expect(errors.some((error) => error.includes('empty definition'))).toBe(true);
    expect(errors.some((error) => error.includes('does-not-exist'))).toBe(true);

    // Empty term label alone must not report a misleading empty alias error
    const blankTermOnly = validateTerminology(
      [
        {
          id: 'blank-term',
          term: '   ',
          definition: 'Has a definition.',
          lessonId: 'frequency-and-pitch',
        },
      ],
      MODULES,
    );
    expect(blankTermOnly.some((error) => error.includes('empty term label'))).toBe(true);
    expect(blankTermOnly.some((error) => error.includes('empty alias'))).toBe(false);
  });
});

describe('tokenizeTerminology', () => {
  const sampleTerms: readonly AudioTermDefinition[] = [
    {
      id: 'decibels',
      term: 'Decibels',
      aliases: ['dB'],
      definition: 'Logarithmic ratio scale.',
      lessonId: 'decibels',
    },
    {
      id: 'dbfs',
      term: 'dBFS',
      definition: 'Decibels relative to digital full scale.',
      lessonId: 'decibels',
    },
    {
      id: 'clipping',
      term: 'Clipping',
      aliases: ['hard clipping'],
      definition: 'Peaks flattened at 0 dBFS.',
      lessonId: 'clipping-and-headroom',
    },
    {
      id: 'hertz',
      term: 'Hertz',
      aliases: ['Hz'],
      definition: 'Cycles per second.',
      lessonId: 'frequency-and-pitch',
    },
    {
      id: 'pitch',
      term: 'Pitch',
      definition: 'Perceived highness or lowness.',
      lessonId: 'frequency-and-pitch',
    },
  ];

  it('matches case-insensitively on whole words, longest-match-first, preserving casing and punctuation', () => {
    const input = 'Avoid HARD CLIPPING above 0 dbfs (unlike -6 dB), keeping 440 hz and PITCH clear!';
    const segments = tokenizeTerminology(input, sampleTerms);

    expect(segments.map((segment) => ({ kind: segment.kind, text: segment.text }))).toEqual([
      { kind: 'text', text: 'Avoid ' },
      { kind: 'term', text: 'HARD CLIPPING' },
      { kind: 'text', text: ' above 0 ' },
      { kind: 'term', text: 'dbfs' },
      { kind: 'text', text: ' (unlike -6 ' },
      { kind: 'term', text: 'dB' },
      { kind: 'text', text: '), keeping 440 ' },
      { kind: 'term', text: 'hz' },
      { kind: 'text', text: ' and ' },
      { kind: 'term', text: 'PITCH' },
      { kind: 'text', text: ' clear!' },
    ]);

    const matchedIds = segments
      .filter((segment) => segment.kind === 'term')
      .map((segment) => segment.term.id);
    expect(matchedIds).toEqual(['clipping', 'dbfs', 'decibels', 'hertz', 'pitch']);
    expect(segments.map((segment) => segment.text).join('')).toBe(input);
  });

  it('does not match substrings inside unrelated words and handles empty or unmatched strings', () => {
    expect(tokenizeTerminology('', sampleTerms)).toEqual([]);
    expect(tokenizeTerminology('Plain audio words only.', sampleTerms)).toEqual([
      { kind: 'text', text: 'Plain audio words only.' },
    ]);

    const unrelated = 'The pitched signal measured 5 MHz and clipped softly in dBmeters.';
    expect(tokenizeTerminology(unrelated, sampleTerms)).toEqual([
      { kind: 'text', text: unrelated },
    ]);
  });
});
