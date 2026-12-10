// Trailers the server only knows by their YouTube address, opened on the very video in the YouTube app of the TV.
import { luna } from './tv.js';

const YOUTUBE_APP = 'youtube.leanback.v4';
const youtubeId = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;
/** Videos already asked about: a page opened again does not ask YouTube twice. */
const known = {};

/** YouTube video ids of the trailers the server knows for a title, in its order. */
function ids(item) {
	const found = [];
	(item.RemoteTrailers || []).forEach(trailer => {
		const m = youtubeId.exec(trailer.Url || '');
		if (m && found.indexOf(m[1]) < 0) found.push(m[1]);
	});
	return found;
}

/** Asks YouTube whether the video exists and anyone can watch it: only a clear yes counts. */
function playable(id) {
	if (!(id in known)) {
		known[id] = fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id))
			.then(r => r.status === 200, () => false);
	}
	return known[id];
}

/**
 * The first trailer of a title that can still be watched on YouTube, or null. Trailers are often taken
 * down or made private after a while: those are skipped, so no button leads nowhere.
 */
export async function available(item) {
	for (const id of ids(item).slice(0, 4)) {
		if (await playable(id)) return id;
	}
	return null;
}

/** Opens the video in the YouTube app of the TV. Resolves false when the TV refuses. */
export async function openTrailer(id) {
	const answer = await luna('luna://com.webos.applicationManager/launch', { id: YOUTUBE_APP, params: { contentTarget: 'v=' + id } });
	return !!(answer && answer.returnValue);
}
