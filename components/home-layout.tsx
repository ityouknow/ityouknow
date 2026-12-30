import Link from 'next/link';

import { Hero } from '@/components/hero';
import { Pagination } from '@/components/pagination';
import { PostList } from '@/components/post-list';
import { Sidebar } from '@/components/sidebar';
import { ViewSwitch } from '@/components/view-switch';
import type { PostMeta } from '@/lib/posts';

type Props = {
  page: number;
  totalPages: number;
  posts: PostMeta[];
  featured?: boolean;
};

export function HomeLayout({ page, totalPages, posts, featured = false }: Props) {
  return (
    <>
      <Hero />
      <div className="wrap columns">
        <section className="feed" aria-label="文章列表">
          <div className="feed-head">
            <nav aria-label="浏览文章">
              <Link href="/" aria-current={!featured ? 'page' : undefined}>最新文章</Link>
              <Link href="/featured" aria-current={featured ? 'page' : undefined}>精选文章</Link>
            </nav>
            <ViewSwitch />
          </div>
          <PostList posts={posts} />
          <Pagination page={page} totalPages={totalPages} />
        </section>
        <Sidebar />
      </div>
    </>
  );
}
