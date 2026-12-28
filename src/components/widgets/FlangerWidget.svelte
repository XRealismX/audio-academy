<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    DEFAULT_FLANGER_PARAMS,
    FLANGER_BONUS_GOAL_PROMPT,
    MAX_FLANGER_FEEDBACK,
    clampFlangerParams,
    createFlangerController,
    evaluateFlangerBonusGoal,
    evaluateFlangerGoal,
    type FlangerParams,
  } from '../../lib/audio/effects/flanger';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService, goalMode = 'standard', onGoalChange, onBonusGoalChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createFlangerController(audioService ?? sharedAudioService);

  let params = $state<FlangerParams>({ ...DEFAULT_FLANGER_PARAMS });
  let isDirty = $derived(JSON.stringify(params) !== JSON.stringify(DEFAULT_FLANGER_PARAMS));
  let goal = $derived(evaluateFlangerGoal(params));
  let bonusGoal = $derived(evaluateFlangerBonusGoal(params));
  let combPath = $derived.by(() => {
    const pts: string[] = [];
    const resonance = 10 + params.feedback * 34;
    const notches = 3 + Math.round(params.depthMs);
    for (let i = 0; i <= 72; i++) {
      const t = i / 72;
      const x = 24 + t * 552;
      const wave = Math.abs(Math.sin(t * Math.PI * notches));
      const y = 108 - wave * resonance * 1.9;
      pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  });

  function apply(next: FlangerParams): void {
    params = clampFlangerParams(next);
    controller.setParams(params);
  }
</script>

<DawEffectShell
  {title}
  {description}
  {controller}
  {isDirty}
  onReset={() => apply({ ...DEFAULT_FLANGER_PARAMS })}
  {goalMode}
  {onGoalChange}
  {onBonusGoalChange}
  prompt="Create a musical jet-plane whoosh sweep across the drum fill without pushing feedback into harsh metallic ringing."
  feedback={goal.message}
  feedbackStatus={goal.status}
  bonusPrompt={FLANGER_BONUS_GOAL_PROMPT}
  bonusFeedback={bonusGoal.message}
  bonusFeedbackStatus={bonusGoal.status}
>
  {#snippet visual()}
    <svg
      viewBox="0 0 600 132"
      role="img"
      aria-label="Flanger comb-filtering sweep spectrum"
      class="block h-32 w-full"
    >
      <rect width="600" height="132" fill="#09090b" rx="6" />
      <line x1="24" y1="108" x2="576" y2="108" stroke="#27272a" stroke-width="1" />
      <path d={combPath} fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
      <text x="16" y="18" fill="#a1a1aa" font-size="10" font-family="ui-monospace, monospace">
        Short delay 0.5–10 ms · Feedback {Math.round(params.feedback * 100)}%
        {params.feedback >= 0.72 ? ' (Ringing!)' : ''}
      </text>
    </svg>
  {/snippet}

  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <DawKnobSlider
      label="Rate"
      value={params.rateHz}
      defaultValue={DEFAULT_FLANGER_PARAMS.rateHz}
      min={0.1}
      max={2.0}
      step={0.05}
      displayValue="{params.rateHz.toFixed(2)} Hz"
      onInput={(v) => apply({ ...params, rateHz: v })}
    />
    <DawKnobSlider
      label="Depth"
      value={params.depthMs}
      defaultValue={DEFAULT_FLANGER_PARAMS.depthMs}
      min={0.2}
      max={4.8}
      step={0.1}
      displayValue="{params.depthMs.toFixed(1)} ms"
      onInput={(v) => apply({ ...params, depthMs: v })}
    />
    <DawKnobSlider
      label="Feedback"
      value={Math.round(params.feedback * 100)}
      defaultValue={Math.round(DEFAULT_FLANGER_PARAMS.feedback * 100)}
      min={0}
      max={Math.round(MAX_FLANGER_FEEDBACK * 100)}
      step={1}
      displayValue="{Math.round(params.feedback * 100)}%"
      maxLabel="72%+ warn"
      onInput={(v) => apply({ ...params, feedback: v / 100 })}
    />
    <DawKnobSlider
      label="Wet/Dry Mix"
      value={Math.round(params.wetMix * 100)}
      defaultValue={Math.round(DEFAULT_FLANGER_PARAMS.wetMix * 100)}
      min={0}
      max={100}
      step={5}
      displayValue="{Math.round(params.wetMix * 100)}%"
      onInput={(v) => apply({ ...params, wetMix: v / 100 })}
    />
  </div>
</DawEffectShell>
