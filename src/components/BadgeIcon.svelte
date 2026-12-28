<script lang="ts">
  interface Props {
    readonly badgeId: string;
    readonly unlocked?: boolean;
    readonly size?: 'sm' | 'md';
  }

  let { badgeId, unlocked = true, size = 'md' }: Props = $props();
  let sizeClass = $derived(size === 'sm' ? 'h-5 w-5' : 'h-7 w-7');

  const GLYPH_PATHS: Record<string, string> = {
    'first-steps': 'M12 3l2.6 5.3 5.9.8-4.2 4.1 1 5.8L12 16.2 6.7 19l1-5.8L3.5 9.1l5.9-.8L12 3z',
    pathfinder: 'M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z',
    'effects-architect': 'M4 17h16M7 17V9m5 8V5m5 12v-6',
    'sound-foundations': 'M3 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0',
    'level-headed': 'M5 18V8m5 10V4m5 14v-7m5 7V6',
    'tone-shaper': 'M3 14c3-6 6-6 9 0s6 6 9 0',
    'dynamic-control': 'M4 18l8-8 8-3',
    'space-designer': 'M4 18h16M7 18V9m4 9v-6m4 6v-4m4 4v-2',
    'echo-architect': 'M5 18V8m5 10v-7m5 7v-4m5 4v-2',
    'harmonic-warmth': 'M4 16c4 0 4-8 8-8s4 8 8 8',
    'stereo-widener': 'M12 5v14M7 9l-3 3 3 3M17 9l3 3-3 3',
    'jet-sweep': 'M3 15l3-6 3 6 3-6 3 6 3-6 3 6',
    'clean-silence': 'M3 14h5l3-7h4l3 7h3',
    'ceiling-guardian': 'M4 7h16M6 17l3-7 3 7 3-5 3 5',
    'pitch-keeper': 'M9 18V6l9-2v12M9 18a2 2 0 11-4 0 2 2 0 014 0zm9-2a2 2 0 11-4 0 2 2 0 014 0z',
  };

  let path = $derived(GLYPH_PATHS[badgeId] ?? GLYPH_PATHS['first-steps']);
</script>

<span
  aria-hidden="true"
  class="inline-flex shrink-0 items-center justify-center rounded-lg border {size === 'sm'
    ? 'h-8 w-8'
    : 'h-10 w-10'} {unlocked
    ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
    : 'border-zinc-700 bg-zinc-800/80 text-zinc-500'}"
>
  <svg viewBox="0 0 24 24" class={sizeClass} fill="none" stroke="currentColor" stroke-width="1.8">
    <path d={path} stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</span>
