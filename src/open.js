// Where choosing a title leads, whatever the screen it is chosen on.
import { t } from './i18n.js';
import * as nav from './nav.js';
import * as api from './api.js';
import * as f from './format.js';
import { choose, notice } from './ui.js';
import { gridScreen } from './screens/grid.js';
import { detailsScreen } from './screens/details.js';
import { playerScreen } from './screens/player.js';
import { photoScreen } from './screens/photos.js';

/** Things only the start of the app knows how to do. */
export const actions = { restart() {}, leave() {} };

/** Kinds of library this prototype does not handle yet. */
const LATER = ['music', 'livetv', 'books', 'playlists'];
export const supported = view => LATER.indexOf(view.CollectionType) < 0;

export const openDetails = id => nav.push(detailsScreen(id));
export function open(it, folderId) {
	switch (it.Type) {
		case 'Season': return openDetails(it.SeriesId || it.Id);
		case 'BoxSet': case 'Folder': case 'PhotoAlbum': case 'Playlist': return nav.push(gridScreen({ children: it, title: it.Name }));
		case 'CollectionFolder': case 'UserView': return nav.push(gridScreen({ library: it, title: it.Name }));
		case 'Photo': return nav.push(photoScreen(folderId || it.ParentId, it.Id));
		case 'Video': return folderId ? nav.push(photoScreen(folderId, it.Id)) : play(it);
		default: return openDetails(it.Id);
	}
}
export const play = (it, fromStart) => nav.push(playerScreen(it.Id, fromStart));

/** Options of a title (long press on OK). */
export function menu(it, changed) {
	const playable = ['Movie', 'Episode', 'Video', 'MusicVideo'].indexOf(it.Type) >= 0;
	if (!playable && ['Series', 'Season', 'BoxSet'].indexOf(it.Type) < 0) return;
	const data = it.UserData || {};
	const update = async (action, key, value) => {
		try {
			await action(it.Id, value);
			data[key] = value;
			if (changed) changed();
		} catch (e) {
			notice(e.message);
		}
	};
	choose(f.title(it), [
		playable && { label: f.position(it) > 0 ? t('resume') : t('play_2'), icon: 'play', click: () => play(it) },
		playable && f.position(it) > 0 && { label: t('play_from_the_beginning'), icon: 'replay', click: () => play(it, true) },
		{ label: t('open_the_page'), icon: 'info', click: () => open(it) },
		it.Type === 'Episode' && it.SeriesId && { label: t('go_to_the_show'), icon: 'tv', click: () => openDetails(it.SeriesId) },
		{ label: data.Played ? t('mark_as_unwatched') : t('mark_as_watched'), icon: 'check', click: () => update(api.setPlayed, 'Played', !data.Played) },
		{ label: data.IsFavorite ? t('remove_from_favourites') : t('add_to_favourites'), icon: data.IsFavorite ? 'heart' : 'heartline', click: () => update(api.setFavorite, 'IsFavorite', !data.IsFavorite) },
	].filter(Boolean), { subtitle: f.subtitle(it) });
}
