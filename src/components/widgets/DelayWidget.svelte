<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    DEFAULT_DELAY_PARAMS,
    DELAY_BONUS_GOAL_PROMPT,
    DELAY_DIVISIONS,
    DELAY_SOURCE_BPM,
    MAX_SAFE_FEEDBACK,
    clampDelayParams,
    computeSyncedDelayMs,
    createDelayController,
    evaluateDelayBonusGoal,
    evaluateDelayGoal,
    type DelayDivision,
    type DelayParams,
  } from '../../lib/audio/effects/delay';
  import type { WidgetProps } from '../../lib/content/schema';
  import DawEffectShell from './DawEffectShell.svelte';
  import DawKnobSlider from './DawKnobSlider.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService, goalMode = 'standard', onGoalChange, onBonusGoalChange }: Props = $props();

  // svelte-ignore state_referenced_locally
  const controller = createDelayController(audioService ?? sharedAudioService);

  let params = $state<DelayParams>({ ...DEFAULT_DELAY_PARAMS });
  let isDirty = $derived(JSON.stringify(params) !== JSON.stringify(DEFAULT_DELAY_PARAMS));
  let goal = $derived(evaluateDelayGoal(params));
  let bonusGoal = $derived(evaluateDelayBonusGoal(params));

  let echoTaps = $derived.by(() => {
    const taps: Array<{ x: number; height: number; side: 'L' | 'R' | 'C' }> = [];
    for (let i = 1; i <= 6; i++) {
      const x = 40 + (i * params.delayMs) / 4.2;
      if (x > 580) break;
      const amp = Math.pow(params.feedback, i - 1) * params.wetMix;
      const height = Math.max(4, amp * 88);
      const side = params.pingPong ? (i % 2 === 1 ? 'L' : 'R') : 'C';
      taps.push({ x, height, side });
    }
    return taps;
  });

  function apply(next: DelayParams): void {
    params = clampDelayParams(next);
    controller.setParams(params);
  }

  function selectDivision(division: DelayDivision): void {
    apply({
      ...params,
      mode: 'sync',
      division,
      delayMs: computeSyncedDelayMs(DELAY_SOURCE_BPM, division),
    });
  }
</script>

<DawEffectShell
  {title}
  {description}
  {controller}
  {isDirty}
  onReset={() => apply({ ...DEFAULT_DELAY_PARAMS })}
  {goalMode}
  {onGoalChange}
  {onBonusGoalChange}
  prompt="Lock a rhythmic 1/8 note delay to the 120 BPM groove (250 ms) with musical feedback below the runaway zone."
  feedback={goal.message}
  feedbackStatus={goal.status}
  bonusPrompt={DELAY_BONUS_GOAL_PROMPT}
  bonusFeedback={bonusGoal.message}
  bonusFeedbackStatus={bonusGoal.status}
>
  {#snippet visual()}
    <svg
      viewBox="0 0 600 132"
      role="img"
      aria-label="Delay echo taps over time"
      class="block h-32 w-full"
    >
      <rect width="600" height="132" fill="#09090b" rx="6" />
      <line x1="24" y1="112" x2="576" y2="112" stroke="#27272a" stroke-width="1" />
      <line x1="40" y1="22" x2="40" y2="112" stroke="#34d399" stroke-width="4" stroke-linecap="round" />
      {#each echoTaps as tap, idx (idx)}
        <line
          x1={tap.x}
          y1="112"
          x2={tap.x}
          y2={112 - tap.height}
          stroke={tap.side === 'L' ? '#60a5fa' : tap.side === 'R' ? '#f472b6' : '#fbbf24'}
          stroke-width="3"
          stroke-linecap="round"
        />
      {/each}
      <text x="24" y="16" fill="#a1a1aa" font-size="10" font-family="ui-monospace, monospace">
        {DELAY_SOURCE_BPM} BPM · Delay {params.delayMs} ms · Feedback {Math.round(params.feedback * 100)}%
        {params.feedback >= 0.75 ? ' (High!)' : ''}
      </text>
    </svg>
  {/snippet}

  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="flex flex-wrap gap-2" role="group" aria-label="Tempo sync divisions">
      {#each DELAY_DIVISIONS as div (div.id)}
        <button
          type="button"
          onclick={() => selectDivision(div.id)}
          aria-pressed={params.mode === 'sync' && params.division === div.id}
          class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {params.mode ===
            'sync' && params.division === div.id
            ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
            : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'}"
        >
          {div.label}
        </button>
      {/each}
    </div>

    <button
      type="button"
      onclick={() => apply({ ...params, pingPong: !params.pingPong })}
      aria-pressed={params.pingPong}
      class="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {params.pingPong
        ? 'border-blue-400/70 bg-blue-400/15 text-blue-200'
        : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500'}"
    >
      Ping-Pong: {params.pingPong ? 'On' : 'Off'}
    </button>
  </div>

  <div class="grid gap-4 sm:grid-cols-3">
    <DawKnobSlider
      label="Delay Time"
      value={params.delayMs}
      defaultValue={DEFAULT_DELAY_PARAMS.delayMs}
      min={40}
      max={750}
      step={5}
      displayValue="{params.delayMs} ms"
      onInput={(v) => apply({ ...params, mode: 'manual', delayMs: v })}
    />
    <DawKnobSlider
      label="Feedback"
      value={Math.round(params.feedback * 100)}
      defaultValue={Math.round(DEFAULT_DELAY_PARAMS.feedback * 100)}
      min={0}
      max={Math.round(MAX_SAFE_FEEDBACK * 100)}
      step={1}
      displayValue="{Math.round(params.feedback * 100)}%"
      maxLabel="75%+ warn"
      onInput={(v) => apply({ ...params, feedback: v / 100 })}
    />
    <DawKnobSlider
      label="Wet/Dry Mix"
      value={Math.round(params.wetMix * 100)}
      defaultValue={Math.round(DEFAULT_DELAY_PARAMS.wetMix * 100)}
      min={0}
      max={100}
      step={5}
      displayValue="{Math.round(params.wetMix * 100)}%"
      onInput={(v) => apply({ ...params, wetMix: v / 100 })}
    />
  </div>
</DawEffectShell>
