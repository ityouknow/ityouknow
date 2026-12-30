import { sections } from '@/config/site';
import { filterPostsBySection, getAllPosts, type PostMeta } from '@/lib/posts';

const POSTS_PER_PAGE = 20;
const hiddenCategories = new Set(['gitchat', 'geektime']);

// A small reading list across series. Dates keep similarly named posts distinct.
const picks = [
  '2017-01-10-ten-billion-architecture-history',
  '2016-11-20-six-years-program',
  '2023-01-01-spring-boot-quick-start',
  '2017-05-01-simple-springcloud',
  '2017-02-16-ten-billion-gold-platform-firefighting-story',
  '2019-06-04-tech-leader',
  '2019-05-15-freelance',
  '2019-07-15-digital-nomad',
  '2022-10-10-cy',
];

export function getFeaturedPosts() {
  const byId = new Map(getAllPosts().map(post => [`${post.date}-${post.segments.slug}`, post]));
  return picks.flatMap(id => byId.get(id) ?? []);
}

function getVisiblePosts() {
  return getAllPosts().filter((post) => !hiddenCategories.has(post.category?.toLowerCase() ?? ''));
}

export function paginate(posts: PostMeta[], page: number) {
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const start = (page - 1) * POSTS_PER_PAGE;
  return { page, totalPages, latestPosts: posts.slice(start, start + POSTS_PER_PAGE) };
}

export function getHomePagination(page: number) {
  return paginate(getVisiblePosts(), page);
}

export function getHomeStaticParams() {
  return Array.from({ length: getHomePagination(1).totalPages }, (_, index) => String(index + 1));
}

export function getCategoryPagePaths() {
  return Object.values(sections).filter(s => s.type === 'category').flatMap(({ slug }) => {
    const { totalPages } = paginate(filterPostsBySection(slug), 1);
    return Array.from({ length: totalPages - 1 }, (_, i) => [slug, 'page', String(i + 2)]);
  });
}
