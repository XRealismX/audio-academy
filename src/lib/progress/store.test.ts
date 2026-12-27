import { describe, expect, it, vi } from 'vitest';
import { frequencyAndPitchLesson } from '../../content/modules/what-is-sound';
import { FIRST_STEPS_BADGE_ID, type ProgressProfile } from './engine';
import type { ProgressStorage } from './persistence';
import { createProgressStore } from './store.svelte';

function createMemoryStorage() {
  let rawJson: string | null = null;

  const storage: ProgressStorage = {
    loadProfile: vi.fn(async () => (rawJson ? JSON.parse(rawJson) : null)),
    saveProfile: vi.fn(async (profile: ProgressProfile) => {
      rawJson = JSON.stringify(profile);
    }),
    clearProfile: vi.fn(async () => {
      rawJson = null;
    }),
  };

  return {
    storage,
    getRawJson: () => rawJson,
  };
}

describe('createProgressStore', () => {
  it('awards XP and First Steps Badge once, persists JSON, and survives restart', async () => {
    const { storage, getRawJson } = createMemoryStorage();
    const store = createProgressStore(storage, {
      modules: [],
      now: () => '2026-12-27T22:10:00.000Z',
    });

    const award = await store.completeLesson(frequencyAndPitchLesson);

    expect(award.xpAwarded).toBe(60);
    expect(award.newlyUnlockedBadges).toEqual([
      { badgeId: FIRST_STEPS_BADGE_ID, unlockedAt: '2026-12-27T22:10:00.000Z' },
    ]);
    expect(store.xp).toBe(60);
    expect(store.completedLessonIds.has('frequency-and-pitch')).toBe(true);
    expect(store.badges).toEqual([
      { badgeId: FIRST_STEPS_BADGE_ID, unlockedAt: '2026-12-27T22:10:00.000Z' },
    ]);
    expect(storage.saveProfile).toHaveBeenCalledTimes(1);
    expect(getRawJson()).not.toBeNull();

    // Repeating completion is idempotent and does not rewrite storage
    const repeatAward = await store.completeLesson(frequencyAndPitchLesson);
    expect(repeatAward).toEqual({ xpAwarded: 0, newlyUnlockedBadges: [] });
    expect(store.xp).toBe(60);
    expect(storage.saveProfile).toHaveBeenCalledTimes(1);

    // Simulate app restart with a fresh store instance backed by the same persisted storage
    const reloaded = createProgressStore(storage, { now: () => '2026-12-28T00:00:00.000Z' });
    await reloaded.hydrate();

    expect(reloaded.xp).toBe(60);
    expect(reloaded.completedLessonIds.has('frequency-and-pitch')).toBe(true);
    expect(reloaded.badges).toEqual([
      { badgeId: FIRST_STEPS_BADGE_ID, unlockedAt: '2026-12-27T22:10:00.000Z' },
    ]);
  });

  it('resets Progress back to zero and clears persisted state across restart', async () => {
    const { storage, getRawJson } = createMemoryStorage();
    const store = createProgressStore(storage, {
      modules: [],
      now: () => '2026-12-27T22:10:00.000Z',
    });

    await store.completeLesson(frequencyAndPitchLesson);
    await store.reset();

    expect(store.xp).toBe(0);
    expect(store.completedLessonIds.size).toBe(0);
    expect(store.badges).toEqual([]);
    expect(storage.clearProfile).toHaveBeenCalledTimes(1);
    expect(getRawJson()).toBeNull();

    const afterRestart = createProgressStore(storage, { now: () => '2026-12-28T00:00:00.000Z' });
    await afterRestart.hydrate();

    expect(afterRestart.xp).toBe(0);
    expect(afterRestart.completedLessonIds.size).toBe(0);
    expect(afterRestart.badges).toEqual([]);
  });
});
