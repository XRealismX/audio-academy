<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    DEFAULT_PITCH_CORRECTION_PARAMS,
    MUSICAL_KEYS,
    SCALE_TYPES,
    createPitchCorrectionController,
    evaluatePitchCorrectionGoal,
    type MusicalKey,
    type PitchCorrectionMetrics,
    type PitchCorrectionParams,
    type ScaleType,
  } from '../../lib/audio/effects/pitchCorrection';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService }: Props = $props();
  const uid = $props.id();
  const keySelectId = `${uid}-key`;
  const scaleSelectId = `${uid}-scale`;

  // svelte-ignore state_referenced_locally
  const controller = createPitchCorrectionController(audioService ?? sharedAudioService);

  let params = $state<PitchCorrectionParams>({ ...DEFAULT_PITCH_CORRECTION_PARAMS });
  let metrics = $state<PitchCorrectionMetrics>({ inputHz: 254, targetHz: 261.63, outputHz: 254 });
  let goal = $derived(evaluatePitchCorrectionGoal(params));

  let correctedPath = $derived.by(() => {
    const snap = params.mode === 'hard' || params.retuneSpeedMs <= 8;
    return snap
      ? 'M36 96 L150 96 L150 76 L290 76 L290 52 L430 52 L430 76 L564 76'
      : 'M36 96 Q110 92, 150 82 Q210 74, 290 58 Q360 54, 430 72 Q500 76, 564 76';
  });

  function apply(next: PitchCorrectionParams): void {
    params = next;
    controller.setParams(params);
  }

  function stepFrame(): void {
    metrics = controller.stepPhrase(16);
  }
</script>

<DawEffectShell
  {title}
  {description}
  {controller}
  prompt="Match the detuned vocal phrase to C Major and set retune speed for transparent correction rather than robotic pitch-snap."
  feedback={goal.message}
  feedbackStatus={goal.status}
  onFrame={stepFrame}
>
  {#snippet visual()}
    <svg
      viewBox="0 0 600 132"
      role="img"
      aria-label="Pitch correction curve against target scale grid"
      class="block h-32 w-full"
    >
      <rect width="600" height="132" fill="#09090b" rx="6" />
      <line x1="36" y1="52" x2="564" y2="52" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
      <line x1="36" y1="76" x2="564" y2="76" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
      <line x1="36" y1="96" x2="564" y2="96" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
      <path d="M36 102 Q110 98, 150 84 Q210 80, 290 62 Q360 60, 430 82 Q500 84, 564 80" fill="none" stroke="#52525b" stroke-width="2" />
      <path d={correctedPath} fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
      <text x="16" y="18" fill="#a1a1aa" font-size="10" font-family="ui-monospace, monospace">
        {params.key} {params.scale} · Input {metrics.inputHz.toFixed(0)} Hz → Target {metrics.targetHz.toFixed(0)} Hz
      </text>
    </svg>
  {/snippet}

  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap items-center gap-3">
      <div class="flex items-center gap-2 text-xs">
        <label for={keySelectId} class="font-medium text-zinc-300">Key</label>
        <select
          id={keySelectId}
          value={params.key}
          onchange={(e) => apply({ ...params, key: (e.currentTarget as HTMLSelectElement).value as MusicalKey })}
          class="rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
        >
          {#each MUSICAL_KEYS as key (key)}
            <option value={key}>{key}</option>
          {/each}
        </select>
      </div>

      <div class="flex items-center gap-2 text-xs">
        <label for={scaleSelectId} class="font-medium text-zinc-300">Scale</label>
        <select
          id={scaleSelectId}
          value={params.scale}
          onchange={(e) => apply({ ...params, scale: (e.currentTarget as HTMLSelectElement).value as ScaleType })}
          class="rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
        >
          {#each SCALE_TYPES as scale (scale)}
            <option value={scale}>{scale[0].toUpperCase() + scale.slice(1)}</option>
          {/each}
        </select>
      </div>
    </div>

    <div class="flex gap-2" role="group" aria-label="Correction mode">
      <button
        type="button"
        onclick={() => apply({ ...params, mode: 'natural', retuneSpeedMs: Math.max(40, params.retuneSpeedMs) })}
        aria-pressed={params.mode === 'natural'}
        class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors {params.mode === 'natural'
          ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
          : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'}"
      >
        Natural
      </button>
      <button
        type="button"
        onclick={() => apply({ ...params, mode: 'hard', retuneSpeedMs: 0 })}
        aria-pressed={params.mode === 'hard'}
        class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors {params.mode === 'hard'
          ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
          : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'}"
      >
        Hard-Tune
      </button>
    </div>
  </div>

  <div class="grid gap-4 sm:grid-cols-2">
    <DawKnobSlider
      label="Retune Speed"
      value={params.retuneSpeedMs}
      min={0}
      max={250}
      step={5}
      displayValue="{params.retuneSpeedMs} ms"
      minLabel="0 ms (robotic)"
      maxLabel="250 ms (slow)"
      onInput={(v) => apply({ ...params, retuneSpeedMs: v, mode: v <= 8 ? 'hard' : 'natural' })}
    />
    <DawKnobSlider
      label="Formant Shift"
      value={Math.round(params.formantShift * 100)}
      min={75}
      max={135}
      step={5}
      displayValue="{params.formantShift.toFixed(2)}×"
      onInput={(v) => apply({ ...params, formantShift: v / 100 })}
    />
  </div>
</DawEffectShell>
