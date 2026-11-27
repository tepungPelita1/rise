export const PRAYERS = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak'] as const;
export type Prayer = (typeof PRAYERS)[number];

export const PRAYER_LABEL: Record<Prayer, string> = {
	subuh: 'Subuh',
	zohor: 'Zohor',
	asar: 'Asar',
	maghrib: 'Maghrib',
	isyak: 'Isyak'
};
