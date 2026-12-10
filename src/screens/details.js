import { h, fill, picture } from '../dom.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import * as api from '../api.js';
import * as nav from '../nav.js';
import * as f from '../format.js';
import { focusable } from '../focus.js';
import { pill, poster, shelf, backdrop, facts, badgeRow, line, loader, choose, notice } from '../ui.js';
import { open, menu, play } from '../open.js';
import { gridScreen } from './grid.js';
import { hero } from './home.js';
import { available, openTrailer } from '../trailers.js';
import { stopped } from '../playback.js';

export function detailsScreen(id) {
	const back = backdrop();
	const head = h('div', { class: 'head', 'data-anchor': 'top' });
	const seasonRow = h('div'), list = h('div'), rest = h('div');
	const page = h('div', { class: 'page', 'data-scroll': '1' });
	const waiting = h('div', { class: 'centre' }, loader());
	const screen = { el: nav.screenEl('', back.el, page, waiting) };
	let it = null, next = null, trailer = null, youtube = null, seasons = [], episodes = [], season = null, round = 0;
	const isSeries = () => it.Type === 'Series';
	const seriesId = () => (isSeries() ? it.Id : it.Type === 'Episode' ? it.SeriesId : null);
	// What the main button plays: the episode to watch next for a show, the title itself otherwise
	const target = () => (isSeries() ? next || episodes[0] : it);

	async function toggle(action, key) {
		const value = !(it.UserData && it.UserData[key]);
		it.UserData = Object.assign({}, it.UserData, { [key]: value });
		drawHead();
		await action(it.Id, value).catch(e => notice(e.message));
	}
	function technical(of) {
		const all = f.streams(of), none = () => {};
		const video = f.ofType(all, 'Video')[0];
		choose(t('file_details'), [].concat(
			video ? [{ label: f.join([f.resolution(video), f.range(video) || 'SDR', f.codec(video)], ' · '), detail: t('picture'), click: none }] : [],
			f.ofType(all, 'Audio').map(s => ({ label: f.join([f.languageFlag(s.Language), f.codec(s), f.sound(s)], '  '), detail: s.IsDefault ? t('audio_default') : t('audio'), click: none })),
			f.ofType(all, 'Subtitle').map(s => ({
				label: f.join([f.languageFlag(s.Language), s.Title || (s.Codec || '').toUpperCase()], '  '), click: none,
				detail: f.join([t('subtitles'), s.IsForced && t('forced_2'), s.IsExternal && t('separate_file')], ' · '),
			}))), { subtitle: of.Name });
	}
	function drawHead() {
		const what = target(), resumable = what && f.position(what) > 0;
		const data = it.UserData || {};
		nav.redraw(screen, head, hero(it, 'title two'), facts(it, !isSeries() && f.endsAt(it)), badgeRow(isSeries() ? what || it : it),
			it.Genres && it.Genres.length > 0 && h('div', { class: 'label dim one' }, it.Genres.slice(0, 4).join(' · ')),
			it.Overview && h('div', { class: 'dim five' }, it.Overview),
			h('div', { class: 'buttons gap' },
				what && pill(f.join([resumable ? t('resume') : t('play_2'), isSeries() && f.episodeCode(what)], ' '), { key: 'play', icon: 'play', prominent: true, auto: true, click: () => play(what) }),
				resumable && pill(t('from_the_beginning'), { key: 'restart', icon: 'replay', click: () => play(what, true) }),
				trailer && pill(t('trailer'), { key: 'trailer', icon: 'movie', click: () => play(trailer, true) }),
				!trailer && youtube && pill(t('trailer'), { key: 'trailer', icon: 'movie', click: () => openTrailer(youtube).then(ok => ok || notice(t('no_app_for_trailer'))) }),
				pill(data.Played ? t('watched') : t('mark_watched'), { key: 'played', icon: 'check', prominent: data.Played, click: () => toggle(api.setPlayed, 'Played') }),
				pill('', { key: 'favorite', icon: data.IsFavorite ? 'heart' : 'heartline', prominent: data.IsFavorite, click: () => toggle(api.setFavorite, 'IsFavorite') }),
				f.streams(what || it).length > 0 && pill('', { key: 'technical', icon: 'info', click: () => technical(what || it) })),
			resumable && !isSeries() && h('div', { class: 'label dim' }, f.remaining(what)));
	}
	function drawSeasons() {
		nav.redraw(screen, seasonRow, seasons.length > 0 && h('div', { class: 'seasons', 'data-row': '1' }, seasons.map(s => pill(s.Name, {
			key: 'season-' + s.Id, prominent: s.Id === season,
			click() {
				season = s.Id;
				drawSeasons();
				loadEpisodes();
			},
		}))));
	}
	const episodeRow = e => h('div', { class: 'episode' },
		focusable('div', {
			class: 'main' + (e.Id === it.Id ? ' here' : ''), key: 'ep-' + e.Id, hold: () => menu(e, load),
			focus: () => back.show(api.img.landscape(e, 1920)),
			click() {
				const screenOf = detailsScreen(e.Id);
				if (it.Type === 'Episode') nav.replace(screenOf);
				else nav.push(screenOf);
			},
		},
		h('div', { class: 'still' }, picture(api.img.landscape(e, 480)), icon('play', 60), line(f.progress(e))),
		h('div', { class: 'words' }, h('div', { class: 'strong one' }, f.join([e.IndexNumber != null && e.IndexNumber + '.', e.Name], ' ')),
			h('div', { class: 'label dim one' }, f.join([f.runtime(e.RunTimeTicks), e.CommunityRating && '★ ' + f.decimal(e.CommunityRating), f.remaining(e)], '   ')),
			e.Overview && h('div', { class: 'label dim two' }, e.Overview)),
		f.isPlayed(e) && icon('check', 40)),
		pill('', { key: 'more-' + e.Id, icon: 'more', round: true, click: () => menu(e, load) }));

	async function loadEpisodes() {
		const mine = ++round;
		const found = season && seriesId() ? await api.episodes(seriesId(), season).catch(() => []) : [];
		if (mine !== round) return;
		episodes = found;
		nav.redraw(screen, list, episodes.map(episodeRow));
	}
	function drawRest() {
		const people = (it.People || []).filter(p => p.Name).slice(0, 20);
		const parts = [];
		if (people.length) parts.push(shelf(t('cast'), people.map(p => h('div', { class: 'person' },
			focusable('div', { class: 'face', key: 'person-' + p.Id, click: () => nav.push(gridScreen({ person: p.Id, title: p.Name })) },
				h('span', { class: 'title faint' }, p.Name.charAt(0)), picture(api.img.person(p))),
			h('div', { class: 'label one' }, p.Name), p.Role && h('div', { class: 'caption faint one' }, p.Role)))));
		api.similar(id).catch(() => []).then(others => {
			if (others.length) parts.push(shelf(t('more_like_this'), others.map(o => poster(o, { key: 'sim-' + o.Id, click: () => open(o), hold: () => menu(o) }))));
			// A shelf scrolls like any line of this page: kept in the middle, not stuck to the top
			parts.forEach(p => p.removeAttribute('data-anchor'));
			nav.redraw(screen, rest, parts);
		});
	}
	// Loaded again every time the screen is shown, so progress is fresh after playback
	async function load() {
		try {
			await stopped();
			it = await api.item(id);
			if (seriesId()) {
				const [all, following] = await Promise.all([api.seasons(seriesId()), isSeries() ? api.nextUpFor(id).catch(() => null) : null]);
				seasons = all;
				next = following;
				if (!season) season = it.SeasonId || (next && next.SeasonId) || (seasons[0] && seasons[0].Id);
				await loadEpisodes();
			}
			if (!page.firstChild) {
				fill(page, head, seasonRow, list, rest);
				waiting.remove();
				drawRest();
				api.trailers(id).then(found => {
					trailer = found[0];
					if (trailer) drawHead();
				}, () => {});
				// No trailer file on the server: an online one, or the one of its show for an episode
				const online = it.Type === 'Episode' && it.SeriesId ? api.item(it.SeriesId) : Promise.resolve(it);
				online.then(available).then(found => {
					youtube = found;
					if (youtube && !trailer) drawHead();
				}, () => {});
			}
			if (nav.current() === screen && !list.querySelector('.focused')) back.show(api.img.backdrop(it));
			drawHead();
			drawSeasons();
		} catch (e) {
			if (!it) fill(waiting, h('div', { class: 'dim', style: { marginBottom: '28px' } }, e.message || t('could_not_load')), pill(t('back'), { auto: true, click: () => nav.pop() }));
			nav.settle(screen);
		}
	}
	screen.shown = load;
	return screen;
}
