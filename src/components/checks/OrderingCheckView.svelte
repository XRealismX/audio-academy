<script lang="ts">
  import type { CheckAttemptResult } from '../../lib/content/evaluation';
  import type { OrderingCheck } from '../../lib/content/schema';

  interface Props {
    readonly check: OrderingCheck;
    readonly attempt?: CheckAttemptResult;
    readonly onSubmit: (order: readonly string[]) => void;
  }

  let { check, attempt, onSubmit }: Props = $props();
  // svelte-ignore state_referenced_locally
  let order = $state<string[]>(check.items.map((item) => item.id));
  let itemById = $derived(new Map(check.items.map((item) => [item.id, item])));

  $effect(() => {
    order = check.items.map((item) => item.id);
  });

  function move(index: number, delta: -1 | 1): void {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= order.length) return;
    const copy = [...order];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    order = copy;
  }
</script>

<div class="space-y-3">
  <ol class="space-y-2" aria-label={check.prompt}>
    {#each order as itemId, index (itemId)}
      <li class="flex items-center justify-between gap-3 rounded-lg border border-zinc-700 bg-zinc-950/60 px-3 py-2 text-sm text-zinc-200">
        <div class="flex items-center gap-2.5">
          <span class="font-mono text-xs text-zinc-500">{index + 1}.</span>
          <span>{itemById.get(itemId)?.label ?? itemId}</span>
        </div>
        <div class="flex gap-1">
          <button
            type="button"
            disabled={index === 0}
            aria-label="Move {itemById.get(itemId)?.label ?? itemId} up"
            onclick={() => move(index, -1)}
            class="rounded border border-zinc-700 px-2 py-0.5 text-xs text-zinc-300 hover:border-amber-400/60 disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            ↑
          </button>
          <button
            type="button"
            disabled={index === order.length - 1}
            aria-label="Move {itemById.get(itemId)?.label ?? itemId} down"
            onclick={() => move(index, 1)}
            class="rounded border border-zinc-700 px-2 py-0.5 text-xs text-zinc-300 hover:border-amber-400/60 disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            ↓
          </button>
        </div>
      </li>
    {/each}
  </ol>

  <button
    type="button"
    onclick={() => onSubmit(order)}
    class="rounded-lg border border-amber-400/60 bg-amber-400/15 px-3.5 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
  >
    Check order
  </button>

  {#if attempt}
    <p
      role="status"
      class="rounded-lg border px-3.5 py-2.5 text-sm {attempt.isCorrect
        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
        : 'border-red-500/40 bg-red-500/10 text-red-200'}"
    >
      {attempt.feedback}
    </p>
  {/if}
</div>
