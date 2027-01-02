// Serves the built app on :8100 and the test pictures on :5100. Usage: npm run preview
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.json': 'application/json' };

function serve(folder, port, fallback) {
  createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname));
    let file = join(root, folder, path);
    if (!existsSync(file) || statSync(file).isDirectory()) file = fallback && join(root, folder, fallback);
    if (!file) return response.writeHead(404).end();
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'access-control-allow-origin': '*' });
    createReadStream(file).pipe(response);
  }).listen(port, '127.0.0.1', () => console.log(`${folder} on http://localhost:${port}`));
}
serve('www/browser', 8100, 'index.html');
serve('dev/pictures', 5100);
