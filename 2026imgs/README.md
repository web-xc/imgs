# 2026imgs

`webxc` 包里 2026 年的静态资源快照，按类型分目录，直接走 npm CDN 外链。

```
2026imgs/
├── css/       样式（liquid.css = 博客当前主题；legacy/ = 旧主题遗留）
├── js/        脚本（liquid.js + legacy/ 里含 twikoo 评论组件）
├── fonts/     字体（harmonyos 鸿蒙子集、fontawesome、iconfont、sharejs）
├── img/       位图（ai/、ai2/ 封面）
├── svg/       postssback.svg 正文背景暗纹
├── articles/  文章内本地图片（ajax-note/images/，原 source/_posts/Ajax学习笔记/images/）
└── posts/     正文配图 166 张（命名全部纯 ASCII，见下）
```

## 外链格式

```
https://npm.webcache.cn/webxc@<版本>/2026imgs/<分类>/<文件>
```

例：

```
https://npm.webcache.cn/webxc@1.0.33/2026imgs/css/liquid.css
https://npm.webcache.cn/webxc@1.0.33/2026imgs/fonts/harmonyos/HarmonyOS_Regular.subset.woff2
https://npm.webcache.cn/webxc@1.0.33/2026imgs/svg/postssback.svg
```

## 文件名必须纯 ASCII

这套资源原来挂在 Cloudflare（`cdn.webxc.eu.org`），文件名里保留了
`butterfly (1).png`、`重绘与回流.jpg` 这种原样。搬到 `npm.webcache.cn` 之后
**中文、空格、括号全部 404**（jsDelivr 反而能过），所以 `posts/` 下 166 张
统一改名：

| 原样 | 现在 |
| --- | --- |
| `重绘与回流.jpg`等 17 个中文名 | `post-001.jpg` … `post-017.jpg` |
| `butterfly (1).png` | `butterfly-1.png` |
| `fasterroot (17) .webp` | `fasterroot-17.webp` |

完整对照见 **`posts-map.csv`**（旧名 → 新名，166 行），机读版是
`posts-legacy-map.json`。改名脚本逻辑：括号编号 `(N)` → `-N`，空白与其它
非 ASCII 字符 → `-`，扩展名小写。

> 后续新增图片请直接按这个规则命名，别再从 Windows 复制 `xxx (1).png` 原样进来。

## 四个坑

1. **`npm.webcache.cn` 会拦非浏览器 UA**：`curl` 默认 UA 返回 403，加
   `-H "User-Agent: Mozilla/5.0 …"` 才是 200。别据此判断文件不存在。
2. **路径必须是纯 ASCII**：中文、空格、`(` `)` 都会 404（见上一节）。
   文章目录因此用的是 `ajax-note/`。
3. **不带版本的地址会 302**：`webxc/2026imgs/…`、`webxc@latest/…` 返回 302
   跳到最新版本，浏览器能用但 `onerror` 回落判断不可靠，博客里一律写死版本号。
4. **`liquid.css` 里写死了版本号**（字体与背景图两个绝对地址）。发新版本后如果
   资源变了，要同步改 css 里的 `webxc@x.y.z` 并重新发版，否则页面还在拉旧文件。
