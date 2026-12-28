<script lang="ts">
  import type { CheckAttemptResult } from '../../lib/content/evaluation';
  import type { TrueFalseCheck } from '../../lib/content/schema';

  interface Props {
    readonly check: TrueFalseCheck;
    readonly attempt?: CheckAttemptResult;
    readonly onSubmit: (value: boolean, correctionId?: string) => void;
  }

  let { check, attempt, onSubmit }: Props = $props();
  let selectedBool = $state<boolean | null>(null);

  $effect(() => {
    void check.id;
    selectedBool = null;
  });

  function pickBool(val: boolean): void {
    selectedBool = val;
    if (val === true || !check.correctionOptions?.length) {
      onSubmit(val);
    }
  }
</script>

<div class="space-y-3">
  <div class="flex gap-2" role="group" aria-label="True or False">
    <button
      type="button"
      aria-pressed={selectedBool === true}
      onclick={() => pickBool(true)}
      class="rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {selectedBool ===
      true
        ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
        : 'border-zinc-700 bg-zinc-950/60 text-zinc-200 hover:border-zinc-500'}"
    >
      True
    </button>
    <button
      type="button"
      aria-pressed={selectedBool === false}
      onclick={() => pickBool(false)}
      class="rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {selectedBool ===
      false
        ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
        : 'border-zinc-700 bg-zinc-950/60 text-zinc-200 hover:border-zinc-500'}"
    >
      False
    </button>
  </div>

  {#if selectedBool === false && check.correctionOptions?.length}
    <div class="space-y-2 border-t border-zinc-800 pt-3">
      <p class="text-xs font-medium text-zinc-400">Pick the accurate correction:</p>
      <div class="grid gap-2">
        {#each check.correctionOptions as option (option.id)}
          <button
            type="button"
            onclick={() => onSubmit(false, option.id)}
            aria-pressed={attempt?.selectedOptionId === option.id}
            class="rounded-lg border px-4 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {attempt?.selectedOptionId ===
            option.id
              ? attempt.isCorrect
                ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-100'
                : 'border-red-500/70 bg-red-500/15 text-red-100'
              : 'border-zinc-700 bg-zinc-950/60 text-zinc-200 hover:border-zinc-500'}"
          >
            {option.label}
          </button>
        {/each}
      </div>
    </div>
  {/if}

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
