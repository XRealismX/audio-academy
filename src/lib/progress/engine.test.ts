import { describe, expect, it } from 'vitest';
import {
  createEmptyProgress,
  FIRST_STEPS_BADGE_ID,
  parseProgressProfile,
  PROGRESS_SCHEMA_VERSION,
  recordLessonCompletion,
} from './engine';

const T1 = '2026-12-27T22:00:00.000Z';
const T2 = '2026-12-27T22:05:00.000Z';

describe('progress engine', () => {
  it('creates an empty sync-friendly Progress profile at schemaVersion 1', () => {
    expect(createEmptyProgress(T1)).toEqual({
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      xp: 0,
      completedLessons: [],
      badges: [],
      updatedAt: T1,
    });
  });

  it('awards 10 XP per Knowledge Check plus 40 bonus and unlocks First Steps on first completion', () => {
    const empty = createEmptyProgress(T1);
    const { profile, award } = recordLessonCompletion(
      empty,
      { lessonId: 'frequency-and-pitch', knowledgeCheckCount: 2 },
      T2,
    );

    expect(award).toEqual({
      xpAwarded: 60,
      newlyUnlockedBadges: [{ badgeId: FIRST_STEPS_BADGE_ID, unlockedAt: T2 }],
    });
    expect(profile).toEqual({
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      xp: 60,
      completedLessons: [{ lessonId: 'frequency-and-pitch', completedAt: T2 }],
      badges: [{ badgeId: FIRST_STEPS_BADGE_ID, unlockedAt: T2 }],
      updatedAt: T2,
    });
  });

  it('is idempotent when the same Lesson is completed again', () => {
    const first = recordLessonCompletion(
      createEmptyProgress(T1),
      { lessonId: 'frequency-and-pitch', knowledgeCheckCount: 2 },
      T1,
    );
    const second = recordLessonCompletion(
      first.profile,
      { lessonId: 'frequency-and-pitch', knowledgeCheckCount: 2 },
      T2,
    );

    expect(second.award).toEqual({ xpAwarded: 0, newlyUnlockedBadges: [] });
    expect(second.profile).toEqual(first.profile);
  });

  it('awards XP for a second Lesson without re-firing First Steps', () => {
    const first = recordLessonCompletion(
      createEmptyProgress(T1),
      { lessonId: 'frequency-and-pitch', knowledgeCheckCount: 2 },
      T1,
    );
    const second = recordLessonCompletion(
      first.profile,
      { lessonId: 'waveforms-and-timbre', knowledgeCheckCount: 3 },
      T2,
    );

    expect(second.award).toEqual({ xpAwarded: 70, newlyUnlockedBadges: [] });
    expect(second.profile.xp).toBe(130);
    expect(second.profile.completedLessons).toHaveLength(2);
    expect(second.profile.badges).toHaveLength(1);
    expect(second.profile.updatedAt).toBe(T2);
  });

  it('round-trips JSON payloads, deduplicates records, and falls back safely on invalid input', () => {
    const { profile } = recordLessonCompletion(
      createEmptyProgress(T1),
      { lessonId: 'frequency-and-pitch', knowledgeCheckCount: 2 },
      T2,
    );
    const raw = JSON.parse(JSON.stringify(profile));
    expect(parseProgressProfile(raw, T1)).toEqual(profile);

    const duplicated = {
      ...raw,
      completedLessons: [...raw.completedLessons, ...raw.completedLessons],
      badges: [...raw.badges, ...raw.badges],
    };
    const parsedDup = parseProgressProfile(duplicated, T1);
    expect(parsedDup.completedLessons).toHaveLength(1);
    expect(parsedDup.badges).toHaveLength(1);

    const empty = createEmptyProgress(T1);
    expect(parseProgressProfile(null, T1)).toEqual(empty);
    expect(parseProgressProfile(undefined, T1)).toEqual(empty);
    expect(parseProgressProfile('bad', T1)).toEqual(empty);
    expect(parseProgressProfile({ ...raw, xp: -5 }, T1)).toEqual(empty);
    expect(parseProgressProfile({ ...raw, xp: 12.5 }, T1)).toEqual(empty);
    expect(parseProgressProfile({ ...raw, completedLessons: 'invalid' }, T1)).toEqual(empty);
    expect(parseProgressProfile({ ...raw, badges: null }, T1)).toEqual(empty);
    expect(parseProgressProfile({ ...raw, schemaVersion: 99 }, T1)).toEqual(empty);
  });
});
