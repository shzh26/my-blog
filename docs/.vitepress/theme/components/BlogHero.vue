<script setup>
import { withBase } from 'vitepress'
</script>

<template>
  <section class="blog-hero">
    <div class="blog-hero-inner">
      <svg
        class="blog-hero-waves"
        viewBox="0 0 1200 300"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,196 C210,128 360,238 560,182 C760,126 910,222 1200,150 L1200,300 L0,300 Z"
          fill="currentColor"
          opacity="0.06"
        />
        <path
          d="M0,244 C230,182 420,272 650,226 C880,180 1030,256 1200,212 L1200,300 L0,300 Z"
          fill="currentColor"
          opacity="0.09"
        />
      </svg>
      <h1>我的博客</h1>
      <p>浮江淮而西，容与四方 · 食味、行旅与所思</p>
      <div class="blog-hero-actions">
        <a class="blog-btn primary" :href="withBase('/posts/')">开始阅读</a>
        <a class="blog-btn ghost" :href="withBase('/about')">关于我</a>
      </div>
    </div>
  </section>
</template>
