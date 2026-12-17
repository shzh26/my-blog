// 私密文章构建脚本
// -------------------------------------------------------------
// 读取 private/ 下的 Markdown（该目录已被 .gitignore 忽略，明文不入库），
// 渲染成自包含 HTML（无外部 JS/CSS/图片请求），再用 pagecrypt 做
// AES-256 + PBKDF2 加密，输出到 docs/public/notes/，随站点一起发布。
//
// 密码解析顺序：--password=xxx > 环境变量 PRIVATE_PASSWORD
//   > private/.password > 首次自动生成并写入 private/.password。
// 加密后的 HTML 是密文，可以公开；密码不要提交到仓库。
// -------------------------------------------------------------

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import MarkdownIt from 'markdown-it'
import { encryptHTML, generatePassword } from 'pagecrypt'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const PRIVATE_DIR = path.join(ROOT, 'private')
const OUT_DIR = path.join(ROOT, 'docs', 'public', 'notes')
const PASSWORD_FILE = path.join(PRIVATE_DIR, '.password')

// 需要加密发布的文章清单。
// src：private/ 下的 Markdown 文件名；slug：线上短链名（输出为 notes/<slug>.html）。
// 只有登记在这里的文章才会生成加密页，避免把其他草稿或示例一起发布。
const PAGES = [{ src: 'wine-draft.md', slug: 'wine' }]

const md = new MarkdownIt({
  html: false, // 不接受原文里的 HTML，避免注入
  linkify: true,
  breaks: false,
  typographer: false, // 不自动替换引号，保留原文用字
})

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function extractTitle(markdown, fallback) {
  const m = markdown.match(/^\s*#\s+(.+?)\s*$/m)
  return m ? m[1].replace(/[#*`]/g, '').trim() : fallback
}

function pageTemplate(title, bodyHtml) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${escapeHtml(title)}</title>
<style>
  :root {
    --ink: #24312e;
    --muted: #6b7c77;
    --brand: #3a6b63;
    --brand-dark: #2c534d;
    --line: #e3eae7;
    --bg: #f4f6f4;
    --card: #ffffff;
    --quote-bg: #eef4f2;
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
      "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif;
    line-height: 1.95;
    font-size: 16.5px;
  }
  .private-page {
    max-width: 760px;
    margin: 0 auto;
    padding: 56px 22px 96px;
  }
  .eyebrow {
    text-align: center;
    color: var(--muted);
    font-size: 13px;
    letter-spacing: 0.18em;
    margin-bottom: 22px;
  }
  article {
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 18px;
    padding: 44px 50px 50px;
    box-shadow: 0 18px 50px rgba(44, 83, 77, 0.08);
  }
  article h1, article h2, article h3, article h4 {
    font-family: "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif;
    color: var(--brand-dark);
    line-height: 1.5;
  }
  article h1 {
    font-size: 1.9rem;
    margin: 0 0 1.4em;
    padding-bottom: 0.5em;
    border-bottom: 2px solid var(--line);
  }
  article h2 {
    font-size: 1.42rem;
    margin: 2.1em 0 0.8em;
    padding-left: 12px;
    border-left: 4px solid var(--brand);
  }
  article h3 {
    font-size: 1.13rem;
    margin: 1.7em 0 0.5em;
    color: var(--brand);
  }
  article p { margin: 0.7em 0; }
  article ul, article ol { padding-left: 1.5em; margin: 0.7em 0; }
  article li { margin: 0.35em 0; }
  article strong { color: var(--brand-dark); }
  article a { color: var(--brand); text-decoration: none; border-bottom: 1px solid var(--line); }
  article blockquote {
    margin: 1.2em 0;
    padding: 12px 18px;
    background: var(--quote-bg);
    border-left: 4px solid var(--brand);
    border-radius: 0 10px 10px 0;
    color: #40524d;
    font-size: 0.95em;
  }
  article blockquote p { margin: 0.35em 0; }
  article hr {
    border: none;
    border-top: 1px dashed var(--line);
    margin: 2.2em 0;
  }
  article code {
    background: var(--quote-bg);
    padding: 0.12em 0.4em;
    border-radius: 6px;
    font-size: 0.9em;
  }
  article img { max-width: 100%; border-radius: 12px; }
  @media (max-width: 600px) {
    .private-page { padding: 32px 14px 64px; }
    article { padding: 28px 22px 32px; border-radius: 14px; }
    body { font-size: 16px; }
  }
</style>
</head>
<body>
  <main class="private-page">
    <div class="eyebrow">私人记录 · 请勿外传</div>
    <article>
${bodyHtml}
    </article>
  </main>
</body>
</html>
`
}

function resolvePassword() {
  const arg = process.argv.find((a) => a.startsWith('--password='))
  if (arg) {
    return { password: arg.slice('--password='.length).trim(), source: '命令行参数' }
  }
  if (process.env.PRIVATE_PASSWORD) {
    return { password: process.env.PRIVATE_PASSWORD.trim(), source: '环境变量 PRIVATE_PASSWORD' }
  }
  if (fs.existsSync(PASSWORD_FILE)) {
    const saved = fs.readFileSync(PASSWORD_FILE, 'utf8').trim()
    if (saved) return { password: saved, source: 'private/.password' }
  }

  const generated = generatePassword(18)
  fs.mkdirSync(PRIVATE_DIR, { recursive: true })
  fs.writeFileSync(PASSWORD_FILE, generated + '\n', { mode: 0o600 })
  return { password: generated, source: '首次自动生成，已写入 private/.password' }
}

async function main() {
  if (!fs.existsSync(PRIVATE_DIR)) {
    console.error('未找到 private/ 目录')
    process.exit(1)
  }

  if (PAGES.length === 0) {
    console.log('PAGES 清单为空，没有需要加密发布的文章。')
    return
  }

  const { password, source } = resolvePassword()
  if (!password) {
    console.error('密码为空，请通过参数、环境变量或 private/.password 提供。')
    process.exit(1)
  }

  fs.mkdirSync(OUT_DIR, { recursive: true })

  for (const page of PAGES) {
    const srcPath = path.join(PRIVATE_DIR, page.src)
    if (!fs.existsSync(srcPath)) {
      console.warn(`[跳过] 找不到源文件: private/${page.src}`)
      continue
    }

    const slug = page.slug || page.src.replace(/\.md$/i, '')
    const raw = fs.readFileSync(srcPath, 'utf8')
    const title = extractTitle(raw, slug)
    const bodyHtml = md.render(raw)

    if (/<img\b/i.test(bodyHtml)) {
      console.warn(
        `[提醒] ${page.src} 含有图片：当前脚本不会自动内嵌图片，若图片来自 public 目录，知道地址的人仍可直接访问。需要的话我再帮你把私密图片转成内嵌。`,
      )
    }

    const html = pageTemplate(title, bodyHtml)
    const encrypted = await encryptHTML(html, password)
    const outFile = path.join(OUT_DIR, `${slug}.html`)
    fs.writeFileSync(outFile, encrypted, 'utf8')
    console.log(`已加密生成: docs/public/notes/${slug}.html （源: private/${page.src}）`)
  }

  console.log(`密码来源: ${source}`)
  if (source.startsWith('首次自动生成')) {
    console.log(`初始密码: ${password}`)
    console.log('也可以把自己记得住的长密码写入 private/.password 后重新运行 npm run build:private。')
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
