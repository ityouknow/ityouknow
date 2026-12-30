import type { Metadata } from 'next';
import { siteConfig } from '@/config/site';

export function pageMetadata(title: string, path: string, description = siteConfig.description, date?: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      siteName: siteConfig.title,
      locale: 'zh_CN',
      url: path,
      images: ['/assets/blog/shanshui.webp'],
      ...(date ? { type: 'article', publishedTime: date } : { type: 'website' }),
    },
  };
}
