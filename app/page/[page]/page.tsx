import { notFound } from 'next/navigation';

import { pageMetadata } from '@/lib/metadata';
import { HomeLayout } from '@/components/home-layout';
import { getHomePagination, getHomeStaticParams } from '@/lib/home';

export const dynamicParams = false;

export function generateStaticParams() {
  return getHomeStaticParams().map((page) => ({ page }));
}

export function generateMetadata({ params }: { params: { page: string } }) {
  const pageNumber = Number(params.page);
  if (Number.isNaN(pageNumber)) return {};
  return pageNumber === 1 ? { alternates: { canonical: '/' } } : pageMetadata(`第 ${pageNumber} 页`, `/page/${pageNumber}`);
}

export default function HomePageByIndex({ params }: { params: { page: string } }) {
  const pageNumber = Number(params.page);
  if (!Number.isInteger(pageNumber) || pageNumber < 1) {
    notFound();
  }
  const { page, totalPages, latestPosts } = getHomePagination(pageNumber);
  if (pageNumber > totalPages) {
    notFound();
  }

  return <HomeLayout page={page} totalPages={totalPages} posts={latestPosts} />;
}
