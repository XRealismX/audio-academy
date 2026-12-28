import { getOrderedPathLessons, isPathFullyResolved } from '../content/path';
import type { BadgeDefinition, Lesson, Module, Path } from '../content/schema';

export type { BadgeDefinition };

export const PROGRESS_SCHEMA_VERSION = 1;
export const XP_PER_KNOWLEDGE_CHECK = 10;
export const LESSON_COMPLETION_BONUS_XP = 40;
export const BONUS_CHALLENGE_XP = 50;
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
  const seen = new Set<string>();
  const badges: BadgeDefinition[] = [];

  function addUnique(reward: BadgeDefinition): void {
    if (seen.has(reward.id)) {
      return;
    }
    seen.add(reward.id);
    badges.push(reward);
  }

  addUnique(FIRST_STEPS_BADGE);
  for (const module of modules) {
    addUnique(module.completionAward.badge);
  }
  for (const path of paths) {
    addUnique(path.completionBadge);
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

export interface BonusChallengeCompletionRecord {
  readonly challengeId: string;
  readonly completedAt: string;
}

export interface ProgressProfile {
  readonly schemaVersion: number;
  readonly xp: number;
  readonly completedLessons: readonly LessonCompletionRecord[];
  readonly completedBonusChallenges: readonly BonusChallengeCompletionRecord[];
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
    completedBonusChallenges: [],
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
    completedBonusChallenges: Array.isArray(raw.completedBonusChallenges)
      ? parseTimestampedRecords(raw.completedBonusChallenges, 'challengeId', 'completedAt')
      : [],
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

  function tryUnlockMilestone(
    badgeId: string,
    lessons: readonly Lesson[],
    bonusXp: number,
  ): void {
    if (
      lessons.length > 0 &&
      !badgeIds.has(badgeId) &&
      lessons.some((lesson) => lesson.id === input.lessonId) &&
      lessons.every((lesson) => completedLessonIds.has(lesson.id))
    ) {
      xpAwarded += bonusXp;
      newlyUnlockedBadges.push({ badgeId, unlockedAt: now });
      badgeIds.add(badgeId);
    }
  }

  for (const module of modules) {
    tryUnlockMilestone(module.completionAward.badge.id, module.lessons, module.completionAward.xp);
  }

  for (const path of paths) {
    if (!isPathFullyResolved(path, modules)) {
      continue;
    }
    tryUnlockMilestone(path.completionBadge.id, getOrderedPathLessons(path, modules), 0);
  }

  return {
    profile: {
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      xp: profile.xp + xpAwarded,
      completedLessons,
      completedBonusChallenges: profile.completedBonusChallenges,
      badges: [...profile.badges, ...newlyUnlockedBadges],
      updatedAt: now,
    },
    award: {
      xpAwarded,
      newlyUnlockedBadges,
    },
  };
}

export function recordBonusChallengeCompletion(
  profile: ProgressProfile,
  challengeId: string,
  now: string = new Date().toISOString(),
): { readonly profile: ProgressProfile; readonly award: LessonCompletionAward } {
  const alreadyCompleted = profile.completedBonusChallenges.some(
    (entry) => entry.challengeId === challengeId,
  );
  if (alreadyCompleted) {
    return {
      profile,
      award: { xpAwarded: 0, newlyUnlockedBadges: [] },
    };
  }

  return {
    profile: {
      ...profile,
      xp: profile.xp + BONUS_CHALLENGE_XP,
      completedBonusChallenges: [
        ...profile.completedBonusChallenges,
        { challengeId, completedAt: now },
      ],
      updatedAt: now,
    },
    award: {
      xpAwarded: BONUS_CHALLENGE_XP,
      newlyUnlockedBadges: [],
    },
  };
}
