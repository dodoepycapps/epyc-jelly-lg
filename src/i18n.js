/* global STRINGS */
const wanted = (navigator.language || 'en').slice(0, 2).toLowerCase();
export const lang = STRINGS[wanted] ? wanted : 'en';
const table = STRINGS[lang];

/** A text of the app in the language of the TV, with its arguments (%1$s, %2$d…) filled in. */
export function t(key, ...args) {
	const text = table[key];
	if (text === undefined) return key;
	return text.replace(/%(\d)\$[sd]/g, (m, n) => String(args[n - 1])).replace(/%%/g, '%');
}

export const clock = date => date.toLocaleTimeString(navigator.language || undefined, { hour: 'numeric', minute: '2-digit' });
