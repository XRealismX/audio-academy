import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import CompletionToast from './CompletionToast.svelte';

describe('CompletionToast', () => {
  it('displays +XP earned, unlocked Badge metadata, and dismisses cleanly', async () => {
    const onDismiss = vi.fn();
    render(CompletionToast, {
      props: {
        award: {
          xpAwarded: 160,
          newlyUnlockedBadges: [
            { badgeId: 'sound-foundations', unlockedAt: '2026-12-28T12:00:00.000Z' },
          ],
        },
        badgeDefinitions: [
          {
            id: 'sound-foundations',
            name: 'Sound Foundations',
            description: 'Complete every Lesson in What is Sound?',
          },
        ],
        onDismiss,
        autoDismissMs: 0,
      },
    });

    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent('+160 XP earned');
    expect(toast).toHaveTextContent('Sound Foundations');
    expect(toast).toHaveTextContent('Complete every Lesson in What is Sound?');

    await fireEvent.click(screen.getByRole('button', { name: /dismiss celebration/i }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
