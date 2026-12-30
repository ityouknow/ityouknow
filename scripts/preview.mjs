// Local preview for Next's static export. Use the same clean URLs as the site.
import { createReadStream, existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, relative, sep } from 'node:path';

if (!existsSync('out/index.html')) {
  console.error('请先运行 npm run build 生成 out/ 目录。');
  process.exit(1);
}
const files = new Set(
  readdirSync('out', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => '/' + relative('out', entry.parentPath + sep + entry.name).split(sep).join('/')),
);
const types = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', json: 'application/json', xml: 'application/xml',
  txt: 'text/plain; charset=utf-8', png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg',
  jpeg: 'image/jpeg', gif: 'image/gif', ico: 'image/x-icon', webp: 'image/webp', pdf: 'application/pdf',
  woff: 'font/woff', woff2: 'font/woff2',
};

const port = Number(process.env.PORT || 3000);
createServer((req, res) => {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }

  const file = path === '/' ? '/index.html' : files.has(path) ? path : path.replace(/\/$/, '') + '.html';
  const target = files.has(file) ? file : '/404.html';
  const type = types[extname(target).slice(1)] || 'application/octet-stream';
  res.writeHead(target === '/404.html' ? 404 : 200, { 'Content-Type': type });
  createReadStream('out' + target).on('error', () => res.destroy()).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`博客预览 http://127.0.0.1:${port}`));
