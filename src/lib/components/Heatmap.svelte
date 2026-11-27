<script lang="ts">
	import { addDays, fromISO, niceDate, todayISO, weekStart } from '#lib/dates.ts';

	interface Props {
		activity: Record<string, number>;
		title?: string;
	}

	let { activity = {}, title }: Props = $props();

	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
	const today = todayISO();

	const monthStart = (iso: string) => iso.slice(0, 8) + '01';
	const monthEnd = (iso: string) => addDays(monthStart(addDays(monthStart(iso), 32)), -1);

	// How many months to draw. Web (wide screens) shows 4 months so each box
	// stays big and readable; phones / the installed PWA show 2. Months after
	// the current one are never drawn.
	const WEB_MONTHS = 4;
	const PHONE_MONTHS = 2;
	let months = $state(WEB_MONTHS);
	$effect(() => {
		const mq = window.matchMedia('(max-width: 600px)');
		const sync = () => (months = mq.matches ? PHONE_MONTHS : WEB_MONTHS);
		sync();
		mq.addEventListener('change', sync);
		return () => mq.removeEventListener('change', sync);
	});

	let range = $derived.by(() => {
		const t = fromISO(today);
		const first = new Date(t.getFullYear(), t.getMonth() - (months - 1), 1);
		const start = `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-01`;
		return { start, end: monthEnd(today) };
	});

	let columns = $derived.by(() => {
		const { start, end } = range;
		const cols = [];
		let lastMonth = -1;
		for (let ws = weekStart(start); ws <= end; ws = addDays(ws, 7)) {
			const days = Array.from({ length: 7 }, (_, d) => {
				const date = addDays(ws, d);
				return {
					date,
					n: activity[date] ?? 0,
					future: date > today,
					out: date < start || date > end
				};
			});
			const firstIn = days.find((c) => !c.out)!;
			const m = fromISO(firstIn.date).getMonth();
			cols.push({ label: m !== lastMonth ? MONTHS[m] : '', days });
			lastMonth = m;
		}
		return cols;
	});

	let total = $derived(
		columns.reduce((a, c) => a + c.days.reduce((b, d) => b + (d.out || d.future ? 0 : d.n), 0), 0)
	);

	let subtitle = $derived.by(() => {
		if (title) return title;
		const s = fromISO(range.start);
		const t = fromISO(today);
		if (s.getFullYear() === t.getFullYear() && s.getMonth() === t.getMonth())
			return `in ${MONTH_NAMES[t.getMonth()]}`;
		return `since ${MONTHS[s.getMonth()]}${s.getFullYear() !== t.getFullYear() ? ' ' + s.getFullYear() : ''}`;
	});

	const level = (n: number) => (n === 0 ? 0 : n === 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 3 : 4);
</script>

<section class="card heat" aria-label="Activity heatmap">
	<header>
		<h2><strong>{total}</strong> {total === 1 ? 'thing' : 'things'} done <em>{subtitle}</em></h2>
	</header>

	<div class="scroll">
		<div class="grid" style="--weeks: {columns.length}">
			<span></span>
			{#each columns as col, i (i)}
				<span class="month">{col.label}</span>
			{/each}

			{#each [0, 1, 2, 3, 4, 5, 6] as d (d)}
				<span class="wd">{d === 0 ? 'Mon' : d === 2 ? 'Wed' : d === 4 ? 'Fri' : ''}</span>
				{#each columns as col, i (i)}
					{@const cell = col.days[d]}
					<span
						class="cell l{level(cell.n)}"
						class:future={cell.future}
						class:out={cell.out}
						class:today={cell.date === today}
						title={cell.future || cell.out ? '' : `${cell.n} done · ${niceDate(cell.date, today)}`}
					></span>
				{/each}
			{/each}
		</div>
	</div>

	<footer>
		<span>Tick tasks and habits to fill the boxes.</span>
		<span class="legend">
			Less
			{#each [0, 1, 2, 3, 4] as l (l)}<span class="cell l{l}"></span>{/each}
			More
		</span>
	</footer>
</section>

<style>
	.heat {
		padding: 24px 26px;
	}
	h2 {
		font-size: 20px;
		font-weight: 500;
		letter-spacing: -0.02em;
	}
	h2 strong {
		font-weight: 700;
	}
	h2 em {
		color: var(--text-muted);
		font-size: 1.1em;
	}
	.scroll {
		margin-top: 18px;
		padding-bottom: 4px;
	}
	.grid {
		display: grid;
		/* boxes stretch to fill the card, capped so wide screens stay tidy */
		grid-template-columns: 32px repeat(var(--weeks), minmax(0, 1fr));
		grid-auto-rows: auto;
		gap: 5px;
		width: 100%;
		max-width: calc(32px + var(--weeks) * 37px);
		margin: 0 auto;
	}
	.month {
		font-size: 12px;
		color: var(--text-muted);
		white-space: nowrap;
		overflow: visible;
		height: 18px;
	}
	.wd {
		font-size: 11px;
		color: var(--text-muted);
		line-height: 1;
		align-self: center;
	}
	.cell {
		aspect-ratio: 1;
		border-radius: 5px;
		background: var(--heat-0);
		width: 100%;
	}
	.cell.l1 { background: var(--heat-1); }
	.cell.l2 { background: var(--heat-2); }
	.cell.l3 { background: var(--heat-3); }
	.cell.l4 { background: var(--heat-4); }
	.cell.future {
		background: transparent;
		outline: 1px dashed var(--border);
		outline-offset: -1px;
	}
	.cell.out {
		visibility: hidden;
	}
	.cell.today {
		outline: 2px solid var(--ink);
		outline-offset: 1px;
	}
	footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		margin-top: 14px;
		font-size: 12px;
		color: var(--text-muted);
	}
	.legend {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.legend .cell {
		border-radius: 3px;
		width: 13px;
		height: 13px;
	}
	@media (max-width: 520px) {
		footer > span:first-child {
			display: none;
		}
	}
</style>
