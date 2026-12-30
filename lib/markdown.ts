import fs from 'node:fs';
import path from 'node:path';

import type { Element, Root } from 'hast';
import { remark } from 'remark';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import rehypeHighlight from 'rehype-highlight';
import rehypeSlug from 'rehype-slug';

import legacyPaths from './legacy-post-paths.json';
import imageAliases from './image-paths.json';
import { sections } from '@/config/site';

export function normalizeLiquid(content: string, replacements: Record<string, string>) {
  return content
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, token) =>
      Object.hasOwn(replacements, token) ? replacements[token] : match,
    )
    .replace(/\{%\s*highlight\s+(\w+)\s*%\}/g, '```$1')
    .replace(/\{%\s*endhighlight\s*%\}/g, '```')
    .replace(/\{%\s*raw\s*%\}/g, '')
    .replace(/\{%\s*endraw\s*%\}/g, '');
}

type HasPostPath = (pathname: string) => boolean;

// A few cross-references predate title, filename or publication date corrections.
const legacyPosts = new Map(Object.entries(legacyPaths).map(([key, value]) => [encodeURI(key), value]));

// Markdown and embedded HTML share the same static asset lookup. Keep the
// original source URLs in the posts so missing originals can still be located.
const imagePaths: Record<string, string> = imageAliases;

function localImage(src: string) {
  const mapped = imagePaths[src] ?? src.replace(
    /^https?:\/\/(?:(?:www\.)?(?:ityouknow\.com|favorites\.ren|justdopython\.com|mooooc\.com)|raw\.githubusercontent\.com\/JustDoPython\/justdopython\.github\.io\/master)(?=\/assets\/images\/)/i,
    '',
  );
  if (!mapped.startsWith('/assets/images/')) return null;
  let file;
  try {
    file = decodeURIComponent(mapped.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  if (file.split('/').includes('..') || !fs.existsSync(path.join(process.cwd(), 'public', file))) return null;
  return file.split('/').map(encodeURIComponent).join('/');
}

function localizeImages(html: string) {
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const source = tag.match(/\ssrc=(["'])(.*?)\1/i);
    if (!source) return tag;
    const url = localImage(source[2].replaceAll('&amp;', '&'));
    if (url) return tag.replace(source[0], ` src="${url}"`);
    const alt = tag.match(/\salt=(["'])(.*?)\1/i)?.[2]?.replace(/[<>]/g, '');
    return `<span class="missing-image">${alt ? alt + ' · ' : ''}原图暂缺</span>`;
  });
}

function localLink(url: string, hasPostPath?: HasPostPath) {
  const match = url.match(/^(?:https?:\/\/(?:www\.)?ityouknow\.com)?(\/(?!\/)[^?#]*)(.*)$/i);
  if (!match) return url;
  const [, pathname, suffix] = match;
  if (pathname === '/') return '/' + suffix;
  const section = pathname.slice(1).replace(/\.html$|\/$/, '');
  if (Object.hasOwn(sections, section)) return `/${section}${suffix}`;
  const post = pathname.match(/^(?:\/[\w-]+)?(\/\d{4}\/\d{2}\/\d{2}\/[^/]+?)(?:\.html|\/)?$/);
  if (post && hasPostPath) {
    if (hasPostPath(post[1])) return post[1] + suffix;
    const alias = legacyPosts.get(post[1]);
    if (alias && hasPostPath(alias)) return alias + suffix;
  }
  return localImage(url) ?? url;
}

// Work on Markdown elements before syntax highlighting, leaving example code untouched.
function enhanceMarkdown(hasPostPath?: HasPostPath) {
  function visit(parent: Root | Element) {
    for (const node of parent.children) {
      if (node.type !== 'element') continue;
      const props = node.properties;
      // The surrounding page owns the h1. Keep legacy heading IDs for shared links.
      if (node.tagName === 'h1') node.tagName = 'h2';
      if (node.tagName === 'img' && typeof props.src === 'string') {
        props.loading = 'lazy';
        props.decoding = 'async';
      }
      if (node.tagName === 'a' && typeof props.href === 'string') {
        props.href = localLink(props.href, hasPostPath);
      }
      if (node.tagName === 'pre') {
        const code = node.children[0];
        if (code?.type === 'element' && code.tagName === 'code') {
          const language = String(code.properties.className ?? '').match(/language-([\w+#.-]+)/);
          props.dataLanguage = language?.[1] ?? '代码';
          code.properties.tabIndex = 0;
        }
      }
      visit(node);
    }
  }
  return visit;
}

export async function renderMarkdown(content: string, hasPostPath?: HasPostPath) {
  const processed = await remark()
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSlug)
    .use(enhanceMarkdown, hasPostPath)
    .use(rehypeHighlight)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(content);

  return localizeImages(processed.toString());
}
