import type { Metadata } from 'next';
import './globals.css';

import { siteConfig } from '@/config/site';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

// Set the saved theme before paint, including on pages served as plain HTML.
const initPage = `
try {
  const theme = localStorage.getItem('theme');
  if (theme === 'dark' || (!theme && matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.dataset.theme = 'dark';
  }
} catch {}
if (location.pathname === '/') {
  const page = new URLSearchParams(location.search).get('page');
  if (/^[0-9]+$/.test(page) && Number(page) > 1) location.replace('/page/' + Number(page));
}
`;

const baiduAnalytics = `
var _hmt = _hmt || [];
(function() {
  var hm = document.createElement('script');
  hm.src = 'https://hm.baidu.com/hm.js?3723f8c191de93247db05853ada4c61f';
  hm.async = true;
  var s = document.getElementsByTagName('script')[0];
  s.parentNode.insertBefore(hm, s);
})();
`;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.title, template: `%s · ${siteConfig.title}` },
  description: siteConfig.description,
  keywords: siteConfig.keywords,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    url: '/',
    siteName: siteConfig.title,
    locale: 'zh_CN',
    images: ['/assets/blog/shanshui.webp'],
    type: 'website',
  },
  icons: {
    icon: '/assets/blog/smile.svg',
    apple: '/assets/images/favicon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initPage }} />
      </head>
      <body id="top">
        <a href="#main" className="skip-link">跳到正文</a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <script id="baidu-analytics" dangerouslySetInnerHTML={{ __html: baiduAnalytics }} />
      </body>
    </html>
  );
}
