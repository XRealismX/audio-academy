<script lang="ts">
  import { onDestroy, onMount, untrack, type Snippet } from 'svelte';
  import type {
    EffectTransportController,
    FeedbackStatus,
    GoalEvaluation,
  } from '../../lib/audio/effectRunner';
  import type { ProceduralSourceKind } from '../../lib/audio/proceduralSources';
  import { AUDIO_SOURCE_CATALOG, type SampleSourceOrigin } from '../../lib/audio/sampleLoader';
  import { drawWaveformCanvas } from '../../lib/audio/waveform';
  import AnnotatedText from '../AnnotatedText.svelte';

  interface Props {
    readonly title: string;
    readonly description: string;
    readonly controller: EffectTransportController;
    readonly prompt: string;
    readonly feedback: string;
    readonly feedbackStatus: FeedbackStatus;
    readonly bonusPrompt?: string;
    readonly bonusFeedback?: string;
    readonly bonusFeedbackStatus?: FeedbackStatus;
    readonly goalMode?: 'standard' | 'bonus';
    readonly isDirty?: boolean;
    readonly onReset?: () => void;
    readonly onGoalChange?: (goal: GoalEvaluation) => void;
    readonly onBonusGoalChange?: (goal: GoalEvaluation) => void;
    readonly visual?: Snippet;
    readonly children?: Snippet;
    readonly onFrame?: (dtMs: number) => void;
  }

  const FEEDBACK_STYLES: Record<FeedbackStatus, { label: string; className: string }> = {
    achieved: {
      label: 'Target reached',
      className: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
    },
    adjust: {
      label: 'Keep dialing',
      className: 'border-zinc-700 bg-zinc-950/60 text-zinc-300',
    },
    warning: {
      label: 'Watch out',
      className: 'border-amber-400/50 bg-amber-400/10 text-amber-200',
    },
  };

  let {
    title,
    description,
    controller,
    prompt,
    feedback,
    feedbackStatus,
    bonusPrompt,
    bonusFeedback,
    bonusFeedbackStatus,
    goalMode = 'standard',
    isDirty = false,
    onReset,
    onGoalChange,
    onBonusGoalChange,
    visual,
    children,
    onFrame,
  }: Props = $props();

  const sourceSelectId = $props.id();
  let playing = $state(false);
  let bypassed = $state(false);
  let switchingSource = $state(false);
  // svelte-ignore state_referenced_locally
  let selectedSource = $state<ProceduralSourceKind | null>(controller.getSourceKind?.() ?? null);
  let sourceOrigin = $state<SampleSourceOrigin | null>(null);
  let audioError = $state<string | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let rafId: number | null = null;
  let lastFrameTime = 0;

  let supportsSourceSwitcher = $derived(
    Boolean(controller.getSourceKind && controller.setSourceKind),
  );

  let showingBonus = $derived(
    goalMode === 'bonus' &&
      bonusPrompt !== undefined &&
      bonusFeedback !== undefined &&
      bonusFeedbackStatus !== undefined,
  );
  let displayedPrompt = $derived(showingBonus && bonusPrompt ? bonusPrompt : prompt);
  let displayedFeedback = $derived(showingBonus && bonusFeedback ? bonusFeedback : feedback);
  let displayedStatus = $derived(
    showingBonus && bonusFeedbackStatus ? bonusFeedbackStatus : feedbackStatus,
  );
  let feedbackStyle = $derived(FEEDBACK_STYLES[displayedStatus]);

  $effect(() => {
    const goal: GoalEvaluation = { status: feedbackStatus, message: feedback };
    untrack(() => {
      onGoalChange?.(goal);
    });
  });

  $effect(() => {
    if (bonusFeedbackStatus === undefined || bonusFeedback === undefined) {
      return;
    }
    const bonusGoal: GoalEvaluation = { status: bonusFeedbackStatus, message: bonusFeedback };
    untrack(() => {
      onBonusGoalChange?.(bonusGoal);
    });
  });

  function startRenderLoop(): void {
    stopRenderLoop();
    lastFrameTime = performance.now();
    const tick = (now: number) => {
      const dtMs = Math.max(0, Math.min(100, now - lastFrameTime));
      lastFrameTime = now;
      if (canvasEl) {
        drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), playing);
      }
      onFrame?.(dtMs);
      if (playing) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopRenderLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  async function togglePlayback(): Promise<void> {
    audioError = null;
    if (playing) {
      controller.stop();
      playing = false;
      sourceOrigin = null;
      stopRenderLoop();
      if (canvasEl) {
        drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), false);
      }
      return;
    }

    try {
      await controller.start();
      playing = controller.isPlaying();
      sourceOrigin = controller.getSourceOrigin?.() ?? null;
      if (playing) {
        startRenderLoop();
      } else {
        stopRenderLoop();
      }
    } catch (err) {
      playing = controller.isPlaying();
      sourceOrigin = controller.getSourceOrigin?.() ?? null;
      if (!playing) {
        stopRenderLoop();
      }
      audioError = err instanceof Error ? err.message : String(err);
    }
  }

  async function handleSourceChange(event: Event): Promise<void> {
    const nextKind = (event.currentTarget as HTMLSelectElement).value as ProceduralSourceKind;
    selectedSource = nextKind;
    if (!controller.setSourceKind) return;

    audioError = null;
    switchingSource = true;
    try {
      await controller.setSourceKind(nextKind);
      playing = controller.isPlaying();
      sourceOrigin = controller.getSourceOrigin?.() ?? null;
      if (playing) {
        startRenderLoop();
      } else {
        stopRenderLoop();
      }
    } catch (err) {
      playing = controller.isPlaying();
      sourceOrigin = controller.getSourceOrigin?.() ?? null;
      if (!playing) {
        stopRenderLoop();
      }
      audioError = err instanceof Error ? err.message : String(err);
    } finally {
      switchingSource = false;
    }
  }

  function toggleBypass(): void {
    bypassed = !bypassed;
    controller.setBypassed(bypassed);
  }

  onMount(() => {
    bypassed = controller.isBypassed();
    selectedSource = controller.getSourceKind?.() ?? null;
    sourceOrigin = controller.getSourceOrigin?.() ?? null;
    if (canvasEl) {
      drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), false);
    }
  });

  onDestroy(() => {
    stopRenderLoop();
    controller.dispose();
  });
</script>

<div class="space-y-5 rounded-xl border border-zinc-700/80 bg-zinc-900/90 p-6 shadow-lg">
  <div class="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-4">
    <div class="space-y-1">
      <p class="text-[11px] font-medium uppercase tracking-widest text-amber-400">DAW Rack</p>
      <h3 class="text-base font-semibold text-zinc-100">{title}</h3>
      <p class="text-sm leading-relaxed text-zinc-400"><AnnotatedText text={description} /></p>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      {#if onReset}
        <button
          type="button"
          onclick={onReset}
          disabled={!isDirty}
          class="inline-flex items-center rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          Reset
        </button>
      {/if}

      <button
        type="button"
        onclick={toggleBypass}
        aria-pressed={bypassed}
        class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {bypassed
          ? 'border-zinc-500 bg-zinc-800 text-zinc-100'
          : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'}"
      >
        <span
          class="h-2 w-2 rounded-full {bypassed ? 'bg-zinc-400' : 'bg-emerald-400'}"
          aria-hidden="true"
        ></span>
        {bypassed ? 'Bypassed (Dry)' : 'Bypass (Wet)'}
      </button>

      <button
        type="button"
        onclick={togglePlayback}
        aria-pressed={playing}
        class="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {playing
          ? 'border-amber-400/70 bg-amber-400/15 text-amber-300 hover:bg-amber-400/25'
          : 'border-zinc-700 bg-zinc-800 text-zinc-100 hover:border-amber-400/60 hover:text-amber-300'}"
      >
        <span
          class="h-2 w-2 rounded-full {playing ? 'bg-amber-400' : 'bg-zinc-500'}"
          aria-hidden="true"
        ></span>
        {playing ? 'Stop' : 'Play'}
      </button>
    </div>
  </div>

  {#if supportsSourceSwitcher && selectedSource}
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800/80 bg-zinc-950/50 px-3.5 py-2.5">
      <div class="flex flex-wrap items-center gap-2.5">
        <label for={sourceSelectId} class="text-xs font-medium text-zinc-300">
          Audio Source
        </label>
        <select
          id={sourceSelectId}
          value={selectedSource}
          disabled={switchingSource}
          onchange={handleSourceChange}
          class="rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          {#each AUDIO_SOURCE_CATALOG as item (item.id)}
            <option value={item.id}>{item.label}</option>
          {/each}
        </select>
      </div>
      {#if sourceOrigin}
        <span
          class="rounded-full border px-2 py-0.5 text-[10px] font-medium {sourceOrigin === 'sample'
            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
            : 'border-zinc-700 bg-zinc-800 text-zinc-300'}"
        >
          {sourceOrigin === 'sample' ? 'Audio Sample' : 'Synthesized'}
        </span>
      {/if}
    </div>
  {/if}

  {#if audioError}
    <p
      role="alert"
      class="rounded-lg border border-red-900/70 bg-red-950/50 px-3.5 py-2.5 text-sm text-red-200"
    >
      Could not start audio: {audioError}
    </p>
  {/if}

  {#if visual}
    <div class="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 p-3">
      {@render visual()}
    </div>
  {:else}
    <div class="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
      <canvas
        bind:this={canvasEl}
        width="640"
        height="140"
        aria-label="Live waveform visualizer"
        class="block h-36 w-full"
      ></canvas>
    </div>
  {/if}

  <div class="space-y-4 rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-4">
    {@render children?.()}
  </div>

  <div class="space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
    <p class="text-xs font-medium text-zinc-200">
      <span class="mr-1.5 uppercase tracking-wider text-amber-400">
        {showingBonus ? 'Bonus Goal:' : 'Goal:'}
      </span>{displayedPrompt}
    </p>
    <p
      role="status"
      aria-label="Goal feedback"
      class="rounded-md border px-3 py-2 text-xs leading-5 {feedbackStyle.className}"
    >
      <span class="mr-1.5 font-semibold">{feedbackStyle.label}:</span>{displayedFeedback}
    </p>
  </div>
</div>
