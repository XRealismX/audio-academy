<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    createInlineExampleController,
    type InlineExamplePreset,
  } from '../../lib/audio/inlineExamples';
  import { drawWaveformCanvas } from '../../lib/audio/waveform';

  interface Props {
    readonly title: string;
    readonly caption: string;
    readonly preset: InlineExamplePreset;
    readonly beforeLabel: string;
    readonly afterLabel: string;
    readonly audioService?: AudioService;
  }

  let { title, caption, preset, beforeLabel, afterLabel, audioService }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createInlineExampleController(audioService ?? sharedAudioService, preset);
  let playing = $state(false);
  let showAfter = $state(false);
  let audioError = $state<string | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let rafId: number | null = null;

  function startLoop(): void {
    stopLoop();
    const tick = () => {
      if (canvasEl) {
        drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), playing);
      }
      if (playing) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  async function togglePlay(): Promise<void> {
    audioError = null;
    if (playing) {
      controller.stop();
      playing = false;
      stopLoop();
      if (canvasEl) {
        drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), false);
      }
      return;
    }
    try {
      await controller.start();
      playing = true;
      startLoop();
    } catch (err) {
      playing = false;
      audioError = err instanceof Error ? err.message : String(err);
    }
  }

  function selectSide(after: boolean): void {
    showAfter = after;
    controller.setParams({ after });
  }

  onMount(() => {
    if (canvasEl) {
      drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), false);
    }
  });

  onDestroy(() => {
    stopLoop();
    controller.dispose();
  });
</script>

<div class="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="space-y-0.5">
      <p class="text-[10px] font-semibold uppercase tracking-widest text-sky-400">
        Audio Example
      </p>
      <h3 class="text-sm font-semibold text-zinc-100">{title}</h3>
      <p class="text-xs text-zinc-400">{caption}</p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <div class="flex rounded-lg border border-zinc-700 p-0.5" role="group" aria-label="Before and after comparison">
        <button
          type="button"
          onclick={() => selectSide(false)}
          aria-pressed={!showAfter}
          class="rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {!showAfter
            ? 'bg-zinc-700 text-zinc-100'
            : 'text-zinc-400 hover:text-zinc-200'}"
        >
          Before: {beforeLabel}
        </button>
        <button
          type="button"
          onclick={() => selectSide(true)}
          aria-pressed={showAfter}
          class="rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {showAfter
            ? 'bg-amber-400/20 text-amber-200'
            : 'text-zinc-400 hover:text-zinc-200'}"
        >
          After: {afterLabel}
        </button>
      </div>

      <button
        type="button"
        onclick={togglePlay}
        aria-pressed={playing}
        class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {playing
          ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
          : 'border-zinc-700 bg-zinc-800 text-zinc-100 hover:border-amber-400/60'}"
      >
        <span class="h-1.5 w-1.5 rounded-full {playing ? 'bg-amber-400' : 'bg-zinc-500'}" aria-hidden="true"></span>
        {playing ? 'Stop' : 'Listen'}
      </button>
    </div>
  </div>

  {#if audioError}
    <p role="alert" class="rounded-md border border-red-900/70 bg-red-950/50 px-3 py-2 text-xs text-red-200">
      Could not start audio: {audioError}
    </p>
  {/if}

  <div class="overflow-hidden rounded-md border border-zinc-800 bg-zinc-950">
    <canvas
      bind:this={canvasEl}
      width="560"
      height="64"
      aria-label="Inline audio example waveform"
      class="block h-16 w-full"
    ></canvas>
  </div>
</div>
