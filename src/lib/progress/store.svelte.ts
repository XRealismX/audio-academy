import type { Lesson } from '../content/schema';
import {
  createEmptyProgress,
  parseProgressProfile,
  recordLessonCompletion,
  type BadgeRecord,
  type LessonCompletionAward,
  type LessonCompletionRecord,
  type ProgressProfile,
} from './engine';
import { createTauriProgressStorage, type ProgressStorage } from './persistence';

export interface ProgressStore {
  readonly profile: ProgressProfile;
  readonly xp: number;
  readonly completedLessons: readonly LessonCompletionRecord[];
  readonly completedLessonIds: ReadonlySet<string>;
  readonly badges: readonly BadgeRecord[];
  readonly hydrated: boolean;
  hydrate(): Promise<void>;
  completeLesson(lesson: Lesson): Promise<LessonCompletionAward>;
  reset(): Promise<void>;
}

export function createProgressStore(
  storage: ProgressStorage,
  now: () => string = () => new Date().toISOString(),
): ProgressStore {
  let profile = $state<ProgressProfile>(createEmptyProgress(now()));
  let hydrated = $state(false);
  let completedLessonIds = $derived(
    new Set(profile.completedLessons.map((entry) => entry.lessonId)),
  );

  return {
    get profile(): ProgressProfile {
      return profile;
    },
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
    get hydrated(): boolean {
      return hydrated;
    },
    async hydrate(): Promise<void> {
      const raw = await storage.loadProfile();
      profile = parseProgressProfile(raw, now());
      hydrated = true;
    },
    async completeLesson(lesson: Lesson): Promise<LessonCompletionAward> {
      const result = recordLessonCompletion(
        profile,
        {
          lessonId: lesson.id,
          knowledgeCheckCount: lesson.knowledgeChecks.length,
        },
        now(),
      );

      if (result.award.xpAwarded === 0 && result.award.newlyUnlockedBadges.length === 0) {
        return result.award;
      }

      profile = result.profile;
      await storage.saveProfile(profile);
      return result.award;
    },
    async reset(): Promise<void> {
      profile = createEmptyProgress(now());
      await storage.clearProfile();
    },
  };
}

export const progressStore: ProgressStore = createProgressStore(createTauriProgressStorage());
