'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';

import { sections, siteConfig } from '@/config/site';
import { SiteSearch } from '@/components/site-search';

const topics = [...siteConfig.topics, ...siteConfig.moreTopics];

function ThemeSwitch() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // The current tab can still switch themes without persistent storage.
    }
  }

  return (
    <button type="button" className="icon-button switch-theme" onClick={toggle} aria-label="切换明暗主题" title="切换明暗主题">
      <Moon size={20} className="moon" aria-hidden />
      <Sun size={20} className="sun" aria-hidden />
    </button>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const current = path.split('/')[1];
  const home = !current || current === 'page' || current === 'featured';
  const [mobile, setMobile] = useState(false);
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const topicTrigger = useRef<HTMLButtonElement>(null);

  function close() {
    setMobile(false);
    setOpen(false);
  }

  useEffect(close, [path]);

  useEffect(() => {
    if (!open && !mobile) return;
    function dismiss(event: Event) {
      if (event.target === toggle.current || toggle.current?.contains(event.target as Node)) return;
      if (!nav.current?.contains(event.target as Node)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (open) {
        setOpen(false);
        topicTrigger.current?.focus();
      } else {
        close();
        toggle.current?.focus();
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [mobile, open]);

  function link(slug: string) {
    return (
      <Link key={slug} href={`/${slug}`} aria-current={current === slug ? 'page' : undefined} onClick={close} prefetch={false}>
        {sections[slug].label}
      </Link>
    );
  }

  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link href="/" className="brand" onClick={close}>{siteConfig.title}</Link>
        <nav ref={nav} id="navigation" className={`primary-nav${mobile ? ' nav-open' : ''}`} aria-label="主导航">
          <Link href="/" onClick={close} aria-current={home ? 'page' : undefined}>首页</Link>
          <div className="topics-menu">
            <button ref={topicTrigger} type="button" className={topics.includes(current) ? 'active' : undefined}
              aria-expanded={open} aria-controls="topic-links" onClick={() => setOpen(!open)}>
              技术专栏 <ChevronDown size={15} aria-hidden />
            </button>
            <div id="topic-links" hidden={!open}>{topics.map(link)}</div>
          </div>
          {siteConfig.menus.map(link)}
          {siteConfig.externalMenus.map(({ label, href }) => (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer" onClick={close}>
              {label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <SiteSearch />
          <span className="action-divider" />
          <ThemeSwitch />
          <button ref={toggle} type="button" className="icon-button menu-trigger"
            aria-label={mobile ? '收起导航' : '展开导航'} aria-expanded={mobile} aria-controls="navigation"
            onClick={() => { setMobile(!mobile); setOpen(false); }}>
            {mobile ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  );
}
