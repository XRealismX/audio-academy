<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    DEFAULT_REVERB_PARAMS,
    REVERB_BONUS_GOAL_PROMPT,
    REVERB_PRESETS,
    createReverbController,
    evaluateReverbBonusGoal,
    evaluateReverbGoal,
    type ReverbParams,
  } from '../../lib/audio/effects/reverb';
  import type { ReverbPreset } from '../../lib/audio/proceduralSources';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  const PRESET_ORDER: readonly ReverbPreset[] = ['small-room', 'plate', 'hall', 'church'];

  let { title, description, audioService, goalMode = 'standard', onGoalChange, onBonusGoalChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createReverbController(audioService ?? sharedAudioService);

  let params = $state<ReverbParams>({ ...DEFAULT_REVERB_PARAMS });
  let isDirty = $derived(JSON.stringify(params) !== JSON.stringify(DEFAULT_REVERB_PARAMS));
  let goal = $derived(evaluateReverbGoal(params));
  let bonusGoal = $derived(evaluateReverbBonusGoal(params));

  let decayPath = $derived.by(() => {
    const startX = 30 + (params.predelayMs / 100) * 90;
    const roomScale = 0.6 + params.roomSize * 0.6;
    const tailLen = Math.min(440, 70 + params.decaySeconds * roomScale * 85);
    const height = Math.max(18, params.wetMix * 84);
    const endX = startX + tailLen;
    const midX = startX + tailLen * 0.45;
    return `M30 112 L${startX.toFixed(1)} 112 L${startX.toFixed(1)} ${(112 - height).toFixed(1)} Q${midX.toFixed(1)} ${(112 - height * 0.15).toFixed(1)} ${endX.toFixed(1)} 112`;
  });

  function update<K extends keyof ReverbParams>(key: K, value: ReverbParams[K]): void {
    params = { ...params, [key]: value };
    controller.setParams(params);
  }

  function selectPreset(preset: ReverbPreset): void {
    const info = REVERB_PRESETS[preset];
    params = {
      ...params,
      preset,
      decaySeconds: info.decaySeconds,
      roomSize: info.roomSize,
    };
    controller.setParams(params);
  }

  function resetAll(): void {
    params = { ...DEFAULT_REVERB_PARAMS };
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
  prompt="Place the dry vocal in a Hall or Plate space using predelay (15–70 ms) and moderate wet/dry mix so words stay clear."
  feedback={goal.message}
  feedbackStatus={goal.status}
  bonusPrompt={REVERB_BONUS_GOAL_PROMPT}
  bonusFeedback={bonusGoal.message}
  bonusFeedbackStatus={bonusGoal.status}
>
  {#snippet visual()}
    <svg
      viewBox="0 0 600 132"
      role="img"
      aria-label="Reverb predelay and decay envelope"
      class="block h-32 w-full"
    >
      <rect width="600" height="132" fill="#09090b" rx="6" />
      <line x1="24" y1="112" x2="576" y2="112" stroke="#27272a" stroke-width="1" />
      <line x1="30" y1="22" x2="30" y2="112" stroke="#34d399" stroke-width="3" stroke-linecap="round" />
      <path d={decayPath} fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" />
      <text x="20" y="16" fill="#6ee7b7" font-size="10" font-family="ui-monospace, monospace">Dry</text>
      <text x="150" y="16" fill="#fcd34d" font-size="10" font-family="ui-monospace, monospace">
        Predelay {params.predelayMs} ms · Decay {params.decaySeconds.toFixed(1)} s
      </text>
    </svg>
  {/snippet}

  <div class="flex flex-wrap gap-2" role="group" aria-label="Room presets">
    {#each PRESET_ORDER as preset (preset)}
      <button
        type="button"
        onclick={() => selectPreset(preset)}
        aria-pressed={params.preset === preset}
        class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {params.preset ===
        preset
          ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
          : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'}"
      >
        {REVERB_PRESETS[preset].label}
      </button>
    {/each}
  </div>

  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <DawKnobSlider
      label="Decay Time"
      value={params.decaySeconds}
      defaultValue={DEFAULT_REVERB_PARAMS.decaySeconds}
      min={0.2}
      max={4.5}
      step={0.1}
      displayValue="{params.decaySeconds.toFixed(1)} s"
      onInput={(v) => update('decaySeconds', v)}
    />
    <DawKnobSlider
      label="Predelay"
      value={params.predelayMs}
      defaultValue={DEFAULT_REVERB_PARAMS.predelayMs}
      min={0}
      max={100}
      step={5}
      displayValue="{params.predelayMs} ms"
      onInput={(v) => update('predelayMs', v)}
    />
    <DawKnobSlider
      label="Room Size"
      value={Math.round(params.roomSize * 100)}
      defaultValue={Math.round(DEFAULT_REVERB_PARAMS.roomSize * 100)}
      min={15}
      max={100}
      step={5}
      displayValue="{Math.round(params.roomSize * 100)}%"
      onInput={(v) => update('roomSize', v / 100)}
    />
    <DawKnobSlider
      label="Wet/Dry Mix"
      value={Math.round(params.wetMix * 100)}
      defaultValue={Math.round(DEFAULT_REVERB_PARAMS.wetMix * 100)}
      min={0}
      max={100}
      step={5}
      displayValue="{Math.round(params.wetMix * 100)}%"
      onInput={(v) => update('wetMix', v / 100)}
    />
  </div>
</DawEffectShell>
