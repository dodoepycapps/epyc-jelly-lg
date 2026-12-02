import { h, fill } from '../dom.js';
import { t } from '../i18n.js';
import * as api from '../api.js';
import * as nav from '../nav.js';
import { lastServer } from '../store.js';
import { pill, field, brand } from '../ui.js';
import { actions } from '../open.js';

export function loginScreen() {
	const box = h('div', { class: 'login' });
	const screen = { el: nav.screenEl('aurora', h('div', { class: 'centre' }, box)) };
	let server = null, code = null, error = null, busy = false, alive = true, round = 0;
	let address = lastServer(), user = '', password = '';

	async function connect() {
		if (busy || !address.trim()) return;
		busy = true;
		error = null;
		draw();
		try {
			server = await api.probe(address);
			quick(++round);
		} catch (e) {
			error = e.message;
		}
		busy = false;
		draw();
	}
	/** Shows a code and waits for it to be approved from another device. */
	async function quick(mine) {
		let request = null, since = 0, failures = 0;
		while (alive && mine === round) {
			try {
				if (!request) {
					request = await api.quickStart(server.url);
					if (!alive || mine !== round) return;
					since = Date.now();
					failures = 0;
					code = request.Code;
					draw();
				}
				// A code lives ten minutes
				if (Date.now() - since > 9.5 * 60000) {
					request = null;
					continue;
				}
				const now = await api.quickState(server.url, request.Secret);
				if (!alive || mine !== round) return;
				failures = 0;
				if (now.Authenticated) {
					await api.quickFinish(server.url, server.name, request.Secret);
					return actions.restart();
				}
			} catch (e) {
				// Quick Connect is off on this server, or the server went away
				if (!request && (!code || e.status)) return;
				// The code ran out: another one replaces it. Behind a proxy that answer may come without its status.
				if (e.status === 404 || ++failures >= 3) request = null;
			}
			await new Promise(done => setTimeout(done, 3000));
		}
	}
	async function login() {
		if (busy) return;
		busy = true;
		error = null;
		draw();
		try {
			await api.login(server.url, server.name, user.trim(), password);
			return actions.restart();
		} catch (e) {
			error = e.status === 401 ? t('sign_in_refused_check_the_username_and_the_p') : t('could_not_reach_the_server');
		}
		busy = false;
		draw();
	}
	function draw() {
		const form = h('div', { class: 'form glass' }, brand(200, 72));
		if (!server) {
			const input = field({ key: 'address', value: address, placeholder: t('server_address_example'), input: v => { address = v; }, done: connect });
			fill(form, Array.from(form.childNodes), h('div', { class: 'dim' }, t('address_of_your_jellyfin_server')), input,
				pill(busy ? t('connecting') : t('continue_text'), { key: 'go', auto: true, prominent: true, click: connect }));
		} else {
			fill(form, Array.from(form.childNodes), h('div', { class: 'dim' }, t('connected_to', server.name)),
				field({ key: 'user', value: user, placeholder: t('username'), input: v => { user = v; } }),
				field({ key: 'password', value: password, password: true, placeholder: t('password'), input: v => { password = v; }, done: login }),
				h('div', { class: 'row gap' }, pill(busy ? t('connecting') : t('sign_in'), { key: 'signin', auto: true, prominent: true, click: login }),
					pill(t('change_server'), {
						key: 'change',
						click() {
							round++;
							server = code = error = null;
							draw();
						},
					})));
		}
		if (error) form.appendChild(h('div', { class: 'label heart' }, error));
		nav.redraw(screen, box, form, code && h('div', { class: 'quick glass' }, h('div', { class: 'section' }, t('quick_connect')),
			h('div', { class: 'display code' }, code), h('div', { class: 'label dim' }, t('on_your_phone_or_computer_jellyfin_profile_q'))));
	}
	draw();
	screen.closed = () => { alive = false; };
	screen.back = () => {
		if (server) {
			round++;
			server = code = error = null;
			draw();
		} else actions.leave();
	};
	return screen;
}
