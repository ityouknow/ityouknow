import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, sep } from 'node:path';

const read = (file) => readFileSync(`out/${file}`, 'utf8');
const files = readdirSync('out', { recursive: true })
  .map((file) => file.split(sep).join('/'))
  .filter((file) => /\.(html|txt|js|json|xml|map)$/i.test(file) && statSync(`out/${file}`).isFile());
const html = new Set(files.filter((file) => file.endsWith('.html')));

// Check both the browser bundles and the prerendered HTML/React payloads.
// Allow placeholders in the OAuth tutorial, but reject literal GitHub OAuth credentials.
const gitalk = /NEXT_PUBLIC_GITALK_CLIENT_(ID|SECRET)|\bclient_?(id|secret)\b[\s\S]{0,100}?\b([a-f\d]{20}|[a-f\d]{40})\b/i;
for (const file of files) {
  const source = read(file);
  assert(!gitalk.test(source), `疑似 Gitalk 凭据，请检查 ${file}`);
  if (html.has(file)) assert(!source.includes('<html id="__next_error__"'), `Next.js 静态渲染失败 ${file}`);
}

assert(html.has('404.html') && read('404.html').trim(), '缺少 404 页面');
const origin = read('robots.txt').match(/^Sitemap:\s*(https?:\/\/[^/\s]+)\/sitemap\.xml\s*$/im)?.[1];
assert(origin, 'robots.txt 缺少站点地图地址');

const posts = readdirSync('content/posts', { recursive: true })
  .filter((file) => file.endsWith('.md') && !file.split(sep).some((part) => part.startsWith('.')))
  .map((file) => basename(file, '.md').replace(/^(\d{4})-(\d{2})-(\d{2})-/, '/$1/$2/$3/'));
assert(posts.length > 0 && new Set(posts).size === posts.length, '原始文章为空或路径重复');

function checkLinks(name, links) {
  const paths = new Set();
  for (const link of links) {
    assert(typeof link === 'string' && link && !/[\s&]/.test(link), `${name} 存在空链接或未编码字符`);
    const url = new URL(link, origin);
    assert(url.origin === origin && !url.search && !url.hash, `${name} 包含非本站页面`);
    const path = decodeURIComponent(url.pathname);
    assert(!paths.has(path), `${name} 重复链接 ${path}`);
    assert(html.has(path === '/' ? 'index.html' : path.slice(1) + '.html'), `${name} 缺少页面 ${path}`);
    paths.add(path);
  }
  return paths;
}

const sitemap = read('sitemap.xml');
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const pages = checkLinks('sitemap', locations);
assert(pages.has('/') && pages.size === sitemap.match(/<url>/g)?.length, '站点地图条目不完整');
assert([...pages].filter((path) => /^\/\d{4}\/\d{2}\/\d{2}\//.test(path)).length === posts.length, '站点地图文章数量不符');
const index = JSON.parse(read('search-index.json'));
const search = checkLinks('搜索索引', index.map((entry) => entry.href));
assert(search.size === posts.length, '搜索索引与文章数量不符');
for (const path of posts) {
  assert(pages.has(path) && search.has(path), `站点地图或搜索索引缺少文章 ${path}`);
}

const rss = read('rss.xml');
const items = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)];
const feed = checkLinks('RSS', items.map(([item]) => item.match(/<link>([^<]+)<\/link>/)?.[1]));
assert(feed.size === Math.min(50, posts.length), 'RSS 文章数量不符');
for (const path of feed) assert(search.has(path), `RSS 链接未指向文章 ${path}`);

console.log(`静态导出检查通过，站点地图 ${pages.size} 个页面，搜索 ${search.size} 篇，RSS ${feed.size} 篇。`);

const assets = new Set(readdirSync('out/assets/images', { recursive: true })
  .map(file => '/assets/images/' + file.split(sep).join('/')));
let images = 0;
let missing = 0;
for (const path of posts) {
  const article = read(path.slice(1) + '.html').split('</article>')[0];
  missing += article.match(/class="missing-image"/g)?.length ?? 0;
  for (const [, src] of article.matchAll(/<img\b[^>]*?\ssrc="([^"]*)"/gi)) {
    assert(assets.has(decodeURIComponent(src)), `${path} 的图片未正确导出 ${src}`);
    images++;
  }
}
console.log(`已验证 ${images} 处站内图片引用（含作者二维码），另有 ${missing} 处原图暂缺。`);
