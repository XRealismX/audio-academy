import { describe, expect, it } from 'vitest';
import { MODULES } from '../../content';
import { getLessonBlocks } from './schema';

interface Point {
  readonly x: number;
  readonly y: number;
}

const CURVE_SAMPLES = 16;
const DEFAULT_FONT_SIZE = 12;
const DESCENDER_PX = 3;
const CHAR_WIDTH_RATIO = 0.6;
const MIN_CLEARANCE_PX = 2;

function sampleCurve(pointAt: (t: number) => Point): Point[] {
  const result: Point[] = [];
  for (let step = 0; step <= CURVE_SAMPLES; step += 1) {
    result.push(pointAt(step / CURVE_SAMPLES));
  }
  return result;
}

function sampleCubic(start: Point, ctrl1: Point, ctrl2: Point, end: Point): Point[] {
  return sampleCurve((t) => {
    const inv = 1 - t;
    return {
      x: inv ** 3 * start.x + 3 * inv ** 2 * t * ctrl1.x + 3 * inv * t ** 2 * ctrl2.x + t ** 3 * end.x,
      y: inv ** 3 * start.y + 3 * inv ** 2 * t * ctrl1.y + 3 * inv * t ** 2 * ctrl2.y + t ** 3 * end.y,
    };
  });
}

function sampleQuadratic(start: Point, ctrl: Point, end: Point): Point[] {
  return sampleCurve((t) => {
    const inv = 1 - t;
    return {
      x: inv ** 2 * start.x + 2 * inv * t * ctrl.x + t ** 2 * end.x,
      y: inv ** 2 * start.y + 2 * inv * t * ctrl.y + t ** 2 * end.y,
    };
  });
}

function samplePathPoints(pathData: string): Point[] {
  const tokens = pathData.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [];
  const points: Point[] = [];
  let cursor = 0;
  let command = '';
  let prevCommand = '';
  let current: Point = { x: 0, y: 0 };
  let lastControl2: Point = { x: 0, y: 0 };

  const readPoint = (): Point => {
    const x = Number(tokens[cursor++]);
    const y = Number(tokens[cursor++]);
    return { x, y };
  };

  while (cursor < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[cursor])) {
      command = tokens[cursor++];
    }
    if (command === 'M' || command === 'L') {
      current = readPoint();
      points.push(current);
    } else if (command === 'C' || command === 'S') {
      const ctrl1 =
        command === 'C'
          ? readPoint()
          : prevCommand === 'C' || prevCommand === 'S'
            ? { x: 2 * current.x - lastControl2.x, y: 2 * current.y - lastControl2.y }
            : current;
      const ctrl2 = readPoint();
      const end = readPoint();
      points.push(...sampleCubic(current, ctrl1, ctrl2, end));
      lastControl2 = ctrl2;
      current = end;
    } else if (command === 'Q') {
      const ctrl = readPoint();
      const end = readPoint();
      points.push(...sampleQuadratic(current, ctrl, end));
      current = end;
    } else {
      throw new Error(`Unsupported SVG path command: ${command}`);
    }
    prevCommand = command;
  }

  return points;
}

describe('explainer SVG geometry', () => {
  it('keeps painted path strokes clear of text labels and within viewBox bounds', () => {
    const parser = new DOMParser();
    const diagrams = MODULES.flatMap((module) =>
      module.lessons.flatMap((lesson) =>
        getLessonBlocks(lesson)
          .filter((block) => block.kind === 'diagram')
          .map((block) => ({ lessonId: lesson.id, title: block.title, svg: block.svg })),
      ),
    );
    expect(diagrams.length).toBeGreaterThanOrEqual(7);

    for (const { lessonId, title, svg } of diagrams) {
      const doc = parser.parseFromString(svg, 'image/svg+xml');
      const root = doc.querySelector('svg');
      expect(root, `${lessonId} / ${title}: missing <svg>`).not.toBeNull();

      const viewBoxParts = (root!.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
      expect(viewBoxParts, `${lessonId} / ${title}: invalid viewBox`).toHaveLength(4);
      const [, , width, height] = viewBoxParts;

      const strokedPaths = [...doc.querySelectorAll('path')].map((pathEl) => ({
        halfStroke: Number(pathEl.getAttribute('stroke-width') ?? '0') / 2,
        points: samplePathPoints(pathEl.getAttribute('d') ?? ''),
      }));

      for (const { halfStroke, points } of strokedPaths) {
        for (const point of points) {
          expect(point.x - halfStroke, `${lessonId} / ${title}: left clip`).toBeGreaterThanOrEqual(
            0,
          );
          expect(point.x + halfStroke, `${lessonId} / ${title}: right clip`).toBeLessThanOrEqual(
            width,
          );
          expect(point.y - halfStroke, `${lessonId} / ${title}: top clip`).toBeGreaterThanOrEqual(
            0,
          );
          expect(point.y + halfStroke, `${lessonId} / ${title}: bottom clip`).toBeLessThanOrEqual(
            height,
          );
        }
      }

      for (const textEl of doc.querySelectorAll('text')) {
        const anchorX = Number(textEl.getAttribute('x') ?? '0');
        const baselineY = Number(textEl.getAttribute('y') ?? '0');
        const fontSize = Number(textEl.getAttribute('font-size') ?? String(DEFAULT_FONT_SIZE));
        const label = textEl.textContent ?? '';
        const textWidth = label.length * fontSize * CHAR_WIDTH_RATIO;
        const isCentered = textEl.getAttribute('text-anchor') === 'middle';
        const xMin = isCentered ? anchorX - textWidth / 2 : anchorX;
        const xMax = isCentered ? anchorX + textWidth / 2 : anchorX + textWidth;
        const textTop = baselineY - fontSize;
        const textBottom = baselineY + DESCENDER_PX;

        expect(textTop, `${lessonId} / ${title} ("${label}"): top clip`).toBeGreaterThanOrEqual(0);
        expect(
          textBottom,
          `${lessonId} / ${title} ("${label}"): bottom clip`,
        ).toBeLessThanOrEqual(height);

        for (const { halfStroke, points } of strokedPaths) {
          for (const point of points) {
            if (point.x >= xMin && point.x <= xMax) {
              const overlaps =
                point.y + halfStroke >= textTop - MIN_CLEARANCE_PX &&
                point.y - halfStroke <= textBottom + MIN_CLEARANCE_PX;
              expect(
                overlaps,
                `${lessonId} / ${title} ("${label}") collides with painted path near (${point.x.toFixed(1)}, ${point.y.toFixed(1)})`,
              ).toBe(false);
            }
          }
        }
      }
    }
  });
});
