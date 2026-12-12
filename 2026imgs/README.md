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
└── posts/     正文配图 166 张（其中 17 个中文名已转 post-0xx，映射见 posts-map.csv）
```

## 外链格式

```
https://npm.webcache.cn/webxc@<版本>/2026imgs/<分类>/<文件>
```

例：

```
https://npm.webcache.cn/webxc@1.0.32/2026imgs/css/liquid.css
https://npm.webcache.cn/webxc@1.0.32/2026imgs/fonts/harmonyos/HarmonyOS_Regular.subset.woff2
https://npm.webcache.cn/webxc@1.0.32/2026imgs/svg/postssback.svg
```

## 三个坑

1. **`npm.webcache.cn` 会拦非浏览器 UA**：`curl` 默认 UA 返回 403，加
   `-H "User-Agent: Mozilla/5.0 …"` 才是 200。别据此判断文件不存在。
3. **路径必须是纯 ASCII**：这个镜像解析不了中文路径（返回 404，jsDelivr 反而可以），
   所以文章目录用的是 `ajax-note/`，posts 里 17 个中文文件名改成了 `post-0xx`。
2. **`liquid.css` 里写死了版本号**（字体与背景图两个绝对地址）。发新版本后如果
   资源变了，要同步改 css 里的 `webxc@x.y.z`，否则页面还在拉旧文件。
