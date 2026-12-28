<script lang="ts">
  import { untrack } from 'svelte';
  import {
    countPassedChecks,
    createPassedAttempts,
    evaluateKnowledgeCheck,
    isLessonComplete,
    shuffleKnowledgeCheckOptions,
    type CheckAttemptResult,
  } from '../lib/content/evaluation';
  import { setLessonAnnotationContext } from '../lib/content/lessonContext';
  import type { KnowledgeCheck, KnowledgeCheckOption, Lesson } from '../lib/content/schema';
  import AnnotatedText from './AnnotatedText.svelte';
  import StubWidget from './StubWidget.svelte';
  import InlineAudioExample from './widgets/InlineAudioExample.svelte';

  interface Props {
    readonly lesson: Lesson;
    readonly completed?: boolean;
    readonly onComplete?: (lesson: Lesson) => void;
    readonly onSelectLesson?: (lessonId: string) => void;
    readonly rng?: () => number;
  }

  let { lesson, completed = false, onComplete, onSelectLesson, rng = Math.random }: Props = $props();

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
  }>({ lessonId: '', entries: {} });

  let displayedOptionsByCheckId = $derived.by(() => {
    const activeLessonId = lesson.id;
    return untrack(() => {
      void activeLessonId;
      if (completed) {
        return {} as Record<string, readonly KnowledgeCheckOption[]>;
      }
      const byCheckId: Record<string, readonly KnowledgeCheckOption[]> = {};
      for (const check of lesson.knowledgeChecks) {
        byCheckId[check.id] = shuffleKnowledgeCheckOptions(check.options, rng);
      }
      return byCheckId;
    });
  });

  function getDisplayedOptions(check: KnowledgeCheck): readonly KnowledgeCheckOption[] {
    return displayedOptionsByCheckId[check.id] ?? check.options;
  }

  let attempts = $derived(
    attemptState.lessonId === lesson.id
      ? attemptState.entries
      : completed
        ? createPassedAttempts(lesson)
        : {},
  );
  let passedCount = $derived(countPassedChecks(lesson, attempts));
  let complete = $derived(isLessonComplete(lesson, attempts));

  function handleSelectOption(check: KnowledgeCheck, optionId: string) {
    const currentAttempts = attempts;
    const wasComplete = isLessonComplete(lesson, currentAttempts);
    const result = evaluateKnowledgeCheck(check, optionId);
    const nextEntries = { ...currentAttempts, [check.id]: result };
    attemptState = { lessonId: lesson.id, entries: nextEntries };

    if (!wasComplete && isLessonComplete(lesson, nextEntries)) {
      onComplete?.(lesson);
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
            <block.widget.component title={block.widget.title} description={block.widget.description} />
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
            <slot.component title={slot.title} description={slot.description} />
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
          <div class="grid gap-2">
            {#each getDisplayedOptions(check) as option (option.id)}
              <button
                type="button"
                onclick={() => handleSelectOption(check, option.id)}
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
        </fieldset>
      {/each}

      {#if complete}
        <div
          role="status"
          class="rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-5 py-4 text-sm font-medium text-emerald-200"
        >
          Lesson complete — you passed every Knowledge Check.
        </div>
      {/if}
    </section>
  {/if}
</article>
