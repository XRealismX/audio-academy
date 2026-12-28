import { describe, expect, it } from 'vitest';
import {
  createPassedAppliedChallengeAttempt,
  createPassedAttempts,
  evaluateAppliedChallenge,
  evaluateFillInBlankCheck,
  evaluateKnowledgeCheck,
  evaluateMatchingCheck,
  evaluateOrderingCheck,
  evaluateTrueFalseCheck,
  isLessonComplete,
  shuffleKnowledgeCheckOptions,
} from './evaluation';
import type {
  AppliedChallenge,
  FillInBlankCheck,
  Lesson,
  MatchingCheck,
  MultipleChoiceCheck,
  OrderingCheck,
  TrueFalseCheck,
} from './schema';

const sampleCheck: MultipleChoiceCheck = {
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

const secondCheck: MultipleChoiceCheck = {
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
  });

  it('handles 0 or 1 options cleanly without mutation', () => {
    expect(shuffleKnowledgeCheckOptions([], () => 0.5)).toEqual([]);
    const single = [{ id: 'only', label: 'Only', feedback: 'Right' }];
    const result = shuffleKnowledgeCheckOptions(single, () => 0.5);
    expect(result).toEqual(single);
    expect(result).not.toBe(single);
  });
});

describe('extended Knowledge Check evaluators', () => {
  const orderingCheck: OrderingCheck = {
    kind: 'ordering',
    id: 'signal-order',
    prompt: 'Order the signal chain.',
    items: [
      { id: 'gate', label: 'Gate' },
      { id: 'eq', label: 'EQ' },
      { id: 'comp', label: 'Compressor' },
    ],
    correctOrder: ['gate', 'eq', 'comp'],
    correctFeedback: 'Nice — gating noise before EQ and compression keeps processing clean.',
    incorrectFeedback: 'Try placing the gate earliest so noise does not trigger later stages.',
  };

  const matchingCheck: MatchingCheck = {
    kind: 'matching',
    id: 'comp-match',
    prompt: 'Match each control to its job.',
    pairs: [
      { id: 'threshold', prompt: 'Threshold', answer: 'Level where reduction begins' },
      { id: 'ratio', prompt: 'Ratio', answer: 'Strength of gain reduction' },
    ],
    correctFeedback: 'Spot on — each control maps cleanly to its role.',
    incorrectFeedback: 'Double-check which knob sets the trigger level versus the reduction slope.',
  };

  const tfTrue: TrueFalseCheck = {
    kind: 'true-false',
    id: 'tf-true',
    prompt: 'A limiter is a high-ratio compressor.',
    isTrue: true,
    correctFeedback: 'Right — limiting behaves like compression at very high ratios.',
    incorrectFeedback: 'Actually true — a brickwall limiter uses a very high ratio.',
  };

  const tfFalseWithCorrection: TrueFalseCheck = {
    kind: 'true-false',
    id: 'tf-false',
    prompt: 'Raising ratio always lowers the threshold.',
    isTrue: false,
    correctionOptions: [
      {
        id: 'independent',
        label: 'Ratio and threshold are independent controls.',
        feedback: 'Exactly — ratio shapes slope while threshold sets the starting level.',
      },
      {
        id: 'opposite',
        label: 'Raising ratio raises the threshold.',
        feedback: 'Not quite — those controls act independently on the signal.',
      },
    ],
    correctCorrectionId: 'independent',
    correctFeedback: 'Right catch — those controls work independently.',
    incorrectFeedback: 'That statement is false because ratio and threshold are independent.',
  };

  const fibText: FillInBlankCheck = {
    kind: 'fill-in-blank',
    id: 'fib-text',
    prompt: 'Unit for frequency?',
    acceptedAnswers: ['hz', 'hertz'],
    correctFeedback: 'Correct — Hertz measures cycles per second.',
    incorrectFeedback: 'Frequency is measured in Hertz (Hz).',
  };

  const fibNumeric: FillInBlankCheck = {
    kind: 'fill-in-blank',
    id: 'fib-num',
    prompt: 'Target ceiling in dBFS?',
    numericAnswer: { target: -1, tolerance: 0.2 },
    unit: 'dBFS',
    correctFeedback: 'Great — leaving around -1 dBFS prevents inter-sample peaks.',
    incorrectFeedback: 'Aim close to -1.0 dBFS for safe streaming headroom.',
  };

  it('evaluates ordering checks', () => {
    expect(evaluateOrderingCheck(orderingCheck, ['eq', 'gate', 'comp']).isCorrect).toBe(false);
    expect(evaluateOrderingCheck(orderingCheck, ['gate', 'eq']).isCorrect).toBe(false);
    expect(evaluateOrderingCheck(orderingCheck, ['gate', 'eq', 'comp'])).toEqual({
      checkId: 'signal-order',
      isCorrect: true,
      feedback: orderingCheck.correctFeedback,
    });
  });

  it('evaluates matching checks', () => {
    expect(
      evaluateMatchingCheck(matchingCheck, {
        threshold: 'Strength of gain reduction',
        ratio: 'Level where reduction begins',
      }).isCorrect,
    ).toBe(false);
    expect(
      evaluateMatchingCheck(matchingCheck, {
        threshold: 'Level where reduction begins',
        ratio: 'Strength of gain reduction',
      }).isCorrect,
    ).toBe(true);
  });

  it('evaluates true-false checks with and without correction options', () => {
    expect(evaluateTrueFalseCheck(tfTrue, true).isCorrect).toBe(true);
    expect(evaluateTrueFalseCheck(tfTrue, false).isCorrect).toBe(false);

    expect(evaluateTrueFalseCheck(tfFalseWithCorrection, true).isCorrect).toBe(false);
    const missingCorrection = evaluateTrueFalseCheck(tfFalseWithCorrection, false);
    expect(missingCorrection.isCorrect).toBe(false);
    expect(missingCorrection.feedback).toMatch(/correction/i);

    expect(evaluateTrueFalseCheck(tfFalseWithCorrection, false, 'opposite').isCorrect).toBe(false);
    expect(evaluateTrueFalseCheck(tfFalseWithCorrection, false, 'independent').isCorrect).toBe(true);
  });

  it('evaluates fill-in-blank checks for case-insensitive text and numeric tolerance', () => {
    expect(evaluateFillInBlankCheck(fibText, '   ').isCorrect).toBe(false);
    expect(evaluateFillInBlankCheck(fibText, 'dB').isCorrect).toBe(false);
    expect(evaluateFillInBlankCheck(fibText, '  Hz ').isCorrect).toBe(true);
    expect(evaluateFillInBlankCheck(fibText, 'HERTZ').isCorrect).toBe(true);

    expect(evaluateFillInBlankCheck(fibNumeric, '-1.1 dBFS').isCorrect).toBe(true);
    expect(evaluateFillInBlankCheck(fibNumeric, '-0.85').isCorrect).toBe(true);
    expect(evaluateFillInBlankCheck(fibNumeric, '-2.5').isCorrect).toBe(false);
    expect(evaluateFillInBlankCheck(fibNumeric, 'abc').isCorrect).toBe(false);

    const fibZero: FillInBlankCheck = {
      kind: 'fill-in-blank',
      id: 'fib-zero',
      prompt: 'Retune speed in ms?',
      numericAnswer: { target: 0, tolerance: 2 },
      unit: 'ms',
      correctFeedback: 'Correct — 0 ms snaps instantly.',
      incorrectFeedback: 'Enter a number near 0 ms.',
    };
    expect(evaluateFillInBlankCheck(fibZero, '0').isCorrect).toBe(true);
    expect(evaluateFillInBlankCheck(fibZero, '0 ms').isCorrect).toBe(true);
    expect(evaluateFillInBlankCheck(fibZero, 'abc').isCorrect).toBe(false);
    expect(evaluateFillInBlankCheck(fibZero, 'ms').isCorrect).toBe(false);
    expect(evaluateFillInBlankCheck(fibZero, '').isCorrect).toBe(false);
    expect(evaluateFillInBlankCheck(fibZero, '10abc').isCorrect).toBe(false);
  });

  it('evaluates scenario and widget Applied Challenges and gates isLessonComplete', () => {
    const scenarioChallenge: AppliedChallenge = {
      kind: 'scenario',
      id: 'scen-1',
      title: 'Fix the vocal',
      prompt: 'Choose the right move.',
      scenario: 'The vocal clips the bus.',
      options: [
        { id: 'trim', label: 'Pull down input trim', feedback: 'Yes — trim restores headroom.' },
        { id: 'boost', label: 'Add +6 dB makeup', feedback: 'Boosting makes clipping worse.' },
      ],
      correctOptionId: 'trim',
    };
    const widgetChallenge: AppliedChallenge = {
      kind: 'widget',
      id: 'wid-1',
      title: 'Set high-pass',
      prompt: 'Cut rumble.',
      widgetId: 'eq-rack',
      passFeedback: 'Great — rumble is cleared.',
      failFeedback: 'Still hearing low rumble.',
    };

    expect(evaluateAppliedChallenge(scenarioChallenge, {}).isCorrect).toBe(false);
    expect(evaluateAppliedChallenge(scenarioChallenge, { selectedOptionId: 'boost' }).isCorrect).toBe(false);
    expect(evaluateAppliedChallenge(scenarioChallenge, { selectedOptionId: 'trim' }).isCorrect).toBe(true);

    const failGoal = evaluateAppliedChallenge(widgetChallenge, {
      widgetGoal: { status: 'adjust', message: 'Raise HPF above 80 Hz.' },
    });
    expect(failGoal.isCorrect).toBe(false);
    expect(failGoal.feedback).toContain('Raise HPF above 80 Hz.');

    expect(
      evaluateAppliedChallenge(widgetChallenge, {
        widgetGoal: { status: 'achieved', message: 'Goal met.' },
      }).isCorrect,
    ).toBe(true);

    const gatedLesson: Lesson = {
      ...sampleLesson,
      appliedChallenge: widgetChallenge,
    };
    const passedChecks = createPassedAttempts(gatedLesson);
    expect(isLessonComplete(gatedLesson, passedChecks)).toBe(false);
    expect(isLessonComplete(gatedLesson, passedChecks, failGoal)).toBe(false);
    expect(
      isLessonComplete(
        gatedLesson,
        passedChecks,
        createPassedAppliedChallengeAttempt(widgetChallenge),
      ),
    ).toBe(true);
  });
});
