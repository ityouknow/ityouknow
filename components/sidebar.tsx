import Link from 'next/link';
import { ArrowUpRight, BookOpen, ChevronRight, Cloud, Coffee, GitFork, Layers, Leaf, Package, Ship } from 'lucide-react';

import { sections, siteConfig } from '@/config/site';
import { filterPostsBySection } from '@/lib/posts';

function TopicMark({ slug }: { slug: string }) {
  const common = { size: 23, strokeWidth: 2.3, 'aria-hidden': true } as const;
  switch (slug) {
    case 'spring-boot':
      return (
        <svg width="25" height="25" viewBox="0 0 24 24" aria-hidden>
          <path fill="#68b535" d="M6.2 2.7q.6-1 1.8-1h8q1.2 0 1.8 1l4.8 8.2q.6 1.1 0 2.2l-4.8 8.2q-.6 1-1.8 1H8q-1.2 0-1.8-1l-4.8-8.2q-.6-1.1 0-2.2Z"/>
          <path fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" d="M12 6v5m-3.6-3a5.5 5.5 0 1 0 7.2 0" />
        </svg>
      );
    case 'spring-cloud':
      return <Cloud {...common} color="#62b531" size={26} />;
    case 'java':
      return <Coffee {...common} color="#db6645" />;
    case 'python':
      return (
        <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden>
          <path fill="#3978a9" d="M6.2 6.4V4C6.2 1.6 7.6.6 12 .6c4.3 0 5.6 1 5.6 3.4v4.4c0 2-1.1 3.1-3.3 3.1H9.4c-2.8 0-4.3 1.5-4.3 4.3v1.8H3.8C1.5 17.6.5 16 .5 12c0-3.3 1-4.6 3.3-4.6H12v-1Z"/>
          <path fill="#f4be31" d="M17.8 17.6V20c0 2.4-1.4 3.4-5.8 3.4-4.3 0-5.6-1-5.6-3.4v-4.4c0-2 1.1-3.1 3.3-3.1h4.9c2.8 0 4.3-1.5 4.3-4.3V6.4h1.3c2.3 0 3.3 1.6 3.3 5.6 0 3.3-1 4.6-3.3 4.6H12v1Z"/>
          <circle cx="9" cy="3.6" r="1" fill="white"/><circle cx="15" cy="20.4" r="1" fill="white"/>
        </svg>
      );
    case 'docker':
      return <Ship {...common} color="#198ce0" />;
    case 'arch':
      return <Layers {...common} color="#8071c5" />;
    case 'mongodb':
      return <Leaf {...common} color="#48a853" />;
    default:
      return <Package {...common} color="#c58c45" />;
  }
}

function topic(slug: string) {
  const { label } = sections[slug];
  return (
    <Link href={`/${slug}`} prefetch={false} key={slug}>
      <span className="topic-icon"><TopicMark slug={slug} /></span>
      {label}
      <span className="count">{filterPostsBySection(slug).length} 篇</span>
      <ChevronRight size={15} aria-hidden />
    </Link>
  );
}

export function Sidebar() {
  return (
    <aside className="sidebar">
      <section className="topic-list">
        <h2><BookOpen size={21} aria-hidden />技术专栏</h2>
        {siteConfig.topics.map(topic)}
        <details>
          <summary>更多专栏<ChevronRight size={15} aria-hidden /></summary>
          {siteConfig.moreTopics.map(topic)}
        </details>
      </section>
      <section className="repo-list">
        <h2><GitFork size={21} aria-hidden />开源项目</h2>
        {siteConfig.openSourceProjects.map(({ name, href, description }) => (
          <a key={href} href={href} target="_blank" rel="noreferrer">
            <strong>{name}<ArrowUpRight size={15} aria-hidden /></strong>
            <p>{description}</p>
          </a>
        ))}
      </section>
    </aside>
  );
}
