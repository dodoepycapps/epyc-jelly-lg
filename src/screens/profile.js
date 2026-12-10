/* global VERSION */
import { h } from '../dom.js';
import { t } from '../i18n.js';
import * as api from '../api.js';
import * as nav from '../nav.js';
import { settings, setSetting } from '../store.js';
import { focusable } from '../focus.js';
import { brand, pill, choose } from '../ui.js';
import { languageName } from '../format.js';
import { actions } from '../open.js';

export const QUALITIES = [[200000, t('maximum')], [40000, '4K'], [10000, '1080p'], [4000, '720p'], [1500, '480p']];
const AUDIO = [['', t('server_s_choice')], ['fr', t('french')], ['en', t('english')], ['ja', t('japanese')], ['es', t('spanish')], ['de', t('german')], ['it', t('italian')]];
const SUBTITLES = [['', t('server_s_choice')], ['off', t('off')], ['fr', t('french')], ['en', t('english')], ['es', t('spanish')], ['de', t('german')], ['it', t('italian')]];
export const SIZES = [[0.036, t('small')], [0.046, t('medium')], [0.058, t('large')], [0.072, t('very_large')]];
export const BACKGROUNDS = [['outline', t('none_outline')], ['dim', t('dark_background')], ['black', t('black_background')]];
const SOURCE = 'https://github.com/dodoepycapps/epyc-jelly-lg';
const PRIVACY = SOURCE + '/blob/main/PRIVACY.md';
const ABOUT = [
	[t('about_independent_title'), t('about_independent')], [t('about_licence_title'), t('about_licence') + '\n' + SOURCE], [t('about_privacy_title'), t('about_privacy') + '\n' + PRIVACY],
	[t('about_content_title'), t('about_content')], [t('about_warranty_title'), t('about_warranty')],
];

/** Account and preferences. */
export function profileScreen() {
	const session = api.state.session;
	const list = h('div', { class: 'list glass', 'data-scroll': '1', 'data-loose': '1' });
	const screen = { el: nav.screenEl('aurora', h('div', { class: 'profile' },
		h('div', { class: 'who', 'data-loose': '1' }, brand(208, 60), h('div', { class: 'display one' }, session.userName), h('div', { class: 'dim one' }, session.serverName),
			h('div', { class: 'label faint one' }, session.server),
			pill(t('sign_out'), { key: 'logout', click() { api.signOut(true); actions.restart(); } }),
			h('div', { class: 'caption faint', style: { padding: 0 } }, t('version_name', VERSION))), list)) };
	const row = (label, detail, value, click, auto) => focusable('div', { class: 'setting', key: 'set-' + label, auto, click },
		h('div', { class: 'grow' }, h('div', { class: 'strong' }, label), detail && h('div', { class: 'label dim' }, detail)), h('div', { class: 'value' }, value));
	const picked = (label, detail, key, choices) => {
		const now = choices.filter(c => c[0] === settings[key])[0];
		return row(label, detail, now ? now[1] : languageName(settings[key]), () => choose(label, choices.map(c => ({
			label: c[1], selected: c === now, click() { setSetting(key, c[0]); draw(); },
		}))));
	};
	const toggle = (label, detail, key) => row(label, detail, settings[key] ? t('yes') : t('no'), () => { setSetting(key, !settings[key]); draw(); });
	const section = text => h('div', { class: 'caption' }, text);
	function draw() {
		nav.redraw(screen, list,
			row(t('refresh_now'), t('refresh_now_detail'), t('refresh_action'), () => nav.home(), true),
			section(t('play_2')),
			picked(t('maximum_quality'), t('above_it_the_server_converts_the_video'), 'maxBitrate', QUALITIES),
			picked(t('preferred_audio_language'), null, 'audioLanguage', AUDIO),
			toggle(t('play_the_next_episode_automatically'), null, 'autoPlayNext'),
			toggle(t('skip_intros_automatically'), t('when_the_server_has_found_them'), 'autoSkipIntro'),
			toggle(t('remember_the_player_s_choices'), t('the_audio_language_or_subtitles_chosen_durin'), 'rememberTracks'),
			section(t('subtitles')),
			picked(t('preferred_subtitles'), null, 'subtitleLanguage', SUBTITLES),
			picked(t('size'), null, 'subtitleSize', SIZES),
			picked(t('background'), null, 'subtitleBackground', BACKGROUNDS),
			section(t('app')),
			row(t('about_title'), t('about_row_hint'), t('view'), () => nav.push(aboutScreen())));
	}
	draw();
	return screen;
}

function aboutScreen() {
	const list = h('div', { class: 'list glass', 'data-scroll': '1' }, h('div', { class: 'setting dim' }, t('about_maker')),
		ABOUT.map(([title, text]) => focusable('div', { class: 'setting' }, h('div', null, h('div', { class: 'section' }, title), h('div', { class: 'dim', style: { whiteSpace: 'pre-line' } }, text)))));
	return { el: nav.screenEl('aurora', h('div', { class: 'profile' }, list)) };
}
