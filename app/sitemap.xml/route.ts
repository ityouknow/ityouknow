import { siteConfig } from '@/config/site';
import { getCategoryPagePaths, getHomeStaticParams } from '@/lib/home';
import { getAllPosts } from '@/lib/posts';
import { getPostHref } from '@/lib/post-utils';

export const dynamic = 'force-static';

export function GET() {
  const paths = [
    '/',
    '/featured',
    ...getCategoryPagePaths().map(parts => '/' + parts.join('/')),
    ...getHomeStaticParams()
      .filter((page) => page !== '1')
      .map((page) => `/page/${page}`),
    ...Object.keys(siteConfig.sections).map((slug) => `/${encodeURIComponent(slug)}`),
    ...getAllPosts().map(getPostHref),
  ];
  const urls = paths.map((path) => `  <url><loc>${siteConfig.url}${path}</loc></url>`).join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
