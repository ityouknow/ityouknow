import Link from 'next/link';
import { CalendarDays, Clock3 } from 'lucide-react';

import { getPostHref, getPostCategory, getReadingMinutes } from '@/lib/post-utils';
import type { PostMeta } from '@/lib/posts';

// The nine illustrations share one responsive sprite. Only the illustrated themes
// get literal technology symbols; other stories use the landscape panels.
const covers: [RegExp, number][] = [
  [/docker\s*compose|^docker/i, 0],
  [/mybatis|mysql|mongodb|redis|jpa|数据库/i, 2],
  [/webflux|网关|并发|流量|响应式|负载/i, 3],
  [/邮件|上传|部署脚本|jenkins|消息队列|cloud/i, 5],
  [/架构|平台|支付|互联网|城市|高可用/i, 7],
  [/spring\s*boot.*(docker|入门)|spring\s*boot\s*$/i, 1],
  [/java|jvm|编程|学习|读书/i, 4],
  [/北漂|生涯|创业|职业|程序员|旅行/i, 8],
  [/家乡|生活|故乡|农村/i, 6],
];

function coverPosition(post: PostMeta) {
  const day = Number(post.segments.day);
  const fallback = post.category === 'springboot' ? [1, 4, 5, 7, 3] : [6, 8, 7, 4, 5, 3];
  const index = covers.find(([pattern]) => pattern.test(post.title))?.[1] ?? fallback[day % fallback.length];
  return `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%`;
}

export function PostList({ posts }: { posts: PostMeta[] }) {
  if (!posts.length) return <p className="empty">暂无文章，去<Link href="/archives">归档</Link>看看。</p>;
  return (
    <ol className="post-list">
      {posts.map(post => {
        const href = getPostHref(post);
        const category = getPostCategory(post);
        return (
          <li key={href}>
            <div className="cover" aria-hidden><span style={{ backgroundPosition: coverPosition(post) }} /></div>
            <div className="preview">
              <h2><Link prefetch={false} href={href}>{post.title}</Link></h2>
              <p>{post.description || post.excerpt}</p>
              <div className="preview-meta">
                <Link href={category.href} prefetch={false}>{category.label}</Link>
                <time dateTime={post.date}><CalendarDays size={14} aria-hidden />{post.date}</time>
                <span><Clock3 size={14} aria-hidden />{getReadingMinutes(post)} 分钟阅读</span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
