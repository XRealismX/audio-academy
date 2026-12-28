<script lang="ts">
  import { MODULES } from '../content';
  import type { Module } from '../lib/content/schema';
  import { progressStore, type ProgressStore } from '../lib/progress/store.svelte';

  interface Props {
    readonly modules?: readonly Module[];
    readonly progress?: ProgressStore;
    readonly onOpenLesson?: (lessonId: string) => void;
  }

  let { modules = MODULES, progress = progressStore, onOpenLesson }: Props = $props();
  let selectedModuleId = $state<string | null>(null);

  const STATUS_STYLES = {
    completed: {
      buttonClass: 'border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-400/50',
      labelClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      label: 'Completed',
    },
    open: {
      buttonClass: 'border-zinc-700 bg-zinc-900/70 hover:border-amber-400/60',
      labelClass: 'border-zinc-700 bg-zinc-800 text-zinc-300',
      label: 'Open',
    },
  } as const;

  let filterOptions = $derived([
    { id: null, label: 'All Modules' },
    ...modules.map((module) => ({ id: module.id, label: module.title })),
  ]);
  let visibleModules = $derived(
    selectedModuleId ? modules.filter((module) => module.id === selectedModuleId) : modules,
  );
  let completedByModule = $derived(
    new Map(
      modules.map((module) => [
        module.id,
        module.lessons.filter((lesson) => progress.completedLessonIds.has(lesson.id)).length,
      ]),
    ),
  );

  function lessonStatusStyle(lessonId: string) {
    return progress.completedLessonIds.has(lessonId) ? STATUS_STYLES.completed : STATUS_STYLES.open;
  }
</script>

<section class="mx-auto max-w-3xl space-y-8">
  <header class="space-y-4 border-b border-zinc-800 pb-6">
    <div class="space-y-2">
      <p class="text-xs font-medium uppercase tracking-widest text-amber-400">Free Browse</p>
      <h1 class="text-3xl font-semibold tracking-tight text-zinc-100">Library</h1>
      <p class="text-sm text-zinc-400">
        Open any Module or Lesson in any order, independent of guided Path unlock state.
      </p>
    </div>

    <div class="flex flex-wrap gap-2" role="group" aria-label="Filter Modules">
      {#each filterOptions as option (option.id ?? '__all__')}
        <button
          type="button"
          onclick={() => (selectedModuleId = option.id)}
          aria-pressed={selectedModuleId === option.id}
          class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {selectedModuleId ===
          option.id
            ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
            : 'border-zinc-700 bg-zinc-900/60 text-zinc-300 hover:border-zinc-500 hover:text-zinc-100'}"
        >
          {option.label}
        </button>
      {/each}
    </div>
  </header>

  <div class="space-y-6">
    {#each visibleModules as module (module.id)}
      <section
        aria-labelledby="library-module-{module.id}"
        class="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="space-y-1">
            <h2 id="library-module-{module.id}" class="text-lg font-semibold text-zinc-100">
              {module.title}
            </h2>
            <p class="text-xs leading-5 text-zinc-400">{module.description}</p>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            {#if module.bonusChallenge && progress.completedBonusChallengeIds.has(module.bonusChallenge.id)}
              <span
                class="rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200"
              >
                Mastered
              </span>
            {/if}
            <span
              class="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300"
            >
              {completedByModule.get(module.id) ?? 0} of {module.lessons.length} Lessons completed
            </span>
          </div>
        </div>

        <div class="grid gap-2 pt-1">
          {#each module.lessons as lesson (lesson.id)}
            <button
              type="button"
              onclick={() => onOpenLesson?.(lesson.id)}
              class="flex w-full items-center justify-between gap-4 rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {lessonStatusStyle(
                lesson.id,
              ).buttonClass}"
            >
              <div>
                <div class="text-sm font-medium text-zinc-100">{lesson.title}</div>
                <div class="text-xs text-zinc-400">{lesson.summary}</div>
              </div>
              <span
                class="shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium {lessonStatusStyle(
                  lesson.id,
                ).labelClass}"
              >
                {lessonStatusStyle(lesson.id).label}
              </span>
            </button>
          {/each}
        </div>
      </section>
    {/each}
  </div>
</section>
