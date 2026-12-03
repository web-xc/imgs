# 发布说明

`webxc` 是一个 npm 包（图床 / 静态资源），仓库 `web-xc/imgs`，推送到 `main` 后由 GitHub Actions 自动发布到 npm。

## 一句话流程

```
改文件 → npm version patch → git push --follow-tags → Actions 自动 npm publish
```

---

## 1. 换电脑后的一次性准备

```bash
git clone git@github.com:web-xc/imgs.git
cd imgs

# 必须配，否则 commit 会报 "unable to auto-detect email address"
git config user.name  "web-xc"
git config user.email "2848141597@qq.com"

node -v      # 需要 >= 20，建议 22 / 24
npm -v       # 本地发布时建议 >= 11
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

Windows 上这个配置存在 `C:\Users\<用户名>\.npmrc`。验证是否生效：

```bash
npm whoami     # 应输出 webxc
```

---

## 2. 日常发版（最常用）

```bash
# 1) 先提交你的改动（npm version 要求工作区干净）
git add -A
git commit -m "新增 xxx 图片"

# 2) 改版本号：一条命令完成「改 package.json + commit + 打 tag」
npm version patch -m "release %s"

# 3) 推送（--follow-tags 把 tag 一起推上去，才会触发 Actions）
git push --follow-tags
```

`npm version` 三种粒度：

| 命令 | 版本变化 | 什么时候用 |
| --- | --- | --- |
| `npm version patch` | 1.0.18 → 1.0.19 | 只加图片 / 改 css（绝大多数情况） |
| `npm version minor` | 1.0.18 → 1.1.0 | 新增文件结构、改变使用方式 |
| `npm version major` | 1.0.18 → 2.0.0 | 破坏性变更 |

推送后去 <https://github.com/web-xc/imgs/actions> 看运行结果，绿灯即已发布，一般 1~2 分钟。

> **重要：版本号没变 = 不会发布。**
> workflow 会先查这个版本在 npm 上是否存在，已存在就跳过（日志显示"已存在于 npm，跳过发布"，run 仍为 success）。这是故意设计的，否则每次 push 都会因为"版本重复"报错。

### 必须改版本号吗？

改了文件却没升版本号，npm 上是不会更新的 —— 因为 npm **不允许覆盖已发布版本**。所以：**只要你想让 npm 上的内容变化，就必须升版本号。**

---

## 3. 手动发布（CI 挂了 / 想立刻发）

```bash
npm version patch -m "release %s"
git push --follow-tags        # 先推 Git
npm publish                   # 再手动发 npm
```

成功的样子：

```
+ webxc@1.0.19
```

如果只看到 `Your package is being processed and may take a few minutes to become available`，也是**成功**了（PUT 返回 202 异步处理）。包有 86 MB，npm 索引要 3~5 分钟才对外可见，别急着重发。

验证：

```bash
npm view webxc version                                          # 看 latest 版本
npm view webxc@1.0.19 dist.fileCount dist.unpackedSize          # 看包内容
curl -I https://cdn.jsdelivr.net/npm/webxc@1.0.19/logo/postssback.svg
```

---

## 4. 自动发布的原理

`.github/workflows/autopublish.yml`：

1. 触发条件：push 到 `main`，或网页上手动 **Run workflow**
2. 读 `package.json` 的 name / version
3. 查 npm 上该版本是否已存在 → 存在就跳过
4. 发布走两条通道之一：
   - 仓库配了 secret `NPM_TOKEN` → 用它（需 granular token + Bypass 2FA）
   - 没配 → 用 **npm Trusted Publishing（OIDC）**，凭 GitHub 的 `id-token` 换一次性凭证，**不需要任何密钥、不会过期**
5. 同一时间只允许一个发布任务（`concurrency`），避免并发抢版本号

### 推荐配置成 OIDC（一劳永逸，不用管 token）

<https://www.npmjs.com/package/webxc/settings> → **Trusted Publisher** → **GitHub Actions**：

| 字段 | 填什么 |
| --- | --- |
| Organization or user | `web-xc` |
| Repository | `imgs` |
| Workflow filename | `autopublish.yml` |
| Environment | 留空 |

保存后，GitHub 上**不需要**任何 secret 就能发布。注意 npm 配置 Trusted Publisher 一般要求账号开启 2FA（网页登录时才需要动态码，日常发布不受影响）。

---

## 5. 换 token

三处要一起换，漏一处就发不出去：

| 位置 | 怎么改 |
| --- | --- |
| npm 网站 | 生成新 token 并删除旧的 |
| 本机 `.npmrc` | `npm config set //registry.npmjs.org/:_authToken npm_新token` |
| GitHub secret | 仓库 → Settings → Secrets and variables → Actions → 更新 `NPM_TOKEN` |

用 OIDC 的话第 2、3 项都不用管。

---

## 6. 报错对照表

| 报错 | 真实原因 | 处理 |
| --- | --- | --- |
| `403 ... Two-factor authentication or granular access token with bypass 2fa enabled is required` | token 没有 bypass 2FA 权限；`npm login` 拿到的网页会话 token 也不能发布 | 换成勾了 Bypass 2FA 的 granular token |
| `404 ... 'webxc@1.0.18' is not in this registry` | **不是包不存在**，是 npm 对无权限的 PUT 故意返回 404 | token 无效/无发布权，换 token 或配 OIDC |
| `ENEEDAUTH` | 本机没登录 / 没有 `.npmrc` | `npm login` 或配置 `_authToken` |
| `EOTP` | 账号开了 2FA 且当前 token 不带 bypass | 加 `--otp=123456`，或换带 bypass 的 token |
| `403 cannot publish over the previously published versions` | 该版本号已存在，npm 不允许覆盖 | 升版本号 |
| `unable to auto-detect email address` | git 没配 user.email | `git config user.email "..."` |
| Actions 成功但 npm 没更新 | 版本号没变，被查重跳过了 | 升版本号再推 |

---

## 7. 包内容说明

- 当前 **149 个文件 / 解包 89.9 MB**（`banner`、`cover`、`post`、`logo`、`css`、`html` 全量打包，没有 `files` 白名单）
- 想瘦身：在 `package.json` 里加 `files` 字段，例如 `["css", "html", "logo"]`。**务必确认 css 里引用的资源都在白名单内**，否则 CDN 上会 404
- `css/*.css` 里引用的图片/字体是 `https://npm.elemecdn.com/webxc@版本/...` 这种固定版本地址，所以**改了资源文件后记得同步把 css 里的版本号也改掉**，否则页面还是加载旧版本的文件

CDN 取不到时可以先试 jsdelivr：

```
https://cdn.jsdelivr.net/npm/webxc@1.0.19/logo/postssback.svg
```
