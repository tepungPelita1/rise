<!--
	Time field with scroll wheels (hour · minute · AM/PM).
	Posts 24h HH:MM through a hidden input called `name` ('' when empty).
	With `fillNow`, an empty field starts at the current time (set in the browser).
-->
<script lang="ts">
	import { Clock } from '@lucide/svelte';
	import WheelPicker from './WheelPicker.svelte';

	let {
		name,
		value = '',
		fillNow = false,
		placeholder = '--:--',
		label = 'Time',
		size = 'normal'
	}: {
		name: string;
		value?: string | null;
		fillNow?: boolean;
		placeholder?: string;
		label?: string;
		size?: 'normal' | 'small';
	} = $props();

	const HOURS = Array.from({ length: 12 }, (_, i) => i + 1); // 1..12
	const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
	const PERIODS = ['AM', 'PM'];

	// svelte-ignore state_referenced_locally
	let current = $state(value || '');
	let picker: WheelPicker | undefined = $state();

	const nowHHMM = () => {
		const d = new Date();
		return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
	};

	// browser only: the server clock shouldn't decide "now"
	$effect(() => {
		if (fillNow && !current) current = nowHHMM();
	});

	let hm = $derived((current || nowHHMM()).split(':').map(Number));
	let h24 = $derived(hm[0]);
	let minute = $derived(hm[1]);
	let pm = $derived(h24 >= 12);
	let h12 = $derived(h24 % 12 || 12);

	let columns = $derived([
		{ key: 'h', label: 'Hour', items: HOURS, index: h12 - 1 },
		{ key: 'm', label: 'Minute', items: MINUTES, index: minute },
		{ key: 'p', label: 'AM or PM', items: PERIODS, index: pm ? 1 : 0 }
	]);

	function set(hour12: number, mins: number, isPm: boolean) {
		const h = (hour12 % 12) + (isPm ? 12 : 0);
		current = `${String(h).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
	}

	function onpick(key: string, i: number) {
		if (key === 'h') set(i + 1, minute, pm);
		else if (key === 'm') set(h12, i, pm);
		else set(h12, minute, i === 1);
	}

	let text = $derived(current ? `${h12}:${String(minute).padStart(2, '0')} ${pm ? 'PM' : 'AM'}` : placeholder);

	function now() {
		current = nowHHMM();
		setTimeout(() => picker?.snap(true));
	}
</script>

<input type="hidden" {name} value={current} />
<WheelPicker
	bind:this={picker}
	{columns}
	{onpick}
	onopen={() => {
		if (!current) current = nowHHMM();
	}}
	{text}
	empty={!current}
	{label}
	{size}
	icon={Clock}
>
	{#snippet actions(close)}
		<button type="button" class="lnk" onclick={now}>Now</button>
		<button type="button" class="done" onclick={close}>Done</button>
	{/snippet}
</WheelPicker>
