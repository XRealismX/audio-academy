<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import { createOscillatorController } from '../../lib/audio/oscillator';
  import { drawWaveformCanvas } from '../../lib/audio/waveform';
  import type { WidgetProps } from '../../lib/content/schema';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  const INITIAL_AMPLITUDE = 0.6;

  let { title, description, audioService }: Props = $props();
  const amplitudeInputId = $props.id();

  // Captured once for the Widget's lifetime; falls back to the shared Web Audio service.
  // svelte-ignore state_referenced_locally
  const controller = createOscillatorController(audioService ?? sharedAudioService, {
    frequencyHz: 440,
    amplitude: INITIAL_AMPLITUDE,
  });

  let amplitude = $state(INITIAL_AMPLITUDE);
  let playing = $state(false);
  let audioError = $state<string | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let rafId: number | null = null;

  let amplitudePercent = $derived(Math.round(amplitude * 100));

  function drawFrame(): void {
    drawWaveformCanvas(canvasEl, controller.getWaveformSamples(), playing);
  }

  function startRenderLoop(): void {
    stopRenderLoop();
    const tick = () => {
      drawFrame();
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
      drawFrame();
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

  function handleAmplitudeInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const next = Number(input.value) / 100;
    controller.setAmplitude(next);
    amplitude = controller.getAmplitude();
  }

  onMount(() => {
    drawFrame();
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
      <p class="text-sm leading-relaxed text-zinc-400">{description}</p>
    </div>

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

  <div class="space-y-2">
    <div class="flex items-center justify-between text-xs">
      <label for={amplitudeInputId} class="font-medium text-zinc-300">Amplitude</label>
      <output for={amplitudeInputId} class="font-mono text-sm font-semibold text-amber-400">
        {amplitudePercent}% ({amplitude.toFixed(2)})
      </output>
    </div>

    <input
      id={amplitudeInputId}
      type="range"
      min="0"
      max="100"
      step="1"
      value={amplitudePercent}
      oninput={handleAmplitudeInput}
      class="w-full cursor-pointer accent-amber-400"
    />

    <div class="flex justify-between font-mono text-[11px] text-zinc-500">
      <span>0% (silent)</span>
      <span>100% (max demo level)</span>
    </div>
  </div>
</div>
