<script lang="ts">
	import { enhance } from '$app/forms';
	import { addDays, fromISO, niceDate } from '#lib/dates.ts';
	import { PRAYERS, PRAYER_LABEL } from '#lib/ibadah.ts';
	import { burst } from '#lib/celebrate.ts';
	import MoodMonth from '#lib/components/MoodMonth.svelte';
	import WheelTime from '#lib/components/WheelTime.svelte';
	import { Check, ChevronLeft, ChevronRight, X, BookOpen, Trash2, EyeOff } from '@lucide/svelte';
	import type { PageProps } from './$types';
	import type { SubmitFunction } from '$app/forms';

	let { data }: PageProps = $props();

	const keep: SubmitFunction = () => async ({ update }) => update({ reset: false });

	/* ---------- solat ---------- */
	let doneCount = $derived(PRAYERS.filter((p) => data.prayers[p]).length);
	let isToday = $derived(data.date === data.today);

	function nice12(t: string) {
		const [h, m] = t.split(':').map(Number);
		const ap = h < 12 ? 'pagi' : h < 14 ? 'tghari' : h < 19 ? 'ptg' : 'malam';
		return { clock: `${h % 12 || 12}:${String(m).padStart(2, '0')}`, ap };
	}
	const prayerDone: SubmitFunction = ({ formData, formElement }) => {
		const filling = !!formData.get('time');
		return async ({ result, update }) => {
			await update({ reset: false });
			if (result.type === 'success' && filling && PRAYERS.every((p) => data.prayers[p])) burst(formElement, true);
		};
	};


	/* ---------- mengaji ---------- */
	let mengajiSet = $derived(new Set(data.mengajiDays));
	let grid28 = $derived(Array.from({ length: 28 }, (_, i) => addDays(data.today, i - 27)));

	/* ---------- private card ---------- */
	// private card: hidden on every visit, hides itself again after 90s or when you switch away
	let showMood = $state(false);
	$effect(() => {
		if (!showMood) return;
		const t = setTimeout(() => (showMood = false), 90_000);
		const away = () => document.hidden && (showMood = false);
		document.addEventListener('visibilitychange', away);
		return () => {
			clearTimeout(t);
			document.removeEventListener('visibilitychange', away);
		};
	});

	/* ---------- khutbah ---------- */
	let fridayLabel = $derived(data.isFriday ? 'Jumaat ni (hari ni)' : `Jumaat lepas · ${niceDate(data.friday)}`);
	let thisWeek = $derived(data.khutbah.find((k) => k.date === data.friday));
	let older = $derived(data.khutbah.filter((k) => k.date !== data.friday));
	const dateLong = (iso: string) =>
		fromISO(iso).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' });

</script>

<header class="page-head">
	<div>
		<p class="kicker">Tracker harian</p>
		<h1>
			<span class="lite">Jaga yang</span> <span class="black">lima,</span><button
				class="peek"
				class:open={showMood}
				onclick={() => (showMood = !showMood)}
				aria-label={showMood ? 'Sorok' : 'Buka'}
				><svg viewBox="0 0 24 24" aria-hidden="true"
					><g transform="rotate(4 12 15)"
						><path d="M9 11V7.5a3.2 3.2 0 0 1 6.4 0V9" /><rect x="5" y="11" width="13.5" height="9" rx="2.2" /><circle
							cx="11.75"
							cy="15.5"
							r="0.9"
							class="kh"
						/></g
					></svg
				></button
			><br />
			<em>yang lain menyusul.</em>
		</h1>
	</div>
	<nav class="day" aria-label="Tukar tarikh">
		<a class="round" href="?d={addDays(data.date, -1)}" aria-label="Hari sebelum"><ChevronLeft size={18} /></a>
		<span class="day-label">{niceDate(data.date, data.today)}</span>
		{#if !isToday}
			<a class="round" href="?d={addDays(data.date, 1)}" aria-label="Hari selepas"><ChevronRight size={18} /></a>
		{:else}
			<span class="round off" aria-hidden="true"><ChevronRight size={18} /></span>
		{/if}
	</nav>
</header>

<div class="bento">
	<!-- ============ SOLAT ============ -->
	<section class="card-x solat pastel-sky" aria-labelledby="solat-h">
		<div class="sec-head">
			<h2 id="solat-h">Waktu solat</h2>
			<span class="count" aria-label="{doneCount} daripada 5">
				<b>{doneCount}</b>/5
			</span>
		</div>

		<div class="prayers">
			{#each PRAYERS as p (p)}
				{@const t = data.prayers[p]}
				<form class="prayer" class:on={!!t} method="POST" action="?/prayer" use:enhance={prayerDone}>
					<input type="hidden" name="date" value={data.date} />
					<input type="hidden" name="prayer" value={p} />
					<span class="pname">{PRAYER_LABEL[p]}</span>
					{#if t}
						{@const n = nice12(t)}
						<span class="ptime"><span class="clock">{n.clock}</span> <small>{n.ap}</small></span>
						<span class="tick" aria-hidden="true"><Check size={16} strokeWidth={3} /></span>
					{:else}
						<span class="ptime empty">--:--</span>
					{/if}
					<div class="tin">
						{#key `${data.date}-${t}`}
							<WheelTime name="time" value={t} fillNow size="small" label="Masa {PRAYER_LABEL[p]}" />
						{/key}
					</div>
					<div class="pact">
						<button class="btn small primary">Submit</button>
						{#if t}
							<button
								class="btn small ghost"
								aria-label="Padam {PRAYER_LABEL[p]}"
								onclick={(e) => {
									const f = e.currentTarget.form!;
									(f.elements.namedItem('time') as HTMLInputElement).value = '';
								}}><X size={14} /></button
							>
						{/if}
					</div>
				</form>
			{/each}
		</div>
	</section>

	<!-- ============ MOOD ============ -->
	{#if showMood}
	<section class="card-x mood" aria-label="Mood">
		<button class="hide-btn" onclick={() => (showMood = false)} aria-label="Sorok" title="Sorok"><EyeOff size={16} /></button>
		<MoodMonth days={data.moodDays} today={data.today} />
	</section>
	{/if}

	<!-- ============ MENGAJI ============ -->
	<section class="card-x mengaji pastel-lime" aria-labelledby="ngaji-h">
		<div class="sec-head">
			<h2 id="ngaji-h">Mengaji</h2>
			<span class="streak" title="hari berturut-turut"><b>{data.mengajiStreak}</b> hari</span>
		</div>

		<form method="POST" action="?/mengaji" use:enhance={keep} class="ngaji-form">
			<input type="hidden" name="date" value={data.date} />
			<label class="sr-only" for="note">Surah / muka surat</label>
			<input
				id="note"
				class="input"
				name="note"
				value={data.mengaji?.note ?? ''}
				maxlength="120"
				placeholder="Surah / juz / muka (optional)"
			/>
			{#if data.mengaji}
				<button class="btn primary"><Check size={14} aria-hidden="true" /> Simpan</button>
				<button class="btn" name="off" value="1">Batal</button>
			{:else}
				<button class="btn primary"><BookOpen size={14} aria-hidden="true" /> Dah mengaji</button>
			{/if}
		</form>
		<p class="state">
			{#if data.mengaji}
				<Check size={14} aria-hidden="true" /> {niceDate(data.date, data.today)} dah mengaji{#if data.mengaji.note} · <em>{data.mengaji.note}</em>{/if}
			{:else}
				{niceDate(data.date, data.today)} belum lagi.
			{/if}
		</p>

		<div class="grid28" aria-label="Mengaji 28 hari lepas">
			{#each grid28 as d (d)}
				<a href="?d={d}" class="sq" class:on={mengajiSet.has(d)} class:sel={d === data.date} title={niceDate(d, data.today)}></a>
			{/each}
		</div>
	</section>

	<!-- ============ KHUTBAH ============ -->
	<section class="card-x khutbah" aria-labelledby="khutbah-h">
		<div class="sec-head">
			<h2 id="khutbah-h">Khutbah <em>Jumaat</em></h2>
			{#if data.isFriday}<span class="chip fill friday">hari ni Jumaat</span>{/if}
		</div>

		<div class="chat">
			<div class="bubble in">Khutbah {data.isFriday ? 'hari ni' : 'Jumaat lepas'} pasal apa?</div>
			{#if thisWeek}
				<div class="bubble out">{thisWeek.title}</div>
				<p class="receipt"><b>Dicatat</b> {fridayLabel}</p>
			{/if}
		</div>

		<form
			method="POST"
			action="?/khutbah"
			class="kform"
			use:enhance={() => async ({ update }) => update()}
		>
			<input type="hidden" name="date" value={data.friday} />
			<label class="sr-only" for="ktitle">Tajuk khutbah ({fridayLabel})</label>
			<input
				id="ktitle"
				class="input"
				name="title"
				maxlength="160"
				placeholder={thisWeek ? 'Tukar tajuk…' : 'Tajuk khutbah…'}
				required
			/>
			<button class="btn primary">{thisWeek ? 'Tukar' : 'Hantar'}</button>
		</form>

		{#if older.length}
			<ul class="klist">
				{#each older as k (k.date)}
					<li>
						<span class="kdate">{dateLong(k.date)}</span>
						<span class="ktitle">{k.title}</span>
						<form method="POST" action="?/khutbahDelete" use:enhance={keep}>
							<input type="hidden" name="date" value={k.date} />
							<button class="mini" aria-label="Padam"><Trash2 size={12} /></button>
						</form>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<style>
	.page-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 16px;
		flex-wrap: wrap;
		margin-bottom: 24px;
	}
	.kicker {
		margin: 0 0 8px;
		font-family: var(--font-mono);
		font-size: 12px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--text-muted);
	}
	h1 {
		font-size: clamp(40px, 7vw, 76px);
		line-height: 0.9;
	}
	h1 .lite {
		font-weight: 300;
	}
	.peek {
		all: unset;
		display: inline-grid;
		place-items: center;
		width: 22px;
		height: 22px;
		margin-left: 4px;
		vertical-align: super;
		border-radius: 6px;
		cursor: pointer;
		opacity: 0.12;
		transition: opacity 200ms ease;
	}
	.peek:hover,
	.peek:focus-visible,
	.peek.open {
		opacity: 0.45;
	}
	.peek svg {
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.peek .kh {
		fill: currentColor;
		stroke: none;
	}
	h1 .black {
		font-family: var(--font-serif-black);
		font-weight: 900;
		letter-spacing: -0.04em;
		font-stretch: normal;
	}
	.day {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.day-label {
		min-width: 110px;
		text-align: center;
		font-family: var(--font-mono);
		font-weight: 700;
		font-size: 14px;
	}
	.round.off {
		opacity: 0.25;
	}

	.bento {
		display: grid;
		grid-template-columns: 1fr 1.2fr;
		gap: 16px;
	}
	.solat {
		grid-column: 1 / -1;
	}
	.card-x {
		position: relative;
		padding: 24px;
		border-radius: 28px;
		border: 2.5px solid #121212;
		box-shadow: 5px 5px 0 #121212;
		min-width: 0;
	}
	:global(:root[data-theme='dark']) .card-x {
		border-color: #000;
		box-shadow: 5px 5px 0 #000;
	}
	.sec-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		margin-bottom: 16px;
	}
	.sec-head h2 {
		font-size: 30px;
	}

	/* ---------- solat ---------- */
	.count {
		font-family: var(--font-pixel);
		font-size: 22px;
	}
	.count b {
		font-size: 40px;
	}
	.prayers {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 10px;
	}
	.prayer {
		position: relative;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 14px 12px;
		border-radius: 20px;
		background: rgb(255 255 255 / 0.55);
		border: 2px dashed rgb(18 18 18 / 0.35);
		transition: transform 160ms ease, background 160ms ease;
	}
	.prayer.on {
		background: #fff;
		border: 2px solid #121212;
		transform: rotate(-1.2deg);
	}
	.prayer.on:nth-child(even) {
		transform: rotate(1.2deg);
	}
	.pname {
		font-family: var(--font-display);
		font-weight: 750;
		font-stretch: 80%;
		font-size: 20px;
	}
	.ptime {
		font-family: var(--font-pixel);
		font-size: 22px;
		line-height: 1;
	}
	.ptime small {
		font-family: var(--font-mono);
		font-size: 11px;
	}
	.ptime.empty {
		opacity: 0.35;
	}
	.tick {
		position: absolute;
		top: -8px;
		right: -8px;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: var(--build);
		border: 2px solid #121212;
	}
	.tin {
		min-width: 0;
	}
	.tin :global(.wd) {
		display: block;
	}
	.tin :global(.trigger) {
		background: transparent;
		border-color: rgb(18 18 18 / 0.25);
		color: #121212;
		font-family: var(--font-mono);
	}
	.pact {
		display: flex;
		gap: 4px;
		flex-wrap: wrap;
	}
	.pact .btn.primary {
		flex: 1;
		background: #121212;
		border-color: #121212;
		color: #fff;
		padding: 0 8px;
	}
	.pact .btn.ghost {
		color: #121212;
		padding: 0 8px;
	}

	/* ---------- mood ---------- */
	.mood {
		grid-row: span 2;
		background: var(--study);
		color: var(--on-pastel);
		padding: 16px;
	}
	.hide-btn {
		position: absolute;
		top: -14px;
		right: 18px;
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		border: 2px solid #121212;
		background: #fff;
		color: #121212;
		cursor: pointer;
		z-index: 1;
	}
	.klist {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 4px;
	}
	.mini {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		border: 1px solid currentColor;
		background: transparent;
		cursor: pointer;
		opacity: 0.55;
	}
	.mini:hover {
		opacity: 1;
	}

	/* ---------- mengaji ---------- */
	.streak {
		font-family: var(--font-mono);
		font-size: 13px;
	}
	.streak b {
		font-family: var(--font-pixel);
		font-size: 34px;
	}
	.ngaji-form,
	.kform {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
	.ngaji-form .input,
	.kform .input {
		flex: 1;
		min-width: 180px;
		background: #fff;
		color: #121212;
		border-color: transparent;
	}
	.ngaji-form .btn,
	.kform .btn {
		border-color: #121212;
		background: #fff;
		color: #121212;
	}
	.ngaji-form .btn.primary,
	.kform .btn.primary {
		background: #121212;
		color: #fff;
	}
	.state {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 12px 0;
		font-size: 14px;
	}
	.grid28 {
		display: grid;
		grid-template-columns: repeat(14, 1fr);
		gap: 5px;
	}
	.sq {
		aspect-ratio: 1;
		border-radius: 6px;
		border: 1.5px solid rgb(18 18 18 / 0.4);
	}
	.sq.on {
		background: #2fa556;
		border-color: #121212;
	}
	.sq.sel {
		outline: 2px solid #121212;
		outline-offset: 2px;
	}

	/* ---------- khutbah ---------- */
	.khutbah {
		background: var(--life);
		color: var(--on-pastel);
	}
	.friday {
		background: var(--build);
	}
	.chat {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-bottom: 14px;
	}
	.bubble {
		max-width: 85%;
		padding: 12px 18px;
		border-radius: 24px;
		font-size: 16px;
		line-height: 1.3;
	}
	.bubble.in {
		align-self: flex-start;
		background: #fff;
		border-bottom-left-radius: 6px;
	}
	.bubble.out {
		align-self: flex-end;
		background: var(--build);
		border: 2px solid #121212;
		border-bottom-right-radius: 6px;
		font-family: var(--font-serif);
		font-style: italic;
		font-size: 22px;
	}
	.receipt {
		align-self: flex-end;
		margin: 0;
		font-family: var(--font-mono);
		font-size: 12px;
		opacity: 0.75;
	}
	.klist {
		margin-top: 16px;
		border-top: 1.5px dashed rgb(18 18 18 / 0.4);
		padding-top: 10px;
	}
	.klist li {
		display: grid;
		grid-template-columns: 100px 1fr auto;
		gap: 10px;
		align-items: center;
		font-size: 14px;
	}
	.kdate {
		font-family: var(--font-mono);
		font-size: 11px;
	}

	@media (max-width: 900px) {
		.bento {
			grid-template-columns: 1fr;
		}
		.mood {
			grid-row: auto;
			padding: 10px;
		}
		.prayers {
			grid-template-columns: 1fr;
		}
		.prayer {
			display: grid;
			grid-template-columns: 1fr auto;
			grid-template-areas: 'name time' 'tin act';
			align-items: center;
		}
		.prayer .pname { grid-area: name; }
		.prayer .ptime { grid-area: time; justify-self: end; }
		.prayer .tin { grid-area: tin; width: auto; }
		.prayer .pact { grid-area: act; }
		.prayer.on,
		.prayer.on:nth-child(even) {
			transform: none;
		}
		.tick {
			top: 50%;
			right: auto;
			left: -12px;
			transform: translateY(-50%);
		}
		.card-x {
			padding: 18px;
		}
	}
</style>
