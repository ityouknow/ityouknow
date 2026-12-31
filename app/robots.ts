import type { MetadataRoute } from 'next';

import { siteConfig } from '@/config/site';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          'GPTBot',
          'OAI-SearchBot',
          'meta-webindexer',
          'Meta-ExternalAgent',
          'ClaudeBot',
          'Claude-Web',
          'Claude-User',
          'Claude-SearchBot',
          'anthropic-ai',
          'Bytespider',
          'Amazonbot',
          'CCBot',
          'PerplexityBot',
          'Google-Extended',
          'Applebot-Extended',
        ],
        allow: '/',
        disallow: ['/assets/images/', '/assets/blog/'],
      },
      { userAgent: '*', allow: '/' },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
