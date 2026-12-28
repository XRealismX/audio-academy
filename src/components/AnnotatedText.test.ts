import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import type { AudioTermDefinition } from '../lib/content/terminology';
import AnnotatedText from './AnnotatedText.svelte';

const testTerms: readonly AudioTermDefinition[] = [
  {
    id: 'amplitude',
    term: 'Amplitude',
    definition: 'How far a wave rises above and drops below its resting centerline.',
    lessonId: 'amplitude-and-loudness',
  },
  {
    id: 'clipping',
    term: 'Clipping',
    aliases: ['hard clipping'],
    definition: 'Peaks flattened at 0 dBFS, adding harsh harmonic grit.',
    lessonId: 'clipping-and-headroom',
  },
];

describe('AnnotatedText', () => {
  it('renders plain text alongside styled interactive triggers for matched terms', () => {
    render(AnnotatedText, {
      props: {
        text: 'Watch amplitude before hard clipping starts.',
        terms: testTerms,
      },
    });

    const amplitudeBtn = screen.getByRole('button', { name: 'amplitude' });
    const clippingBtn = screen.getByRole('button', { name: 'hard clipping' });

    expect(amplitudeBtn).toHaveAttribute('aria-expanded', 'false');
    expect(clippingBtn).toHaveAttribute('aria-expanded', 'false');
    expect(amplitudeBtn.className).toContain('underline');
    expect(amplitudeBtn.className).toContain('text-sky-300');
    expect(screen.queryByRole('button', { name: /go to lesson/i })).not.toBeInTheDocument();
  });

  it('opens popover on hover, focus, and click, and navigates via "Go to Lesson →"', async () => {
    const onSelectLesson = vi.fn();
    render(AnnotatedText, {
      props: {
        text: 'Check amplitude here.',
        terms: testTerms,
        currentLessonId: 'frequency-and-pitch',
        onSelectLesson,
      },
    });

    const trigger = screen.getByRole('button', { name: 'amplitude' });

    // Hover opens and mouseleave closes when not pinned
    await fireEvent.mouseEnter(trigger.parentElement!);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/resting centerline/i)).toBeInTheDocument();
    await fireEvent.mouseLeave(trigger.parentElement!);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Focus opens popover
    await fireEvent.focus(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Clicking "Go to Lesson →" navigates and closes popover
    const goButton = screen.getByRole('button', { name: /go to lesson/i });
    await fireEvent.click(goButton);
    expect(onSelectLesson).toHaveBeenCalledWith('amplitude-and-loudness');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Click toggles pin on/off
    await fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.mouseLeave(trigger.parentElement!);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows "Covered in this Lesson" and omits "Go to Lesson →" when already on the target Lesson', async () => {
    const onSelectLesson = vi.fn();
    render(AnnotatedText, {
      props: {
        text: 'Check amplitude here.',
        terms: testTerms,
        currentLessonId: 'amplitude-and-loudness',
        onSelectLesson,
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: 'amplitude' }));
    expect(screen.getByText(/covered in this lesson/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /go to lesson/i })).not.toBeInTheDocument();
  });

  it('dismisses on Escape (restoring focus only when focused inside), focusout, and outside pointerdown', async () => {
    render(AnnotatedText, {
      props: {
        text: 'Check amplitude here.',
        terms: testTerms,
        currentLessonId: 'frequency-and-pitch',
      },
    });

    const trigger = screen.getByRole('button', { name: 'amplitude' });

    // Open via focused click (real browsers focus the button on click), dismiss via Escape -> focus returns to trigger
    trigger.focus();
    await fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(trigger);

    // Open via hover while focus is elsewhere -> Escape closes without stealing focus
    const outsideButton = document.createElement('button');
    document.body.appendChild(outsideButton);
    outsideButton.focus();
    await fireEvent.mouseEnter(trigger.parentElement!);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(outsideButton);
    outsideButton.remove();

    // Open via focus, dismiss via focusout leaving wrapper
    await fireEvent.focus(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.focusOut(trigger.parentElement!, { relatedTarget: document.body });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Open again, dismiss via outside pointerdown
    await fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.pointerDown(document.body);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('replaces a pinned term cleanly when hovering another term', async () => {
    render(AnnotatedText, {
      props: {
        text: 'Watch amplitude before hard clipping starts.',
        terms: testTerms,
      },
    });

    const amplitudeBtn = screen.getByRole('button', { name: 'amplitude' });
    const clippingBtn = screen.getByRole('button', { name: 'hard clipping' });

    await fireEvent.click(amplitudeBtn);
    expect(amplitudeBtn).toHaveAttribute('aria-expanded', 'true');

    await fireEvent.mouseEnter(clippingBtn.parentElement!);
    expect(amplitudeBtn).toHaveAttribute('aria-expanded', 'false');
    expect(clippingBtn).toHaveAttribute('aria-expanded', 'true');

    await fireEvent.mouseLeave(clippingBtn.parentElement!);
    expect(clippingBtn).toHaveAttribute('aria-expanded', 'false');

    // Clicking amplitude again must open it (no stale pinned state)
    await fireEvent.click(amplitudeBtn);
    expect(amplitudeBtn).toHaveAttribute('aria-expanded', 'true');
  });
});
