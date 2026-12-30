import { findSectionSlugByCategory, sections } from '@/config/site';
import type { PostMeta } from '@/lib/posts';

export function getPostHref({ segments }: PostMeta) {
  const { year, month, day, slug } = segments;
  return `/${year}/${month}/${day}/${encodeURIComponent(slug)}`;
}

export function getReadingMinutes({ readingTime }: PostMeta) {
  return Math.max(1, Number.parseInt(readingTime, 10) || 1);
}

export function getPostCategory({ category }: PostMeta) {
  const slug = findSectionSlugByCategory(category);
  if (slug) return { label: sections[slug].label, href: `/${slug}` };
  const label = category && category !== 'other' ? category : '随笔';
  return { label, href: '/archives' };
}
