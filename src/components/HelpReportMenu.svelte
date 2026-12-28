<script lang="ts">
  import {
    buildIssueReportUrl,
    ISSUE_REPORT_OPTIONS,
    openExternalUrl,
    type IssueReportKind,
  } from '../lib/issueReport';

  interface Props {
    readonly version: string;
    readonly onOpenUrl?: (url: string) => Promise<void> | void;
  }

  let { version, onOpenUrl = openExternalUrl }: Props = $props();
  let open = $state(false);
  let containerEl = $state<HTMLDivElement | null>(null);
  let triggerEl = $state<HTMLButtonElement | null>(null);

  function closeMenu(restoreFocus = false): void {
    open = false;
    if (restoreFocus) {
      triggerEl?.focus();
    }
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (open && event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    }
  }

  function handleWindowPointerDown(event: PointerEvent): void {
    if (open && containerEl && !containerEl.contains(event.target as Node)) {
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
</script>

<svelte:window onkeydown={handleWindowKeydown} onpointerdown={handleWindowPointerDown} />

<div bind:this={containerEl} class="relative">
  {#if open}
    <div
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
    </div>
  {/if}

  <button
    bind:this={triggerEl}
    type="button"
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={() => (open = !open)}
    class="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/60 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
  >
    <span>Help / Report</span>
    <span aria-hidden="true" class="text-[10px] text-zinc-500">↗</span>
  </button>
</div>
