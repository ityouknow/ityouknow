'use client';

import { Search, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { SearchEntry } from '@/app/search-index.json/route';
import './site-search.css';

const PAGE_SIZE = 24;

function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
}

function findMatches(index: SearchEntry[], query: string) {
  if (!query) return index.slice(0, 6);
  const words = query.split(/\s+/).map(normalize);
  const titles: SearchEntry[] = [];
  const other: SearchEntry[] = [];
  for (const entry of index) {
    const title = normalize(entry.title);
    if (words.every((word) => title.includes(word))) {
      titles.push(entry);
    } else {
      const terms = normalize(entry.terms + ' ' + entry.date);
      if (words.every((word) => title.includes(word) || terms.includes(word))) other.push(entry);
    }
  }
  return titles.concat(other);
}

export function SiteSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const loading = useRef(false);
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const trimmed = query.trim();
  const matches = useMemo(() => findMatches(index ?? [], trimmed), [index, trimmed]);

  function resultStatus() {
    if (failed) return '暂时无法加载文章索引';
    if (!index) return '正在加载文章…';
    if (!trimmed) return '最近更新';
    return matches.length ? `找到 ${matches.length} 篇文章` : '没有找到相关文章，试试其他关键词';
  }

  const loadIndex = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    setFailed(false);
    try {
      const response = await fetch('/search-index.json');
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error();
      setIndex(data);
    } catch {
      setFailed(true);
    } finally {
      loading.current = false;
    }
  }, []);

  function changeQuery(text: string) {
    setQuery(text);
    setLimit(PAGE_SIZE);
    if (results.current) results.current.scrollTop = 0;
  }

  const openSearch = useCallback(() => {
    if (!dialog.current?.open) {
      changeQuery('');
      dialog.current?.showModal();
      if (!index) void loadIndex();
    }
    input.current?.focus();
  }, [index, loadIndex]);

  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      const modifier = event.metaKey || event.ctrlKey;
      const editing =
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.matches('input, textarea, select'));
      if ((modifier && event.key.toLowerCase() === 'k') || (!modifier && event.key === '/' && !editing)) {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [openSearch]);

  function navigate(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.nativeEvent.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    const items = Array.from(results.current?.querySelectorAll<HTMLElement>('a, button') ?? []);
    if (!items.length) return;
    if (event.key === 'Enter') {
      if (event.target === input.current) {
        event.preventDefault();
        items[0].click();
      }
      return;
    }
    const current = items.findIndex((item) => item === event.target);
    if (current < 0 && event.target !== input.current) return;
    event.preventDefault();
    if (event.key === 'ArrowDown') items[current + 1]?.focus();
    else (items[current - 1] ?? input.current)?.focus();
  }

  return (
    <>
      <button
        type="button"
        className="icon-button"
        onClick={openSearch}
        title="搜索文章 (/)"
        aria-label="搜索文章"
        aria-keyshortcuts="/ Meta+K Control+K"
        aria-haspopup="dialog"
      >
        <Search size={20} aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        aria-label="搜索文章"
        className="site-search"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onKeyDown={navigate}
      >
        <div className="site-search-box">
          <div className="site-search-field">
            <Search size={20} aria-hidden="true" />
            <input
              ref={input}
              type="text"
              aria-label="搜索文章标题、分类或标签"
              placeholder="搜索文章标题、分类或标签"
              autoComplete="off"
              enterKeyHint="search"
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                aria-label="清空搜索"
                onClick={() => {
                  changeQuery('');
                  input.current?.focus();
                }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={() => dialog.current?.close()}>
              取消
            </button>
          </div>
          <div className="site-search-results" ref={results}>
            <p role="status">{resultStatus()}</p>
            {failed && (
              <button type="button" onClick={loadIndex}>
                重新加载
              </button>
            )}
            {matches.slice(0, limit).map((entry) => (
              <Link
                href={entry.href}
                key={entry.href}
                prefetch={false}
                onClick={() => dialog.current?.close()}
              >
                <span>{entry.title}</span>
                <time dateTime={entry.date}>{entry.date}</time>
              </Link>
            ))}
            {matches.length > limit && (
              <button type="button" onClick={() => setLimit(limit + PAGE_SIZE)}>
                显示更多文章
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
