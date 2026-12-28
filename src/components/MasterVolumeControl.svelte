<script lang="ts">
  import { audioSettingsStore, type AudioSettingsStore } from '../lib/audio/settings.svelte';

  interface Props {
    readonly store?: AudioSettingsStore;
  }

  let { store = audioSettingsStore }: Props = $props();
  let volumePercent = $derived(Math.round(store.volume * 100));

  function handleSliderInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    void store.setVolume(Number(input.value) / 100);
  }

  function handleToggleMute(): void {
    void store.toggleMute();
  }
</script>

<div class="space-y-1.5 px-1">
  <div class="flex items-center justify-between gap-2">
    <span class="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Volume</span>
    <div class="flex items-center gap-2">
      <span class="font-mono text-[11px] text-zinc-400">
        {store.muted ? 'Muted' : `${volumePercent}%`}
      </span>
      <button
        type="button"
        aria-label="Mute master audio"
        aria-pressed={store.muted}
        onclick={handleToggleMute}
        class="rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {store.muted
          ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
          : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500 hover:text-zinc-100'}"
      >
        {store.muted ? 'Unmute' : 'Mute'}
      </button>
    </div>
  </div>
  <input
    type="range"
    min="0"
    max="100"
    step="1"
    value={volumePercent}
    aria-label="Master volume"
    oninput={handleSliderInput}
    class="h-1.5 w-full cursor-pointer accent-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
  />
</div>
