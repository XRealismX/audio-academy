<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import { createOscillatorController } from '../../lib/audio/oscillator';
  import type { WidgetProps } from '../../lib/content/schema';
  import AudioWidgetShell from './AudioWidgetShell.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  const INITIAL_AMPLITUDE = 0.6;

  let { title, description, audioService }: Props = $props();
  const amplitudeInputId = $props.id();

  // Captured once for the Widget's lifetime; falls back to the shared Web Audio service.
  // svelte-ignore state_referenced_locally
  const controller = createOscillatorController(audioService ?? sharedAudioService, {
    frequencyHz: 440,
    amplitude: INITIAL_AMPLITUDE,
  });
  let amplitude = $state(INITIAL_AMPLITUDE);
  let amplitudePercent = $derived(Math.round(amplitude * 100));
  let isDirty = $derived(Math.abs(amplitude - INITIAL_AMPLITUDE) > 1e-6);

  function setAmplitude(next: number): void {
    controller.setAmplitude(next);
    amplitude = controller.getAmplitude();
  }

  function handleAmplitudeInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    setAmplitude(Number(input.value) / 100);
  }
</script>

<AudioWidgetShell
  {title}
  {description}
  {controller}
  {isDirty}
  onReset={() => setAmplitude(INITIAL_AMPLITUDE)}
>
  <div class="space-y-2">
    <div class="flex items-center justify-between text-xs">
      <label for={amplitudeInputId} class="inline-flex items-center gap-1.5 font-medium text-zinc-300">
        <span>Amplitude</span>
        {#if isDirty}
          <span data-modified="true" class="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true"></span>
        {/if}
      </label>
      <output for={amplitudeInputId} class="font-mono text-sm font-semibold text-amber-400">
        {amplitudePercent}% ({amplitude.toFixed(2)})
      </output>
    </div>

    <input
      id={amplitudeInputId}
      type="range"
      min="0"
      max="100"
      step="1"
      value={amplitudePercent}
      title="Double-click to reset to default"
      oninput={handleAmplitudeInput}
      ondblclick={() => setAmplitude(INITIAL_AMPLITUDE)}
      class="w-full cursor-pointer accent-amber-400"
    />

    <div class="flex justify-between font-mono text-[11px] text-zinc-500">
      <span>0% (silent)</span>
      <span>100% (max output level)</span>
    </div>
  </div>
</AudioWidgetShell>
