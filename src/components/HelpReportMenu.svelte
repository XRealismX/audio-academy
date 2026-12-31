<script lang="ts">
  import { tick } from 'svelte';
  import {
    buildIssueReportUrl,
    ISSUE_REPORT_OPTIONS,
    openExternalUrl,
    type IssueReportKind,
  } from '../lib/issueReport';
  import AudioCreditsModal from './AudioCreditsModal.svelte';

  interface Props {
    readonly version: string;
    readonly onOpenUrl?: (url: string) => Promise<void> | void;
  }

  let { version, onOpenUrl = openExternalUrl }: Props = $props();
  let open = $state(false);
  let creditsOpen = $state(false);
  let containerEl: HTMLDivElement | null = null;
  let triggerEl: HTMLButtonElement | null = null;
  let menuEl = $state<HTMLDivElement | null>(null);

  function getMenuItems(): HTMLButtonElement[] {
    if (!menuEl) {
      return [];
    }
    return [...menuEl.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
  }

  async function toggleMenu(): Promise<void> {
    if (open) {
      closeMenu(false);
      return;
    }
    open = true;
    await tick();
    getMenuItems()[0]?.focus();
  }

  function closeMenu(restoreFocus = false): void {
    open = false;
    if (restoreFocus) {
      triggerEl?.focus();
    }
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (!open) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
      return;
    }
    const items = getMenuItems();
    if (items.length === 0) {
      return;
    }
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  function handleWindowPointerDown(event: PointerEvent): void {
    if (
      open &&
      containerEl &&
      event.target instanceof Node &&
      !containerEl.contains(event.target)
    ) {
      closeMenu(false);
    }
  }

  function handleFocusOut(event: FocusEvent): void {
    if (!open || !containerEl) {
      return;
    }
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node && !containerEl.contains(nextTarget)) {
      closeMenu(false);
    }
  }

  async function selectOption(kind: IssueReportKind): Promise<void> {
    const url = buildIssueReportUrl(kind, { version });
    closeMenu(true);
    try {
      await onOpenUrl(url);
    } catch (err) {
      console.error('Failed to open issue report URL', err);
    }
  }

  function openCredits(): void {
    closeMenu(false);
    creditsOpen = true;
  }

  function closeCredits(): void {
    creditsOpen = false;
    triggerEl?.focus();
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} onpointerdown={handleWindowPointerDown} />

<div bind:this={containerEl} onfocusout={handleFocusOut} class="relative">
  <button
    bind:this={triggerEl}
    type="button"
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={toggleMenu}
    class="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/60 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
  >
    <span>Help / Report</span>
    <span aria-hidden="true" class="text-[10px] text-zinc-500">↗</span>
  </button>

  {#if open}
    <div
      bind:this={menuEl}
      role="menu"
      aria-label="Report an issue or request a feature"
      class="absolute bottom-full left-0 z-20 mb-2 w-full rounded-lg border border-zinc-700 bg-zinc-900 p-1 shadow-xl"
    >
      {#each ISSUE_REPORT_OPTIONS as option (option.kind)}
        <button
          type="button"
          role="menuitem"
          onclick={() => selectOption(option.kind)}
          class="flex w-full items-center rounded-md px-2.5 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-amber-400"
        >
          {option.label}
        </button>
      {/each}
      <div class="my-1 border-t border-zinc-800" role="separator"></div>
      <button
        type="button"
        role="menuitem"
        onclick={openCredits}
        class="flex w-full items-center rounded-md px-2.5 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-amber-400"
      >
        Audio Credits
      </button>
    </div>
  {/if}
</div>

{#if creditsOpen}
  <AudioCreditsModal onClose={closeCredits} {onOpenUrl} />
{/if}
