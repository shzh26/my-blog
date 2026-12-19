import { createContentLoader } from 'vitepress'

export interface PostSummary {
  title: string
  url: string
  date: string
  excerpt: string
  tags: string[]
}

function formatDate(value: unknown): string {
  if (!value) return ''
  const d = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(d.getTime())) return String(value)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// 构建时自动扫描 docs/posts/ 下的所有 Markdown 文章，
// 新增文章后无需手动维护列表，开发模式下也会自动更新。
export default createContentLoader('posts/*.md', {
  transform(raw): PostSummary[] {
    return raw
      .filter((item) =>
        !item.url.endsWith('/posts/') &&
        !item.url.endsWith('/posts/index') &&
        !item.frontmatter.unlisted
      )
      .map((item) => ({
        title: String(item.frontmatter.title ?? item.title ?? '未命名文章'),
        url: item.url,
        date: formatDate(item.frontmatter.date),
        excerpt: String(item.frontmatter.excerpt ?? ''),
        tags: Array.isArray(item.frontmatter.tags)
          ? (item.frontmatter.tags as string[]).map(String)
          : []
      }))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  }
})
