import * as repo from '#lib/server/repo.ts';
import { itemActions } from '#lib/server/actions.ts';
import { todayISO } from '#lib/dates.ts';
import { TODAY_LIMIT } from '#lib/types.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const today = todayISO();
	const picks = repo.todayPicks(today);
	return {
		today,
		picks,
		overdue: repo.overdue(today),
		suggestions: picks.length < TODAY_LIMIT ? repo.suggestions(today) : [],
		habits: repo.habits(today),
		focus: repo.getSetting('week_focus'),
		activity: repo.activity(),
		areas: repo.areaStats(today),
		doneWeek: repo.done(today).thisWeek,
		quote: repo.randomQuote(),
		quoteCount: repo.quotes().length
	};
};

export const actions: Actions = {
	...itemActions,
	focus: async ({ request }) => {
		const f = await request.formData();
		repo.setSetting('week_focus', String(f.get('focus') ?? '').trim().slice(0, 140));
	}
};
