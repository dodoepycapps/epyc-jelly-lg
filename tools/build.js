// Bundles src/ into build/app: one classic script (a packaged app runs from file://, where modules
// are refused), lowered to what Chromium 79 (webOS 6, 2021) understands.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'build', 'app');
// esbuild may live next to the project or in a shared tools folder named by EPYC_LG_TOOLS
const extra = process.env.EPYC_LG_TOOLS;
const esbuild = require(require.resolve('esbuild', { paths: [root].concat(extra ? [extra] : []) }));

// Only the texts the app uses are shipped, in every language; a missing one stops the build
const used = new Set();
const walk = dir => fs.readdirSync(dir).forEach(name => {
	const file = path.join(dir, name);
	if (fs.statSync(file).isDirectory()) return walk(file);
	if (/\.js$/.test(name)) fs.readFileSync(file, 'utf8').replace(/\bt\('([a-z0-9_]+)'/g, (m, key) => used.add(key));
});
walk(path.join(root, 'src'));
const strings = {};
for (const lang of ['en', 'fr', 'es', 'de']) {
	// strings/lg/ holds the texts that say something else on a TV than on Android; they win over the imported ones
	const all = Object.assign(JSON.parse(fs.readFileSync(path.join(root, 'strings', lang + '.json'), 'utf8')),
		JSON.parse(fs.readFileSync(path.join(root, 'strings', 'lg', lang + '.json'), 'utf8')));
	strings[lang] = {};
	used.forEach(key => {
		if (all[key] === undefined) throw new Error('text ' + key + ' missing in ' + lang);
		strings[lang][key] = all[key];
	});
}
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const version = JSON.parse(fs.readFileSync(path.join(root, 'appinfo.json'), 'utf8')).version;
esbuild.buildSync({
	entryPoints: [path.join(root, 'src', 'main.js')], outfile: path.join(out, 'app.js'),
	bundle: true, format: 'iife', target: 'chrome79', charset: 'utf8',
	define: { STRINGS: JSON.stringify(strings), VERSION: JSON.stringify(version) },
});
esbuild.buildSync({ entryPoints: [path.join(root, 'src', 'app.css')], outfile: path.join(out, 'app.css'), target: 'chrome79', charset: 'utf8' });
fs.copyFileSync(path.join(root, 'src', 'index.html'), path.join(out, 'index.html'));
fs.copyFileSync(path.join(root, 'appinfo.json'), path.join(out, 'appinfo.json'));
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(out, 'LICENSE.txt'));
fs.copyFileSync(path.join(root, 'licenses', 'GoogleSansFlex-OFL.txt'), path.join(out, 'GoogleSansFlex-OFL.txt'));
for (const name of fs.readdirSync(path.join(root, 'assets'))) fs.copyFileSync(path.join(root, 'assets', name), path.join(out, name));
console.log('built', version, used.size + ' texts');
