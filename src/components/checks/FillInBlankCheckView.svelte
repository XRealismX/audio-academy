<script lang="ts">
  import type { CheckAttemptResult } from '../../lib/content/evaluation';
  import type { FillInBlankCheck } from '../../lib/content/schema';

  interface Props {
    readonly check: FillInBlankCheck;
    readonly attempt?: CheckAttemptResult;
    readonly onSubmit: (rawAnswer: string) => void;
  }

  let { check, attempt, onSubmit }: Props = $props();
  const inputId = $props.id();
  let answer = $state('');

  $effect(() => {
    void check.id;
    answer = '';
  });

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    onSubmit(answer);
  }
</script>

<form class="space-y-3" onsubmit={handleSubmit}>
  <div class="flex flex-wrap items-center gap-2">
    <label for={inputId} class="sr-only">{check.prompt}</label>
    <input
      id={inputId}
      type="text"
      bind:value={answer}
      placeholder={check.placeholder ?? 'Type your answer…'}
      class="w-56 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
    />
    {#if check.unit}
      <span class="font-mono text-xs text-zinc-400">{check.unit}</span>
    {/if}
    <button
      type="submit"
      class="rounded-lg border border-amber-400/60 bg-amber-400/15 px-3.5 py-2 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
    >
      Check answer
    </button>
  </div>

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
</form>
