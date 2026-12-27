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
      <button
        type="button"
        onclick={() => (selectedModuleId = null)}
        aria-pressed={selectedModuleId === null}
        class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {selectedModuleId ===
        null
          ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
          : 'border-zinc-700 bg-zinc-900/60 text-zinc-300 hover:border-zinc-500 hover:text-zinc-100'}"
      >
        All Modules
      </button>
      {#each modules as module (module.id)}
        <button
          type="button"
          onclick={() => (selectedModuleId = module.id)}
          aria-pressed={selectedModuleId === module.id}
          class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {selectedModuleId ===
          module.id
            ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
            : 'border-zinc-700 bg-zinc-900/60 text-zinc-300 hover:border-zinc-500 hover:text-zinc-100'}"
        >
          {module.title}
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
          <span
            class="shrink-0 rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300"
          >
            {completedByModule.get(module.id) ?? 0} of {module.lessons.length} Lessons completed
          </span>
        </div>

        <div class="grid gap-2 pt-1">
          {#each module.lessons as lesson (lesson.id)}
            <button
              type="button"
              onclick={() => onOpenLesson?.(lesson.id)}
              class="flex w-full items-center justify-between gap-4 rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {progress.completedLessonIds.has(
                lesson.id,
              )
                ? 'border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-400/50'
                : 'border-zinc-700 bg-zinc-900/70 hover:border-amber-400/60'}"
            >
              <div>
                <div class="text-sm font-medium text-zinc-100">{lesson.title}</div>
                <div class="text-xs text-zinc-400">{lesson.summary}</div>
              </div>
              <span
                class="shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium {progress.completedLessonIds.has(
                  lesson.id,
                )
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-700 bg-zinc-800 text-zinc-300'}"
              >
                {progress.completedLessonIds.has(lesson.id) ? 'Completed' : 'Open'}
              </span>
            </button>
          {/each}
        </div>
      </section>
    {/each}
  </div>
</section>
