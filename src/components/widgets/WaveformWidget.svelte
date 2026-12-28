<script lang="ts">
  import { sharedAudioService, type AudioService } from '../../lib/audio/audioContext';
  import { createOscillatorController, DEFAULT_WAVEFORM } from '../../lib/audio/oscillator';
  import type { WidgetProps } from '../../lib/content/schema';
  import AudioWidgetShell from './AudioWidgetShell.svelte';

  interface Props extends WidgetProps {
    readonly audioService?: AudioService;
  }

  interface WaveformOption {
    readonly type: OscillatorType;
    readonly label: string;
    readonly hint: string;
  }

  const WAVEFORMS: readonly WaveformOption[] = [
    { type: 'sine', label: 'Sine', hint: 'Pure fundamental, no overtones' },
    { type: 'triangle', label: 'Triangle', hint: 'Soft odd harmonics' },
    { type: 'square', label: 'Square', hint: 'Hollow, strong odd harmonics' },
    { type: 'sawtooth', label: 'Sawtooth', hint: 'Bright, all harmonics' },
  ];

  let { title, description, audioService }: Props = $props();

  // Captured once for the Widget's lifetime; falls back to the shared Web Audio service.
  // svelte-ignore state_referenced_locally
  const controller = createOscillatorController(audioService ?? sharedAudioService, {
    frequencyHz: 220,
    waveform: DEFAULT_WAVEFORM,
  });
  let waveform = $state<OscillatorType>(DEFAULT_WAVEFORM);
  let isDirty = $derived(waveform !== DEFAULT_WAVEFORM);

  function selectWaveform(next: OscillatorType): void {
    waveform = next;
    controller.setWaveform(next);
  }
</script>

<AudioWidgetShell
  {title}
  {description}
  {controller}
  {isDirty}
  onReset={() => selectWaveform(DEFAULT_WAVEFORM)}
>
  <div class="space-y-3">
    <div class="flex gap-1.5" role="group" aria-label="Before and after waveform">
      <button
        type="button"
        onclick={() => selectWaveform('sine')}
        aria-pressed={waveform === 'sine'}
        class="rounded border px-2 py-0.5 text-[11px] font-medium {waveform === 'sine'
          ? 'border-zinc-500 bg-zinc-700 text-zinc-100'
          : 'border-zinc-700 text-zinc-400 hover:text-zinc-200'}"
      >
        Before (Sine)
      </button>
      <button
        type="button"
        onclick={() => selectWaveform('sawtooth')}
        aria-pressed={waveform === 'sawtooth'}
        class="rounded border px-2 py-0.5 text-[11px] font-medium {waveform === 'sawtooth'
          ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
          : 'border-zinc-700 text-zinc-400 hover:text-zinc-200'}"
      >
        After (Sawtooth)
      </button>
    </div>
    <div class="grid gap-2 sm:grid-cols-4" role="group" aria-label="Waveform shape">
    {#each WAVEFORMS as option (option.type)}
      <button
        type="button"
        onclick={() => selectWaveform(option.type)}
        aria-pressed={waveform === option.type}
        class="rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {waveform === option.type
          ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
          : 'border-zinc-700 bg-zinc-950/60 text-zinc-300 hover:border-zinc-500 hover:bg-zinc-800/70'}"
      >
        <div class="text-sm font-medium">{option.label}</div>
        <div class="mt-0.5 text-[11px] text-zinc-400">{option.hint}</div>
      </button>
    {/each}
    </div>
  </div>
</AudioWidgetShell>
