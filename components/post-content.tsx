'use client';

import { useEffect, useRef } from 'react';

function enableCopy(code: HTMLElement) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy-code';
  button.setAttribute('aria-live', 'polite');
  button.textContent = '复制代码';
  let reset: number;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      button.textContent = '已复制';
    } catch {
      window.getSelection()?.selectAllChildren(code);
      button.textContent = '请手动复制';
    }
    window.clearTimeout(reset);
    reset = window.setTimeout(() => {
      button.textContent = '复制代码';
    }, 2200);
  };
  code.before(button);
  return () => {
    window.clearTimeout(reset);
    button.remove();
  };
}

function showImageFallback(image: HTMLImageElement) {
  if (!/^https?:/.test(image.src)) return;
  if (image.closest('a')) {
    image.alt = image.alt || '图片加载失败';
    return;
  }
  const link = document.createElement('a');
  link.href = image.src;
  link.target = '_blank';
  link.rel = 'noreferrer';
  link.textContent = image.alt ? `查看原图 · ${image.alt}` : '查看原图';
  image.replaceWith(link);
}

export function PostContent({ html }: { html: string }) {
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const content = body.current;
    if (!content) return;
    const cleanups = Array.from(
      content.querySelectorAll<HTMLElement>('pre[data-language] > code'),
      enableCopy,
    );
    for (const image of content.querySelectorAll('img')) {
      image.onerror = () => showImageFallback(image);
      if (image.complete && !image.naturalWidth) showImageFallback(image);
    }
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [html]);

  return <div className="markdown-body" ref={body} dangerouslySetInnerHTML={{ __html: html }} />;
}
