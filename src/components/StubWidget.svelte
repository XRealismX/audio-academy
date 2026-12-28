<script lang="ts">
  import type { WidgetProps } from '../lib/content/schema';
  import AnnotatedText from './AnnotatedText.svelte';

  let { title, description }: WidgetProps = $props();
</script>

<div class="rounded-xl border border-dashed border-zinc-700 bg-zinc-900/50 p-6">
  <div class="flex items-start justify-between gap-4">
    <div class="space-y-1.5">
      <h3 class="text-base font-semibold text-zinc-100">{title}</h3>
      <p class="text-sm leading-relaxed text-zinc-400"><AnnotatedText text={description} /></p>
    </div>
    <span class="shrink-0 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
      Placeholder
    </span>
  </div>
</div>
