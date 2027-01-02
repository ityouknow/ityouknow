# 纯洁的微笑 · Next.js 版

> 使用 Next.js App Router + Tailwind CSS + shadcn/ui 重构后的博客代码。文章、专题与静态页面全部来自本地 Markdown 资产，方便继续维护。

## 技术栈

- **Next.js 14**（App Router）负责路由与静态导出，保持旧站 URL（`/yyyy/mm/dd/slug`、`*.html`）的可访问性。
- **Tailwind CSS + shadcn/ui** 构建主题与常用组件，便于快速扩展风格。
- **内容来源**：`content/posts`、`content/pages` 存放 Markdown，`legacy-jekyll/_includes` 中的个别组件被解析为 HTML 片段。

## 本地开发

```bash
npm install
npm run dev
```

- Markdown 文章位于 `content/posts`，文件名沿用 `YYYY-MM-DD-title.md`；页面位于 `content/pages`。
- 新增专题只需在 `config/site.ts` 中注册 section（可选择 `category`/`page`/`archive` 类型）。
- 运行 `npm run build` 或 `npm run export` 执行 Next.js 静态导出，部署目录为 `out/`。

## 搜索引擎和订阅

构建会生成 `/robots.txt`、`/sitemap.xml` 和 `/rss.xml`。站点地图覆盖首页、分页、专题及文章。RSS 提供最近 50 篇文章的摘要。发布前请核对 `config/site.ts` 中的 `siteConfig.url` 与实际域名，使用 GitHub Pages 自定义域名时一并核对 `public/CNAME`。

## 目录速览

```
app/                 # Next.js App Router 页面
components/          # UI 组件（包含 shadcn/ui 封装）
config/site.ts       # 站点元数据、导航、专题配置
content/posts        # Markdown 文章（按年份 & 主题整理）
content/pages        # 友链 / About 等静态页面
legacy-jekyll/       # 仅保留现有页面引用的旧版 Jekyll include 片段
public/assets        # 静态资源、图片
```

## 阅读与维护

- 按 / 或 Ctrl / Cmd + K 打开搜索，输入标题、分类、关键词或日期。首次打开才加载搜索索引。按 Esc 关闭。
- 首页精选文章在 lib/home.ts 的 picks 中维护，条目对应文章文件名，省略 .md。每页展示 20 篇文章。
- 首页水墨图、封面和 Ma Shan Zheng 字体子集及许可位于 public/assets/blog。更改首页题字时，请同步检查字符覆盖范围。
- 建议使用 Node.js 22。运行 npm run typecheck、npm run lint 和 npm run build 后，执行 npm run check:export 校验导出的文章、站点地图、搜索索引和 RSS。
- npm start 在 http://127.0.0.1:3000 预览 out/。静态服务器需支持将无扩展名路径映射到同名 .html 文件，并保留 .txt 文件用于站内导航。

## GitHub Webhook 自动部署

GitHub 仓库 `ityouknow/ityouknow` 的 push Webhook 通知
`https://www.ityouknow.com/__blog_deploy_webhook`。仅接受签名正确的 master 推送，
服务器合并连续通知，使用独立非 root 用户拉取最新 master 并构建、校验静态站点，
再由固定部署脚本切换个人博客 Nginx 根目录。验证失败自动回滚，不影响其他站点。

首次设置（仅一次）：

1. 将随机生成的 Webhook secret 放在本机 `/tmp/ityouknow-webhook-secret/secret`，权限 600。
   不要将其提交到 GitHub。随后运行 `bash deploy/install-webhook.sh`，安装服务器监听器、构建任务和 HTTPS 路由。
   服务器需要 Git、Python 3、systemd、Nginx、可访问 GitHub/npm，以及足够的构建空间和内存。
2. GitHub Settings → Webhooks：设置上面的 HTTPS 地址、Content type 为 application/json、
   Secret 为同一个值，开启 SSL verification、仅订阅 push。初次 ping 应返回 200。
3. 推送 master，检查服务器日志及网站。成功后 `/var/lib/ityouknow-webhook/state/current-sha` 记录已部署提交。

服务器排查命令：

```bash
journalctl -u ityouknow-webhook.service -u ityouknow-webhook-build.service -n 100 --no-pager
cat /var/lib/ityouknow-webhook/state/current-sha
```

Webhook 返回 202 代表收到请求，并不代表部署成功。核对构建日志中的 `Deployed` 和
`current-sha` 是否与 GitHub master 一致。服务器保留当前和前一个发布版本。

构建机先从 GitHub 获取 master 的提交和目录树，再按对象 ID 每批下载最多 8 个缺失文件。
每批最多尝试 3 次；中断后下一轮复用已完成的批次，不要删除构建目录的 `.git`。
每 5 分钟轮询一次 master，漏收通知或构建失败时补发任务。日志中出现
`Poll queued master` 表示由轮询触发，不能据此认定 Webhook 已送达。
修改 `deploy/webhook/` 后需单独更新服务器上的对应脚本，博客发布不会自动替换它们。
