import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig, type DefaultTheme } from 'vitepress'

/** Giscus 评论配置，填写后自动开启，获取方式见 README */
interface GiscusConfig {
  repo: string
  repoId: string
  category?: string
  categoryId: string
}

interface BlogThemeConfig extends DefaultTheme.Config {
  giscus?: GiscusConfig
}

// 部署到 GitHub Pages 项目站点（owner/repo 形式）时，资源路径需要 /repo名/ 前缀。
// 本地开发、Vercel / Netlify、自定义域名、owner.github.io 仓库均使用 /。
// 也可以在构建前设置环境变量 BASE_PATH=/your-path/ 手动覆盖。
const isGitHubActions = process.env.GITHUB_ACTIONS === 'true'
const repository = process.env.GITHUB_REPOSITORY ?? ''
const repoName = repository.includes('/') ? repository.split('/')[1] : ''
const isUserOrOrgPage = repoName.endsWith('.github.io')
const base =
  process.env.BASE_PATH ||
  (isGitHubActions && repoName && !isUserOrOrgPage ? `/${repoName}/` : '/')

export default defineConfig<BlogThemeConfig>({
  lang: 'zh-CN',
  title: '江绸的博客',
  description: '记录技术、思考与生活',
  base,
  lastUpdated: true,
  cleanUrls: true,

  // Pages serves /gallery/ as an asset directory. Keep both URL forms usable.
  async buildEnd({ outDir }) {
    for (const route of ['gallery', 'posts/sonnet']) {
      const html = await readFile(join(outDir, `${route}.html`), 'utf8')
      const canonical = `<script>history.replaceState(history.state, '', location.pathname.replace(/(?:index\\.html)?$/, '').replace(/\\/$/, '') + location.search + location.hash)</script>`
      await mkdir(join(outDir, route), { recursive: true })
      await writeFile(join(outDir, route, 'index.html'), html.replace('<head>', `<head>${canonical}`))
    }
  },

  head: [
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://miaoda.feishu.cn/fonts/css2?family=Noto+Serif+SC:wght@400;500;600;700;900&display=swap'
      }
    ]
  ],

  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '文章', link: '/posts/' },
      { text: '画廊', link: '/gallery' },
      { text: '关于', link: '/about' }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/shzh26' }
    ],

    footer: {
      // 私密品酒页是 public 下的独立加密 HTML，用 base 拼绝对路径；
      // 新标签打开以避开 SPA 路由，未输入密码只能看到密码门。
      message: `基于 VitePress 构建 · <a class="footer-private-link" href="${base}notes/" target="_blank" rel="noopener">书架</a>`,
      copyright: `Copyright © ${new Date().getFullYear()} 我的博客`
    },

    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索文章' },
          modal: {
            displayDetails: '显示详细列表',
            resetButtonTitle: '清除查询条件',
            backButtonTitle: '返回',
            noResultsText: '没有找到结果',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭'
            }
          }
        }
      }
    },

    outline: { label: '本页目录', level: [2, 3] },
    docFooter: { prev: '上一篇', next: '下一篇' },
    lastUpdatedText: '最后更新于',
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '菜单',
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',

    // 👇 评论区：把四个空字符串按 README 填好即可生效；留空则不显示评论区
    giscus: {
      repo: '',
      repoId: '',
      category: 'General',
      categoryId: ''
    }
  }
})
