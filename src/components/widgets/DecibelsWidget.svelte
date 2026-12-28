<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import { dbToLinear, formatDb, linearToDb, MAX_DB, MIN_DB } from '../../lib/audio/levels';
  import { createOscillatorController } from '../../lib/audio/oscillator';
  import type { WidgetProps } from '../../lib/content/schema';
  import AudioWidgetShell from './AudioWidgetShell.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  const INITIAL_DB = -6;

  let { title, description, audioService }: Props = $props();
  const uid = $props.id();
  const dbInputId = `${uid}-db`;
  const linearInputId = `${uid}-linear`;

  // Captured once for the Widget's lifetime; falls back to the shared Web Audio service.
  // svelte-ignore state_referenced_locally
  const controller = createOscillatorController(audioService ?? sharedAudioService, {
    frequencyHz: 440,
    amplitude: dbToLinear(INITIAL_DB),
  });

  let db = $state(INITIAL_DB);
  let linearPercent = $derived(Math.round(dbToLinear(db) * 100));
  let isDirty = $derived(Math.abs(db - INITIAL_DB) > 1e-6);

  function setDb(nextDb: number): void {
    db = nextDb;
    controller.setAmplitude(dbToLinear(nextDb));
  }

  function handleDbInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    setDb(Number(input.value));
  }

  function handleLinearInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const nextLinear = Number(input.value) / 100;
    db = nextLinear <= 0 ? MIN_DB : Math.max(MIN_DB, Math.min(MAX_DB, linearToDb(nextLinear)));
    controller.setAmplitude(nextLinear);
  }
</script>

<AudioWidgetShell {title} {description} {controller} {isDirty} onReset={() => setDb(INITIAL_DB)}>
  <div class="space-y-3">
    <div class="flex gap-1.5" role="group" aria-label="Before and after decibels">
      <button
        type="button"
        onclick={() => setDb(0)}
        aria-pressed={db === 0}
        class="rounded border px-2 py-0.5 text-[11px] font-medium {db === 0
          ? 'border-zinc-500 bg-zinc-700 text-zinc-100'
          : 'border-zinc-700 text-zinc-400 hover:text-zinc-200'}"
      >
        Before (0 dBFS)
      </button>
      <button
        type="button"
        onclick={() => setDb(-6)}
        aria-pressed={db === -6}
        class="rounded border px-2 py-0.5 text-[11px] font-medium {db === -6
          ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
          : 'border-zinc-700 text-zinc-400 hover:text-zinc-200'}"
      >
        After (-6 dBFS)
      </button>
    </div>
    <div class="grid gap-5 sm:grid-cols-2">
    <div class="space-y-2">
      <div class="flex items-center justify-between text-xs">
        <label for={dbInputId} class="inline-flex items-center gap-1.5 font-medium text-zinc-300">
          <span>Decibels (dBFS)</span>
          {#if isDirty}
            <span data-modified="true" class="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true"></span>
          {/if}
        </label>
        <output for={dbInputId} class="font-mono text-sm font-semibold text-amber-400">
          {formatDb(db)}
        </output>
      </div>
      <input
        id={dbInputId}
        type="range"
        min={MIN_DB}
        max={MAX_DB}
        step="0.5"
        value={db}
        title="Double-click to reset to default"
        oninput={handleDbInput}
        ondblclick={() => setDb(INITIAL_DB)}
        class="w-full cursor-pointer accent-amber-400"
      />
      <div class="flex justify-between font-mono text-[11px] text-zinc-500">
        <span>{MIN_DB} dB</span>
        <span>0 dB</span>
      </div>
    </div>

    <div class="space-y-2">
      <div class="flex items-center justify-between text-xs">
        <label for={linearInputId} class="inline-flex items-center gap-1.5 font-medium text-zinc-300">
          <span>Linear Amplitude</span>
          {#if isDirty}
            <span data-modified="true" class="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true"></span>
          {/if}
        </label>
        <output for={linearInputId} class="font-mono text-sm font-semibold text-blue-400">
          {linearPercent}%
        </output>
      </div>
      <input
        id={linearInputId}
        type="range"
        min="0"
        max="100"
        step="1"
        value={linearPercent}
        title="Double-click to reset to default"
        oninput={handleLinearInput}
        ondblclick={() => setDb(INITIAL_DB)}
        class="w-full cursor-pointer accent-blue-400"
      />
      <div class="flex justify-between font-mono text-[11px] text-zinc-500">
        <span>0%</span>
        <span>100%</span>
      </div>
    </div>
    </div>
  </div>
</AudioWidgetShell>
