import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import {
  frequencyAndPitchLesson,
  waveformsAndTimbreLesson,
} from '../content/modules/what-is-sound';
import { isMultipleChoiceCheck, type Lesson } from '../lib/content/schema';
import TestGoalWidget from './__fixtures__/TestGoalWidget.svelte';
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

    // Correct answer on Check 2 (still incomplete until Applied Challenge passes)
    await fireEvent.click(screen.getByRole('button', { name: /it rises by one octave/i }));
    expect(screen.getByText(/doubling frequency always moves the pitch up/i)).toBeInTheDocument();
    expect(screen.getByText(/2 of 2 checks passed/i)).toBeInTheDocument();
    expect(screen.queryByText(/lesson complete/i)).not.toBeInTheDocument();

    // Correct answer on Applied Challenge completes the Lesson
    await fireEvent.click(screen.getByRole('button', { name: /^660 Hz$/i }));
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
    const firstCheck = frequencyAndPitchLesson.knowledgeChecks[0];
    if (!isMultipleChoiceCheck(firstCheck)) throw new Error('Expected multiple-choice check');
    const firstCheckAuthored = firstCheck.options.map((option) => option.label);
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
    expect(firstCheck.options.map((option) => option.label)).toEqual(firstCheckAuthored);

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
    const firstCheckA = frequencyAndPitchLesson.knowledgeChecks[0];
    const firstCheckB = waveformsAndTimbreLesson.knowledgeChecks[0];
    if (!isMultipleChoiceCheck(firstCheckA) || !isMultipleChoiceCheck(firstCheckB)) {
      throw new Error('Expected multiple-choice check');
    }
    const firstCheckAuthored = firstCheckA.options.map((option) => option.label);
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
    expect(getFirstCheckLabels()).toEqual(firstCheckB.options.map((option) => option.label));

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

  it('renders and grades ordering, matching, true-false, scenario, and fill-in-blank checks', async () => {
    const onComplete = vi.fn();
    const diverseLesson: Lesson = {
      id: 'diverse-checks-lesson',
      title: 'Diverse Checks',
      summary: 'Tests all five non-MCQ check types.',
      explainer: [{ kind: 'paragraph', text: 'Practice each format below.' }],
      widgets: [],
      knowledgeChecks: [
        {
          kind: 'ordering',
          id: 'ord-1',
          prompt: 'Order input before output.',
          items: [
            { id: 'out', label: 'Output' },
            { id: 'in', label: 'Input' },
          ],
          correctOrder: ['in', 'out'],
          correctFeedback: 'Input feeds into output in every signal chain.',
          incorrectFeedback: 'Swap them so input comes before output.',
        },
        {
          kind: 'matching',
          id: 'match-1',
          prompt: 'Match units.',
          pairs: [
            { id: 'freq', prompt: 'Frequency', answer: 'Hz' },
            { id: 'level', prompt: 'Level', answer: 'dB' },
          ],
          correctFeedback: 'Both units match the quantity they measure.',
          incorrectFeedback: 'Review which unit measures cycles versus level.',
        },
        {
          kind: 'true-false',
          id: 'tf-1',
          prompt: 'Amplitude is measured in Hertz.',
          isTrue: false,
          correctionOptions: [
            {
              id: 'db',
              label: 'Amplitude/level is commonly measured in dB.',
              feedback: 'Correct — Hertz measures frequency, not amplitude.',
            },
            {
              id: 'bpm',
              label: 'Amplitude is measured in BPM.',
              feedback: 'BPM measures tempo, whereas dB measures level.',
            },
          ],
          correctCorrectionId: 'db',
          correctFeedback: 'Nice catch — Hz measures frequency, not amplitude.',
          incorrectFeedback: 'False — Hertz counts cycles per second, not amplitude.',
        },
        {
          kind: 'scenario',
          id: 'scen-1',
          prompt: 'Choose the first fix.',
          scenario: 'Your bass track rumbles below 30 Hz.',
          options: [
            { id: 'hpf', label: 'Add a gentle high-pass filter', feedback: 'Yes — clearing sub-rumble frees headroom.' },
            { id: 'boost', label: 'Boost 20 Hz by 6 dB', feedback: 'Boosting sub-rumble wastes headroom and muddies the mix.' },
          ],
          correctOptionId: 'hpf',
        },
        {
          kind: 'fill-in-blank',
          id: 'fib-1',
          prompt: 'Type the unit for cycles per second.',
          acceptedAnswers: ['hz', 'hertz'],
          placeholder: 'e.g. Hz',
          correctFeedback: 'Right — Hz (Hertz) counts cycles per second.',
          incorrectFeedback: 'Cycles per second is measured in Hertz (Hz).',
        },
      ],
    };

    render(LessonEngine, { props: { lesson: diverseLesson, onComplete } });

    // Ordering: submit wrong, move Input up, submit right
    await fireEvent.click(screen.getByRole('button', { name: 'Check order' }));
    expect(screen.getByText(/swap them so input comes before output/i)).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Move Input up' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Check order' }));
    expect(screen.getByText(/input feeds into output/i)).toBeInTheDocument();

    // Matching
    await fireEvent.change(screen.getByLabelText('Frequency'), { target: { value: 'Hz' } });
    await fireEvent.change(screen.getByLabelText('Level'), { target: { value: 'dB' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Check matches' }));
    expect(screen.getByText(/both units match/i)).toBeInTheDocument();

    // True/False with correction
    await fireEvent.click(screen.getByRole('button', { name: 'False' }));
    await fireEvent.click(screen.getByRole('button', { name: /commonly measured in dB/i }));
    expect(screen.getByText(/Hertz measures frequency, not amplitude/i)).toBeInTheDocument();

    // Scenario
    await fireEvent.click(screen.getByRole('button', { name: /gentle high-pass filter/i }));
    expect(screen.getByText(/clearing sub-rumble frees headroom/i)).toBeInTheDocument();

    // Fill-in-blank completes Lesson
    await fireEvent.input(screen.getByLabelText(/cycles per second/i), { target: { value: 'Hz' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByText(/5 of 5 checks passed/i)).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('gates completion on a Widget-backed Applied Challenge and hydrates completed Lessons cleanly', async () => {
    const onComplete = vi.fn();
    const widgetLesson: Lesson = {
      id: 'widget-challenge-lesson',
      title: 'Widget Challenge',
      summary: 'Verifies live Widget goal gating.',
      explainer: [{ kind: 'paragraph', text: 'Dial the control to match the goal.' }],
      widgets: [
        {
          id: 'goal-rack',
          title: 'Goal Test Rack',
          description: 'Mock widget reporting goal status.',
          component: TestGoalWidget,
        },
      ],
      knowledgeChecks: [
        {
          id: 'wc-check',
          prompt: 'Ready?',
          options: [
            { id: 'yes', label: 'Yes', feedback: 'Great — now verify the Applied Challenge below.' },
            { id: 'no', label: 'No', feedback: 'Choose Yes once you are ready to try the challenge.' },
          ],
          correctOptionId: 'yes',
        },
      ],
      appliedChallenge: {
        kind: 'widget',
        id: 'wc-challenge',
        title: 'Dial the target',
        prompt: 'Achieve the target state in Goal Test Rack.',
        widgetId: 'goal-rack',
        passFeedback: 'Target achieved and verified.',
        failFeedback: 'Target is not reached yet.',
      },
    };

    const first = render(LessonEngine, { props: { lesson: widgetLesson, onComplete } });

    await fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
    expect(screen.queryByText(/lesson complete/i)).not.toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // Verify before achieving goal shows failFeedback + hint
    await fireEvent.click(screen.getByRole('button', { name: 'Verify settings' }));
    expect(screen.getByText(/Target is not reached yet/i)).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();

    // Achieve goal and verify
    await fireEvent.click(screen.getByRole('button', { name: 'Achieve Goal' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Verify settings' }));
    expect(screen.getByText(/Target achieved and verified/i)).toBeInTheDocument();
    expect(screen.getByText(/lesson complete.*applied challenge/i)).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
    first.unmount();

    // Hydrate completed: true without firing onComplete
    const hydrateComplete = vi.fn();
    render(LessonEngine, {
      props: { lesson: widgetLesson, completed: true, onComplete: hydrateComplete },
    });
    expect(screen.getByText(/Target achieved and verified/i)).toBeInTheDocument();
    expect(screen.getByText(/lesson complete.*applied challenge/i)).toBeInTheDocument();
    expect(hydrateComplete).not.toHaveBeenCalled();
  });

  it('shows locked teaser before unlock, toggles Widget bonus mode when unlocked, and hydrates mastered state', async () => {
    const onBonusComplete = vi.fn();
    const bonusLesson: Lesson = {
      id: 'bonus-widget-lesson',
      title: 'Bonus Test Lesson',
      summary: 'Tests locked/unlocked/mastered Bonus Challenge lifecycle.',
      explainer: [{ kind: 'paragraph', text: 'Practice bonus tuning below.' }],
      widgets: [
        {
          id: 'goal-rack',
          title: 'Goal Test Rack',
          description: 'Mock widget reporting standard and bonus goals.',
          component: TestGoalWidget,
        },
      ],
      knowledgeChecks: [
        {
          id: 'bc-check',
          prompt: 'Ready?',
          options: [
            { id: 'yes', label: 'Yes', feedback: 'Great — now try the Bonus Challenge below.' },
            { id: 'no', label: 'No', feedback: 'Choose Yes once you are ready to proceed.' },
          ],
          correctOptionId: 'yes',
        },
      ],
    };

    const bonusChallenge = {
      kind: 'widget' as const,
      id: 'test-bonus',
      title: 'Pro Tuning Challenge',
      prompt: 'Hit the tighter target inside Goal Test Rack.',
      widgetId: 'goal-rack',
      passFeedback: 'Bonus challenge mastered and verified.',
      failFeedback: 'Bonus target not reached yet.',
    };

    const locked = render(LessonEngine, {
      props: {
        lesson: bonusLesson,
        completed: false,
        bonusChallenge,
        bonusUnlocked: false,
        bonusCompleted: false,
        onBonusComplete,
      },
    });
    expect(screen.getByText(/Complete this Module to unlock the Bonus Challenge/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Verify bonus settings/i })).not.toBeInTheDocument();
    locked.unmount();

    const unlocked = render(LessonEngine, {
      props: {
        lesson: bonusLesson,
        completed: true,
        bonusChallenge,
        bonusUnlocked: true,
        bonusCompleted: false,
        onBonusComplete,
      },
    });
    expect(screen.getByTestId('goal-widget')).toHaveAttribute('data-goal-mode', 'standard');
    await fireEvent.click(screen.getByRole('button', { name: /Try Bonus Target on Widget/i }));
    expect(screen.getByTestId('goal-widget')).toHaveAttribute('data-goal-mode', 'bonus');

    await fireEvent.click(screen.getByRole('button', { name: 'Report Bonus Below' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Verify bonus settings' }));
    expect(screen.getByText(/Bonus target not reached yet/i)).toBeInTheDocument();
    expect(onBonusComplete).not.toHaveBeenCalled();

    await fireEvent.click(screen.getByRole('button', { name: 'Achieve Bonus Goal' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Verify bonus settings' }));
    expect(screen.getByText(/Bonus challenge mastered and verified/i)).toBeInTheDocument();
    expect(screen.getByText('Mastered')).toBeInTheDocument();
    expect(onBonusComplete).toHaveBeenCalledTimes(1);
    unlocked.unmount();

    const hydrateSpy = vi.fn();
    render(LessonEngine, {
      props: {
        lesson: bonusLesson,
        completed: true,
        bonusChallenge,
        bonusUnlocked: true,
        bonusCompleted: true,
        onBonusComplete: hydrateSpy,
      },
    });
    expect(screen.getByText('Mastered')).toBeInTheDocument();
    expect(screen.getByText(/Bonus challenge mastered and verified/i)).toBeInTheDocument();
    expect(hydrateSpy).not.toHaveBeenCalled();

    // Re-submitting an unachieved setting keeps Mastered visible and suppresses re-award
    await fireEvent.click(screen.getByRole('button', { name: 'Report Bonus Below' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Verify bonus settings' }));
    expect(screen.getByText('Mastered')).toBeInTheDocument();
    expect(hydrateSpy).not.toHaveBeenCalled();
  });
});
