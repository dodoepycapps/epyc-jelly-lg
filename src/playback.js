// One title being played: asks the server how, feeds the <video>, reports the progress.
import * as api from './api.js';
import * as f from './format.js';
import { t } from './i18n.js';
import { settings, setSetting } from './store.js';
import { deviceProfile } from './profile.js';
import { parseVtt } from './subtitles.js';

const speaks = language => s => f.languageCode(s.Language) === language;
function preferredAudio(list) {
	const found = settings.audioLanguage && list.filter(speaks(settings.audioLanguage))[0];
	return found ? found.Index : null;
}
/** null keeps the server's pick, -1 turns subtitles off; full subtitles come before "forced" ones. */
function preferredSubtitle(list) {
	if (!settings.subtitleLanguage) return null;
	if (settings.subtitleLanguage === 'off') return -1;
	const matching = list.filter(speaks(settings.subtitleLanguage));
	const found = matching.filter(s => !s.IsForced)[0] || matching[0];
	return found ? found.Index : null;
}
const isText = s => (s.IsTextSubtitleStream !== undefined ? s.IsTextSubtitleStream : !/pgs|dvd|dvb|xsub/i.test(s.Codec || ''));

/** `events`: ready(), failed(text), changed(), cues(list). */
// Last /Stopped report: screens shown after the player wait for it, so the server already has the position they read
let lastStop = Promise.resolve();
export const stopped = () => Promise.race([lastStop, new Promise(r => setTimeout(r, 2000))]);

export function playback(video, item, events) {
	const p = {
		item, source: null, sources: item.MediaSources || [], audio: null, subtitle: -1, transcoding: null, quality: settings.maxBitrate,
		delay: 0, duration: f.ticksToSeconds(item.RunTimeTicks),
	};
	let session = null, seekTo = null, checked = false, round = 0, denied = false, reporting = null, ended = false;
	const streams = type => f.ofType((p.source && p.source.MediaStreams) || [], type);
	p.audios = () => streams('Audio');
	p.subtitles = () => streams('Subtitle');
	p.videoStream = () => streams('Video')[0];
	p.time = () => (seekTo !== null ? seekTo : video.currentTime || 0);

	const body = () => ({
		ItemId: item.Id, PlaySessionId: session, MediaSourceId: p.source && p.source.Id, AudioStreamIndex: p.audio === null ? undefined : p.audio, SubtitleStreamIndex: p.subtitle,
		PositionTicks: Math.round(p.time() * 1e7), IsPaused: video.paused, IsMuted: false, CanSeek: true, PlayMethod: p.transcoding ? 'Transcode' : 'DirectPlay',
		PlaybackRate: video.playbackRate, VolumeLevel: 100,
	});
	p.report = () => session && !ended && api.report('/Progress', body());

	function stopSession() {
		clearInterval(reporting);
		if (!session) return Promise.resolve();
		const sent = api.report('/Stopped', body());
		lastStop = sent;
		if (p.transcoding) api.stopEncoding(session);
		session = null;
		return sent;
	}
	function unload() {
		video.pause();
		video.removeAttribute('src');
		video.load();
	}

	/** (Re)starts at `at` seconds. `options`: source (id of the version), direct (false: never the file as it is). */
	p.open = async (at, options) => {
		const o = options || {};
		const mine = ++round;
		stopSession();
		unload();
		seekTo = at || 0;
		checked = false;
		const text = p.subtitles().filter(s => s.Index === p.subtitle && isText(s))[0];
		const sourceId = o.source || (p.source && p.source.Id) || undefined;
		let info;
		try {
			const ask = () => api.playbackInfo(item.Id, {
				MaxStreamingBitrate: p.quality * 1000, StartTimeTicks: Math.round(seekTo * 1e7), MediaSourceId: sourceId,
				AudioStreamIndex: p.audio === null ? undefined : p.audio, SubtitleStreamIndex: text ? -1 : p.subtitle,
				DeviceProfile: deviceProfile(p.quality * 1000, { audioTracks: 'audioTracks' in video }),
				EnableDirectPlay: !denied && o.direct !== false, EnableDirectStream: true, EnableTranscoding: true,
				AllowVideoStreamCopy: !o.encode, AllowAudioStreamCopy: !o.encode, AutoOpenLiveStream: true,
			});
			if (!p.source) {
				// The preferred tracks have to be known before asking
				const chosen = p.sources.filter(s => s.Id === sourceId)[0] || p.sources[0];
				if (chosen) {
					p.source = chosen;
					const audio = preferredAudio(p.audios()), subtitle = preferredSubtitle(p.subtitles());
					p.audio = audio !== null ? audio : chosen.DefaultAudioStreamIndex !== undefined ? chosen.DefaultAudioStreamIndex : null;
					p.subtitle = subtitle !== null ? subtitle : chosen.DefaultSubtitleStreamIndex !== undefined ? chosen.DefaultSubtitleStreamIndex : -1;
					return p.open(at, o);
				}
			}
			info = await ask();
		} catch (e) {
			if (mine === round) events.failed(e.message);
			return;
		}
		if (mine !== round) return;
		const source = (info.MediaSources || [])[0];
		if (!source) return events.failed(info.ErrorCode ? t('playback_failed_code', info.ErrorCode) : t('no_playable_source_for_this_title'));
		p.source = source;
		session = info.PlaySessionId;
		const direct = source.SupportsDirectPlay && !denied && o.direct !== false;
		if (!direct && !source.TranscodingUrl) return events.failed(t('no_playable_source_for_this_title'));
		p.transcoding = direct ? null : f.transcodeInfo(source.TranscodingUrl);
		p.duration = f.ticksToSeconds(source.RunTimeTicks || item.RunTimeTicks);
		video.src = direct ? api.directUrl(item.Id, source) : api.mediaUrl(source.TranscodingUrl);
		video.load();
		ended = false;
		const started = video.play();
		// Autoplay may be refused in a desktop browser; a key of the remote starts it then
		if (started) started.catch(() => events.changed());
		api.report('', body());
		reporting = setInterval(() => p.report(), 10000);
		loadSubtitle();
		events.changed();
	};

	function applySeek() {
		if (seekTo > 0 && Math.abs(video.currentTime - seekTo) > 2) video.currentTime = seekTo;
	}
	function applyAudio() {
		const tracks = video.audioTracks, list = p.audios().filter(s => !s.IsExternal);
		if (p.transcoding || !tracks || list.length < 2) return true;
		const at = list.findIndex(s => s.Index === p.audio);
		if (at < 0) return true;
		if (tracks.length !== list.length) return false;
		for (let i = 0; i < tracks.length; i++) tracks[i].enabled = i === at;
		return true;
	}
	const listeners = {
		loadedmetadata() {
			applySeek();
			// The TV does not see the tracks of this file: the server picks the one asked for
			if (!applyAudio() && p.audios()[0].Index !== p.audio) p.open(p.time(), { direct: false });
		},
		playing() {
			// Some TVs forget a position given before the first picture
			if (seekTo !== null && !checked) {
				checked = true;
				applySeek();
				seekTo = null;
			}
			events.ready();
			events.changed();
		},
		pause() {
			p.report();
			events.changed();
		},
		waiting: () => events.changed(),
		seeked: () => p.report(),
		error() {
			if (!session || !video.getAttribute('src')) return;
			const code = video.error ? video.error.code : 0;
			// The TV refused the file: the server converts it, the second time re-encoding everything
			if (!p.transcoding && !denied) {
				denied = true;
				return p.open(p.time());
			}
			if (!p.encoded) {
				p.encoded = true;
				return p.open(p.time(), { encode: true });
			}
			events.failed(t('playback_failed_code', code));
		},
	};
	Object.keys(listeners).forEach(name => video.addEventListener(name, listeners[name]));

	async function loadSubtitle() {
		const stream = p.subtitles().filter(s => s.Index === p.subtitle)[0];
		events.cues([]);
		if (!stream || !isText(stream)) return;
		const wanted = p.subtitle;
		try {
			const raw = await api.text(api.mediaUrl('/Videos/' + item.Id + '/' + p.source.Id + '/Subtitles/' + stream.Index + '/0/Stream.vtt'));
			if (p.subtitle === wanted) events.cues(parseVtt(raw));
		} catch (e) { /* the film goes on without them */ }
	}

	p.setAudio = stream => {
		p.audio = stream.Index;
		const code = f.languageCode(stream.Language);
		if (settings.rememberTracks && code) setSetting('audioLanguage', code);
		if (!p.transcoding && video.audioTracks && applyAudio()) {
			p.report();
			events.changed();
		} else p.open(p.time(), { direct: p.audios()[0].Index === stream.Index ? undefined : false });
	};
	p.setSubtitle = stream => {
		const burnt = s => !!s && !isText(s);
		const before = p.subtitles().filter(s => s.Index === p.subtitle)[0];
		p.subtitle = stream ? stream.Index : -1;
		p.delay = 0;
		const code = stream ? f.languageCode(stream.Language) : 'off';
		if (settings.rememberTracks && code) setSetting('subtitleLanguage', code);
		if (burnt(before) || burnt(stream)) return p.open(p.time());
		loadSubtitle();
		p.report();
		events.changed();
	};
	p.setQuality = kbps => {
		p.quality = kbps;
		p.open(p.time());
	};
	p.setSource = id => {
		p.audio = null;
		p.subtitle = -1;
		p.source = null;
		p.open(p.time(), { source: id });
	};
	p.seek = seconds => {
		const to = Math.max(0, Math.min(seconds, (p.duration || video.duration || seconds) - 1));
		if (seekTo !== null && !checked) seekTo = to;
		else video.currentTime = to;
	};
	p.close = () => {
		round++;
		Object.keys(listeners).forEach(name => video.removeEventListener(name, listeners[name]));
		const sent = stopSession();
		unload();
		return sent;
	};
	/** The film reached its end: its last position is the full duration. */
	p.finish = () => {
		seekTo = p.duration;
		const sent = stopSession();
		ended = true;
		return sent;
	};
	return p;
}
