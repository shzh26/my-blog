import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import GiscusComments from './components/GiscusComments.vue'
import BlogIndex from './components/BlogIndex.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('BlogIndex', BlogIndex)
  },
  Layout() {
    return h(DefaultTheme.Layout, null, {
      // 在每篇文章底部插入评论组件；组件内部会自行判断是否开启
      'doc-bottom': () => h(GiscusComments)
    })
  }
}
