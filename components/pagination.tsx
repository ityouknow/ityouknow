import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type Props = {
  page: number;
  totalPages: number;
  basePath?: string;
};

export function Pagination({ page, totalPages, basePath = '' }: Props) {
  if (totalPages <= 1) return null;
  const href = (n: number) => n === 1 ? (basePath || '/') : `${basePath}/page/${n}`;
  const numbers = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(n => n === 1 || n === totalPages || Math.abs(n - page) <= 1);
  return (
    <nav className="pagination" aria-label="文章分页">
      {page > 1 && <Link href={href(page - 1)} aria-label="上一页"><ChevronLeft size={18} /></Link>}
      {numbers.map((n, index) => (
        <div key={n}>
          {n - numbers[index - 1] > 1 && <span aria-hidden>…</span>}
          {n === page ? <span aria-current="page">{n}</span> :
            <Link href={href(n)} aria-label={`第 ${n} 页`}>{n}</Link>}
        </div>
      ))}
      {page < totalPages && <Link href={href(page + 1)} aria-label="下一页"><ChevronRight size={18} /></Link>}
    </nav>
  );
}
