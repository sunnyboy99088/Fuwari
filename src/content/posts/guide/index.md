---
title: Fuwari 使用指南
published: 2024-04-01
description: 如何使用这个博客模板。
image: "./cover.jpeg"
tags: ["Fuwari", "博客", "自定义"]
category: 使用指南
draft: false
---

> 封面图片来源：[查看原图](https://image.civitai.com/xG1nkqKTMzGDvpLrqFT7WA/208fc754-890d-4adb-9753-2c963332675d/width=2048/01651-1456859105-(colour_1.5),girl,_Blue,yellow,green,cyan,purple,red,pink,_best,8k,UHD,masterpiece,male%20focus,%201boy,gloves,%20ponytail,%20long%20hair,.jpeg)

本博客模板基于 [Astro](https://astro.build/) 构建。本指南未涉及的内容，可以在 [Astro 官方文档](https://docs.astro.build/)中查找。

## 文章的 Front-matter 信息

每篇文章开头都可以通过 Front-matter 设置标题、发布时间、简介、封面、标签和分类等信息：

```yaml
---
title: 我的第一篇博客
published: 2023-09-09
description: 这是我使用 Astro 搭建的新博客发布的第一篇文章。
image: ./cover.jpg
tags: [标签一, 标签二]
category: 前端开发
draft: false
---
```

| 属性 | 说明 |
| --- | --- |
| `title` | 文章标题。 |
| `published` | 文章发布日期。 |
| `description` | 文章简介，会显示在首页文章列表中。 |
| `image` | 文章封面图片路径。<br>1. 以 `http://` 或 `https://` 开头：使用网络图片。<br>2. 以 `/` 开头：使用 `public` 目录中的图片。<br>3. 不带上述前缀：使用相对于当前 Markdown 文件的路径。 |
| `tags` | 文章标签。 |
| `category` | 文章分类。 |
| `draft` | 是否为草稿。草稿不会在网站中公开显示。 |

## 文章文件应该放在哪里

文章文件统一放在 `src/content/posts/` 目录中。你也可以创建子目录，用来整理文章及其配套图片等资源。

```text
src/content/posts/
├── article-1.md
└── article-2/
    ├── cover.png
    └── index.md
```
