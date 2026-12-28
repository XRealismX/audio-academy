<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    DEFAULT_EQ_PARAMS,
    EQ_BONUS_GOAL_PROMPT,
    createEqController,
    evaluateEqBonusGoal,
    evaluateEqGoal,
    previewEqCurveDb,
    type EqParams,
  } from '../../lib/audio/effects/eq';
  import { formatDb } from '../../lib/audio/levels';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService, goalMode = 'standard', onGoalChange, onBonusGoalChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createEqController(audioService ?? sharedAudioService);

  let params = $state<EqParams>({ ...DEFAULT_EQ_PARAMS });
  let isDirty = $derived(JSON.stringify(params) !== JSON.stringify(DEFAULT_EQ_PARAMS));
  let goal = $derived(evaluateEqGoal(params));
  let bonusGoal = $derived(evaluateEqBonusGoal(params));
  let curveDb = $derived(previewEqCurveDb(params));

  let curvePath = $derived.by(() => {
    const width = 600;
    const height = 140;
    const midY = height / 2;
    return curveDb
      .map((db, idx) => {
        const x = (idx / (curveDb.length - 1)) * width;
        const y = midY - (db / 18) * (height * 0.42);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  });

  function update<K extends keyof EqParams>(key: K, value: EqParams[K]): void {
    params = { ...params, [key]: value };
    controller.setParams(params);
  }

  function resetAll(): void {
    params = { ...DEFAULT_EQ_PARAMS };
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
  prompt="Carve out low-mid mud (100–320 Hz) and lift vocal clarity (1.5–5 kHz) without creating a harsh narrow resonance."
  feedback={goal.message}
  feedbackStatus={goal.status}
  bonusPrompt={EQ_BONUS_GOAL_PROMPT}
  bonusFeedback={bonusGoal.message}
  bonusFeedbackStatus={bonusGoal.status}
>
  {#snippet visual()}
    <svg
      viewBox="0 0 600 140"
      role="img"
      aria-label="EQ frequency response curve"
      class="block h-36 w-full"
    >
      <rect width="600" height="140" fill="#09090b" rx="6" />
      <line x1="0" y1="70" x2="600" y2="70" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
      <line x1="0" y1="35" x2="600" y2="35" stroke="#18181b" stroke-width="1" />
      <line x1="0" y1="105" x2="600" y2="105" stroke="#18181b" stroke-width="1" />
      <text x="12" y="132" fill="#71717a" font-size="10" font-family="ui-monospace, monospace">20 Hz</text>
      <text x="195" y="132" fill="#71717a" font-size="10" font-family="ui-monospace, monospace">200 Hz</text>
      <text x="345" y="132" fill="#71717a" font-size="10" font-family="ui-monospace, monospace">1 kHz</text>
      <text x="530" y="132" fill="#71717a" font-size="10" font-family="ui-monospace, monospace">15 kHz</text>
      <path d={curvePath} fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
    </svg>
  {/snippet}

  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <div class="space-y-3 rounded-lg border border-zinc-800 p-3">
      <p class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Low Shelf</p>
      <DawKnobSlider
        label="Low Shelf Freq"
        value={params.lowShelfFreqHz}
        defaultValue={DEFAULT_EQ_PARAMS.lowShelfFreqHz}
        min={40}
        max={200}
        step={5}
        displayValue="{params.lowShelfFreqHz} Hz"
        onInput={(v) => update('lowShelfFreqHz', v)}
      />
      <DawKnobSlider
        label="Low Shelf Gain"
        value={params.lowShelfGainDb}
        defaultValue={DEFAULT_EQ_PARAMS.lowShelfGainDb}
        min={-12}
        max={12}
        step={0.5}
        displayValue={formatDb(params.lowShelfGainDb)}
        onInput={(v) => update('lowShelfGainDb', v)}
      />
    </div>

    <div class="space-y-3 rounded-lg border border-zinc-800 p-3">
      <p class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Low-Mid Bell</p>
      <DawKnobSlider
        label="Low-Mid Freq"
        value={params.lowMidFreqHz}
        defaultValue={DEFAULT_EQ_PARAMS.lowMidFreqHz}
        min={100}
        max={600}
        step={10}
        displayValue="{params.lowMidFreqHz} Hz"
        onInput={(v) => update('lowMidFreqHz', v)}
      />
      <DawKnobSlider
        label="Low-Mid Gain"
        value={params.lowMidGainDb}
        defaultValue={DEFAULT_EQ_PARAMS.lowMidGainDb}
        min={-12}
        max={12}
        step={0.5}
        displayValue={formatDb(params.lowMidGainDb)}
        onInput={(v) => update('lowMidGainDb', v)}
      />
      <DawKnobSlider
        label="Low-Mid Q"
        value={params.lowMidQ}
        defaultValue={DEFAULT_EQ_PARAMS.lowMidQ}
        min={0.5}
        max={6}
        step={0.1}
        displayValue={params.lowMidQ.toFixed(1)}
        onInput={(v) => update('lowMidQ', v)}
      />
    </div>

    <div class="space-y-3 rounded-lg border border-zinc-800 p-3">
      <p class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">High-Mid Bell</p>
      <DawKnobSlider
        label="High-Mid Freq"
        value={params.midFreqHz}
        defaultValue={DEFAULT_EQ_PARAMS.midFreqHz}
        min={800}
        max={6000}
        step={100}
        displayValue="{params.midFreqHz} Hz"
        onInput={(v) => update('midFreqHz', v)}
      />
      <DawKnobSlider
        label="High-Mid Gain"
        value={params.midGainDb}
        defaultValue={DEFAULT_EQ_PARAMS.midGainDb}
        min={-12}
        max={12}
        step={0.5}
        displayValue={formatDb(params.midGainDb)}
        onInput={(v) => update('midGainDb', v)}
      />
      <DawKnobSlider
        label="High-Mid Q"
        value={params.midQ}
        defaultValue={DEFAULT_EQ_PARAMS.midQ}
        min={0.5}
        max={6}
        step={0.1}
        displayValue={params.midQ.toFixed(1)}
        onInput={(v) => update('midQ', v)}
      />
    </div>

    <div class="space-y-3 rounded-lg border border-zinc-800 p-3">
      <p class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">High Shelf</p>
      <DawKnobSlider
        label="High Shelf Freq"
        value={params.highShelfFreqHz}
        defaultValue={DEFAULT_EQ_PARAMS.highShelfFreqHz}
        min={4000}
        max={14000}
        step={250}
        displayValue="{(params.highShelfFreqHz / 1000).toFixed(1)} kHz"
        onInput={(v) => update('highShelfFreqHz', v)}
      />
      <DawKnobSlider
        label="High Shelf Gain"
        value={params.highShelfGainDb}
        defaultValue={DEFAULT_EQ_PARAMS.highShelfGainDb}
        min={-12}
        max={12}
        step={0.5}
        displayValue={formatDb(params.highShelfGainDb)}
        onInput={(v) => update('highShelfGainDb', v)}
      />
    </div>
  </div>
</DawEffectShell>
