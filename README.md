# 我的个人博客（VitePress）

一个可以**持续更新、自动部署**的静态博客。文章就是 Markdown 文件，无需服务器和数据库。

## 三种「更新」分别怎么实现

| 需求 | 实现方式 |
| --- | --- |
| 写作时实时预览 | 本地开发服务器热更新：保存文件，浏览器自动刷新 |
| 改完自动上线 | 推送到 GitHub `main` 分支，Actions 自动构建并发布到 GitHub Pages |
| 访客互动数据（评论） | 可选接入 Giscus，评论基于 GitHub Discussions，无需自建后端 |

> 说明：纯静态站点没有自己的数据库，**新文章发布后，已经打开页面的访客需要刷新才能看到**；评论等互动内容由 Giscus 等第三方服务提供。如果未来需要「不刷新页面自动出现新内容」，可以再扩展定时轮询数据源或引入轻量后端。

---

## 一、本地运行

需要 Node.js 18 或更高版本（当前电脑已安装）。

```bash
npm install       # 首次运行安装依赖
npm run dev       # 启动本地预览，默认 http://localhost:5173
```

其他命令：

```bash
npm run build     # 构建静态产物到 docs/.vitepress/dist
npm run preview   # 在本地预览构建产物
npm run new "文章标题"   # 自动生成一篇带日期的新文章
```

## 二、写文章

### 方式 A：命令生成（推荐）

```bash
npm run new "我的新文章"
```

会在 `docs/posts/` 下生成 `YYYY-MM-DD-标题.md`，填好标题和日期，直接写正文即可。

### 方式 B：手动新建

在 `docs/posts/` 下新建 `.md` 文件，文件开头保留 frontmatter：

```yaml
---
title: 文章标题
date: 2026-12-16
tags: [标签]
excerpt: 显示在列表中的摘要
---
```

首页和文章列表会**自动收录**新文章并按日期倒序排列，无需手动登记。

图片放在 `docs/public/images/`，正文用 `![描述](/images/文件名.jpg)` 引用。

## 三、个性化配置

编辑 `docs/.vitepress/config.mts`：

- `title` / `description`：站点名称与描述；
- `nav`：顶部导航；
- `socialLinks`：GitHub、邮箱等图标链接；
- `footer`：页脚版权；
- `giscus`：评论区配置（见下文）。

调整主题色：编辑 `docs/.vitepress/theme/custom.css` 顶部的 `--vp-c-brand-1` 等变量。

个人介绍页：修改 `docs/about.md`。

## 四、部署到 GitHub Pages（推送自动上线）

1. 在 GitHub 新建一个**公开仓库**（例如 `my-blog`）。
2. 把本项目推送到 `main` 分支：

   ```bash
   git init
   git add .
   git commit -m "init: 个人博客"
   git branch -M main
   git remote add origin https://github.com/shzh26/my-blog.git
   git push -u origin main
   ```

3. 打开仓库 **Settings → Pages**，在 **Build and deployment → Source** 中选择 **GitHub Actions**（不需要选分支目录）。
4. 等待 **Actions** 页面中的 `Deploy Blog to GitHub Pages` 工作流变成绿色，站点即可通过
   `https://shzh26.github.io/my-blog/` 访问。
5. 以后每次 `git push`，都会自动重新构建部署。

> 项目站点的资源前缀 `/my-blog/` 已在配置中根据 GitHub 仓库名自动适配；
> 如果使用自定义域名或部署到 Vercel / Netlify，则无需此前缀。

### 备选：部署到 Vercel / Netlify

1. 将仓库导入 [Vercel](https://vercel.com) 或 [Netlify](https://www.netlify.com)；
2. 构建命令填 `npm run build`，输出目录填 `docs/.vitepress/dist`；
3. 保存后即获得线上地址，之后推送同样自动部署。

## 五、开启评论区（可选）

评论使用 [Giscus](https://giscus.app/zh-CN)，前提是有一个公开的 GitHub 仓库：

1. 打开 [giscus.app](https://giscus.app/zh-CN)，按提示输入你的仓库名；
2. 确保仓库已开启 **Discussions**（仓库 Settings → General → Features → Discussions），并按提示安装 Giscus App；
3. 在 giscus 页面拿到 `data-repo-id` 和 `data-category-id`；
4. 填入 `docs/.vitepress/config.mts` 的 `themeConfig.giscus`：

   ```ts
   giscus: {
     repo: 'shzh26/my-blog',
     repoId: 'R_xxx',
     category: 'General',
     categoryId: 'DIC_xxx'
   }
   ```

5. 重新推送，每篇文章底部会出现评论区；留空配置则不显示。

## 六、目录结构

```
.
├── .github/workflows/deploy.yml   # GitHub Actions 自动部署
├── scripts/new-post.mjs           # 新建文章脚本
├── docs/
│   ├── index.md                   # 首页（含最新文章）
│   ├── about.md                   # 关于页
│   ├── posts/                     # 所有文章（Markdown）
│   │   ├── index.md               # 文章列表页
│   │   ├── hello-world.md
│   │   └── markdown-guide.md
│   └── .vitepress/
│       ├── config.mts             # 站点配置
│       ├── posts.data.ts          # 文章列表自动扫描
│       └── theme/                # 自定义样式与评论组件
└── package.json
```

## 七、常见问题

- **构建提示 `npm ci` 失败**：确认 `package-lock.json` 已随代码提交；本地成功执行过 `npm install` 就会生成它。
- **GitHub Pages 样式丢失**：通常是资源前缀不对。本项目已自动处理；若手动设置过 `BASE_PATH`，请确认形如 `/仓库名/`。
- **想换电脑写作**：克隆仓库后 `npm install` 即可；文章都在 `docs/posts/` 中，随 Git 同步。
