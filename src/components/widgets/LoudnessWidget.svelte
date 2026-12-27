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

  function handleAmplitudeInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    controller.setAmplitude(Number(input.value) / 100);
    amplitude = controller.getAmplitude();
  }
</script>

<AudioWidgetShell {title} {description} {controller}>
  <div class="space-y-2">
    <div class="flex items-center justify-between text-xs">
      <label for={amplitudeInputId} class="font-medium text-zinc-300">Amplitude</label>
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
      oninput={handleAmplitudeInput}
      class="w-full cursor-pointer accent-amber-400"
    />

    <div class="flex justify-between font-mono text-[11px] text-zinc-500">
      <span>0% (silent)</span>
      <span>100% (max output level)</span>
    </div>
  </div>
</AudioWidgetShell>
