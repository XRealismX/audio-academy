<script lang="ts">
  import LessonEngine from '../components/LessonEngine.svelte';
  import { whatIsSoundModule } from '../content/modules/what-is-sound';
  import type { Lesson } from '../lib/content/schema';
  import { BADGE_DEFINITIONS, type LessonCompletionAward } from '../lib/progress/engine';
  import { progressStore, type ProgressStore } from '../lib/progress/store.svelte';

  interface Props {
    readonly progress?: ProgressStore;
  }

  let { progress = progressStore }: Props = $props();
  let lastAward = $state<LessonCompletionAward | null>(null);

  const badgeNameById = new Map(BADGE_DEFINITIONS.map((badge) => [badge.id, badge.name]));

  async function handleLessonComplete(lesson: Lesson): Promise<void> {
    const award = await progress.completeLesson(lesson);
    if (award.xpAwarded > 0 || award.newlyUnlockedBadges.length > 0) {
      lastAward = award;
    }
  }
</script>

<div class="space-y-6">
  {#if lastAward}
    <div
      role="status"
      class="mx-auto max-w-3xl rounded-xl border border-amber-400/50 bg-amber-400/10 px-5 py-3.5 text-sm text-amber-200"
    >
      <span class="font-semibold">+{lastAward.xpAwarded} XP earned</span>
      {#if lastAward.newlyUnlockedBadges.length > 0}
        <span class="ml-2 text-zinc-200">
          · Unlocked Badge: {lastAward.newlyUnlockedBadges
            .map((badge) => badgeNameById.get(badge.badgeId) ?? badge.badgeId)
            .join(', ')}
        </span>
      {/if}
    </div>
  {/if}

  <LessonEngine lesson={whatIsSoundModule.lessons[0]} onComplete={handleLessonComplete} />
</div>
