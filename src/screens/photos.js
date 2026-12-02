import { h, fill, picture } from '../dom.js';
import { t } from '../i18n.js';
import * as api from '../api.js';
import * as nav from '../nav.js';
import { KEY } from '../focus.js';
import { playerScreen } from './player.js';

/** Photos of a folder one by one, or as a slideshow. */
export function photoScreen(folderId, firstId) {
	const legend = h('div', { class: 'legend' });
	const screen = { el: nav.screenEl('photo', legend) };
	let list = [], at = 0, running = false, every = 6, slide, hide;

	function tell() {
		clearTimeout(hide);
		const it = list[at];
		if (!it) return;
		legend.style.display = '';
		fill(legend, h('div', { class: 'strong' }, it.Name), h('div', { class: 'label dim' },
			[t('photo_position', at + 1, list.length), it.Type === 'Video' ? t('play_video_hint') : running ? t('slideshow_stop_hint') : t('slideshow_start_hint'),
				running && t('slideshow_interval', every)].filter(Boolean).join('   ')));
		hide = setTimeout(() => { legend.style.display = 'none'; }, 3500);
	}
	function show() {
		const it = list[at];
		const old = screen.el.querySelector('img');
		if (old) old.remove();
		const next = picture(it.Type === 'Video' ? api.img.landscape(it, 1920) || api.img.primary(it, 1080) : api.img.photo(it));
		if (next) {
			next.loading = 'eager';
			screen.el.insertBefore(next, legend);
		}
		const following = list[(at + 1) % list.length];
		if (following && following.Type === 'Photo') new Image().src = api.img.photo(following);
		tell();
		plan();
	}
	function plan() {
		clearTimeout(slide);
		if (running) slide = setTimeout(() => { if (at + 1 < list.length) move(1); else { at = 0; show(); } }, every * 1000);
	}
	function move(by) {
		const next = at + by;
		if (next < 0 || next >= list.length) return tell();
		at = next;
		show();
	}
	screen.key = code => {
		if (!list.length) return false;
		if (code === KEY.LEFT) move(-1);
		else if (code === KEY.RIGHT) move(1);
		else if (code === KEY.UP || code === KEY.DOWN) {
			every = Math.max(2, Math.min(30, every + (code === KEY.UP ? 1 : -1)));
			tell();
			plan();
		} else if (code === KEY.OK || code === KEY.PLAY || code === KEY.PAUSE) {
			if (list[at].Type === 'Video') {
				running = false;
				plan();
				nav.push(playerScreen(list[at].Id));
			} else {
				running = !running;
				tell();
				plan();
			}
		} else return false;
		return true;
	};
	screen.closed = () => [slide, hide].forEach(clearTimeout);
	api.children(folderId).then(found => {
		list = found.filter(i => i.Type === 'Photo' || i.Type === 'Video');
		at = Math.max(0, list.findIndex(i => i.Id === firstId));
		if (list.length) show();
		else fill(legend, t('no_photo_here'));
	}, e => fill(legend, e.message));
	return screen;
}
