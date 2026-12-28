import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import * as chime from '../lib/audio/chime';
import { audioSettingsStore } from '../lib/audio/settings.svelte';
import { ALL_LESSONS, MODULES } from '../content';
import type { ProgressProfile } from '../lib/progress/engine';
import type { ProgressStorage } from '../lib/progress/persistence';
import { createProgressStore } from '../lib/progress/store.svelte';
import LessonView from './LessonView.svelte';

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

describe('LessonView bottom progression navigation', () => {
  it('omits Previous on the first Lesson and navigates forward to Waveforms & Timbre', async () => {
    const onSelectLesson = vi.fn();
    const onScrollTop = vi.fn();
    const progress = createProgressStore(createMemoryStorage(), { modules: MODULES, paths: [] });

    render(LessonView, {
      props: {
        progress,
        lessonId: ALL_LESSONS[0].id,
        onSelectLesson,
        onScrollTop,
      },
    });

    const bottomNav = screen.getByRole('navigation', { name: /lesson progression/i });
    expect(within(bottomNav).queryByRole('button', { name: /previous/i })).not.toBeInTheDocument();

    await fireEvent.click(
      within(bottomNav).getByRole('button', { name: /next.*waveforms & timbre/i }),
    );
    expect(onSelectLesson).toHaveBeenCalledWith(ALL_LESSONS[1].id);
    expect(onScrollTop).toHaveBeenCalledOnce();
  });

  it('shows both Previous and Next across Module boundaries and clears prior award banner', async () => {
    const onSelectLesson = vi.fn();
    const onScrollTop = vi.fn();
    const progress = createProgressStore(createMemoryStorage(), {
      modules: MODULES,
      paths: [],
      now: () => '2026-12-28T05:00:00.000Z',
    });

    // Complete Amplitude & Loudness (last Lesson of Module 1) to display the XP award banner
    const { rerender } = render(LessonView, {
      props: {
        progress,
        lessonId: 'amplitude-and-loudness',
        onSelectLesson,
        onScrollTop,
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: /peak displacement from the centerline/i }));
    await fireEvent.click(screen.getByRole('button', { name: /higher amplitude and louder playback/i }));
    await fireEvent.click(screen.getByRole('button', { name: /noticeably louder while pitch and sawtooth timbre stay unchanged/i }));
    await waitFor(() => {
      expect(screen.getByText(/\+60 XP earned/i)).toBeInTheDocument();
    });

    const bottomNav = screen.getByRole('navigation', { name: /lesson progression/i });
    expect(
      within(bottomNav).getByRole('button', { name: /previous.*waveforms & timbre/i }),
    ).toBeInTheDocument();
    await fireEvent.click(within(bottomNav).getByRole('button', { name: /next.*decibels/i }));

    expect(onSelectLesson).toHaveBeenCalledWith('decibels');
    expect(onScrollTop).toHaveBeenCalledOnce();
    expect(screen.queryByText(/\+60 XP earned/i)).not.toBeInTheDocument();

    await rerender({
      progress,
      lessonId: 'decibels',
      onSelectLesson,
      onScrollTop,
    });
    const moduleTwoNav = screen.getByRole('navigation', { name: /lesson progression/i });
    await fireEvent.click(
      within(moduleTwoNav).getByRole('button', { name: /previous.*amplitude & loudness/i }),
    );
    expect(onSelectLesson).toHaveBeenCalledWith('amplitude-and-loudness');
    expect(onScrollTop).toHaveBeenCalledTimes(2);
  });

  it('offers Home and Profile navigation actions on the final Lesson instead of a dead Next button', async () => {
    const onNavigate = vi.fn();
    const progress = createProgressStore(createMemoryStorage(), { modules: MODULES, paths: [] });

    render(LessonView, {
      props: {
        progress,
        lessonId: ALL_LESSONS[ALL_LESSONS.length - 1].id,
        onNavigate,
      },
    });

    const bottomNav = screen.getByRole('navigation', { name: /lesson progression/i });
    const previousLesson = ALL_LESSONS[ALL_LESSONS.length - 2];
    expect(
      within(bottomNav).getByRole('button', {
        name: new RegExp(`previous.*${previousLesson.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'),
      }),
    ).toBeInTheDocument();
    expect(within(bottomNav).queryByRole('button', { name: /next/i })).not.toBeInTheDocument();

    await fireEvent.click(within(bottomNav).getByRole('button', { name: /back to home/i }));
    expect(onNavigate).toHaveBeenCalledWith('home');

    await fireEvent.click(within(bottomNav).getByRole('button', { name: /view profile/i }));
    expect(onNavigate).toHaveBeenCalledWith('profile');
  });

  it('navigates directly to the linked Lesson when clicking "Go to Lesson →" in a term tooltip', async () => {
    const onSelectLesson = vi.fn();
    const onScrollTop = vi.fn();
    const progress = createProgressStore(createMemoryStorage(), { modules: MODULES, paths: [] });

    render(LessonView, {
      props: {
        progress,
        lessonId: 'amplitude-and-loudness',
        onSelectLesson,
        onScrollTop,
      },
    });

    const contentSection = screen.getByRole('region', { name: /lesson content/i });
    const termButton = within(contentSection).getAllByRole('button', {
      name: /^decibels$/i,
    })[0];
    await fireEvent.click(termButton);
    await fireEvent.click(screen.getByRole('button', { name: /go to lesson/i }));

    expect(onSelectLesson).toHaveBeenCalledWith('decibels');
    expect(onScrollTop).toHaveBeenCalledOnce();
  });

  it('keeps top navigation compact with active-Module pills and a Path-grouped Module switcher', async () => {
    const onSelectLesson = vi.fn();
    const onScrollTop = vi.fn();
    const progress = createProgressStore(createMemoryStorage(), { modules: MODULES, paths: [] });

    render(LessonView, {
      props: {
        progress,
        lessonId: 'frequency-and-pitch',
        onSelectLesson,
        onScrollTop,
      },
    });

    const topNav = screen.getByRole('navigation', { name: /module lessons/i });
    expect(within(topNav).getByRole('button', { name: /Waveforms & Timbre/i })).toBeInTheDocument();
    expect(within(topNav).queryByRole('button', { name: /Compression/i })).not.toBeInTheDocument();

    const trigger = within(topNav).getByRole('button', { name: /Foundations.*What is Sound\?/i });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const menu = screen.getByRole('menu', { name: /modules/i });
    expect(within(menu).getByRole('group', { name: 'Foundations' })).toBeInTheDocument();
    expect(within(menu).getByRole('group', { name: 'Audio Effects' })).toBeInTheDocument();
    expect(
      within(menu).getByRole('menuitem', { name: /What is Sound\?/i }),
    ).toHaveAttribute('aria-current', 'true');
    expect(within(menu).getByRole('menuitem', { name: /What is Sound\?.*0\/3/i })).toBeInTheDocument();

    // Arrow key roving focus + Escape returns focus to trigger
    await fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(
      within(menu).getByRole('menuitem', { name: /What is Sound\?/i }),
    );
    await fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(
      within(menu).getByRole('menuitem', { name: /Gain & Decibels/i }),
    );
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: /modules/i })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);

    // Outside click dismisses dropdown
    await fireEvent.click(trigger);
    expect(screen.getByRole('menu', { name: /modules/i })).toBeInTheDocument();
    await fireEvent.click(document.body);
    expect(screen.queryByRole('menu', { name: /modules/i })).not.toBeInTheDocument();

    await fireEvent.click(trigger);
    await fireEvent.click(screen.getByRole('menuitem', { name: /EQ \(Equalization\)/i }));
    expect(onSelectLesson).toHaveBeenCalledWith('eq-equalization');
    expect(onScrollTop).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu', { name: /modules/i })).not.toBeInTheDocument();
  });

  it('triggers completion chime only when celebrationSoundsEnabled is true', async () => {
    const chimeSpy = vi.spyOn(chime, 'playCompletionChime').mockResolvedValue(true);
    const prevEnabled = audioSettingsStore.celebrationSoundsEnabled;
    try {
      if (audioSettingsStore.celebrationSoundsEnabled) {
        await audioSettingsStore.toggleCelebrationSounds();
      }
      const mutedProgress = createProgressStore(createMemoryStorage(), {
        modules: MODULES,
        paths: [],
        now: () => '2026-12-28T05:00:00.000Z',
      });
      const first = render(LessonView, {
        props: { progress: mutedProgress, lessonId: 'frequency-and-pitch' },
      });
      await fireEvent.click(screen.getByRole('button', { name: /how many full vibration cycles/i }));
      await fireEvent.click(screen.getByRole('button', { name: /it rises by one octave/i }));
      await fireEvent.click(screen.getByRole('button', { name: /^660 Hz$/i }));
      await waitFor(() => expect(mutedProgress.xp).toBe(60));
      expect(chimeSpy).not.toHaveBeenCalled();
      first.unmount();

      if (!audioSettingsStore.celebrationSoundsEnabled) {
        await audioSettingsStore.toggleCelebrationSounds();
      }
      const unmutedProgress = createProgressStore(createMemoryStorage(), {
        modules: MODULES,
        paths: [],
        now: () => '2026-12-28T05:01:00.000Z',
      });
      render(LessonView, {
        props: { progress: unmutedProgress, lessonId: 'frequency-and-pitch' },
      });
      await fireEvent.click(screen.getByRole('button', { name: /how many full vibration cycles/i }));
      await fireEvent.click(screen.getByRole('button', { name: /it rises by one octave/i }));
      await fireEvent.click(screen.getByRole('button', { name: /^660 Hz$/i }));
      await waitFor(() => expect(chimeSpy).toHaveBeenCalledWith('badge'));
    } finally {
      if (audioSettingsStore.celebrationSoundsEnabled !== prevEnabled) {
        await audioSettingsStore.toggleCelebrationSounds();
      }
      chimeSpy.mockRestore();
    }
  });

  it('unlocks the Module Bonus Challenge after Module completion and awards +50 XP with toast and chime', async () => {
    const chimeSpy = vi.spyOn(chime, 'playCompletionChime').mockResolvedValue(true);
    const prevEnabled = audioSettingsStore.celebrationSoundsEnabled;
    try {
      if (!audioSettingsStore.celebrationSoundsEnabled) {
        await audioSettingsStore.toggleCelebrationSounds();
      }
      const progress = createProgressStore(createMemoryStorage(), {
        modules: MODULES,
        paths: [],
        now: () => '2026-12-28T12:00:00.000Z',
      });

      const soundModule = MODULES.find((m) => m.id === 'what-is-sound')!;
      const beforeUnlock = render(LessonView, {
        props: { progress, lessonId: 'amplitude-and-loudness' },
      });
      expect(screen.getByText(/Complete this Module to unlock the Bonus Challenge/i)).toBeInTheDocument();
      beforeUnlock.unmount();

      for (const lesson of soundModule.lessons) {
        await progress.completeLesson(lesson);
      }

      render(LessonView, {
        props: { progress, lessonId: 'amplitude-and-loudness' },
      });
      expect(screen.getByText('Layered Synth Diagnosis')).toBeInTheDocument();
      await fireEvent.click(screen.getByRole('button', { name: /Halve frequency to 110 Hz/i }));
      await waitFor(() => {
        expect(screen.getByText('Bonus Challenge Mastered')).toBeInTheDocument();
        expect(screen.getByText(/\+50 XP earned/i)).toBeInTheDocument();
        expect(chimeSpy).toHaveBeenCalledWith('lesson');
      });
      expect(progress.completedBonusChallengeIds.has('what-is-sound-bonus')).toBe(true);
    } finally {
      if (audioSettingsStore.celebrationSoundsEnabled !== prevEnabled) {
        await audioSettingsStore.toggleCelebrationSounds();
      }
      chimeSpy.mockRestore();
    }
  });
});
