import { describe, expect, it } from 'vitest';
import { MODULES, PATHS } from '../../content';
import { gainAndDecibelsModule } from '../../content/modules/gain-and-decibels';
import { whatIsSoundModule } from '../../content/modules/what-is-sound';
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

function samplePathPoints(d: string): Array<{ x: number; y: number }> {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [];
  const points: Array<{ x: number; y: number }> = [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let lastC2x = 0;
  let lastC2y = 0;
  let prevCmd = '';

  const num = () => Number(tokens[i++]);
  const sampleCubic = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
  ) => {
    for (let s = 0; s <= 16; s += 1) {
      const t = s / 16;
      const mt = 1 - t;
      points.push({
        x: mt ** 3 * x0 + 3 * mt ** 2 * t * x1 + 3 * mt * t ** 2 * x2 + t ** 3 * x3,
        y: mt ** 3 * y0 + 3 * mt ** 2 * t * y1 + 3 * mt * t ** 2 * y2 + t ** 3 * y3,
      });
    }
  };
  const sampleQuad = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ) => {
    for (let s = 0; s <= 16; s += 1) {
      const t = s / 16;
      const mt = 1 - t;
      points.push({
        x: mt ** 2 * x0 + 2 * mt * t * x1 + t ** 2 * x2,
        y: mt ** 2 * y0 + 2 * mt * t * y1 + t ** 2 * y2,
      });
    }
  };

  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) {
      cmd = tokens[i++];
    }
    if (cmd === 'M' || cmd === 'L') {
      cx = num();
      cy = num();
      points.push({ x: cx, y: cy });
    } else if (cmd === 'C') {
      const x1 = num();
      const y1 = num();
      const x2 = num();
      const y2 = num();
      const x3 = num();
      const y3 = num();
      sampleCubic(cx, cy, x1, y1, x2, y2, x3, y3);
      lastC2x = x2;
      lastC2y = y2;
      cx = x3;
      cy = y3;
    } else if (cmd === 'S') {
      const x1 = prevCmd === 'C' || prevCmd === 'S' ? 2 * cx - lastC2x : cx;
      const y1 = prevCmd === 'C' || prevCmd === 'S' ? 2 * cy - lastC2y : cy;
      const x2 = num();
      const y2 = num();
      const x3 = num();
      const y3 = num();
      sampleCubic(cx, cy, x1, y1, x2, y2, x3, y3);
      lastC2x = x2;
      lastC2y = y2;
      cx = x3;
      cy = y3;
    } else if (cmd === 'Q') {
      const x1 = num();
      const y1 = num();
      const x2 = num();
      const y2 = num();
      sampleQuad(cx, cy, x1, y1, x2, y2);
      cx = x2;
      cy = y2;
    } else {
      throw new Error(`Unsupported SVG path command: ${cmd}`);
    }
    prevCmd = cmd;
  }

  return points;
}

describe('explainer SVG geometry', () => {
  it('keeps text labels clear of plotted paths and all geometry inside viewBox bounds', () => {
    const diagrams = MODULES.flatMap((module) =>
      module.lessons.flatMap((lesson) =>
        lesson.explainer
          .filter((block) => block.kind === 'diagram')
          .map((block) => ({ lesson: lesson.id, title: block.title, svg: block.svg })),
      ),
    );
    expect(diagrams.length).toBeGreaterThanOrEqual(7);

    for (const { title, svg } of diagrams) {
      const viewBoxMatch = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
      expect(viewBoxMatch, `${title}: missing viewBox`).not.toBeNull();
      const width = Number(viewBoxMatch![1]);
      const height = Number(viewBoxMatch![2]);

      const pathMatches = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)];
      const sampledPaths = pathMatches.map((match) => samplePathPoints(match[1]));
      for (const pts of sampledPaths) {
        for (const p of pts) {
          expect(p.x, `${title}: path x=${p.x} outside [0, ${width}]`).toBeGreaterThanOrEqual(0);
          expect(p.x, `${title}: path x=${p.x} outside [0, ${width}]`).toBeLessThanOrEqual(width);
          expect(p.y, `${title}: path y=${p.y} outside [0, ${height}]`).toBeGreaterThanOrEqual(0);
          expect(p.y, `${title}: path y=${p.y} outside [0, ${height}]`).toBeLessThanOrEqual(
            height,
          );
        }
      }

      const textMatches = [
        ...svg.matchAll(/<text[^>]*\sx="(\d+)"[^>]*\sy="(\d+)"[^>]*>([^<]+)<\/text>/g),
      ];
      for (const match of textMatches) {
        const tx = Number(match[1]);
        const ty = Number(match[2]);
        const label = match[3];
        const fontSizeMatch = match[0].match(/font-size="(\d+)"/);
        const fontSize = fontSizeMatch ? Number(fontSizeMatch[1]) : 12;
        const textTop = ty - fontSize;
        const textBottom = ty + 3;
        const approxHalfWidth = label.length * fontSize * 0.3;
        const isCentered = match[0].includes('text-anchor="middle"');
        const xMin = isCentered ? tx - approxHalfWidth : tx;
        const xMax = isCentered ? tx + approxHalfWidth : tx + label.length * fontSize * 0.6;

        expect(textTop, `${title} ("${label}"): clipped at top`).toBeGreaterThanOrEqual(0);
        expect(textBottom, `${title} ("${label}"): clipped at bottom`).toBeLessThanOrEqual(
          height,
        );

        for (const pts of sampledPaths) {
          for (const p of pts) {
            if (p.x >= xMin && p.x <= xMax) {
              const overlapsVertically = p.y >= textTop - 4 && p.y <= textBottom + 4;
              expect(
                overlapsVertically,
                `${title} ("${label}") overlaps path at (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) vs text [${textTop}, ${textBottom}]`,
              ).toBe(false);
            }
          }
        }
      }
    }
  });
});
