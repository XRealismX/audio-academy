import { describe, expect, it } from 'vitest';
import { whatIsSoundModule } from '../../content/modules/what-is-sound';
import { validateModule } from './validation';
import type { Module } from './schema';

const validBaseModule: Module = {
  id: 'valid-module',
  title: 'Valid Module',
  description: 'A valid Module for validation checks.',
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
  it('accepts the authored whatIsSoundModule with Frequency & Pitch Lesson', () => {
    expect(validateModule(whatIsSoundModule)).toEqual([]);

    const lesson = whatIsSoundModule.lessons.find((entry) => entry.title === 'Frequency & Pitch');
    expect(lesson).toBeDefined();
    expect(lesson?.explainer.some((block) => block.kind === 'diagram')).toBe(true);
    expect(lesson?.widgets.length).toBeGreaterThanOrEqual(1);
    expect(lesson?.knowledgeChecks).toHaveLength(2);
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
