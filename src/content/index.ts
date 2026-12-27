import type { Lesson, Module } from '../lib/content/schema';
import { whatIsSoundModule } from './modules/what-is-sound';

export const MODULES: readonly Module[] = [whatIsSoundModule];

export const ALL_LESSONS: readonly Lesson[] = MODULES.flatMap((module) => module.lessons);
