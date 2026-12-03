# 发布说明

`webxc` 是一个 npm 包（图床 / 静态资源），仓库 `web-xc/imgs`。**推送到 `main` 就会自动发布到 npm，版本号自动 +1。**

## 最简流程

```bash
git add -A
git commit -m "新增 xxx 图片"
git push
```

推送完成约 1~2 分钟后，Actions 会自动：升版本号 → 发布 npm → 把新版本号提交回 main。去 <https://github.com/web-xc/imgs/actions> 看绿灯即可。

---

## 1. 换电脑后的一次性准备

```bash
git clone git@github.com:web-xc/imgs.git
cd imgs

# 必须配，否则 commit 会报 "unable to auto-detect email address"
git config user.name  "web-xc"
git config user.email "2848141597@qq.com"

node -v      # 需要 >= 20，建议 22 / 24
```

SSH key 没配的话（`git push` 报 `Permission denied (publickey)`）：

```bash
ssh-keygen -t ed25519 -C "2848141597@qq.com"
cat ~/.ssh/id_ed25519.pub      # 整段贴到 GitHub → Settings → SSH and GPG keys → New SSH key
ssh -T git@github.com          # 出现 "Hi web-xc!" 就是通了
```

### npm 凭证（只有"本地手动发布"才需要，CI 不需要）

```bash
npm config set //registry.npmjs.org/:_authToken npm_xxxxxxxx
```

token 从 <https://www.npmjs.com/settings/webxc/tokens> → **Generate New Token** → **Granular Access Token**：

| 字段 | 填什么 |
| --- | --- |
| Name | `Github_Action` |
| **Bypass two-factor authentication (2FA)** | **必须勾**（否则发布报 403） |
| Permissions | `Read and write (publish and stage)` |
| Select packages | `All packages` 或只选 `webxc` |
| Allowed IP ranges | **留空**（GitHub runner IP 会变） |
| Organizations → Permissions | **No access**（账号没有组织，选读写会报"必须至少选择一个组织"） |

Windows 上这个配置存在 `C:\Users\<用户名>\.npmrc`。验证：`npm whoami` 应输出 `webxc`。

---

## 2. 三种发版方式

### 方式 A：直接 push（最省事，推荐）

```bash
git add -A && git commit -m "说明" && git push
```

版本号由 CI 算好并提交回 main。代价是提交历史里会多一条 `chore: 自动升级版本号到 1.0.19`。

### 方式 B：跑脚本（版本号变动和你的改动分开，历史更干净）

```bash
bash scripts/release.sh                 # patch
bash scripts/release.sh minor "新增封面" # minor
```

```powershell
.\scripts\release.ps1
```

脚本细节见 [scripts/README.md](scripts/README.md)。

### 方式 C：手动控制版本号

```bash
npm version patch -m "release %s"   # 改 package.json + commit + 打 tag
git push --follow-tags
```

三种粒度的区别：

| 命令 | 版本变化 | 什么时候用 |
| --- | --- | --- |
| `patch` | 1.0.18 → 1.0.19 | 只加图片 / 改 css（绝大多数情况） |
| `minor` | 1.0.18 → 1.1.0 | 新增文件结构、改变使用方式 |
| `major` | 1.0.18 → 2.0.0 | 破坏性变更 |

手动把 `package.json` 的版本改成比线上更高也可以，CI 会尊重你写的版本（判断规则见下一节）。

---

## 3. 版本号规则

CI 每次推送都会重新算一遍，**基准是 npm 线上的 latest，不是 git 里的版本**：

| 情况 | CI 的行为 |
| --- | --- |
| 本地版本 = 线上版本（最常见） | 自动 +1 后发布，例：1.0.19 → 1.0.20 |
| 本地版本 > 线上版本（你手动改高了） | 按你写的版本发布 |
| 本地版本 < 线上版本（换了电脑没 pull） | 以线上为基准 +1，不会冲突 |
| `bump=none`（仅手动触发时可选） | 版本不变；若已存在则跳过发布 |

发布成功后会以 `github-actions[bot]` 身份把新版本号提交回 `main`，保持 git 和 npm 一致。

想指定增量方式：Actions 页面 → **Run workflow** → 选 `patch` / `minor` / `major` / `none`。

> **为什么以 npm 为基准**：npm 不允许覆盖已发布版本，本地版本一旦落后（换电脑、忘记 pull），按 git 里的版本发就会一直撞"版本已存在"。

---

## 4. 手动发布（CI 挂了 / 想立刻发）

```bash
npm version patch -m "release %s"
git push --follow-tags        # 先推 Git
npm publish                   # 再手动发 npm
```

成功的样子：

```
+ webxc@1.0.19
```

只看到 `Your package is being processed and may take a few minutes to become available` 也是**成功**（PUT 返回 202 异步处理）。包有 86 MB，npm 索引要 3~5 分钟才对外可见，别急着重发。

验证：

```bash
npm view webxc version                                          # latest 版本
npm view webxc@1.0.19 dist.fileCount dist.unpackedSize          # 包内容
curl -I https://cdn.jsdelivr.net/npm/webxc@1.0.19/logo/postssback.svg
```

---

## 5. 自动发布的原理

`.github/workflows/autopublish.yml`，触发条件：push 到 `main`，或网页上 **Run workflow** 手动触发。步骤：

1. checkout（保留分支，供推送版本号用）+ Node 24 + 把 npm 升到最新（OIDC 要求 npm ≥ 11.5.1）
2. 读 `package.json` 的 name，查 npm 线上 latest
3. 按上一节规则算出目标版本号，直接改写 `package.json`
4. 选凭证通道并发布：
   - 仓库配了 secret `NPM_TOKEN` → 用它（需 granular token + Bypass 2FA）
   - 没配 → 用 **npm Trusted Publishing（OIDC）**，凭 GitHub 的 `id-token` 换一次性凭证，**不需要任何密钥、不会过期**
5. 发布成功后把版本号提交回 main（`GITHUB_TOKEN` 推送不会再次触发 workflow）
6. 在 run 的 Summary 输出：包名 / 旧版本 / 新版本 / 凭证通道

`concurrency: npm-publish` 保证同一时间只有一个发布任务，避免并发抢版本号。

### 推荐配置成 OIDC（一劳永逸，不用管 token）

<https://www.npmjs.com/package/webxc/settings> → **Trusted Publisher** → **GitHub Actions**：

| 字段 | 填什么 |
| --- | --- |
| Organization or user | `web-xc` |
| Repository | `imgs` |
| Workflow filename | `autopublish.yml` |
| Environment | 留空 |

保存后 GitHub 上**不需要**任何 secret 就能发布。几个容易踩的点：

- npm 不校验填写内容，**错了要到发布时才暴露**
- 新建的绑定必须在 **2 天内完成一次成功发布**，否则失效
- `package.json` 的 `repository.url` 必须指向这个仓库（当前为 `git+https://github.com/web-xc/imgs.git`）
- 只在 GitHub 托管的 runner 上有效，自建 runner 不行

---

## 6. 换 token

三处要一起换，漏一处就发不出去：

| 位置 | 怎么改 |
| --- | --- |
| npm 网站 | 生成新 token 并删除旧的 |
| 本机 `.npmrc` | `npm config set //registry.npmjs.org/:_authToken npm_新token` |
| GitHub secret | 仓库 → Settings → Secrets and variables → Actions → 更新 `NPM_TOKEN` |

用 OIDC 的话第 2、3 项都不用管。

---

## 7. 报错对照表

| 报错 | 真实原因 | 处理 |
| --- | --- | --- |
| `403 ... Two-factor authentication or granular access token with bypass 2fa enabled is required` | token 没有 bypass 2FA 权限；`npm login` 拿到的网页会话 token 也不能发布 | 换成勾了 Bypass 2FA 的 granular token |
| `404 ... 'webxc@1.0.18' is not in this registry` | **不是包不存在**，是 npm 对无权限的 PUT 故意返回 404；OIDC 没配好也会报这个 | 换有效 token，或检查 Trusted Publisher 配置 |
| `ENEEDAUTH` | 本机没登录 / 没有 `.npmrc` | `npm login` 或配置 `_authToken` |
| `EOTP` | 账号开了 2FA 且当前 token 不带 bypass | 加 `--otp=123456`，或换带 bypass 的 token |
| `403 cannot publish over the previously published versions` | 该版本号已存在，npm 不允许覆盖 | 升版本号 |
| `unable to auto-detect email address` | git 没配 user.email | `git config user.email "..."` |
| `Resource not accessible by integration` | workflow 缺 `contents: write` | 检查文件顶部 `permissions` |

---

## 8. 仓库公开 / 私有

可以改私有：`Settings → General → 页面最下方 Danger Zone → Change repository visibility → Make private`。但**不建议**：

| 影响 | 说明 |
| --- | --- |
| Actions 额度 | 公开仓库**免费不限量**；私有仓库每月 2000 分钟（Linux），单次发布约 1~2 分钟，够用但不再无限 |
| npm provenance | 只有**公开仓库 + 公开包**才生成来源证明；私有仓库拿不到 |
| 实际意义有限 | 包已发到 npm 是公开的，图片经 CDN 任何人都能下载，藏源码意义不大 |

真要私有，改完后 OIDC 发布仍然可用（Trusted Publishing 校验仓库身份，不要求公开），只是没有 provenance。

---

## 9. 包内容与 CDN

- 当前 **149 个文件 / 解包 89.9 MB**（`banner`、`cover`、`post`、`logo`、`css`、`html` 全量打包，没有 `files` 白名单）
- 想瘦身：在 `package.json` 里加 `files` 字段，例如 `["css", "html", "logo"]`。**务必确认 css 里引用的资源都在白名单内**
- `css/*.css` 里引用的是固定版本地址（如 `https://npm.elemecdn.com/webxc@1.0.18/logo/postssback.svg`），**改了资源记得同步改 css 里的版本号**，否则页面还在加载旧文件

### CDN 选择

**不要再用 `npm.elemecdn.com`** —— 饿了么的 npm 镜像 2022 年 7 月就关闭了对外访问，现在只是域名还在、返回 404。可用替代：

| 服务 | 地址格式 | 说明 |
| --- | --- | --- |
| jsDelivr | `https://cdn.jsdelivr.net/npm/webxc@1.0.19/文件路径` | 多线路（Fastly / Gcore / Cloudflare），同步快；国内部分网络被墙 |
| jsDelivr 备用线 | `https://fastly.jsdelivr.net/npm/...`、`https://gcore.jsdelivr.net/npm/...` | 主域名打不开时换这个 |
| unpkg | `https://unpkg.com/webxc@1.0.19/文件路径` | 大包会被拒，本包 86 MB 用不了 |
| npmmirror | `https://registry.npmmirror.com/webxc/1.0.19/files/文件路径` | 国内速度快，需要正确路径 |
