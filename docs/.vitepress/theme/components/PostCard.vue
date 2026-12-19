<script setup>
import { withBase } from 'vitepress'

defineProps({
  post: {
    type: Object,
    required: true
  }
})
</script>

<template>
  <article class="blog-card">
    <a class="blog-card-link" :href="withBase(post.url)">
      <h2 class="blog-card-title">{{ post.title }}</h2>
    </a>

    <div class="blog-meta">
      <span>{{ post.date }}</span>
      <template v-if="post.tags && post.tags.length">
        <span class="blog-meta-sep">|</span>
        <span
          v-for="tag in post.tags"
          :key="tag"
          class="blog-meta-tag"
        >#{{ tag }}</span>
      </template>
    </div>

    <p v-if="post.excerpt" class="blog-excerpt">{{ post.excerpt }}</p>

    <a class="blog-readmore" :href="withBase(post.url)">{{ post.tags.includes('影像诗') ? '观看短片' : '阅读全文' }} →</a>
  </article>
</template>
