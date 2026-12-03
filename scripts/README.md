# scripts —— 发版脚本

这里放的是"本地一键发版"脚本。**不装任何依赖**，只用 git / node / npm。

## 它做了什么

```
提交本地改动 → 自动算新版本号 → 改 package.json → 提交 → 推送到 main
                                                    ↓
                        GitHub Actions 检测到推送，自动 npm publish
```

也就是说：跑完脚本就等着 npm 更新，不需要再执行 `npm publish`。

## 怎么用

### Windows（Git Bash，推荐）

```bash
bash scripts/release.sh                # patch：1.0.18 → 1.0.19
bash scripts/release.sh minor "新增封面图"
```

### Windows（PowerShell）

```powershell
.\scripts\release.ps1
.\scripts\release.ps1 minor "新增封面图"
```

如果提示"无法加载文件，因为在此系统上禁止运行脚本"，先执行一次：

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

### macOS / Linux

```bash
chmod +x scripts/release.sh
./scripts/release.sh
```

## 参数

| 参数 | 说明 |
| --- | --- |
| 第 1 个（可选） | `patch`（默认）/ `minor` / `major` |
| 第 2 个（可选） | 提交说明，不填则用 `更新资源 2026-12-03 14:30` |

## 版本号怎么定的

脚本不看你本地 package.json 的版本，而是**先查 npm 线上的 latest**，在它基础上 +1：

| 情况 | 结果 |
| --- | --- |
| 本地 1.0.18，线上 1.0.18 | 1.0.19 |
| 本地 1.0.20，线上 1.0.18（你手动改高了） | 尊重本地，1.0.20 |
| 本地 1.0.16，线上 1.0.18（本地落后，没 pull） | 1.0.19 |

这样即使换了电脑、忘记 pull，也不会因为「版本号已存在」发不出去。

## 也可以不用脚本

CI 里也做了同样的自动升版本逻辑，所以最简单的用法是：

```bash
git add -A
git commit -m "新增图片"
git push
```

推送后 Actions 会自己把版本号从 1.0.19 升到 1.0.20 并发布，然后把新版本号提交回 main（提交人是 `github-actions[bot]`）。

两种方式可以混用，脚本的好处是**本地就能看到这次发了哪个版本**，而且提交历史更干净（版本号提交和你的业务改动分开）。
