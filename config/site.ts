export type SectionType = 'category' | 'page' | 'archive';

export type SectionDefinition = {
  slug: string;
  label: string;
  type: SectionType;
  description?: string;
  filter?: {
    categories?: string[];
    keywords?: string[];
  };
  pageFile?: string;
};

export type OpenSourceProject = {
  name: string;
  description: string;
  href: string;
};

export const sections: Record<string, SectionDefinition> = {
  money: {
    slug: 'money',
    label: '挣钱',
    type: 'category',
    description: '打磨副业与财富增量的实战记录。',
    filter: { categories: ['money'] },
  },
  'spring-cloud': {
    slug: 'spring-cloud',
    label: 'Spring Cloud',
    type: 'category',
    description: '经典 Spring Cloud 教程与微服务落地经验。',
    filter: { categories: ['springcloud'] },
  },
  it: {
    slug: 'it',
    label: '深度',
    type: 'category',
    description: '关注一线技术趋势与行业洞察。',
    filter: { categories: ['it'] },
  },
  life: {
    slug: 'life',
    label: '故事',
    type: 'category',
    description: '记录程序员的生活与心境。',
    filter: { categories: ['life'] },
  },
  arch: {
    slug: 'arch',
    label: '架构',
    type: 'category',
    description: '微服务与高可用架构的一线经验。',
    filter: { categories: ['arch'], keywords: ['架构'] },
  },
  link: {
    slug: 'link',
    label: '友链',
    type: 'page',
    description: '朋友们的站点与个人出没地。',
  },
  about: {
    slug: 'about',
    label: '关于',
    type: 'page',
    description: '从 Java 开发到研发管理，我在这里记录写作、创业和 AI 跨境实践。',
  },
  'spring-boot': {
    slug: 'spring-boot',
    label: 'Spring Boot',
    type: 'category',
    description: 'Spring Boot 快速入门与最佳实践。',
    filter: { categories: ['springboot'] },
  },
  java: {
    slug: 'java',
    label: 'Java / JVM',
    type: 'category',
    description: '深入理解 JVM、Java 性能与生态。',
    filter: { categories: ['java', 'jvm'] },
  },
  python: {
    slug: 'python',
    label: 'Python',
    type: 'category',
    description: 'Python 入门与百日计划记录。',
    filter: { categories: ['python'] },
  },
  archives: {
    slug: 'archives',
    label: '归档',
    type: 'archive',
    description: '按照年份整理的所有文章。',
  },
  payment: {
    slug: 'payment',
    label: '支付系统',
    type: 'category',
    filter: { categories: ['payment', 'pay'] },
  },
  fastdfs: {
    slug: 'fastdfs',
    label: 'FastDFS',
    type: 'category',
    filter: { categories: ['FastDFS'] },
  },
  mongodb: {
    slug: 'mongodb',
    label: 'MongoDB',
    type: 'category',
    filter: { categories: ['mongodb'] },
  },
  docker: {
    slug: 'docker',
    label: 'Docker',
    type: 'category',
    filter: { categories: ['docker'] },
  },
  'open-source': {
    slug: 'open-source',
    label: '开源项目',
    type: 'page',
    description: '维护中的开源项目与工具。',
  },
  cartoon: {
    slug: 'cartoon',
    label: '不会笑青年',
    type: 'category',
    filter: { categories: ['cartoon'] },
  },
  geektime: {
    slug: 'geektime',
    label: '极客时间',
    type: 'category',
    filter: { categories: ['geektime'] },
  },
  gitchat: {
    slug: 'gitchat',
    label: 'GitChat',
    type: 'category',
    filter: { categories: ['gitchat'] },
  },
};

export const siteConfig = {
  title: '纯洁的微笑',
  subtitle: '分享技术，品味人生',
  description:
    '纯洁的微笑的个人技术博客，聚焦 Spring Boot、Spring Cloud、微服务、云原生与程序员职业成长。',
  keywords: [
    'ityouknow',
    '纯洁的微笑',
    'Spring Boot',
    'Spring Cloud',
    '微服务',
    'Java',
    '架构',
    '程序员故事',
  ],
  url: 'https://www.ityouknow.com',
  email: 'ityouknow@126.com',
  github: 'https://github.com/ityouknow',
  repository: 'ityouknow/ityouknow.github.io',
  menus: ['it', 'life', 'archives', 'about'],
  externalMenus: [
    { label: '程序员导航', href: 'https://www.cxy521.com/' },
    { label: 'AI跨境', href: 'https://my.feishu.cn/wiki/LYgjw5ORoirxvQkhdroc44TnnRf' },
  ],
  topics: ['spring-boot', 'spring-cloud', 'java', 'python', 'docker', 'arch'],
  moreTopics: ['mongodb', 'payment', 'fastdfs'],
  openSourceProjects: [
    {
      name: 'spring-boot-examples',
      description: 'Spring Boot 从入门到实战的示例合集。',
      href: 'https://github.com/ityouknow/spring-boot-examples',
    },
    {
      name: 'spring-cloud-examples',
      description: 'Spring Cloud 组件的最小可运行示例。',
      href: 'https://github.com/ityouknow/spring-cloud-examples',
    },
    {
      name: 'docker-learning',
      description: '常用中间件的 Dockerfile 与部署脚本。',
      href: 'https://github.com/ityouknow/docker-learning',
    },
  ] satisfies OpenSourceProject[],
  sections,
};

export type SiteConfig = typeof siteConfig;

export function findSectionSlugByCategory(category?: string) {
  if (!category) return null;
  const lowered = category.toLowerCase();
  const match = Object.values(sections).find(
    (section) =>
      section.type === 'category' &&
      section.filter?.categories?.some((candidate) => candidate.toLowerCase() === lowered),
  );
  return match?.slug ?? null;
}
