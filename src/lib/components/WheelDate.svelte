<!--
	Date field with scroll wheels (day · month · year).
	Posts YYYY-MM-DD through a hidden input called `name` ('' when empty).
-->
<script lang="ts">
	import { CalendarDays, X } from '@lucide/svelte';
	import WheelPicker from './WheelPicker.svelte';
	import { fromISO, toISO, todayISO } from '#lib/dates.ts';

	let {
		name,
		value = '',
		min = '',
		required = false,
		placeholder = 'No date',
		label = 'Date',
		years = 15,
		size = 'normal'
	}: {
		name: string;
		value?: string | null;
		min?: string;
		required?: boolean;
		placeholder?: string;
		label?: string;
		years?: number;
		size?: 'normal' | 'small';
	} = $props();

	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	// svelte-ignore state_referenced_locally
	let current = $state(value || (required ? min || todayISO() : ''));
	let picker: WheelPicker | undefined = $state();

	// the date the wheels show (falls back to today/min while empty)
	let shown = $derived(fromISO(current || min || todayISO()));
	let y = $derived(shown.getFullYear());
	let m = $derived(shown.getMonth());
	let d = $derived(shown.getDate());

	let firstYear = $derived(Math.min(min ? fromISO(min).getFullYear() : new Date().getFullYear() - 1, y));
	let yearList = $derived(Array.from({ length: years + 2 }, (_, i) => firstYear + i));
	let dayCount = $derived(new Date(y, m + 1, 0).getDate());

	let columns = $derived([
		{ key: 'd', label: 'Day', items: Array.from({ length: dayCount }, (_, i) => i + 1), index: d - 1 },
		{ key: 'm', label: 'Month', items: MONTHS, index: m },
		{ key: 'y', label: 'Year', items: yearList, index: yearList.indexOf(y) }
	]);

	let pretty = $derived(
		current
			? fromISO(current).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
			: ''
	);

	function set(year: number, month: number, day: number) {
		const last = new Date(year, month + 1, 0).getDate();
		let iso = toISO(new Date(year, month, Math.min(day, last)));
		if (min && iso < min) iso = min;
		current = iso;
	}

	function onpick(key: string, i: number) {
		if (key === 'd') set(y, m, i + 1);
		else if (key === 'm') set(y, i, d);
		else set(yearList[i], m, d);
	}

	function today() {
		const t = fromISO(min && min > todayISO() ? min : todayISO());
		set(t.getFullYear(), t.getMonth(), t.getDate());
		setTimeout(() => picker?.snap(true));
	}
</script>

<input type="hidden" {name} value={current} />
<WheelPicker
	bind:this={picker}
	{columns}
	{onpick}
	onopen={() => {
		if (!current) set(y, m, d);
	}}
	text={pretty || placeholder}
	empty={!current}
	{label}
	{size}
	icon={CalendarDays}
	cols="0.8fr 1fr 1.1fr"
>
	{#snippet actions(close)}
		<button type="button" class="lnk" onclick={today}>Today</button>
		{#if !required && current}
			<button
				type="button"
				class="lnk"
				onclick={() => {
					current = '';
					close();
				}}><X size={12} aria-hidden="true" /> Clear</button
			>
		{/if}
		<button type="button" class="done" onclick={close}>Done</button>
	{/snippet}
</WheelPicker>
