// Small set of icons drawn for the app, on a 24 unit grid. "s:" outlines, the others are filled.
const PATHS = {
	play: 'M8 5.3v13.4c0 .9 1 1.4 1.7.9l9.6-6.7c.6-.4.6-1.4 0-1.8L9.7 4.4C9 3.9 8 4.4 8 5.3z',
	pause: 'M7 5h3.5v14H7zM13.500 5H17v14h-3.500z',
	check: 's:M5 12.500l4.500 4.500L19 7.500',
	star: 'M12 3l2.700 5.900 6.300.7-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.7z',
	time: 's:M12 3.500a8.500 8.500 0 100 17 8.500 8.500 0 000-17zM12 7.500V12l3 2',
	search: 's:M10.500 4.500a6 6 0 100 12 6 6 0 000-12zM15 15l5 5',
	heart: 'M12 20.500C5 15 3 12 3 8.700 3 6 5 4 7.600 4c1.800 0 3.400 1 4.400 2.500C13 5 14.600 4 16.400 4 19 4 21 6 21 8.700c0 3.300-2 6.300-9 11.800z',
	heartline: 's:M12 20C5.500 14.800 3.500 12 3.500 8.800c0-2.400 1.800-4.200 4.100-4.200 1.800 0 3.400 1 4.400 2.700 1-1.700 2.600-2.700 4.400-2.700 2.300 0 4.100 1.800 4.100 4.200 0 3.200-2 6-8.500 11.200z',
	info: 's:M12 3.500a8.500 8.500 0 100 17 8.500 8.500 0 000-17zM12 11v5.500M12 7.500v.5',
	replay: 's:M5.500 8.500A8 8 0 1112 20a8 8 0 01-7.700-6M5 4v5h5',
	forward: 's:M18.500 8.500A8 8 0 1012 20a8 8 0 007.700-6M19 4v5h-5',
	next: 'M5 5.500v13c0 .8.900 1.200 1.500.8l9-6.500c.5-.4.5-1.200 0-1.600l-9-6.500C5.900 4.300 5 4.700 5 5.500zM17 5h2.500v14H17z',
	movie: 's:M4 6h16v12H4zM8 6v12M16 6v12M4 12h16',
	more: 'M6 10.500a1.700 1.700 0 100 3.400 1.700 1.700 0 000-3.400zM12 10.500a1.700 1.700 0 100 3.400 1.700 1.700 0 000-3.400zM18 10.500a1.700 1.700 0 100 3.400 1.700 1.700 0 000-3.400z',
	volume: 's:M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 010 6M18 6.500a8 8 0 010 11',
	audio: 's:M9 17.500V5l10-1.500V16M9 17.500a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0zM19 16a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0z',
	subtitles: 's:M3.500 5.500h17v13h-17zM7 14.500h6M15.500 14.500H17M7 11h2M11.500 11H17',
	quality: 's:M3.500 5.500h17v13h-17zM7.500 9v6M11 9v6M7.500 12H11M14 9v6h1a2 2 0 002-2v-2a2 2 0 00-2-2z',
	speed: 's:M5 18a9 9 0 1114 0zM12 14l4-5',
	chapters: 's:M7 4h10v16l-5-4-5 4z',
	tv: 's:M3.500 6h17v11h-17zM9 20h6',
	home: 's:M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z',
	exit: 's:M10 5H5v14h5M14 8l4 4-4 4M18 12H9',
};
export function icon(name, size, cls) {
	const raw = PATHS[name], line = raw.slice(0, 2) === 's:';
	const span = document.createElement('span');
	span.className = 'icon' + (cls ? ' ' + cls : '');
	span.style.width = span.style.height = (size || 40) + 'px';
	span.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="' + (line ? raw.slice(2) : raw) + '" ' +
		(line ? 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' : 'fill="currentColor"') + '/></svg>';
	return span;
}
