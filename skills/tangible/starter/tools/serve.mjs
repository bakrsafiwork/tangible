// A small server for this folder only. No npm install.
import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {dirname, extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const TYPE = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary'};
/** `/` is the site as visitors get it. `/~/` is the whole folder, for the tools. */
export const serve = (port = 0) => new Promise((ok, no) => {
	const s = createServer(async (q, a) => {
		try {
			let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); const whole = p.startsWith('/~/'), base = whole ? ROOT : join(ROOT, 'site'); p = normalize(join(base, whole ? p.slice(3) : p)); if (p !== base && !p.startsWith(base + sep)) throw 0;
			if ((await stat(p)).isDirectory()) p = join(p, 'index.html'); const body = await readFile(p); a.writeHead(200, {'content-type': TYPE[extname(p).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store'}); a.end(body);
		} catch { a.writeHead(404, {'content-type': 'text/plain'}); a.end('Not here'); }
	});
	s.once('error', no); s.listen(port, '127.0.0.1', () => ok({url: `http://127.0.0.1:${s.address().port}`, close: () => { s.closeAllConnections?.(); s.close(); }}));
});
