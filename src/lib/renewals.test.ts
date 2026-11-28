import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMonthsClamped, nextExpiry, renewalStatus, leftHint } from './renewals.ts';

test('addMonthsClamped keeps month ends', () => {
	assert.equal(addMonthsClamped('2027-01-31', 1), '2027-02-28');
	assert.equal(addMonthsClamped('2028-01-31', 1), '2028-02-29');
	assert.equal(addMonthsClamped('2027-03-31', -1), '2027-02-28');
	assert.equal(addMonthsClamped('2026-11-27', 12), '2027-11-27');
});

test('renewalStatus: used fraction and state', () => {
	const mid = renewalStatus('2027-05-27', 12, '2026-11-26');
	assert.equal(mid.start, '2026-05-27');
	assert.equal(mid.state, 'ok');
	assert.ok(mid.used > 0.45 && mid.used < 0.55, String(mid.used));

	assert.equal(renewalStatus('2026-12-20', 12, '2026-11-27').state, 'soon');
	assert.equal(renewalStatus('2026-12-01', 12, '2026-11-27').state, 'urgent');
	const late = renewalStatus('2026-11-20', 12, '2026-11-27');
	assert.equal(late.state, 'expired');
	assert.equal(late.used, 1);
	assert.equal(late.left, 0);
	assert.ok(Math.abs(mid.left + mid.used - 1) < 1e-9);
	assert.equal(late.daysLeft, -7);
});

test('nextExpiry rolls forward past today', () => {
	assert.equal(nextExpiry('2026-12-10', 12, '2026-11-27'), '2027-12-10');
	assert.equal(nextExpiry('2026-08-15', 1, '2026-11-27'), '2026-12-15');
});

test('leftHint', () => {
	assert.equal(leftHint(0), 'today');
	assert.equal(leftHint(1), 'tomorrow');
	assert.equal(leftHint(-3), '3 days ago');
	assert.equal(leftHint(42), 'in 42 days');
});
