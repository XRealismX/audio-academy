<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import { dbToLinear, formatDb, MIN_DB } from '../../lib/audio/levels';
  import { createOscillatorController } from '../../lib/audio/oscillator';
  import type { WidgetProps } from '../../lib/content/schema';
  import AudioWidgetShell from './AudioWidgetShell.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  type MeterZone = 'healthy' | 'hot' | 'clipping';

  const ZONE_STYLES: Record<MeterZone, { label: string; badgeClass: string; barClass: string }> = {
    healthy: {
      label: 'Healthy',
      badgeClass: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
      barClass: 'bg-emerald-400',
    },
    hot: {
      label: 'Hot',
      badgeClass: 'border-amber-400/50 bg-amber-400/15 text-amber-300',
      barClass: 'bg-amber-400',
    },
    clipping: {
      label: 'Clipping',
      badgeClass: 'border-red-500/50 bg-red-500/15 text-red-300',
      barClass: 'bg-red-500',
    },
  };

  const NOMINAL_SOURCE_DBFS = -18;
  const MIN_TRIM_DB = -12;
  const MAX_TRIM_DB = 24;
  const INITIAL_TRIM_DB = 6;

  let { title, description, audioService }: Props = $props();
  const trimInputId = $props.id();

  // Captured once for the Widget's lifetime; falls back to the shared Web Audio service.
  // svelte-ignore state_referenced_locally
  const controller = createOscillatorController(audioService ?? sharedAudioService, {
    frequencyHz: 440,
    clipping: true,
    amplitude: dbToLinear(NOMINAL_SOURCE_DBFS + INITIAL_TRIM_DB),
  });

  let trimDb = $state(INITIAL_TRIM_DB);
  let isDirty = $derived(trimDb !== INITIAL_TRIM_DB);
  let rawLevelDb = $derived(NOMINAL_SOURCE_DBFS + trimDb);
  let meterDb = $derived(Math.min(0, Math.max(MIN_DB, rawLevelDb)));
  let meterPercent = $derived(Math.round(((meterDb - MIN_DB) / (0 - MIN_DB)) * 100));
  let zone = $derived<MeterZone>(
    rawLevelDb >= 0 ? 'clipping' : rawLevelDb >= -6 ? 'hot' : 'healthy',
  );
  let zoneStyle = $derived(ZONE_STYLES[zone]);

  function setTrimDb(nextTrim: number): void {
    trimDb = nextTrim;
    controller.setAmplitude(dbToLinear(NOMINAL_SOURCE_DBFS + nextTrim));
  }

  function handleTrimInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    setTrimDb(Number(input.value));
  }
</script>

<AudioWidgetShell
  {title}
  {description}
  {controller}
  {isDirty}
  onReset={() => setTrimDb(INITIAL_TRIM_DB)}
>
  <div class="space-y-4">
    <div class="flex gap-1.5" role="group" aria-label="Before and after gain staging">
      <button
        type="button"
        onclick={() => setTrimDb(-12)}
        aria-pressed={trimDb === -12}
        class="rounded border px-2 py-0.5 text-[11px] font-medium {trimDb === -12
          ? 'border-zinc-500 bg-zinc-700 text-zinc-100'
          : 'border-zinc-700 text-zinc-400 hover:text-zinc-200'}"
      >
        Before (-30 dBFS)
      </button>
      <button
        type="button"
        onclick={() => setTrimDb(6)}
        aria-pressed={trimDb === 6}
        class="rounded border px-2 py-0.5 text-[11px] font-medium {trimDb === 6
          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
          : 'border-zinc-700 text-zinc-400 hover:text-zinc-200'}"
      >
        After (-12 dBFS)
      </button>
    </div>
    <div class="space-y-2">
      <div class="flex items-center justify-between gap-2 text-xs">
        <span class="font-medium text-zinc-300">Output Level Meter (source: {NOMINAL_SOURCE_DBFS} dBFS)</span>
        <div class="flex items-center gap-2">
          <span class="font-mono text-sm font-semibold text-zinc-100">
            {formatDb(meterDb, 'dBFS')}
          </span>
          <span class="rounded-full border px-2 py-0.5 text-[11px] font-medium {zoneStyle.badgeClass}">
            {zoneStyle.label}
          </span>
        </div>
      </div>

      <div
        role="meter"
        aria-label="Signal level"
        aria-valuemin={MIN_DB}
        aria-valuemax={0}
        aria-valuenow={meterDb}
        class="h-3 w-full overflow-hidden rounded-full bg-zinc-800"
      >
        <div
          class="h-full rounded-full transition-all {zoneStyle.barClass}"
          style="width: {meterPercent}%"
        ></div>
      </div>
    </div>

    <div class="space-y-2">
      <div class="flex items-center justify-between text-xs">
        <label for={trimInputId} class="inline-flex items-center gap-1.5 font-medium text-zinc-300">
          <span>Gain Trim</span>
          {#if isDirty}
            <span data-modified="true" class="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true"></span>
          {/if}
        </label>
        <output for={trimInputId} class="font-mono text-sm font-semibold text-amber-400">
          {formatDb(trimDb)}
        </output>
      </div>
      <input
        id={trimInputId}
        type="range"
        min={MIN_TRIM_DB}
        max={MAX_TRIM_DB}
        step="1"
        value={trimDb}
        title="Double-click to reset to default"
        oninput={handleTrimInput}
        ondblclick={() => setTrimDb(INITIAL_TRIM_DB)}
        class="w-full cursor-pointer accent-amber-400"
      />
      <div class="flex justify-between font-mono text-[11px] text-zinc-500">
        <span>{MIN_TRIM_DB} dB</span>
        <span>+18 dB hits 0 dBFS</span>
        <span>+{MAX_TRIM_DB} dB</span>
      </div>
    </div>
  </div>
</AudioWidgetShell>
