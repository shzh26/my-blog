---
title: Markdown 写作语法速查
date: 2026-12-15
tags: [教程, Markdown]
excerpt: 标题、列表、代码块、表格、引用、链接与图片等常用语法示例。
---

# Markdown 写作语法速查

这篇文章演示博客支持的常用排版元素，写作时可以直接参考。

## 标题

使用 `#` 到 `###` 表示不同层级的标题，右侧会自动生成文章目录。

## 文字样式

- **加粗文字**
- *斜体文字*
- ~~删除线~~
- `行内代码`
- [链接示例](https://example.com)

## 列表

无序列表：

- 第一项
- 第二项
  - 嵌套项

有序列表：

1. 第一步
2. 第二步
3. 第三步

## 引用

> 这是一段引用文字。适合摘录、提示或强调。

## 代码块

```js
function greet(name) {
  console.log(`你好，${name}！`)
}

greet('世界')
```

支持常见语言的语法高亮，例如 Python：

```python
def greet(name: str) -> None:
    print(f"你好，{name}！")
```

## 表格

| 功能 | 命令 | 说明 |
| --- | --- | --- |
| 本地预览 | `npm run dev` | 保存自动刷新 |
| 构建产物 | `npm run build` | 输出到 dist 目录 |
| 新建文章 | `npm run new "标题"` | 自动生成文件 |

## 图片

把图片放到 `docs/public/images/` 目录，然后这样引用：

```markdown
![图片描述](/images/photo.jpg)
```

`public` 目录下的文件会原样发布到网站根路径。

## 提示容器

VitePress 还支持自定义容器：

::: tip 提示
这是一个小技巧。
:::

::: warning 注意
这是一条需要留意的信息。
:::
