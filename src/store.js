// Everything the app remembers, kept in localStorage of the TV.
const read = (key, fallback) => {
	try {
		const raw = localStorage.getItem(key);
		return raw === null ? fallback : JSON.parse(raw);
	} catch (e) {
		return fallback;
	}
};
export const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const defaults = {
	maxBitrate: 200000, audioLanguage: '', subtitleLanguage: '', subtitleSize: 0.046, subtitleBackground: 'outline',
	autoPlayNext: true, autoSkipIntro: false, rememberTracks: true,
};
export const settings = Object.assign({}, defaults, read('settings', {}));
export function setSetting(key, value) {
	settings[key] = value;
	save('settings', settings);
}

export function deviceId() {
	let id = read('deviceId', null);
	if (!id) {
		const bytes = crypto.getRandomValues(new Uint8Array(16));
		id = Array.from(bytes, b => ('0' + b.toString(16)).slice(-2)).join('');
		save('deviceId', id);
	}
	return id;
}

export const loadSession = () => read('session', null);
export const saveSession = session => save('session', session);
export const lastServer = () => read('lastServer', '');
