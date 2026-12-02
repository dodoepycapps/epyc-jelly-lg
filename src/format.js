import { t, lang, clock } from './i18n.js';

const MINUTE = 600000000;
export const ticksToSeconds = ticks => (ticks || 0) / 10000000;

export function runtime(ticks) {
	if (!ticks || ticks <= 0) return null;
	const minutes = Math.floor(ticks / MINUTE), hours = Math.floor(minutes / 60), m = minutes % 60;
	if (hours && m) return hours + ' h ' + m + ' min';
	return hours ? hours + ' h' : Math.max(m, 1) + ' min';
}
export function timecode(seconds) {
	const total = Math.max(0, Math.floor(seconds || 0)), hours = Math.floor(total / 3600), m = Math.floor(total % 3600 / 60);
	const pad = n => ('0' + n).slice(-2);
	return (hours ? hours + ':' + pad(m) : m) + ':' + pad(total % 60);
}
export function episodeCode(it) {
	if (it.Type !== 'Episode' || it.IndexNumber == null) return null;
	return it.ParentIndexNumber != null ? 'S' + it.ParentIndexNumber + ' · E' + it.IndexNumber : t('episode_number', it.IndexNumber);
}
export const position = it => (it.UserData && it.UserData.PlaybackPositionTicks) || 0;
export const isPlayed = it => !!(it.UserData && it.UserData.Played);
export function progress(it) {
	const percent = it.UserData && it.UserData.PlayedPercentage;
	return percent > 0 ? Math.min(1, percent / 100) : null;
}
export function remaining(it) {
	if (!it.RunTimeTicks || position(it) <= 0) return null;
	const minutes = Math.max(1, Math.floor((it.RunTimeTicks - position(it)) / MINUTE));
	return minutes >= 60 ? t('hours_minutes_left', Math.floor(minutes / 60), minutes % 60) : t('minutes_left', minutes);
}
export const endsAt = it => (it.RunTimeTicks ? t('ends_at', clock(new Date(Date.now() + (it.RunTimeTicks - position(it)) / 10000))) : null);
export const title = it => ((it.Type === 'Episode' || it.Type === 'Season') && it.SeriesName) || it.Name || '';
export const join = (parts, by) => parts.filter(Boolean).join(by);
export function subtitle(it) {
	if (it.Type === 'Episode') return join([episodeCode(it), it.Name], ' — ');
	if (it.Type === 'Season') return it.Name;
	const year = it.ProductionYear ? String(it.ProductionYear) : null;
	if (it.Type === 'Series') return join([year, it.ChildCount > 0 && (it.ChildCount === 1 ? t('one_season', 1) : t('seasons', it.ChildCount))], ' · ');
	return year;
}
export const decimal = n => n.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Languages

const THREE = {
	fre: 'fr', fra: 'fr', eng: 'en', jpn: 'ja', spa: 'es', ger: 'de', deu: 'de', ita: 'it', por: 'pt', kor: 'ko', chi: 'zh', zho: 'zh', rus: 'ru',
	dut: 'nl', nld: 'nl', ara: 'ar', swe: 'sv', dan: 'da', nor: 'no', nob: 'no', pol: 'pl', tur: 'tr', hin: 'hi', bul: 'bg', cze: 'cs', ces: 'cs',
	fin: 'fi', gre: 'el', ell: 'el', heb: 'he', hun: 'hu', ind: 'id', rum: 'ro', ron: 'ro', slo: 'sk', slk: 'sk', tha: 'th', ukr: 'uk', vie: 'vi', hrv: 'hr',
};
const COUNTRY = { en: 'gb', ja: 'jp', ko: 'kr', zh: 'cn', ar: 'sa', sv: 'se', da: 'dk', hi: 'in', cs: 'cz', el: 'gr', he: 'il', uk: 'ua', vi: 'vn' };
export function languageCode(code) {
	const lower = (code || '').toLowerCase();
	if (!lower || lower === 'und') return null;
	return THREE[lower] || (lower.length === 3 ? lower : lower.slice(0, 2));
}
// Chromium 79 has no Intl.DisplayNames: the languages the app has a text for are named, others show their code
const NAMES = { fr: () => t('french'), en: () => t('english'), ja: () => t('japanese'), es: () => t('spanish'), de: () => t('german'), it: () => t('italian'), pt: () => t('portuguese') };
export function languageName(code) {
	const two = languageCode(code);
	if (!two) return null;
	if (NAMES[two]) return NAMES[two]();
	if (window.Intl && Intl.DisplayNames) {
		try {
			const name = new Intl.DisplayNames([lang], { type: 'language' }).of(two);
			if (name && name !== two) return name.charAt(0).toUpperCase() + name.slice(1);
		} catch (e) { /* the code itself will do */ }
	}
	return code.toUpperCase();
}
export function languageFlag(code) {
	const two = languageCode(code);
	if (!two) return null;
	if (two.length !== 2 || !Object.keys(THREE).some(k => THREE[k] === two)) return code.toUpperCase();
	return String.fromCodePoint(...(COUNTRY[two] || two).split('').map(c => 0x1F1E6 + c.charCodeAt(0) - 97));
}

// Files

export const streams = it => {
	const own = it.MediaStreams && it.MediaStreams.length ? it.MediaStreams : null;
	return own || (it.MediaSources && it.MediaSources[0] && it.MediaSources[0].MediaStreams) || [];
};
export const ofType = (list, type) => list.filter(s => s.Type === type);
export function resolution(s) {
	const w = s.Width || 0, y = s.Height || 0;
	if (w >= 3800 || y >= 2000) return '4K';
	if (w >= 2500 || y >= 1400) return '1440p';
	if (w >= 1900 || y >= 1000) return '1080p';
	if (w >= 1260 || y >= 700) return '720p';
	return w || y ? 'SD' : null;
}
export function range(s) {
	const r = (s.VideoRangeType || '').toUpperCase();
	if (r.indexOf('INVALID') >= 0) return null;
	if (r.indexOf('DOVI') === 0) return 'Dolby Vision';
	if (r.indexOf('HDR10PLUS') >= 0) return 'HDR10+';
	if (r.indexOf('HDR10') >= 0) return 'HDR10';
	return r.indexOf('HLG') >= 0 ? 'HLG' : null;
}
export function sound(s) {
	const spatial = (s.AudioSpatialFormat || '').toUpperCase();
	const hints = join([s.Profile, s.Title, s.DisplayTitle], ' ').toUpperCase();
	const layout = !s.Channels ? null : { 1: 'Mono', 2: t('stereo'), 6: '5.1', 7: '6.1', 8: '7.1' }[s.Channels] || t('audio_channels', s.Channels);
	const name = (s.Codec || '').toLowerCase();
	if (spatial.indexOf('ATMOS') >= 0 || hints.indexOf('ATMOS') >= 0) return 'Dolby Atmos';
	if (spatial.indexOf('DTSX') >= 0 || /DTS[:-]X/.test(hints)) return 'DTS:X';
	if (name === 'truehd') return join(['TrueHD', layout], ' ');
	if (name === 'dts') return join([hints.indexOf('MA') >= 0 ? 'DTS-HD MA' : 'DTS', layout], ' ');
	return layout;
}
const CODECS = { hevc: 'HEVC', h265: 'HEVC', h264: 'H.264', avc: 'H.264', av1: 'AV1', vp9: 'VP9', mpeg2video: 'MPEG-2', vc1: 'VC-1', eac3: 'Dolby Digital+', ac3: 'Dolby Digital', truehd: 'TrueHD', dts: 'DTS', aac: 'AAC', flac: 'FLAC', opus: 'Opus', mp3: 'MP3' };
export const codec = s => (s.Codec ? CODECS[s.Codec.toLowerCase()] || s.Codec.toUpperCase() : '?');
const unique = list => list.filter((v, i) => v && list.indexOf(v) === i);
export function badges(it) {
	const all = streams(it);
	if (!all.length) return null;
	const video = ofType(all, 'Video')[0], audios = ofType(all, 'Audio');
	const rank = s => (/Atmos|DTS:X/.test(sound(s) || '') ? 100 : 0) + (s.Channels || 0);
	const best = audios.slice().sort((a, b) => rank(b) - rank(a))[0];
	return {
		quality: unique([video && resolution(video), video && range(video), best && sound(best)]),
		languages: unique(audios.map(s => languageFlag(s.Language))).slice(0, 6),
	};
}
export const trackTitle = s => languageName(s.Language) || s.Title || s.DisplayTitle || t('track_number', s.Index);
const SUBTITLES = { subrip: 'SRT', srt: 'SRT', webvtt: 'VTT', vtt: 'VTT', ass: t('ass_styled'), ssa: t('ass_styled'), pgssub: t('subtitle_pgs'), hdmv_pgs_subtitle: t('subtitle_pgs'), dvdsub: t('subtitle_dvd'), dvd_subtitle: t('subtitle_dvd'), mov_text: t('text') };
export function trackDetail(s) {
	const raw = (s.Codec || '').toLowerCase();
	const format = s.Type === 'Subtitle' ? SUBTITLES[raw] || raw.toUpperCase() : join(unique([s.Codec && codec(s), sound(s)]), ' ');
	const name = languageName(s.Language);
	const named = s.Title && name && s.Title.toLowerCase() !== name.toLowerCase() ? s.Title : null;
	return join([s.IsForced && t('forced'), s.IsHearingImpaired && t('hearing_impaired'), named, format, s.IsExternal && t('separate_file'), s.IsDefault && t('default_text')], ' · ');
}

const REASONS = {
	ContainerNotSupported: t('file_format_this_device_cannot_read'),
	VideoCodecNotSupported: t('video_codec_not_supported_by_this_device'),
	AudioCodecNotSupported: t('audio_codec_not_supported_by_this_device'),
	SubtitleCodecNotSupported: t('subtitles_have_to_be_burnt_into_the_picture'),
	SecondaryAudioNotSupported: t('switching_audio_track_is_not_supported'),
	VideoProfileNotSupported: t('video_profile_not_supported'),
	VideoLevelNotSupported: t('video_level_too_high_for_this_device'),
	VideoResolutionNotSupported: t('resolution_too_high_for_this_device'),
	VideoBitDepthNotSupported: t('colour_depth_10_bit_not_supported'),
	VideoRangeTypeNotSupported: t('hdr_type_not_supported_by_this_device'),
	InterlacedVideoNotSupported: t('interlaced_video_not_supported'),
	AudioChannelsNotSupported: t('number_of_audio_channels_not_supported'),
	ContainerBitrateExceedsLimit: t('the_file_s_bitrate_is_above_the_maximum_qual'),
	DirectPlayError: t('an_earlier_direct_playback_failed'),
};
/** Why the server converts a title, read from the address of the stream. */
export function transcodeInfo(url) {
	const raw = decodeURIComponent((/[?&]TranscodeReasons=([^&]*)/i.exec(url) || [])[1] || '');
	const codes = raw.split(/[ ,]+/).filter(Boolean);
	return {
		reasons: codes.map(c => REASONS[c] || c),
		video: !codes.length || codes.some(c => /^(Video|Subtitle|RefFrames|Anamorphic|Interlaced|ContainerBitrate)/.test(c)),
	};
}

/** Preferred languages first, then the language of the TV, French, English, the rest by name. */
export function byLanguage(list, preferred) {
	const order = preferred.concat([lang, 'fr', 'en']).filter(l => l && l.length === 2);
	const rank = s => {
		const at = order.indexOf(languageCode(s.Language));
		return at < 0 ? order.length : at;
	};
	return list.slice().sort((a, b) => rank(a) - rank(b) || trackTitle(a).localeCompare(trackTitle(b)));
}
export const decimal2 = n => n.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
