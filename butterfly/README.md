# butterfly —— Hexo 博客（Butterfly 4.x 外观）静态资源

供 <https://webxc.eu.org> 使用的外观资源，随 `webxc` 包一起发布，经 jsDelivr 分发。
**这个目录是生成物，不要手动改**，源文件在博客仓库 `Hexo-Github-Action` 的
`source/css/legacy`、`source/js/legacy`、`source/fonts`、`source/img` 里。

## 目录

| 路径 | 内容 |
| --- | --- |
| `css/site.min.css` | 02~10 + 99 共 11 个样式层合并后的单文件（含 `@font-face`） |
| `css/01-theme-base.css` | 主题基础层，原站 `index.css` 原文件（不合并，单独加载便于回退） |
| `css/fontawesome/all.min.css` | Font Awesome 6.2.0 |
| `css/sharejs/share.min.css` | 分享按钮样式 |
| `css/11-swiper.min.css`、`css/12-swiper-theme.css` | 轮播（仅首页按需加载） |
| `js/` | 主题运行时、交互脚本、twikoo、swiper、lazyload、本地搜索 |
| `fonts/harmonyos/` | 鸿蒙字体 54 个 woff2 分片（正文主字体） |
| `fonts/iconfont/`、`fonts/sharejs/`、`fonts/fontawesome/` | 图标字体 |
| `img/postssback.svg` | 文章卡片背景纹理 |

CSS 里的 `url()` 全部是**相对路径**（`../fonts/…`、`../../fonts/…`），所以本目录可以整体挪位置，只要内部结构不变。

## 访问地址

```
https://gcore.jsdelivr.net/npm/webxc@<版本>/butterfly/css/site.min.css
```

jsDelivr 三条线等价，主域名打不开时换域名即可（博客侧只改 `_config.yml` 里的 `assets.cdn_base`）：

- `https://gcore.jsdelivr.net/npm/webxc@<版本>` ← 当前默认，实测最快
- `https://cdn.jsdelivr.net/npm/webxc@<版本>`
- `https://fastly.jsdelivr.net/npm/webxc@<版本>`

必须带版本号。不带版本（`webxc@latest`）会被 CDN 缓存住旧内容，发新版不生效。

## 更新流程

在博客仓库里：

```bash
cd Hexo-Github-Action
node assets-npm/build.js                      # 从 source/ 重新生成到 assets-npm/{css,js,fonts,img}
rsync -a --delete assets-npm/{css,js,fonts,img} ../imgs/butterfly/
node assets-npm/check.js                      # 可选：发布后核验 CDN 上每个文件
```

然后在本仓库 `git add -A && git commit -m "butterfly: 更新 xxx" && git push`，
CI 自动升版本号发布；发布完成后把博客 `_config.yml` 里 `assets.cdn_base` 的版本号改成同一版本。

Windows 没有 rsync 时用：

```powershell
Copy-Item -Recurse -Force Hexo-Github-Action\assets-npm\css,js,fonts,img imgs\butterfly\
```
