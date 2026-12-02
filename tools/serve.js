// Serves build/app on http://localhost:8793 to try the app in a desktop browser.
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'build', 'app');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf' };
http.createServer((req, res) => {
	const name = path.basename(req.url.split('?')[0]) || 'index.html';
	fs.readFile(path.join(root, name), (err, data) => {
		res.writeHead(err ? 404 : 200, { 'Content-Type': types[path.extname(name)] || 'text/plain', 'Cache-Control': 'no-store' });
		res.end(err ? 'not found' : data);
	});
}).listen(8793, '127.0.0.1', () => console.log('http://localhost:8793'));
