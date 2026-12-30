'use client';

import { useRef } from 'react';
import { X } from 'lucide-react';
import Image from 'next/image';

export function WechatButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
        <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden>
          <path d="M9.2 2C4.2 2 .5 5.3.5 9.2c0 2.2 1.2 4.2 3.1 5.5l-.8 2.7 3.1-1.6c1.1.3 2 .5 3 .5a6.4 6.4 0 0 1-.3-1.9c0-4.1 3.9-7.2 8.5-7.2h.5C16.6 4.2 13.3 2 9.2 2Zm-3 6.2a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Zm6 0a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z"/>
          <path d="M16.9 8.5c-4 0-7.1 2.7-7.1 5.9s3.1 5.9 7.1 5.9c.9 0 1.7-.1 2.5-.4l2.7 1.4-.7-2.3c1.6-1.1 2.6-2.7 2.6-4.6 0-3.2-3.2-5.9-7.1-5.9Zm-2.4 5a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Zm4.8 0a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z"/>
        </svg>
        微信公众号
      </button>
      <dialog className="wechat" ref={dialog} aria-label="微信公众号" onClick={e => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}>
        <div>
          <button type="button" className="icon-button" aria-label="关闭" onClick={() => dialog.current?.close()}><X size={18} /></button>
          <h2>纯洁的微笑</h2>
          <Image src="/assets/images/keeppuresmile.jpg" width={202} height={202} unoptimized alt="纯洁的微笑公众号二维码" />
          <p>微信扫码或搜索 keeppuresmile</p>
          <a href="https://mp.weixin.qq.com/s/kQE13hNMvoVco1p0Q9UF7A" target="_blank" rel="noreferrer">在微信中查看文章</a>
        </div>
      </dialog>
    </>
  );
}
