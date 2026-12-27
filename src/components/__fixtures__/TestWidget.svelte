<script lang="ts">
  import type { WidgetProps } from '../../lib/content/schema';

  let { title, description }: WidgetProps = $props();
</script>

<div data-testid="custom-widget">
  <h3>{title}</h3>
  <p>{description}</p>
</div>
