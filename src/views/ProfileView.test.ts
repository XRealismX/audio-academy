import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { MODULES } from '../content';
import { gainAndDecibelsModule } from '../content/modules/gain-and-decibels';
import { whatIsSoundModule } from '../content/modules/what-is-sound';
import type { ProgressProfile } from '../lib/progress/engine';
import type { ProgressStorage } from '../lib/progress/persistence';
import { createProgressStore } from '../lib/progress/store.svelte';
import LessonView from './LessonView.svelte';
import ProfileView from './ProfileView.svelte';

function createMemoryStorage(): ProgressStorage {
  let rawJson: string | null = null;
  return {
    async loadProfile() {
      return rawJson ? JSON.parse(rawJson) : null;
    },
    async saveProfile(profile: ProgressProfile) {
      rawJson = JSON.stringify(profile);
    },
    async clearProfile() {
      rawJson = null;
    },
  };
}

describe('ProfileView and Lesson completion integration', () => {
  it('shows initial zero XP, incomplete progress, and locked Module Badges', () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: [whatIsSoundModule],
      paths: [],
      now: () => '2026-12-27T22:15:00.000Z',
    });
    render(ProfileView, { props: { progress, totalLessons: 3 } });

    expect(screen.getByText('0 XP')).toBeInTheDocument();
    expect(screen.getByText('0 of 3 Lessons completed')).toBeInTheDocument();
    expect(screen.getByText('0 of 12 mastered')).toBeInTheDocument();
    expect(screen.getByText('First Steps')).toBeInTheDocument();
    expect(screen.getByText('Sound Foundations')).toBeInTheDocument();
    expect(screen.getAllByText('Locked')).toHaveLength(2);
  });

  it('awards Sound Foundations and +100 XP exactly once when all three Module 1 Lessons complete', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: [whatIsSoundModule],
      paths: [],
      now: () => '2026-12-27T22:15:00.000Z',
    });

    const lessonRender = render(LessonView, { props: { progress } });

    // Lesson 1: Frequency & Pitch -> +60 XP + First Steps
    await fireEvent.click(screen.getByRole('button', { name: /how many full vibration cycles/i }));
    await fireEvent.click(screen.getByRole('button', { name: /it rises by one octave/i }));
    await fireEvent.click(screen.getByRole('button', { name: /^660 Hz$/i }));
    await waitFor(() => {
      expect(screen.getByText(/\+60 XP/i)).toBeInTheDocument();
      expect(screen.getByText(/First Steps/i)).toBeInTheDocument();
    });
    expect(progress.xp).toBe(60);

    // Lesson 2: Waveforms & Timbre -> +60 XP (total 120), no Module Badge yet
    const topNav = screen.getByRole('navigation', { name: /module lessons/i });
    await fireEvent.click(within(topNav).getByRole('button', { name: /Waveforms & Timbre/i }));
    await fireEvent.click(screen.getByRole('button', { name: /fundamental with no added overtones/i }));
    await fireEvent.click(screen.getByRole('button', { name: /strong harmonic overtones/i }));
    await fireEvent.click(screen.getByRole('button', { name: /pure sine wave at 110 Hz/i }));
    await waitFor(() => {
      expect(progress.xp).toBe(120);
    });
    expect(progress.badges.map((b) => b.badgeId)).toEqual(['first-steps']);

    // Lesson 3: Amplitude & Loudness -> +160 XP (60 + 100 bonus) + Sound Foundations
    await fireEvent.click(within(topNav).getByRole('button', { name: /Amplitude & Loudness/i }));
    await fireEvent.click(screen.getByRole('button', { name: /peak displacement from the centerline/i }));
    await fireEvent.click(screen.getByRole('button', { name: /higher amplitude and louder playback/i }));
    await fireEvent.click(screen.getByRole('button', { name: /noticeably louder while pitch and sawtooth timbre stay unchanged/i }));
    await waitFor(() => {
      expect(screen.getByText(/\+160 XP/i)).toBeInTheDocument();
      expect(screen.getByText(/Sound Foundations/i)).toBeInTheDocument();
    });
    lessonRender.unmount();

    render(ProfileView, { props: { progress, totalLessons: 3 } });
    expect(screen.getByText('280 XP')).toBeInTheDocument();
    expect(screen.getByText('3 of 3 Lessons completed')).toBeInTheDocument();
    expect(screen.getAllByText('Unlocked')).toHaveLength(2);

    await fireEvent.click(screen.getByRole('button', { name: /reset progress/i }));
    await waitFor(() => {
      expect(screen.getByText('0 XP')).toBeInTheDocument();
      expect(screen.getByText('0 of 3 Lessons completed')).toBeInTheDocument();
      expect(screen.getAllByText('Locked')).toHaveLength(2);
    });
  });

  it('awards Level Headed and +100 XP exactly once for Module 2 using unchanged completion machinery', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: [whatIsSoundModule, gainAndDecibelsModule],
      paths: [],
      now: () => '2026-12-27T22:30:00.000Z',
    });

    const lessonRender = render(LessonView, { props: { progress } });

    const topNav = screen.getByRole('navigation', { name: /module lessons/i });
    await fireEvent.click(within(topNav).getByRole('button', { name: /What is Sound\?/i }));
    await fireEvent.click(screen.getByRole('menuitem', { name: /Gain & Decibels/i }));
    await fireEvent.click(screen.getByRole('button', { name: /roughly doubles or halves linear amplitude/i }));
    await fireEvent.click(screen.getByRole('button', { name: /decibels relative to digital full scale/i }));
    await fireEvent.click(screen.getByRole('button', { name: /About 0\.25/i }));
    await waitFor(() => {
      expect(progress.xp).toBe(60);
    });
    expect(progress.badges.map((b) => b.badgeId)).toEqual(['first-steps']);

    await fireEvent.click(within(topNav).getByRole('button', { name: /Gain Staging/i }));
    await fireEvent.click(screen.getByRole('button', { name: /noise floor and digital clipping/i }));
    await fireEvent.click(screen.getByRole('button', { name: /headroom for processing and sudden transient peaks/i }));
    await fireEvent.click(screen.getByRole('button', { name: /Apply \+12 dB to \+18 dB of input trim/i }));
    await waitFor(() => {
      expect(progress.xp).toBe(120);
    });

    await fireEvent.click(within(topNav).getByRole('button', { name: /Clipping & Headroom/i }));
    await fireEvent.click(screen.getByRole('button', { name: /peaks are flattened at 0 dBFS/i }));
    await fireEvent.click(screen.getByRole('button', { name: /distance between the highest peak and 0 dBFS/i }));
    await fireEvent.click(screen.getByRole('button', { name: /Takes A \(9 dB headroom\) and B \(3 dB headroom\) are clean/i }));
    await waitFor(() => {
      expect(screen.getByText(/\+160 XP/i)).toBeInTheDocument();
      expect(screen.getByText(/Level Headed/i)).toBeInTheDocument();
    });
    lessonRender.unmount();

    expect(progress.xp).toBe(280);
    expect(progress.badges.map((b) => b.badgeId)).toEqual(['first-steps', 'level-headed']);

    // Re-completing Module 2's final Lesson must not re-fire Level Headed or +100 XP
    const repeatAward = await progress.completeLesson(gainAndDecibelsModule.lessons[2]);
    expect(repeatAward).toEqual({ xpAwarded: 0, newlyUnlockedBadges: [] });
    expect(progress.xp).toBe(280);
    expect(progress.badges.map((b) => b.badgeId)).toEqual(['first-steps', 'level-headed']);

    render(ProfileView, { props: { progress, totalLessons: 6 } });
    expect(screen.getByText('280 XP')).toBeInTheDocument();
    expect(screen.getByText('3 of 6 Lessons completed')).toBeInTheDocument();
    expect(screen.getAllByText('Unlocked')).toHaveLength(2);
    expect(screen.getAllByText('Locked')).toHaveLength(1);
  });

  it('persists passed Knowledge Checks across restart hydration and clears them on reset', async () => {
    const storage = createMemoryStorage();
    const initialProgress = createProgressStore(storage, {
      modules: MODULES,
      paths: [],
      now: () => '2026-12-27T22:45:00.000Z',
    });

    const firstRender = render(LessonView, { props: { progress: initialProgress } });
    await fireEvent.click(screen.getByRole('button', { name: /how many full vibration cycles/i }));
    await fireEvent.click(screen.getByRole('button', { name: /it rises by one octave/i }));
    await fireEvent.click(screen.getByRole('button', { name: /^660 Hz$/i }));
    await waitFor(() => {
      expect(initialProgress.xp).toBe(60);
    });
    firstRender.unmount();

    const restartedProgress = createProgressStore(storage, {
      modules: MODULES,
      paths: [],
      now: () => '2026-12-27T22:46:00.000Z',
    });
    await restartedProgress.hydrate();

    const restartedRender = render(LessonView, { props: { progress: restartedProgress } });
    expect(screen.getByText(/2 of 2 checks passed/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /how many full vibration cycles/i }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /it rises by one octave/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText(/lesson complete/i)).toBeInTheDocument();

    await restartedProgress.reset();
    restartedRender.unmount();

    render(LessonView, { props: { progress: restartedProgress } });
    expect(screen.getByText(/0 of 2 checks passed/i)).toBeInTheDocument();
    expect(screen.queryByText(/lesson complete/i)).not.toBeInTheDocument();
  });

  it('displays mastered Bonus Challenge count ignoring unknown stale IDs', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: [],
      now: () => '2026-12-28T12:00:00.000Z',
    });
    await progress.completeBonusChallenge('what-is-sound-bonus');
    await progress.completeBonusChallenge('stale-removed-bonus');

    render(ProfileView, { props: { progress, totalLessons: 16 } });
    expect(screen.getByText('1 of 12 mastered')).toBeInTheDocument();
  });
});
