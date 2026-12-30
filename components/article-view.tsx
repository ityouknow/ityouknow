import Link from 'next/link';
import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react';

import { PostContent } from '@/components/post-content';
import { PostCopyright } from '@/components/post-copyright';
import { PostDirectory } from '@/components/post-directory';
import { getPostCategory, getPostHref, getReadingMinutes } from '@/lib/post-utils';
import type { Post, PostMeta } from '@/lib/posts';

import './article.css';

type ArticleProps = {
  post: Post;
  newer: PostMeta | null;
  older: PostMeta | null;
};

export function ArticleView({ post, newer, older }: ArticleProps) {
  const category = getPostCategory(post);
  const showDirectory = !post.noPostNav && post.headings.length > 0;

  return (
    <article className={`wrap article-page${showDirectory ? ' with-directory' : ''}`}>
      <header className="article-heading">
        <div className="article-meta">
          <Link href={category.href}>{category.label}</Link>
          <time dateTime={post.date}>{post.date.replaceAll('-', '.')}</time>
          <span>
            <Clock3 size={14} aria-hidden />
            阅读约 {getReadingMinutes(post)} 分钟
          </span>
        </div>
        <h1>{post.title}</h1>
        {post.subtitle && <p>{post.subtitle}</p>}
      </header>

      {showDirectory && <PostDirectory key={getPostHref(post)} headings={post.headings} />}

      <div className="article-main">
        <PostContent key={getPostHref(post)} html={post.html} />
        <PostCopyright />
        {(newer || older) && (
          <nav className="article-adjacent" aria-label="相邻文章">
            {newer && (
              <Link href={getPostHref(newer)}>
                <span>
                  <ArrowLeft size={15} aria-hidden />
                  较新一篇
                </span>
                {newer.title}
              </Link>
            )}
            {older && (
              <Link href={getPostHref(older)} className="article-older">
                <span>
                  较早一篇
                  <ArrowRight size={15} aria-hidden />
                </span>
                {older.title}
              </Link>
            )}
          </nav>
        )}
      </div>
    </article>
  );
}
