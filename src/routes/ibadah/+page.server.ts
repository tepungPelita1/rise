import { fail } from '@sveltejs/kit';
import * as ib from '#lib/server/ibadah.ts';
import { fromISO, todayISO } from '#lib/dates.ts';
import { PRAYERS, type Prayer } from '#lib/ibadah.ts';
import type { Actions, PageServerLoad } from './$types';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A valid past-or-today date from the form/URL, else today. */
function pickDate(v: unknown) {
	const s = String(v ?? '');
	const today = todayISO();
	return ISO.test(s) && s <= today ? s : today;
}

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export const load: PageServerLoad = ({ url }) => {
	const today = todayISO();
	const date = pickDate(url.searchParams.get('d'));
	const friday = ib.lastFriday(today);
	return {
		today,
		date,
		isFriday: fromISO(today).getDay() === 5,
		prayers: ib.prayersOn(date),
		mengaji: ib.mengajiOn(date),
		mengajiDays: ib.mengajiDays(today, 28),
		mengajiStreak: ib.mengajiStreak(today),
		friday,
		khutbah: ib.khutbahList(12),
		moodDays: ib.moodDays()
	};
};

export const actions: Actions = {
	prayer: async ({ request }) => {
		const f = await request.formData();
		const date = pickDate(f.get('date'));
		const prayer = str(f, 'prayer') as Prayer;
		const time = str(f, 'time');
		if (!PRAYERS.includes(prayer)) return fail(400, { message: 'Solat apa tu?' });
		if (!time) {
			ib.clearPrayer(date, prayer);
			return;
		}
		if (!TIME.test(time)) return fail(400, { message: 'Masa tak betul.' });
		ib.setPrayer(date, prayer, time);
	},
	mengaji: async ({ request }) => {
		const f = await request.formData();
		const date = pickDate(f.get('date'));
		if (f.get('off')) ib.clearMengaji(date);
		else ib.setMengaji(date, str(f, 'note').slice(0, 120));
	},
	khutbah: async ({ request }) => {
		const f = await request.formData();
		const date = str(f, 'date');
		if (!ISO.test(date) || fromISO(date).getDay() !== 5 || date > todayISO())
			return fail(400, { message: 'Tarikh mesti hari Jumaat.' });
		const title = str(f, 'title').slice(0, 160);
		if (!title) return fail(400, { message: 'Tulis tajuk khutbah dulu.' });
		ib.setKhutbah(date, title);
		return { message: 'Tajuk khutbah disimpan' };
	},
	khutbahDelete: async ({ request }) => {
		ib.deleteKhutbah(str(await request.formData(), 'date'));
	},
	moodDay: async ({ request }) => {
		const f = await request.formData();
		const date = str(f, 'date');
		const mood = str(f, 'mood') as ib.DayMood;
		if (!ISO.test(date) || date > todayISO() || !['green', 'yellow', 'red'].includes(mood))
			return fail(400, { message: 'Tak boleh tanda hari tu.' });
		ib.setMoodDay(date, mood);
	}
};
