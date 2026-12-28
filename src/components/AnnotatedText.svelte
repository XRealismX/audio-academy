<script lang="ts">
  import { AUDIO_TERMS } from '../content/terminology';
  import { getLessonAnnotationContext } from '../lib/content/lessonContext';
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

  let openIndex = $state<number | null>(null);
  let pinnedIndex = $state<number | null>(null);

  const wrapperElements = new Map<number, HTMLSpanElement>();
  const triggerElements = new Map<number, HTMLButtonElement>();
  let suppressFocusOpenIndex: number | null = null;

  function trackWrapper(index: number) {
    return (node: HTMLSpanElement) => {
      wrapperElements.set(index, node);
      return () => {
        wrapperElements.delete(index);
      };
    };
  }

  function trackTrigger(index: number) {
    return (node: HTMLButtonElement) => {
      triggerElements.set(index, node);
      return () => {
        triggerElements.delete(index);
      };
    };
  }

  $effect(() => {
    void text;
    void activeLessonId;
    openIndex = null;
    pinnedIndex = null;
  });

  function popoverId(index: number): string {
    return `${uid}-term-${index}`;
  }

  function openTerm(index: number): void {
    openIndex = index;
  }

  function handleFocus(index: number): void {
    if (suppressFocusOpenIndex === index) {
      suppressFocusOpenIndex = null;
      return;
    }
    openIndex = index;
  }

  function closeAll(): void {
    openIndex = null;
    pinnedIndex = null;
  }

  function handleMouseLeave(index: number): void {
    if (pinnedIndex === index) {
      return;
    }
    const wrapper = wrapperElements.get(index);
    if (wrapper && wrapper.contains(document.activeElement)) {
      return;
    }
    if (openIndex === index) {
      openIndex = null;
    }
  }

  function handleFocusOut(index: number, event: FocusEvent): void {
    const wrapper = wrapperElements.get(index);
    const nextTarget = event.relatedTarget as Node | null;
    if (wrapper && nextTarget && wrapper.contains(nextTarget)) {
      return;
    }
    if (openIndex === index || pinnedIndex === index) {
      closeAll();
    }
  }

  function handleToggleClick(index: number): void {
    if (pinnedIndex === index) {
      closeAll();
    } else {
      pinnedIndex = index;
      openIndex = index;
    }
  }

  function handleGoToLesson(lessonId: string): void {
    closeAll();
    selectLesson?.(lessonId);
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || openIndex === null) {
      return;
    }
    const triggerToRestore = triggerElements.get(openIndex);
    const restoreIndex = openIndex;
    closeAll();
    if (triggerToRestore) {
      suppressFocusOpenIndex = restoreIndex;
      triggerToRestore.focus();
      suppressFocusOpenIndex = null;
    }
  }

  function handleWindowPointerDown(event: PointerEvent): void {
    if (openIndex === null) {
      return;
    }
    const wrapper = wrapperElements.get(openIndex);
    const target = event.target as Node | null;
    if (wrapper && target && wrapper.contains(target)) {
      return;
    }
    closeAll();
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} onpointerdown={handleWindowPointerDown} />

{#each segments as segment, index (index)}
  {#if segment.kind === 'text'}
    {segment.text}
  {:else}
    <span
      {@attach trackWrapper(index)}
      class="relative inline-block"
      role="presentation"
      onmouseenter={() => openTerm(index)}
      onmouseleave={() => handleMouseLeave(index)}
      onfocusout={(event) => handleFocusOut(index, event)}
    >
      <button
        {@attach trackTrigger(index)}
        type="button"
        aria-expanded={openIndex === index}
        aria-controls={openIndex === index ? popoverId(index) : undefined}
        onfocus={() => handleFocus(index)}
        onclick={() => handleToggleClick(index)}
        class="cursor-pointer rounded-sm text-sky-300 underline decoration-sky-400/70 decoration-dotted underline-offset-4 transition-colors hover:text-sky-200 hover:decoration-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
      >
        {segment.text}
      </button>

      {#if openIndex === index}
        <span class="absolute left-0 top-full z-30 block w-64 pt-1.5">
          <span
            id={popoverId(index)}
            role="region"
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
                Go to Lesson →
              </button>
            {/if}
          </span>
        </span>
      {/if}
    </span>
  {/if}
{/each}
