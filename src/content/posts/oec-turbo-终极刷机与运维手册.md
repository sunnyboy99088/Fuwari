---
title: "OEC Turbo · 终极刷机与运维手册"
published: 2026-12-17
description: "oec-turbo-终极刷机与运维手册"
image: "https://qian-cdn-x.54laoban.com/static/img/login_image.51ab87a.png"
tags: []
category: "随笔"
draft: false
---
oec-turbo-终极刷机与运维手册oec-turbo-终极刷机与运维手册oec-turbo-终极刷机与运维手册oec-turbo-终极刷机与运维手册oec-turbo-终极刷机与运维手册oec-turbo-终极刷机与运维手册


:::note
在这里输入提示内容。
:::

:::tip
在这里输入提示内容。
:::

:::important
在这里输入提示内容。
:::

:::warning
在这里输入提示内容。
:::

:::caution
在这里输入提示内容。
:::

<iframe src="https://www.bilibili.com/video/BV1jsCHzmEHH/?trackid=web_pegasus_0.router-web-pegasus-2479516-sm4rx.1797551251135.559&amp;spm_id_from=333.1007.tianma.1-1-1.click" title="视频播放器" width="100%" height="450" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
> 引用内容

`<section id="auth" class="card login-card"><div class="eyebrow">FUWARI · ADMIN</div><h1 class="card-title" id="authTitle">管理员登录</h1><p class="card-desc" id="authDesc">登录后管理博客分类与标签</p>
<div id="loginForm"><div class="field"><label for="loginUser">管理员账号</label><input id="loginUser" autocomplete="username" value="admin" placeholder="请输入管理员账号"></div><div class="field"><label for="loginPass">登录密码</label><input id="loginPass" type="password" autocomplete="current-password" placeholder="请输入登录密码"></div><button class="btn-primary wide" id="loginBtn">登录后台</button><div style="text-align:center;margin-top:13px"><button class="text-link" id="showSetup" type="button">首次使用？初始化管理员</button></div></div>
<div id="setupForm" class="hidden"><div class="field"><label for="setupKey">一次性初始化密钥</label><input id="setupKey" autocomplete="off" placeholder="输入初始化密钥"></div><div class="field"><label for="setupUser">管理员账号</label><input id="setupUser" value="admin" autocomplete="username"></div><div class="field"><label for="setupPass">设置密码（6-12 位）</label><input id="setupPass" type="password" minlength="6" maxlength="12" autocomplete="new-password" placeholder="请输入 6-12 位密码"></div><button class="btn-primary wide" id="setupBtn">创建管理员</button><p class="card-desc" style="margin:12px 0 4px">密码将以 PBKDF2 加盐哈希形式保存在 D1 数据库中。</p><button class="text-link" id="backLogin" type="button">返回登录</button></div><p class="error" id="authError" role="alert"></p></section>
<section id="app" class="hidden"><div class="dashboard-head"><div class="page-heading"><div class="eyebrow">CONTENT WORKSPACE</div><h1>内容管理</h1><p class="sub">管理博客的文章分类与标签</p></div><div class="nav-right"><span class="welcome" id="welcome"></span><button class="btn-soft" id="logout">退出登录</button></div></div>
<section class="card" style="margin-bottom:16px"><div class="post-toolbar"><div><h2 style="font-size:17px;margin:0 0 3px">博客文章</h2><p class="hint" style="margin:0">文章将保存为 GitHub 中的 Astro Markdown 文件，并自动触发网站构建</p></div><button class="btn-primary" id="newPostBtn">＋ 新建文章</button></div><div class="post-list" id="postsList"><div class="empty">正在加载文章…</div></div></section>
<section class="card editor-card hidden" id="postEditor"><div class="post-toolbar"><div><h2 id="editorTitle" style="font-size:18px;margin:0">新建文章</h2><p class="hint" style="margin:3px 0 0">使用 Fuwari 原生 Markdown / Expressive Code / 数学公式 / 提示框语法</p></div><button class="btn-soft" id="closeEditor">关闭</button></div>
<div class="editor-grid">
<div class="field"><label for="postTitle">文章标题</label><input class="editor-input" id="postTitle" maxlength="200" placeholder="输入文章标题"></div>
<div class="field"><label for="postSlug">文章别名（URL）</label><input class="editor-input" id="postSlug" maxlength="100" placeholder="my-first-post"></div>
<div class="field full"><label for="postDescription">文章摘要</label><input class="editor-input" id="postDescription" maxlength="1000" placeholder="简短介绍文章内容"></div>
<div class="field"><label for="postCategory">分类</label><input class="editor-input" id="postCategory" list="categoryOptions" placeholder="选择或输入分类"><datalist id="categoryOptions"></datalist></div>
<div class="field"><label for="postTags">标签（逗号分隔）</label><input class="editor-input" id="postTags" placeholder="Markdown, 技术, 随笔"></div>
<div class="field full"><label for="postCover">封面图片</label><div class="cover-line"><input class="editor-input" id="postCover" placeholder="/media/uploads/... 或图片 URL"><input id="coverFile" type="file" accept="image/*" hidden><button class="btn-soft" id="uploadCover">上传图片</button></div><div class="muted" id="uploadHint">图片将自动压缩后保存到 R2。</div></div>
<div class="field full"><label for="postMarkdown">正文 Markdown</label>
<div class="md-toolbar" role="toolbar" aria-label="Markdown 快捷插入">
<button type="button" class="md-tool" data-md="h2">H2 标题</button><button type="button" class="md-tool" data-md="bold"><b>B</b> 粗体</button><button type="button" class="md-tool" data-md="italic"><i>I</i> 斜体</button><button type="button" class="md-tool" data-md="quote">引用</button><button type="button" class="md-tool" data-md="link">链接</button><button type="button" class="md-tool" data-md="table">表格</button><button type="button" class="md-tool" data-md="code">代码块</button><button type="button" class="md-tool" data-md="inlinecode">行内代码</button><button type="button" class="md-tool" data-md="math">数学公式</button><button type="button" class="md-tool" data-md="admonition">提示框</button><button type="button" class="md-tool" data-md="video">视频</button><button type="button" class="md-tool" data-md="image">正文图片</button>
</div>
```text
// 在这里编写代码
```
`

```js
// 在这里编写代码
```

```js
<section id="auth" class="card login-card"><div class="eyebrow">FUWARI · ADMIN</div><h1 class="card-title" id="authTitle">管理员登录</h1><p class="card-desc" id="authDesc">登录后管理博客分类与标签</p>
<div id="loginForm"><div class="field"><label for="loginUser">管理员账号</label><input id="loginUser" autocomplete="username" value="admin" placeholder="请输入管理员账号"></div><div class="field"><label for="loginPass">登录密码</label><input id="loginPass" type="password" autocomplete="current-password" placeholder="请输入登录密码"></div><button class="btn-primary wide" id="loginBtn">登录后台</button><div style="text-align:center;margin-top:13px"><button class="text-link" id="showSetup" type="button">首次使用？初始化管理员</button></div></div>
<div id="setupForm" class="hidden"><div class="field"><label for="setupKey">一次性初始化密钥</label><input id="setupKey" autocomplete="off" placeholder="输入初始化密钥"></div><div class="field"><label for="setupUser">管理员账号</label><input id="setupUser" value="admin" autocomplete="username"></div><div class="field"><label for="setupPass">设置密码（6-12 位）</label><input id="setupPass" type="password" minlength="6" maxlength="12" autocomplete="new-password" placeholder="请输入 6-12 位密码"></div><button class="btn-primary wide" id="setupBtn">创建管理员</button><p class="card-desc" style="margin:12px 0 4px">密码将以 PBKDF2 加盐哈希形式保存在 D1 数据库中。</p><button class="text-link" id="backLogin" type="button">返回登录</button></div><p class="error" id="authError" role="alert"></p></section>
<section id="app" class="hidden"><div class="dashboard-head"><div class="page-heading"><div class="eyebrow">CONTENT WORKSPACE</div><h1>内容管理</h1><p class="sub">管理博客的文章分类与标签</p></div><div class="nav-right"><span class="welcome" id="welcome"></span><button class="btn-soft" id="logout">退出登录</button></div></div>
<section class="card" style="margin-bottom:16px"><div class="post-toolbar"><div><h2 style="font-size:17px;margin:0 0 3px">博客文章</h2><p class="hint" style="margin:0">文章将保存为 GitHub 中的 Astro Markdown 文件，并自动触发网站构建</p></div><button class="btn-primary" id="newPostBtn">＋ 新建文章</button></div><div class="post-list" id="postsList"><div class="empty">正在加载文章…</div></div></section>
<section class="card editor-card hidden" id="postEditor"><div class="post-toolbar"><div><h2 id="editorTitle" style="font-size:18px;margin:0">新建文章</h2><p class="hint" style="margin:3px 0 0">使用 Fuwari 原生 Markdown / Expressive Code / 数学公式 / 提示框语法</p></div><button class="btn-soft" id="closeEditor">关闭</button></div>
<div class="editor-grid">
<div class="field"><label for="postTitle">文章标题</label><input class="editor-input" id="postTitle" maxlength="200" placeholder="输入文章标题"></div>
<div class="field"><label for="postSlug">文章别名（URL）</label><input class="editor-input" id="postSlug" maxlength="100" placeholder="my-first-post"></div>
<div class="field full"><label for="postDescription">文章摘要</label><input class="editor-input" id="postDescription" maxlength="1000" placeholder="简短介绍文章内容"></div>
<div class="field"><label for="postCategory">分类</label><input class="editor-input" id="postCategory" list="categoryOptions" placeholder="选择或输入分类"><datalist id="categoryOptions"></datalist></div>
<div class="field"><label for="postTags">标签（逗号分隔）</label><input class="editor-input" id="postTags" placeholder="Markdown, 技术, 随笔"></div>
<div class="field full"><label for="postCover">封面图片</label><div class="cover-line"><input class="editor-input" id="postCover" placeholder="/media/uploads/... 或图片 URL"><input id="coverFile" type="file" accept="image/*" hidden><button class="btn-soft" id="uploadCover">上传图片</button></div><div class="muted" id="uploadHint">图片将自动压缩后保存到 R2。</div></div>
<div class="field full"><label for="postMarkdown">正文 Markdown</label>
<div class="md-toolbar" role="toolbar" aria-label="Markdown 快捷插入">
<button type="button" class="md-tool" data-md="h2">H2 标题</button><button type="button" class="md-tool" data-md="bold"><b>B</b> 粗体</button><button type="button" class="md-tool" data-md="italic"><i>I</i> 斜体</button><button type="button" class="md-tool" data-md="quote">引用</button><button type="button" class="md-tool" data-md="link">链接</button><button type="button" class="md-tool" data-md="table">表格</button><button type="button" class="md-tool" data-md="code">代码块</button><button type="button" class="md-tool" data-md="inlinecode">行内代码</button><button type="button" class="md-tool" data-md="math">数学公式</button><button type="button" class="md-tool" data-md="admonition">提示框</button><button type="button" class="md-tool" data-md="video">视频</button><button type="button" class="md-tool" data-md="image">正文图片</button>
</div>
```

| 列 1 | 列 2 | 列 3 |
| --- | --- | --- |
| 内容 | 内容 | 内容 |
[链接文字](https://123.com)
