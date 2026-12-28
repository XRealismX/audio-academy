<script lang="ts">
  import { onMount } from 'svelte';
  import HelpReportMenu from './components/HelpReportMenu.svelte';
  import MasterVolumeControl from './components/MasterVolumeControl.svelte';
  import { ALL_LESSONS } from './content';
  import { FALLBACK_APP_VERSION, formatAppVersion, getAppVersion } from './lib/appVersion';
  import { audioSettingsStore } from './lib/audio/settings.svelte';
  import { NAV_ITEMS, type ViewId } from './lib/navigation';
  import { initPlugins } from './lib/plugins';
  import { progressStore } from './lib/progress/store.svelte';
  import HomeView from './views/HomeView.svelte';
  import LibraryView from './views/LibraryView.svelte';
  import LessonView from './views/LessonView.svelte';
  import ProfileView from './views/ProfileView.svelte';

  let activeView = $state<ViewId>('home');
  let activeLessonId = $state<string>(ALL_LESSONS[0].id);
  let pluginError = $state<string | null>(null);
  let appVersion = $state<string>(FALLBACK_APP_VERSION);
  let mainEl: HTMLElement | null = null;

  function openLesson(lessonId: string): void {
    activeLessonId = lessonId;
    activeView = 'lesson';
    mainEl?.scrollTo({ top: 0 });
  }

  onMount(() => {
    void getAppVersion().then((version) => {
      appVersion = version;
    });

    void initPlugins()
      .then(async (status) => {
        if (!status.ready) {
          pluginError = status.error;
          return;
        }
        await Promise.all([progressStore.hydrate(), audioSettingsStore.hydrate()]);
      })
      .catch((err: unknown) => {
        pluginError = err instanceof Error ? err.message : String(err);
      });
  });
</script>

<div class="flex h-full">
  <aside class="flex w-60 shrink-0 flex-col border-r border-zinc-800 bg-zinc-900/40 p-4">
    <div class="mb-8 px-2">
      <div class="flex items-center gap-2.5">
        <span
          class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-amber-400"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0" stroke-linecap="round" />
          </svg>
        </span>
        <span class="text-sm font-semibold tracking-tight text-zinc-100">Audio Academy</span>
      </div>
    </div>

    <nav aria-label="Primary" class="flex flex-col gap-1">
      {#each NAV_ITEMS as item (item.id)}
        <button
          type="button"
          onclick={() => (activeView = item.id)}
          aria-current={activeView === item.id ? 'page' : undefined}
          class="flex w-full flex-col items-start rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {activeView === item.id
            ? 'bg-zinc-800 text-amber-400'
            : 'text-zinc-300 hover:bg-zinc-800/50 hover:text-zinc-100'}"
        >
          <span class="text-sm font-medium">{item.label}</span>
          <span class="text-xs {activeView === item.id ? 'text-zinc-300' : 'text-zinc-500'}">{item.description}</span>
        </button>
      {/each}
    </nav>

    <footer class="mt-auto space-y-3 border-t border-zinc-800 pt-4">
      <MasterVolumeControl />
      <HelpReportMenu version={appVersion} />
      <div class="px-2">
        <span class="font-mono text-xs text-zinc-500">{formatAppVersion(appVersion)}</span>
      </div>
    </footer>
  </aside>

  <main bind:this={mainEl} class="flex-1 overflow-y-auto px-8 py-10">
    {#if pluginError}
      <div
        role="alert"
        class="mx-auto mb-6 max-w-3xl rounded-lg border border-red-900/70 bg-red-950/50 px-4 py-3 text-sm text-red-200"
      >
        Plugin initialization error: {pluginError}
      </div>
    {/if}

    {#if activeView === 'home'}
      <HomeView onOpenLesson={openLesson} />
    {:else if activeView === 'library'}
      <LibraryView onOpenLesson={openLesson} />
    {:else if activeView === 'lesson'}
      <LessonView
        lessonId={activeLessonId}
        onSelectLesson={(id) => (activeLessonId = id)}
        onNavigate={(view) => (activeView = view)}
        onScrollTop={() => mainEl?.scrollTo({ top: 0 })}
      />
    {:else if activeView === 'profile'}
      <ProfileView />
    {/if}
  </main>
</div>
