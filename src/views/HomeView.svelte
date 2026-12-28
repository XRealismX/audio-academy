<script lang="ts">
  import { MODULES, PATHS } from '../content';
  import {
    getLessonPathState,
    getOrderedPathLessons,
    isModuleUnlockedInPath,
    resolvePathModules,
    type LessonPathState,
  } from '../lib/content/path';
  import type { Module, Path } from '../lib/content/schema';
  import { progressStore, type ProgressStore } from '../lib/progress/store.svelte';

  interface Props {
    readonly path?: Path;
    readonly paths?: readonly Path[];
    readonly modules?: readonly Module[];
    readonly progress?: ProgressStore;
    readonly onOpenLesson?: (lessonId: string) => void;
  }

  let {
    path,
    paths = PATHS,
    modules = MODULES,
    progress = progressStore,
    onOpenLesson,
  }: Props = $props();

  let selectedPathId = $state<string | null>(null);
  let activePath = $derived(
    path ?? paths.find((candidate) => candidate.id === selectedPathId) ?? paths[0],
  );

  const STATE_STYLES: Record<
    LessonPathState,
    { statusLabel: string; statusClass: string; buttonClass: string }
  > = {
    completed: {
      statusLabel: 'Completed',
      statusClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      buttonClass: 'border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-400/50',
    },
    unlocked: {
      statusLabel: 'Start',
      statusClass: 'border-amber-400/50 bg-amber-400/15 text-amber-300',
      buttonClass: 'border-zinc-700 bg-zinc-900/70 hover:border-amber-400/60',
    },
    locked: {
      statusLabel: 'Locked',
      statusClass: 'border-zinc-700 bg-zinc-800/80 text-zinc-500',
      buttonClass: 'cursor-not-allowed border-zinc-800/80 bg-zinc-950/50 opacity-60',
    },
  };

  let orderedModules = $derived(resolvePathModules(activePath, modules));
  let unlockedByModuleId = $derived(
    new Map<string, boolean>(
      orderedModules.map((module) => [
        module.id,
        isModuleUnlockedInPath(activePath, modules, module.id, progress.completedLessonIds),
      ]),
    ),
  );
  let orderedLessons = $derived(getOrderedPathLessons(activePath, modules));
  let lessonStates = $derived(
    new Map<string, LessonPathState>(
      orderedLessons.map((lesson) => [
        lesson.id,
        getLessonPathState(activePath, modules, lesson.id, progress.completedLessonIds),
      ]),
    ),
  );
  let completedCount = $derived(
    orderedLessons.filter((lesson) => progress.completedLessonIds.has(lesson.id)).length,
  );
  let completionPercent = $derived(
    orderedLessons.length > 0 ? Math.round((completedCount / orderedLessons.length) * 100) : 0,
  );
  let unlockedBadgeIds = $derived(new Set(progress.badges.map((record) => record.badgeId)));
  let pathBadgeUnlocked = $derived(unlockedBadgeIds.has(activePath.completionBadge.id));

  function handleOpenLesson(lessonId: string): void {
    if ((lessonStates.get(lessonId) ?? 'locked') === 'locked') {
      return;
    }
    onOpenLesson?.(lessonId);
  }
</script>

<section class="mx-auto max-w-3xl space-y-8">
  <header class="space-y-4 border-b border-zinc-800 pb-6">
    {#if !path && paths.length > 1}
      <div class="flex flex-wrap gap-2" role="group" aria-label="Learning Paths">
        {#each paths as candidate (candidate.id)}
          <button
            type="button"
            onclick={() => (selectedPathId = candidate.id)}
            aria-pressed={activePath.id === candidate.id}
            class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {activePath.id ===
            candidate.id
              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
              : 'border-zinc-700 bg-zinc-900/60 text-zinc-300 hover:border-zinc-500 hover:text-zinc-100'}"
          >
            {candidate.title}
          </button>
        {/each}
      </div>
    {/if}

    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="space-y-2">
        <p class="text-xs font-medium uppercase tracking-widest text-amber-400">Path</p>
        <h1 class="text-3xl font-semibold tracking-tight text-zinc-100">{activePath.title}</h1>
        <p class="text-sm text-zinc-400">{activePath.description}</p>
      </div>

      <div
        class="rounded-xl border px-4 py-3 {pathBadgeUnlocked
          ? 'border-amber-400/50 bg-amber-400/10'
          : 'border-zinc-800 bg-zinc-900/60'}"
      >
        <p class="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Badge</p>
        <div class="mt-1 flex items-center gap-2">
          <span class="text-sm font-semibold text-zinc-100">{activePath.completionBadge.name}</span>
          <span
            data-testid="path-badge-status"
            class="rounded-full border px-2 py-0.5 text-[11px] font-medium {pathBadgeUnlocked
              ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
              : 'border-zinc-700 bg-zinc-800 text-zinc-400'}"
          >
            {pathBadgeUnlocked ? 'Unlocked' : 'Locked'}
          </span>
        </div>
      </div>
    </div>

    <div class="space-y-2">
      <div class="flex items-center justify-between text-xs">
        <span class="text-zinc-300">
          {completedCount} of {orderedLessons.length} Lessons completed
        </span>
        <span class="font-mono text-zinc-400">{completionPercent}%</span>
      </div>
      <div class="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
        <div
          class="h-full rounded-full bg-amber-400 transition-all"
          style="width: {completionPercent}%"
        ></div>
      </div>
    </div>
  </header>

  <div class="space-y-6">
    {#if orderedModules.length === 0}
      <div class="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-sm text-zinc-400">
        No Modules are registered in this Path yet.
      </div>
    {:else}
      {#each orderedModules as module, moduleIndex (module.id)}
        <section
          aria-labelledby="path-module-{module.id}"
          class="space-y-3 rounded-xl border p-5 {unlockedByModuleId.get(module.id)
            ? 'border-zinc-800 bg-zinc-900/50'
            : 'border-zinc-800/70 bg-zinc-950/50 opacity-75'}"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <p class="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  Module {moduleIndex + 1}
                </p>
                {#if !unlockedByModuleId.get(module.id)}
                  <span
                    class="rounded-full border border-zinc-700 bg-zinc-800/80 px-2 py-0.5 text-[10px] font-medium text-zinc-400"
                  >
                    Locked
                  </span>
                {/if}
              </div>
              <h2 id="path-module-{module.id}" class="text-lg font-semibold text-zinc-100">
                {module.title}
              </h2>
              <p class="text-xs leading-5 text-zinc-400">{module.description}</p>
            </div>
            <span
              class="shrink-0 rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300"
            >
              {module.completionAward.badge.name} · +{module.completionAward.xp} XP
            </span>
          </div>

          <div class="grid gap-2 pt-1">
            {#each module.lessons as lesson, lessonIndex (lesson.id)}
              <button
                type="button"
                disabled={(lessonStates.get(lesson.id) ?? 'locked') === 'locked'}
                onclick={() => handleOpenLesson(lesson.id)}
                class="flex w-full items-center justify-between gap-4 rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {STATE_STYLES[
                  lessonStates.get(lesson.id) ?? 'locked'
                ].buttonClass}"
              >
                <div class="flex items-center gap-3">
                  <span class="font-mono text-xs text-zinc-500">
                    {moduleIndex + 1}.{lessonIndex + 1}
                  </span>
                  <div>
                    <div class="text-sm font-medium text-zinc-100">{lesson.title}</div>
                    <div class="text-xs text-zinc-400">{lesson.summary}</div>
                  </div>
                </div>
                <span
                  class="shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium {STATE_STYLES[
                    lessonStates.get(lesson.id) ?? 'locked'
                  ].statusClass}"
                >
                  {STATE_STYLES[lessonStates.get(lesson.id) ?? 'locked'].statusLabel}
                </span>
              </button>
            {/each}
          </div>
        </section>
      {/each}
    {/if}
  </div>
</section>
