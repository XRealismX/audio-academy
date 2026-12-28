<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { BadgeDefinition } from '../lib/content/schema';
  import type { LessonCompletionAward } from '../lib/progress/engine';
  import BadgeIcon from './BadgeIcon.svelte';

  interface Props {
    readonly award: LessonCompletionAward;
    readonly badgeDefinitions: readonly BadgeDefinition[];
    readonly title?: string;
    readonly onDismiss: () => void;
    readonly autoDismissMs?: number;
  }

  let { award, badgeDefinitions, title, onDismiss, autoDismissMs = 6000 }: Props = $props();

  let badgeById = $derived(new Map(badgeDefinitions.map((badge) => [badge.id, badge])));
  let headingLabel = $derived(
    title ?? (award.newlyUnlockedBadges.length > 0 ? 'Milestone Unlocked' : 'Lesson Complete'),
  );
  let timerId: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    if (timerId) {
      clearTimeout(timerId);
    }
    void award;
    if (autoDismissMs > 0) {
      timerId = setTimeout(() => {
        onDismiss();
      }, autoDismissMs);
    }
  });

  onDestroy(() => {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  });
</script>

<div
  role="status"
  aria-live="polite"
  class="toast-enter fixed bottom-6 right-6 z-50 w-full max-w-sm rounded-xl border border-amber-400/60 bg-zinc-900/95 p-4 shadow-2xl backdrop-blur transition-all motion-reduce:animate-none motion-reduce:transition-none"
>
  <div class="flex items-start justify-between gap-3">
    <div class="space-y-1">
      <p class="text-[11px] font-semibold uppercase tracking-widest text-amber-400">
        {headingLabel}
      </p>
      <p class="text-base font-semibold text-zinc-100">+{award.xpAwarded} XP earned</p>
    </div>
    <button
      type="button"
      onclick={onDismiss}
      aria-label="Dismiss celebration"
      class="rounded-md border border-zinc-700 px-2 py-0.5 text-xs text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
    >
      ×
    </button>
  </div>

  {#if award.newlyUnlockedBadges.length > 0}
    <div class="mt-3 space-y-2 border-t border-zinc-800 pt-3">
      {#each award.newlyUnlockedBadges as record (record.badgeId)}
        <div class="flex items-center gap-3">
          <BadgeIcon badgeId={record.badgeId} unlocked={true} size="sm" />
          <div class="min-w-0">
            <p class="text-xs font-semibold text-amber-200">
              Unlocked Badge: {badgeById.get(record.badgeId)?.name ?? record.badgeId}
            </p>
            {#if badgeById.get(record.badgeId)?.description}
              <p class="text-[11px] leading-4 text-zinc-400">
                {badgeById.get(record.badgeId)?.description}
              </p>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  @keyframes toast-pop {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .toast-enter {
    animation: toast-pop 200ms ease-out;
  }
</style>
