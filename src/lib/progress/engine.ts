export const PROGRESS_SCHEMA_VERSION = 1;
export const XP_PER_KNOWLEDGE_CHECK = 10;
export const LESSON_COMPLETION_BONUS_XP = 40;
export const FIRST_STEPS_BADGE_ID = 'first-steps';

export interface BadgeDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

export const BADGE_DEFINITIONS: readonly BadgeDefinition[] = [
  {
    id: FIRST_STEPS_BADGE_ID,
    name: 'First Steps',
    description: 'Complete your first Lesson.',
  },
];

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

function parseCompletedLessons(raw: unknown): LessonCompletionRecord[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seen = new Set<string>();
  const records: LessonCompletionRecord[] = [];
  for (const item of raw) {
    if (
      !isRecord(item) ||
      typeof item.lessonId !== 'string' ||
      typeof item.completedAt !== 'string' ||
      seen.has(item.lessonId)
    ) {
      continue;
    }
    seen.add(item.lessonId);
    records.push({ lessonId: item.lessonId, completedAt: item.completedAt });
  }
  return records;
}

function parseBadgeRecords(raw: unknown): BadgeRecord[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seen = new Set<string>();
  const records: BadgeRecord[] = [];
  for (const item of raw) {
    if (
      !isRecord(item) ||
      typeof item.badgeId !== 'string' ||
      typeof item.unlockedAt !== 'string' ||
      seen.has(item.badgeId)
    ) {
      continue;
    }
    seen.add(item.badgeId);
    records.push({ badgeId: item.badgeId, unlockedAt: item.unlockedAt });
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

  if (typeof raw.xp !== 'number' || !Number.isFinite(raw.xp) || raw.xp < 0) {
    return createEmptyProgress(fallbackNow);
  }

  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : fallbackNow;

  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    xp: raw.xp,
    completedLessons: parseCompletedLessons(raw.completedLessons),
    badges: parseBadgeRecords(raw.badges),
    updatedAt,
  };
}

export function recordLessonCompletion(
  profile: ProgressProfile,
  input: LessonCompletionInput,
  now: string = new Date().toISOString(),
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

  const xpAwarded = input.knowledgeCheckCount * XP_PER_KNOWLEDGE_CHECK + LESSON_COMPLETION_BONUS_XP;
  const completedLessons: LessonCompletionRecord[] = [
    ...profile.completedLessons,
    { lessonId: input.lessonId, completedAt: now },
  ];

  const newlyUnlockedBadges: BadgeRecord[] = [];
  const hasFirstSteps = profile.badges.some((badge) => badge.badgeId === FIRST_STEPS_BADGE_ID);
  if (!hasFirstSteps && completedLessons.length >= 1) {
    newlyUnlockedBadges.push({ badgeId: FIRST_STEPS_BADGE_ID, unlockedAt: now });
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
