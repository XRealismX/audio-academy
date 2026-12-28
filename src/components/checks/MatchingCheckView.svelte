<script lang="ts">
  import type { CheckAttemptResult } from '../../lib/content/evaluation';
  import type { MatchingCheck } from '../../lib/content/schema';

  interface Props {
    readonly check: MatchingCheck;
    readonly attempt?: CheckAttemptResult;
    readonly onSubmit: (pairs: Readonly<Record<string, string>>) => void;
  }

  let { check, attempt, onSubmit }: Props = $props();
  const uid = $props.id();
  let selections = $state<Record<string, string>>({});
  let answerOptions = $derived.by(() => {
    const answers = check.pairs.map((p) => p.answer);
    if (answers.length <= 1) return answers;
    // Rotate deterministically so row i does not align 1:1 with option i
    return [...answers.slice(1), answers[0]];
  });

  $effect(() => {
    void check.id;
    selections = {};
  });

  function setChoice(pairId: string, value: string): void {
    selections = { ...selections, [pairId]: value };
  }
</script>

<div class="space-y-3">
  <div class="space-y-2.5">
    {#each check.pairs as pair (pair.id)}
      <div class="grid gap-2 sm:grid-cols-2 sm:items-center">
        <label for="{uid}-{pair.id}" class="text-sm text-zinc-200">{pair.prompt}</label>
        <select
          id="{uid}-{pair.id}"
          value={selections[pair.id] ?? ''}
          onchange={(e) => setChoice(pair.id, (e.currentTarget as HTMLSelectElement).value)}
          class="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <option value="">Select a match…</option>
          {#each answerOptions as ans (ans)}
            <option value={ans}>{ans}</option>
          {/each}
        </select>
      </div>
    {/each}
  </div>

  <button
    type="button"
    onclick={() => onSubmit(selections)}
    class="rounded-lg border border-amber-400/60 bg-amber-400/15 px-3.5 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
  >
    Check matches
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
