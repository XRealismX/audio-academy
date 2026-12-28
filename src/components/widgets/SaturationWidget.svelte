<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    DEFAULT_SATURATION_PARAMS,
    SATURATION_BONUS_GOAL_PROMPT,
    SATURATION_MODES,
    createSaturationController,
    createSaturationCurve,
    evaluateSaturationBonusGoal,
    evaluateSaturationGoal,
    type SaturationParams,
  } from '../../lib/audio/effects/saturation';
  import { formatDb } from '../../lib/audio/levels';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService, goalMode = 'standard', onGoalChange, onBonusGoalChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createSaturationController(audioService ?? sharedAudioService);

  let params = $state<SaturationParams>({ ...DEFAULT_SATURATION_PARAMS });
  let isDirty = $derived(JSON.stringify(params) !== JSON.stringify(DEFAULT_SATURATION_PARAMS));
  let goal = $derived(evaluateSaturationGoal(params));
  let bonusGoal = $derived(evaluateSaturationBonusGoal(params));

  let transferPath = $derived.by(() => {
    const curve = createSaturationCurve(params.mode, params.drive, 65);
    const width = 600;
    const height = 132;
    const midY = height / 2;
    return Array.from(curve)
      .map((val, idx) => {
        const x = 180 + (idx / (curve.length - 1)) * (width - 360);
        const y = midY - val * 48;
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  });

  function update<K extends keyof SaturationParams>(key: K, value: SaturationParams[K]): void {
    params = { ...params, [key]: value };
    controller.setParams(params);
  }

  function resetAll(): void {
    params = { ...DEFAULT_SATURATION_PARAMS };
    controller.setParams(params);
  }
</script>

<DawEffectShell
  {title}
  {description}
  {controller}
  {isDirty}
  onReset={resetAll}
  {goalMode}
  {onGoalChange}
  {onBonusGoalChange}
  prompt="Add gentle harmonic warmth to the thin synth bass without pushing drive into harsh audible distortion."
  feedback={goal.message}
  feedbackStatus={goal.status}
  bonusPrompt={SATURATION_BONUS_GOAL_PROMPT}
  bonusFeedback={bonusGoal.message}
  bonusFeedbackStatus={bonusGoal.status}
>
  {#snippet visual()}
    <svg
      viewBox="0 0 600 132"
      role="img"
      aria-label="Saturation soft-clipping transfer curve"
      class="block h-32 w-full"
    >
      <rect width="600" height="132" fill="#09090b" rx="6" />
      <line x1="180" y1="66" x2="420" y2="66" stroke="#27272a" stroke-width="1" />
      <line x1="300" y1="12" x2="300" y2="120" stroke="#27272a" stroke-width="1" />
      <line x1="180" y1="114" x2="420" y2="18" stroke="#3f3f46" stroke-width="1" stroke-dasharray="4 4" />
      <path d={transferPath} fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" />
      <text x="16" y="20" fill="#a1a1aa" font-size="10" font-family="ui-monospace, monospace">
        Mode: {params.mode.toUpperCase()} · Drive: {params.drive.toFixed(1)}×
      </text>
    </svg>
  {/snippet}

  <div class="flex flex-wrap gap-2" role="group" aria-label="Saturation types">
    {#each SATURATION_MODES as mode (mode.id)}
      <button
        type="button"
        onclick={() => update('mode', mode.id)}
        aria-pressed={params.mode === mode.id}
        class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {params.mode ===
        mode.id
          ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
          : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'}"
      >
        {mode.label}
      </button>
    {/each}
  </div>

  <div class="grid gap-4 sm:grid-cols-3">
    <DawKnobSlider
      label="Drive"
      value={params.drive}
      defaultValue={DEFAULT_SATURATION_PARAMS.drive}
      min={1}
      max={10}
      step={0.1}
      displayValue="{params.drive.toFixed(1)}×"
      onInput={(v) => update('drive', v)}
    />
    <DawKnobSlider
      label="Output / Makeup"
      value={params.makeupGainDb}
      defaultValue={DEFAULT_SATURATION_PARAMS.makeupGainDb}
      min={-6}
      max={6}
      step={0.5}
      displayValue={formatDb(params.makeupGainDb)}
      onInput={(v) => update('makeupGainDb', v)}
    />
    <DawKnobSlider
      label="Wet/Dry Mix"
      value={Math.round(params.wetMix * 100)}
      defaultValue={Math.round(DEFAULT_SATURATION_PARAMS.wetMix * 100)}
      min={0}
      max={100}
      step={5}
      displayValue="{Math.round(params.wetMix * 100)}%"
      onInput={(v) => update('wetMix', v / 100)}
    />
  </div>
</DawEffectShell>
