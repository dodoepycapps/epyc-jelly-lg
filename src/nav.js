import { h, fill } from './dom.js';
import { pushLayer, removeLayer, focusFirst, focusedElement, setFocus } from './focus.js';

/** Stack of screens. A screen is { el, shown(), closed(), back(), key() } ; `el` is built once and kept while others cover it. */
const stack = [];
export const current = () => stack[stack.length - 1];
export const depth = () => stack.length;

function put(screen) {
	const covered = current();
	if (covered) covered.el.classList.add('off');
	stack.push(screen);
	document.getElementById('stage').appendChild(screen.el);
	screen.layer = pushLayer({
		node: screen.el, back: () => (screen.back ? screen.back() : pop()),
		key: screen.key && ((code, event) => screen.key(code, event)), pointer: screen.pointer && (() => screen.pointer()),
	});
	if (screen.shown) screen.shown(true);
	if (!focusedElement()) focusFirst(screen.layer);
}
function drop() {
	const screen = stack.pop();
	removeLayer(screen.layer);
	screen.el.remove();
	if (screen.closed) screen.closed();
}
export function push(screen) { put(screen); }
export function replace(screen) {
	drop();
	put(screen);
}
function uncover() {
	const screen = current();
	focusFirst(screen.layer);
	if (screen.shown) screen.shown(false);
}
export function pop() {
	if (stack.length <= 1) return;
	stack[stack.length - 2].el.classList.remove('off');
	drop();
	uncover();
}
export function home() {
	if (stack.length <= 1) return;
	stack[0].el.classList.remove('off');
	while (stack.length > 1) drop();
	uncover();
}
export function reset(screen) {
	while (stack.length) drop();
	put(screen);
}
/** Gives the focus to a screen that finished loading, unless something has it already. */
export function settle(screen) {
	if (current() === screen && !focusedElement()) focusFirst(screen.layer);
}
/** Redraws part of a screen; when that part had the focus, the same element (by its key) gets it back. */
export function redraw(screen, box, ...content) {
	const had = box.contains(focusedElement());
	fill(box, content);
	if (had && current() === screen) focusFirst(screen.layer);
	else settle(screen);
}
export const screenEl = (cls, ...content) => h('div', { class: 'screen ' + cls }, content);
export function focusOn(screen, el) {
	if (current() === screen) setFocus(el);
}
