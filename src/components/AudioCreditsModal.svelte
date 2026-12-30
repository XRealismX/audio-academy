<script lang="ts">
  import { onMount } from 'svelte';
  import { AUDIO_CREDITS, type AudioLicenseKind } from '../lib/audio/audioCredits';
  import { openExternalUrl } from '../lib/issueReport';

  interface Props {
    readonly onClose: () => void;
    readonly onOpenUrl?: (url: string) => Promise<void> | void;
  }

  let { onClose, onOpenUrl = openExternalUrl }: Props = $props();

  const headingId = $props.id();
  let dialogEl: HTMLDivElement | null = null;
  let closeButtonEl: HTMLButtonElement | null = null;

  const LICENSE_BADGE_CLASSES: Record<AudioLicenseKind, string> = {
    'CC0 1.0 Universal': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    'Public Domain': 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    'CC-BY 4.0': 'border-amber-400/40 bg-amber-400/10 text-amber-200',
  };

  function getFocusableElements(): HTMLElement[] {
    if (!dialogEl) return [];
    return [
      ...dialogEl.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    ];
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === 'Tab') {
      const focusable = getFocusableElements();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first || !dialogEl?.contains(document.activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialogEl?.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  function handleBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  async function handleOpenUrl(url: string): Promise<void> {
    try {
      await onOpenUrl(url);
    } catch (err) {
      console.error('Failed to open audio credit URL', err);
    }
  }

  onMount(() => {
    closeButtonEl?.focus();
  });
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div
  role="presentation"
  class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
  onclick={handleBackdropClick}
>
  <div
    bind:this={dialogEl}
    role="dialog"
    aria-modal="true"
    aria-labelledby={headingId}
    class="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 shadow-2xl"
  >
    <header class="flex items-start justify-between gap-4 border-b border-zinc-800 px-6 py-4">
      <div class="space-y-1">
        <h2 id={headingId} class="text-base font-semibold text-zinc-100">Audio Credits</h2>
        <p class="text-xs leading-relaxed text-zinc-400">
          Bundled real-world Audio Sources used across interactive Widgets, licensed under CC0 1.0
          Universal, Public Domain, or CC-BY 4.0.
        </p>
      </div>
      <button
        bind:this={closeButtonEl}
        type="button"
        onclick={onClose}
        aria-label="Close Audio Credits"
        class="rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        Close
      </button>
    </header>

    <div class="overflow-y-auto px-6 py-4">
      <ul class="space-y-3">
        {#each AUDIO_CREDITS as entry (entry.id)}
          <li class="space-y-1.5 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm font-medium text-zinc-100">{entry.label}</span>
                <span class="text-[11px] text-zinc-500">{entry.defaultWidget}</span>
              </div>
              {#if entry.licenseUrl}
                <button
                  type="button"
                  onclick={() => handleOpenUrl(entry.licenseUrl)}
                  aria-label="View {entry.license} license deed for {entry.label}"
                  class="rounded-full border px-2 py-0.5 text-[10px] font-medium transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 {LICENSE_BADGE_CLASSES[
                    entry.license
                  ]}"
                >
                  {entry.license} ↗
                </button>
              {:else}
                <span
                  class="rounded-full border px-2 py-0.5 text-[10px] font-medium {LICENSE_BADGE_CLASSES[
                    entry.license
                  ]}"
                >
                  {entry.license}
                </span>
              {/if}
            </div>

            <p class="text-xs text-zinc-300">By {entry.author}</p>

            {#if entry.attribution}
              <p class="rounded border border-zinc-800/80 bg-zinc-900/70 px-2.5 py-1.5 text-[11px] text-zinc-300">
                Attribution: {entry.attribution}
              </p>
            {/if}

            <div class="flex flex-col gap-1 pt-0.5">
              {#each entry.sourceUrls as url, idx (url)}
                <button
                  type="button"
                  onclick={() => handleOpenUrl(url)}
                  aria-label="View source {entry.sourceUrls.length > 1 ? `${idx + 1} ` : ''}for {entry.label}: {url}"
                  class="inline-flex max-w-full items-center gap-1 text-left text-[11px] font-medium text-amber-400 transition-colors hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  <span class="truncate">{url}</span>
                  <span aria-hidden="true" class="shrink-0">↗</span>
                </button>
              {/each}
            </div>
          </li>
        {/each}
      </ul>
    </div>
  </div>
</div>
