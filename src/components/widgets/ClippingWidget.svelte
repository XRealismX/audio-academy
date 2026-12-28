<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import { dbToLinear, formatDb } from '../../lib/audio/levels';
  import { createOscillatorController } from '../../lib/audio/oscillator';
  import type { WidgetProps } from '../../lib/content/schema';
  import AudioWidgetShell from './AudioWidgetShell.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  const CLEAN_DRIVE_DB = -6;
  const CLIPPED_DRIVE_DB = 9;
  const MIN_DRIVE_DB = -12;
  const MAX_DRIVE_DB = 12;

  let { title, description, audioService }: Props = $props();
  const driveInputId = $props.id();

  // Captured once for the Widget's lifetime; falls back to the shared Web Audio service.
  // svelte-ignore state_referenced_locally
  const controller = createOscillatorController(audioService ?? sharedAudioService, {
    frequencyHz: 220,
    clipping: true,
    amplitude: dbToLinear(CLEAN_DRIVE_DB),
  });

  let driveDb = $state(CLEAN_DRIVE_DB);
  let isDirty = $derived(driveDb !== CLEAN_DRIVE_DB);
  let isClipping = $derived(driveDb >= 0);

  function setDrive(nextDriveDb: number): void {
    driveDb = nextDriveDb;
    controller.setAmplitude(dbToLinear(nextDriveDb));
  }

  function handleDriveInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    setDrive(Number(input.value));
  }
</script>

<AudioWidgetShell
  {title}
  {description}
  {controller}
  {isDirty}
  onReset={() => setDrive(CLEAN_DRIVE_DB)}
>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex gap-2" role="group" aria-label="Signal state">
        <button
          type="button"
          onclick={() => setDrive(CLEAN_DRIVE_DB)}
          aria-pressed={driveDb === CLEAN_DRIVE_DB}
          class="rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {driveDb === CLEAN_DRIVE_DB
            ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
            : 'border-zinc-700 bg-zinc-950/60 text-zinc-300 hover:border-zinc-500'}"
        >
          Clean ({formatDb(CLEAN_DRIVE_DB)})
        </button>
        <button
          type="button"
          onclick={() => setDrive(CLIPPED_DRIVE_DB)}
          aria-pressed={driveDb === CLIPPED_DRIVE_DB}
          class="rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 {driveDb === CLIPPED_DRIVE_DB
            ? 'border-red-500/60 bg-red-500/15 text-red-200'
            : 'border-zinc-700 bg-zinc-950/60 text-zinc-300 hover:border-zinc-500'}"
        >
          Clipped ({formatDb(CLIPPED_DRIVE_DB)})
        </button>
      </div>

      <span
        class="rounded-full border px-2.5 py-0.5 text-xs font-medium {isClipping
          ? 'border-red-500/50 bg-red-500/15 text-red-300'
          : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'}"
      >
        {isClipping ? 'Clipping' : 'Headroom intact'}
      </span>
    </div>

    <div class="space-y-2">
      <div class="flex items-center justify-between text-xs">
        <label for={driveInputId} class="inline-flex items-center gap-1.5 font-medium text-zinc-300">
          <span>Input Drive</span>
          {#if isDirty}
            <span data-modified="true" class="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true"></span>
          {/if}
        </label>
        <output for={driveInputId} class="font-mono text-sm font-semibold {isClipping ? 'text-red-300' : 'text-amber-400'}">
          {formatDb(driveDb)}
        </output>
      </div>
      <input
        id={driveInputId}
        type="range"
        min={MIN_DRIVE_DB}
        max={MAX_DRIVE_DB}
        step="1"
        value={driveDb}
        title="Double-click to reset to default"
        oninput={handleDriveInput}
        ondblclick={() => setDrive(CLEAN_DRIVE_DB)}
        class="w-full cursor-pointer {isClipping ? 'accent-red-500' : 'accent-amber-400'}"
      />
      <div class="flex justify-between font-mono text-[11px] text-zinc-500">
        <span>{MIN_DRIVE_DB} dB (clean)</span>
        <span>0 dB ceiling</span>
        <span>+{MAX_DRIVE_DB} dB (hard clipped)</span>
      </div>
    </div>
  </div>
</AudioWidgetShell>
