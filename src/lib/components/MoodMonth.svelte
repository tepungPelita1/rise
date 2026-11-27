<script lang="ts">
	import { enhance } from '$app/forms';
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';
	import { toISO } from '#lib/dates.ts';

	type Mood = 'green' | 'yellow' | 'red';
	let { days, today }: { days: Record<string, Mood>; today: string } = $props();

	const NEXT: Record<Mood, Mood> = { green: 'yellow', yellow: 'red', red: 'green' };
	const LABEL: Record<Mood, string> = { green: 'baik', yellow: 'sederhana', red: 'teruk' };
	const WEEK = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
	const MONTHS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];

	let [ty, tm] = today.split('-').map(Number);
	let year = $state(ty);
	let month = $state(tm - 1); // 0-based
	let atNow = $derived(year === ty && month === tm - 1);

	function shift(n: number) {
		const d = new Date(year, month + n, 1);
		year = d.getFullYear();
		month = d.getMonth();
	}

	let cells = $derived.by(() => {
		const first = new Date(year, month, 1).getDay();
		const count = new Date(year, month + 1, 0).getDate();
		return [
			...Array(first).fill(null),
			...Array.from({ length: count }, (_, i) => toISO(new Date(year, month, i + 1)))
		] as (string | null)[];
	});

	const moodOf = (d: string): Mood => days[d] ?? 'green';
	let tally = $derived.by(() => {
		const t = { green: 0, yellow: 0, red: 0 };
		for (const d of cells) if (d && d <= today) t[moodOf(d)]++;
		return t;
	});
</script>

<div class="mm">
	<div class="mm-head">
		<button type="button" class="nav" onclick={() => shift(-1)} aria-label="Bulan sebelum"><ChevronLeft size={18} /></button>
		<strong>{MONTHS[month]} {year}</strong>
		<button type="button" class="nav" onclick={() => shift(1)} disabled={atNow} aria-label="Bulan selepas"><ChevronRight size={18} /></button>
	</div>

	<div class="grid">
		{#each WEEK as w}<span class="wk">{w}</span>{/each}
		{#each cells as d, i (d ?? `pad${i}`)}
			{#if !d}
				<span></span>
			{:else}
				{@const future = d > today}
				{@const m = moodOf(d)}
				<form method="POST" action="?/moodDay" use:enhance={({ formData }) => {
					return async ({ update }) => update({ reset: false });
				}}>
					<input type="hidden" name="date" value={d} />
					<input type="hidden" name="mood" value={NEXT[m]} />
					<button
						class="day"
						disabled={future}
						aria-label="{Number(d.slice(8))}: {future ? 'belum' : LABEL[m]}. Tekan untuk tukar."
						title={future ? '' : LABEL[m]}
					>
						<span class="num" class:today={d === today}>{Number(d.slice(8))}</span>
						<svg class="face {future ? 'future' : m}" viewBox="0 0 60 60" aria-hidden="true">
							<path class="blob" d="M30 3c15 0 27 10 27 26 0 17-12 28-27 28S3 46 3 30C3 14 15 3 30 3z" />
							{#if !future}
								<circle class="cheek" cx="13" cy="34" r="6" /><circle class="cheek" cx="47" cy="34" r="6" />
								{#if m === 'red'}
									<path class="ink-s" d="M19 23l5 5M24 23l-5 5M36 23l5 5M41 23l-5 5" />
									<path class="ink-s" d="M23 41q7-5 14 0" />
								{:else if m === 'yellow'}
									<circle class="ink" cx="22" cy="27" r="2.4" /><circle class="ink" cx="38" cy="27" r="2.4" />
									<path class="ink-s" d="M22 38q4-3 8 0t8 0" />
									<path class="sweat" d="M49 14q3 5 0 7q-3-2 0-7z" />
								{:else}
									<circle class="ink" cx="22" cy="27" r="2.4" /><circle class="ink" cx="38" cy="27" r="2.4" />
									<path class="ink-s" d="M24 35q6 6 12 0" />
								{/if}
							{/if}
						</svg>
					</button>
				</form>
			{/if}
		{/each}
	</div>

	<p class="legend">
		<span><i class="sw green"></i>Baik <b>{tally.green}</b></span>
		<span><i class="sw yellow"></i>Sederhana <b>{tally.yellow}</b></span>
		<span><i class="sw red"></i>Teruk <b>{tally.red}</b></span>
	</p>
	<p class="hint">Tekan hari untuk tukar: hijau → kuning → merah.</p>
</div>

<style>
	.mm {
		min-width: 0;
		padding: 16px;
		border-radius: 22px;
		background: #f3f1ea;
		color: #121212;
	}
	.mm-head {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 14px;
		margin-bottom: 10px;
	}
	.mm-head strong {
		min-width: 110px;
		text-align: center;
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 22px;
		letter-spacing: -0.02em;
		color: #55534d;
	}
	.nav {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		border: 1.5px solid #8a877f;
		background: transparent;
		color: #55534d;
		cursor: pointer;
	}
	.nav:disabled {
		opacity: 0.25;
		cursor: default;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 6px 4px;
	}
	.wk {
		text-align: center;
		font-size: 12px;
		color: #6b6862;
		padding-bottom: 4px;
	}
	.day {
		all: unset;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		width: 100%;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}
	.day:disabled {
		cursor: default;
	}
	.day:focus-visible {
		outline: 2px solid #121212;
		outline-offset: 2px;
		border-radius: 12px;
	}
	.num {
		min-width: 20px;
		padding: 0 5px;
		border-radius: 999px;
		font-size: 11px;
		line-height: 16px;
		text-align: center;
		color: #6b6862;
	}
	.num.today {
		background: #5fae6e;
		color: #fff;
		font-weight: 700;
	}
	.face {
		width: 100%;
		max-width: 52px;
		height: auto;
		transition: transform 160ms cubic-bezier(0.3, 1.6, 0.5, 1);
	}
	.day:not(:disabled):hover .face {
		transform: scale(1.08) rotate(-4deg);
	}
	.day:not(:disabled):active .face {
		transform: scale(0.9);
	}
	.green .blob { fill: #b7d98b; }
	.green .cheek { fill: #a3c779; }
	.yellow .blob { fill: #f1d77f; }
	.yellow .cheek { fill: #e3b96a; }
	.red .blob { fill: #e9776a; }
	.red .cheek { fill: #d85d52; }
	.future .blob { fill: none; stroke: #d2cec4; stroke-width: 2; stroke-dasharray: 4 4; }
	.ink { fill: #121212; }
	.ink-s {
		fill: none;
		stroke: #121212;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.sweat { fill: #7cc4f0; }
	.legend {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 6px 16px;
		margin: 12px 0 0;
		font-size: 13px;
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.sw {
		width: 12px;
		height: 12px;
		border-radius: 50%;
	}
	.sw.green { background: #b7d98b; }
	.sw.yellow { background: #f1d77f; }
	.sw.red { background: #e9776a; }
	.hint {
		margin: 6px 0 0;
		text-align: center;
		font-family: var(--font-mono);
		font-size: 10.5px;
		color: #6b6862;
	}
</style>
