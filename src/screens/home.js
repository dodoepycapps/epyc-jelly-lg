import { h, fill, picture } from '../dom.js';
import { t, clock } from '../i18n.js';
import * as api from '../api.js';
import * as nav from '../nav.js';
import * as f from '../format.js';
import { pill, wide, poster, shelf, backdrop, facts, badgeRow, choose } from '../ui.js';
import { open, menu, supported, actions } from '../open.js';
import { gridScreen, searchScreen } from './grid.js';
import { profileScreen } from './profile.js';

/** Libraries of the account, shared by the bar at the top of every screen. */
const store = { views: [] };

/** Pill tab bar with the libraries, search and the profile button. */
export function topbar(selected) {
	const tabs = h('div', { class: 'tabs', 'data-row': '1' },
		pill(t('home'), { key: 'tab-home', prominent: !selected, click: () => nav.home() }),
		store.views.map(view => pill(view.Name, {
			key: 'tab-' + view.Id, prominent: selected === view.Id,
			click() {
				if (selected === view.Id) return;
				const screen = gridScreen({ library: view, title: view.Name });
				if (selected) nav.replace(screen);
				else nav.push(screen);
			},
		})));
	const time = h('div', { class: 'clock' }, clock(new Date()));
	const timer = setInterval(() => {
		if (document.contains(time)) time.textContent = clock(new Date());
		else clearInterval(timer);
	}, 10000);
	return h('div', { class: 'topbar' }, tabs, h('div', { class: 'actions' }, h('div', { class: 'row gap' },
		pill('', { key: 'tab-search', icon: 'search', round: true, click: () => nav.push(searchScreen()) }),
		pill((api.state.session.userName.charAt(0) || '?').toUpperCase(), { key: 'tab-profile', click: () => nav.push(profileScreen()) })), time));
}

/** Logo or title, facts and synopsis of the highlighted title. */
export function hero(it, cls) {
	const logo = api.img.logo(it);
	return [
		logo ? picture(logo, 'logo') : h('div', { class: 'display two' }, f.title(it)),
		it.Type === 'Episode' && h('div', { class: cls || 'strong one' }, f.subtitle(it)),
	];
}

export function homeScreen() {
	const back = backdrop();
	const bar = h('div'), top = h('div', { class: 'hero' }), rows = h('div', { class: 'shelves', 'data-scroll': '1' });
	const screen = { el: nav.screenEl('home', back.el, bar, top, rows) };
	let highlighted = null, signature = null, loading = false, leaving = false;

	function highlight(it) {
		if (highlighted === it) return;
		highlighted = it;
		back.show(api.img.backdrop(it));
		top.classList.remove('swap');
		fill(top, hero(it), facts(it, f.remaining(it)), badgeRow(it), it.Overview && h('div', { class: 'dim two' }, it.Overview));
		void top.offsetWidth;
		top.classList.add('swap');
	}
	const cards = (list, make, prefix) => list.map((it, i) => make(it, {
		key: prefix + it.Id, auto: i === 0, focus: () => highlight(it), click: () => open(it), hold: () => menu(it, load),
	}));

	async function load() {
		if (loading) return;
		loading = true;
		try {
			const [views, going, following] = await Promise.all([api.views(), api.resume().catch(() => []), api.nextUp().catch(() => [])]);
			store.views = views.filter(supported);
			const started = going.map(i => i.Id);
			const next = following.filter(i => started.indexOf(i.Id) < 0);
			const latest = await Promise.all(store.views.map(v => (v.CollectionType === 'boxsets' ? [] : api.latest(v.Id).catch(() => []))));
			// Nothing changed since the last visit: the screen stays as it is
			const now = JSON.stringify([store.views.map(v => v.Id), going, next, latest]);
			if (now === signature) return;
			signature = now;
			const shelves = [];
			if (going.length) shelves.push(shelf(t('continue_watching'), cards(going, wide, 'cw-')));
			if (next.length) shelves.push(shelf(t('next_up'), cards(next, wide, 'nu-')));
			store.views.forEach((v, i) => {
				if (latest[i].length) shelves.push(shelf(t('recently_added_in', v.Name), cards(latest[i], poster, 'l-' + v.Id + '-')));
			});
			nav.redraw(screen, bar, topbar(null));
			if (!shelves.length) shelves.push(h('div', { class: 'dim', style: { padding: '48px 96px' } }, t('nothing_in_progress_right_now_your_libraries')));
			nav.redraw(screen, rows, shelves);
			// The first card opens the screen, not the tab that was drawn before it
			const first = rows.querySelector('[data-auto]');
			if (first && !highlighted) nav.focusOn(screen, first);
		} catch (e) {
			if (!signature && api.state.session) nav.redraw(screen, rows, h('div', { style: { padding: '0 96px' } }, h('div', { class: 'title' }, t('could_not_load_the_home_screen')),
				h('div', { class: 'dim', style: { margin: '24px 0' } }, e.message), pill(t('try_again'), { auto: true, click: load })));
		} finally {
			loading = false;
		}
	}
	screen.shown = load;
	screen.refresh = load;
	// A stray press on Back does not leave the app
	screen.back = () => {
		if (leaving) return;
		leaving = true;
		choose(t('leave_epyc_jelly'), [
			{ label: t('stay'), icon: 'home', click() {} },
			{ label: t('leave'), icon: 'exit', click: () => actions.leave() },
		], { subtitle: t('you_will_go_back_to_the_tv_s_home_screen'), closed() { leaving = false; } });
	};
	fill(rows, h('div', { class: 'shelf' }, h('div', { class: 'cards' }, [1, 2, 3, 4].map(() => h('div', { class: 'card wide' }, h('div', { class: 'art' }))))));
	return screen;
}
