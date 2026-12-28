<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    DEFAULT_LIMITER_PARAMS,
    LIMITER_BONUS_GOAL_PROMPT,
    createLimiterController,
    evaluateLimiterBonusGoal,
    evaluateLimiterGoal,
    type LimiterParams,
  } from '../../lib/audio/effects/limiter';
  import { formatDb, MIN_DB } from '../../lib/audio/levels';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService, goalMode = 'standard', onGoalChange, onBonusGoalChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createLimiterController(audioService ?? sharedAudioService);

  let params = $state<LimiterParams>({ ...DEFAULT_LIMITER_PARAMS });
  let isDirty = $derived(JSON.stringify(params) !== JSON.stringify(DEFAULT_LIMITER_PARAMS));
  let reductionDb = $state(0);
  let peakDbfs = $state(MIN_DB);
  let goal = $derived(evaluateLimiterGoal(params));
  let bonusGoal = $derived(evaluateLimiterBonusGoal(params));
  let peakPercent = $derived(
    Math.min(100, Math.max(0, Math.round(((peakDbfs - MIN_DB) / (0 - MIN_DB)) * 100))),
  );
  let reductionPercent = $derived(Math.min(100, Math.round((Math.abs(reductionDb) / 18) * 100)));

  function update<K extends keyof LimiterParams>(key: K, value: LimiterParams[K]): void {
    params = { ...params, [key]: value };
    controller.setParams(params);
  }

  function resetAll(): void {
    params = { ...DEFAULT_LIMITER_PARAMS };
    controller.setParams(params);
  }

  function sampleMetrics(): void {
    const metrics = controller.getMetrics();
    reductionDb = metrics?.reductionDb ?? 0;
    peakDbfs = metrics?.peakDbfs ?? MIN_DB;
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
  prompt="Limit the master mini-mix to -1.0 dBFS and add gentle input drive so overall loudness rises without pumping or distortion."
  feedback={goal.message}
  feedbackStatus={goal.status}
  bonusPrompt={LIMITER_BONUS_GOAL_PROMPT}
  bonusFeedback={bonusGoal.message}
  bonusFeedbackStatus={bonusGoal.status}
  onFrame={sampleMetrics}
>
  <div class="grid gap-4 sm:grid-cols-2">
    <div class="space-y-1.5">
      <div class="flex items-center justify-between text-xs">
        <span class="font-medium text-zinc-300">Sample Peak Output</span>
        <span class="font-mono font-semibold text-zinc-100">{formatDb(peakDbfs, 'dBFS')}</span>
      </div>
      <div
        role="meter"
        aria-label="Sample peak output"
        aria-valuemin={MIN_DB}
        aria-valuemax={0}
        aria-valuenow={Math.round(peakDbfs)}
        class="h-3 w-full overflow-hidden rounded-full bg-zinc-800"
      >
        <div
          class="h-full rounded-full transition-all {peakDbfs >= params.ceilingDb ? 'bg-amber-400' : 'bg-emerald-400'}"
          style="width: {peakPercent}%"
        ></div>
      </div>
    </div>

    <div class="space-y-1.5">
      <div class="flex items-center justify-between text-xs">
        <span class="font-medium text-zinc-300">Gain Reduction (GR)</span>
        <span class="font-mono font-semibold text-amber-400">{formatDb(reductionDb)}</span>
      </div>
      <div
        role="meter"
        aria-label="Gain reduction"
        aria-valuemin={-18}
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
  </div>

  <div class="grid gap-4 sm:grid-cols-3">
    <DawKnobSlider
      label="Input Drive"
      value={params.driveDb}
      defaultValue={DEFAULT_LIMITER_PARAMS.driveDb}
      min={0}
      max={12}
      step={0.5}
      displayValue={formatDb(params.driveDb)}
      onInput={(v) => update('driveDb', v)}
    />
    <DawKnobSlider
      label="Ceiling"
      value={params.ceilingDb}
      defaultValue={DEFAULT_LIMITER_PARAMS.ceilingDb}
      min={-6}
      max={0}
      step={0.2}
      displayValue="{params.ceilingDb.toFixed(1)} dBFS"
      onInput={(v) => update('ceilingDb', v)}
    />
    <DawKnobSlider
      label="Release"
      value={params.releaseMs}
      defaultValue={DEFAULT_LIMITER_PARAMS.releaseMs}
      min={20}
      max={300}
      step={10}
      displayValue="{params.releaseMs} ms"
      onInput={(v) => update('releaseMs', v)}
    />
  </div>
</DawEffectShell>
