import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { ALL_LESSONS, MODULES, PATHS } from '../content';
import { getOrderedPathLessons } from '../lib/content/path';
import type { Path } from '../lib/content/schema';
import type { ProgressProfile } from '../lib/progress/engine';
import type { ProgressStorage } from '../lib/progress/persistence';
import { createProgressStore } from '../lib/progress/store.svelte';
import HomeView from './HomeView.svelte';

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

describe('HomeView Path rendering and sequential unlock', () => {
  it('renders Foundations from Path data with only Lesson 1 unlocked initially', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: PATHS,
      now: () => '2026-12-27T22:40:00.000Z',
    });
    const onOpenLesson = vi.fn();

    render(HomeView, {
      props: { path: PATHS[0], modules: MODULES, progress, onOpenLesson },
    });

    expect(screen.getByRole('heading', { name: 'Foundations' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'What is Sound?' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Gain & Decibels' })).toBeInTheDocument();
    expect(screen.getByText('Pathfinder')).toBeInTheDocument();
    expect(screen.getByText('0 of 6 Lessons completed')).toBeInTheDocument();

    const firstLessonBtn = screen.getByRole('button', { name: /Frequency & Pitch/i });
    const secondLessonBtn = screen.getByRole('button', { name: /Waveforms & Timbre/i });
    const decibelsBtn = screen.getByRole('button', { name: /Decibels/i });

    expect(firstLessonBtn).toBeEnabled();
    expect(secondLessonBtn).toBeDisabled();
    expect(decibelsBtn).toBeDisabled();

    await fireEvent.click(secondLessonBtn);
    expect(onOpenLesson).not.toHaveBeenCalled();

    await fireEvent.click(firstLessonBtn);
    expect(onOpenLesson).toHaveBeenCalledWith('frequency-and-pitch');
  });

  it('unlocks Module 2 after Module 1 completes and unlocks Pathfinder after all Lessons complete', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: PATHS,
      now: () => '2026-12-27T22:40:00.000Z',
    });

    const foundationsLessons = getOrderedPathLessons(PATHS[0], MODULES);
    for (const lesson of foundationsLessons.slice(0, 3)) {
      await progress.completeLesson(lesson);
    }

    const midRender = render(HomeView, {
      props: { path: PATHS[0], modules: MODULES, progress },
    });
    expect(screen.getByRole('button', { name: /Decibels/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Gain Staging/i })).toBeDisabled();
    expect(screen.getByTestId('path-badge-status')).toHaveTextContent('Locked');
    midRender.unmount();

    for (const lesson of foundationsLessons.slice(3)) {
      await progress.completeLesson(lesson);
    }

    render(HomeView, {
      props: { path: PATHS[0], modules: MODULES, progress },
    });
    expect(screen.getByText('6 of 6 Lessons completed')).toBeInTheDocument();
    expect(screen.getByTestId('path-badge-status')).toHaveTextContent('Unlocked');
    expect(progress.badges.filter((b) => b.badgeId === 'pathfinder')).toHaveLength(1);

    const repeat = await progress.completeLesson(foundationsLessons[5]);
    expect(repeat).toEqual({ xpAwarded: 0, newlyUnlockedBadges: [] });
    expect(progress.badges.filter((b) => b.badgeId === 'pathfinder')).toHaveLength(1);
  });

  it('renders a different synthetic Path directly from data with reversed Module order', () => {
    const reversedPath: Path = {
      id: 'levels-first',
      title: 'Levels First',
      description: 'Start with gain and decibels before sound physics.',
      moduleIds: ['gain-and-decibels', 'what-is-sound'],
      completionBadge: {
        id: 'levels-master',
        name: 'Levels Master',
        description: 'Complete the Levels First Path.',
      },
    };
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: [reversedPath],
      now: () => '2026-12-27T22:40:00.000Z',
    });

    render(HomeView, {
      props: { path: reversedPath, modules: MODULES, progress },
    });

    expect(screen.getByRole('heading', { name: 'Levels First' })).toBeInTheDocument();
    expect(screen.getByText('Levels Master')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Decibels/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Frequency & Pitch/i })).toBeDisabled();
  });

  it('switches between Foundations and Audio Effects immediately and renders unresolved Paths gracefully', async () => {
    const emptyEffectsPath: Path = {
      id: 'audio-effects',
      title: 'Audio Effects',
      description: 'Learn the 10 core mixing effects.',
      moduleIds: ['upcoming-effect-1', 'upcoming-effect-2'],
      completionBadge: {
        id: 'effects-architect',
        name: 'Effects Architect',
        description: 'Complete every Module in the Audio Effects Path.',
      },
    };
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: [PATHS[0], emptyEffectsPath],
      now: () => '2026-12-28T12:00:00.000Z',
    });

    render(HomeView, {
      props: { paths: [PATHS[0], emptyEffectsPath], modules: MODULES, progress },
    });

    const switcher = screen.getByRole('group', { name: /learning paths/i });
    expect(switcher).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Foundations' })).toBeInTheDocument();

    const effectsBtn = screen.getByRole('button', { name: 'Audio Effects' });
    await fireEvent.click(effectsBtn);

    expect(screen.getByRole('heading', { name: 'Audio Effects' })).toBeInTheDocument();
    expect(screen.getByText('Effects Architect')).toBeInTheDocument();
    expect(screen.getByText('0 of 0 Lessons completed')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByTestId('path-badge-status')).toHaveTextContent('Locked');
  });

  it('unlocks Effects Architect after completing all 10 Audio Effects Modules without unlocking Pathfinder', async () => {
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: PATHS,
      now: () => '2026-12-28T12:30:00.000Z',
    });

    const effectsLessons = getOrderedPathLessons(PATHS[1], MODULES);
    expect(effectsLessons).toHaveLength(10);
    for (const lesson of effectsLessons) {
      await progress.completeLesson(lesson);
    }

    expect(progress.badges.some((b) => b.badgeId === 'effects-architect')).toBe(true);
    expect(progress.badges.some((b) => b.badgeId === 'pathfinder')).toBe(false);

    render(HomeView, {
      props: { path: PATHS[1], modules: MODULES, progress },
    });
    expect(screen.getByText('10 of 10 Lessons completed')).toBeInTheDocument();
    expect(screen.getByTestId('path-badge-status')).toHaveTextContent('Unlocked');
  });
});
