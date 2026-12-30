import { HomeLayout } from '@/components/home-layout';
import { getHomePagination } from '@/lib/home';

export default function Home() {
  const { page, totalPages, latestPosts } = getHomePagination(1);

  return <HomeLayout page={page} totalPages={totalPages} posts={latestPosts} />;
}
