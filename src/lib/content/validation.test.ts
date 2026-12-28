import { describe, expect, it } from 'vitest';
import { ALL_LESSONS, MODULES, PATHS } from '../../content';
import { AUDIO_TERMS } from '../../content/terminology';
import { gainAndDecibelsModule } from '../../content/modules/gain-and-decibels';
import { whatIsSoundModule } from '../../content/modules/what-is-sound';
import { FIRST_STEPS_BADGE_ID } from '../progress/engine';
import { isPathFullyResolved } from './path';
import { validateTerminology } from './terminology';
import { validateModule } from './validation';
import {
  getLessonBlocks,
  isMultipleChoiceCheck,
  type Lesson,
  type Module,
  type MultipleChoiceCheck,
} from './schema';

const validBaseCheck: MultipleChoiceCheck = {
  id: 'check-1',
  prompt: 'Pick A.',
  options: [
    { id: 'a', label: 'A', feedback: 'Correct — A is right.' },
    { id: 'b', label: 'B', feedback: 'Not quite — A is the right choice.' },
  ],
  correctOptionId: 'a',
};

const validBaseModule: Module = {
  id: 'valid-module',
  title: 'Valid Module',
  description: 'A valid Module for validation checks.',
  completionAward: {
    xp: 100,
    badge: {
      id: 'valid-badge',
      name: 'Valid Badge',
      description: 'Awarded for completing Valid Module.',
    },
  },
  lessons: [
    {
      id: 'valid-lesson',
      title: 'Valid Lesson',
      summary: 'A valid Lesson.',
      explainer: [
        {
          kind: 'diagram',
          title: 'Simple wave',
          caption: 'A single cycle.',
          svg: '<svg viewBox="0 0 100 40"><path d="M0 20 Q25 0 50 20 T100 20" /></svg>',
        },
      ],
      widgets: [],
      knowledgeChecks: [validBaseCheck],
    },
  ],
};

describe('validateModule', () => {
  it('accepts the authored whatIsSoundModule with all three Lessons in order', () => {
    expect(validateModule(whatIsSoundModule)).toEqual([]);
    expect(whatIsSoundModule.lessons.map((entry) => entry.title)).toEqual([
      'Frequency & Pitch',
      'Waveforms & Timbre',
      'Amplitude & Loudness',
    ]);
    expect(whatIsSoundModule.completionAward.xp).toBe(100);
    expect(whatIsSoundModule.completionAward.badge.id).toBe('sound-foundations');

    for (const lesson of whatIsSoundModule.lessons) {
      expect(lesson.explainer.some((block) => block.kind === 'diagram')).toBe(true);
      expect(lesson.widgets.length).toBeGreaterThanOrEqual(1);
      expect(lesson.widgets[0].component).toBeDefined();
      expect(lesson.knowledgeChecks).toHaveLength(2);
    }
  });

  it('accepts the authored gainAndDecibelsModule with unique IDs across MODULES', () => {
    expect(validateModule(gainAndDecibelsModule)).toEqual([]);
    expect(gainAndDecibelsModule.lessons.map((entry) => entry.title)).toEqual([
      'Decibels',
      'Gain Staging',
      'Clipping & Headroom',
    ]);
    expect(gainAndDecibelsModule.completionAward.xp).toBe(100);
    expect(gainAndDecibelsModule.completionAward.badge.id).toBe('level-headed');

    for (const lesson of gainAndDecibelsModule.lessons) {
      expect(lesson.explainer.some((block) => block.kind === 'diagram')).toBe(true);
      expect(lesson.widgets.length).toBeGreaterThanOrEqual(1);
      expect(lesson.widgets[0].component).toBeDefined();
      expect(lesson.knowledgeChecks).toHaveLength(2);
    }

    expect(MODULES.map((m) => m.id)).toContain(whatIsSoundModule.id);
    expect(MODULES.map((m) => m.id)).toContain(gainAndDecibelsModule.id);
  });

  it('reports errors for invalid Module completionAward and duplicate Lesson IDs', () => {
    const badAward: Module = {
      ...validBaseModule,
      completionAward: {
        xp: -10,
        badge: { id: '  ', name: '', description: '' },
      },
    };
    const awardErrors = validateModule(badAward);
    expect(awardErrors.some((error) => error.includes('completionAward'))).toBe(true);
    expect(awardErrors.some((error) => error.includes('badge'))).toBe(true);

    const dupLesson: Module = {
      ...validBaseModule,
      lessons: [validBaseModule.lessons[0], validBaseModule.lessons[0]],
    };
    expect(validateModule(dupLesson).some((error) => error.includes('duplicate'))).toBe(true);
  });

  it('reports an error when correctOptionId does not match any option', () => {
    const broken: Module = {
      ...validBaseModule,
      lessons: [
        {
          ...validBaseModule.lessons[0],
          knowledgeChecks: [
            {
              ...validBaseCheck,
              correctOptionId: 'nonexistent',
            },
          ],
        },
      ],
    };

    const errors = validateModule(broken);
    expect(errors.some((error) => error.includes('nonexistent'))).toBe(true);
  });

  it('reports an error when an option has empty feedback', () => {
    const broken: Module = {
      ...validBaseModule,
      lessons: [
        {
          ...validBaseModule.lessons[0],
          knowledgeChecks: [
            {
              ...validBaseCheck,
              options: [
                { id: 'a', label: 'A', feedback: 'Correct.' },
                { id: 'b', label: 'B', feedback: '   ' },
              ],
            },
          ],
        },
      ],
    };

    const errors = validateModule(broken);
    expect(errors.some((error) => error.toLowerCase().includes('feedback'))).toBe(true);
  });

  it('reports an error when a Lesson has no Knowledge Checks', () => {
    const broken: Module = {
      ...validBaseModule,
      lessons: [
        {
          ...validBaseModule.lessons[0],
          knowledgeChecks: [],
        },
      ],
    };

    const errors = validateModule(broken);
    expect(errors.some((error) => error.includes('Knowledge Check'))).toBe(true);
  });

  it('reports an error when a Lesson has duplicate Knowledge Check IDs', () => {
    const firstCheck = validBaseModule.lessons[0].knowledgeChecks[0];
    const broken: Module = {
      ...validBaseModule,
      lessons: [
        {
          ...validBaseModule.lessons[0],
          knowledgeChecks: [firstCheck, firstCheck],
        },
      ],
    };

    const errors = validateModule(broken);
    expect(errors.some((error) => error.includes('duplicate'))).toBe(true);
  });

  it('reports an error when a diagram block lacks svg markup', () => {
    const broken: Module = {
      ...validBaseModule,
      lessons: [
        {
          ...validBaseModule.lessons[0],
          explainer: [
            {
              kind: 'diagram',
              title: 'Broken diagram',
              caption: 'Not actually SVG.',
              svg: '<div>not an svg</div>',
            },
          ],
        },
      ],
    };

    const errors = validateModule(broken);
    expect(errors.some((error) => error.toLowerCase().includes('svg'))).toBe(true);
  });

  it('validates ordering, matching, true-false, fill-in-blank, and appliedChallenge shapes', () => {
    const invalidChecks: Module = {
      ...validBaseModule,
      lessons: [
        {
          ...validBaseModule.lessons[0],
          knowledgeChecks: [
            {
              kind: 'ordering',
              id: 'ord-bad',
              prompt: 'Order items',
              items: [
                { id: 'a', label: 'A' },
                { id: 'a', label: 'Dup' },
              ],
              correctOrder: ['a'],
              correctFeedback: '',
              incorrectFeedback: 'Try ordering carefully next time.',
            },
            {
              kind: 'matching',
              id: 'match-bad',
              prompt: 'Match items',
              pairs: [{ id: 'only', prompt: 'One', answer: '1' }],
              correctFeedback: 'Good match across all pairs.',
              incorrectFeedback: '',
            },
            {
              kind: 'true-false',
              id: 'tf-bad',
              prompt: 'Is this true?',
              isTrue: false,
              correctionOptions: [{ id: 'c1', label: 'Fix 1', feedback: '   ' }],
              correctCorrectionId: 'missing',
              correctFeedback: 'Good catch on the false claim.',
              incorrectFeedback: '',
            },
            {
              kind: 'fill-in-blank',
              id: 'fib-bad',
              prompt: 'Enter value',
              correctFeedback: '',
              incorrectFeedback: 'Expected a specific value here.',
            },
          ],
          appliedChallenge: {
            kind: 'widget',
            id: 'chal-bad',
            title: 'Bad challenge',
            prompt: 'Dial something',
            widgetId: 'w-1',
            passFeedback: '',
            failFeedback: 'Keep adjusting the controls.',
          },
        },
      ],
    };

    const errors = validateModule(invalidChecks);
    expect(errors.some((e) => e.includes('ord-bad') && e.includes('ordering'))).toBe(true);
    expect(errors.some((e) => e.includes('match-bad') && e.includes('matching'))).toBe(true);
    expect(errors.some((e) => e.includes('tf-bad') && e.includes('missing'))).toBe(true);
    expect(errors.some((e) => e.includes('fib-bad') && e.includes('acceptedAnswers'))).toBe(true);
    expect(errors.some((e) => e.includes('chal-bad') && e.includes('feedback'))).toBe(true);
    expect(errors.some((e) => e.includes('chal-bad') && e.includes('w-1'))).toBe(true);

    const mismatchedOrderAndPartialTf: Module = {
      ...validBaseModule,
      lessons: [
        {
          ...validBaseModule.lessons[0],
          knowledgeChecks: [
            {
              kind: 'ordering',
              id: 'ord-mismatch',
              prompt: 'Order items',
              items: [
                { id: 'a', label: 'A' },
                { id: 'b', label: 'B' },
              ],
              correctOrder: ['a', 'c'],
              correctFeedback: 'Good ordering across both items.',
              incorrectFeedback: 'Try ordering both items carefully.',
            },
            {
              kind: 'true-false',
              id: 'tf-partial',
              prompt: 'Is this true?',
              isTrue: false,
              correctionOptions: [{ id: 'c1', label: 'Fix 1', feedback: 'Helpful correction explanation.' }],
              correctFeedback: 'Good catch on the false claim.',
              incorrectFeedback: 'Think about why this statement is false.',
            },
          ],
        },
      ],
    };
    const extraErrors = validateModule(mismatchedOrderAndPartialTf);
    expect(extraErrors.some((e) => e.includes('ord-mismatch'))).toBe(true);
    expect(extraErrors.some((e) => e.includes('tf-partial'))).toBe(true);

    const badScenarioChallenge: Module = {
      ...validBaseModule,
      lessons: [
        {
          ...validBaseModule.lessons[0],
          appliedChallenge: {
            kind: 'scenario',
            id: 'scen-bad',
            title: 'Bad scenario',
            prompt: 'Pick one',
            scenario: 'A vocal sounds dull.',
            options: [{ id: 'a', label: 'Boost', feedback: '' }],
            correctOptionId: 'missing',
          },
        },
      ],
    };
    const scenarioErrors = validateModule(badScenarioChallenge);
    expect(scenarioErrors.some((e) => e.includes('scen-bad') && e.includes('missing'))).toBe(true);
    expect(scenarioErrors.some((e) => e.includes('scen-bad') && e.includes('feedback'))).toBe(true);
  });
});

describe('registered content integrity', () => {
  it('keeps all registered Modules, Lessons, Paths, and Badges valid and uniquely identified', () => {
    expect(MODULES.length).toBeGreaterThan(0);
    expect(PATHS.length).toBeGreaterThan(0);

    for (const module of MODULES) {
      expect(validateModule(module)).toEqual([]);
    }

    const moduleIds = MODULES.map((module) => module.id);
    expect(new Set(moduleIds).size).toBe(moduleIds.length);

    const lessonIds = ALL_LESSONS.map((lesson) => lesson.id);
    expect(new Set(lessonIds).size).toBe(lessonIds.length);

    const pathIds = PATHS.map((path) => path.id);
    expect(new Set(pathIds).size).toBe(pathIds.length);

    for (const path of PATHS) {
      expect(path.id.trim().length).toBeGreaterThan(0);
      expect(path.title.trim().length).toBeGreaterThan(0);
      expect(path.description.trim().length).toBeGreaterThan(0);
      expect(path.completionBadge.id.trim().length).toBeGreaterThan(0);
      expect(path.completionBadge.name.trim().length).toBeGreaterThan(0);
      expect(path.completionBadge.description.trim().length).toBeGreaterThan(0);
      expect(path.moduleIds.length).toBeGreaterThan(0);
      expect(new Set(path.moduleIds).size).toBe(path.moduleIds.length);
      expect(isPathFullyResolved(path, MODULES)).toBe(true);
    }

    const badgeIds = [
      FIRST_STEPS_BADGE_ID,
      ...MODULES.map((module) => module.completionAward.badge.id),
      ...PATHS.map((path) => path.completionBadge.id),
    ];
    expect(new Set(badgeIds).size).toBe(badgeIds.length);
    expect(validateTerminology(AUDIO_TERMS, MODULES)).toEqual([]);
  });
});

function expectFeedbackQuality(text: string, label: string): void {
  expect(text.trim().length, `${label}: feedback too brief`).toBeGreaterThanOrEqual(20);
  expect(text.trim().toLowerCase(), `${label}: bare feedback`).not.toMatch(
    /^(wrong|incorrect|correct)\.?$/,
  );
}

function expectLessonAlignedWithFramework(lesson: Lesson): void {
  const blocks = getLessonBlocks(lesson);
  const proseBlocks = blocks.filter(
    (block) => block.kind === 'paragraph' || block.kind === 'callout',
  );
  const proseLength = proseBlocks.reduce((sum, block) => sum + block.text.trim().length, 0);
  expect(proseBlocks.length, `${lesson.id}: needs at least 2 prose blocks`).toBeGreaterThanOrEqual(
    2,
  );
  expect(proseLength, `${lesson.id}: prose content too brief`).toBeGreaterThanOrEqual(250);

  for (const check of lesson.knowledgeChecks) {
    if (isMultipleChoiceCheck(check) || check.kind === 'scenario') {
      for (const option of check.options) {
        expectFeedbackQuality(option.feedback, `${lesson.id} / ${check.id} / ${option.id}`);
      }
    } else if (check.kind === 'ordering' || check.kind === 'matching' || check.kind === 'fill-in-blank') {
      expectFeedbackQuality(check.correctFeedback, `${lesson.id} / ${check.id} / correct`);
      expectFeedbackQuality(check.incorrectFeedback, `${lesson.id} / ${check.id} / incorrect`);
    } else if (check.kind === 'true-false') {
      expectFeedbackQuality(check.correctFeedback, `${lesson.id} / ${check.id} / correct`);
      expectFeedbackQuality(check.incorrectFeedback, `${lesson.id} / ${check.id} / incorrect`);
      if (check.correctionOptions) {
        for (const option of check.correctionOptions) {
          expectFeedbackQuality(option.feedback, `${lesson.id} / ${check.id} / ${option.id}`);
        }
      }
    }
  }

  if (lesson.appliedChallenge) {
    if (lesson.appliedChallenge.kind === 'scenario') {
      for (const option of lesson.appliedChallenge.options) {
        expectFeedbackQuality(
          option.feedback,
          `${lesson.id} / ${lesson.appliedChallenge.id} / ${option.id}`,
        );
      }
    } else {
      expectFeedbackQuality(
        lesson.appliedChallenge.passFeedback,
        `${lesson.id} / ${lesson.appliedChallenge.id} / pass`,
      );
      expectFeedbackQuality(
        lesson.appliedChallenge.failFeedback,
        `${lesson.id} / ${lesson.appliedChallenge.id} / fail`,
      );
    }
  }
}

describe('Learning Design Framework alignment', () => {
  it('aligns every registered Lesson with framework blocks and feedback standards', () => {
    for (const lesson of ALL_LESSONS) {
      expectLessonAlignedWithFramework(lesson);
    }
  });

  it('includes an Applied Challenge on every Lesson and covers all six Knowledge Check kinds', () => {
    const kinds = new Set<string>();
    for (const lesson of ALL_LESSONS) {
      expect(lesson.appliedChallenge, `${lesson.id}: missing appliedChallenge`).toBeDefined();
      if (lesson.appliedChallenge?.kind === 'widget') {
        const widgetIds = new Set(lesson.widgets.map((w) => w.id));
        expect(
          widgetIds.has(lesson.appliedChallenge.widgetId),
          `${lesson.id}: widgetId "${lesson.appliedChallenge.widgetId}" not found in Lesson widgets`,
        ).toBe(true);
      }
      for (const check of lesson.knowledgeChecks) {
        kinds.add(check.kind ?? 'multiple-choice');
      }
    }

    expect([...kinds].sort()).toEqual([
      'fill-in-blank',
      'matching',
      'multiple-choice',
      'ordering',
      'scenario',
      'true-false',
    ]);
  });

  it('includes a valid Bonus Challenge with detailed feedback on every Module', () => {
    expect(MODULES.length).toBe(12);
    const seenBonusIds = new Set<string>();
    let widgetBonusCount = 0;
    let scenarioBonusCount = 0;

    for (const module of MODULES) {
      expect(module.bonusChallenge, `${module.id}: missing bonusChallenge`).toBeDefined();
      const bonus = module.bonusChallenge!;
      expect(seenBonusIds.has(bonus.id), `${module.id}: duplicate bonusChallenge id`).toBe(false);
      seenBonusIds.add(bonus.id);

      if (bonus.kind === 'scenario') {
        scenarioBonusCount += 1;
        for (const option of bonus.options) {
          expectFeedbackQuality(option.feedback, `${module.id} / ${bonus.id} / ${option.id}`);
        }
      } else {
        widgetBonusCount += 1;
        expectFeedbackQuality(bonus.passFeedback, `${module.id} / ${bonus.id} / pass`);
        expectFeedbackQuality(bonus.failFeedback, `${module.id} / ${bonus.id} / fail`);
      }
    }

    expect(widgetBonusCount).toBe(10);
    expect(scenarioBonusCount).toBe(2);

    const badBonusModule: Module = {
      ...validBaseModule,
      bonusChallenge: {
        kind: 'widget',
        id: 'bad-bonus',
        title: 'Bad Bonus',
        prompt: 'Dial missing widget.',
        widgetId: 'nonexistent-widget',
        passFeedback: '',
        failFeedback: 'Try again later.',
      },
    };
    const errors = validateModule(badBonusModule);
    expect(errors.some((e) => e.includes('bad-bonus') && e.includes('nonexistent-widget'))).toBe(true);
    expect(errors.some((e) => e.includes('bad-bonus') && e.includes('feedback'))).toBe(true);
  });
});
