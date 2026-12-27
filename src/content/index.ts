import type { Lesson, Module } from '../lib/content/schema';
import { gainAndDecibelsModule } from './modules/gain-and-decibels';
import { whatIsSoundModule } from './modules/what-is-sound';

export const MODULES: readonly Module[] = [whatIsSoundModule, gainAndDecibelsModule];

export const ALL_LESSONS: readonly Lesson[] = MODULES.flatMap((module) => module.lessons);
