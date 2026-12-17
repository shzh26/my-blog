<script setup>
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { data as allPosts } from '../../../posts.data'
import BlogHero from './BlogHero.vue'
import PostCard from './PostCard.vue'
import BlogSidebar from './BlogSidebar.vue'

const props = defineProps({
  // 大于 0 时为首页模式：只显示最新 N 篇，不启用筛选
  limit: { type: Number, default: 0 },
  heading: { type: String, default: '' }
})

const tag = ref('')
const month = ref('')
const isListPage = props.limit === 0

onMounted(() => {
  if (!isListPage || typeof window === 'undefined') return
  const params = new URLSearchParams(window.location.search)
  tag.value = params.get('tag') || ''
  month.value = params.get('month') || ''
})

const filteredPosts = computed(() => {
  if (props.limit > 0) return allPosts.slice(0, props.limit)

  let list = allPosts
  if (tag.value) {
    list = list.filter((p) => (p.tags || []).includes(tag.value))
  }
  if (month.value) {
    list = list.filter((p) => (p.date || '').startsWith(month.value))
  }
  return list
})

const tagCounts = computed(() => {
  const map = new Map()
  allPosts.forEach((p) => {
    ;(p.tags || []).forEach((t) => map.set(t, (map.get(t) || 0) + 1))
  })
  return [...map.entries()].sort((a, b) => b[1] - a[1])
})

const archives = computed(() => {
  const map = new Map()
  allPosts.forEach((p) => {
    const key = (p.date || '').slice(0, 7)
    if (key) map.set(key, (map.get(key) || 0) + 1)
  })
  return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))
})

const latestDate = computed(() => allPosts[0]?.date || '')
const postsPath = withBase('/posts/')

const monthLabel = (m) => {
  if (!m || m.length < 7) return m
  return `${m.slice(0, 4)} 年 ${Number(m.slice(5, 7))} 月`
}
</script>

<template>
  <BlogHero v-if="limit > 0" />

  <div class="blog-wrap">
    <div class="blog-layout">
      <main class="blog-main">
        <div class="blog-list-head" v-if="heading || tag || month">
          <h1 v-if="heading">{{ heading }}</h1>
          <div class="blog-filter" v-if="tag || month">
            <span v-if="tag">标签：{{ tag }}</span>
            <span v-if="month">归档：{{ monthLabel(month) }}</span>
            <a :href="postsPath">清除筛选 ×</a>
          </div>
        </div>

        <PostCard v-for="post in filteredPosts" :key="post.url" :post="post" />

        <div class="blog-empty" v-if="!filteredPosts.length">
          没有符合条件的文章。<a :href="postsPath">查看全部</a>
        </div>

        <div class="blog-more" v-if="limit > 0 && allPosts.length > limit">
          <a :href="postsPath">查看全部文章 →</a>
        </div>
      </main>

      <BlogSidebar
        :tags="tagCounts"
        :archives="archives"
        :count="allPosts.length"
        :latest="latestDate"
      />
    </div>
  </div>
</template>
