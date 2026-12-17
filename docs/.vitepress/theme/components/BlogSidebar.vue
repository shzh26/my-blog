<script setup>
import { withBase } from 'vitepress'

defineProps({
  tags: { type: Array, default: () => [] },
  archives: { type: Array, default: () => [] },
  count: { type: Number, default: 0 },
  latest: { type: String, default: '' }
})

const postsPath = withBase('/posts/')

const tagHref = (name) => `${postsPath}?tag=${encodeURIComponent(name)}`
const monthHref = (month) => `${postsPath}?month=${encodeURIComponent(month)}`

const monthLabel = (m) => {
  if (!m || m.length < 7) return m
  return `${m.slice(0, 4)} 年 ${Number(m.slice(5, 7))} 月`
}
</script>

<template>
  <aside class="blog-side">
    <div class="blog-widget blog-about">
      <div class="blog-avatar">单</div>
      <div class="blog-about-name">我的博客</div>
      <p class="blog-about-desc">我喜欢你看见我时的样子。</p>
      <div class="blog-about-links">
        <a :href="withBase('/about')">关于我</a>
        <a href="mailto:zh_shan@stu.xjtu.edu.cn">邮箱</a>
        <a href="https://github.com/shzh26" target="_blank" rel="noreferrer">GitHub</a>
      </div>
    </div>

    <div class="blog-widget" v-if="tags.length">
      <h3>标签</h3>
      <div class="blog-tags">
        <a
          v-for="[name, num] in tags"
          :key="name"
          class="blog-pill"
          :href="tagHref(name)"
        >{{ name }} {{ num }}</a>
      </div>
    </div>

    <div class="blog-widget" v-if="archives.length">
      <h3>归档</h3>
      <ul class="blog-archive">
        <li v-for="[month, num] in archives" :key="month">
          <a :href="monthHref(month)">
            <span>{{ monthLabel(month) }}</span>
            <span>{{ num }}</span>
          </a>
        </li>
      </ul>
    </div>

    <div class="blog-widget">
      <h3>网站资讯</h3>
      <div class="blog-info-row">
        <span>文章数目</span>
        <b>{{ count }}</b>
      </div>
      <div class="blog-info-row">
        <span>最近更新</span>
        <b>{{ latest || '—' }}</b>
      </div>
    </div>
  </aside>
</template>
