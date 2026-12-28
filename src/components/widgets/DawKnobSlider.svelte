<script lang="ts">
  interface Props {
    readonly label: string;
    readonly value: number;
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
    min,
    max,
    step = 1,
    displayValue,
    minLabel,
    maxLabel,
    onInput,
  }: Props = $props();

  const inputId = $props.id();

  function handleInput(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    onInput(Number(target.value));
  }
</script>

<div class="space-y-1.5">
  <div class="flex items-center justify-between gap-2 text-xs">
    <label for={inputId} class="font-medium text-zinc-300">{label}</label>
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
    oninput={handleInput}
    class="w-full cursor-pointer accent-amber-400"
  />
  {#if minLabel || maxLabel}
    <div class="flex justify-between font-mono text-[10px] text-zinc-500">
      <span>{minLabel ?? ''}</span>
      <span>{maxLabel ?? ''}</span>
    </div>
  {/if}
</div>
