import fs from 'node:fs';
import path from 'node:path';

import matter from 'gray-matter';
import readingTime from 'reading-time';

import { renderMarkdown, normalizeLiquid } from '@/lib/markdown';
import { siteConfig } from '@/config/site';

export type PostFrontMatter = {
  title: string;
  category?: string;
  tags?: string[] | string;
  keywords?: string[] | string;
  description?: string;
  excerpt?: string;
  subtitle?: string;
  lock?: string;
  'no-post-nav'?: boolean;
};

export type PostSegment = {
  year: string;
  month: string;
  day: string;
  slug: string;
};

export type PostMeta = {
  title: string;
  date: string;
  segments: PostSegment;
  category?: string;
  tags: string[];
  keywords: string[];
  excerpt: string;
  readingTime: string;
  description?: string;
  subtitle?: string;
  noPostNav?: boolean;
  lock?: string;
  filePath: string;
};

export type PostHeading = {
  id: string;
  text: string;
  level: 2 | 3;
};

export type Post = PostMeta & {
  html: string;
  content: string;
  headings: PostHeading[];
};

const POSTS_DIR = path.join(process.cwd(), 'content/posts');

let cachedPosts: PostMeta[] | null = null;

function readAllMarkdownFiles(dir: string) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const resolved = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...readAllMarkdownFiles(resolved));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(resolved);
    }
  }
  return files;
}

function buildSegments(filename: string): PostSegment {
  const base = path.basename(filename, path.extname(filename));
  const match = base.match(/^(\d{4})-(\d{2})-(\d{2})-(.+)$/);
  if (!match) {
    throw new Error(`Unsupported post filename: ${filename}`);
  }
  const [, year, month, day, slug] = match;
  return { year, month, day, slug };
}

function createExcerpt(markdown: string, limit = 160) {
  const text = markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#+|>|[-*])\s+/gm, '')
    .replace(/\*\*|__|\{%[^%]*%\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.slice(0, limit) + (text.length > limit ? '…' : '');
}

function extractHeadings(html: string): PostHeading[] {
  const headingRegex = /<h([23])[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi;
  const headings: PostHeading[] = [];
  let match: RegExpExecArray | null;
  while ((match = headingRegex.exec(html))) {
    const [, level, id, inner] = match;
    const text = inner.replace(/<[^>]+>/g, '').replace(/&#x26;|&amp;/g, '&').trim();
    if (!text) continue;
    headings.push({ id, text, level: Number(level) as 2 | 3 });
  }
  return headings;
}

function parseArrayField(field?: string[] | string): string[] {
  if (!field) return [];
  if (Array.isArray(field)) return field.map((item) => String(item).trim()).filter(Boolean);
  return field
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function getAllPosts(): PostMeta[] {
  if (cachedPosts) return cachedPosts;
  const files = readAllMarkdownFiles(POSTS_DIR);
  const posts = files.map((filePath) => {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = matter(raw);
    const data = parsed.data as PostFrontMatter;
    const { content } = parsed;
    const segments = buildSegments(filePath);
    const date = `${segments.year}-${segments.month}-${segments.day}`;
    const category = data.category?.trim();
    const tags = parseArrayField(data.tags);
    const keywords = parseArrayField(data.keywords);
    const normalized = normalizeLiquid(content, {
      'site.url': siteConfig.url,
      'site.email': siteConfig.email,
      'site.baseurl': '',
    });

    return {
      title: data.title ?? segments.slug,
      date,
      segments,
      category,
      tags,
      keywords,
      subtitle: data.subtitle,
      noPostNav: Boolean((data as Record<string, unknown>)['no-post-nav']),
      lock: data.lock,
      excerpt: createExcerpt(data.excerpt?.trim() || normalized),
      readingTime: readingTime(normalized).text,
      description: data.description,
      filePath,
    } satisfies PostMeta;
  });

  cachedPosts = posts.sort((a, b) => b.date.localeCompare(a.date));
  return cachedPosts;
}

export function getPostBySegments(search: PostSegment) {
  return getAllPosts().find(
    (post) =>
      post.segments.year === search.year &&
      post.segments.month === search.month &&
      post.segments.day === search.day &&
      post.segments.slug === search.slug,
  );
}

export function hasPostPath(pathname: string) {
  const [, year, month, day, slug] = pathname.split('/');
  return Boolean(getPostBySegments({ year, month, day, slug }));
}

export async function getPost(segments: PostSegment): Promise<Post | null> {
  const meta = getPostBySegments(segments);
  if (!meta) return null;
  const raw = fs.readFileSync(meta.filePath, 'utf-8');
  const { content } = matter(raw);
  const normalized = normalizeLiquid(content, {
    'site.url': siteConfig.url,
    'site.email': siteConfig.email,
    'site.baseurl': '',
  });
  const html = await renderMarkdown(normalized, hasPostPath);

  return { ...meta, html, content: normalized, headings: extractHeadings(html) };
}

export function getRecentPosts(limit = 12) {
  return getAllPosts().slice(0, limit);
}

export function filterPostsBySection(sectionSlug: string) {
  const section = siteConfig.sections[sectionSlug];
  if (!section) return [];
  if (section.type !== 'category') return [];
  const { categories = [], keywords = [] } = section.filter ?? {};
  return getAllPosts().filter((post) => {
    const normalizedCategory = post.category?.toLowerCase() ?? '';
    const normalizedKeywords = post.keywords.map((keyword) => keyword.toLowerCase());
    const categoryMatch = categories.length
      ? categories.map((category) => category.toLowerCase()).includes(normalizedCategory)
      : false;
    const keywordMatch = keywords.length
      ? keywords.some((keyword) => normalizedKeywords.includes(keyword.toLowerCase()))
      : false;

    if (!categories.length && !keywords.length) return true;
    if (categories.length && keywords.length) return categoryMatch || keywordMatch;
    if (categories.length) return categoryMatch;
    return keywordMatch;
  });
}

export function groupPostsByYear() {
  return getAllPosts().reduce<Record<string, PostMeta[]>>((acc, post) => {
    const year = post.segments.year;
    acc[year] = acc[year] ?? [];
    acc[year].push(post);
    return acc;
  }, {});
}
