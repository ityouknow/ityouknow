// Run after export: node scripts/legacy-redirects.mjs > ityouknow-legacy-map.conf
// Install in Nginx http context. In the blog server use:
// if ($blog_legacy_target) { return 301 $blog_legacy_target$is_args$args; }
import fs from 'node:fs';

const posts = JSON.parse(fs.readFileSync('out/search-index.json', 'utf8'));
const targets = new Set(posts.map(post => post.href));
const routes = new Map();
function register(key, target) {
  if (!targets.has(target)) throw Error('Missing article ' + target);
  if (/[\x00-\x1f/]/.test(key.slice(12))) return;
  const normalized = key.toLowerCase();
  if (routes.has(normalized) && routes.get(normalized) !== target) {
    throw Error('Ambiguous legacy URL ' + key);
  }
  routes.set(normalized, target);
}
for (const { href, title } of posts) {
  const path = decodeURIComponent(href);
  register(path, href);
  for (const name of [title.trim(), title.trim().replace(/\s+/g, '-')]) {
    if (!name.includes('/')) register(path.slice(0, 12) + name, href);
  }
}
for (const [key,target] of Object.entries(JSON.parse(fs.readFileSync('lib/legacy-post-paths.json','utf8')))) {
  register(key,target);
}
console.log('map_hash_bucket_size 1024;');
console.log('map $uri $blog_legacy_key {');
console.log('  default "";');
console.log('  "~^/[^/]+(?<blog_old_article>/[0-9]{4}/[0-9]{2}/[0-9]{2}/[^/]+)\\.html$" $blog_old_article;');
console.log('}');
console.log('map $blog_legacy_key $blog_legacy_target {');
console.log('  default "";');
for (const [key, target] of routes) {
  console.log('  ' + JSON.stringify(key) + ' ' + JSON.stringify(target) + ';');
}
console.log('}');
