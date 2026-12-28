<script lang="ts">
  import { onDestroy, onMount, type Snippet } from 'svelte';
  import type { OscillatorController } from '../../lib/audio/oscillator';
  import { drawWaveformCanvas } from '../../lib/audio/waveform';
  import AnnotatedText from '../AnnotatedText.svelte';

  interface Props {
    readonly title: string;
    readonly description: string;
    readonly controller: OscillatorController;
    readonly isDirty?: boolean;
    readonly onReset?: () => void;
    readonly children?: Snippet;
  }

  let { title, description, controller, isDirty = false, onReset, children }: Props = $props();

  let playing = $state(false);
  let audioError = $state<string | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let rafId: number | null = null;

  function startRenderLoop(): void {
    stopRenderLoop();
    const tick = () => {
      drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), playing);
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
      stopRenderLoop();
      drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), false);
      return;
    }

    try {
      await controller.start();
      playing = true;
      startRenderLoop();
    } catch (err) {
      playing = false;
      audioError = err instanceof Error ? err.message : String(err);
    }
  }

  onMount(() => {
    drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), false);
  });

  onDestroy(() => {
    stopRenderLoop();
    controller.dispose();
  });
</script>

<div class="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-6">
  <div class="flex flex-wrap items-start justify-between gap-4">
    <div class="space-y-1">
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
        onclick={togglePlayback}
        aria-pressed={playing}
        class="inline-flex shrink-0 items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {playing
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

  {#if audioError}
    <p
      role="alert"
      class="rounded-lg border border-red-900/70 bg-red-950/50 px-3.5 py-2.5 text-sm text-red-200"
    >
      Could not start audio: {audioError}
    </p>
  {/if}

  <div class="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
    <canvas
      bind:this={canvasEl}
      width="640"
      height="160"
      aria-label="Live waveform visualizer"
      class="block h-40 w-full"
    ></canvas>
  </div>

  {@render children?.()}
</div>
