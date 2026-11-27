import { fail } from '@sveltejs/kit';
import * as repo from '#lib/server/repo.ts';
import { CATEGORY_COLORS, isCycle, longDate, nextExpiry } from '#lib/renewals.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	categories: repo.renewalCategories(),
	renewals: repo.renewals()
});

const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? '').trim().slice(0, max);
const ISO = /^\d{4}-\d{2}-\d{2}$/;

function readRenewal(f: FormData) {
	const title = str(f, 'title', 80);
	const notes = str(f, 'notes', 300);
	const expires_on = str(f, 'expires_on', 10);
	const cycle_months = Number(f.get('cycle_months'));
	const rawCat = str(f, 'category_id', 12);
	const category_id = rawCat ? Number(rawCat) : null;

	if (!title) return { error: 'Give it a name first.' };
	if (!ISO.test(expires_on) || Number.isNaN(Date.parse(expires_on)))
		return { error: 'Pick the date it expires.' };
	if (!isCycle(cycle_months)) return { error: 'Pick how often it renews.' };
	if (category_id !== null && !repo.renewalCategoryExists(category_id))
		return { error: 'That category is gone. Pick another one.' };
	return { value: { title, notes, expires_on, cycle_months, category_id } };
}

function readCategory(f: FormData) {
	const name = str(f, 'name', 40);
	const color = str(f, 'color', 12);
	if (!name) return { error: 'Name the category first.' };
	if (!(CATEGORY_COLORS as readonly string[]).includes(color)) return { error: 'Pick a colour.' };
	return { value: { name, color } };
}

const id = (f: FormData) => Number(f.get('id'));

export const actions: Actions = {
	add: async ({ request }) => {
		const r = readRenewal(await request.formData());
		if (r.error) return fail(400, { message: r.error });
		repo.addRenewal(r.value!);
		return { message: 'Added' };
	},
	save: async ({ request }) => {
		const f = await request.formData();
		const r = readRenewal(f);
		if (r.error) return fail(400, { message: r.error });
		repo.updateRenewal(id(f), r.value!);
		return { message: 'Saved' };
	},
	renew: async ({ request }) => {
		const cur = repo.getRenewal(id(await request.formData()));
		if (!cur) return fail(404, { message: 'Not found.' });
		const next = nextExpiry(cur.expires_on, cur.cycle_months);
		repo.setRenewalExpiry(cur.id, next);
		return { message: `Renewed until ${longDate(next)}` };
	},
	remove: async ({ request }) => {
		repo.deleteRenewal(id(await request.formData()));
		return { message: 'Deleted' };
	},
	addCategory: async ({ request }) => {
		const c = readCategory(await request.formData());
		if (c.error) return fail(400, { message: c.error });
		repo.addRenewalCategory(c.value!.name, c.value!.color);
		return { message: 'Category added' };
	},
	saveCategory: async ({ request }) => {
		const f = await request.formData();
		const c = readCategory(f);
		if (c.error) return fail(400, { message: c.error });
		repo.updateRenewalCategory(id(f), c.value!.name, c.value!.color);
		return { message: 'Category saved' };
	},
	removeCategory: async ({ request }) => {
		repo.deleteRenewalCategory(id(await request.formData()));
		return { message: 'Category deleted' };
	}
};
