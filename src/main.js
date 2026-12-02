import { startFocus } from './focus.js';
import { detectTv, leaveApp, tv } from './tv.js';
import { state, hooks } from './api.js';
import * as nav from './nav.js';
import { homeScreen } from './screens/home.js';
import { loginScreen } from './screens/login.js';
import { actions } from './open.js';

// The interface is laid out for 1920x1080; another window (a desktop browser) shows it scaled
function fit() {
	const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
	document.getElementById('stage').style.transform = scale === 1 ? '' : 'scale(' + scale + ')';
}
window.addEventListener('resize', fit);

function start() {
	nav.reset(state.session ? homeScreen() : loginScreen());
}
hooks.signedOut = start;
actions.restart = start;
actions.leave = leaveApp;

fit();
startFocus();
// The model of the TV is told to the server: waited for, but never for long
detectTv().then(() => {
	document.body.classList.toggle('webos', tv.webos);
	start();
});
