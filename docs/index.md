---
layout: home

hero:
  name: 我的博客
  text: 记录与分享
  tagline: 用 Markdown 写作，保存即预览，推送即上线
  actions:
    - theme: brand
      text: 开始阅读
      link: /posts/
    - theme: alt
      text: 关于我
      link: /about

features:
  - icon: ✍️
    title: Markdown 写作
    details: 新增一个 .md 文件即可发布文章，支持代码高亮、表格、公式与图片。
  - icon: ⚡
    title: 实时预览
    details: 本地开发服务器支持热更新，保存文件后浏览器内容自动刷新。
  - icon: 🚀
    title: 自动部署
    details: 代码推送到 GitHub 后，由 Actions 自动构建并发布到 GitHub Pages。
---

<script setup>
import { withBase } from 'vitepress'
import { data as posts } from './posts.data'
</script>

<div class="latest-posts">
  <h2>最新文章</h2>
  <article v-for="post in posts.slice(0, 5)" :key="post.url" class="post-entry">
    <a class="post-link" :href="withBase(post.url)">
      <span class="post-title">{{ post.title }}</span>
      <span class="post-date">{{ post.date }}</span>
    </a>
    <p v-if="post.excerpt" class="post-excerpt">{{ post.excerpt }}</p>
  </article>
</div>
