// 私密书架构建脚本
// -------------------------------------------------------------
// 扫描 private/posts/*.md（该目录已被 .gitignore 忽略，明文不入库），
// 把所有文章渲染并打包进一个“书架”单页应用（列表 + 阅读视图），
// 再用 pagecrypt 做 AES-256 + PBKDF2 整体加密，输出：
//   docs/public/notes/index.html   私密书架（一个密码、多篇文章）
//   docs/public/notes/<slug>.html  旧链接跳转（可选，见 REDIRECT_SLUGS）
//
// 新增文章：把 .md 放进 private/posts/ 后重新运行 npm run build:private。
// 可选 YAML 头：title / date / tags([a, b]) / excerpt / slug。
//
// 密码解析顺序：--password=xxx > 环境变量 PRIVATE_PASSWORD
//   > private/.password > 首次自动生成并写入 private/.password。
// 加密产物是密文，可以公开；密码不要提交到仓库。
// -------------------------------------------------------------

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import MarkdownIt from 'markdown-it'
import { encryptHTML, generatePassword } from 'pagecrypt'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const PRIVATE_DIR = path.join(ROOT, 'private')
const POSTS_DIR = path.join(PRIVATE_DIR, 'posts')
const OUT_DIR = path.join(ROOT, 'docs', 'public', 'notes')
const PASSWORD_FILE = path.join(PRIVATE_DIR, '.password')

// 旧的单篇链接需要兼容跳转：旧文件名 -> 书架内文章 slug。
const REDIRECT_SLUGS = { 'wine.html': 'wine' }

const md = new MarkdownIt({
  html: false, // 不接受原文里的 HTML，避免注入
  linkify: true,
  breaks: false,
  typographer: false, // 不自动替换引号，保留原文用字
})

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// 解析极简 YAML 头（仅 key: value，tags 支持 [a, b] 行内数组）。
function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!m) return { data: {}, content: raw }

  const data = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/)
    if (!kv) continue
    let v = kv[2].trim()
    if (v.startsWith('[') && v.endsWith(']')) {
      v = v
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    } else {
      v = v.replace(/^["']|["']$/g, '')
    }
    data[kv[1]] = v
  }
  return { data, content: raw.slice(m[0].length) }
}

function stripMarkdown(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[>#\-\*\d\.\s]+/gm, '')
    .replace(/[*_`~|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function dateTimeValue(dateStr, fallbackMs) {
  if (dateStr) {
    const t = Date.parse(String(dateStr).replace(/\./g, '-'))
    if (!Number.isNaN(t)) return t
  }
  return fallbackMs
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

const SHELL_CSS = `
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
  .page { max-width: 780px; margin: 0 auto; padding: 56px 22px 96px; }
  .eyebrow {
    text-align: center; color: var(--muted); font-size: 13px;
    letter-spacing: 0.18em; margin-bottom: 18px;
  }
  .library-title {
    text-align: center;
    font-family: "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif;
    color: var(--brand-dark); font-size: 2.1rem; margin: 0 0 6px;
  }
  .library-sub { text-align: center; color: var(--muted); font-size: 14px; margin-bottom: 30px; }
  .search {
    width: 100%; padding: 13px 16px; font-size: 15px;
    border: 1.5px solid var(--line); border-radius: 12px;
    background: var(--card); color: var(--ink); margin-bottom: 22px;
  }
  .search:focus {
    outline: none; border-color: var(--brand);
    box-shadow: 0 0 0 3px rgba(58,107,99,.14);
  }
  .cards { display: flex; flex-direction: column; gap: 16px; }
  .card {
    display: block; text-decoration: none; color: inherit;
    background: var(--card); border: 1px solid var(--line); border-radius: 16px;
    padding: 24px 28px; box-shadow: 0 10px 30px rgba(44,83,77,.06);
    transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease;
  }
  .card:hover {
    transform: translateY(-2px);
    border-color: #cddbd6;
    box-shadow: 0 16px 40px rgba(44,83,77,.12);
  }
  .card h3 {
    margin: 0 0 6px; color: var(--brand-dark); font-size: 1.22rem;
    font-family: "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif;
  }
  .card .meta, .post-meta {
    color: var(--muted); font-size: 13px; letter-spacing: .02em; margin-bottom: 8px;
  }
  .card .excerpt {
    margin: 8px 0 0; color: #465752; font-size: 14.5px; line-height: 1.8;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .empty { text-align: center; color: var(--muted); padding: 48px 0; }
  .back {
    display: inline-block; margin-bottom: 18px; color: var(--brand);
    text-decoration: none; font-size: 14.5px;
  }
  .post-card {
    background: var(--card); border: 1px solid var(--line); border-radius: 18px;
    padding: 44px 50px 50px; box-shadow: 0 18px 50px rgba(44,83,77,.08);
  }
  .post-card h1 {
    font-family: "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif;
    color: var(--brand-dark); font-size: 1.9rem; line-height: 1.5;
    margin: 0 0 8px; padding-bottom: .5em; border-bottom: 2px solid var(--line);
  }
  .post-meta { margin-bottom: 1.6em; }
  .post-body h2, .post-body h3, .post-body h4 {
    font-family: "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif;
    color: var(--brand-dark); line-height: 1.5;
  }
  .post-body h2 {
    font-size: 1.42rem; margin: 2.1em 0 .8em; padding-left: 12px;
    border-left: 4px solid var(--brand);
  }
  .post-body h3 { font-size: 1.13rem; margin: 1.7em 0 .5em; color: var(--brand); }
  .post-body p { margin: .7em 0; }
  .post-body ul, .post-body ol { padding-left: 1.5em; margin: .7em 0; }
  .post-body li { margin: .35em 0; }
  .post-body strong { color: var(--brand-dark); }
  .post-body a { color: var(--brand); text-decoration: none; border-bottom: 1px solid var(--line); }
  .post-body blockquote {
    margin: 1.2em 0; padding: 12px 18px; background: var(--quote-bg);
    border-left: 4px solid var(--brand); border-radius: 0 10px 10px 0;
    color: #40524d; font-size: .95em;
  }
  .post-body blockquote p { margin: .35em 0; }
  .post-body hr { border: none; border-top: 1px dashed var(--line); margin: 2.2em 0; }
  .post-body code {
    background: var(--quote-bg); padding: .12em .4em; border-radius: 6px; font-size: .9em;
  }
  .post-body img { max-width: 100%; border-radius: 12px; }
  @media (max-width: 600px) {
    .page { padding: 32px 14px 64px; }
    .post-card { padding: 28px 22px 32px; border-radius: 14px; }
    .card { padding: 20px 22px; }
    body { font-size: 16px; }
  }
`

// 浏览器端路由与渲染。注意：本字符串内不要使用反引号或 ${}，
// 以免与 Node 外层模板字符串冲突；统一用字符串拼接与 textContent。
const SHELL_JS = `
(function () {
  var dataEl = document.getElementById('library-data');
  var posts = [];
  try { posts = JSON.parse(dataEl.textContent); } catch (e) { posts = []; }

  var listEl = document.getElementById('post-list');
  var emptyEl = document.getElementById('empty');
  var searchEl = document.getElementById('search');
  var countEl = document.getElementById('count');
  var viewList = document.getElementById('view-list');
  var viewPost = document.getElementById('view-post');
  var titleEl = document.getElementById('post-title');
  var metaEl = document.getElementById('post-meta');
  var bodyEl = document.getElementById('post-body');

  function metaText(p) {
    var bits = [];
    if (p.date) bits.push(p.date);
    if (p.tags && p.tags.length) bits.push(p.tags.join(' / '));
    return bits.join(' · ');
  }

  function renderList(q) {
    listEl.innerHTML = '';
    var query = (q || '').trim().toLowerCase();
    var shown = posts.filter(function (p) {
      if (!query) return true;
      var plain = p.html.replace(/<[^>]+>/g, ' ');
      var hay = (p.title + ' ' + p.excerpt + ' ' + (p.tags || []).join(' ') + ' ' + plain).toLowerCase();
      return hay.indexOf(query) !== -1;
    });

    emptyEl.style.display = shown.length ? 'none' : 'block';
    countEl.textContent = posts.length ? ('共 ' + posts.length + ' 篇') : '';

    shown.forEach(function (p) {
      var card = document.createElement('a');
      card.className = 'card';
      card.href = '#/post/' + encodeURIComponent(p.slug);

      var h = document.createElement('h3');
      h.textContent = p.title;
      card.appendChild(h);

      var meta = metaText(p);
      if (meta) {
        var m = document.createElement('div');
        m.className = 'meta';
        m.textContent = meta;
        card.appendChild(m);
      }

      if (p.excerpt) {
        var ex = document.createElement('p');
        ex.className = 'excerpt';
        ex.textContent = p.excerpt;
        card.appendChild(ex);
      }
      listEl.appendChild(card);
    });
  }

  function showList() {
    viewPost.style.display = 'none';
    viewList.style.display = 'block';
    window.scrollTo(0, 0);
  }

  function showPost(slug) {
    var p = null;
    for (var i = 0; i < posts.length; i++) {
      if (posts[i].slug === slug) { p = posts[i]; break; }
    }
    if (!p) { showList(); return; }

    titleEl.textContent = p.title;
    metaEl.textContent = metaText(p);
    bodyEl.innerHTML = p.html;
    viewList.style.display = 'none';
    viewPost.style.display = 'block';
    window.scrollTo(0, 0);
  }

  function route() {
    var h = window.location.hash || '';
    var key = '#/post/';
    if (h.indexOf(key) === 0) {
      showPost(decodeURIComponent(h.slice(key.length)));
    } else {
      showList();
    }
  }

  window.addEventListener('hashchange', route);
  if (searchEl) {
    searchEl.addEventListener('input', function () { renderList(searchEl.value); });
  }
  renderList('');
  route();
})();
`

function libraryTemplate(postsJson) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>私密书架</title>
<style>${SHELL_CSS}</style>
</head>
<body>
  <div class="page">
    <section id="view-list">
      <div class="eyebrow">私人记录 · 请勿外传</div>
      <h1 class="library-title">私密书架</h1>
      <div class="library-sub"><span id="count"></span></div>
      <input id="search" class="search" type="search" placeholder="搜索文章…" autocomplete="off" />
      <div id="post-list" class="cards"></div>
      <div id="empty" class="empty" style="display:none">没有匹配的文章。</div>
    </section>

    <section id="view-post" style="display:none">
      <a class="back" href="#/">← 返回列表</a>
      <article class="post-card">
        <h1 id="post-title"></h1>
        <div id="post-meta" class="post-meta"></div>
        <div id="post-body" class="post-body"></div>
      </article>
    </section>
  </div>

  <script id="library-data" type="application/json">${postsJson}</script>
  <script>${SHELL_JS}</script>
</body>
</html>
`
}

function redirectTemplate(targetHash) {
  const target = `index.html#/post/${targetHash}`
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta http-equiv="refresh" content="0; url=${target}" />
<title>正在打开…</title>
<style>
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
    background:#f4f6f4; color:#465752; font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif; }
  a { color:#3a6b63; }
</style>
</head>
<body>
  <p>正在打开私密书架，如未自动跳转，<a href="${target}">点此进入</a>。</p>
  <script>location.replace('${target}');</script>
</body>
</html>
`
}

// 给加密外壳注入中文浅色密码门。选择器都以 :has(#pwd) 限定，解密后自动失效。
function applyGate(encrypted) {
  const gateStyle = `
    :root:has(#pwd) { color-scheme: light; }
    body:has(#pwd) {
      background: #f4f6f4 !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
        "Hiragino Sans GB", "Microsoft YaHei", sans-serif !important;
    }
    body:has(#pwd) main { background: #f4f6f4 !important; }
    body:has(#pwd) .box {
      background: #ffffff !important;
      border: 1px solid #e3eae7 !important;
      border-radius: 18px !important;
      box-shadow: 0 18px 50px rgba(44, 83, 77, 0.10) !important;
      padding: 30px 32px 28px !important;
      width: 380px !important;
      max-width: calc(100% - 32px) !important;
      color: #24312e !important;
    }
    body:has(#pwd) #msg { color: #40524d !important; font-size: 15px !important; line-height: 1.7 !important; }
    body:has(#pwd) #locked { color: #3a6b63 !important; }
    body:has(#pwd) #pwd {
      display: block !important; width: 100% !important; height: auto !important;
      background: #ffffff !important; color: #24312e !important;
      border: 1.5px solid #cdd8d4 !important; border-radius: 10px !important;
      padding: 12px 14px !important; margin: 0 0 14px !important;
      font-size: 16px !important; box-sizing: border-box !important;
    }
    body:has(#pwd) #pwd:focus {
      outline: none !important; border-color: #3a6b63 !important;
      box-shadow: 0 0 0 3px rgba(58, 107, 99, 0.16) !important;
    }
    body:has(#pwd) input[type="submit"],
    body:has(#pwd) button[type="submit"] {
      display: block !important; width: 100% !important;
      background: #3a6b63 !important; color: #ffffff !important;
      border: none !important; border-radius: 10px !important;
      padding: 12px 16px !important; font-size: 16px !important;
      cursor: pointer !important; transition: background 0.15s ease !important;
    }
    body:has(#pwd) input[type="submit"]:hover,
    body:has(#pwd) button[type="submit"]:hover { background: #2c534d !important; }
  `
  const gateScript = `
    (function () {
      function zh() {
        var p = document.querySelector('#msg');
        if (p && /password protected/i.test(p.textContent)) {
          p.textContent = '这是私人记录，请输入访问密码';
        }
        var s = document.querySelector('input[type="submit"]');
        if (s && /submit/i.test(s.value)) { s.value = '进入'; }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', zh);
      } else { zh(); }
    })();
  `
  const snippet = `<style>${gateStyle}</style><script>${gateScript}</script>`

  let out = encrypted.replace(/<title>[\s\S]*?<\/title>/i, '<title>私密书架</title>')
  out = out
    .split('This page is password protected.')
    .join('这是私人书架，请输入访问密码')
    .split('value="Submit"')
    .join('value="进入"')

  if (/<\/head>/i.test(out)) {
    out = out.replace(/<\/head>/i, `${snippet}</head>`)
  } else {
    out = snippet + out
  }
  return out
}

async function main() {
  if (!fs.existsSync(POSTS_DIR)) {
    console.error(`未找到文章目录: private/posts/`)
    process.exit(1)
  }

  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.toLowerCase().endsWith('.md'))
  if (files.length === 0) {
    console.log('private/posts/ 下没有 Markdown 文件，无需构建。')
    return
  }

  const { password, source } = resolvePassword()
  if (!password) {
    console.error('密码为空，请通过参数、环境变量或 private/.password 提供。')
    process.exit(1)
  }

  const posts = []
  for (const file of files) {
    const srcPath = path.join(POSTS_DIR, file)
    const raw = fs.readFileSync(srcPath, 'utf8')
    const { data, content } = parseFrontmatter(raw)
    const fallbackSlug = file.replace(/\.md$/i, '')

    // 提取并移除正文首个 H1，作为统一标题（避免与阅读页标题重复）。
    let bodyMd = content
    let h1 = ''
    bodyMd = bodyMd.replace(/^\s*#\s+(.+?)\s*$/m, (full, t) => {
      h1 = t.replace(/[#*`]/g, '').trim()
      return ''
    })

    const title = data.title || h1 || fallbackSlug
    const html = md.render(bodyMd)

    // 自动摘要：取第一个有意义的文本块（通常是开头说明/引用），跳过标题与分隔线。
    let autoExcerpt = ''
    for (const block of bodyMd.split(/\n\s*\n/)) {
      let t = block.trim()
      if (!t || /^#{1,6}\s/.test(t) || /^(-{3,}|\*{3,})$/.test(t)) continue
      t = t
        .replace(/^>\s?/gm, '')
        .replace(/^\s*[-*+]\s+/m, '')
        .replace(/^\s*\d+\.\s+/m, '')
      const txt = stripMarkdown(t)
      if (txt) {
        autoExcerpt = txt.length > 110 ? txt.slice(0, 110) + '…' : txt
        break
      }
    }
    const excerpt = data.excerpt || autoExcerpt
    const mtime = fs.statSync(srcPath).mtimeMs

    if (/<img\b/i.test(html)) {
      console.warn(
        `[提醒] ${file} 含图片：当前不会自动内嵌，若图片来自公开 images 目录，知道地址者仍可直接访问。需要时我再帮你把私密图片转成内嵌。`,
      )
    }

    posts.push({
      slug: data.slug || fallbackSlug,
      title,
      date: data.date || '',
      tags: Array.isArray(data.tags) ? data.tags : [],
      excerpt,
      html,
      _time: dateTimeValue(data.date, mtime),
    })
  }

  posts.sort((a, b) => b._time - a._time)
  for (const p of posts) delete p._time

  // < 转 unicode，避免正文里的 </script> 闭合数据块；JSON.parse 会还原。
  const postsJson = JSON.stringify(posts).replace(/</g, '\\u003c')
  const appHtml = libraryTemplate(postsJson)
  const encrypted = applyGate(await encryptHTML(appHtml, password))

  fs.mkdirSync(OUT_DIR, { recursive: true })
  const indexFile = path.join(OUT_DIR, 'index.html')
  fs.writeFileSync(indexFile, encrypted, 'utf8')
  console.log(`已加密生成书架: docs/public/notes/index.html（${posts.length} 篇）`)
  for (const p of posts) console.log(`  - ${p.title}  [#/post/${p.slug}]`)

  // 旧单篇链接跳转兼容（跳转页不含正文）。
  for (const [oldFile, slug] of Object.entries(REDIRECT_SLUGS)) {
    fs.writeFileSync(path.join(OUT_DIR, oldFile), redirectTemplate(slug), 'utf8')
    console.log(`已生成旧链接跳转: docs/public/notes/${oldFile} -> #/post/${slug}`)
  }

  console.log(`密码来源: ${source}`)
  if (source.startsWith('首次自动生成')) {
    console.log(`初始密码: ${password}`)
    console.log('也可把自己的长密码写入 private/.password 后重新运行 npm run build:private。')
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
