import { describe, expect, it } from 'vitest';
import { MODULES } from '../../content';
import { foundationsPath } from '../../content/paths/foundations';
import {
  getLessonPathState,
  getOrderedPathLessons,
  isModuleUnlockedInPath,
  resolvePathModules,
} from './path';

describe('Path helpers', () => {
  it('resolves Foundations Path Modules and Lessons in configured order', () => {
    const resolvedModules = resolvePathModules(foundationsPath, MODULES);
    expect(resolvedModules.map((module) => module.id)).toEqual([
      'what-is-sound',
      'gain-and-decibels',
    ]);

    const orderedLessons = getOrderedPathLessons(foundationsPath, MODULES);
    expect(orderedLessons.map((lesson) => lesson.id)).toEqual([
      'frequency-and-pitch',
      'waveforms-and-timbre',
      'amplitude-and-loudness',
      'decibels',
      'gain-staging',
      'clipping-and-headroom',
    ]);
  });

  it('unlocks Lessons and Modules sequentially based on prior completion', () => {
    const empty = new Set<string>();
    expect(getLessonPathState(foundationsPath, MODULES, 'frequency-and-pitch', empty)).toBe(
      'unlocked',
    );
    expect(getLessonPathState(foundationsPath, MODULES, 'waveforms-and-timbre', empty)).toBe(
      'locked',
    );
    expect(getLessonPathState(foundationsPath, MODULES, 'decibels', empty)).toBe('locked');
    expect(isModuleUnlockedInPath(foundationsPath, MODULES, 'what-is-sound', empty)).toBe(true);
    expect(isModuleUnlockedInPath(foundationsPath, MODULES, 'gain-and-decibels', empty)).toBe(
      false,
    );

    const afterOne = new Set(['frequency-and-pitch']);
    expect(getLessonPathState(foundationsPath, MODULES, 'frequency-and-pitch', afterOne)).toBe(
      'completed',
    );
    expect(getLessonPathState(foundationsPath, MODULES, 'waveforms-and-timbre', afterOne)).toBe(
      'unlocked',
    );
    expect(getLessonPathState(foundationsPath, MODULES, 'amplitude-and-loudness', afterOne)).toBe(
      'locked',
    );

    const afterModule1 = new Set([
      'frequency-and-pitch',
      'waveforms-and-timbre',
      'amplitude-and-loudness',
    ]);
    expect(isModuleUnlockedInPath(foundationsPath, MODULES, 'gain-and-decibels', afterModule1)).toBe(
      true,
    );
    expect(getLessonPathState(foundationsPath, MODULES, 'decibels', afterModule1)).toBe('unlocked');
    expect(getLessonPathState(foundationsPath, MODULES, 'gain-staging', afterModule1)).toBe(
      'locked',
    );
  });

  it('keeps Path unlock order independent when an out-of-order Lesson is completed', () => {
    const outOfOrder = new Set(['gain-staging']);
    expect(getLessonPathState(foundationsPath, MODULES, 'frequency-and-pitch', outOfOrder)).toBe(
      'unlocked',
    );
    expect(getLessonPathState(foundationsPath, MODULES, 'waveforms-and-timbre', outOfOrder)).toBe(
      'locked',
    );
    expect(getLessonPathState(foundationsPath, MODULES, 'decibels', outOfOrder)).toBe('locked');
    expect(getLessonPathState(foundationsPath, MODULES, 'gain-staging', outOfOrder)).toBe(
      'completed',
    );
    expect(
      getLessonPathState(foundationsPath, MODULES, 'clipping-and-headroom', outOfOrder),
    ).toBe('locked');
  });
});
