<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    DEFAULT_NOISE_GATE_PARAMS,
    NOISE_GATE_BONUS_GOAL_PROMPT,
    createInitialGateState,
    createNoiseGateController,
    evaluateNoiseGateBonusGoal,
    evaluateNoiseGateGoal,
    type NoiseGateParams,
    type NoiseGateState,
  } from '../../lib/audio/effects/noiseGate';
  import { formatDb, MIN_DB } from '../../lib/audio/levels';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService, goalMode = 'standard', onGoalChange, onBonusGoalChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createNoiseGateController(audioService ?? sharedAudioService);

  let params = $state<NoiseGateParams>({ ...DEFAULT_NOISE_GATE_PARAMS });
  let isDirty = $derived(JSON.stringify(params) !== JSON.stringify(DEFAULT_NOISE_GATE_PARAMS));
  let gateState = $state<NoiseGateState>(createInitialGateState(DEFAULT_NOISE_GATE_PARAMS.rangeDb));
  let goal = $derived(evaluateNoiseGateGoal(params));
  let bonusGoal = $derived(evaluateNoiseGateBonusGoal(params));
  let thresholdY = $derived(110 - ((params.thresholdDb - MIN_DB) / (0 - MIN_DB)) * 90);
  let levelY = $derived(110 - ((gateState.levelDb - MIN_DB) / (0 - MIN_DB)) * 90);

  function update<K extends keyof NoiseGateParams>(key: K, value: NoiseGateParams[K]): void {
    params = { ...params, [key]: value };
    controller.setParams(params);
  }

  function resetAll(): void {
    params = { ...DEFAULT_NOISE_GATE_PARAMS };
    controller.setParams(params);
  }

  function stepFrame(dtMs: number): void {
    gateState = controller.stepEnvelope(dtMs);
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
  prompt="Remove background amp hum between chords while allowing guitar notes to decay naturally without choppy cut-offs."
  feedback={goal.message}
  feedbackStatus={goal.status}
  bonusPrompt={NOISE_GATE_BONUS_GOAL_PROMPT}
  bonusFeedback={bonusGoal.message}
  bonusFeedbackStatus={bonusGoal.status}
  onFrame={stepFrame}
>
  {#snippet visual()}
    <svg
      viewBox="0 0 600 132"
      role="img"
      aria-label="Noise gate state and signal level versus threshold graph"
      class="block h-32 w-full"
    >
      <rect width="600" height="132" fill="#09090b" rx="6" />
      <rect
        x="24"
        y={levelY}
        width="552"
        height={Math.max(2, 110 - levelY)}
        fill={gateState.phase === 'closed' ? '#3f3f46' : '#10b981'}
        opacity="0.55"
        rx="2"
      />
      <line
        x1="24"
        y1={thresholdY}
        x2="576"
        y2={thresholdY}
        stroke="#fbbf24"
        stroke-width="2"
        stroke-dasharray="5 4"
      />
      <text x="24" y="18" fill="#a1a1aa" font-size="10" font-family="ui-monospace, monospace">
        Gate: {gateState.phase.toUpperCase()} · Threshold {params.thresholdDb} dB · Level {formatDb(gateState.levelDb, 'dBFS')}
      </text>
      <text x="24" y="125" fill="#71717a" font-size="10" font-family="ui-monospace, monospace">
        Attenuation when closed: {params.rangeDb} dB
      </text>
    </svg>
  {/snippet}

  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
    <DawKnobSlider
      label="Threshold"
      value={params.thresholdDb}
      defaultValue={DEFAULT_NOISE_GATE_PARAMS.thresholdDb}
      min={-55}
      max={-6}
      step={1}
      displayValue="{params.thresholdDb} dB"
      onInput={(v) => update('thresholdDb', v)}
    />
    <DawKnobSlider
      label="Attack"
      value={params.attackMs}
      defaultValue={DEFAULT_NOISE_GATE_PARAMS.attackMs}
      min={1}
      max={50}
      step={1}
      displayValue="{params.attackMs} ms"
      onInput={(v) => update('attackMs', v)}
    />
    <DawKnobSlider
      label="Hold"
      value={params.holdMs}
      defaultValue={DEFAULT_NOISE_GATE_PARAMS.holdMs}
      min={0}
      max={250}
      step={10}
      displayValue="{params.holdMs} ms"
      onInput={(v) => update('holdMs', v)}
    />
    <DawKnobSlider
      label="Release"
      value={params.releaseMs}
      defaultValue={DEFAULT_NOISE_GATE_PARAMS.releaseMs}
      min={10}
      max={400}
      step={10}
      displayValue="{params.releaseMs} ms"
      onInput={(v) => update('releaseMs', v)}
    />
    <DawKnobSlider
      label="Range"
      value={params.rangeDb}
      defaultValue={DEFAULT_NOISE_GATE_PARAMS.rangeDb}
      min={-60}
      max={0}
      step={2}
      displayValue="{params.rangeDb} dB"
      onInput={(v) => update('rangeDb', v)}
    />
  </div>
</DawEffectShell>
