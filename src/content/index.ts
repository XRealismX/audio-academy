import type { Lesson, Module, Path } from '../lib/content/schema';
import { compressionModule } from './modules/compression';
import { eqModule } from './modules/eq';
import { gainAndDecibelsModule } from './modules/gain-and-decibels';
import { whatIsSoundModule } from './modules/what-is-sound';
import { audioEffectsPath } from './paths/audio-effects';
import { foundationsPath } from './paths/foundations';

export const MODULES: readonly Module[] = [
  whatIsSoundModule,
  gainAndDecibelsModule,
  eqModule,
  compressionModule,
];

export const ALL_LESSONS: readonly Lesson[] = MODULES.flatMap((module) => module.lessons);

export const PATHS: readonly Path[] = [foundationsPath, audioEffectsPath];
