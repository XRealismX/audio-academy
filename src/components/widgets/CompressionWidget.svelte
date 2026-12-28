<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    COMPRESSION_BONUS_GOAL_PROMPT,
    DEFAULT_COMPRESSION_PARAMS,
    createCompressionController,
    evaluateCompressionBonusGoal,
    evaluateCompressionGoal,
    type CompressionParams,
  } from '../../lib/audio/effects/compression';
  import { formatDb } from '../../lib/audio/levels';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService, goalMode = 'standard', onGoalChange, onBonusGoalChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createCompressionController(audioService ?? sharedAudioService);

  let params = $state<CompressionParams>({ ...DEFAULT_COMPRESSION_PARAMS });
  let isDirty = $derived(JSON.stringify(params) !== JSON.stringify(DEFAULT_COMPRESSION_PARAMS));
  let reductionDb = $state(0);
  let goal = $derived(evaluateCompressionGoal(params));
  let bonusGoal = $derived(evaluateCompressionBonusGoal(params));
  let reductionPercent = $derived(Math.min(100, Math.round((Math.abs(reductionDb) / 24) * 100)));

  function update<K extends keyof CompressionParams>(key: K, value: CompressionParams[K]): void {
    params = { ...params, [key]: value };
    controller.setParams(params);
  }

  function resetAll(): void {
    params = { ...DEFAULT_COMPRESSION_PARAMS };
    controller.setParams(params);
  }

  function sampleMetrics(): void {
    reductionDb = controller.getMetrics()?.reductionDb ?? 0;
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
  prompt="Even out the whisper-to-shout vocal so quiet words become audible without squashing loud peaks or crushing transients."
  feedback={goal.message}
  feedbackStatus={goal.status}
  bonusPrompt={COMPRESSION_BONUS_GOAL_PROMPT}
  bonusFeedback={bonusGoal.message}
  bonusFeedbackStatus={bonusGoal.status}
  onFrame={sampleMetrics}
>
  <div class="space-y-2">
    <div class="flex items-center justify-between text-xs">
      <span class="font-medium text-zinc-300">Gain Reduction (GR)</span>
      <span class="font-mono font-semibold text-amber-400">{formatDb(reductionDb)}</span>
    </div>
    <div
      role="meter"
      aria-label="Gain reduction"
      aria-valuemin={-24}
      aria-valuemax={0}
      aria-valuenow={Math.round(reductionDb)}
      class="h-3 w-full overflow-hidden rounded-full bg-zinc-800"
    >
      <div
        class="ml-auto h-full rounded-full bg-amber-400 transition-all"
        style="width: {reductionPercent}%"
      ></div>
    </div>
  </div>

  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
    <DawKnobSlider
      label="Threshold"
      value={params.thresholdDb}
      defaultValue={DEFAULT_COMPRESSION_PARAMS.thresholdDb}
      min={-48}
      max={0}
      step={1}
      displayValue="{params.thresholdDb} dB"
      onInput={(v) => update('thresholdDb', v)}
    />
    <DawKnobSlider
      label="Ratio"
      value={params.ratio}
      defaultValue={DEFAULT_COMPRESSION_PARAMS.ratio}
      min={1}
      max={16}
      step={0.5}
      displayValue="{params.ratio.toFixed(1)}:1"
      onInput={(v) => update('ratio', v)}
    />
    <DawKnobSlider
      label="Attack"
      value={params.attackMs}
      defaultValue={DEFAULT_COMPRESSION_PARAMS.attackMs}
      min={1}
      max={100}
      step={1}
      displayValue="{params.attackMs} ms"
      onInput={(v) => update('attackMs', v)}
    />
    <DawKnobSlider
      label="Release"
      value={params.releaseMs}
      defaultValue={DEFAULT_COMPRESSION_PARAMS.releaseMs}
      min={30}
      max={500}
      step={10}
      displayValue="{params.releaseMs} ms"
      onInput={(v) => update('releaseMs', v)}
    />
    <DawKnobSlider
      label="Makeup Gain"
      value={params.makeupGainDb}
      defaultValue={DEFAULT_COMPRESSION_PARAMS.makeupGainDb}
      min={0}
      max={12}
      step={0.5}
      displayValue={formatDb(params.makeupGainDb)}
      onInput={(v) => update('makeupGainDb', v)}
    />
  </div>
</DawEffectShell>
