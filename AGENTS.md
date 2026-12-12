# AGENTS.md — 这个仓库是什么

> 给换电脑 / 换 AI 助手时看的：读完这一页就能知道资源怎么组织、怎么发版、
> 博客那边怎么消费。发布细节见 [PUBLISH.md](PUBLISH.md)。

## 一句话

`webxc` = npm 包，装博客（`web-xc/Hexo-Github-Action`）用到的静态资源：
css / js / 字体 / 图片 / svg。博客不落本地，全部走 npm CDN 外链。

## 链路

```
本仓库 push main
      ↓  .github/workflows/autopublish.yml（版本号自动 +1）
npm registry  →  npm.webcache.cn 镜像（博客实际用的就是这个）
      ↓
博客 themes/liquid/_config.yml 的 assets.cdn_base 指向 webxc@<版本>/2026imgs
```

线上站点：<https://webxc.eu.org/>（Cloudflare → GitHub Pages 产物）。

## 目录

```
2026imgs/             ← 博客实际消费的全部资源（纯 ASCII 路径）
├── css/liquid.css        当前主题样式（单文件）
├── css/legacy/           旧主题组件样式
├── js/liquid.js          当前主题脚本（单 IIFE）
├── js/legacy/            旧插件（twikoo 等）
├── fonts/                harmonyos 子集、fontawesome、iconfont、sharejs
├── img/                  封面位图（ai/、ai2/）
├── svg/                  postssback.svg 正文背景暗纹
├── articles/             文章内本地图（ajax-note/images/）
├── posts/                正文配图 166 张
├── posts-map.csv         旧名 → 新名 对照（166 行）
├── posts-legacy-map.json 同上，机读版
└── README.md             资源清单 + 四个坑

banner/ cover/ post/ logo/ lxfs/ butterfly/ css/ html/ post/ scripts/
   ↑ 老目录，历史上博客用过 webxc/cover/…、webxc@1.0.0/banner/… 这种地址，
     npm 历史版本永远在，不要删（banner/html 已 .npmignore，不进新包）
```

## 硬规则

1. **文件名只能纯 ASCII。** `npm.webcache.cn` 对中文、空格、`(` `)` 一律 404
   （jsDelivr 反而能过）。新图直接 `xxx-1.png`，别原样拖 `xxx (1).png` 进来。
   细则与对照表见 `2026imgs/README.md`。
2. **地址一律带版本号。** `webxc/…` 和 `webxc@latest/…` 是 302 跳转，浏览器
   能用但对 `onerror` 回落不可靠。
3. **`2026imgs/css/liquid.css` 里有写死的版本号**（`fonts/harmonyos/…` 和
   `svg/postssback.svg` 两个绝对地址）。改了资源要同步改这两处，否则线上还在
   拉旧版本的文件。
4. **发版后要同步博客。** 博客 `assets.cdn_base` 的 `webxc@x.y.z` 不会自动跟新；
   改主题 css/js 的流程永远是：改本地 → 覆盖进 `2026imgs/` → 改 css 内版本号
   → push 发版 → 改博客 `cdn_base` → 博客 push。
5. 不要改 `package.json` 的 `name`（`webxc`）与 `repository.url`，
   npm Trusted Publishing 绑定的是这两个。

## 快速验证

```bash
curl -s -o /dev/null -w "%{http_code}\n" \
  -H "User-Agent: Mozilla/5.0" -H "Referer: https://webxc.eu.org/" \
  https://npm.webcache.cn/webxc@1.0.33/2026imgs/css/liquid.css   # 期望 200
```

`npm.webcache.cn` 挡非浏览器 UA，**不带 UA 的 403 不代表文件缺失**。

## 发一版

```bash
git add -A && git commit -m "说明" && git push
```

约 1~2 分钟后 Actions 自动升版本号并发布，然后把新版本号提交回 main。
npm 索引对外可见还有 3~5 分钟延迟，别急着重发。其余方式（脚本 / 手动 /
换 token / 报错对照）见 [PUBLISH.md](PUBLISH.md)。
