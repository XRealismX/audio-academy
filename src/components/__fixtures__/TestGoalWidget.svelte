<script lang="ts">
  import type { WidgetProps } from '../../lib/content/schema';

  let { title, description, onGoalChange }: WidgetProps = $props();
</script>

<div data-testid="goal-widget">
  <h3>{title}</h3>
  <p>{description}</p>
  <button
    type="button"
    onclick={() => onGoalChange?.({ status: 'adjust', message: 'Not close enough yet.' })}
  >
    Report Below
  </button>
  <button
    type="button"
    onclick={() => onGoalChange?.({ status: 'achieved', message: 'Goal reached.' })}
  >
    Achieve Goal
  </button>
</div>
