// Import of the Android texts (res/values*/strings.xml) into strings/*.json.
// usage: node tools/import-strings.js "<path to app/src/main/res>"
const fs = require('fs'), path = require('path');
const res = process.argv[2];
const dirs = { en: 'values', fr: 'values-fr', es: 'values-es', de: 'values-de' };
for (const lang in dirs) {
	const xml = fs.readFileSync(path.join(res, dirs[lang], 'strings.xml'), 'utf8');
	const out = {};
	xml.replace(/<string name="([^"]+)"[^>]*>([^]*?)<[/]string>/g, (_, key, raw) => {
		let text = raw.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
		const quoted = /^"([^]*)"$/.exec(text);
		text = quoted ? quoted[1] : text.trim();
		// \x5c is the backslash Android escapes with
		out[key] = text
			.replace(/\x5cn/g, '\n')
			.replace(/\x5cu([0-9a-fA-F]{4})/g, (m, c) => String.fromCharCode(parseInt(c, 16)))
			.replace(/\x5c(.)/g, '$1');
	});
	fs.writeFileSync(path.join(__dirname, '..', 'strings', lang + '.json'), JSON.stringify(out, null, '\t') + '\n');
	console.log(lang, Object.keys(out).length);
}
