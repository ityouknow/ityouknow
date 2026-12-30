import { getAllPosts } from '@/lib/posts';
import { getPostCategory, getPostHref } from '@/lib/post-utils';

export const dynamic = 'force-static';

export type SearchEntry = {
  title: string;
  date: string;
  href: string;
  terms: string;
};

export function GET() {
  const index = getAllPosts().map((post): SearchEntry => {
    const { title, date, category, tags, keywords } = post;
    const { label } = getPostCategory(post);
    const terms = new Set([category, label, ...tags, ...keywords].filter(Boolean));
    return {
      title,
      date,
      href: getPostHref(post),
      terms: [...terms].join(' '),
    };
  });

  return Response.json(index);
}
