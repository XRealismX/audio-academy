import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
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
  it('shows initial zero XP, incomplete progress, and locked First Steps Badge', () => {
    const progress = createProgressStore(createMemoryStorage(), () => '2026-12-27T22:15:00.000Z');
    render(ProfileView, { props: { progress, totalLessons: 1 } });

    expect(screen.getByText('0 XP')).toBeInTheDocument();
    expect(screen.getByText('0 of 1 Lessons completed')).toBeInTheDocument();
    expect(screen.getByText('First Steps')).toBeInTheDocument();
    expect(screen.getByText('Locked')).toBeInTheDocument();
  });

  it('awards XP and First Steps on completing Lesson 1, reflects them in Profile, and resets to zero', async () => {
    const progress = createProgressStore(createMemoryStorage(), () => '2026-12-27T22:15:00.000Z');

    const lessonRender = render(LessonView, { props: { progress } });
    await fireEvent.click(screen.getByRole('button', { name: /how many full vibration cycles/i }));
    await fireEvent.click(screen.getByRole('button', { name: /it rises by one octave/i }));

    await waitFor(() => {
      expect(screen.getByText(/\+60 XP/i)).toBeInTheDocument();
      expect(screen.getByText(/First Steps/i)).toBeInTheDocument();
    });
    lessonRender.unmount();

    render(ProfileView, { props: { progress, totalLessons: 1 } });
    expect(screen.getByText('60 XP')).toBeInTheDocument();
    expect(screen.getByText('1 of 1 Lessons completed')).toBeInTheDocument();
    expect(screen.getByText('Unlocked')).toBeInTheDocument();

    await fireEvent.click(screen.getByRole('button', { name: /reset progress/i }));
    await waitFor(() => {
      expect(screen.getByText('0 XP')).toBeInTheDocument();
      expect(screen.getByText('0 of 1 Lessons completed')).toBeInTheDocument();
      expect(screen.getByText('Locked')).toBeInTheDocument();
    });
  });
});
