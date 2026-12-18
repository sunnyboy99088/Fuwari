---
title: "OEC Turbo · 终极刷机与运维手册"
published: 2026-12-17
description: "oec-turbo-终极刷机与运维手册"
image: "https://qian-cdn-x.54laoban.com/static/img/login_image.51ab87a.png"
tags: []
category: "随笔"
draft: false
---
## ***二级标题***

> 引用内容

[链接文字](https://1234.com)

| 列 1 | 列 2 | 列 3 |
| --- | --- | --- |
| 对方是否 | 大师傅士大夫人 | 的发射点瑞特人 |


```js
<div class="field"><label for="postStatus">发布状态</label><select class="editor-input" id="postStatus"><option value="draft">草稿（不公开）</option><option value="published">立即发布</option></select></div>
<div class="field"><label for="postPublished">发布日期</label><input class="editor-input" id="postPublished" type="date"></div>
</div><div class="editor-actions"><button class="btn-primary" id="savePost">保存文章</button><button class="btn-soft" id="previewPost">预览线上页面</button><span class="muted" id="saveHint"></span></div><p class="error" id="editorError" role="alert"></p></section>
<div class="section-grid"><section class="card section-card"><h2>文章分类</h2><p class="hint">维护博客文章使用的分类目录</p><div class="add-row"><input class="tax-input" id="newCategory" maxlength="50" placeholder="输入分类名称"><button class="btn-primary" id="addCategory">添加</button></div><div class="item-list" id="categories"><div class="empty">正在加载…</div></div></section>
<section class="card section-card"><h2>文章标签</h2><p class="hint">维护文章的主题标签</p><div class="add-row"><input class="tax-input" id="newTag" maxlength="50" placeholder="输入标签名称"><button class="btn-primary" id="addTag">添加</button></div><div class="item-list" id="tagsList"><div class="empty">正在加载…</div></div></section></div><p class="footer-note">Fuwari · 内容管理后台</p></section>
</main></div>
```


```html
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, user-scalable=0">
    <title>老王导航-个人专属导航页-Navitem</title>
    <link rel="icon" type="image/png" href="https://img.icons8.com/lollipop/100/navigation.png" />
    <meta name="description" content="个人导航页面，提供常用网站链接和工具集合，让您快速访问常用资源" />
    <meta name="keywords" content="导航,书签,常用网站,工具集合,个人导航,快速访问" />
    <script type="module" crossorigin src="/assets/index-BcNPSkD1.js"></script>
  </head>
  <body style="margin:0;padding:0;background:#222;">
    <div id="app"></div>

  <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092" integrity="sha512-UKNk8GbxkABxKcXYuLkO16EleLGUkcvJWtpSNmExE0Too3ZaFAxTscNWEc1OdAv5/BikHawapSCaiD2XCmp+Bw==" data-cf-beacon='{"version":"2024.11.0","token":"cff2ee0f59cf4ebaa81049163e161c42","r":1,"spa":2}' crossorigin="anonymous"></script>
</body>
</html>
```

`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>管理后台 · Fuwari</title>
<style>
:root{color-scheme:light;--hue:250;--radius-large:1rem;--primary:oklch(.70 .14 var(--hue));--page-bg:oklch(.95 .01 var(--hue));--card-bg:#fff;--deep-text:oklch(.25 .02 var(--hue));--muted:oklch(.50 .025 var(--hue));--line-color:rgba(0,0,0,.09);--btn-regular-bg:oklch(.95 .025 var(--hue));--btn-regular-bg-hover:oklch(.9 .05 var(--hue));--btn-content:oklch(.55 .12 var(--hue));--btn-plain-bg-hover:oklch(.95 .025 var(--hue));--danger:#d65b70}
:root.dark{color-scheme:dark;--page-bg:oklch(.16 .014 var(--hue));--card-bg:oklch(.23 .015 var(--hue));--deep-text:oklch(.92 .015 var(--hue));--muted:oklch(.68 .025 var(--hue));--line-color:rgba(255,255,255,.1);--btn-regular-bg:oklch(.33 .035 var(--hue));--btn-regular-bg-hover:oklch(.38 .04 var(--hue));--btn-content:oklch(.75 .1 var(--hue));--btn-plain-bg-hover:oklch(.30 .035 var(--hue))}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:var(--page-bg);color:var(--deep-text);font:15px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif;transition:background .2s,color .2s}button,input{font:inherit}button{cursor:pointer;border:0;color:inherit}.shell{max-width:1120px;margin:auto;padding:0 16px 48px}.navbar{height:72px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;margin-bottom:28px;background:var(--card-bg);border:1px solid var(--line-color);border-top:0;border-radius:0 0 var(--radius-large) var(--radius-large)}.brand{display:flex;align-items:center;gap:10px;color:var(--primary);font-weight:750;font-size:17px;text-decoration:none}.brand-mark{width:34px;height:34px;display:grid;place-items:center;border-radius:11px;background:var(--btn-regular-bg);font-size:19px}.nav-right{display:flex;align-items:center;gap:8px}.plain-btn{height:40px;padding:0 13px;border-radius:11px;background:transparent;color:var(--deep-text);text-decoration:none;display:flex;align-items:center}.plain-btn:hover{background:var(--btn-plain-bg-hover);color:var(--primary)}.container{max-width:920px;margin:auto}.eyebrow{font-size:12px;letter-spacing:.08em;color:var(--primary);font-weight:700}.page-heading{margin:0 0 18px}.page-heading h1{font-size:27px;line-height:1.25;margin:5px 0 4px;font-weight:750}.sub,.muted{color:var(--muted);font-size:14px}.sub{margin:0}.card{background:var(--card-bg);border:1px solid var(--line-color);border-radius:var(--radius-large);padding:24px;box-shadow:0 2px 8px rgba(0,0,0,.025)}.login-card{max-width:430px;margin:9vh auto 0}.card-title{font-size:22px;font-weight:700;margin:7px 0 5px}.card-desc{font-size:13px;color:var(--muted);margin:0 0 20px}.field{display:grid;gap:7px;margin:15px 0}.field label{font-size:13px;color:var(--muted)}.field input,.tax-input{width:100%;height:44px;padding:0 13px;border:1px solid var(--line-color);border-radius:11px;background:var(--page-bg);color:var(--deep-text);outline:none}.field input:focus,.tax-input:focus{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in oklab,var(--primary) 15%,transparent)}.btn-primary{min-height:42px;padding:0 18px;border-radius:11px;background:var(--primary);color:white;font-weight:650}.btn-primary:hover{filter:brightness(1.06)}.btn-soft{min-height:38px;padding:0 13px;border-radius:10px;background:var(--btn-regular-bg);color:var(--btn-content);font-weight:600}.btn-danger{min-height:34px;padding:0 11px;border-radius:9px;background:transparent;color:var(--danger)}.btn-danger:hover{background:color-mix(in oklab,var(--danger) 10%,transparent)}.wide{width:100%}.text-link{background:none;color:var(--primary);padding:8px 4px;font-size:13px}.error{color:var(--danger);font-size:13px;min-height:20px;margin:8px 0 0}.hidden{display:none!important}.dashboard-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:18px}.welcome{font-size:13px;color:var(--muted)}.section-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.section-card h2{font-size:17px;margin:0 0 4px}.hint{font-size:13px;color:var(--muted);margin:0 0 17px}.add-row{display:flex;gap:8px;margin-bottom:14px}.add-row .tax-input{flex:1;min-width:0}.item-list{display:grid;gap:7px}.item{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:7px 9px 7px 13px;border-radius:11px;background:var(--page-bg);border:1px solid var(--line-color)}.item-name{overflow-wrap:anywhere}.empty{padding:16px 10px;text-align:center;color:var(--muted);font-size:13px;border:1px dashed var(--line-color);border-radius:11px}.footer-note{text-align:center;color:var(--muted);font-size:12px;margin:22px 0 0}
@media(max-width:680px){.shell{padding:0 12px 32px}.navbar{margin-bottom:22px;padding:0 12px}.page-heading h1{font-size:23px}.card{padding:19px}.section-grid{grid-template-columns:1fr}.dashboard-head{align-items:flex-start;flex-direction:column}.login-card{margin-top:7vh}}
</style></head><body><div class="shell">
<header class="navbar"><a class="brand" href="/"><span class="brand-mark">F</span><span>Fuwari</span></a><div class="nav-right"><button class="plain-btn" id="themeToggle" aria-label="切换主题">◐</button><a class="plain-btn" href="/">返回博客 ↗</a></div></header>
<main class="container">
<section id="auth" class="card login-card"><div class="eyebrow">FUWARI · ADMIN</div><h1 class="card-title" id="authTitle">管理员登录</h1><p class="card-desc" id="authDesc">登录后管理博客分类与标签</p>
<div id="loginForm"><div class="field"><label for="loginUser">管理员账号</label><input id="loginUser" autocomplete="username" value="admin" placeholder="请输入管理员账号"></div><div class="field"><label for="loginPass">登录密码</label><input id="loginPass" type="password" autocomplete="current-password" placeholder="请输入登录密码"></div><button class="btn-primary wide" id="loginBtn">登录后台</button><div style="text-align:center;margin-top:13px"><button class="text-link" id="showSetup" type="button">首次使用？初始化管理员</button></div></div>
<div id="setupForm" class="hidden"><div class="field"><label for="setupKey">一次性初始化密钥</label><input id="setupKey" autocomplete="off" placeholder="输入初始化密钥"></div><div class="field"><label for="setupUser">管理员账号</label><input id="setupUser" value="admin" autocomplete="username"></div><div class="field"><label for="setupPass">设置密码（6-12 位）</label><input id="setupPass" type="password" minlength="6" maxlength="12" autocomplete="new-password" placeholder="请输入 6-12 位密码"></div><button class="btn-primary wide" id="setupBtn">创建管理员</button><p class="card-desc" style="margin:12px 0 4px">密码将以 PBKDF2 加盐哈希形式保存在 D1 数据库中。</p><button class="text-link" id="backLogin" type="button">返回登录</button></div><p class="error" id="authError" role="alert"></p></section>
<section id="app" class="hidden"><div class="dashboard-head"><div class="page-heading"><div class="eyebrow">CONTENT WORKSPACE</div><h1>内容管理</h1><p class="sub">管理博客的文章分类与标签</p></div><div class="nav-right"><span class="welcome" id="welcome"></span><button class="btn-soft" id="logout">退出登录</button></div></div>
<div class="section-grid"><section class="card section-card"><h2>文章分类</h2><p class="hint">维护博客文章使用的分类目录</p><div class="add-row"><input class="tax-input" id="newCategory" maxlength="50" placeholder="输入分类名称"><button class="btn-primary" id="addCategory">添加</button></div><div class="item-list" id="categories"><div class="empty">正在加载…</div></div></section>
<section class="card section-card"><h2>文章标签</h2><p class="hint">维护文章的主题标签</p><div class="add-row"><input class="tax-input" id="newTag" maxlength="50" placeholder="输入标签名称"><button class="btn-primary" id="addTag">添加</button></div><div class="item-list" id="tagsList"><div class="empty">正在加载…</div></div></section></div><p class="footer-note">Fuwari · 内容管理后台</p></section>
</main></div>
<script>
const $=id=>document.getElementById(id);
async function api(url,options={}){let r;try{r=await fetch(url,{credentials:"same-origin",...options,headers:{"content-type":"application/json",...(options.headers||{})}})}catch(e){throw Error("网络请求失败，请检查网络或稍后重试")}const raw=await r.text();let d={};try{d=raw?JSON.parse(raw):{}}catch{d={}}if(!r.ok){const detail=d.error||(raw?raw.slice(0,160):"服务器未返回内容");throw Error(detail+"（HTTP "+r.status+"）")}if(!raw)throw Error("服务器返回空响应（HTTP "+r.status+"）");if(!Object.keys(d).length)throw Error("服务器返回格式异常（HTTP "+r.status+"）");return d}
function message(t){$("authError").textContent=t||""}
function authMode(setup){$("loginForm").classList.toggle("hidden",setup);$("setupForm").classList.toggle("hidden",!setup);$("authTitle").textContent=setup?"初始化管理员":"管理员登录";$("authDesc").textContent=setup?"创建后台管理员账号":"登录后管理博客分类与标签";message("")}
$("showSetup").onclick=()=>authMode(true);$("backLogin").onclick=()=>authMode(false);
$("loginBtn").onclick=async()=>{message("");try{const d=await api("/api/admin/login",{method:"POST",body:JSON.stringify({username:$("loginUser").value,password:$("loginPass").value})});await showApp(d.username)}catch(e){message(e.message)}};
$("setupBtn").onclick=async()=>{message("");try{const d=await api("/api/admin/setup",{method:"POST",body:JSON.stringify({setupKey:$("setupKey").value,username:$("setupUser").value,password:$("setupPass").value})});await showApp(d.username)}catch(e){message(e.message)}};
async function showApp(username){$("auth").classList.add("hidden");$("app").classList.remove("hidden");$("welcome").textContent="已登录："+username;await loadTaxonomy()}
$("logout").onclick=async()=>{try{await api("/api/admin/logout",{method:"POST",body:"{}"})}finally{location.reload()}};
async function loadTaxonomy(){try{const d=await api("/api/admin/taxonomy");renderList("categories",d.categories||[],"category");renderList("tagsList",d.tags||[],"tag")}catch(e){$("categories").innerHTML='<div class="empty">加载失败，请刷新后重试</div>';$("tagsList").innerHTML='<div class="empty">加载失败，请刷新后重试</div>'}}
function renderList(target,items,type){const box=$(target);box.replaceChildren();if(!items.length){const empty=document.createElement("div");empty.className="empty";empty.textContent="暂无"+(type==="category"?"分类":"标签");box.append(empty);return}items.forEach(item=>{const row=document.createElement("div");row.className="item";const name=document.createElement("span");name.className="item-name";name.textContent=item.name;const del=document.createElement("button");del.className="btn-danger";del.textContent="删除";del.onclick=async()=>{if(!confirm("确定删除“"+item.name+"”？"))return;try{await api("/api/admin/taxonomy",{method:"DELETE",body:JSON.stringify({type,id:item.id})});await loadTaxonomy()}catch(e){alert(e.message)}};row.append(name,del);box.append(row)})}
async function addTax(type){const input=$(type==="category"?"newCategory":"newTag"),name=input.value.trim();if(!name){input.focus();return}try{await api("/api/admin/taxonomy",{method:"POST",body:JSON.stringify({type,name})});input.value="";await loadTaxonomy()}catch(e){alert(e.message)}}
$("addCategory").onclick=()=>addTax("category");$("addTag").onclick=()=>addTax("tag");$("newCategory").onkeydown=e=>{if(e.key==="Enter")addTax("category")};$("newTag").onkeydown=e=>{if(e.key==="Enter")addTax("tag")};
$("themeToggle").onclick=()=>{document.documentElement.classList.toggle("dark");localStorage.setItem("fuwari-admin-theme",document.documentElement.classList.contains("dark")?"dark":"light")};if(localStorage.getItem("fuwari-admin-theme")==="dark")document.documentElement.classList.add("dark");
(async()=>{try{const d=await api("/api/admin/me");await showApp(d.username)}catch{}})();
</script></body></html>`


$$
\frac{a}{b}
$$


:::note
1在这里输入提示内容。
:::

:::tip
2在这里输入提示内容。
:::


:::important
3在这里输入提示内容。
:::

:::warning
4在这里输入提示内容。
:::

:::caution
5在这里输入提示内容。
:::

<div class="video-container">
<iframe src="https://www.youtube-nocookie.com/embed/WpT0lJY46Nk?list=RDWpT0lJY46Nk" title="视频播放器" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

<iframe width="1337" height="752" src="https://www.youtube.com/embed/-1pSwiCZHsc?list=RD-1pSwiCZHsc" title="林姍姍 - 連鎖反應『Don&#39;t you fight it baby』【動態歌詞Lyrics】" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

<iframe width="1337" height="752" src="https://www.youtube.com/embed/5gIf0_xpFPI" title="ふわり feat.MIMI,可不,初音ミク" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>

<div class="video-container">
<iframe src="https://player.bilibili.com/player.html?bvid=BV1jsCHzmEHH&amp;page=1&amp;high_quality=1&amp;danmaku=0" title="视频播放器" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>



![图片说明](/api/media?key=uploads%2F2026%2F12%2Fc35f1b12-3eb3-4e06-a797-229bd5a47d51.webp)
