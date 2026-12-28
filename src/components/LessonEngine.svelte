<script lang="ts">
  import { untrack } from 'svelte';
  import type { GoalEvaluation } from '../lib/audio/effectRunner';
  import {
    countPassedChecks,
    createPassedAppliedChallengeAttempt,
    createPassedAttempts,
    evaluateAppliedChallenge,
    evaluateFillInBlankCheck,
    evaluateMatchingCheck,
    evaluateMultipleChoice,
    evaluateOrderingCheck,
    evaluateTrueFalseCheck,
    isLessonComplete,
    shuffleKnowledgeCheckOptions,
    type AppliedChallengeAttempt,
    type CheckAttemptResult,
  } from '../lib/content/evaluation';
  import { setLessonAnnotationContext } from '../lib/content/lessonContext';
  import { BONUS_CHALLENGE_XP } from '../lib/progress/engine';
  import {
    isMultipleChoiceCheck,
    type AppliedChallenge,
    type KnowledgeCheckOption,
    type Lesson,
    type MultipleChoiceCheck,
    type ScenarioCheck,
  } from '../lib/content/schema';
  import AnnotatedText from './AnnotatedText.svelte';
  import FillInBlankCheckView from './checks/FillInBlankCheckView.svelte';
  import MatchingCheckView from './checks/MatchingCheckView.svelte';
  import OrderingCheckView from './checks/OrderingCheckView.svelte';
  import TrueFalseCheckView from './checks/TrueFalseCheckView.svelte';
  import StubWidget from './StubWidget.svelte';
  import InlineAudioExample from './widgets/InlineAudioExample.svelte';

  interface Props {
    readonly lesson: Lesson;
    readonly completed?: boolean;
    readonly bonusChallenge?: AppliedChallenge;
    readonly bonusUnlocked?: boolean;
    readonly bonusCompleted?: boolean;
    readonly onComplete?: (lesson: Lesson) => void;
    readonly onBonusComplete?: (challenge: AppliedChallenge) => void;
    readonly onSelectLesson?: (lessonId: string) => void;
    readonly rng?: () => number;
  }

  let {
    lesson,
    completed = false,
    bonusChallenge,
    bonusUnlocked = false,
    bonusCompleted = false,
    onComplete,
    onBonusComplete,
    onSelectLesson,
    rng = Math.random,
  }: Props = $props();

  let activeTooltipState = $state<{
    lessonId: string;
    tooltip: { readonly key: string; readonly pinned: boolean };
  } | null>(null);

  setLessonAnnotationContext({
    getCurrentLessonId: () => lesson.id,
    getOnSelectLesson: () => onSelectLesson,
    getActiveTooltip: () =>
      activeTooltipState?.lessonId === lesson.id ? activeTooltipState.tooltip : null,
    setActiveTooltip: (tooltip) => {
      activeTooltipState = tooltip ? { lessonId: lesson.id, tooltip } : null;
    },
  });

  let attemptState = $state<{
    lessonId: string;
    entries: Record<string, CheckAttemptResult>;
    challenge: AppliedChallengeAttempt | null;
  }>({ lessonId: '', entries: {}, challenge: null });

  let widgetGoalState = $state<{
    lessonId: string;
    goals: Record<string, GoalEvaluation>;
  }>({ lessonId: '', goals: {} });
  let widgetGoals = $derived(
    widgetGoalState.lessonId === lesson.id ? widgetGoalState.goals : {},
  );

  let goalModeState = $state<{ lessonId: string; mode: 'standard' | 'bonus' }>({
    lessonId: '',
    mode: 'standard',
  });
  let goalMode = $derived(goalModeState.lessonId === lesson.id ? goalModeState.mode : 'standard');

  let bonusWidgetGoalState = $state<{
    lessonId: string;
    goals: Record<string, GoalEvaluation>;
  }>({ lessonId: '', goals: {} });
  let bonusWidgetGoals = $derived(
    bonusWidgetGoalState.lessonId === lesson.id ? bonusWidgetGoalState.goals : {},
  );

  let bonusAttemptState = $state<{
    challengeId: string;
    attempt: AppliedChallengeAttempt;
  } | null>(null);
  let bonusAttempt = $derived(
    bonusChallenge
      ? bonusAttemptState?.challengeId === bonusChallenge.id
        ? bonusAttemptState.attempt
        : bonusCompleted
          ? createPassedAppliedChallengeAttempt(bonusChallenge)
          : null
      : null,
  );

  let displayedOptionsByCheckId = $derived.by(() => {
    const activeLessonId = lesson.id;
    return untrack(() => {
      void activeLessonId;
      if (completed) {
        return {} as Record<string, readonly KnowledgeCheckOption[]>;
      }
      const byCheckId: Record<string, readonly KnowledgeCheckOption[]> = {};
      for (const check of lesson.knowledgeChecks) {
        if (isMultipleChoiceCheck(check) || check.kind === 'scenario') {
          byCheckId[check.id] = shuffleKnowledgeCheckOptions(check.options, rng);
        }
      }
      return byCheckId;
    });
  });

  function getDisplayedOptions(
    check: MultipleChoiceCheck | ScenarioCheck,
  ): readonly KnowledgeCheckOption[] {
    return displayedOptionsByCheckId[check.id] ?? check.options;
  }

  let attempts = $derived(
    attemptState.lessonId === lesson.id
      ? attemptState.entries
      : completed
        ? createPassedAttempts(lesson)
        : {},
  );
  let challengeAttempt = $derived(
    attemptState.lessonId === lesson.id
      ? attemptState.challenge
      : completed && lesson.appliedChallenge
        ? createPassedAppliedChallengeAttempt(lesson.appliedChallenge)
        : null,
  );
  let passedCount = $derived(countPassedChecks(lesson, attempts));
  let complete = $derived(isLessonComplete(lesson, attempts, challengeAttempt));

  function recordCheckAttempt(result: CheckAttemptResult): void {
    const currentEntries = attempts;
    const currentChallenge = challengeAttempt;
    const wasComplete = isLessonComplete(lesson, currentEntries, currentChallenge);
    const nextEntries = { ...currentEntries, [result.checkId]: result };
    attemptState = { lessonId: lesson.id, entries: nextEntries, challenge: currentChallenge };

    if (!wasComplete && isLessonComplete(lesson, nextEntries, currentChallenge)) {
      onComplete?.(lesson);
    }
  }

  function recordAppliedChallenge(selectedOptionId?: string): void {
    if (!lesson.appliedChallenge) return;
    const currentEntries = attempts;
    const currentChallenge = challengeAttempt;
    const wasComplete = isLessonComplete(lesson, currentEntries, currentChallenge);
    const result = evaluateAppliedChallenge(lesson.appliedChallenge, {
      selectedOptionId,
      widgetGoal:
        lesson.appliedChallenge.kind === 'widget'
          ? widgetGoals[lesson.appliedChallenge.widgetId]
          : undefined,
    });
    attemptState = { lessonId: lesson.id, entries: currentEntries, challenge: result };

    if (!wasComplete && isLessonComplete(lesson, currentEntries, result)) {
      onComplete?.(lesson);
    }
  }

  function handleWidgetGoal(widgetId: string, goal: GoalEvaluation): void {
    const currentGoals = widgetGoalState.lessonId === lesson.id ? widgetGoalState.goals : {};
    const prev = currentGoals[widgetId];
    if (prev && prev.status === goal.status && prev.message === goal.message) {
      return;
    }
    widgetGoalState = {
      lessonId: lesson.id,
      goals: { ...currentGoals, [widgetId]: goal },
    };
  }

  function handleBonusWidgetGoal(widgetId: string, goal: GoalEvaluation): void {
    const currentGoals =
      bonusWidgetGoalState.lessonId === lesson.id ? bonusWidgetGoalState.goals : {};
    const prev = currentGoals[widgetId];
    if (prev && prev.status === goal.status && prev.message === goal.message) {
      return;
    }
    bonusWidgetGoalState = {
      lessonId: lesson.id,
      goals: { ...currentGoals, [widgetId]: goal },
    };
  }

  function toggleBonusGoalMode(): void {
    goalModeState = {
      lessonId: lesson.id,
      mode: goalMode === 'bonus' ? 'standard' : 'bonus',
    };
  }

  let bonusMastered = $derived(bonusCompleted || bonusAttempt?.isCorrect === true);

  function getWidgetGoalMode(widgetId: string): 'standard' | 'bonus' {
    return bonusUnlocked && bonusChallenge?.kind === 'widget' && bonusChallenge.widgetId === widgetId
      ? goalMode
      : 'standard';
  }

  function recordBonusChallenge(selectedOptionId?: string): void {
    if (!bonusChallenge || !bonusUnlocked) return;
    const wasMastered = bonusMastered;
    const result = evaluateAppliedChallenge(bonusChallenge, {
      selectedOptionId,
      widgetGoal:
        bonusChallenge.kind === 'widget' ? bonusWidgetGoals[bonusChallenge.widgetId] : undefined,
    });
    bonusAttemptState = { challengeId: bonusChallenge.id, attempt: result };

    if (!wasMastered && result.isCorrect) {
      onBonusComplete?.(bonusChallenge);
    }
  }

  function optionClasses(attempt: CheckAttemptResult | undefined, optionId: string): string {
    if (attempt?.selectedOptionId !== optionId) {
      return 'border-zinc-700 bg-zinc-950/60 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800/70';
    }
    return attempt.isCorrect
      ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-100'
      : 'border-red-500/70 bg-red-500/15 text-red-100';
  }
</script>

<article class="mx-auto max-w-3xl space-y-10">
  <header class="space-y-2 border-b border-zinc-800 pb-6">
    <p class="text-xs font-medium uppercase tracking-widest text-amber-400">Lesson</p>
    <h1 class="text-3xl font-semibold tracking-tight text-zinc-100">{lesson.title}</h1>
    <p class="text-sm leading-relaxed text-zinc-400">{lesson.summary}</p>
  </header>

  {#if lesson.blocks && lesson.blocks.length > 0}
    <section aria-label="Lesson content" class="space-y-6">
      {#each lesson.blocks as block, index (index)}
        {#if block.kind === 'paragraph'}
          <p class="text-sm leading-7 text-zinc-300"><AnnotatedText text={block.text} /></p>
        {:else if block.kind === 'callout'}
          <div class="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
            <h3 class="text-sm font-semibold text-amber-300">{block.title}</h3>
            <p class="mt-1.5 text-sm leading-6 text-zinc-300">
              <AnnotatedText text={block.text} />
            </p>
          </div>
        {:else if block.kind === 'diagram'}
          <figure class="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div class="text-xs font-medium uppercase tracking-wide text-zinc-400">{block.title}</div>
            <div class="overflow-hidden rounded-lg">
              <!-- Inline SVG authored in typed TS content modules (ADR 0003) -->
              {@html block.svg}
            </div>
            <figcaption class="text-xs leading-5 text-zinc-400">{block.caption}</figcaption>
          </figure>
        {:else if block.kind === 'audio-example'}
          <InlineAudioExample
            title={block.title}
            caption={block.caption}
            preset={block.preset}
            beforeLabel={block.beforeLabel}
            afterLabel={block.afterLabel}
          />
        {:else if block.kind === 'widget'}
          {#if block.widget.component}
            <block.widget.component
              title={block.widget.title}
              description={block.widget.description}
              goalMode={getWidgetGoalMode(block.widget.id)}
              onGoalChange={(goal) => handleWidgetGoal(block.widget.id, goal)}
              onBonusGoalChange={(goal) => handleBonusWidgetGoal(block.widget.id, goal)}
            />
          {:else}
            <StubWidget title={block.widget.title} description={block.widget.description} />
          {/if}
        {/if}
      {/each}
    </section>
  {:else}
    {#if lesson.explainer.length > 0}
      <section aria-labelledby="explainer-heading" class="space-y-5">
        <h2 id="explainer-heading" class="text-lg font-semibold text-zinc-100">Explainer</h2>
        {#each lesson.explainer as block, index (index)}
          {#if block.kind === 'paragraph'}
            <p class="text-sm leading-7 text-zinc-300"><AnnotatedText text={block.text} /></p>
          {:else if block.kind === 'callout'}
            <div class="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
              <h3 class="text-sm font-semibold text-amber-300">{block.title}</h3>
              <p class="mt-1.5 text-sm leading-6 text-zinc-300">
                <AnnotatedText text={block.text} />
              </p>
            </div>
          {:else if block.kind === 'diagram'}
            <figure class="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <div class="text-xs font-medium uppercase tracking-wide text-zinc-400">{block.title}</div>
              <div class="overflow-hidden rounded-lg">
                <!-- Inline SVG authored in typed TS content modules (ADR 0003) -->
                {@html block.svg}
              </div>
              <figcaption class="text-xs leading-5 text-zinc-400">{block.caption}</figcaption>
            </figure>
          {/if}
        {/each}
      </section>
    {/if}

    {#if lesson.widgets.length > 0}
      <section aria-labelledby="widgets-heading" class="space-y-4">
        <h2 id="widgets-heading" class="text-lg font-semibold text-zinc-100">Interactive Widgets</h2>
        {#each lesson.widgets as slot (slot.id)}
          {#if slot.component}
            <slot.component
              title={slot.title}
              description={slot.description}
              goalMode={getWidgetGoalMode(slot.id)}
              onGoalChange={(goal) => handleWidgetGoal(slot.id, goal)}
              onBonusGoalChange={(goal) => handleBonusWidgetGoal(slot.id, goal)}
            />
          {:else}
            <StubWidget title={slot.title} description={slot.description} />
          {/if}
        {/each}
      </section>
    {/if}
  {/if}

  {#if lesson.knowledgeChecks.length > 0}
    <section aria-labelledby="checks-heading" class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 id="checks-heading" class="text-lg font-semibold text-zinc-100">Knowledge Checks</h2>
        <p class="text-xs font-medium text-zinc-400">
          {passedCount} of {lesson.knowledgeChecks.length} checks passed
        </p>
      </div>

      {#each lesson.knowledgeChecks as check (check.id)}
        <fieldset class="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <legend class="px-1 text-sm font-medium text-zinc-100">{check.prompt}</legend>

          {#if isMultipleChoiceCheck(check) || check.kind === 'scenario'}
            {#if check.kind === 'scenario'}
              <p class="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3.5 py-2.5 text-xs leading-5 text-zinc-300">
                {check.scenario}
              </p>
            {/if}
            <div class="grid gap-2">
              {#each getDisplayedOptions(check) as option (option.id)}
                <button
                  type="button"
                  onclick={() => recordCheckAttempt(evaluateMultipleChoice(check, option.id))}
                  aria-pressed={attempts[check.id]?.selectedOptionId === option.id}
                  class="rounded-lg border px-4 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {optionClasses(
                    attempts[check.id],
                    option.id,
                  )}"
                >
                  {option.label}
                </button>
              {/each}
            </div>
            {#if attempts[check.id]}
              <p
                role="status"
                class="rounded-lg border px-3.5 py-2.5 text-sm {attempts[check.id].isCorrect
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-200'}"
              >
                {attempts[check.id].feedback}
              </p>
            {/if}
          {:else if check.kind === 'ordering'}
            <OrderingCheckView
              {check}
              attempt={attempts[check.id]}
              onSubmit={(order) => recordCheckAttempt(evaluateOrderingCheck(check, order))}
            />
          {:else if check.kind === 'matching'}
            <MatchingCheckView
              {check}
              attempt={attempts[check.id]}
              onSubmit={(pairs) => recordCheckAttempt(evaluateMatchingCheck(check, pairs))}
            />
          {:else if check.kind === 'true-false'}
            <TrueFalseCheckView
              {check}
              attempt={attempts[check.id]}
              onSubmit={(value, correctionId) =>
                recordCheckAttempt(evaluateTrueFalseCheck(check, value, correctionId))}
            />
          {:else if check.kind === 'fill-in-blank'}
            <FillInBlankCheckView
              {check}
              attempt={attempts[check.id]}
              onSubmit={(raw) => recordCheckAttempt(evaluateFillInBlankCheck(check, raw))}
            />
          {/if}
        </fieldset>
      {/each}
    </section>
  {/if}

  {#if lesson.appliedChallenge}
    <section
      aria-labelledby="applied-challenge-heading"
      class="space-y-3 rounded-xl border border-amber-400/40 bg-amber-400/5 p-5"
    >
      <div class="space-y-1">
        <p class="text-[11px] font-semibold uppercase tracking-widest text-amber-400">
          Applied Challenge
        </p>
        <h3 id="applied-challenge-heading" class="text-base font-semibold text-zinc-100">
          {lesson.appliedChallenge.title}
        </h3>
        <p class="text-sm text-zinc-300">{lesson.appliedChallenge.prompt}</p>
      </div>

      {#if lesson.appliedChallenge.kind === 'scenario'}
        <p class="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3.5 py-2.5 text-xs leading-5 text-zinc-300">
          {lesson.appliedChallenge.scenario}
        </p>
        <div class="grid gap-2">
          {#each lesson.appliedChallenge.options as option (option.id)}
            <button
              type="button"
              onclick={() => recordAppliedChallenge(option.id)}
              aria-pressed={challengeAttempt?.selectedOptionId === option.id}
              class="rounded-lg border px-4 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {challengeAttempt?.selectedOptionId ===
              option.id
                ? challengeAttempt.isCorrect
                  ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-100'
                  : 'border-red-500/70 bg-red-500/15 text-red-100'
                : 'border-zinc-700 bg-zinc-950/60 text-zinc-200 hover:border-zinc-500'}"
            >
              {option.label}
            </button>
          {/each}
        </div>
      {:else}
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onclick={() => recordAppliedChallenge()}
            class="rounded-lg border border-amber-400/60 bg-amber-400/15 px-4 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Verify settings
          </button>
          <span class="text-xs text-zinc-400">
            Dial the Widget above to meet the goal, then click Verify settings.
          </span>
        </div>
      {/if}

      {#if challengeAttempt}
        <p
          role="status"
          class="rounded-lg border px-3.5 py-2.5 text-sm {challengeAttempt.isCorrect
            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
            : 'border-red-500/40 bg-red-500/10 text-red-200'}"
        >
          {challengeAttempt.feedback}
        </p>
      {/if}
    </section>
  {/if}

  {#if complete}
    <div
      role="status"
      class="rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-5 py-4 text-sm font-medium text-emerald-200"
    >
      Lesson complete — you passed every Knowledge Check{lesson.appliedChallenge
        ? ' and the Applied Challenge'
        : ''}.
    </div>
  {/if}

  {#if bonusChallenge}
    <section
      aria-labelledby="bonus-challenge-heading"
      class="space-y-3 rounded-xl border p-5 {bonusUnlocked
        ? bonusMastered
          ? 'border-emerald-500/40 bg-emerald-500/5'
          : 'border-amber-400/50 bg-amber-400/5'
        : 'border-zinc-800 bg-zinc-900/40'}"
    >
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="space-y-1">
          <p class="text-[11px] font-semibold uppercase tracking-widest {bonusUnlocked ? 'text-amber-400' : 'text-zinc-500'}">
            Bonus Challenge · +{BONUS_CHALLENGE_XP} XP
          </p>
          <h3 id="bonus-challenge-heading" class="text-base font-semibold {bonusUnlocked ? 'text-zinc-100' : 'text-zinc-400'}">
            {bonusChallenge.title}
          </h3>
        </div>
        {#if !bonusUnlocked}
          <span class="shrink-0 rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400">
            Locked
          </span>
        {:else if bonusMastered}
          <span class="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
            Mastered
          </span>
        {/if}
      </div>

      {#if !bonusUnlocked}
        <p class="text-sm text-zinc-400">
          Complete this Module to unlock the Bonus Challenge (+{BONUS_CHALLENGE_XP} XP).
        </p>
      {:else}
        <p class="text-sm text-zinc-300">{bonusChallenge.prompt}</p>

        {#if bonusChallenge.kind === 'scenario'}
          <p class="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3.5 py-2.5 text-xs leading-5 text-zinc-300">
            {bonusChallenge.scenario}
          </p>
          <div class="grid gap-2">
            {#each bonusChallenge.options as option (option.id)}
              <button
                type="button"
                onclick={() => recordBonusChallenge(option.id)}
                aria-pressed={bonusAttempt?.selectedOptionId === option.id}
                class="rounded-lg border px-4 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {bonusAttempt?.selectedOptionId ===
                option.id
                  ? bonusAttempt.isCorrect
                    ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-100'
                    : 'border-red-500/70 bg-red-500/15 text-red-100'
                  : 'border-zinc-700 bg-zinc-950/60 text-zinc-200 hover:border-zinc-500'}"
              >
                {option.label}
              </button>
            {/each}
          </div>
        {:else}
          <div class="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onclick={toggleBonusGoalMode}
              aria-pressed={goalMode === 'bonus'}
              class="rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {goalMode ===
              'bonus'
                ? 'border-amber-400/70 bg-amber-400/20 text-amber-100'
                : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-amber-400/60'}"
            >
              {goalMode === 'bonus' ? 'Return to Standard Target' : 'Try Bonus Target on Widget'}
            </button>
            <button
              type="button"
              onclick={() => recordBonusChallenge()}
              class="rounded-lg border border-amber-400/60 bg-amber-400/15 px-4 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Verify bonus settings
            </button>
          </div>
        {/if}

        {#if bonusAttempt}
          <p
            role="status"
            class="rounded-lg border px-3.5 py-2.5 text-sm {bonusAttempt.isCorrect
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'}"
          >
            {bonusAttempt.feedback}
          </p>
        {/if}
      {/if}
    </section>
  {/if}
</article>
