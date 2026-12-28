<script lang="ts">
  import { ALL_LESSONS, MODULES } from '../content';
  import BadgeIcon from '../components/BadgeIcon.svelte';
  import { progressStore, type ProgressStore } from '../lib/progress/store.svelte';

  interface Props {
    readonly progress?: ProgressStore;
    readonly totalLessons?: number;
    readonly totalBonusChallenges?: number;
  }

  let {
    progress = progressStore,
    totalLessons = ALL_LESSONS.length,
    totalBonusChallenges = MODULES.filter((module) => module.bonusChallenge).length,
  }: Props = $props();
  let resetting = $state(false);
  let resetError = $state<string | null>(null);

  let completedCount = $derived(Math.min(progress.completedLessons.length, totalLessons));
  let completionPercent = $derived(
    totalLessons > 0 ? Math.min(100, Math.round((completedCount / totalLessons) * 100)) : 0,
  );
  let validBonusIds = $derived(
    new Set(MODULES.flatMap((module) => (module.bonusChallenge ? [module.bonusChallenge.id] : []))),
  );
  let masteredCount = $derived(
    Math.min(
      [...progress.completedBonusChallengeIds].filter((id) => validBonusIds.has(id)).length,
      totalBonusChallenges,
    ),
  );
  let unlockedBadgeIds = $derived(new Set(progress.badges.map((record) => record.badgeId)));

  async function handleReset(): Promise<void> {
    resetting = true;
    resetError = null;
    try {
      await progress.reset();
    } catch (err) {
      resetError = err instanceof Error ? err.message : String(err);
    } finally {
      resetting = false;
    }
  }
</script>

<section class="mx-auto max-w-3xl space-y-8">
  <header class="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800 pb-6">
    <div class="space-y-2">
      <p class="text-xs font-medium uppercase tracking-widest text-amber-400">Learner</p>
      <h1 class="text-3xl font-semibold tracking-tight text-zinc-100">Profile</h1>
      <p class="text-sm text-zinc-400">
        Your local Progress, XP earned, and unlocked Badges. Stored on this device only.
      </p>
    </div>

    <button
      type="button"
      onclick={handleReset}
      disabled={resetting}
      class="rounded-lg border border-red-900/70 bg-red-950/40 px-4 py-2 text-sm font-medium text-red-200 transition-colors hover:bg-red-950/70 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
    >
      Reset progress
    </button>
  </header>

  {#if resetError}
    <p
      role="alert"
      class="rounded-lg border border-red-900/70 bg-red-950/50 px-4 py-3 text-sm text-red-200"
    >
      Could not reset Progress: {resetError}
    </p>
  {/if}

  <div class="grid gap-4 sm:grid-cols-3">
    <div class="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
      <p class="text-xs font-medium uppercase tracking-wide text-zinc-400">Total XP</p>
      <p class="mt-2 font-mono text-3xl font-semibold text-amber-400">{progress.xp} XP</p>
    </div>

    <div class="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
      <div class="flex items-baseline justify-between gap-2">
        <p class="text-xs font-medium uppercase tracking-wide text-zinc-400">Overall Progress</p>
        <p class="font-mono text-xs text-zinc-300">{completionPercent}%</p>
      </div>
      <p class="text-lg font-semibold text-zinc-100">
        {completedCount} of {totalLessons} Lessons completed
      </p>
      <div class="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
        <div
          class="h-full rounded-full bg-amber-400 transition-all"
          style="width: {completionPercent}%"
        ></div>
      </div>
    </div>

    <div class="space-y-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
      <p class="text-xs font-medium uppercase tracking-wide text-zinc-400">Bonus Challenges</p>
      <p class="text-lg font-semibold text-zinc-100">
        {masteredCount} of {totalBonusChallenges} mastered
      </p>
      <p class="text-xs text-zinc-400">Optional mastery tasks unlocked per Module.</p>
    </div>
  </div>

  <div class="space-y-4">
    <h2 class="text-lg font-semibold text-zinc-100">Badges</h2>
    <div class="grid gap-3 sm:grid-cols-2">
      {#each progress.badgeDefinitions as badge (badge.id)}
        <div
          class="flex items-start justify-between gap-4 rounded-xl border p-5 {unlockedBadgeIds.has(badge.id)
            ? 'border-amber-400/50 bg-amber-400/5'
            : 'border-zinc-800 bg-zinc-900/40'}"
        >
          <div class="flex items-start gap-3">
            <BadgeIcon badgeId={badge.id} unlocked={unlockedBadgeIds.has(badge.id)} size="md" />
            <div class="space-y-1">
              <h3
                class="text-sm font-semibold {unlockedBadgeIds.has(badge.id)
                  ? 'text-zinc-100'
                  : 'text-zinc-400'}"
              >
                {badge.name}
              </h3>
              <p class="text-xs leading-5 text-zinc-400">{badge.description}</p>
            </div>
          </div>
          <span
            class="shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium {unlockedBadgeIds.has(badge.id)
              ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
              : 'border-zinc-700 bg-zinc-800 text-zinc-400'}"
          >
            {unlockedBadgeIds.has(badge.id) ? 'Unlocked' : 'Locked'}
          </span>
        </div>
      {/each}
    </div>
  </div>
</section>
