import type { Lesson, Module, Path } from '../lib/content/schema';
import { attachLessonInlineExample } from './inlineExamples';
import { chorusModule } from './modules/chorus';
import { compressionModule } from './modules/compression';
import { delayModule } from './modules/delay';
import { eqModule } from './modules/eq';
import { flangerModule } from './modules/flanger';
import { gainAndDecibelsModule } from './modules/gain-and-decibels';
import { limiterModule } from './modules/limiter';
import { noiseGateModule } from './modules/noise-gate';
import { pitchCorrectionModule } from './modules/pitch-correction';
import { reverbModule } from './modules/reverb';
import { saturationModule } from './modules/saturation';
import { whatIsSoundModule } from './modules/what-is-sound';
import { audioEffectsPath } from './paths/audio-effects';
import { foundationsPath } from './paths/foundations';

const RAW_MODULES: readonly Module[] = [
  whatIsSoundModule,
  gainAndDecibelsModule,
  eqModule,
  compressionModule,
  reverbModule,
  delayModule,
  saturationModule,
  chorusModule,
  flangerModule,
  noiseGateModule,
  limiterModule,
  pitchCorrectionModule,
];

export const MODULES: readonly Module[] = RAW_MODULES.map((module) => ({
  ...module,
  lessons: module.lessons.map(attachLessonInlineExample),
}));

export const ALL_LESSONS: readonly Lesson[] = MODULES.flatMap((module) => module.lessons);

export const PATHS: readonly Path[] = [foundationsPath, audioEffectsPath];
