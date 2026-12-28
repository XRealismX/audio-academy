<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    CHORUS_BONUS_GOAL_PROMPT,
    DEFAULT_CHORUS_PARAMS,
    createChorusController,
    evaluateChorusBonusGoal,
    evaluateChorusGoal,
    type ChorusParams,
  } from '../../lib/audio/effects/chorus';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService, goalMode = 'standard', onGoalChange, onBonusGoalChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createChorusController(audioService ?? sharedAudioService);

  let params = $state<ChorusParams>({ ...DEFAULT_CHORUS_PARAMS });
  let isDirty = $derived(JSON.stringify(params) !== JSON.stringify(DEFAULT_CHORUS_PARAMS));
  let goal = $derived(evaluateChorusGoal(params));
  let bonusGoal = $derived(evaluateChorusBonusGoal(params));
  function buildLfoPath(rateHz: number, depthMs: number, phaseOffset: number): string {
    const pts: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const x = 30 + t * 540;
      const y = 66 - Math.sin(t * Math.PI * 2 * Math.max(0.5, rateHz) + phaseOffset) * (depthMs * 4.5);
      pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }

  let lfoPathL = $derived(buildLfoPath(params.rateHz, params.depthMs, 0));
  let lfoPathR = $derived(buildLfoPath(params.rateHz, params.depthMs, 1.4));

  function update<K extends keyof ChorusParams>(key: K, value: ChorusParams[K]): void {
    params = { ...params, [key]: value };
    controller.setParams(params);
  }

  function resetAll(): void {
    params = { ...DEFAULT_CHORUS_PARAMS };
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
  prompt="Widen the mono electric guitar smoothly without crossing into obvious wobbly pitch detuning."
  feedback={goal.message}
  feedbackStatus={goal.status}
  bonusPrompt={CHORUS_BONUS_GOAL_PROMPT}
  bonusFeedback={bonusGoal.message}
  bonusFeedbackStatus={bonusGoal.status}
>
  {#snippet visual()}
    <svg
      viewBox="0 0 600 132"
      role="img"
      aria-label="Stereo chorus LFO voice modulation"
      class="block h-32 w-full"
    >
      <rect width="600" height="132" fill="#09090b" rx="6" />
      <line x1="30" y1="66" x2="570" y2="66" stroke="#27272a" stroke-width="1" stroke-dasharray="4 4" />
      <path d={lfoPathL} fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" />
      <path d={lfoPathR} fill="none" stroke="#f472b6" stroke-width="2" stroke-linecap="round" />
      <text x="16" y="18" fill="#a1a1aa" font-size="10" font-family="ui-monospace, monospace">
        L/R Modulated Delay · Base {params.delayMs} ms · Depth {params.depthMs.toFixed(1)} ms
      </text>
    </svg>
  {/snippet}

  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <DawKnobSlider
      label="Rate"
      value={params.rateHz}
      defaultValue={DEFAULT_CHORUS_PARAMS.rateHz}
      min={0.1}
      max={4.5}
      step={0.1}
      displayValue="{params.rateHz.toFixed(1)} Hz"
      onInput={(v) => update('rateHz', v)}
    />
    <DawKnobSlider
      label="Depth"
      value={params.depthMs}
      defaultValue={DEFAULT_CHORUS_PARAMS.depthMs}
      min={0}
      max={10}
      step={0.5}
      displayValue="{params.depthMs.toFixed(1)} ms"
      onInput={(v) => update('depthMs', v)}
    />
    <DawKnobSlider
      label="Base Delay"
      value={params.delayMs}
      defaultValue={DEFAULT_CHORUS_PARAMS.delayMs}
      min={15}
      max={35}
      step={1}
      displayValue="{params.delayMs} ms"
      onInput={(v) => update('delayMs', v)}
    />
    <DawKnobSlider
      label="Wet/Dry Mix"
      value={Math.round(params.wetMix * 100)}
      defaultValue={Math.round(DEFAULT_CHORUS_PARAMS.wetMix * 100)}
      min={0}
      max={100}
      step={5}
      displayValue="{Math.round(params.wetMix * 100)}%"
      onInput={(v) => update('wetMix', v / 100)}
    />
  </div>
</DawEffectShell>
