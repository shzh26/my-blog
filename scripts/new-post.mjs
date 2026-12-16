#!/usr/bin/env node
// 用法：npm run new "文章标题"
// 自动在 docs/posts/ 下生成 YYYY-MM-DD-slug.md 并填好 frontmatter。

import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const postsDir = join(__dirname, '..', 'docs', 'posts')

const title = process.argv.slice(2).join(' ').trim()

if (!title) {
  console.error('请提供文章标题，例如：npm run new "我的第一篇文章"')
  process.exit(1)
}

const now = new Date()
const pad = (n) => String(n).padStart(2, '0')
const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

const slug =
  title
    .toLowerCase()
    .replace(/[\\/:*?"<>|#\s]+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'post'

const filename = `${date}-${slug}.md`
const filepath = join(postsDir, filename)

if (!existsSync(postsDir)) {
  mkdirSync(postsDir, { recursive: true })
}

if (existsSync(filepath)) {
  console.error(`文件已存在：docs/posts/${filename}`)
  process.exit(1)
}

const content = `---
title: ${title}
date: ${date}
tags: []
excerpt: 一句话摘要，会显示在首页和文章列表中。
---

# ${title}

从这里开始写作……
`

writeFileSync(filepath, content, 'utf-8')
console.log(`✅ 已创建文章：docs/posts/${filename}`)
console.log('   运行 npm run dev 后即可在浏览器中预览。')
