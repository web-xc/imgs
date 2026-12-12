# imgs — npm 包 `webxc`

博客 <https://webxc.eu.org/> 用到的静态资源都在这里，发布到 npm 后由
`npm.webcache.cn` 提供外链。

> **先读 [AGENTS.md](AGENTS.md)** —— 链路图、目录、硬规则、验证与发版一条龙。
> 发布细节（凭证、版本号规则、报错对照）见 [PUBLISH.md](PUBLISH.md)。
> 资源清单与四个坑见 [2026imgs/README.md](2026imgs/README.md)。

```bash
git add -A && git commit -m "说明" && git push    # 推 main 自动发版（版本号 +1）
```

外链格式：

```
https://npm.webcache.cn/webxc@<版本>/2026imgs/<分类>/<文件>
```

两条最容易踩的：**文件名必须纯 ASCII**（中文 / 空格 / 括号在
npm.webcache.cn 上全 404），**地址必须带版本号**（不带会 302）。
