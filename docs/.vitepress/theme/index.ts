import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import GiscusComments from './components/GiscusComments.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      // 在每篇文档（文章）底部插入评论组件；组件内部会自行判断是否开启
      'doc-bottom': () => h(GiscusComments)
    })
  }
}
