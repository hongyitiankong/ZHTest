# GitHub Actions 连接本机工作台

## 用途

GitHub 托管 Runner 无法访问开发机的 `127.0.0.1:4318`。ZHTest 仓库新增了仅手动触发的「Web Test Agent local approved regression」工作流，可由同一台机器上的自托管 Runner 访问本机工作台，不必把工作台暴露到公网。

## 配置

1. 确认 Web Test Agent 以服务方式运行，`http://127.0.0.1:4318/` 可访问。
2. 在 GitHub 的 `hongyitiankong/ZHTest` 仓库进入 **Settings → Actions → Runners → New self-hosted runner**，选择这台 Mac 的系统和架构，按页面步骤下载并注册 Runner。添加自定义标签 `wta-runner`，并安装为服务，保证机器启动后可运行。
3. 在 **Settings → Secrets and variables → Actions → Variables** 新建 `WTA_BASE_URL=http://127.0.0.1:4318`。
4. 在 **Secrets** 添加 `WTA_USERNAME` 和 `WTA_TOKEN`。建议创建专用工作台账号，只授权目标项目的 `operator` 权限；不要使用管理员账号或复用登录口令。
5. 在 Actions 中手动运行「Web Test Agent local approved regression」，填写已经评审完成的任务 ID。工作流只会执行已采纳用例；未完成评审、没有采纳用例、存在运行批次时会拒绝启动。

## 安全与限制

- 该工作流只响应手动触发，不在外部贡献者的 Pull Request 中运行。
- 自托管 Runner 能在本机执行 GitHub 工作流代码。GitHub 官方不建议在公开仓库使用持久 Runner；ZHTest 当前是公开仓库。手动触发降低了外部 PR 直接执行的机会，但不消除工作流代码被改动后访问 Runner 的风险。优先考虑将工作台部署到受保护的 HTTPS 地址并使用 GitHub 托管 Runner；如果继续走本机 Runner，应先限制仓库写入者和工作流变更权限，并使用专用低权限系统账号。
- Runner 停止或 Mac 休眠时，任务不会启动；执行中的工作台服务仍会按本机队列和中断恢复规则处理。
- 仓库变量 `WTA_BASE_URL` 和 Secrets `WTA_USERNAME` / `WTA_TOKEN` 已配置；工作流仍在草稿 PR 中，且尚未注册带 `wta-runner` 标签的 Runner。合并工作流并注册 Runner 后，才能验证真实 GitHub 触发。
