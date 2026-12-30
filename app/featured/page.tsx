import { HomeLayout } from '@/components/home-layout';
import { getFeaturedPosts } from '@/lib/home';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata('精选文章', '/featured');

export default function Featured() {
  return <HomeLayout featured page={1} totalPages={1} posts={getFeaturedPosts()} />;
}
