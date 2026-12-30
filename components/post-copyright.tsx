import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';

import { siteConfig } from '@/config/site';

export function PostCopyright() {
  return (
    <aside className="article-author" aria-label="关于作者">
      <Image
        src="/assets/images/keeppuresmile.jpg"
        alt={`${siteConfig.title}公众号二维码`}
        width={108}
        height={108}
        unoptimized
      />
      <div>
        <strong>{siteConfig.title}</strong>
        <p>微信扫码，关注一个有故事的程序员。</p>
        <a href="https://www.cxy521.com/" target="_blank" rel="noreferrer">
          程序员资源导航
          <ArrowUpRight size={15} aria-hidden />
        </a>
      </div>
    </aside>
  );
}
