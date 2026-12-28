<script lang="ts">
  import type { WidgetProps } from '../../lib/content/schema';

  let { title, description, goalMode = 'standard', onGoalChange, onBonusGoalChange }: WidgetProps =
    $props();
</script>

<div data-testid="goal-widget" data-goal-mode={goalMode}>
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
  <button
    type="button"
    onclick={() => onBonusGoalChange?.({ status: 'adjust', message: 'Tighten bonus settings.' })}
  >
    Report Bonus Below
  </button>
  <button
    type="button"
    onclick={() => onBonusGoalChange?.({ status: 'achieved', message: 'Bonus goal reached.' })}
  >
    Achieve Bonus Goal
  </button>
</div>
