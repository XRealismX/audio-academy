<script lang="ts">
  import LessonEngine from '../components/LessonEngine.svelte';
  import { ALL_LESSONS, MODULES } from '../content';
  import type { Lesson } from '../lib/content/schema';
  import { hasAward, type LessonCompletionAward } from '../lib/progress/engine';
  import { progressStore, type ProgressStore } from '../lib/progress/store.svelte';

  interface Props {
    readonly progress?: ProgressStore;
    readonly lessonId?: string;
    readonly onSelectLesson?: (lessonId: string) => void;
  }

  let { progress = progressStore, lessonId, onSelectLesson }: Props = $props();
  let internalLessonId = $state(ALL_LESSONS[0].id);
  let lastAward = $state<LessonCompletionAward | null>(null);

  let selectedLessonId = $derived(lessonId ?? internalLessonId);
  let activeLesson = $derived(
    ALL_LESSONS.find((lesson) => lesson.id === selectedLessonId) ?? ALL_LESSONS[0],
  );
  let badgeNameById = $derived(
    new Map(progress.badgeDefinitions.map((badge) => [badge.id, badge.name])),
  );

  function selectLesson(nextLessonId: string): void {
    internalLessonId = nextLessonId;
    onSelectLesson?.(nextLessonId);
    lastAward = null;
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
  />
</div>
