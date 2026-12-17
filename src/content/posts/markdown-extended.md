---
title: Markdown 扩展功能介绍
published: 2024-05-01
updated: 2024-11-29
description: 了解 Fuwari 支持的 Markdown 扩展功能。
image: ''
tags: [演示, 示例, Markdown, Fuwari]
category: 使用示例
draft: false
---

## GitHub 仓库卡片

你可以在文章中添加 GitHub 仓库卡片。页面加载时，系统会通过 GitHub API 获取仓库信息并生成卡片。

::github{repo="Fabrizz/MMM-OnSpotify"}

使用以下格式创建 GitHub 仓库卡片：`::github{repo="<用户名>/<仓库名>"}`。

```markdown
::github{repo="saicaca/fuwari"}
```

## 提示框

支持以下类型的提示框：`note`（备注）、`tip`（提示）、`important`（重要）、`warning`（警告）、`caution`（注意）。

:::note
备注：用于展示值得读者留意的信息，即使快速浏览文章也不应忽略。
:::

:::tip
提示：提供一些可选建议，帮助读者更顺利地完成操作。
:::

:::important
重要：展示读者完成操作所必需的关键信息。
:::

:::warning
警告：可能存在风险，需要读者立即关注的内容。
:::

:::caution
注意：提醒读者某项操作可能带来的负面影响。
:::

### 基本语法

```markdown
:::note
这里填写备注内容。
:::

:::tip
这里填写提示内容。
:::
```

### 自定义标题

提示框的标题也可以自定义。

:::note[自定义标题]
这是一个带有自定义标题的备注框。
:::

```markdown
:::note[自定义标题]
这里填写备注内容。
:::
```

### GitHub 提示框语法

> [!TIP]
> 同样支持 [GitHub 提示框语法](https://github.com/orgs/community/discussions/16925)。

```
> [!NOTE]
> 这里填写备注内容。

> [!TIP]
> 这里填写提示内容。
```

### 内容折叠与剧透

你可以将部分内容设置为折叠状态，文本中也支持 **Markdown** 格式。

下面这段内容默认会被隐藏：:spoiler[这是隐藏内容，也支持 **Markdown** 格式]！

```markdown
这段内容默认隐藏：:spoiler[这里填写隐藏内容]！
```
