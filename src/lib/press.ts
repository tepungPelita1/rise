// Global tap feedback: pressed buttons/links dip a little and ease back.
// One delegated pointer listener + Web Animations on the `scale` property, so it
// runs on the compositor and composes with any `transform` a component already
// sets (hover rotations, neo-brutal translate presses). No layout, no reflow loop.
//
// Each element has at most ONE scale animation alive: a new press or release
// always starts from the element's current scale and cancels the previous one,
// so rapid taps never fight or jump.

const TARGET =
	'button, a[href], [role="button"], [role="menuitem"], [role="tab"], summary, label:has(> input[type="checkbox"], > input[type="radio"])';
/** gentle settle: tiny overshoot, no wobble */
const SETTLE = 'cubic-bezier(0.3, 1.25, 0.5, 1)';

/** Bigger elements dip less, so a wide card and a small icon feel the same. */
function depth(el: HTMLElement) {
	const r = el.getBoundingClientRect();
	return Math.max(0.92, 1 - 6 / Math.max(r.width, r.height, 1));
}

export function installPress(): () => void {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)');
	const live = new WeakMap<HTMLElement, Animation>();
	const held = new Map<HTMLElement, { down: number; at: number }>();

	/** stop whatever is running on el, keeping its current scale as the start point */
	function take(el: HTMLElement) {
		const cur = Number(getComputedStyle(el).scale) || 1;
		live.get(el)?.cancel();
		return cur;
	}
	function run(el: HTMLElement, frames: Keyframe[], opts: KeyframeAnimationOptions) {
		const a = el.animate(frames, opts);
		live.set(el, a);
		a.onfinish = () => live.get(el) === a && live.delete(el);
	}

	function onDown(e: PointerEvent) {
		if (reduce.matches || e.button !== 0) return;
		const el = (e.target as Element | null)?.closest<HTMLElement>(TARGET);
		if (!el || el.closest('[data-nopress]') || el.matches(':disabled, [aria-disabled="true"]')) return;
		const down = depth(el);
		const cur = take(el);
		run(el, [{ scale: cur }, { scale: down }], { duration: 90, easing: 'ease-out', fill: 'forwards' });
		held.set(el, { down, at: performance.now() });
	}

	function onUp() {
		for (const [el, h] of held) {
			const cur = take(el);
			// a quick tap may not have reached the bottom yet: finish the dip first, then settle
			const short = performance.now() - h.at < 90 && cur > h.down + 0.005;
			run(
				el,
				short
					? [{ scale: cur, easing: 'ease-out' }, { scale: h.down, offset: 0.3, easing: SETTLE }, { scale: 1 }]
					: [{ scale: cur, easing: SETTLE }, { scale: 1 }],
				{ duration: short ? 320 : 260 }
			);
		}
		held.clear();
	}

	document.addEventListener('pointerdown', onDown, { passive: true });
	document.addEventListener('pointerup', onUp, { passive: true });
	document.addEventListener('pointercancel', onUp, { passive: true });
	window.addEventListener('blur', onUp);
	return () => {
		document.removeEventListener('pointerdown', onDown);
		document.removeEventListener('pointerup', onUp);
		document.removeEventListener('pointercancel', onUp);
		window.removeEventListener('blur', onUp);
	};
}
