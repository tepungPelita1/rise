<!--
	Shared scroll-wheel popover (iOS-style). WheelDate and WheelTime build on it.
	Each column snaps rows into the lens; wheel/keys move one row at a time.
-->
<script lang="ts">
	import { tick, type Component, type Snippet } from 'svelte';

	export type WheelColumn = { key: string; label: string; items: (string | number)[]; index: number };

	let {
		columns,
		onpick,
		onopen,
		text,
		empty = false,
		label,
		size = 'normal',
		icon: Icon,
		cols = '1fr 1fr 1fr',
		open = $bindable(false),
		actions
	}: {
		columns: WheelColumn[];
		onpick: (key: string, index: number) => void;
		onopen?: () => void;
		text: string;
		empty?: boolean;
		label: string;
		size?: 'normal' | 'small';
		icon: Component<{ size?: number }>;
		cols?: string;
		open?: boolean;
		actions: Snippet<[() => void]>;
	} = $props();

	const uid = $props.id();
	const ROW = 36; // px per wheel row; must match CSS

	let root: HTMLElement | undefined = $state();
	let pop: HTMLElement | undefined = $state();
	let pos = $state({ top: 0, left: 0 });
	const els: Record<string, HTMLElement | undefined> = $state({});

	/** Move the popover to <body> so cards below can't paint over it. */
	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return { destroy: () => node.remove() };
	}

	function place() {
		const r = root?.getBoundingClientRect();
		if (!r) return;
		const w = pop?.offsetWidth ?? 270;
		const h = pop?.offsetHeight ?? 260;
		const below = r.bottom + 8 + h <= innerHeight;
		pos = {
			top: below ? r.bottom + 8 : Math.max(8, r.top - 8 - h),
			left: Math.min(Math.max(8, r.left), innerWidth - w - 8)
		};
	}

	// index picked but not yet reflected in `columns` (fast wheel notches land in one frame)
	const pend: Record<string, number> = {};
	const idx = (key: string) => pend[key] ?? columns.find((c) => c.key === key)?.index ?? 0;

	/** Scroll every wheel to its selected row. */
	export function snap(smooth = false) {
		for (const c of columns) {
			els[c.key]?.scrollTo({ top: c.index * ROW, behavior: smooth ? 'smooth' : 'instant' });
		}
	}

	function choose(key: string, i: number, smooth = true) {
		const c = columns.find((c) => c.key === key);
		if (!c) return;
		const next = Math.max(0, Math.min(c.items.length - 1, i));
		pend[key] = next;
		onpick(key, next);
		// re-align all wheels (day list can shrink, a min date can clamp)
		tick().then(() => {
			delete pend[key];
			snap(smooth);
		});
	}

	const timers: Record<string, ReturnType<typeof setTimeout>> = {};
	function onScroll(key: string) {
		clearTimeout(timers[key]);
		timers[key] = setTimeout(() => {
			const el = els[key];
			if (el) choose(key, Math.round(el.scrollTop / ROW), false);
		}, 90);
	}

	// mouse wheel: one notch = one row (native scrolling jumps ~3 rows)
	const acc: Record<string, number> = {};
	function onWheel(e: WheelEvent, key: string) {
		e.preventDefault();
		acc[key] = (acc[key] ?? 0) + e.deltaY;
		if (Math.abs(acc[key]) < 30) return;
		const step = Math.sign(acc[key]);
		acc[key] = 0;
		clearTimeout(timers[key]);
		choose(key, idx(key) + step);
	}

	function onKey(e: KeyboardEvent, key: string) {
		const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
		if (!step) return;
		e.preventDefault();
		choose(key, idx(key) + step);
	}

	const close = () => (open = false);

	async function toggle() {
		open = !open;
		if (!open) return;
		onopen?.();
		await tick();
		place();
		snap();
		els[columns[0].key]?.focus({ preventScroll: true });
	}

	// close on outside click / Escape; follow the trigger on scroll
	$effect(() => {
		if (!open) return;
		const down = (e: PointerEvent) => {
			const t = e.target as Node;
			if (!root?.contains(t) && !pop?.contains(t)) open = false;
		};
		const esc = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.stopPropagation();
				open = false;
			}
		};
		window.addEventListener('pointerdown', down);
		window.addEventListener('keydown', esc, true);
		window.addEventListener('scroll', place, true);
		window.addEventListener('resize', place);
		return () => {
			window.removeEventListener('pointerdown', down);
			window.removeEventListener('keydown', esc, true);
			window.removeEventListener('scroll', place, true);
			window.removeEventListener('resize', place);
		};
	});
</script>

<div class="wd {size}" bind:this={root}>
	<button
		type="button"
		class="trigger"
		class:empty
		onclick={toggle}
		aria-haspopup="dialog"
		aria-expanded={open}
		aria-label="{label}: {text}"
	>
		<Icon size={size === 'small' ? 14 : 16} />
		<span>{text}</span>
	</button>

	{#if open}
		<div
			class="pop"
			role="dialog"
			aria-label={label}
			use:portal
			bind:this={pop}
			style="top:{pos.top}px;left:{pos.left}px;--cols:{cols}"
		>
			<div class="wheels">
				<div class="lens" aria-hidden="true"></div>
				{#each columns as c (c.key)}
					<div
						class="col"
						bind:this={els[c.key]}
						onscroll={() => onScroll(c.key)}
						onkeydown={(e) => onKey(e, c.key)}
						onwheel={(e) => onWheel(e, c.key)}
						tabindex="0"
						role="listbox"
						aria-label={c.label}
						aria-activedescendant="{uid}-{c.key}-{c.index}"
					>
						{#each c.items as item, i}
							<button
								type="button"
								tabindex="-1"
								id="{uid}-{c.key}-{i}"
								class="row"
								class:sel={i === c.index}
								role="option"
								aria-selected={i === c.index}
								onclick={() => choose(c.key, i)}>{item}</button
							>
						{/each}
					</div>
				{/each}
			</div>
			<div class="bar">{@render actions(close)}</div>
		</div>
	{/if}
</div>

<style>
	.wd {
		position: relative;
		display: inline-block;
		min-width: 0;
	}
	.trigger {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-height: 44px;
		padding: 8px 16px;
		border-radius: 14px;
		border: 1px solid var(--border);
		background: var(--surface-2);
		color: var(--text);
		font-size: 15px;
		font-weight: 500;
		text-align: left;
		cursor: pointer;
		transition: border-color 160ms ease;
	}
	.trigger:hover,
	.trigger[aria-expanded='true'] {
		border-color: var(--ink);
	}
	.trigger.empty span {
		color: var(--text-muted);
		font-weight: 400;
	}
	.small .trigger {
		min-height: 32px;
		padding: 0 12px;
		border-radius: 999px;
		font-size: 13px;
	}

	.pop {
		position: fixed;
		z-index: 60;
		width: 270px;
		padding: 12px;
		border-radius: 22px;
		border: 2.5px solid #121212;
		background: #fffefb;
		color: #121212;
		box-shadow: 5px 5px 0 #121212;
		animation: pop-in 180ms cubic-bezier(0.3, 1.4, 0.5, 1);
	}
	@keyframes pop-in {
		from {
			transform: translateY(-6px) scale(0.97);
			opacity: 0;
		}
	}
	.wheels {
		position: relative;
		display: grid;
		grid-template-columns: var(--cols, 1fr 1fr 1fr);
		gap: 4px;
		height: 180px; /* 5 rows */
		-webkit-mask-image: linear-gradient(transparent, #000 30%, #000 70%, transparent);
		mask-image: linear-gradient(transparent, #000 30%, #000 70%, transparent);
	}
	.lens {
		position: absolute;
		left: 0;
		right: 0;
		top: 72px;
		height: 36px;
		border-radius: 12px;
		background: var(--study);
		border: 2px solid #121212;
		pointer-events: none;
	}
	.col {
		position: relative;
		overflow-y: auto;
		scroll-snap-type: y mandatory;
		scroll-padding-block: 72px; /* snap rows into the lens, not the top edge */
		padding: 72px 0;
		scrollbar-width: none;
		overscroll-behavior: contain;
		border-radius: 12px;
	}
	.col::-webkit-scrollbar {
		display: none;
	}
	.col:focus-visible {
		outline: none;
		box-shadow: inset 0 0 0 2px var(--select-handle);
	}
	.row {
		all: unset;
		box-sizing: border-box;
		display: block;
		width: 100%;
		height: 36px;
		line-height: 36px;
		text-align: center;
		scroll-snap-align: start;
		font-size: 16px;
		color: #8a877f;
		cursor: pointer;
		transition: color 120ms ease, font-size 120ms ease;
	}
	.row.sel {
		color: #121212;
		font-family: var(--font-display);
		font-weight: 750;
		font-size: 19px;
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: 10px;
	}
	.bar :global(.lnk) {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 32px;
		padding: 0 12px;
		border-radius: 999px;
		border: 1.5px solid #121212;
		background: #fff;
		color: #121212;
		font-size: 13px;
		cursor: pointer;
	}
	.bar :global(.done) {
		margin-left: auto;
		min-height: 32px;
		padding: 0 16px;
		border-radius: 999px;
		border: 1.5px solid #121212;
		background: #121212;
		color: #fff;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	/* phones: wheels slide up from the bottom like a native picker */
	@media (max-width: 600px) {
		.pop {
			position: fixed;
			top: auto !important;
			left: 12px !important;
			right: 12px;
			bottom: calc(12px + env(safe-area-inset-bottom));
			width: auto;
			z-index: 40;
			animation: sheet-in 220ms cubic-bezier(0.2, 0.9, 0.3, 1.1);
		}
		@keyframes sheet-in {
			from {
				transform: translateY(110%);
			}
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pop {
			animation: none;
		}
	}
</style>
