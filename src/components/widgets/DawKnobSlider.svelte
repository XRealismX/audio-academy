<script lang="ts">
  interface Props {
    readonly label: string;
    readonly value: number;
    readonly defaultValue?: number;
    readonly min: number;
    readonly max: number;
    readonly step?: number;
    readonly displayValue?: string;
    readonly minLabel?: string;
    readonly maxLabel?: string;
    readonly onInput: (value: number) => void;
  }

  let {
    label,
    value,
    defaultValue,
    min,
    max,
    step = 1,
    displayValue,
    minLabel,
    maxLabel,
    onInput,
  }: Props = $props();

  const inputId = $props.id();
  let isModified = $derived(
    defaultValue !== undefined && Math.abs(value - defaultValue) > 1e-6,
  );

  function handleInput(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    onInput(Number(target.value));
  }

  function handleDoubleClick(): void {
    if (defaultValue !== undefined) {
      onInput(defaultValue);
    }
  }
</script>

<div class="space-y-1.5">
  <div class="flex items-center justify-between gap-2 text-xs">
    <label for={inputId} class="inline-flex items-center gap-1.5 font-medium text-zinc-300">
      <span>{label}</span>
      {#if isModified}
        <span
          data-modified="true"
          title="Modified from default (double-click slider to reset)"
          class="h-1.5 w-1.5 rounded-full bg-amber-400"
          aria-hidden="true"
        ></span>
      {/if}
    </label>
    <output for={inputId} class="font-mono text-xs font-semibold text-amber-400">
      {displayValue ?? String(value)}
    </output>
  </div>
  <input
    id={inputId}
    type="range"
    {min}
    {max}
    {step}
    {value}
    title={defaultValue !== undefined ? 'Double-click to reset to default' : undefined}
    oninput={handleInput}
    ondblclick={handleDoubleClick}
    class="w-full cursor-pointer accent-amber-400"
  />
  {#if minLabel || maxLabel}
    <div class="flex justify-between font-mono text-[10px] text-zinc-500">
      <span>{minLabel ?? ''}</span>
      <span>{maxLabel ?? ''}</span>
    </div>
  {/if}
</div>
