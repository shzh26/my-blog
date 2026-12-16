<script setup lang="ts">
import { nextTick, onMounted, watch } from 'vue'
import { useData } from 'vitepress'

const { page, theme } = useData()

function isPostPage(): boolean {
  const p = page.value.relativePath ?? ''
  return p.startsWith('posts/') && !p.endsWith('index.md')
}

function loadGiscus() {
  const container = document.getElementById('giscus-container')
  if (!container) return

  const cfg = (theme.value as { giscus?: Record<string, string> }).giscus
  // 未填写配置或不是文章页时不渲染
  if (!isPostPage() || !cfg || !cfg.repo || !cfg.repoId || !cfg.categoryId) {
    container.innerHTML = ''
    return
  }

  container.innerHTML = ''
  const script = document.createElement('script')
  script.src = 'https://giscus.app/client.js'
  script.async = true
  script.crossOrigin = 'anonymous'
  script.setAttribute('data-repo', cfg.repo)
  script.setAttribute('data-repo-id', cfg.repoId)
  script.setAttribute('data-category', cfg.category || 'General')
  script.setAttribute('data-category-id', cfg.categoryId)
  script.setAttribute('data-mapping', 'pathname')
  script.setAttribute('data-strict', '0')
  script.setAttribute('data-reactions-enabled', '1')
  script.setAttribute('data-emit-metadata', '0')
  script.setAttribute('data-input-position', 'top')
  script.setAttribute('data-theme', 'preferred_color_scheme')
  script.setAttribute('data-lang', 'zh-CN')
  container.appendChild(script)
}

onMounted(() => nextTick(loadGiscus))
watch(() => page.value.relativePath, () => nextTick(loadGiscus))
</script>

<template>
  <div class="giscus-wrapper">
    <div id="giscus-container"></div>
  </div>
</template>
