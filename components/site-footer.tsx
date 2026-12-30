import { ArrowUp } from 'lucide-react';
import Link from 'next/link';

import { siteConfig } from '@/config/site';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-identity">
          <span>© {new Date().getFullYear()} {siteConfig.title}</span>
          <a href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer">京ICP备15067287号-3</a>
        </div>
        <div className="footer-links">
          <Link href="/about">关于</Link>
          <a href={siteConfig.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://x.com/ityouknows" target="_blank" rel="noreferrer">X</a>
          <a href="#top"><ArrowUp size={15} aria-hidden />顶部</a>
        </div>
      </div>
    </footer>
  );
}
