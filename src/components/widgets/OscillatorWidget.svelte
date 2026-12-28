<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import {
    createOscillatorController,
    DEFAULT_FREQUENCY_HZ,
    MAX_FREQUENCY_HZ,
    MIN_FREQUENCY_HZ,
  } from '../../lib/audio/oscillator';
  import type { WidgetProps } from '../../lib/content/schema';
  import AudioWidgetShell from './AudioWidgetShell.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  let { title, description, audioService }: Props = $props();
  const frequencyInputId = $props.id();

  // Captured once for the Widget's lifetime; falls back to the shared Web Audio service.
  // svelte-ignore state_referenced_locally
  const controller = createOscillatorController(audioService ?? sharedAudioService);
  let frequencyHz = $state(DEFAULT_FREQUENCY_HZ);
  let isDirty = $derived(frequencyHz !== DEFAULT_FREQUENCY_HZ);

  function setFrequency(nextHz: number): void {
    controller.setFrequency(nextHz);
    frequencyHz = controller.getFrequency();
  }

  function handleFrequencyInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    setFrequency(Number(input.value));
  }
</script>

<AudioWidgetShell
  {title}
  {description}
  {controller}
  {isDirty}
  onReset={() => setFrequency(DEFAULT_FREQUENCY_HZ)}
>
  <div class="space-y-2">
    <div class="flex items-center justify-between text-xs">
      <label for={frequencyInputId} class="inline-flex items-center gap-1.5 font-medium text-zinc-300">
        <span>Frequency</span>
        {#if isDirty}
          <span data-modified="true" class="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true"></span>
        {/if}
      </label>
      <output for={frequencyInputId} class="font-mono text-sm font-semibold text-amber-400">
        {frequencyHz} Hz
      </output>
    </div>

    <input
      id={frequencyInputId}
      type="range"
      min={MIN_FREQUENCY_HZ}
      max={MAX_FREQUENCY_HZ}
      step="1"
      value={frequencyHz}
      title="Double-click to reset to default"
      oninput={handleFrequencyInput}
      ondblclick={() => setFrequency(DEFAULT_FREQUENCY_HZ)}
      class="w-full cursor-pointer accent-amber-400"
    />

    <div class="flex justify-between font-mono text-[11px] text-zinc-500">
      <span>{MIN_FREQUENCY_HZ} Hz</span>
      <span>{MAX_FREQUENCY_HZ} Hz</span>
    </div>
  </div>
</AudioWidgetShell>
