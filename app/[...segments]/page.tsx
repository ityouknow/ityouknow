import { notFound } from 'next/navigation';

import { ArticleView } from '@/components/article-view';
import { Pagination } from '@/components/pagination';
import { PostList } from '@/components/post-list';
import { Sidebar } from '@/components/sidebar';
import { ViewSwitch } from '@/components/view-switch';
import { sections, type SectionDefinition } from '@/config/site';
import { getCategoryPagePaths, paginate } from '@/lib/home';
import { pageMetadata } from '@/lib/metadata';
import { getPage } from '@/lib/pages';
import { getPostHref } from '@/lib/post-utils';
import { filterPostsBySection, getAllPosts, getPost, getPostBySegments, groupPostsByYear } from '@/lib/posts';

type Props = { params: { segments: string[] } };


export function generateStaticParams() {
  const posts = getAllPosts().map(({ segments }) => [segments.year, segments.month, segments.day, segments.slug]);
  const pages = Object.keys(sections).map(slug => [slug]);
  return [...posts, ...pages, ...getCategoryPagePaths()].map(segments => ({ segments }));
}

function postSegments([year, month, day, slug]: string[]) {
  // App Router passes URL-encoded catch-all components even during static rendering.
  return { year, month, day, slug: decodeURIComponent(slug) };
}

export function generateMetadata({ params: { segments } }: Props) {
  if (segments.length === 4) {
    const post = getPostBySegments(postSegments(segments));
    if (!post) return {};
    return pageMetadata(post.title, getPostHref(post), post.description || post.excerpt, post.date);
  }
  const section = sections[segments[0]];
  if (!section) return {};
  const title = segments.length === 3 ? `${section.label} · 第 ${segments[2]} 页` : section.label;
  return pageMetadata(title, '/' + segments.join('/'), section.description);
}

export default async function SegmentsPage({ params: { segments } }: Props) {
  if (segments.length === 4) {
    const post = await getPost(postSegments(segments));
    if (!post) notFound();
    const posts = getAllPosts();
    const index = posts.findIndex(item => item.filePath === post.filePath);
    return <ArticleView post={post} newer={posts[index - 1] ?? null} older={posts[index + 1] ?? null} />;
  }

  const [slug, mode, number] = segments;
  if (!Object.hasOwn(sections, slug)) notFound();
  const section = sections[slug];
  if (segments.length === 3 && section.type === 'category' && mode === 'page' && /^\d+$/.test(number) && Number(number) >= 2) {
    return <Category section={section} page={Number(number)} />;
  }
  if (segments.length !== 1) notFound();
  if (section.type === 'category') return <Category section={section} page={1} />;
  if (section.type === 'archive') return <Archive />;

  const page = await getPage(slug);
  if (!page) notFound();
  return (
    <article className="wrap article-page">
      <header className="article-heading">
        <h1>{slug === 'link' ? '友链' : page.title}</h1>
        {section.description && <p>{section.description}</p>}
      </header>
      <div className="markdown-body" dangerouslySetInnerHTML={{ __html: page.html }} />
    </article>
  );
}

function Category({ section, page }: { section: SectionDefinition; page: number }) {
  const posts = filterPostsBySection(section.slug);
  const { latestPosts, totalPages } = paginate(posts, page);
  if (page > totalPages) notFound();
  return (
    <div className="wrap columns">
      <section className="feed">
        <header className="feed-head category-head">
          <div>
            <h1>{section.label}<span>{posts.length} 篇文章</span></h1>
            {section.description && <p>{section.description}</p>}
          </div>
          <ViewSwitch />
        </header>
        <PostList posts={latestPosts} />
        <Pagination page={page} totalPages={totalPages} basePath={`/${section.slug}`} />
      </section>
      <Sidebar />
    </div>
  );
}

function Archive() {
  const archive = groupPostsByYear();
  const years = Object.keys(archive).sort().reverse();
  return (
    <section className="wrap archive">
      <h1>文章归档<span>共 {getAllPosts().length} 篇</span></h1>
      <nav aria-label="按年份浏览">
        {years.map(year => <a key={year} href={`#year-${year}`}>{year}</a>)}
      </nav>
      {years.map(year => (
        <section key={year} id={`year-${year}`}>
          <h2>{year}<span>{archive[year].length} 篇</span></h2>
          <ul>
            {archive[year].map(post => (
              <li key={post.filePath}>
                <time dateTime={post.date}>{post.date.slice(5)}</time>
                <a href={getPostHref(post)}>{post.title}</a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
