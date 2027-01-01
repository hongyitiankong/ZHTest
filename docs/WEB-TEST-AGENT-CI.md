# Web Test Agent 回归接入

本仓库的 GitHub Actions 在 `main` / `master` 分支相关代码变更后，调用 Web Test Agent 中已完成逐条评审的任务。CI 只执行已采纳用例，不会跳过人工评审，也不会自动判定失败或发送测试报告。

## 配置 GitHub Actions

在仓库 **Settings → Secrets and variables → Actions** 设置：

| 类型 | 名称 | 内容 |
|---|---|---|
| Variable | `WTA_BASE_URL` | Web Test Agent 的 HTTPS 工作台地址 |
| Variable | `WTA_TASK_ID` | 已评审任务的 UUID |
| Secret | `WTA_USERNAME` | 有该项目执行权限的工作台账号 |
| Secret | `WTA_TOKEN` | 该账号的工作台令牌 |

本机调试可以将 `WTA_BASE_URL` 设为 `http://127.0.0.1:4318`；GitHub 托管 Runner 不能访问开发机的回环地址，因此远程工作流必须使用可访问的 HTTPS 地址。

## 运行方式

- `main` / `master` 分支上 `query.mjs`、`perf.py`、测试脚本或工作流变更会触发回归。
- 也可以在 **Actions → Web Test Agent approved regression → Run workflow** 手动运行，并可填写不同的任务 UUID。
- 执行记录会保留 GitHub 仓库、commit SHA 和 Actions 运行链接，可从 Web Test Agent 的测试结果页追溯。
- CI 遇到失败或阻塞用例会以失败状态结束；完整截图、人工判定和报告发送仍在 Web Test Agent 中处理。

## 任务准备

任务必须已逐条完成评审，至少有一条已采纳用例；测试目标应指向 CI 运行时可访问的环境。工作台账号只需有对应项目的执行权限。密钥应放在 GitHub Secrets，不要写进仓库文件。
