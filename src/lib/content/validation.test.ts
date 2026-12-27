import { describe, expect, it } from 'vitest';
import { MODULES } from '../../content';
import { gainAndDecibelsModule } from '../../content/modules/gain-and-decibels';
import { whatIsSoundModule } from '../../content/modules/what-is-sound';
import { FIRST_STEPS_BADGE_ID } from '../progress/engine';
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

    const lessonIds = MODULES.flatMap((module) => module.lessons.map((lesson) => lesson.id));
    expect(new Set(lessonIds).size).toBe(lessonIds.length);

    const badgeIds = MODULES.map((module) => module.completionAward.badge.id);
    expect(new Set(badgeIds).size).toBe(badgeIds.length);
    expect(badgeIds).not.toContain(FIRST_STEPS_BADGE_ID);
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
