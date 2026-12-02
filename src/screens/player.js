import { h, fill, picture } from '../dom.js';
import { t } from '../i18n.js';
import * as api from '../api.js';
import * as nav from '../nav.js';
import * as f from '../format.js';
import { settings, setSetting } from '../store.js';
import { KEY, focusable, setFocus, focusedElement, topLayer } from '../focus.js';
import { pill, choose, loader } from '../ui.js';
import { playback } from '../playback.js';
import { subtitleView } from '../subtitles.js';
import { QUALITIES, SIZES, BACKGROUNDS } from './profile.js';

const HIDE_AFTER = 4500, SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export function playerScreen(id, fromStart) {
	const video = h('video', { autoplay: true });
	const subs = subtitleView();
	const top = h('div', { class: 'top' }), buttons = h('div', { class: 'buttons2 gap' });
	const now = h('div', { class: 'time label' }), left = h('div', { class: 'time label', style: { textAlign: 'right' } });
	const buffered = h('i'), done = h('i', { class: 'done' }), knob = h('div', { class: 'knob' }), bar = h('div', { class: 'bar' }, buffered, done);
	const seek = focusable('div', { class: 'seek', key: 'seek', auto: true, click: () => toggle(), arrow: code => scrub(code), press: e => jumpTo(e) }, bar, knob);
	const controls = h('div', { class: 'controls hidden' }, top, h('div', { class: 'bottom' }, h('div', { class: 'row' }, now, seek, left), buttons));
	const waiting = h('div', { class: 'centre' }, loader());
	const extra = h('div');
	const screen = { el: nav.screenEl('player', video, subs.el, waiting, extra, controls) };
	let it = null, p = null, visible = false, hider, alive = true, next = null, segments = [], skipped = {}, offer = null, dismissed = false;
	let scrubTo = null, scrubTimer, tick, speed = 1, failed = false;

	const playing = () => !video.paused && !video.ended;
	function toggle() {
		if (video.paused) video.play();
		else video.pause();
	}
	// Controls

	function show(focus) {
		if (failed) return;
		const first = !visible;
		visible = true;
		controls.classList.remove('hidden');
		subs.raise(true);
		placeOffer();
		if (first && topLayer() === screen.layer) setFocus(focus || seek);
		refresh();
		keep();
	}
	function hide() {
		if (!visible) return;
		visible = false;
		controls.classList.add('hidden');
		subs.raise(false);
		placeOffer();
		if (topLayer() === screen.layer) setFocus(offer ? offer.el.querySelector('.f') : null);
	}
	function keep() {
		clearTimeout(hider);
		hider = setTimeout(() => {
			if (playing() && topLayer() === screen.layer && scrubTo === null) hide();
			else keep();
		}, HIDE_AFTER);
	}
	function refresh() {
		if (!p) return;
		const total = p.duration || video.duration || 0, time = scrubTo !== null ? scrubTo : p.time();
		const part = total ? Math.min(100, time / total * 100) + '%' : 0;
		done.style.width = part;
		knob.style.left = part;
		const ranges = video.buffered;
		buffered.style.width = total && ranges.length ? Math.min(100, ranges.end(ranges.length - 1) / total * 100) + '%' : 0;
		now.textContent = f.timecode(time);
		left.textContent = total ? '-' + f.timecode(Math.max(0, total - time)) : '';
	}
	function drawTop() {
		const v = p.videoStream();
		fill(top, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('div', { class: 'title one' }, f.title(it)), f.subtitle(it) && h('div', { class: 'dim one' }, f.subtitle(it))),
			h('div', { class: 'row gap12' }, v && [f.resolution(v), f.range(v)].filter(Boolean).map(x => h('span', { class: 'badge' }, x)),
				h('span', { class: 'badge' }, p.transcoding ? t('transcoding') : t('direct_play')))));
	}
	function drawButtons() {
		const chapters = it.Chapters || [];
		const total = p.duration || 0;
		Array.prototype.forEach.call(bar.querySelectorAll('u'), u => u.remove());
		chapters.slice(1).forEach(c => total && bar.appendChild(h('u', { style: { left: f.ticksToSeconds(c.StartPositionTicks) / total * 100 + '%' } })));
		fill(buttons,
			pill('', { key: 'p-play', icon: video.paused ? 'play' : 'pause', round: true, click: toggle }),
			pill('', { key: 'p-back', icon: 'replay', round: true, click: () => skip(-10) }),
			pill('', { key: 'p-fwd', icon: 'forward', round: true, click: () => skip(30) }),
			next && pill('', { key: 'p-next', icon: 'next', round: true, click: () => playNext() }),
			p.audios().length > 0 && pill(t('audio'), { key: 'p-audio', icon: 'audio', click: audioPanel }),
			pill(t('subtitles'), { key: 'p-subs', icon: 'subtitles', click: subtitlePanel }),
			pill(t('quality'), { key: 'p-quality', icon: 'quality', click: qualityPanel }),
			!p.transcoding && pill(speed === 1 ? t('speed') : speedName(speed), { key: 'p-speed', icon: 'speed', click: speedPanel }),
			chapters.length > 1 && pill(t('chapters'), { key: 'p-chapters', icon: 'chapters', click: chapterPanel }),
			p.sources.length > 1 && pill(t('version'), { key: 'p-version', icon: 'movie', click: versionPanel }),
			pill('', { key: 'p-info', icon: 'info', round: true, click: infoPanel }));
	}
	let drawn = null;
	/** Redraws only what changed, so the focus never jumps. */
	function update() {
		if (!p || !p.source) return;
		const state = [video.paused, !!p.transcoding, !!next, speed, p.source.Id].join();
		if (state === drawn) return;
		drawn = state;
		const key = focusedElement() && buttons.contains(focusedElement()) && focusedElement().dataset.key;
		drawTop();
		drawButtons();
		if (key && topLayer() === screen.layer) setFocus(buttons.querySelector('[data-key="' + key + '"]') || seek);
		if (video.paused) keep();
	}
	// Moving in the film

	function scrub(code) {
		if (code === KEY.DOWN && buttons.firstChild) {
			setFocus(buttons.firstChild);
			return true;
		}
		if (code !== KEY.LEFT && code !== KEY.RIGHT) return false;
		skip(code === KEY.LEFT ? -10 : 30);
		return true;
	}
	function skip(by) {
		if (!p) return;
		const total = p.duration || video.duration || 0;
		scrubTo = Math.max(0, Math.min((scrubTo !== null ? scrubTo : p.time()) + by, Math.max(0, total - 1)));
		show();
		refresh();
		// Several presses make one jump: the server starts converting again at every seek
		clearTimeout(scrubTimer);
		scrubTimer = setTimeout(commit, 450);
	}
	function commit() {
		clearTimeout(scrubTimer);
		if (scrubTo === null || !p) return;
		p.seek(scrubTo);
		scrubTo = null;
		keep();
	}
	function jumpTo(event) {
		const r = bar.getBoundingClientRect();
		scrubTo = Math.max(0, Math.min(1, (event.clientX - r.left) / r.width)) * (p.duration || video.duration || 0);
		commit();
		refresh();
	}
	// Panels

	const restore = () => keep();
	const speedName = v => (v === 1 ? t('normal') : v + '×');
	function audioPanel() {
		choose(t('audio'), f.byLanguage(p.audios(), [settings.audioLanguage]).map(s => ({
			label: f.join([f.languageFlag(s.Language), f.trackTitle(s)], '  '), detail: f.trackDetail(s), selected: s.Index === p.audio, click: () => p.setAudio(s),
		})), { closed: restore });
	}
	function subtitlePanel() {
		const list = () => [{ label: t('off'), selected: p.subtitle < 0, click: () => p.setSubtitle(null) }]
			.concat(f.byLanguage(p.subtitles(), [settings.subtitleLanguage]).map(s => ({
				label: f.join([f.languageFlag(s.Language), f.trackTitle(s)], '  '), detail: f.trackDetail(s), selected: s.Index === p.subtitle, click: () => p.setSubtitle(s),
			})),
			[{ header: t('delay_value', (p.delay > 0 ? '+' : '') + f.decimal2(p.delay) + ' s') },
				{ label: '− ' + f.decimal2(0.25) + ' s', keep: true, click: () => shift(-0.25) }, { label: '+ ' + f.decimal2(0.25) + ' s', keep: true, click: () => shift(0.25) },
				{ header: t('size').toUpperCase() }],
			SIZES.map(s => ({ label: s[1], keep: true, selected: s[0] === settings.subtitleSize, click: () => look('subtitleSize', s[0]) })),
			[{ header: t('background').toUpperCase() }],
			BACKGROUNDS.map(b => ({ label: b[1], keep: true, selected: b[0] === settings.subtitleBackground, click: () => look('subtitleBackground', b[0]) })));
		const panel = choose(t('subtitles'), list(), { closed: restore });
		function shift(by) {
			p.delay = Math.round((p.delay + by) * 100) / 100;
			panel.redraw(list());
		}
		function look(key, value) {
			setSetting(key, value);
			subs.style();
			panel.redraw(list());
		}
	}
	const qualityPanel = () => choose(t('quality'), QUALITIES.map(q => ({ label: q[1], selected: q[0] === p.quality, click: () => p.setQuality(q[0]) })),
		{ subtitle: t('maximum_plays_the_original_file_the_others_m'), closed: restore });
	const speedPanel = () => choose(t('speed'), SPEEDS.map(s => ({
		label: speedName(s), selected: s === speed,
		click() {
			speed = s;
			video.playbackRate = s;
			update();
		},
	})), { closed: restore });
	const chapterPanel = () => choose(t('chapters'), it.Chapters.map((c, i, all) => {
		const at = f.ticksToSeconds(c.StartPositionTicks), end = all[i + 1] ? f.ticksToSeconds(all[i + 1].StartPositionTicks) : Infinity;
		return { label: c.Name || t('chapter_number', i + 1), detail: f.timecode(at), selected: p.time() >= at && p.time() < end, click: () => p.seek(at) };
	}), { closed: restore });
	const versionPanel = () => choose(t('version'), p.sources.map((s, i) => ({
		label: s.Name || t('version_number', i + 1), selected: s.Id === p.source.Id, click: () => p.setSource(s.Id),
	})), { closed: restore });
	function infoPanel() {
		const v = p.videoStream(), a = p.audios().filter(s => s.Index === p.audio)[0], none = () => {};
		const way = !p.transcoding ? [t('direct_play'), t('the_file_plays_as_it_is_with_no_loss_of_qual')]
			: [t('converted_by_the_server_2'), p.transcoding.video ? t('the_picture_is_re_encoded_quality_depends_on') : t('the_original_picture_is_kept_only_the_sound')];
		const list = [{ label: way[0], detail: way[1], click: none }];
		if (v) list.push({ label: f.join([f.resolution(v), f.range(v) || 'SDR', f.codec(v)], ' · '), detail: t('picture'), click: none });
		if (a) list.push({ label: f.join([f.codec(a), f.sound(a)], ' · '), detail: t('audio'), click: none });
		if (p.transcoding && p.transcoding.reasons.length) {
			list.push({ header: t('header_why') });
			p.transcoding.reasons.forEach(r => list.push({ label: r, click: none }));
		}
		choose(f.title(it), list, { subtitle: f.subtitle(it), closed: restore });
	}
	// Skipping intros, next episode

	function setOffer(kind, el, act) {
		if (offer && offer.kind === kind) return;
		if (offer) offer.el.remove();
		offer = el ? { kind, el, act } : null;
		if (el) extra.appendChild(el);
		placeOffer();
		if (!visible && topLayer() === screen.layer) setFocus(el ? el.querySelector('.f') : null);
	}
	function placeOffer() {
		if (offer && offer.kind !== 'next') offer.el.className = 'skip' + (visible ? ' up' : '');
	}
	function watchOffers(time) {
		const total = p.duration;
		const inside = segments.filter(s => (s.Type === 'Intro' || s.Type === 'Recap') && time >= f.ticksToSeconds(s.StartTicks) && time < f.ticksToSeconds(s.EndTicks) - 1)[0];
		if (inside) {
			const go = () => {
				p.seek(f.ticksToSeconds(inside.EndTicks));
				setOffer(null);
			};
			if (settings.autoSkipIntro && !skipped[inside.Id]) {
				skipped[inside.Id] = true;
				return go();
			}
			return setOffer(inside.Id, h('div', { class: 'skip' }, pill(inside.Type === 'Intro' ? t('skip_intro') : t('skip_recap'), { icon: 'forward', prominent: true, click: go })), go);
		}
		const outro = segments.filter(s => s.Type === 'Outro')[0];
		const from = outro ? f.ticksToSeconds(outro.StartTicks) : total - 30;
		if (next && !dismissed && total > 120 && time >= from) {
			return setOffer('next', h('div', { class: 'upnext' }, picture(api.img.landscape(next, 480)),
				h('div', { class: 'grow' }, h('div', { class: 'caption dim', style: { padding: 0 } }, t('next_episode')), h('div', { class: 'strong two', style: { margin: '6px 0 14px' } }, f.join([f.episodeCode(next), next.Name], ' · ')),
					pill(t('play_2'), { icon: 'play', prominent: true, click: playNext }))), playNext);
		}
		setOffer(null);
	}
	function playNext() {
		if (!next) return;
		const target = next;
		next = null;
		nav.replace(playerScreen(target.Id, true));
	}
	video.addEventListener('ended', () => {
		if (!alive || !p) return;
		const sent = p.finish();
		if (next && settings.autoPlayNext) playNext();
		else Promise.race([sent, new Promise(r => setTimeout(r, 1500))]).then(() => alive && nav.pop());
	});

	// Keys of the remote

	screen.key = code => {
		if (failed || !p) return false;
		if (code === KEY.PLAY) { video.play(); show(); return true; }
		if (code === KEY.PAUSE) { video.pause(); show(); return true; }
		if (code === KEY.STOP) { nav.pop(); return true; }
		if (code === KEY.REWIND) { skip(-10); return true; }
		if (code === KEY.FORWARD) { skip(30); return true; }
		if (visible) {
			keep();
			return false;
		}
		if (code === KEY.LEFT || code === KEY.RIGHT) return scrub(code);
		if (code === KEY.UP || code === KEY.DOWN) { show(); return true; }
		if (code === KEY.OK) {
			if (offer) offer.act();
			else {
				toggle();
				show();
			}
			return true;
		}
		return false;
	};
	screen.pointer = () => p && show();
	screen.back = () => {
		if (scrubTo !== null) {
			clearTimeout(scrubTimer);
			scrubTo = null;
			refresh();
		} else if (visible && !failed && !video.paused) hide();
		else if (offer && offer.kind === 'next') {
			dismissed = true;
			setOffer(null);
		} else nav.pop();
	};
	function hidden() {
		if (document.hidden && p && !video.paused) video.pause();
	}
	document.addEventListener('visibilitychange', hidden);
	screen.closed = () => {
		alive = false;
		document.removeEventListener('visibilitychange', hidden);
		[hider, scrubTimer].forEach(clearTimeout);
		clearInterval(tick);
		if (p) p.close();
	};
	function fail(text) {
		failed = true;
		hide();
		setOffer(null);
		fill(waiting, h('div', { class: 'title', style: { marginBottom: '16px' } }, t('playback_failed')), h('div', { class: 'dim', style: { marginBottom: '28px' } }, text), pill(t('back'), { auto: true, click: () => nav.pop() }));
		waiting.style.display = '';
		nav.settle(screen);
		const el = waiting.querySelector('.f');
		if (topLayer() === screen.layer) setFocus(el);
	}
	async function start() {
		try {
			it = await api.item(id);
		} catch (e) {
			return alive && fail(e.message);
		}
		if (!alive) return;
		p = playback(video, it, {
			ready() { waiting.style.display = 'none'; },
			failed: fail,
			changed: update,
			cues: list => subs.set(list),
		});
		video.defaultPlaybackRate = 1;
		tick = setInterval(() => {
			const time = p.time();
			subs.draw(time - p.delay);
			if (!failed && playing()) watchOffers(time);
			waiting.style.display = failed || (video.readyState < 3 && !video.ended && (!video.paused || video.readyState === 0)) ? '' : 'none';
			if (visible) refresh();
		}, 200);
		api.segments(id).then(list => { segments = list; }, () => {});
		if (it.Type === 'Episode' && it.SeriesId) api.episodeAfter(it).then(e => { next = e; update(); }, () => {});
		await p.open(fromStart ? 0 : f.ticksToSeconds(f.position(it)));
		if (alive && !failed) show();
	}
	start();
	return screen;
}
