import fs from 'node:fs';
import path from 'node:path';

import matter from 'gray-matter';

import { normalizeLiquid, renderMarkdown } from '@/lib/markdown';
import { hasPostPath } from '@/lib/posts';
import { siteConfig } from '@/config/site';

const PAGES_DIR = path.join(process.cwd(), 'content/pages');
const INCLUDES_DIR = path.join(process.cwd(), 'legacy-jekyll/_includes');

export type Page = {
  slug: string;
  title: string;
  subtitle?: string;
  html: string;
};

function replaceIncludes(content: string) {
  return content.replace(/\{%\s*include\s+([^\s%]+)\s*%\}/g, (_, includeFile) => {
    const filePath = path.join(INCLUDES_DIR, includeFile.trim());
    if (!fs.existsSync(filePath)) {
      return '';
    }
    const includeContent = fs.readFileSync(filePath, 'utf-8');
    return includeContent.includes('{%') ? '' : includeContent;
  });
}

export async function getPage(slug: string): Promise<Page | null> {
  const filePath = path.join(PAGES_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);
  const withIncludes = replaceIncludes(content);
  const normalized = normalizeLiquid(withIncludes, {
    'site.url': siteConfig.url,
    'site.email': siteConfig.email,
    'site.baseurl': '',
  });
  const html = await renderMarkdown(normalized, hasPostPath);
  return {
    slug,
    title: data.title ?? slug,
    subtitle: data.subtitle,
    html,
  };
}
