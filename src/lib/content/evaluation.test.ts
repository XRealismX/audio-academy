import { describe, expect, it } from 'vitest';
import {
  createPassedAttempts,
  evaluateKnowledgeCheck,
  isLessonComplete,
  shuffleKnowledgeCheckOptions,
} from './evaluation';
import type { KnowledgeCheck, Lesson } from './schema';

const sampleCheck: KnowledgeCheck = {
  id: 'freq-unit',
  prompt: 'What does frequency in Hertz (Hz) measure?',
  options: [
    {
      id: 'cycles',
      label: 'Cycles per second',
      feedback: 'Right — 1 Hz equals one full vibration cycle per second.',
    },
    {
      id: 'loudness',
      label: 'Perceived loudness',
      feedback: 'Not quite — loudness relates to amplitude and dB, while Hz counts cycles per second.',
    },
  ],
  correctOptionId: 'cycles',
};

describe('evaluateKnowledgeCheck', () => {
  it('returns corrective feedback and isCorrect false for a wrong option', () => {
    const result = evaluateKnowledgeCheck(sampleCheck, 'loudness');

    expect(result).toEqual({
      checkId: 'freq-unit',
      selectedOptionId: 'loudness',
      isCorrect: false,
      feedback: 'Not quite — loudness relates to amplitude and dB, while Hz counts cycles per second.',
    });
  });

  it('returns affirming feedback and isCorrect true for the correct option', () => {
    const result = evaluateKnowledgeCheck(sampleCheck, 'cycles');

    expect(result).toEqual({
      checkId: 'freq-unit',
      selectedOptionId: 'cycles',
      isCorrect: true,
      feedback: 'Right — 1 Hz equals one full vibration cycle per second.',
    });
  });

  it('throws an error when selectedOptionId is not part of the check options', () => {
    expect(() => evaluateKnowledgeCheck(sampleCheck, 'missing')).toThrow(
      'Option "missing" not found in Knowledge Check "freq-unit"',
    );
  });
});

const secondCheck: KnowledgeCheck = {
  id: 'octave-ratio',
  prompt: 'What happens to pitch when frequency doubles?',
  options: [
    {
      id: 'octave',
      label: 'It rises by one octave',
      feedback: 'Correct — doubling frequency moves pitch up one octave.',
    },
    {
      id: 'half',
      label: 'It drops by one octave',
      feedback: 'Halving frequency drops pitch by one octave; doubling raises it.',
    },
  ],
  correctOptionId: 'octave',
};

const sampleLesson: Lesson = {
  id: 'sample-lesson',
  title: 'Sample Lesson',
  summary: 'Sample summary',
  explainer: [],
  widgets: [],
  knowledgeChecks: [sampleCheck, secondCheck],
};

describe('isLessonComplete', () => {
  it('returns false when no Knowledge Checks have been attempted', () => {
    expect(isLessonComplete(sampleLesson, {})).toBe(false);
  });

  it('returns false when only one of two Knowledge Checks is correct', () => {
    const attempts = {
      [sampleCheck.id]: evaluateKnowledgeCheck(sampleCheck, 'cycles'),
    };
    expect(isLessonComplete(sampleLesson, attempts)).toBe(false);
  });

  it('returns true when every Knowledge Check has a correct latest attempt', () => {
    const attempts = {
      [sampleCheck.id]: evaluateKnowledgeCheck(sampleCheck, 'cycles'),
      [secondCheck.id]: evaluateKnowledgeCheck(secondCheck, 'octave'),
    };
    expect(isLessonComplete(sampleLesson, attempts)).toBe(true);
  });

  it('returns false if a check later has an incorrect latest attempt', () => {
    const attempts = {
      [sampleCheck.id]: evaluateKnowledgeCheck(sampleCheck, 'loudness'),
      [secondCheck.id]: evaluateKnowledgeCheck(secondCheck, 'octave'),
    };
    expect(isLessonComplete(sampleLesson, attempts)).toBe(false);
  });

  it('returns false when a Lesson has no Knowledge Checks', () => {
    const emptyLesson: Lesson = { ...sampleLesson, knowledgeChecks: [] };
    expect(isLessonComplete(emptyLesson, {})).toBe(false);
  });
});

describe('createPassedAttempts', () => {
  it('maps every Knowledge Check in a Lesson to its passing attempt result', () => {
    const attempts = createPassedAttempts(sampleLesson);

    expect(attempts).toEqual({
      [sampleCheck.id]: {
        checkId: sampleCheck.id,
        selectedOptionId: sampleCheck.correctOptionId,
        isCorrect: true,
        feedback: 'Right — 1 Hz equals one full vibration cycle per second.',
      },
      [secondCheck.id]: {
        checkId: secondCheck.id,
        selectedOptionId: secondCheck.correctOptionId,
        isCorrect: true,
        feedback: 'Correct — doubling frequency moves pitch up one octave.',
      },
    });
    expect(isLessonComplete(sampleLesson, attempts)).toBe(true);
  });
});

describe('shuffleKnowledgeCheckOptions', () => {
  it('returns a new shuffled copy without mutating input using an injected RNG', () => {
    const options = [
      { id: 'a', label: 'A', feedback: 'Correct' },
      { id: 'b', label: 'B', feedback: 'No B' },
      { id: 'c', label: 'C', feedback: 'No C' },
      { id: 'd', label: 'D', feedback: 'No D' },
    ];
    const snapshot = options.map((option) => option.id);
    // Deterministic RNG returning 0 produces a cyclic rotation (never identity for length >= 2)
    const shuffled = shuffleKnowledgeCheckOptions(options, () => 0);

    expect(shuffled).not.toBe(options);
    expect(options.map((option) => option.id)).toEqual(snapshot);
    expect(shuffled.map((option) => option.id)).toEqual(['b', 'c', 'd', 'a']);
    expect([...shuffled.map((option) => option.id)].sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('handles 0 or 1 options cleanly without mutation', () => {
    expect(shuffleKnowledgeCheckOptions([], () => 0.5)).toEqual([]);
    const single = [{ id: 'only', label: 'Only', feedback: 'Right' }];
    const result = shuffleKnowledgeCheckOptions(single, () => 0.5);
    expect(result).toEqual(single);
    expect(result).not.toBe(single);
  });
});
