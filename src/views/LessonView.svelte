<script lang="ts">
  import CompletionToast from '../components/CompletionToast.svelte';
  import LessonEngine from '../components/LessonEngine.svelte';
  import { ALL_LESSONS, MODULES, PATHS } from '../content';
  import { playCompletionChime } from '../lib/audio/chime';
  import { audioSettingsStore } from '../lib/audio/settings.svelte';
  import type { AppliedChallenge, Lesson, Module } from '../lib/content/schema';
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
  let lastAwardTitle = $state<string | undefined>(undefined);
  let menuOpen = $state(false);
  let menuContainerEl: HTMLElement | null = null;
  let menuTriggerEl: HTMLButtonElement | null = null;

  let selectedLessonId = $derived(lessonId ?? internalLessonId);
  let activeLessonIndex = $derived(
    Math.max(
      0,
      ALL_LESSONS.findIndex((lesson) => lesson.id === selectedLessonId),
    ),
  );
  let activeLesson = $derived(ALL_LESSONS[activeLessonIndex]);
  let activeModule = $derived(
    MODULES.find((module) => module.lessons.some((lesson) => lesson.id === activeLesson.id)) ??
      MODULES[0],
  );
  let activePath = $derived(
    PATHS.find((path) => path.moduleIds.includes(activeModule.id)) ?? null,
  );
  let previousLesson = $derived(activeLessonIndex > 0 ? ALL_LESSONS[activeLessonIndex - 1] : null);
  let nextLesson = $derived(
    activeLessonIndex < ALL_LESSONS.length - 1 ? ALL_LESSONS[activeLessonIndex + 1] : null,
  );
  let activeModuleCompleted = $derived(moduleCompletedCount(activeModule));
  let activeModulePercent = $derived(
    activeModule.lessons.length > 0
      ? Math.round((activeModuleCompleted / activeModule.lessons.length) * 100)
      : 0,
  );
  let isFinalLessonInModule = $derived(
    activeModule.lessons[activeModule.lessons.length - 1]?.id === activeLesson.id,
  );
  let activeBonusChallenge = $derived(
    isFinalLessonInModule ? activeModule.bonusChallenge : undefined,
  );
  let activeBonusUnlocked = $derived(
    activeModule.lessons.length > 0 && activeModuleCompleted === activeModule.lessons.length,
  );
  let activeBonusCompleted = $derived(
    activeBonusChallenge
      ? progress.completedBonusChallengeIds.has(activeBonusChallenge.id)
      : false,
  );

  let groupedModules = $derived.by(() => {
    const moduleById = new Map(MODULES.map((m) => [m.id, m]));
    const assignedIds = new Set<string>();
    const groups: Array<{ readonly id: string; readonly title: string; readonly modules: readonly Module[] }> = [];

    for (const path of PATHS) {
      const mods: Module[] = [];
      for (const modId of path.moduleIds) {
        const mod = moduleById.get(modId);
        if (mod && !assignedIds.has(modId)) {
          mods.push(mod);
          assignedIds.add(modId);
        }
      }
      if (mods.length > 0) {
        groups.push({ id: path.id, title: path.title, modules: mods });
      }
    }

    const ungrouped = MODULES.filter((m) => !assignedIds.has(m.id));
    if (ungrouped.length > 0) {
      groups.push({ id: '__other__', title: 'Other Modules', modules: ungrouped });
    }
    return groups;
  });

  function moduleCompletedCount(module: Module): number {
    return module.lessons.filter((lesson) => progress.completedLessonIds.has(lesson.id)).length;
  }

  function selectLesson(nextLessonId: string, scrollTop = false): void {
    internalLessonId = nextLessonId;
    onSelectLesson?.(nextLessonId);
    lastAward = null;
    lastAwardTitle = undefined;
    menuOpen = false;
    if (scrollTop) {
      onScrollTop?.();
    }
  }

  function selectModule(module: Module): void {
    const firstLesson = module.lessons[0];
    if (firstLesson) {
      selectLesson(firstLesson.id, true);
    }
  }

  function getMenuItems(): HTMLButtonElement[] {
    if (!menuContainerEl) return [];
    return [...menuContainerEl.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
  }

  function handleMenuKeydown(event: KeyboardEvent): void {
    if (!menuOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      menuOpen = false;
      menuTriggerEl?.focus();
      return;
    }
    const items = getMenuItems();
    if (items.length === 0) return;
    const activeIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = activeIndex < 0 ? 0 : (activeIndex + 1) % items.length;
      items[next]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = activeIndex <= 0 ? items.length - 1 : activeIndex - 1;
      items[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  function handleWindowClick(event: MouseEvent): void {
    if (!menuOpen || !menuContainerEl) return;
    if (!menuContainerEl.contains(event.target as Node)) {
      menuOpen = false;
    }
  }

  async function handleLessonComplete(lesson: Lesson): Promise<void> {
    const award = await progress.completeLesson(lesson);
    if (hasAward(award)) {
      lastAward = award;
      lastAwardTitle = undefined;
      if (audioSettingsStore.celebrationSoundsEnabled) {
        const tier = award.newlyUnlockedBadges.length > 0 ? 'badge' : 'lesson';
        void playCompletionChime(tier);
      }
    }
  }

  async function handleBonusComplete(challenge: AppliedChallenge): Promise<void> {
    const award = await progress.completeBonusChallenge(challenge.id);
    if (hasAward(award)) {
      lastAward = award;
      lastAwardTitle = 'Bonus Challenge Mastered';
      if (audioSettingsStore.celebrationSoundsEnabled) {
        void playCompletionChime('lesson');
      }
    }
  }
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleMenuKeydown} />

<div class="space-y-6">
  <nav
    aria-label="Module Lessons"
    class="mx-auto flex max-w-3xl flex-wrap items-center gap-3 border-b border-zinc-800 pb-4"
  >
    <div bind:this={menuContainerEl} class="relative shrink-0">
      <button
        bind:this={menuTriggerEl}
        type="button"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onclick={() => (menuOpen = !menuOpen)}
        class="inline-flex items-center gap-2.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-left text-xs font-medium text-zinc-100 transition-colors hover:border-amber-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        <span class="flex flex-col">
          {#if activePath}
            <span class="text-[10px] font-medium uppercase tracking-wider text-amber-400">
              {activePath.title}
            </span>
          {/if}
          <span class="text-xs font-semibold text-zinc-100">{activeModule.title}</span>
        </span>
        <span class="font-mono text-[10px] text-zinc-400">
          {moduleCompletedCount(activeModule)}/{activeModule.lessons.length}
        </span>
        <span aria-hidden="true" class="text-[10px] text-zinc-400">▾</span>
      </button>

      {#if menuOpen}
        <div
          role="menu"
          aria-label="Modules"
          class="absolute left-0 top-full z-30 mt-2 max-h-96 w-72 overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-900 p-2 shadow-xl"
        >
          {#each groupedModules as group (group.id)}
            <div role="group" aria-label={group.title} class="mb-2 last:mb-0">
              <p class="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {group.title}
              </p>
              {#each group.modules as mod (mod.id)}
                <button
                  type="button"
                  role="menuitem"
                  aria-current={mod.id === activeModule.id ? 'true' : undefined}
                  onclick={() => selectModule(mod)}
                  class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {mod.id ===
                  activeModule.id
                    ? 'bg-amber-400/15 font-medium text-amber-200'
                    : 'text-zinc-200 hover:bg-zinc-800'}"
                >
                  <span class="truncate">{mod.title}</span>
                  <span class="shrink-0 font-mono text-[10px] text-zinc-400">
                    {#if moduleCompletedCount(mod) === mod.lessons.length}
                      <span class="text-emerald-400" aria-label="Completed">✓</span>
                    {:else}
                      {moduleCompletedCount(mod)}/{mod.lessons.length}
                    {/if}
                  </span>
                </button>
              {/each}
            </div>
          {/each}
        </div>
      {/if}
    </div>

    <div class="flex flex-wrap items-center gap-2">
      {#each activeModule.lessons as lesson, index (lesson.id)}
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
  </nav>

  <div class="mx-auto max-w-3xl space-y-1">
    <div class="flex items-center justify-between text-[11px] text-zinc-400">
      <span>{activeModule.title} Progress</span>
      <span class="font-mono">
        {activeModuleCompleted} of {activeModule.lessons.length} Lessons ({activeModulePercent}%)
      </span>
    </div>
    <div
      role="progressbar"
      aria-label="{activeModule.title} progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={activeModulePercent}
      class="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800"
    >
      <div
        class="h-full rounded-full bg-amber-400 transition-all motion-reduce:transition-none"
        style="width: {activeModulePercent}%"
      ></div>
    </div>
  </div>

  {#if lastAward}
    <CompletionToast
      award={lastAward}
      title={lastAwardTitle}
      badgeDefinitions={progress.badgeDefinitions}
      onDismiss={() => {
        lastAward = null;
        lastAwardTitle = undefined;
      }}
    />
  {/if}

  <LessonEngine
    lesson={activeLesson}
    completed={progress.completedLessonIds.has(activeLesson.id)}
    bonusChallenge={activeBonusChallenge}
    bonusUnlocked={activeBonusUnlocked}
    bonusCompleted={activeBonusCompleted}
    onComplete={handleLessonComplete}
    onBonusComplete={handleBonusComplete}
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
