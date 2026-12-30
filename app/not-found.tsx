import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap empty">
      <h1>404 · 没找到这一页</h1>
      <p>可以试试搜索文章标题，或到归档里按年份查找。</p>
      <Link href="/">返回首页</Link> · <Link href="/archives">查看归档</Link>
    </div>
  );
}
