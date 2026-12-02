// Text subtitles: the server hands them over as WebVTT, the app draws them itself.
import { h, fill } from './dom.js';
import { settings } from './store.js';

function seconds(text) {
	const p = text.trim().split(':');
	return p.reduce((sum, n) => sum * 60 + parseFloat(n.replace(',', '.')), 0);
}
const holder = document.createElement('textarea');
function plain(text) {
	// A textarea never runs what it is given: only the entities are decoded
	holder.innerHTML = text.replace(/<[^>]*>/g, '').replace(/\{\\[^}]*\}/g, '').replace(/\\N/gi, '\n');
	return holder.value.trim();
}
export function parseVtt(source) {
	const cues = [];
	source.replace(/\r/g, '').split(/\n\n+/).forEach(block => {
		const lines = block.split('\n');
		const at = lines.findIndex(l => l.indexOf('-->') > 0);
		if (at < 0) return;
		const [from, rest] = lines[at].split('-->');
		const text = plain(lines.slice(at + 1).join('\n'));
		if (text) cues.push({ from: seconds(from), to: seconds(rest.trim().split(/\s/)[0]), text });
	});
	return cues;
}

export function subtitleView() {
	const el = h('div', { class: 'subs' });
	let cues = [], shown = '', raised = false;
	function style() {
		el.className = 'subs ' + settings.subtitleBackground + (raised ? ' up' : '');
		el.style.fontSize = Math.round(settings.subtitleSize * 1080) + 'px';
	}
	style();
	return {
		el, style,
		raise(up) {
			raised = up;
			style();
		},
		set(list) {
			cues = list;
			shown = '';
			fill(el);
		},
		draw(time) {
			const text = cues.length ? cues.filter(c => time >= c.from && time < c.to).map(c => c.text).join('\n') : '';
			if (text === shown) return;
			shown = text;
			fill(el, text && h('span', null, text));
		},
	};
}
