// What is known about the TV the app runs on.
const ua = navigator.userAgent;
const chrome = Number((/Chrome\/(\d+)/.exec(ua) || [])[1] || 0);

export const tv = {
	webos: /web0s/i.test(ua),
	/** Generation of webOS deduced from its browser engine: 6 is 2021 (B1, C1), then 22, 23… */
	version: chrome >= 120 ? 25 : chrome >= 108 ? 24 : chrome >= 94 ? 23 : chrome >= 87 ? 22 : chrome >= 79 ? 6 : 5,
	/** Chromium 79 refuses a keepalive request to another host: it fails before being sent. */
	keepalive: chrome >= 81,
	model: null,
	dolbyVision: false,
	uhd: true,
};

function luna(uri, params) {
	return new Promise(resolve => {
		if (!window.PalmServiceBridge) return resolve(null);
		const bridge = new window.PalmServiceBridge();
		const timer = setTimeout(() => resolve(null), 1500);
		bridge.onservicecallback = message => {
			clearTimeout(timer);
			try {
				resolve(JSON.parse(message));
			} catch (e) {
				resolve(null);
			}
		};
		bridge.call(uri, JSON.stringify(params));
	});
}

/** Asks the TV for its model and its HDR abilities. Anything unknown keeps the careful default. */
export async function detectTv() {
	if (!tv.webos) return;
	const info = await luna('luna://com.webos.service.tv.systemproperty/getSystemInfo', { keys: ['modelName', 'UHD'] });
	if (info) {
		tv.model = info.modelName ? 'LG ' + info.modelName : null;
		if (String(info.UHD) === 'false') tv.uhd = false;
	}
	const config = await luna('luna://com.webos.service.config/getConfigs', { configNames: ['tv.model.*', 'tv.config.*', 'tv.conti.*'] });
	const values = (config && config.configs) || {};
	const told = Object.keys(values).filter(key => /support.*dolby.*hdr/i.test(key)).map(key => values[key]);
	// Every OLED of the 2021 range has Dolby Vision
	tv.dolbyVision = told.length ? told.some(v => v === true || v === 'true') : /OLED/i.test(tv.model || '');
}

export function leaveApp() {
	if (window.PalmSystem && window.PalmSystem.platformBack) window.PalmSystem.platformBack();
	else window.close();
}
