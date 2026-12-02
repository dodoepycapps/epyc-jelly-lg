import { h, fill, picture } from './dom.js';
import { icon } from './icons.js';
import { focusable, pushLayer, removeLayer, focusFirst, setFocus } from './focus.js';
import { img } from './api.js';
import * as f from './format.js';

export function pill(text, props) {
	const p = props || {};
	const el = focusable('div', Object.assign({}, p, {
		class: 'pill' + (p.prominent ? ' on' : '') + (text ? '' : ' bare') + (p.round ? ' round' : ''), icon: undefined, prominent: undefined, round: undefined,
	}), p.icon && icon(p.icon, 36), text && h('span', null, text));
	return el;
}
export const meta = (text, name) => h('span', { class: 'meta caption' }, name && icon(name, 24), text);
export const line = value => (value === null ? null : h('div', { class: 'line' }, h('i', { style: { width: value * 100 + '%' } })));

export function badgeRow(it) {
	const b = f.badges(it);
	if (!b || (!b.quality.length && !b.languages.length)) return null;
	return h('div', { class: 'row gap12' }, b.quality.map(q => h('span', { class: 'badge' }, q)),
		b.languages.length ? [icon('volume', 30, 'dim'), h('span', null, b.languages.join(' '))] : null);
}
/** Year, rating, runtime, score. */
export const facts = (it, last) => h('div', { class: 'row gap12' },
	it.ProductionYear && meta(it.ProductionYear), it.OfficialRating && meta(it.OfficialRating),
	f.runtime(it.RunTimeTicks) && meta(f.runtime(it.RunTimeTicks), 'time'),
	it.CommunityRating && meta(f.decimal(it.CommunityRating), 'star'), last && h('span', { class: 'label dim' }, last));

const names = it => h('div', { class: 'names' }, h('div', { class: 'strong one' }, f.title(it)), f.subtitle(it) && h('div', { class: 'label faint one' }, f.subtitle(it)));
function seen(it) {
	if (f.isPlayed(it)) return h('div', { class: 'seen' }, icon('check', 28));
	const count = it.UserData && it.UserData.UnplayedItemCount;
	return count > 0 ? h('div', { class: 'seen count' }, count) : null;
}
export const poster = (it, props) => h('div', { class: 'card poster' },
	focusable('div', Object.assign({ class: 'art' }, props), picture(img.poster(it)), seen(it), line(f.progress(it))), names(it));
export const wide = (it, props) => h('div', { class: 'card wide' },
	focusable('div', Object.assign({ class: 'art' }, props), picture(img.landscape(it)), h('div', { class: 'shade' }), f.isPlayed(it) && seen(it), line(f.progress(it))), names(it));
export const shelf = (title, cards) => h('div', { class: 'shelf', 'data-anchor': 'row' }, h('div', { class: 'section' }, title), h('div', { class: 'cards', 'data-row': '1' }, cards));

/** Full screen artwork; follows the focus only once it rests. */
export function backdrop() {
	const el = h('div', { class: 'backdrop' });
	let shown = null, timer;
	function put(url) {
		Array.prototype.forEach.call(el.children, old => {
			old.classList.add('gone');
			setTimeout(() => old.remove(), 500);
		});
		const next = picture(url);
		if (next) el.appendChild(next);
	}
	return {
		el,
		show(url) {
			if (url === shown) return clearTimeout(timer);
			clearTimeout(timer);
			timer = setTimeout(() => { shown = url; put(url); }, shown ? 260 : 0);
		},
	};
}

export function loader() {
	const el = h('div', { class: 'loader' });
	const body = 'M42 41L66 41C70 42.5 73 46 73 50.500L73 72.500C73 77 69.500 80 65 80L43 80C38.500 80 35 77 35 72.500L35 50.500C35 46 38 42.500 42 41Z';
	el.innerHTML = '<svg viewBox="21 22 66 66" width="100%" height="100%"><defs><linearGradient id="jl" x2="0" y2="1"><stop stop-color="#ff4d8d"/><stop offset=".5" stop-color="#c2189b"/><stop offset="1" stop-color="#6a0dad"/></linearGradient>' +
		'<clipPath id="jc"><path d="' + body + '"/></clipPath></defs><g clip-path="url(#jc)"><rect class="jelly" x="30" y="50.500" width="48" height="60" fill="url(#jl)"/></g>' +
		'<path d="M41 38L67 38C72 40 76 44 76 50L76 73C76 79 71 83 65 83L43 83C37 83 32 79 32 73L32 50C32 44 36 40 41 38Z" fill="rgba(255,255,255,.07)" stroke="rgba(255,255,255,.92)" stroke-width="2.200"/>' +
		'<rect x="37" y="26" width="34" height="10" rx="3" fill="#ececf0"/></svg>';
	return el;
}
export function brand(jar, size) {
	const el = h('i');
	const box = h('div', { class: 'jar', style: { zoom: jar / 248 } }, el);
	let frame = 0;
	const timer = setInterval(() => {
		if (!document.contains(el)) return frame > 1 && clearInterval(timer);
		frame = (frame + 1) % 36;
		el.style.backgroundPosition = -(frame % 6) * 248 + 'px ' + -Math.floor(frame / 6) * 248 + 'px';
	}, 100);
	return h('div', { class: 'brand', style: { fontSize: size + 'px', lineHeight: 1.2 } }, box, h('span', null, 'EPYC\u00a0'), h('b', null, 'Jelly'));
}

export function option(o, close) {
	return focusable('div', { class: 'option', auto: o.selected, click() { if (!o.keep && close) close(); o.click(); } }, o.icon && icon(o.icon, 36),
		h('div', { class: 'grow' }, h('div', { class: 'strong two' }, o.label), o.detail && h('div', { class: 'label dim two' }, o.detail)), o.selected && icon('check', 36));
}
/** Panel on the right with a list of choices. Back or a click next to it puts it away. */
export function choose(title, options, props) {
	const p = props || {};
	const rows = h('div', { class: 'choices', 'data-scroll': '1' });
	const panel = h('div', { class: 'panel' }, h('div', { class: 'title two' }, title), p.subtitle && h('div', { class: 'label dim one' }, p.subtitle), rows);
	const node = h('div', { class: 'dialog' }, panel);
	const layer = { node, panel, back: close, outside: close };
	function close() {
		if (!node.parentNode) return;
		removeLayer(layer);
		node.remove();
		if (p.closed) p.closed();
	}
	function draw(list) {
		fill(rows, list.map(o => (o.header ? h('div', { class: 'caption' }, o.header) : option(o, close))));
	}
	draw(options);
	document.getElementById('stage').appendChild(node);
	pushLayer(layer);
	focusFirst(layer);
	return {
		close,
		/** New content, the focus staying on the same line. */
		redraw(list) {
			const at = Array.prototype.indexOf.call(rows.children, rows.querySelector('.focused'));
			setFocus(null);
			draw(list);
			if (rows.children[at]) setFocus(rows.children[at]);
		},
	};
}
export function notice(text) {
	const el = h('div', { class: 'notice strong' }, text);
	document.getElementById('stage').appendChild(el);
	setTimeout(() => el.remove(), 2500);
}

/** A text field: OK opens the keyboard of the TV, Enter on it runs `done`. */
export function field(props) {
	const input = h('input', { type: props.password ? 'password' : 'text', placeholder: props.placeholder, value: props.value, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
	if (props.input) input.addEventListener('input', () => props.input(input.value));
	input._done = props.done;
	const el = focusable('div', { class: 'field', key: props.key, auto: props.auto, click: () => input.focus() }, input);
	el.value = () => input.value;
	return el;
}
