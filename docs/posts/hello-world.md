---
title: 你好，世界：博客使用指南
date: 2026-12-16
tags: [教程, 公告]
excerpt: 三分钟学会如何写文章、本地实时预览，并把更新自动发布到线上。
---

# 你好，世界 👋

这是你的博客第一篇文章。这个站点基于 **VitePress** 构建：文章就是普通的 Markdown 文件，不需要数据库，也不需要手动维护文章列表。

## 一、写一篇新文章

在项目根目录运行：

```bash
npm run new "文章标题"
```

脚本会自动在 `docs/posts/` 下创建一个带日期的 Markdown 文件。你也可以手动新建，例如 `docs/posts/my-note.md`。

每篇文章顶部的 `---` 区域是**前言（frontmatter）**：

```yaml
---
title: 文章标题
date: 2026-12-16
tags: [标签1, 标签2]
excerpt: 一句话摘要，会显示在首页和文章列表中。
---
```

正文从 `# 标题` 之后开始，使用标准 Markdown 语法。

## 二、本地实时预览

```bash
npm run dev
```

打开终端提示的地址（默认是 `http://localhost:5173`）。之后每次保存 Markdown 文件，浏览器都会**自动热更新**，无需手动刷新。

## 三、发布上线

1. 把项目推送到 GitHub 仓库；
2. 在仓库 **Settings → Pages** 中，将 Source 设置为 **GitHub Actions**；
3. 之后每次 `git push` 到 `main` 分支，GitHub Actions 都会自动构建并部署。

详细步骤（包括 Vercel 一键部署、评论区开启、自定义域名）见项目根目录的 `README.md`。

## 四、下一步可以做什么

- 修改 `docs/.vitepress/config.mts` 中的站点名称、导航和社交链接；
- 替换 `docs/about.md` 为你的个人介绍；
- 删除这篇示例文章，开始记录你自己的内容。

写作愉快！
