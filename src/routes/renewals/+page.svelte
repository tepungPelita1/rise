<script lang="ts">
	import WheelDate from '#lib/components/WheelDate.svelte';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import SegmentBar from '#lib/components/SegmentBar.svelte';
	import {
		CATEGORY_COLORS,
		CYCLES,
		SOON_DAYS,
		cycleLabel,
		leftHint,
		longDate,
		renewalStatus
	} from '#lib/renewals.ts';
	import { todayISO } from '#lib/dates.ts';
	import { Plus, Ellipsis, RefreshCw, Pencil, Trash2, X, Check } from '@lucide/svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type R = PageProps['data']['renewals'][number];
	type C = PageProps['data']['categories'][number];

	const today = todayISO();

	// ui state
	let adding = $state<{ category: number | null } | null>(null);
	let editing = $state<number | null>(null);
	let menu = $state<number | null>(null);
	let addingCat = $state(false);
	let editingCat = $state<number | null>(null);

	let groups = $derived.by(() => {
		const g: { cat: C | null; items: R[] }[] = data.categories.map((c) => ({
			cat: c,
			items: data.renewals.filter((r) => r.category_id === c.id)
		}));
		const loose = data.renewals.filter((r) => r.category_id === null);
		if (loose.length) g.push({ cat: null, items: loose });
		return g;
	});

	let stats = $derived.by(() => {
		let soon = 0;
		let expired = 0;
		for (const r of data.renewals) {
			const s = renewalStatus(r.expires_on, r.cycle_months, today);
			if (s.state === 'expired') expired++;
			else if (s.daysLeft <= SOON_DAYS) soon++;
		}
		return { soon, expired, total: data.renewals.length };
	});

	function view(r: R) {
		const s = renewalStatus(r.expires_on, r.cycle_months, today);
		const expired = s.state === 'expired';
		return {
			...s,
			aria: expired
				? `${r.title} expired ${leftHint(s.daysLeft)}`
				: `${r.title} expires ${leftHint(s.daysLeft)}, on ${longDate(r.expires_on)}`
		};
	}

	/** close a form after a successful submit */
	const closeOnSuccess =
		(close: () => void): SubmitFunction =>
		() =>
		async ({ result, update }) => {
			if (result.type === 'success') close();
			await update({ reset: false });
		};

	const confirmFirst =
		(msg: string): SubmitFunction =>
		({ cancel }) => {
			if (!confirm(msg)) return cancel();
			menu = null;
			return async ({ update }) => update();
		};

	function onWindowClick(e: MouseEvent) {
		if (menu !== null && !(e.target as HTMLElement).closest('.menu-wrap')) menu = null;
	}
	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			menu = null;
		}
	}
</script>

<svelte:window onclick={onWindowClick} onkeydown={onKey} />

{#snippet renewalForm(r: R | null, presetCat: number | null, close: () => void)}
	<form
		class="rform"
		method="POST"
		action={r ? '?/save' : '?/add'}
		use:enhance={closeOnSuccess(close)}
	>
		<!-- design-tool bounding box (DESIGN.md prop #3): "this is being edited" -->
		<p class="bbox-wrap">
			<span class="bbox">
				{r ? 'Editing' : 'New renewal'}
				<i class="h tl" aria-hidden="true"></i><i class="h tr" aria-hidden="true"></i>
				<i class="h bl" aria-hidden="true"></i><i class="h br" aria-hidden="true"></i>
			</span>
		</p>
		{#if r}<input type="hidden" name="id" value={r.id} />{/if}
		<div class="fields">
			<label class="field wide">
				<span>Name</span>
				<input name="title" value={r?.title ?? ''} maxlength="80" placeholder="Driving licence, Maybank Visa, ajamlab.my…" required />
			</label>
			<div class="field">
				<span>Expires on</span>
				<WheelDate name="expires_on" value={r?.expires_on} required years={20} label="Expires on" />
			</div>
			<label class="field">
				<span>Renews</span>
				<select name="cycle_months">
					{#each CYCLES as c (c.months)}
						<option value={c.months} selected={(r?.cycle_months ?? 12) === c.months}>{c.label}</option>
					{/each}
				</select>
			</label>
			<label class="field">
				<span>Category</span>
				<select name="category_id">
					<option value="" selected={(r ? r.category_id : presetCat) === null}>No category</option>
					{#each data.categories as c (c.id)}
						<option value={c.id} selected={(r ? r.category_id : presetCat) === c.id}>{c.name}</option>
					{/each}
				</select>
			</label>
			<label class="field wide">
				<span>Note <em>(optional)</em></span>
				<input name="notes" value={r?.notes ?? ''} maxlength="300" placeholder="Renew at JPJ / auto-debit / registrar…" />
			</label>
		</div>
		<div class="actions">
			<button type="button" class="btn" onclick={close}>Cancel</button>
			<button class="btn primary"><Check size={16} aria-hidden="true" /> {r ? 'Save' : 'Add'}</button>
		</div>
	</form>
{/snippet}

{#snippet catForm(c: C | null, close: () => void)}
	<form
		class="cform"
		method="POST"
		action={c ? '?/saveCategory' : '?/addCategory'}
		use:enhance={closeOnSuccess(close)}
	>
		{#if c}<input type="hidden" name="id" value={c.id} />{/if}
		<label class="sr-only" for="cat-{c?.id ?? 'new'}">Category name</label>
		<input id="cat-{c?.id ?? 'new'}" class="input" name="name" value={c?.name ?? ''} maxlength="40" placeholder="Category name" required />
		<fieldset class="swatches">
			<legend class="sr-only">Colour</legend>
			{#each CATEGORY_COLORS as col (col)}
				<label class="sw pastel-{col}" title={col}>
					<input type="radio" name="color" value={col} checked={(c?.color ?? 'mustard') === col} />
					<span class="sr-only">{col}</span>
				</label>
			{/each}
		</fieldset>
		<button type="button" class="btn small" onclick={close}>Cancel</button>
		<button class="btn small primary">{c ? 'Save' : 'Add'}</button>
	</form>
{/snippet}

<!-- hero: one type collage per screen (DESIGN.md) -->
<header class="hero">
	<h1 class="collage" aria-label="Nothing expires by surprise.">
		<span class="l1" aria-hidden="true"><span class="lead">Nothing</span><span class="punch">expires</span></span>
		<span class="l2" aria-hidden="true">
			<span class="sel">
				<i class="caret s"></i><em>by surprise.</em><i class="caret e"></i>
			</span>
		</span>
	</h1>
	<p class="sub">
		Licences, bank cards, domains, subscriptions. The bar runs down as the date gets close.
		Hit <strong>Renewed</strong> and it starts again.
	</p>
	<p class="summary">
		<span class="px">{stats.soon}</span> due in the next {SOON_DAYS} days
		{#if stats.expired}<span class="sep">·</span><span class="px hot">{stats.expired}</span> expired{/if}
		<span class="sep">·</span><span class="px">{stats.total}</span> tracked
	</p>
	<div class="toolbar">
		<button class="btn primary" onclick={() => ((adding = { category: null }), (editing = null))}>
			<Plus size={16} aria-hidden="true" /> Add renewal
		</button>
		<button class="btn" onclick={() => (addingCat = true)}><Plus size={16} aria-hidden="true" /> Category</button>
	</div>
</header>

{#if addingCat}
	<div class="catnew">{@render catForm(null, () => (addingCat = false))}</div>
{/if}

{#if adding && adding.category === null}
	<div class="newpanel">{@render renewalForm(null, null, () => (adding = null))}</div>
{/if}

{#each groups as g (g.cat?.id ?? 'none')}
	<section class="group" aria-labelledby="g-{g.cat?.id ?? 'none'}">
		{#if g.cat && editingCat === g.cat.id}
			<div class="ghead">
				{@render catForm(g.cat, () => (editingCat = null))}
				<form
					method="POST"
					action="?/removeCategory"
					use:enhance={confirmFirst(
						`Delete the "${g.cat.name}" category? Its ${g.items.length} item(s) stay and move to "No category".`
					)}
				>
					<input type="hidden" name="id" value={g.cat.id} />
					<button class="btn small danger"><Trash2 size={14} aria-hidden="true" /> Delete category</button>
				</form>
			</div>
		{:else}
			<div class="ghead">
				<h2 id="g-{g.cat?.id ?? 'none'}" class="gtitle">
					<span class="tag pastel-{g.cat?.color ?? 'sky'}">{g.cat?.name ?? 'No category'}</span>
					<span class="count">{g.items.length}</span>
				</h2>
				{#if g.cat}
					{@const cat = g.cat}
					<div class="gtools">
						<button class="round" aria-label="Rename {cat.name}" title="Edit category" onclick={() => (editingCat = cat.id)}>
							<Pencil size={15} aria-hidden="true" />
						</button>
						<button
							class="round solid"
							aria-label="Add to {cat.name}"
							title="Add to {cat.name}"
							onclick={() => ((adding = { category: cat.id }), (editing = null))}
						>
							<Plus size={16} aria-hidden="true" />
						</button>
					</div>
				{/if}
			</div>
		{/if}

		{#if g.cat && adding?.category === g.cat.id}
			{@const cid = g.cat.id}
			<div class="newpanel">{@render renewalForm(null, cid, () => (adding = null))}</div>
		{/if}

		{#if g.items.length}
			<div class="cards">
				{#each g.items as r (r.id)}
					{@const v = view(r)}
					<article class="r card {v.state}" class:editing={editing === r.id}>
						{#if editing === r.id}
							{@render renewalForm(r, null, () => (editing = null))}
						{:else}
							<div class="rtop">
								<div class="rname">
									<h3>{r.title}</h3>
									{#if r.notes}<p class="note">{r.notes}</p>{/if}
								</div>
								<div class="menu-wrap">
									<button
										class="round"
										aria-label="Actions for {r.title}"
										aria-haspopup="menu"
										aria-expanded={menu === r.id}
										onclick={() => (menu = menu === r.id ? null : r.id)}
									>
										<Ellipsis size={18} aria-hidden="true" />
									</button>
									{#if menu === r.id}
										<!-- floating pill context menu (DESIGN.md prop #4) -->
										<div class="pillmenu" role="menu" aria-label="Actions for {r.title}">
											<form method="POST" action="?/renew" use:enhance={() => async ({ update }) => { menu = null; await update(); }}>
												<input type="hidden" name="id" value={r.id} />
												<button role="menuitem"><RefreshCw size={14} aria-hidden="true" /> Renewed</button>
											</form>
											<span class="div" aria-hidden="true"></span>
											<button role="menuitem" onclick={() => ((editing = r.id), (menu = null), (adding = null))}>
												<Pencil size={14} aria-hidden="true" /> Edit
											</button>
											<span class="div" aria-hidden="true"></span>
											<form method="POST" action="?/remove" use:enhance={confirmFirst(`Delete "${r.title}"? This can't be undone.`)}>
												<input type="hidden" name="id" value={r.id} />
												<button role="menuitem" class="end" aria-label="Delete"><Trash2 size={15} aria-hidden="true" /></button>
											</form>
										</div>
									{/if}
								</div>
							</div>

							<p class="left {v.state}" aria-hidden="true">
								{#if v.daysLeft > 1}<b>{v.daysLeft}</b> days left
								{:else if v.daysLeft === 1}<b>1</b> day left
								{:else if v.daysLeft === 0}<b>Today</b> last day
								{:else}<b>Expired</b> {leftHint(v.daysLeft)}{/if}
							</p>

							<SegmentBar value={v.left} tone={v.state} ariaLabel={v.aria} />

							<p class="meta">
								<span>{v.state === 'expired' ? 'Expired' : 'Expires'} {longDate(r.expires_on)}</span>
								<span>{cycleLabel(r.cycle_months)}</span>
							</p>
						{/if}
					</article>
				{/each}
			</div>
		{:else if !(g.cat && adding?.category === g.cat.id)}
			{@const cat = g.cat}
			<button class="empty slot" onclick={() => ((adding = { category: cat?.id ?? null }), (editing = null))}>
				<Plus size={16} aria-hidden="true" /> Nothing here yet. Add the first one.
			</button>
		{/if}
	</section>
{/each}

{#if groups.length === 0}
	<p class="empty">No categories yet. Add one to start tracking.</p>
{/if}

<style>
	/* ---------- hero collage ---------- */
	.hero {
		margin: 8px 0 28px;
	}
	.collage {
		display: flex;
		flex-direction: column;
		line-height: 0.9;
		letter-spacing: normal;
		font-stretch: normal;
		font-weight: 400;
	}
	.l1 {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0 14px;
	}
	.lead {
		font-family: var(--font-body);
		font-weight: 300;
		font-size: clamp(30px, 4.6vw, 52px);
		letter-spacing: -0.04em;
	}
	.punch {
		font-family: var(--font-serif-black);
		font-weight: 900;
		font-variation-settings: 'opsz' 144;
		font-size: clamp(64px, 11vw, 132px);
		letter-spacing: -0.05em;
	}
	.l2 {
		display: block;
		margin-top: -0.05em;
		padding-left: clamp(16px, 8vw, 120px);
	}
	/* selection highlight + caret handles (DESIGN.md prop #2) */
	.sel {
		position: relative;
		display: inline-block;
		padding: 0 8px;
		background: linear-gradient(var(--select), var(--select)) no-repeat left / 100% 72%;
		background-position: 0 60%;
		animation: sel 500ms 200ms ease-out both;
	}
	.sel em {
		font-size: clamp(52px, 8.5vw, 104px);
		letter-spacing: -0.03em;
	}
	@keyframes sel {
		from {
			background-size: 0% 72%;
		}
	}
	.caret {
		position: absolute;
		top: 16%;
		bottom: 8%;
		width: 2px;
		background: var(--ink);
	}
	.caret::after {
		content: '';
		position: absolute;
		left: 50%;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--ink);
		transform: translateX(-50%);
	}
	.caret.s {
		left: 0;
	}
	.caret.s::after {
		bottom: -6px;
	}
	.caret.e {
		right: 0;
	}
	.caret.e::after {
		top: -6px;
	}
	.sub {
		max-width: 52ch;
		margin: 20px 0 0;
		color: var(--text-muted);
	}
	.summary {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		margin: 14px 0 0;
		font-size: 14px;
	}
	.px {
		display: inline-grid;
		place-items: center;
		min-width: 30px;
		height: 30px;
		padding: 0 6px;
		border-radius: 8px;
		background: var(--mustard);
		color: #121212;
		font-family: var(--font-pixel);
		font-size: 16px;
	}
	.px.hot {
		background: var(--danger);
		color: #fff;
	}
	.sep {
		color: var(--text-muted);
		margin: 0 4px;
	}
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 20px;
	}

	/* ---------- groups ---------- */
	.group {
		margin-top: 34px;
	}
	.ghead {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 10px;
		margin-bottom: 14px;
	}
	.gtitle {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 24px;
	}
	.tag {
		display: inline-block;
		padding: 6px 16px 8px;
		border-radius: 999px;
		border: 1.5px solid #121212;
		transform: rotate(-1.5deg);
	}
	.count {
		font-family: var(--font-pixel);
		font-size: 14px;
		color: var(--text-muted);
	}
	.gtools {
		display: flex;
		gap: 8px;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
		gap: 14px;
	}
	.slot {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: center;
		gap: 8px;
		background: transparent;
		font: inherit;
		cursor: pointer;
	}
	.slot:hover {
		border-color: var(--ink);
		color: var(--text);
	}

	/* ---------- renewal card ---------- */
	.r {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 18px 18px 16px;
		transition: transform 200ms ease;
	}
	.r:not(.editing):hover {
		transform: translateY(-2px);
	}
	.r.expired {
		border-color: var(--danger);
	}
	.rtop {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 10px;
	}
	.rname {
		min-width: 0;
	}
	h3 {
		font-size: 21px;
		font-weight: 750;
		overflow-wrap: anywhere;
	}
	.note {
		margin: 4px 0 0;
		font-size: 13px;
		color: var(--text-muted);
		overflow-wrap: anywhere;
	}
	.meta {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 4px 12px;
		margin: 0;
		font-family: var(--font-mono);
		font-size: 11.5px;
		color: var(--text-muted);
	}
	/* big "80 days left": the number is the headline, the bar backs it up */
	.left {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin: -4px 0 -6px;
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 700;
		color: var(--text-muted);
	}
	.left b {
		font-family: var(--font-display);
		font-size: 40px;
		font-weight: 800;
		line-height: 1;
		letter-spacing: -0.02em;
		color: var(--heat-3);
	}
	.left.soon b {
		color: var(--orange);
	}
	.left.urgent,
	.left.expired,
	.left.urgent b,
	.left.expired b {
		color: var(--danger);
	}

	/* ---------- pill context menu ---------- */
	.menu-wrap {
		position: relative;
		flex: none;
	}
	.pillmenu {
		position: absolute;
		top: calc(100% + 8px);
		right: -4px;
		z-index: 4;
		display: flex;
		align-items: center;
		padding: 5px;
		border-radius: 999px;
		background: var(--surface);
		border: 1px solid var(--border);
		box-shadow: var(--shadow-lift);
		white-space: nowrap;
		animation: pop 160ms ease-out;
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: translateY(-4px) scale(0.96);
		}
	}
	.pillmenu form {
		display: contents;
	}
	.pillmenu button {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 36px;
		padding: 0 14px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
	}
	.pillmenu button:hover {
		background: var(--surface-2);
	}
	.pillmenu button.end {
		width: 36px;
		padding: 0;
		justify-content: center;
		background: var(--surface-2);
		color: var(--danger);
		margin-left: 4px;
	}
	.pillmenu .div {
		width: 1px;
		height: 20px;
		background: var(--border);
	}

	/* ---------- forms ---------- */
	.newpanel {
		margin: 0 0 16px;
		padding: 20px;
		border-radius: var(--radius);
		background: var(--sand);
		border: 1px solid var(--border);
	}
	.bbox-wrap {
		margin: 2px 0 14px;
	}
	/* design-tool bounding box (DESIGN.md prop #3) */
	.bbox {
		position: relative;
		display: inline-block;
		padding: 2px 8px;
		outline: 1px dashed var(--text);
		font-family: var(--font-display);
		font-size: 20px;
		font-weight: 750;
		font-stretch: 80%;
	}
	.h {
		position: absolute;
		width: 7px;
		height: 7px;
		background: var(--self);
		border: 1px solid var(--ink);
	}
	.tl { top: -4px; left: -4px; }
	.tr { top: -4px; right: -4px; }
	.bl { bottom: -4px; left: -4px; }
	.br { bottom: -4px; right: -4px; }
	.fields {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 12px;
	}
	.field.wide {
		grid-column: 1 / -1;
	}
	.field span em {
		font-size: 1em;
		color: var(--text-muted);
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 14px;
	}
	.cform {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.cform .input {
		width: 220px;
		max-width: 100%;
	}
	.catnew {
		margin: 0 0 16px;
		padding: 14px 16px;
		border-radius: var(--radius);
		border: 1.5px dashed var(--border);
	}
	.swatches {
		display: flex;
		gap: 6px;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.sw {
		position: relative;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		border: 1.5px solid #121212;
		cursor: pointer;
	}
	.sw input {
		position: absolute;
		inset: 0;
		opacity: 0;
		margin: 0;
		cursor: pointer;
	}
	.sw:has(input:checked) {
		outline: 2.5px solid var(--ink);
		outline-offset: 2px;
	}
	.sw:has(input:focus-visible) {
		outline: 2.5px solid var(--select-handle);
		outline-offset: 2px;
	}

	@media (max-width: 640px) {
		.fields {
			grid-template-columns: 1fr 1fr;
		}
		.fields .field:nth-child(2) {
			grid-column: 1 / -1;
		}
		.pillmenu button {
			padding: 0 11px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sel,
		.pillmenu {
			animation: none;
		}
	}
</style>
