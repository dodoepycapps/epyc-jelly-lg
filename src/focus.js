// Focus of the remote: arrows, OK (short and long), Back, and the pointer of the Magic Remote.
// One element at a time carries the class "focused", inside the top-most layer (screen or panel).
import { h } from './dom.js';

export const KEY = {
	LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 461, PLAY: 415, PAUSE: 19, STOP: 413, REWIND: 412, FORWARD: 417,
};
const layers = [];
export const topLayer = () => layers[layers.length - 1];
let current = null;
export const focusedElement = () => current;

/**
 * Puts a layer on top. `node` limits where the focus may go; `back` is called by the Back key,
 * `key(code, event)` sees every key first and returns true when it used it, `outside` is called by a
 * click of the pointer next to `panel`.
 */
export function pushLayer(layer) {
	layer.previous = current;
	layers.push(layer);
	setFocus(null);
	return layer;
}
export function removeLayer(layer) {
	const at = layers.indexOf(layer);
	if (at < 0) return;
	const top = at === layers.length - 1;
	layers.splice(at, 1);
	if (!top) return;
	setFocus(null);
	if (layer.previous && document.contains(layer.previous)) setFocus(layer.previous);
}

export function setFocus(el, options) {
	if (el === current) return;
	if (current) {
		current.classList.remove('focused');
		if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
	}
	current = el;
	cancelHold();
	if (!el) return;
	el.classList.add('focused');
	const layer = layers.filter(l => l.node.contains(el)).pop();
	if (layer && el.dataset.key) layer.lastKey = el.dataset.key;
	const row = el.closest('[data-row]');
	// A row marked data-keep (the tabs) always gives back its own element
	if (row && !row.dataset.keep && !(options && options.quiet)) row._last = el;
	const pointer = !!(options && options.pointer);
	if (!pointer) reveal(el);
	if (el._focus) el._focus(pointer);
}

// Where each list is going: the next arrow is worked out from there, not from the middle of the slide
const moving = new Map();
function arrive() {
	moving.forEach((to, box) => {
		if (Math.abs(box.scrollLeft - to.left) >= 1 || Math.abs(box.scrollTop - to.top) >= 1) box.scrollTo({ left: to.left, top: to.top, behavior: 'auto' });
	});
	moving.clear();
}
function smooth(box, left, top) {
	if (Math.abs(box.scrollLeft - left) < 1 && Math.abs(box.scrollTop - top) < 1) return void moving.delete(box);
	moving.set(box, { left, top });
	box.scrollTo({ left, top, behavior: 'smooth' });
}
function offsetIn(el, box) {
	let x = 0, y = 0, n = el;
	while (n && n !== box) {
		x += n.offsetLeft;
		y += n.offsetTop;
		n = n.offsetParent;
	}
	return { x, y };
}
/** Rows slide so the focused card settles at the left edge; pages so the focused line stays in view. */
function reveal(el) {
	const row = el.closest('[data-row]');
	if (row) smooth(row, Math.max(0, offsetIn(el, row).x - parseFloat(getComputedStyle(row).paddingLeft)), row.scrollTop);
	const box = el.closest('[data-scroll]');
	if (!box) return;
	const anchor = el.closest('[data-anchor]');
	if (anchor && box.contains(anchor)) return smooth(box, box.scrollLeft, anchor.dataset.anchor === 'top' ? 0 : offsetIn(anchor, box).y);
	const line = row && box.contains(row) ? row : el;
	smooth(box, box.scrollLeft, Math.max(0, offsetIn(line, box).y - (box.clientHeight - line.offsetHeight) / 2));
}

const rectOf = el => {
	const r = el.getBoundingClientRect();
	return { l: r.left, t: r.top, r: r.right, b: r.bottom, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
};
const visible = el => el.getClientRects().length > 0;
const candidates = layer => Array.prototype.filter.call(layer.node.querySelectorAll('.f'), visible);

/** The nearest element in a direction. Elements scrolled out of another list than the current one do not count. */
function neighbour(layer, dir) {
	const from = rectOf(current);
	const box = current.closest('[data-scroll]');
	const loose = !!current.closest('[data-loose]');
	const vertical = dir === KEY.UP || dir === KEY.DOWN;
	const bounds = new Map();
	// Up and down stay above or below the list they start from: the end of a wall of posters does not jump to the alphabet beside it
	const own = vertical && box && rectOf(box);
	let best = null, bestScore = Infinity;
	candidates(layer).forEach(el => {
		if (el === current) return;
		const to = rectOf(el);
		const ahead = dir === KEY.LEFT ? from.l - to.r : dir === KEY.RIGHT ? to.l - from.r : dir === KEY.UP ? from.t - to.b : to.t - from.b;
		// A focused card is a little larger than its place: let neighbours overlap a bit
		if (ahead < -24) return;
		if (dir === KEY.LEFT ? to.x >= from.x : dir === KEY.RIGHT ? to.x <= from.x : dir === KEY.UP ? to.y >= from.y : to.y <= from.y) return;
		if (own && (to.x < own.l || to.x > own.r)) return;
		const other = el.closest('[data-scroll]');
		if (other && other !== box) {
			if (!bounds.has(other)) bounds.set(other, rectOf(other));
			const b = bounds.get(other);
			if (to.y < b.t || to.y > b.b) return;
		}
		const gap = vertical ? Math.max(0, to.l - from.r, from.l - to.r) : Math.max(0, to.t - from.b, from.t - to.b);
		if (!vertical && gap > 0 && !loose) return;
		const centre = vertical ? Math.abs(to.x - from.x) : Math.abs(to.y - from.y);
		const score = Math.max(0, ahead) + gap * 2 + centre * 0.05;
		if (score < bestScore) {
			bestScore = score;
			best = el;
		}
	});
	return best;
}

export function focusFirst(layer) {
	const remembered = layer.lastKey && layer.node.querySelector('[data-key="' + layer.lastKey + '"]');
	const chosen = remembered || layer.node.querySelector('[data-auto]');
	const el = chosen || candidates(layer)[0];
	// The first element taken by default, while a screen loads, is not a choice a row should remember
	if (el) setFocus(el, chosen ? undefined : { quiet: true });
	return el;
}

// Keys

let hold = null, okDown = false;
function cancelHold() {
	if (hold) clearTimeout(hold.timer);
	hold = null;
}
const activate = el => el && el._click && el._click();

function onKeyDown(event) {
	const layer = topLayer();
	if (!layer) return;
	const code = event.keyCode;
	const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
	const back = code === KEY.BACK || code === 27 || (code === 8 && !typing);
	document.body.classList.remove('pointer');
	if (back) {
		event.preventDefault();
		if (typing) document.activeElement.blur();
		else if (!event.repeat && layer.back) layer.back();
		return;
	}
	if (typing) {
		if (code === KEY.OK) {
			event.preventDefault();
			okDown = true;
			const input = document.activeElement;
			input.blur();
			if (input._done) input._done();
			return;
		}
		// Left and right move the cursor of the text
		if (code !== KEY.UP && code !== KEY.DOWN) return;
		document.activeElement.blur();
	}
	const repeat = code === KEY.OK && okDown;
	if (code === KEY.OK) okDown = true;
	if (repeat) return event.preventDefault();
	if (layer.key && layer.key(code, event)) return event.preventDefault();
	if (code >= 37 && code <= 40) {
		event.preventDefault();
		if (!current || !layer.node.contains(current) || !visible(current)) return void focusFirst(layer);
		if (current._arrow && current._arrow(code)) return;
		arrive();
		let next = neighbour(layer, code);
		const row = next && (code === KEY.UP || code === KEY.DOWN) && next.closest('[data-row]');
		if (row && row !== current.closest('[data-row]') && row._last && row.contains(row._last) && visible(row._last)) next = row._last;
		if (next) setFocus(next);
	} else if (code === KEY.OK) {
		event.preventDefault();
		const el = current;
		if (!el) return void focusFirst(layer);
		if (!el._hold) return activate(el);
		hold = { el, timer: setTimeout(() => { hold = null; el._hold(); }, 600) };
	}
}
function onKeyUp(event) {
	if (event.keyCode !== KEY.OK) return;
	okDown = false;
	const pending = hold;
	cancelHold();
	if (pending) activate(pending.el);
}

// Pointer: only a real movement counts, a list scrolling under a still pointer must not steal the focus
let lastX = -1, lastY = -1;
function target(event) {
	const el = event.target.closest && event.target.closest('.f');
	const layer = topLayer();
	return el && layer && layer.node.contains(el) ? el : null;
}
export function startFocus() {
	document.addEventListener('keydown', onKeyDown);
	document.addEventListener('keyup', onKeyUp);
	document.addEventListener('wheel', () => moving.clear(), { passive: true });
	document.addEventListener('mousemove', event => {
		if (event.screenX === lastX && event.screenY === lastY) return;
		lastX = event.screenX;
		lastY = event.screenY;
		document.body.classList.add('pointer');
		const layer = topLayer();
		if (layer && layer.pointer) layer.pointer();
		const el = target(event);
		if (el && el !== current) setFocus(el, { pointer: true });
	});
	document.addEventListener('click', event => {
		const layer = topLayer();
		const el = target(event);
		if (el) {
			setFocus(el, { pointer: true });
			if (el._press) el._press(event);
			else activate(el);
		} else if (layer && layer.outside && !(layer.panel && layer.panel.contains(event.target))) layer.outside();
	});
	// The right button stands for the long press in a desktop browser
	document.addEventListener('contextmenu', event => {
		const el = target(event);
		if (!el || !el._hold) return;
		event.preventDefault();
		el._hold();
	});
}

const OWN = ['click', 'hold', 'focus', 'arrow', 'press', 'key', 'auto'];
/** Makes an element the focus can reach. `click`, `hold`, `focus` and `arrow` react to the remote, `press` to the pointer. */
export function focusable(tag, props, ...children) {
	const rest = {};
	Object.keys(props).forEach(k => OWN.indexOf(k) < 0 && (rest[k] = props[k]));
	const el = h(tag, rest, ...children);
	el.classList.add('f');
	if (props.key) el.dataset.key = props.key;
	if (props.auto) el.dataset.auto = '1';
	['click', 'hold', 'focus', 'arrow', 'press'].forEach(k => { el['_' + k] = props[k]; });
	return el;
}
