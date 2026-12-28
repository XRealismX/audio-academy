import { describe, expect, it } from 'vitest';
import { MODULES, PATHS } from '../../content';
import { gainAndDecibelsModule } from '../../content/modules/gain-and-decibels';
import {
  frequencyAndPitchLesson,
  whatIsSoundModule,
} from '../../content/modules/what-is-sound';
import { FIRST_STEPS_BADGE_ID } from '../progress/engine';
import { isPathFullyResolved } from './path';
import { validateModule } from './validation';
import type { Module } from './schema';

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
      knowledgeChecks: [
        {
          id: 'check-1',
          prompt: 'Pick A.',
          options: [
            { id: 'a', label: 'A', feedback: 'Correct — A is right.' },
            { id: 'b', label: 'B', feedback: 'Not quite — A is the right choice.' },
          ],
          correctOptionId: 'a',
        },
      ],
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

    expect(MODULES).toContain(whatIsSoundModule);
    expect(MODULES).toContain(gainAndDecibelsModule);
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
              ...validBaseModule.lessons[0].knowledgeChecks[0],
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
              ...validBaseModule.lessons[0].knowledgeChecks[0],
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

    const lessonIds = MODULES.flatMap((module) => module.lessons.map((lesson) => lesson.id));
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
  });
});

function expectLessonAlignedWithFramework(lesson: Module['lessons'][number]): void {
  expect(lesson.explainer.length, `${lesson.id}: explainer empty`).toBeGreaterThanOrEqual(4);
  const firstBlock = lesson.explainer[0];
  expect(firstBlock.kind, `${lesson.id}: must open with prior-knowledge callout`).toBe('callout');
  if (firstBlock.kind === 'callout') {
    expect(firstBlock.title, `${lesson.id}: opening callout title`).toMatch(/^Think first:/);
  }

  expect(
    lesson.explainer.some((block) => block.kind === 'diagram'),
    `${lesson.id}: must keep explainer diagram`,
  ).toBe(true);

  expect(
    lesson.explainer.some(
      (block) => block.kind === 'callout' && block.title.includes('What if & Now what'),
    ),
    `${lesson.id}: missing Depth Extensions callout`,
  ).toBe(true);

  expect(
    lesson.explainer.some((block) => block.kind === 'callout' && block.title === 'Pause & reflect'),
    `${lesson.id}: missing Pause & reflect callout`,
  ).toBe(true);

  expect(lesson.knowledgeChecks, `${lesson.id}: must keep 2 Knowledge Checks`).toHaveLength(2);
  for (const check of lesson.knowledgeChecks) {
    for (const option of check.options) {
      expect(
        option.feedback.trim().length,
        `${lesson.id} / ${check.id} / ${option.id}: feedback too brief`,
      ).toBeGreaterThanOrEqual(20);
      expect(option.feedback.trim().toLowerCase()).not.toMatch(/^(wrong|incorrect|correct)\.?$/);
    }
  }
}

describe('Learning Design Framework alignment', () => {
  it('aligns completed Lessons with framework blocks and feedback standards', () => {
    const alignedLessons = [frequencyAndPitchLesson];
    for (const lesson of alignedLessons) {
      expectLessonAlignedWithFramework(lesson);
    }
  });
});
