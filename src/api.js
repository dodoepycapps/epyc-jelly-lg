/* global VERSION */
import { deviceId, loadSession, saveSession, save } from './store.js';
import { tv } from './tv.js';
import { t } from './i18n.js';

export const state = { session: loadSession() };
/** Called when the server says the sign-in is no longer valid. */
export const hooks = { signedOut() {} };

function authorization(token) {
	const device = (tv.model || 'LG webOS TV').replace(/[^ -~]|"/g, '');
	return 'MediaBrowser Client="EPYC Jelly", Device="' + device + '", DeviceId="' + deviceId() + '", Version="' + VERSION + '"' +
		(token ? ', Token="' + token + '"' : '');
}

export function query(params) {
	const parts = [];
	Object.keys(params || {}).forEach(key => {
		const value = params[key];
		if (value === undefined || value === null) return;
		parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
	});
	return parts.length ? '?' + parts.join('&') : '';
}

async function call(server, token, method, path, params, body, extra) {
	const abort = new AbortController();
	const timer = setTimeout(() => abort.abort(), 25000);
	try {
		const headers = { Authorization: authorization(token) };
		if (body !== undefined) headers['Content-Type'] = 'application/json';
		const response = await fetch(server + path + query(params), Object.assign({
			method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: abort.signal,
		}, extra));
		if (!response.ok) {
			const error = new Error('HTTP ' + response.status);
			error.status = response.status;
			throw error;
		}
		const text = await response.text();
		return text ? JSON.parse(text) : null;
	} finally {
		clearTimeout(timer);
	}
}

/** A request of the signed in account. */
async function request(method, path, params, body, extra) {
	const session = state.session;
	try {
		return await call(session.server, session.token, method, path, params, body, extra);
	} catch (error) {
		if (error.status === 401 && state.session === session) {
			signOut();
			hooks.signedOut();
		}
		throw error.status ? error : new Error(t('could_not_reach_the_server'));
	}
}
const get = (path, params) => request('GET', path, params);

// Signing in

/** Checks that a Jellyfin server answers: the address as typed, then plain http for a server of the home network. */
export async function probe(input) {
	const bare = input.trim().replace(/\/+$/, '');
	const tries = [];
	if (/^https?:\/\//i.test(bare)) tries.push(bare);
	else {
		tries.push('https://' + bare, 'http://' + bare);
		if (!/:\d+/.test(bare)) tries.push('http://' + bare + ':8096');
	}
	for (const url of tries) {
		try {
			const info = await call(url, null, 'GET', '/System/Info/Public');
			if (info && info.Id) {
				save('lastServer', url);
				return { url, name: info.ServerName || url };
			}
		} catch (e) { /* the next form of the address may answer */ }
	}
	throw new Error(t('no_jellyfin_server_found_at_this_address'));
}
export const quickStart = server => call(server, null, 'POST', '/QuickConnect/Initiate');
export const quickState = (server, secret) => call(server, null, 'GET', '/QuickConnect/Connect', { secret });

function authenticated(server, name, result) {
	state.session = { server, serverName: name, token: result.AccessToken, userId: result.User.Id, userName: result.User.Name || '' };
	saveSession(state.session);
}
export async function quickFinish(server, name, secret) {
	authenticated(server, name, await call(server, null, 'POST', '/Users/AuthenticateWithQuickConnect', null, { Secret: secret }));
}
export async function login(server, name, user, password) {
	authenticated(server, name, await call(server, null, 'POST', '/Users/AuthenticateByName', null, { Username: user, Pw: password }));
}
/** @param tell also cancels the sign-in on the server (asked by the viewer, not by the server). */
export function signOut(tell) {
	const session = state.session;
	if (tell && session) call(session.server, session.token, 'POST', '/Sessions/Logout').catch(() => {});
	state.session = null;
	saveSession(null);
}

// Content

const FIELDS = 'Overview,PrimaryImageAspectRatio,Genres,ChildCount';
const RICH = FIELDS + ',MediaSources,MediaStreams';
const uid = () => state.session.userId;
const list = (path, params) => get(path, Object.assign({ userId: uid(), fields: FIELDS }, params)).then(r => r.Items);

export const views = () => list('/UserViews', { fields: undefined });
export const resume = () => list('/UserItems/Resume', { fields: RICH, limit: 24, mediaTypes: 'Video' });
export const nextUp = () => list('/Shows/NextUp', { fields: RICH, limit: 24, enableResumable: false });
export const nextUpFor = seriesId => list('/Shows/NextUp', { seriesId, fields: RICH, limit: 1 }).then(l => l[0] || null);
export const latest = parentId => get('/Items/Latest', { userId: uid(), parentId, fields: RICH, limit: 20, groupItems: true });
export const item = id => get('/Items/' + id, { userId: uid() });
export const seasons = id => list('/Shows/' + id + '/Seasons');
export const episodes = (id, seasonId) => list('/Shows/' + id + '/Episodes', { seasonId });
export const episodeAfter = current => list('/Shows/' + current.SeriesId + '/Episodes', { startItemId: current.Id, limit: 2 })
	.then(l => l.filter(e => e.Id !== current.Id)[0] || null);
export const similar = id => list('/Items/' + id + '/Similar', { limit: 16 });
export const trailers = id => get('/Items/' + id + '/LocalTrailers', { userId: uid() });
export const genres = parentId => list('/Genres', { parentId, fields: undefined }).then(l => l.map(g => g.Name));
export const segments = id => list('/MediaSegments/' + id, { fields: undefined });
export const children = parentId => list('/Items', { parentId, sortBy: 'SortName' });
export const byPerson = id => list('/Items', { personIds: id, recursive: true, includeItemTypes: 'Movie,Series', sortBy: 'PremiereDate', sortOrder: 'Descending' });
export const search = term => list('/Items', { searchTerm: term, recursive: true, includeItemTypes: 'Movie,Series,Episode,BoxSet', limit: 60 });

const LIBRARY_TYPES = { movies: 'Movie', tvshows: 'Series', boxsets: 'BoxSet' };
export function library(view, start, limit, sort, filter, genre, letter) {
	const types = LIBRARY_TYPES[view.CollectionType];
	return get('/Items', {
		userId: uid(), parentId: view.Id, recursive: !!types, includeItemTypes: types, sortBy: sort.by, sortOrder: sort.order,
		filters: filter === 'unplayed' ? 'IsUnplayed' : undefined, isFavorite: filter === 'favorites' ? true : undefined,
		genres: genre || undefined, nameStartsWith: letter && letter !== '#' ? letter : undefined, nameLessThan: letter === '#' ? 'A' : undefined,
		startIndex: start, limit, fields: RICH,
	});
}
export const setFavorite = (id, on) => request(on ? 'POST' : 'DELETE', '/UserFavoriteItems/' + id, { userId: uid() });
export const setPlayed = (id, on) => request(on ? 'POST' : 'DELETE', '/UserPlayedItems/' + id, { userId: uid() });

// Playback

export const playbackInfo = (id, body) => request('POST', '/Items/' + id + '/PlaybackInfo', null, Object.assign({ UserId: uid() }, body));
// keepalive: these also go out while the app is being closed
export const report = (what, body) => request('POST', '/Sessions/Playing' + what, null, body, { keepalive: tv.keepalive }).catch(() => {});
export const stopEncoding = playSessionId => request('DELETE', '/Videos/ActiveEncodings', { deviceId: deviceId(), playSessionId }, undefined, { keepalive: tv.keepalive }).catch(() => {});
/** Address of a file given by the server, with the key of the account for the media player of the TV. */
export function mediaUrl(path) {
	const full = /^https?:/i.test(path) ? path : state.session.server + path;
	if (/[?&]api_?key=/i.test(full)) return full;
	return full + (full.indexOf('?') < 0 ? '?' : '&') + 'ApiKey=' + encodeURIComponent(state.session.token);
}
export const directUrl = (id, source) => mediaUrl('/Videos/' + id + '/stream.' + (source.Container || 'mp4').split(',')[0] + query({
	static: true, mediaSourceId: source.Id, tag: source.ETag, deviceId: deviceId(),
}));
export async function text(url) {
	const response = await fetch(url);
	if (!response.ok) throw new Error('HTTP ' + response.status);
	return response.text();
}

// Pictures

const image = (id, type, tag, size, index) => state.session.server + '/Items/' + id + '/Images/' + type + (index === undefined ? '' : '/' + index) +
	query(Object.assign({ tag, quality: 90 }, size));
const first = l => (l && l.length ? l[0] : null);
const own = (it, type) => it.ImageTags && it.ImageTags[type];

export const img = {
	primary(it, height) {
		const size = { maxHeight: height || 520 };
		if (own(it, 'Primary')) return image(it.Id, 'Primary', own(it, 'Primary'), size);
		return it.SeriesId && it.SeriesPrimaryImageTag ? image(it.SeriesId, 'Primary', it.SeriesPrimaryImageTag, size) : null;
	},
	poster(it) {
		if (it.Type === 'Episode' && it.SeriesId && it.SeriesPrimaryImageTag) return image(it.SeriesId, 'Primary', it.SeriesPrimaryImageTag, { maxHeight: 520 });
		return img.primary(it);
	},
	backdrop(it, width) {
		const size = { maxWidth: width || 1920 };
		if (first(it.BackdropImageTags)) return image(it.Id, 'Backdrop', first(it.BackdropImageTags), size, 0);
		const tag = first(it.ParentBackdropImageTags);
		return it.ParentBackdropItemId && tag ? image(it.ParentBackdropItemId, 'Backdrop', tag, size, 0) : null;
	},
	logo(it) {
		if (own(it, 'Logo')) return image(it.Id, 'Logo', own(it, 'Logo'), { maxWidth: 640 });
		return it.ParentLogoItemId && it.ParentLogoImageTag ? image(it.ParentLogoItemId, 'Logo', it.ParentLogoImageTag, { maxWidth: 640 }) : null;
	},
	landscape(it, width) {
		const size = { maxWidth: width || 720 };
		if (it.Type === 'Episode' && own(it, 'Primary')) return image(it.Id, 'Primary', own(it, 'Primary'), size);
		if (own(it, 'Thumb')) return image(it.Id, 'Thumb', own(it, 'Thumb'), size);
		const backdrop = img.backdrop(it, size.maxWidth);
		if (backdrop) return backdrop;
		if (it.ParentThumbItemId && it.ParentThumbImageTag) return image(it.ParentThumbItemId, 'Thumb', it.ParentThumbImageTag, size);
		return img.primary(it);
	},
	photo: it => image(it.Id, 'Primary', own(it, 'Primary'), { maxWidth: 1920, maxHeight: 1080 }),
	person: p => (p.PrimaryImageTag ? image(p.Id, 'Primary', p.PrimaryImageTag, { maxHeight: 320 }) : null),
};
