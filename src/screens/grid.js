import { h, fill } from '../dom.js';
import { t } from '../i18n.js';
import * as api from '../api.js';
import * as nav from '../nav.js';
import * as f from '../format.js';
import { focusable } from '../focus.js';
import { pill, poster, badgeRow, choose, field } from '../ui.js';
import { open, menu } from '../open.js';
import { topbar } from './home.js';

const PAGE = 60;
const SORTS = [
	{ label: t('name'), by: 'SortName', order: 'Ascending' },
	{ label: t('recently_added'), by: 'DateCreated', order: 'Descending' },
	{ label: t('release_date'), by: 'PremiereDate', order: 'Descending' },
	{ label: t('top_rated'), by: 'CommunityRating', order: 'Descending' },
	{ label: t('recently_watched'), by: 'DatePlayed', order: 'Descending' },
	{ label: t('random'), by: 'Random', order: 'Ascending' },
];
const FILTERS = [{ label: t('all'), value: '' }, { label: t('unwatched'), value: 'unplayed' }, { label: t('favourites'), value: 'favorites' }];

/** Poster wall of a library, a folder or a person. `source` is { library | children | person, title }. */
export function gridScreen(source) {
	const library = source.library;
	const folder = library || source.children;
	const head = h('div', { class: 'gridhead' }), line = h('div', { class: 'gridfacts' });
	const wall = h('div', { class: 'wall' + (library ? '' : ' full'), 'data-scroll': '1' });
	const letters = library && h('div', { class: 'letters' });
	const screen = { el: nav.screenEl('aurora', topbar(library && library.Id), head, line, wall, letters) };
	let sort = SORTS[0], filter = FILTERS[0], genre = null, letter = null, genres = [];
	let items = [], total = -1, loading = false, error = null, round = 0;

	function drawHead() {
		const count = error || (total < 0 ? t('loading') : total === 0 ? t('nothing_to_show') : total === 1 ? t('one_title', 1) : t('count_titles', total));
		const pick = (title, list, selected, set) => choose(title, list.map(c => ({
			label: c.label, selected: c === selected || c.value === selected,
			click() {
				set(c);
				restart();
			},
		})));
		nav.redraw(screen, head, h('div', { class: 'display one' }, source.title),
			h('div', { class: 'grow one ' + (error ? 'heart' : 'dim'), style: { padding: '24px 32px 0' } }, count),
			library && h('div', { class: 'row gap16' },
				pill(t('sort_choice', sort.label), { key: 'sort', prominent: sort !== SORTS[0], click: () => pick(t('sort_by'), SORTS, sort, c => { sort = c; }) }),
				pill(t('filter_choice', filter.label), { key: 'filter', prominent: filter !== FILTERS[0], click: () => pick(t('show'), FILTERS, filter, c => { filter = c; }) }),
				genres.length > 0 && pill(t('genre_choice', genre || t('all_2')), {
					key: 'genre', prominent: !!genre,
					click: () => pick(t('genre'), [{ label: t('all_2'), value: null }].concat(genres.map(g => ({ label: g, value: g }))), genre, c => { genre = c.value; }),
				})));
	}
	function drawLetters() {
		nav.redraw(screen, letters, ['#'].concat('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')).map(l => focusable('div', {
			key: 'letter-' + l, class: l === letter ? 'on' : '',
			click() {
				letter = letter === l ? null : l;
				drawLetters();
				restart();
			},
		}, l)));
	}
	const card = (it, at) => poster(it, {
		key: 'g-' + it.Id, auto: at === 0, click: () => open(it, folder && folder.Id), hold: () => menu(it),
		focus() {
			fill(line, h('span', { class: 'strong one', style: { maxWidth: '760px' } }, f.title(it)), f.subtitle(it) && h('span', { class: 'dim' }, f.subtitle(it)), badgeRow(it));
			if (at >= items.length - 12) more();
		},
	});
	async function more() {
		if (loading || error || (total >= 0 && items.length >= total)) return;
		loading = true;
		const mine = round;
		try {
			let page;
			const random = sort.by === 'Random';
			if (library) page = await api.library(library, items.length, random ? 120 : PAGE, sort, filter.value, genre, letter);
			else page = { Items: await (source.children ? api.children(source.children.Id) : api.byPerson(source.person)) };
			if (mine !== round) return;
			const known = items.map(i => i.Id);
			const fresh = page.Items.filter(i => known.indexOf(i.Id) < 0);
			const start = items.length;
			items = items.concat(fresh);
			// A random order cannot be paged: every request would shuffle again
			total = !library || random || !fresh.length ? items.length : page.TotalRecordCount;
			fresh.forEach((it, i) => wall.appendChild(card(it, start + i)));
			if (start === 0) firstCard();
		} catch (e) {
			if (mine === round) error = e.message || t('could_not_load');
		} finally {
			if (mine === round) {
				loading = false;
				drawHead();
			}
		}
	}
	let opened = false;
	function firstCard() {
		const first = wall.querySelector('.f');
		if (first && !opened) {
			opened = true;
			nav.focusOn(screen, first);
		}
	}
	function restart() {
		round++;
		items = [];
		total = -1;
		loading = false;
		error = null;
		fill(line);
		fill(wall);
		wall.scrollTop = 0;
		drawHead();
		more();
	}
	if (letters) drawLetters();
	restart();
	if (library) api.genres(library.Id).then(list => { genres = list; drawHead(); }, () => {});
	return screen;
}

export function searchScreen() {
	const wall = h('div', { class: 'wall full', style: { top: '360px' }, 'data-scroll': '1' });
	const hint = h('div', { class: 'dim', style: { marginTop: '20px' } }, t('type_at_least_two_letters'));
	let timer, round = 0, last = null;
	async function search(text) {
		const term = text.trim(), mine = ++round;
		if (term === last) return;
		last = term;
		clearTimeout(timer);
		fill(wall);
		if (term.length < 2) return void (hint.textContent = t('type_at_least_two_letters'));
		timer = setTimeout(async () => {
			const found = await api.search(term).catch(() => []);
			if (mine !== round) return;
			hint.textContent = found.length ? '' : t('no_result_for', term);
			fill(wall, found.map(it => poster(it, { key: 's-' + it.Id, click: () => open(it), hold: () => menu(it) })));
		}, 350);
	}
	const input = field({ key: 'query', auto: true, placeholder: t('film_show_episode'), input: search, done() {} });
	input.style.width = '1040px';
	input.style.marginTop = '24px';
	let first = true;
	return {
		el: nav.screenEl('aurora', h('div', { style: { padding: '64px 96px 0' } }, h('div', { class: 'display' }, t('search')), input, hint), wall),
		shown() {
			if (first) setTimeout(() => input._click(), 350);
			first = false;
		},
	};
}
