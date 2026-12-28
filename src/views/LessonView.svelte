<script lang="ts">
  import LessonEngine from '../components/LessonEngine.svelte';
  import { ALL_LESSONS, MODULES } from '../content';
  import type { Lesson } from '../lib/content/schema';
  import { hasAward, type LessonCompletionAward } from '../lib/progress/engine';
  import { progressStore, type ProgressStore } from '../lib/progress/store.svelte';
  import type { ViewId } from '../lib/navigation';

  interface Props {
    readonly progress?: ProgressStore;
    readonly lessonId?: string;
    readonly onSelectLesson?: (lessonId: string) => void;
    readonly onNavigate?: (view: ViewId) => void;
    readonly onScrollTop?: () => void;
  }

  let { progress = progressStore, lessonId, onSelectLesson, onNavigate, onScrollTop }: Props =
    $props();
  let internalLessonId = $state(ALL_LESSONS[0].id);
  let lastAward = $state<LessonCompletionAward | null>(null);

  let selectedLessonId = $derived(lessonId ?? internalLessonId);
  let activeLessonIndex = $derived(
    Math.max(
      0,
      ALL_LESSONS.findIndex((lesson) => lesson.id === selectedLessonId),
    ),
  );
  let activeLesson = $derived(ALL_LESSONS[activeLessonIndex]);
  let previousLesson = $derived(activeLessonIndex > 0 ? ALL_LESSONS[activeLessonIndex - 1] : null);
  let nextLesson = $derived(
    activeLessonIndex < ALL_LESSONS.length - 1 ? ALL_LESSONS[activeLessonIndex + 1] : null,
  );
  let badgeNameById = $derived(
    new Map(progress.badgeDefinitions.map((badge) => [badge.id, badge.name])),
  );

  function selectLesson(nextLessonId: string, scrollTop = false): void {
    internalLessonId = nextLessonId;
    onSelectLesson?.(nextLessonId);
    lastAward = null;
    if (scrollTop) {
      onScrollTop?.();
    }
  }

  async function handleLessonComplete(lesson: Lesson): Promise<void> {
    const award = await progress.completeLesson(lesson);
    if (hasAward(award)) {
      lastAward = award;
    }
  }
</script>

<div class="space-y-6">
  <nav
    aria-label="Module Lessons"
    class="mx-auto max-w-3xl space-y-3 border-b border-zinc-800 pb-4"
  >
    {#each MODULES as module (module.id)}
      <div class="flex flex-wrap items-center gap-2">
        <span class="mr-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          {module.title}
        </span>
        {#each module.lessons as lesson, index (lesson.id)}
          <button
            type="button"
            onclick={() => selectLesson(lesson.id)}
            aria-current={lesson.id === activeLesson.id ? 'true' : undefined}
            class="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {lesson.id ===
            activeLesson.id
              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
              : 'border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-600 hover:text-zinc-100'}"
          >
            <span class="font-mono text-[11px] text-zinc-500">{index + 1}</span>
            <span>{lesson.title}</span>
            {#if progress.completedLessonIds.has(lesson.id)}
              <span class="text-emerald-400" aria-label="Completed">✓</span>
            {/if}
          </button>
        {/each}
      </div>
    {/each}
  </nav>

  {#if lastAward}
    <div
      role="status"
      class="mx-auto max-w-3xl rounded-xl border border-amber-400/50 bg-amber-400/10 px-5 py-3.5 text-sm text-amber-200"
    >
      <span class="font-semibold">+{lastAward.xpAwarded} XP earned</span>
      {#if lastAward.newlyUnlockedBadges.length > 0}
        <span class="ml-2 text-zinc-200">
          · Unlocked Badge{lastAward.newlyUnlockedBadges.length > 1 ? 's' : ''}: {lastAward.newlyUnlockedBadges
            .map((badge) => badgeNameById.get(badge.badgeId) ?? badge.badgeId)
            .join(', ')}
        </span>
      {/if}
    </div>
  {/if}

  <LessonEngine
    lesson={activeLesson}
    completed={progress.completedLessonIds.has(activeLesson.id)}
    onComplete={handleLessonComplete}
    onSelectLesson={(nextId) => selectLesson(nextId, true)}
  />

  <nav
    aria-label="Lesson progression"
    class="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-6"
  >
    <div>
      {#if previousLesson}
        <button
          type="button"
          onclick={() => selectLesson(previousLesson.id, true)}
          class="inline-flex flex-col items-start rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-2.5 text-left transition-colors hover:border-zinc-600 hover:bg-zinc-800/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <span class="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            ← Previous
          </span>
          <span class="text-sm font-medium text-zinc-100">{previousLesson.title}</span>
        </button>
      {/if}
    </div>

    <div class="flex flex-wrap items-center justify-end gap-2">
      {#if nextLesson}
        <button
          type="button"
          onclick={() => selectLesson(nextLesson.id, true)}
          class="inline-flex flex-col items-end rounded-lg border border-amber-400/50 bg-amber-400/10 px-4 py-2.5 text-right transition-colors hover:border-amber-400 hover:bg-amber-400/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <span class="text-[11px] font-medium uppercase tracking-wider text-amber-300/80">
            Next →
          </span>
          <span class="text-sm font-medium text-amber-100">{nextLesson.title}</span>
        </button>
      {:else}
        <button
          type="button"
          onclick={() => onNavigate?.('home')}
          class="rounded-lg border border-zinc-700 bg-zinc-900/60 px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          Back to Home
        </button>
        <button
          type="button"
          onclick={() => onNavigate?.('profile')}
          class="rounded-lg border border-amber-400/50 bg-amber-400/10 px-4 py-2.5 text-sm font-medium text-amber-200 transition-colors hover:border-amber-400 hover:bg-amber-400/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          View Profile
        </button>
      {/if}
    </div>
  </nav>
</div>
