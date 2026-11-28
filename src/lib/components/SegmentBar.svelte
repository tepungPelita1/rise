<script lang="ts">
	// Segmented progress bar (DESIGN.md UI prop #5): a row of thin rounded
	// ticks for `value`, then one soft grey block for the rest, inside a
	// hairline-bordered pill. Tick count follows the bar's width.
	// Tone colours: ok = green, soon = orange, urgent/expired = red.
	interface Props {
		/** 0..1 */
		value: number;
		tone?: 'ok' | 'soon' | 'urgent' | 'expired';
		/** accessible description, e.g. "Expires in 42 days" */
		ariaLabel: string;
	}

	let { value, tone = 'ok', ariaLabel }: Props = $props();

	const TICK = 6; // tick width
	const GAP = 3;
	const PAD = 4; // inner padding

	let w = $state(0);
	const pct = $derived(Math.round(Math.min(1, Math.max(0, value)) * 100));
	const total = $derived(Math.max(1, Math.floor((w - PAD * 2 + GAP) / (TICK + GAP))));
	const filled = $derived(Math.round((total * pct) / 100));

	// ticks pop in left → right on first paint
	let shown = $state(false);
	$effect(() => {
		const r = requestAnimationFrame(() => (shown = true));
		return () => cancelAnimationFrame(r);
	});
</script>

<div
	class="seg {tone}"
	class:shown
	role="progressbar"
	aria-valuemin="0"
	aria-valuemax="100"
	aria-valuenow={pct}
	aria-label={ariaLabel}
	bind:clientWidth={w}
	style="--tick: {TICK}px; --gap: {GAP}px; --pad: {PAD}px"
>
	{#if w}
		{#each { length: filled } as _, i (i)}
			<span class="tick" style="transition-delay: {Math.min(i * 12, 600)}ms"></span>
		{/each}
		{#if filled < total}<span class="rest"></span>{/if}
	{/if}
</div>

<style>
	.seg {
		--fill: var(--heat-3);
		display: flex;
		gap: var(--gap);
		height: 36px;
		padding: var(--pad);
		border-radius: 10px;
		border: 1px solid var(--border);
		background: var(--surface);
	}
	.seg.soon {
		--fill: var(--orange);
	}
	.seg.urgent,
	.seg.expired {
		--fill: var(--danger);
	}
	.tick {
		flex: none;
		width: var(--tick);
		border-radius: 3px;
		background: var(--fill);
		opacity: 0;
		transform: scaleY(0.4);
		transition:
			opacity 220ms ease,
			transform 260ms cubic-bezier(0.3, 1.5, 0.5, 1);
	}
	.shown .tick {
		opacity: 1;
		transform: none;
	}
	.rest {
		flex: 1;
		border-radius: 6px;
		background: var(--surface-2);
	}
	@media (prefers-reduced-motion: reduce) {
		.tick {
			transition: none;
			opacity: 1;
			transform: none;
		}
	}
</style>
