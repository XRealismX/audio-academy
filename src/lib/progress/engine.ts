import { getOrderedPathLessons } from '../content/path';
import type { BadgeDefinition, Module, Path } from '../content/schema';

export type { BadgeDefinition };

export const PROGRESS_SCHEMA_VERSION = 1;
export const XP_PER_KNOWLEDGE_CHECK = 10;
export const LESSON_COMPLETION_BONUS_XP = 40;
export const FIRST_STEPS_BADGE_ID = 'first-steps';

export const FIRST_STEPS_BADGE: BadgeDefinition = {
  id: FIRST_STEPS_BADGE_ID,
  name: 'First Steps',
  description: 'Complete your first Lesson.',
};

export function getBadgeDefinitions(
  modules: readonly Module[],
  paths: readonly Path[] = [],
): readonly BadgeDefinition[] {
  const seen = new Set<string>([FIRST_STEPS_BADGE.id]);
  const badges: BadgeDefinition[] = [FIRST_STEPS_BADGE];

  for (const module of modules) {
    const reward = module.completionAward.badge;
    if (seen.has(reward.id)) {
      continue;
    }
    seen.add(reward.id);
    badges.push(reward);
  }

  for (const path of paths) {
    const reward = path.completionBadge;
    if (seen.has(reward.id)) {
      continue;
    }
    seen.add(reward.id);
    badges.push(reward);
  }

  return badges;
}

export interface BadgeRecord {
  readonly badgeId: string;
  readonly unlockedAt: string;
}

export interface LessonCompletionRecord {
  readonly lessonId: string;
  readonly completedAt: string;
}

export interface ProgressProfile {
  readonly schemaVersion: number;
  readonly xp: number;
  readonly completedLessons: readonly LessonCompletionRecord[];
  readonly badges: readonly BadgeRecord[];
  readonly updatedAt: string;
}

export interface LessonCompletionInput {
  readonly lessonId: string;
  readonly knowledgeCheckCount: number;
}

export interface LessonCompletionAward {
  readonly xpAwarded: number;
  readonly newlyUnlockedBadges: readonly BadgeRecord[];
}

export function createEmptyProgress(now: string = new Date().toISOString()): ProgressProfile {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    xp: 0,
    completedLessons: [],
    badges: [],
    updatedAt: now,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function hasAward(award: LessonCompletionAward): boolean {
  return award.xpAwarded > 0 || award.newlyUnlockedBadges.length > 0;
}

function parseTimestampedRecords<TKey extends string, TTimeKey extends string>(
  raw: readonly unknown[],
  idKey: TKey,
  timeKey: TTimeKey,
): Array<Record<TKey | TTimeKey, string>> {
  const seen = new Set<string>();
  const records: Array<Record<TKey | TTimeKey, string>> = [];
  for (const item of raw) {
    if (!isRecord(item)) {
      continue;
    }
    const id = item[idKey];
    const timestamp = item[timeKey];
    if (typeof id !== 'string' || typeof timestamp !== 'string' || seen.has(id)) {
      continue;
    }
    seen.add(id);
    records.push({ [idKey]: id, [timeKey]: timestamp } as Record<TKey | TTimeKey, string>);
  }
  return records;
}

export function parseProgressProfile(
  raw: unknown,
  fallbackNow: string = new Date().toISOString(),
): ProgressProfile {
  if (!isRecord(raw)) {
    return createEmptyProgress(fallbackNow);
  }

  if (raw.schemaVersion !== PROGRESS_SCHEMA_VERSION) {
    return createEmptyProgress(fallbackNow);
  }

  if (typeof raw.xp !== 'number' || !Number.isInteger(raw.xp) || raw.xp < 0) {
    return createEmptyProgress(fallbackNow);
  }

  if (!Array.isArray(raw.completedLessons) || !Array.isArray(raw.badges)) {
    return createEmptyProgress(fallbackNow);
  }

  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : fallbackNow;

  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    xp: raw.xp,
    completedLessons: parseTimestampedRecords(raw.completedLessons, 'lessonId', 'completedAt'),
    badges: parseTimestampedRecords(raw.badges, 'badgeId', 'unlockedAt'),
    updatedAt,
  };
}

export function recordLessonCompletion(
  profile: ProgressProfile,
  input: LessonCompletionInput,
  now: string = new Date().toISOString(),
  modules: readonly Module[] = [],
  paths: readonly Path[] = [],
): { readonly profile: ProgressProfile; readonly award: LessonCompletionAward } {
  const alreadyCompleted = profile.completedLessons.some(
    (entry) => entry.lessonId === input.lessonId,
  );
  if (alreadyCompleted) {
    return {
      profile,
      award: { xpAwarded: 0, newlyUnlockedBadges: [] },
    };
  }

  let xpAwarded = input.knowledgeCheckCount * XP_PER_KNOWLEDGE_CHECK + LESSON_COMPLETION_BONUS_XP;
  const completedLessons: LessonCompletionRecord[] = [
    ...profile.completedLessons,
    { lessonId: input.lessonId, completedAt: now },
  ];
  const completedLessonIds = new Set(completedLessons.map((entry) => entry.lessonId));

  const newlyUnlockedBadges: BadgeRecord[] = [];
  const badgeIds = new Set(profile.badges.map((badge) => badge.badgeId));

  if (!badgeIds.has(FIRST_STEPS_BADGE_ID) && completedLessons.length >= 1) {
    newlyUnlockedBadges.push({ badgeId: FIRST_STEPS_BADGE_ID, unlockedAt: now });
    badgeIds.add(FIRST_STEPS_BADGE_ID);
  }

  for (const module of modules) {
    const badgeId = module.completionAward.badge.id;
    if (
      module.lessons.length > 0 &&
      !badgeIds.has(badgeId) &&
      module.lessons.some((lesson) => lesson.id === input.lessonId) &&
      module.lessons.every((lesson) => completedLessonIds.has(lesson.id))
    ) {
      xpAwarded += module.completionAward.xp;
      newlyUnlockedBadges.push({ badgeId, unlockedAt: now });
      badgeIds.add(badgeId);
    }
  }

  for (const path of paths) {
    const badgeId = path.completionBadge.id;
    const orderedLessons = getOrderedPathLessons(path, modules);
    if (
      orderedLessons.length > 0 &&
      !badgeIds.has(badgeId) &&
      orderedLessons.some((lesson) => lesson.id === input.lessonId) &&
      orderedLessons.every((lesson) => completedLessonIds.has(lesson.id))
    ) {
      newlyUnlockedBadges.push({ badgeId, unlockedAt: now });
      badgeIds.add(badgeId);
    }
  }

  return {
    profile: {
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      xp: profile.xp + xpAwarded,
      completedLessons,
      badges: [...profile.badges, ...newlyUnlockedBadges],
      updatedAt: now,
    },
    award: {
      xpAwarded,
      newlyUnlockedBadges,
    },
  };
}
