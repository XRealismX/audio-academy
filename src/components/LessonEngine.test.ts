import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import {
  frequencyAndPitchLesson,
  waveformsAndTimbreLesson,
} from '../content/modules/what-is-sound';
import type { Lesson } from '../lib/content/schema';
import TestWidget from './__fixtures__/TestWidget.svelte';
import LessonEngine from './LessonEngine.svelte';

describe('LessonEngine', () => {
  it('renders explainer, Widget slot, and Knowledge Checks in order from Lesson content', () => {
    const { container } = render(LessonEngine, {
      props: { lesson: frequencyAndPitchLesson },
    });

    expect(screen.getByRole('heading', { name: 'Frequency & Pitch' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /explainer/i })).toHaveTextContent(
      /repeating waves of compression/i,
    );
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Oscillator & Waveform Visualizer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /play/i })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: /frequency/i })).toBeInTheDocument();
    expect(screen.queryByText('Placeholder')).not.toBeInTheDocument();
    expect(
      screen.getByText(/What does a sound wave’s frequency in Hertz/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/raise a tone from 440 Hz to 880 Hz/i),
    ).toBeInTheDocument();

    const explainerSection = screen.getByRole('region', { name: /explainer/i });
    const widgetsSection = screen.getByRole('region', { name: /interactive widgets/i });
    const checksSection = screen.getByRole('region', { name: /knowledge checks/i });

    expect(
      explainerSection.compareDocumentPosition(widgetsSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      widgetsSection.compareDocumentPosition(checksSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows corrective feedback on wrong answers and requires both checks to pass to complete the Lesson', async () => {
    render(LessonEngine, {
      props: { lesson: frequencyAndPitchLesson },
    });

    expect(screen.queryByText(/lesson complete/i)).not.toBeInTheDocument();

    // Wrong answer on Check 1
    await fireEvent.click(screen.getByRole('button', { name: /how loud the sound feels/i }));
    expect(screen.getByText(/loudness relates to amplitude/i)).toBeInTheDocument();
    expect(screen.queryByText(/lesson complete/i)).not.toBeInTheDocument();

    // Correct answer on Check 1 (still incomplete until Check 2 passes)
    await fireEvent.click(screen.getByRole('button', { name: /how many full vibration cycles/i }));
    expect(screen.getByText(/1 Hz means one full cycle per second/i)).toBeInTheDocument();
    expect(screen.getByText(/1 of 2 checks passed/i)).toBeInTheDocument();
    expect(screen.queryByText(/lesson complete/i)).not.toBeInTheDocument();

    // Correct answer on Check 2 completes the Lesson
    await fireEvent.click(screen.getByRole('button', { name: /it rises by one octave/i }));
    expect(screen.getByText(/doubling frequency always moves the pitch up/i)).toBeInTheDocument();
    expect(screen.getByText(/2 of 2 checks passed/i)).toBeInTheDocument();
    expect(screen.getByText(/lesson complete/i)).toBeInTheDocument();
  });

  it('renders a different conforming Lesson and custom Widget with zero engine changes', async () => {
    const customLesson: Lesson = {
      id: 'synthetic-amplitude',
      title: 'Amplitude Basics',
      summary: 'Synthetic Lesson verifying generic rendering.',
      explainer: [
        { kind: 'paragraph', text: 'Amplitude describes how far a wave moves from rest.' },
        {
          kind: 'diagram',
          title: 'Peak amplitude',
          caption: 'Tall waves carry more energy.',
          svg: '<svg viewBox="0 0 100 40"><path d="M0 20 L25 2 L75 38 L100 20" /></svg>',
        },
      ],
      widgets: [
        {
          id: 'custom-meter',
          title: 'Custom Level Widget',
          description: 'Rendered directly into the Widget slot.',
          component: TestWidget,
        },
      ],
      knowledgeChecks: [
        {
          id: 'amp-1',
          prompt: 'Which property corresponds most closely to loudness?',
          options: [
            { id: 'amplitude', label: 'Amplitude', feedback: 'Yes — amplitude maps to loudness.' },
            { id: 'phase', label: 'Phase', feedback: 'Phase describes timing offset, not loudness.' },
          ],
          correctOptionId: 'amplitude',
        },
        {
          id: 'amp-2',
          prompt: 'A taller waveform usually has:',
          options: [
            { id: 'higher-peak', label: 'Higher peak level', feedback: 'Right — taller equals higher peak.' },
            { id: 'higher-pitch', label: 'Higher pitch', feedback: 'Pitch comes from frequency, not height.' },
          ],
          correctOptionId: 'higher-peak',
        },
      ],
    };

    render(LessonEngine, { props: { lesson: customLesson } });

    expect(screen.getByRole('heading', { name: 'Amplitude Basics' })).toBeInTheDocument();
    expect(screen.getByTestId('custom-widget')).toHaveTextContent('Custom Level Widget');
    expect(screen.queryByText('Placeholder')).not.toBeInTheDocument();

    const checksSection = screen.getByRole('region', { name: /knowledge checks/i });
    await fireEvent.click(within(checksSection).getByRole('button', { name: 'Amplitude' }));
    await fireEvent.click(within(checksSection).getByRole('button', { name: 'Higher peak level' }));

    expect(screen.getByText(/lesson complete/i)).toBeInTheDocument();
  });

  it('hydrates passed Knowledge Checks when completed is true without firing onComplete', async () => {
    const onComplete = vi.fn();
    render(LessonEngine, {
      props: { lesson: frequencyAndPitchLesson, completed: true, onComplete },
    });

    const checkOneCorrect = screen.getByRole('button', { name: /how many full vibration cycles/i });
    const checkTwoCorrect = screen.getByRole('button', { name: /it rises by one octave/i });

    expect(screen.getByText(/2 of 2 checks passed/i)).toBeInTheDocument();
    expect(checkOneCorrect).toHaveAttribute('aria-pressed', 'true');
    expect(checkTwoCorrect).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/1 Hz means one full cycle per second/i)).toBeInTheDocument();
    expect(screen.getByText(/doubling frequency always moves the pitch up/i)).toBeInTheDocument();
    expect(screen.getByText(/lesson complete/i)).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // Selecting a wrong option on Check 1 preserves Check 2 as passed
    await fireEvent.click(screen.getByRole('button', { name: /how loud the sound feels/i }));
    expect(screen.getByText(/loudness relates to amplitude/i)).toBeInTheDocument();
    expect(screen.getByText(/1 of 2 checks passed/i)).toBeInTheDocument();
    expect(checkTwoCorrect).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText(/lesson complete/i)).not.toBeInTheDocument();

    // Selecting the right option again restores 2 of 2 checks passed
    await fireEvent.click(checkOneCorrect);
    expect(screen.getByText(/2 of 2 checks passed/i)).toBeInTheDocument();
    expect(screen.getByText(/lesson complete/i)).toBeInTheDocument();
  });

  it('shuffles Knowledge Check options on incomplete Lessons without reshuffling mid-attempt or on completed Lessons', async () => {
    const firstCheckAuthored = frequencyAndPitchLesson.knowledgeChecks[0].options.map(
      (option) => option.label,
    );
    const getFirstCheckLabels = () => {
      const checksRegion = screen.getByRole('region', { name: /knowledge checks/i });
      const firstGroup = checksRegion.querySelectorAll('fieldset')[0];
      return [...firstGroup.querySelectorAll('button')].map((button) => button.textContent?.trim());
    };

    const incompleteRender = render(LessonEngine, {
      props: { lesson: frequencyAndPitchLesson, rng: () => 0 },
    });

    const initialShuffled = getFirstCheckLabels();
    expect(initialShuffled[0]).not.toBe(firstCheckAuthored[0]);
    expect([...initialShuffled].sort()).toEqual([...firstCheckAuthored].sort());
    // Authored Lesson object must remain unmutated
    expect(
      frequencyAndPitchLesson.knowledgeChecks[0].options.map((option) => option.label),
    ).toEqual(firstCheckAuthored);

    // Selecting wrong then right option must NOT reshuffle mid-session
    await fireEvent.click(screen.getByRole('button', { name: /how loud the sound feels/i }));
    expect(getFirstCheckLabels()).toEqual(initialShuffled);
    await fireEvent.click(screen.getByRole('button', { name: /how many full vibration cycles/i }));
    expect(getFirstCheckLabels()).toEqual(initialShuffled);
    incompleteRender.unmount();

    // Completed Lessons keep deterministic authored order even when RNG would shuffle
    render(LessonEngine, {
      props: { lesson: frequencyAndPitchLesson, completed: true, rng: () => 0 },
    });
    expect(getFirstCheckLabels()).toEqual(firstCheckAuthored);
  });

  it('recomputes option order cleanly across A (incomplete) -> B (completed) -> A transitions', async () => {
    const firstCheckAuthored = frequencyAndPitchLesson.knowledgeChecks[0].options.map(
      (option) => option.label,
    );
    const getFirstCheckLabels = () => {
      const checksRegion = screen.getByRole('region', { name: /knowledge checks/i });
      const firstGroup = checksRegion.querySelectorAll('fieldset')[0];
      return [...firstGroup.querySelectorAll('button')].map((button) => button.textContent?.trim());
    };

    const { rerender } = render(LessonEngine, {
      props: { lesson: frequencyAndPitchLesson, completed: false, rng: () => 0 },
    });
    const shuffledA = getFirstCheckLabels();
    expect(shuffledA[0]).not.toBe(firstCheckAuthored[0]);

    // Switching to completed Lesson B shows authored order for B
    await rerender({ lesson: waveformsAndTimbreLesson, completed: true, rng: () => 0 });
    expect(getFirstCheckLabels()).toEqual(
      waveformsAndTimbreLesson.knowledgeChecks[0].options.map((option) => option.label),
    );

    // Switching back to now-completed A must show authored order, not stale shuffledA
    await rerender({ lesson: frequencyAndPitchLesson, completed: true, rng: () => 0 });
    expect(getFirstCheckLabels()).toEqual(firstCheckAuthored);

    // Switching to incomplete B and back to incomplete A with a new RNG freshly shuffles A
    await rerender({ lesson: waveformsAndTimbreLesson, completed: true, rng: () => 0 });
    let callCount = 0;
    const altRng = () => ((callCount++ % 2) === 0 ? 0.4 : 0.1);
    await rerender({ lesson: frequencyAndPitchLesson, completed: false, rng: altRng });
    expect(getFirstCheckLabels()).not.toEqual(firstCheckAuthored);
  });

  it('renders terminology tooltips in explainer and Widget descriptions, never in Knowledge Checks', async () => {
    render(LessonEngine, {
      props: { lesson: frequencyAndPitchLesson },
    });

    const explainerSection = screen.getByRole('region', { name: /explainer/i });
    const widgetsSection = screen.getByRole('region', { name: /interactive widgets/i });
    const checksSection = screen.getByRole('region', { name: /knowledge checks/i });

    const calloutTrigger = within(explainerSection).getAllByRole('button', { name: /^Hertz$/i })[0];
    const widgetTrigger = within(widgetsSection).getAllByRole('button', { name: /^Hz$/i })[0];
    expect(calloutTrigger.className).toContain('underline');
    expect(calloutTrigger.className).toContain('text-sky-300');
    expect(widgetTrigger.className).toContain('underline');
    expect(within(checksSection).queryAllByRole('button', { expanded: false })).toHaveLength(0);

    // Only one tooltip stays open at a time across explainer and Widget blocks
    await fireEvent.click(calloutTrigger);
    expect(calloutTrigger).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.click(widgetTrigger);
    expect(calloutTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(widgetTrigger).toHaveAttribute('aria-expanded', 'true');

    // Selecting an option reveals feedback mentioning terms like amplitude, Hz, pitch, and octave — still zero triggers
    await fireEvent.click(
      within(checksSection).getByRole('button', { name: /how loud the sound feels/i }),
    );
    expect(screen.getByText(/loudness relates to amplitude/i)).toBeInTheDocument();
    expect(within(checksSection).queryAllByRole('button', { expanded: false })).toHaveLength(0);
  });

  it('annotates terminology inside StubWidget descriptions', () => {
    const stubLesson: Lesson = {
      id: 'stub-tooltip-check',
      title: 'Stub Lesson',
      summary: 'Checks StubWidget annotation.',
      explainer: [{ kind: 'paragraph', text: 'Intro paragraph.' }],
      widgets: [
        {
          id: 'stub-widget',
          title: 'Future Widget',
          description: 'Explore headroom and clipping later.',
        },
      ],
      knowledgeChecks: [
        {
          id: 'kc-1',
          prompt: 'Pick one.',
          options: [
            { id: 'a', label: 'Yes', feedback: 'Correct — this confirms the check works.' },
            { id: 'b', label: 'No', feedback: 'Not quite — yes is the intended option.' },
          ],
          correctOptionId: 'a',
        },
      ],
    };

    render(LessonEngine, { props: { lesson: stubLesson } });
    const widgetsSection = screen.getByRole('region', { name: /interactive widgets/i });
    expect(within(widgetsSection).getByRole('button', { name: /^headroom$/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(within(widgetsSection).getByRole('button', { name: /^clipping$/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('renders free-flowing interleaved blocks with a Widget before prose and Knowledge Checks at the bottom', () => {
    const interleavedLesson: Lesson = {
      id: 'widget-first-lesson',
      title: 'Widget First',
      summary: 'Explore before reading prose.',
      explainer: [],
      widgets: [],
      blocks: [
        {
          kind: 'widget',
          widget: {
            id: 'opening-widget',
            title: 'Opening Interactive Widget',
            description: 'Try adjusting first.',
            component: TestWidget,
          },
        },
        {
          kind: 'paragraph',
          text: 'Explanation follows hands-on exploration.',
        },
      ],
      knowledgeChecks: [
        {
          id: 'wf-check',
          prompt: 'Which came first?',
          options: [
            { id: 'widget', label: 'The widget', feedback: 'Correct: exploration opened the Lesson.' },
            { id: 'quiz', label: 'The check', feedback: 'Not quite: checks stay pinned at the bottom.' },
          ],
          correctOptionId: 'widget',
        },
      ],
    };

    render(LessonEngine, { props: { lesson: interleavedLesson } });

    const widgetEl = screen.getByText('Opening Interactive Widget');
    const proseEl = screen.getByText('Explanation follows hands-on exploration.');
    const checksSection = screen.getByRole('region', { name: /knowledge checks/i });

    expect(widgetEl.compareDocumentPosition(proseEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(proseEl.compareDocumentPosition(checksSection) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
