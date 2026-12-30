'use client';

import { ChevronDown, List } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type { PostHeading } from '@/lib/posts';

export function PostDirectory({ headings }: { headings: PostHeading[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const targets = headings.map(({ id }) => document.getElementById(id));
    function update() {
      let current = '';
      for (const target of targets) {
        if (!target) continue;
        if (target.getBoundingClientRect().top > 120) break;
        current = target.id;
      }
      setActive(current);
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [headings]);

  useEffect(() => {
    const container = list.current;
    const link = container?.querySelector<HTMLElement>('[aria-current]');
    if (!container || !link || !container.clientHeight) return;
    const top = link.offsetTop;
    if (
      top < container.scrollTop ||
      top + link.offsetHeight > container.scrollTop + container.clientHeight
    ) {
      container.scrollTop = top - container.clientHeight / 2;
    }
  }, [active, open]);

  return (
    <nav className="article-directory" aria-label="文章目录">
      <h2>
        <List size={18} aria-hidden />
        文章目录
      </h2>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="heading-list"
        onClick={() => setOpen(!open)}
      >
        <List size={18} aria-hidden />
        文章目录
        <ChevronDown size={17} aria-hidden />
      </button>
      <ol id="heading-list" ref={list}>
        {headings.map(({ id, text, level }) => (
          <li key={id} className={level === 3 ? 'is-nested' : undefined}>
            <a
              href={`#${id}`}
              aria-current={id === active ? 'location' : undefined}
              onClick={() => setOpen(false)}
            >
              {text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
