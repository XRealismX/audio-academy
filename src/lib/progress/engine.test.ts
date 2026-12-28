import { describe, expect, it } from 'vitest';
import type { Module, Path } from '../content/schema';
import {
  BONUS_CHALLENGE_XP,
  createEmptyProgress,
  FIRST_STEPS_BADGE_ID,
  getBadgeDefinitions,
  parseProgressProfile,
  PROGRESS_SCHEMA_VERSION,
  recordBonusChallengeCompletion,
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
      completedBonusChallenges: [],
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
      completedBonusChallenges: [],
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

  it('awards Module bonus XP and Badge exactly once when every Lesson in any Module completes', () => {
    const soundModule: Module = {
      id: 'what-is-sound',
      title: 'What is Sound?',
      description: 'Core sound physics.',
      completionAward: {
        xp: 100,
        badge: {
          id: 'sound-foundations',
          name: 'Sound Foundations',
          description: 'Complete every Lesson in What is Sound?',
        },
      },
      lessons: [
        { id: 'l1', title: 'L1', summary: '', explainer: [], widgets: [], knowledgeChecks: [] },
        { id: 'l2', title: 'L2', summary: '', explainer: [], widgets: [], knowledgeChecks: [] },
        { id: 'l3', title: 'L3', summary: '', explainer: [], widgets: [], knowledgeChecks: [] },
      ],
    };

    const gainModule: Module = {
      id: 'gain-and-decibels',
      title: 'Gain & Decibels',
      description: 'Levels and headroom.',
      completionAward: {
        xp: 100,
        badge: {
          id: 'level-headed',
          name: 'Level Headed',
          description: 'Complete every Lesson in Gain & Decibels.',
        },
      },
      lessons: [
        { id: 'g1', title: 'G1', summary: '', explainer: [], widgets: [], knowledgeChecks: [] },
      ],
    };

    const modules = [soundModule, gainModule];
    expect(getBadgeDefinitions(modules).map((b) => b.id)).toEqual([
      FIRST_STEPS_BADGE_ID,
      'sound-foundations',
      'level-headed',
    ]);

    const afterL1 = recordLessonCompletion(
      createEmptyProgress(T1),
      { lessonId: 'l1', knowledgeCheckCount: 2 },
      T1,
      modules,
    );
    expect(afterL1.award.xpAwarded).toBe(60);
    expect(afterL1.award.newlyUnlockedBadges.map((b) => b.badgeId)).toEqual([FIRST_STEPS_BADGE_ID]);

    const afterL2 = recordLessonCompletion(
      afterL1.profile,
      { lessonId: 'l2', knowledgeCheckCount: 2 },
      T1,
      modules,
    );
    expect(afterL2.award.xpAwarded).toBe(60);
    expect(afterL2.award.newlyUnlockedBadges).toEqual([]);

    const afterL3 = recordLessonCompletion(
      afterL2.profile,
      { lessonId: 'l3', knowledgeCheckCount: 2 },
      T2,
      modules,
    );
    expect(afterL3.award.xpAwarded).toBe(160);
    expect(afterL3.award.newlyUnlockedBadges).toEqual([
      { badgeId: 'sound-foundations', unlockedAt: T2 },
    ]);
    expect(afterL3.profile.xp).toBe(280);

    // Repeating L3 is idempotent
    const repeatL3 = recordLessonCompletion(
      afterL3.profile,
      { lessonId: 'l3', knowledgeCheckCount: 2 },
      T2,
      modules,
    );
    expect(repeatL3.award).toEqual({ xpAwarded: 0, newlyUnlockedBadges: [] });

    // Second Module fires its own configured Badge + 100 XP with zero engine changes
    const afterG1 = recordLessonCompletion(
      afterL3.profile,
      { lessonId: 'g1', knowledgeCheckCount: 2 },
      T2,
      modules,
    );
    expect(afterG1.award.xpAwarded).toBe(160);
    expect(afterG1.award.newlyUnlockedBadges).toEqual([
      { badgeId: 'level-headed', unlockedAt: T2 },
    ]);
  });

  it('awards the Path completion Badge (Pathfinder) exactly once when all Modules in the Path complete', () => {
    const m1: Module = {
      id: 'm1',
      title: 'M1',
      description: 'First.',
      completionAward: {
        xp: 100,
        badge: { id: 'b1', name: 'B1', description: 'First badge.' },
      },
      lessons: [
        { id: 'l1', title: 'L1', summary: '', explainer: [], widgets: [], knowledgeChecks: [] },
      ],
    };
    const m2: Module = {
      id: 'm2',
      title: 'M2',
      description: 'Second.',
      completionAward: {
        xp: 100,
        badge: { id: 'b2', name: 'B2', description: 'Second badge.' },
      },
      lessons: [
        { id: 'l2', title: 'L2', summary: '', explainer: [], widgets: [], knowledgeChecks: [] },
      ],
    };
    const path: Path = {
      id: 'foundations',
      title: 'Foundations',
      description: 'Guided foundations Path.',
      moduleIds: ['m1', 'm2'],
      completionBadge: {
        id: 'pathfinder',
        name: 'Pathfinder',
        description: 'Complete every Module in the Foundations Path.',
      },
    };

    const modules = [m1, m2];
    const paths = [path];

    expect(getBadgeDefinitions(modules, paths).map((b) => b.id)).toEqual([
      FIRST_STEPS_BADGE_ID,
      'b1',
      'b2',
      'pathfinder',
    ]);

    const afterM1 = recordLessonCompletion(
      createEmptyProgress(T1),
      { lessonId: 'l1', knowledgeCheckCount: 2 },
      T1,
      modules,
      paths,
    );
    expect(afterM1.award.newlyUnlockedBadges.map((b) => b.badgeId)).toEqual([
      FIRST_STEPS_BADGE_ID,
      'b1',
    ]);

    const afterM2 = recordLessonCompletion(
      afterM1.profile,
      { lessonId: 'l2', knowledgeCheckCount: 2 },
      T2,
      modules,
      paths,
    );
    expect(afterM2.award.xpAwarded).toBe(160);
    expect(afterM2.award.newlyUnlockedBadges.map((b) => b.badgeId)).toEqual(['b2', 'pathfinder']);

    const repeatM2 = recordLessonCompletion(
      afterM2.profile,
      { lessonId: 'l2', knowledgeCheckCount: 2 },
      T2,
      modules,
      paths,
    );
    expect(repeatM2.award).toEqual({ xpAwarded: 0, newlyUnlockedBadges: [] });
  });

  it('hydrates legacy v1 profiles without completedBonusChallenges and awards +50 XP once', () => {
    const legacyRaw = {
      schemaVersion: 1,
      xp: 280,
      completedLessons: [{ lessonId: 'frequency-and-pitch', completedAt: T1 }],
      badges: [{ badgeId: FIRST_STEPS_BADGE_ID, unlockedAt: T1 }],
      updatedAt: T1,
    };

    const hydrated = parseProgressProfile(legacyRaw, T2);
    expect(hydrated.xp).toBe(280);
    expect(hydrated.completedLessons).toHaveLength(1);
    expect(hydrated.badges).toHaveLength(1);
    expect(hydrated.completedBonusChallenges).toEqual([]);

    const first = recordBonusChallengeCompletion(hydrated, 'eq-bonus', T2);
    expect(first.award).toEqual({ xpAwarded: BONUS_CHALLENGE_XP, newlyUnlockedBadges: [] });
    expect(first.profile.xp).toBe(330);
    expect(first.profile.completedBonusChallenges).toEqual([
      { challengeId: 'eq-bonus', completedAt: T2 },
    ]);

    const repeat = recordBonusChallengeCompletion(first.profile, 'eq-bonus', T2);
    expect(repeat.award).toEqual({ xpAwarded: 0, newlyUnlockedBadges: [] });
    expect(repeat.profile.xp).toBe(330);
    expect(repeat.profile.completedBonusChallenges).toHaveLength(1);

    const parsedDup = parseProgressProfile(
      {
        ...first.profile,
        completedBonusChallenges: [
          ...first.profile.completedBonusChallenges,
          ...first.profile.completedBonusChallenges,
        ],
      },
      T2,
    );
    expect(parsedDup.completedBonusChallenges).toHaveLength(1);
  });
});
