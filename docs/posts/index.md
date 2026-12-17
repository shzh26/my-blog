---
title: 所有文章
---

# 所有文章

<script setup>
import { withBase } from 'vitepress'
import { data as posts } from '../posts.data'
</script>

<div class="post-list-page">
  <article v-for="post in posts" :key="post.url" class="post-entry">
    <a class="post-link" :href="withBase(post.url)">
      <span class="post-title">{{ post.title }}</span>
      <span class="post-date">{{ post.date }}</span>
    </a>
    <p v-if="post.excerpt" class="post-excerpt">{{ post.excerpt }}</p>
    <div v-if="post.tags && post.tags.length" class="post-tags">
      <span v-for="tag in post.tags" :key="tag" class="post-tag">#{{ tag }}</span>
    </div>
  </article>

  <p v-if="!posts.length" style="color: var(--blog-text-soft); margin-top: 24px;">
    还没有文章，运行 <code>npm run new "我的第一篇文章"</code> 开始写作吧。
  </p>
</div>
