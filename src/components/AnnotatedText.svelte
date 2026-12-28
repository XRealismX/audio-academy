<script lang="ts">
  import { AUDIO_TERMS } from '../content/terminology';
  import {
    getLessonAnnotationContext,
    type ActiveTooltipState,
  } from '../lib/content/lessonContext';
  import { tokenizeTerminology, type AudioTermDefinition } from '../lib/content/terminology';

  interface Props {
    readonly text: string;
    readonly terms?: readonly AudioTermDefinition[];
    readonly currentLessonId?: string;
    readonly onSelectLesson?: (lessonId: string) => void;
  }

  let { text, terms = AUDIO_TERMS, currentLessonId, onSelectLesson }: Props = $props();
  const uid = $props.id();
  const annotationContext = getLessonAnnotationContext();

  let activeLessonId = $derived(currentLessonId ?? annotationContext?.getCurrentLessonId());
  let selectLesson = $derived(onSelectLesson ?? annotationContext?.getOnSelectLesson());
  let segments = $derived(tokenizeTerminology(text, terms));

  let localTooltip = $state.raw<{
    readonly text: string;
    readonly lessonId: string | undefined;
    readonly terms: readonly AudioTermDefinition[];
    readonly tooltip: ActiveTooltipState;
  } | null>(null);

  let activeTooltip = $derived.by((): ActiveTooltipState | null => {
    if (annotationContext) {
      return annotationContext.getActiveTooltip();
    }
    if (
      localTooltip &&
      localTooltip.text === text &&
      localTooltip.lessonId === activeLessonId &&
      localTooltip.terms === terms
    ) {
      return localTooltip.tooltip;
    }
    return null;
  });

  function setTooltip(tooltip: ActiveTooltipState | null): void {
    if (annotationContext) {
      annotationContext.setActiveTooltip(tooltip);
    } else {
      localTooltip = tooltip ? { text, lessonId: activeLessonId, terms, tooltip } : null;
    }
  }

  function termKey(index: number): string {
    return `${uid}-term-${index}`;
  }

  function isOpen(index: number): boolean {
    return activeTooltip?.key === termKey(index);
  }

  const wrapperElements = new Map<number, HTMLSpanElement>();
  const triggerElements = new Map<number, HTMLButtonElement>();
  let suppressFocusOpenIndex: number | null = null;

  function trackElement<T extends HTMLElement>(map: Map<number, T>, index: number) {
    return (node: T) => {
      map.set(index, node);
      return () => {
        map.delete(index);
      };
    };
  }

  function openIndexFromActive(): number | null {
    if (!activeTooltip) {
      return null;
    }
    const prefix = `${uid}-term-`;
    if (!activeTooltip.key.startsWith(prefix)) {
      return null;
    }
    const parsed = Number(activeTooltip.key.slice(prefix.length));
    return Number.isInteger(parsed) ? parsed : null;
  }

  let hasOpenPopover = $derived(openIndexFromActive() !== null);

  $effect(() => {
    if (!hasOpenPopover) {
      return;
    }

    const handleKeydown = (event: KeyboardEvent) => {
      const openIdx = openIndexFromActive();
      if (event.key !== 'Escape' || openIdx === null) {
        return;
      }
      event.preventDefault();
      const wrapper = wrapperElements.get(openIdx);
      const triggerToRestore = triggerElements.get(openIdx);
      const shouldRestoreFocus = Boolean(wrapper && wrapper.contains(document.activeElement));
      setTooltip(null);
      if (shouldRestoreFocus && triggerToRestore) {
        suppressFocusOpenIndex = openIdx;
        triggerToRestore.focus();
        suppressFocusOpenIndex = null;
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const openIdx = openIndexFromActive();
      if (openIdx === null) {
        return;
      }
      const wrapper = wrapperElements.get(openIdx);
      if (wrapper && event.target instanceof Node && wrapper.contains(event.target)) {
        return;
      }
      setTooltip(null);
    };

    window.addEventListener('keydown', handleKeydown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeydown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  });

  function openTerm(index: number): void {
    const key = termKey(index);
    const keepPinned = activeTooltip?.key === key ? activeTooltip.pinned : false;
    setTooltip({ key, pinned: keepPinned });
  }

  function handleFocus(index: number): void {
    if (suppressFocusOpenIndex === index) {
      suppressFocusOpenIndex = null;
      return;
    }
    openTerm(index);
  }

  function handleMouseLeave(index: number): void {
    if (activeTooltip?.key !== termKey(index) || activeTooltip.pinned) {
      return;
    }
    const wrapper = wrapperElements.get(index);
    if (wrapper && wrapper.contains(document.activeElement)) {
      return;
    }
    setTooltip(null);
  }

  function handleFocusOut(index: number, event: FocusEvent): void {
    if (activeTooltip?.key !== termKey(index)) {
      return;
    }
    const wrapper = wrapperElements.get(index);
    if (wrapper && event.relatedTarget instanceof Node && wrapper.contains(event.relatedTarget)) {
      return;
    }
    setTooltip(null);
  }

  function handleToggleClick(index: number): void {
    const key = termKey(index);
    if (activeTooltip?.key === key && activeTooltip.pinned) {
      setTooltip(null);
    } else {
      setTooltip({ key, pinned: true });
    }
  }

  function handleGoToLesson(lessonId: string): void {
    setTooltip(null);
    selectLesson?.(lessonId);
  }
</script>

{#each segments as segment, index (index)}
  {#if segment.kind === 'text'}
    {segment.text}
  {:else}
    <span
      {@attach trackElement(wrapperElements, index)}
      class="relative inline-block"
      role="presentation"
      onmouseenter={() => openTerm(index)}
      onmouseleave={() => handleMouseLeave(index)}
      onfocusout={(event) => handleFocusOut(index, event)}
    >
      <button
        {@attach trackElement(triggerElements, index)}
        type="button"
        aria-expanded={isOpen(index)}
        aria-controls={isOpen(index) ? termKey(index) : undefined}
        onfocus={() => handleFocus(index)}
        onclick={() => handleToggleClick(index)}
        class="cursor-pointer rounded-sm text-sky-300 underline decoration-sky-400/70 decoration-dotted underline-offset-4 transition-colors hover:text-sky-200 hover:decoration-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
      >
        {segment.text}
      </button>

      {#if isOpen(index)}
        <span class="absolute left-0 top-full z-30 block w-64 pt-1.5">
          <span
            id={termKey(index)}
            role="dialog"
            aria-modal="false"
            aria-label={segment.term.term}
            class="block rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-left text-xs leading-relaxed text-zinc-200 shadow-xl"
          >
            <span class="block font-semibold text-sky-300">{segment.term.term}</span>
            <span class="mt-1 block text-zinc-300">{segment.term.definition}</span>
            {#if activeLessonId === segment.term.lessonId}
              <span class="mt-2 block text-[11px] font-medium text-emerald-300">
                Covered in this Lesson
              </span>
            {:else if selectLesson}
              <button
                type="button"
                onclick={() => handleGoToLesson(segment.term.lessonId)}
                class="mt-2 inline-flex cursor-pointer items-center gap-1 rounded font-medium text-amber-300 transition-colors hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Go to Lesson <span aria-hidden="true">→</span>
              </button>
            {/if}
          </span>
        </span>
      {/if}
    </span>
  {/if}
{/each}
