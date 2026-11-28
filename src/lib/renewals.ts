// Pure date maths for Renewals (licences, bank cards, domains, subscriptions…).
// A renewal has an expiry date and a cycle in months. The current period is
// (expiry − cycle) → expiry, and the bar shows how much of it is LEFT
// (full right after renewing, empty on expiry day). Colour follows real days left.

import { daysBetween, fromISO, todayISO, toISO } from './dates.ts';

export const CYCLES = [
	{ months: 1, label: 'Monthly' },
	{ months: 3, label: 'Every 3 months' },
	{ months: 6, label: 'Every 6 months' },
	{ months: 12, label: 'Yearly' },
	{ months: 24, label: 'Every 2 years' },
	{ months: 36, label: 'Every 3 years' },
	{ months: 60, label: 'Every 5 years' },
	{ months: 120, label: 'Every 10 years' }
] as const;

export const CATEGORY_COLORS = ['mustard', 'lime', 'study', 'build', 'life', 'self', 'sky'] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export const SOON_DAYS = 30;
export const URGENT_DAYS = 7;

export type RenewalState = 'ok' | 'soon' | 'urgent' | 'expired';

export const cycleLabel = (m: number) =>
	CYCLES.find((c) => c.months === m)?.label ?? `Every ${m} months`;

export const isCycle = (m: number) => CYCLES.some((c) => c.months === m);

/** Add months without JS overflow: 31 Jan + 1 month = 28/29 Feb, not 3 Mar. */
export function addMonthsClamped(iso: string, n: number): string {
	const d = fromISO(iso);
	const day = d.getDate();
	const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
	const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
	t.setDate(Math.min(day, last));
	return toISO(t);
}

export function renewalStatus(expires: string, cycleMonths: number, today = todayISO()) {
	const start = addMonthsClamped(expires, -cycleMonths);
	const total = Math.max(1, daysBetween(start, expires));
	const daysLeft = daysBetween(today, expires);
	const used = Math.min(1, Math.max(0, 1 - daysLeft / total));
	/** what's left of the period: the bar drains like a battery as expiry nears */
	const left = 1 - used;
	const state: RenewalState =
		daysLeft < 0 ? 'expired' : daysLeft <= URGENT_DAYS ? 'urgent' : daysLeft <= SOON_DAYS ? 'soon' : 'ok';
	return { start, daysLeft, used, left, state };
}

/** Expiry after renewing: one cycle later, and always in the future. */
export function nextExpiry(expires: string, cycleMonths: number, today = todayISO()): string {
	let e = addMonthsClamped(expires, cycleMonths);
	for (let i = 0; e <= today && i < 1200; i++) e = addMonthsClamped(e, cycleMonths);
	return e;
}

/** "in 42 days", "tomorrow", "today", "3 days ago" */
export function leftHint(daysLeft: number): string {
	if (daysLeft === 0) return 'today';
	if (daysLeft === 1) return 'tomorrow';
	if (daysLeft === -1) return 'yesterday';
	if (daysLeft < 0) return `${-daysLeft} days ago`;
	return `in ${daysLeft} days`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "12 Mar 2027" */
export function longDate(iso: string): string {
	const d = fromISO(iso);
	return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
