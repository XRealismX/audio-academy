import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { ALL_LESSONS, MODULES, PATHS } from '../content';
import type { ProgressProfile } from '../lib/progress/engine';
import type { ProgressStorage } from '../lib/progress/persistence';
import { createProgressStore } from '../lib/progress/store.svelte';
import HomeView from './HomeView.svelte';
import LessonView from './LessonView.svelte';
import LibraryView from './LibraryView.svelte';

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

describe('LibraryView free-browse access and Path independence', () => {
  it('renders all six Lessons enabled and reachable out of order with zero locks', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: PATHS,
      now: () => '2026-12-27T22:50:00.000Z',
    });
    const onOpenLesson = vi.fn();

    render(LibraryView, {
      props: { modules: MODULES, progress, onOpenLesson },
    });

    expect(screen.getByRole('heading', { name: 'Library' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'What is Sound?' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Gain & Decibels' })).toBeInTheDocument();
    expect(screen.queryByText('Locked')).not.toBeInTheDocument();

    for (const module of MODULES) {
      const moduleSection = screen.getByRole('region', { name: module.title });
      for (const lesson of module.lessons) {
        const escapedTitle = lesson.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        expect(
          within(moduleSection).getByRole('button', { name: new RegExp(escapedTitle, 'i') }),
        ).toBeEnabled();
      }
    }

    await fireEvent.click(screen.getByRole('button', { name: /Clipping & Headroom/i }));
    expect(onOpenLesson).toHaveBeenCalledWith('clipping-and-headroom');
  });

  it('awards the same XP and Badges for out-of-order completion while Path lock state stays independent', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: PATHS,
      now: () => '2026-12-27T22:50:00.000Z',
    });

    // Complete Lesson 6 out of order via Library -> LessonView
    const lessonRender = render(LessonView, {
      props: { progress, lessonId: 'clipping-and-headroom' },
    });
    await fireEvent.click(screen.getByRole('button', { name: /peaks are flattened at 0 dBFS/i }));
    await fireEvent.click(
      screen.getByRole('button', { name: /distance between the highest peak and 0 dBFS/i }),
    );
    await fireEvent.click(
      screen.getByRole('button', { name: /Takes A \(9 dB headroom\) and B \(3 dB headroom\) are clean/i }),
    );
    await waitFor(() => {
      expect(progress.xp).toBe(60);
    });
    expect(progress.badges.map((b) => b.badgeId)).toEqual(['first-steps']);
    lessonRender.unmount();

    // Path on Home still keeps Lessons 2–5 locked
    const homeRender = render(HomeView, {
      props: { path: PATHS[0], modules: MODULES, progress },
    });
    expect(screen.getByRole('button', { name: /Frequency & Pitch/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Waveforms & Timbre/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Decibels/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Gain Staging/i })).toBeDisabled();
    homeRender.unmount();

    // Completing remaining Module 2 Lessons out of order still fires Level Headed + 100 XP
    await progress.completeLesson(ALL_LESSONS[3]); // Decibels
    await progress.completeLesson(ALL_LESSONS[4]); // Gain Staging
    expect(progress.xp).toBe(280);
    expect(progress.badges.map((b) => b.badgeId)).toEqual(['first-steps', 'level-headed']);
  });

  it('filters Modules locally without altering Progress or Path unlock state', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: PATHS,
      now: () => '2026-12-27T22:50:00.000Z',
    });

    render(LibraryView, {
      props: { modules: MODULES, progress },
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Gain & Decibels' }));
    expect(screen.getByRole('heading', { name: 'Gain & Decibels' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'What is Sound?' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Clipping & Headroom/i })).toBeEnabled();

    await fireEvent.click(screen.getByRole('button', { name: 'All Modules' }));
    expect(screen.getByRole('heading', { name: 'What is Sound?' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Gain & Decibels' })).toBeInTheDocument();
    expect(progress.xp).toBe(0);
    expect(progress.completedLessonIds.size).toBe(0);
  });

  it('displays a Mastered pill on Modules whose Bonus Challenge is completed', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: PATHS,
      now: () => '2026-12-28T12:00:00.000Z',
    });
    await progress.completeBonusChallenge('what-is-sound-bonus');

    render(LibraryView, {
      props: { modules: MODULES, progress },
    });

    const soundSection = screen.getByRole('region', { name: 'What is Sound?' });
    expect(within(soundSection).getByText('Mastered')).toBeInTheDocument();
    const eqSection = screen.getByRole('region', { name: 'EQ (Equalization)' });
    expect(within(eqSection).queryByText('Mastered')).not.toBeInTheDocument();
  });
});
