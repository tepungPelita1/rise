import { db } from './db.ts';
import { addDays, fromISO, todayISO } from '#lib/dates.ts';
import { PRAYERS, type Prayer } from '#lib/ibadah.ts';

type P = string | number | null;
const rows = <T>(sql: string, ...p: P[]) => db.prepare(sql).all(...p) as unknown as T[];
const row = <T>(sql: string, ...p: P[]) => db.prepare(sql).get(...p) as unknown as T | undefined;
const run = (sql: string, ...p: P[]) => db.prepare(sql).run(...p);

/* ---------- solat ---------- */

export function prayersOn(date: string): Record<Prayer, string | null> {
	const out = Object.fromEntries(PRAYERS.map((p) => [p, null])) as Record<Prayer, string | null>;
	for (const r of rows<{ prayer: Prayer; time: string }>(
		`SELECT prayer, time FROM prayer_log WHERE date = ?`,
		date
	))
		out[r.prayer] = r.time;
	return out;
}

export function setPrayer(date: string, prayer: Prayer, time: string) {
	run(
		`INSERT INTO prayer_log (date, prayer, time) VALUES (?, ?, ?)
		 ON CONFLICT (date, prayer) DO UPDATE SET time = excluded.time`,
		date,
		prayer,
		time
	);
}

export function clearPrayer(date: string, prayer: Prayer) {
	run(`DELETE FROM prayer_log WHERE date = ? AND prayer = ?`, date, prayer);
}

/* ---------- mengaji ---------- */

export function mengajiOn(date: string) {
	return row<{ note: string }>(`SELECT note FROM mengaji_log WHERE date = ?`, date) ?? null;
}

export function setMengaji(date: string, note: string) {
	run(
		`INSERT INTO mengaji_log (date, note) VALUES (?, ?)
		 ON CONFLICT (date) DO UPDATE SET note = excluded.note`,
		date,
		note
	);
}

export function clearMengaji(date: string) {
	run(`DELETE FROM mengaji_log WHERE date = ?`, date);
}

/** Dates (YYYY-MM-DD) with mengaji in the last `days` days. */
export function mengajiDays(end = todayISO(), days = 28) {
	return rows<{ date: string }>(
		`SELECT date FROM mengaji_log WHERE date BETWEEN ? AND ? ORDER BY date`,
		addDays(end, -(days - 1)),
		end
	).map((r) => r.date);
}

/** Days in a row ending today (or yesterday, so the streak survives until tonight). */
export function mengajiStreak(today = todayISO()) {
	const set = new Set(
		rows<{ date: string }>(`SELECT date FROM mengaji_log WHERE date <= ?`, today).map((r) => r.date)
	);
	let d = set.has(today) ? today : addDays(today, -1);
	let n = 0;
	while (set.has(d)) {
		n++;
		d = addDays(d, -1);
	}
	return n;
}

/* ---------- khutbah Jumaat ---------- */

/** The Friday on or before `date`. */
export function lastFriday(date = todayISO()) {
	const back = (fromISO(date).getDay() + 2) % 7; // Fri=5 → 0, Sat → 1, Thu → 6
	return addDays(date, -back);
}

export function khutbahList(limit = 12) {
	return rows<{ date: string; title: string }>(
		`SELECT date, title FROM khutbah ORDER BY date DESC LIMIT ?`,
		limit
	);
}

export function setKhutbah(date: string, title: string) {
	run(
		`INSERT INTO khutbah (date, title) VALUES (?, ?)
		 ON CONFLICT (date) DO UPDATE SET title = excluded.title`,
		date,
		title
	);
}

export function deleteKhutbah(date: string) {
	run(`DELETE FROM khutbah WHERE date = ?`, date);
}

/* ---------- mood calendar (green by default) ---------- */

export type DayMood = 'green' | 'yellow' | 'red';

export function moodDays() {
	return Object.fromEntries(
		rows<{ date: string; mood: DayMood }>(`SELECT date, mood FROM mood_days`).map((r) => [r.date, r.mood])
	) as Record<string, DayMood>;
}

export function setMoodDay(date: string, mood: DayMood) {
	if (mood === 'green') run(`DELETE FROM mood_days WHERE date = ?`, date);
	else
		run(
			`INSERT INTO mood_days (date, mood) VALUES (?, ?)
			 ON CONFLICT (date) DO UPDATE SET mood = excluded.mood`,
			date,
			mood
		);
}
