
import { WechatButton } from '@/components/wechat-button';
import { siteConfig } from '@/config/site';

export function Hero() {
  return (
    <section className="hero">
      <div className="wrap">
        <h1>{siteConfig.subtitle}<span aria-hidden="true" className="seal">微笑</span></h1>
        <p>我是纯洁的微笑，一个有故事的程序员。</p>
        <div className="social-links">
          <a href={siteConfig.github} target="_blank" rel="noreferrer">
            <span className="github-mark" aria-hidden />GitHub
          </a>
          <WechatButton />
        </div>
      </div>
    </section>
  );
}
