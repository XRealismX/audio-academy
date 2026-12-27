import { MODULES } from '../../content';
import type { Lesson, Module } from '../content/schema';
import {
  createEmptyProgress,
  getBadgeDefinitions,
  hasAward,
  parseProgressProfile,
  recordLessonCompletion,
  type BadgeDefinition,
  type BadgeRecord,
  type LessonCompletionAward,
  type LessonCompletionRecord,
  type ProgressProfile,
} from './engine';
import { createLocalProgressStorage, type ProgressStorage } from './persistence';

export interface ProgressStore {
  readonly xp: number;
  readonly completedLessons: readonly LessonCompletionRecord[];
  readonly completedLessonIds: ReadonlySet<string>;
  readonly badges: readonly BadgeRecord[];
  readonly badgeDefinitions: readonly BadgeDefinition[];
  hydrate(): Promise<void>;
  completeLesson(lesson: Lesson): Promise<LessonCompletionAward>;
  reset(): Promise<void>;
}

export interface ProgressStoreOptions {
  readonly modules?: readonly Module[];
  readonly now?: () => string;
}

export function createProgressStore(
  storage: ProgressStorage,
  options: ProgressStoreOptions = {},
): ProgressStore {
  const modules = options.modules ?? MODULES;
  const now = options.now ?? (() => new Date().toISOString());
  const badgeDefinitions = getBadgeDefinitions(modules);

  let profile = $state<ProgressProfile>(createEmptyProgress(now()));
  let mutationVersion = 0;
  let completedLessonIds = $derived(
    new Set(profile.completedLessons.map((entry) => entry.lessonId)),
  );

  return {
    get xp(): number {
      return profile.xp;
    },
    get completedLessons(): readonly LessonCompletionRecord[] {
      return profile.completedLessons;
    },
    get completedLessonIds(): ReadonlySet<string> {
      return completedLessonIds;
    },
    get badges(): readonly BadgeRecord[] {
      return profile.badges;
    },
    get badgeDefinitions(): readonly BadgeDefinition[] {
      return badgeDefinitions;
    },
    async hydrate(): Promise<void> {
      const startVersion = mutationVersion;
      const raw = await storage.loadProfile();
      if (mutationVersion !== startVersion) {
        return;
      }
      profile = parseProgressProfile(raw, now());
    },
    async completeLesson(lesson: Lesson): Promise<LessonCompletionAward> {
      const result = recordLessonCompletion(
        profile,
        {
          lessonId: lesson.id,
          knowledgeCheckCount: lesson.knowledgeChecks.length,
        },
        now(),
        modules,
      );

      if (!hasAward(result.award)) {
        return result.award;
      }

      mutationVersion += 1;
      await storage.saveProfile(result.profile);
      profile = result.profile;
      return result.award;
    },
    async reset(): Promise<void> {
      const empty = createEmptyProgress(now());
      mutationVersion += 1;
      await storage.clearProfile();
      profile = empty;
    },
  };
}

export const progressStore: ProgressStore = createProgressStore(createLocalProgressStorage());
