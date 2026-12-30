# moyyi-harness

moyyi 原来自己写的核心，单独放在这里，作为 moyyi 窗口里的第三个 Agent（Harness）。取自 moyyi 仓库的 `e836862`，去掉了旧桌面版和旧界面。之后核心在这里继续改，每次改动的原因记在 [docs/decisions](docs/decisions)，从 0057 开始。

**它按量计费**，用的是 DeepSeek、Kimi 或 Anthropic 的 API 密钥，不走会员额度。

## 现在的状态

- 常规回归测试用假模型。2026-12-29 用 DeepSeek Flash 真模型完成了[日常任务对照](docs/tasks/2026-12-29-window-live-comparison.md)和[恢复、审批与接力对照](docs/tasks/2026-12-29-recovery-approval-relay.md)。新版通过本地断流后续接、停止后写入、允许一次、拒绝和 Codex 往返接力。审批由脚本点击窗口按钮。修复工作目录参数后，[审批复测](docs/tasks/2026-12-29-approval-retest.md)中拒绝从 3 次请求降为 2 次，允许一次仍为 2 次。
- moyyi 那边的改动已经合并进 moyyi 仓库。[connect/moyyi.patch](connect/moyyi.patch) 是合并前的底稿，以 moyyi 里的为准。
- 版本从 0.1.0 开始，和 moyyi 分开管理。`moyyi-harness status` 里的 `protocol` 是接口版本，现在是 1；什么时候要加，见 [ADR 0069](docs/decisions/0069-separate-release.md)。

## 怎么接到 moyyi

```
moyyi 窗口  ──一行一条 JSON──►  moyyi-harness serve  ──►  核心  ──►  模型
```

moyyi 每段对话启动一个 `moyyi-harness serve`。格式写在 [src/bridge/protocol.ts](src/bridge/protocol.ts)，原因写在 [ADR 0056](docs/decisions/0056-window-bridge.md)。

- 每次改文件、运行命令，核心都会先问；由 moyyi 按你选的权限放行，或者来问你。
- 默认每次委托最多请求 30 次，可在下方的主机设置中修改。补话、自动接力交回、压缩和重试共享上限。最后一次留给回答。请求数按发送入口统计，不能用来推断账单。
- 窗口自己管理权限和工具。自定义的写入、进程、策略、外接 MCP 或内部子任务配置与窗口冲突时，启动前会拒绝。独立 CLI 仍可按原配置使用。
- 中断后，DeepSeek 和 Kimi 能略过没有工具调用的未完成正文，保留历史记录。已确认被信号停止的前台命令不会重跑。结果仍未知的写操作会阻止该会话再次以写入权限启动，可先仅查看。
- 在 moyyi 里默认关闭，只有选择它或输入 `@Harness` 才会用，会员额度用完也不会自动换成它。

## 安装

需要 macOS 或 Linux、Node 26 和 npm 11。

安装包在这个仓库的 [Releases](https://github.com/Peerframe/moyyi-harness/releases) 页。下载 `moyyi-harness-<版本>-<编号>.tgz` 和同名的 `.sha256`，在下载文件夹里运行：

```sh
shasum -a 256 -c moyyi-harness-<版本>-<编号>.tgz.sha256
npm install --global --prefix ~/.local --ignore-scripts ./moyyi-harness-<版本>-<编号>.tgz
```

第一行核对文件是否完整。第二行把 `moyyi-harness` 和终端命令 `moyyi` 装到 `~/.local/bin`，moyyi 会在那里找到它；依赖包从 npm 下载。更新时用新的安装包再运行一遍。卸载不会删除设置和对话：

```sh
npm uninstall --global --prefix ~/.local moyyi-harness
```

### 从源码安装

```sh
npm ci
npm run build
mkdir -p ~/.local/bin && ln -s "$PWD/dist/bridge/main.js" ~/.local/bin/moyyi-harness
```

以后改用安装包时，先删掉 `~/.local/bin/moyyi-harness` 这个链接。更多做法见 [docs/installation.md](docs/installation.md)。

## 设置

密钥存进钥匙串，由本人在终端里输入，不会显示出来：

```sh
security add-generic-password -a "$USER" -s moyyi-harness-deepseek -w
```

然后新建 `~/.moyyi-harness/host.mjs`：

```js
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const read = promisify(execFile);
const getApiKey = async () =>
  (await read("/usr/bin/security", ["find-generic-password", "-s", "moyyi-harness-deepseek", "-w"])).stdout.trim();

export default {
  model: { provider: "deepseek", model: "deepseek-flash" },
  deepseekReasoningEffort: "low",
  deepseek: { getApiKey },
  limits: { maxModelRequests: 10 },
};
```

`moyyi-harness status` 会说设置读不读得到，不读密钥，也不联网。对话存在 `~/.moyyi-harness/sessions`。

## 命令

```sh
npm run check                         # 类型、格式、单元测试
npm run eval:core                     # 离线检查，共 13 组，名字见 package.json
npm run verify:package                # 打包后在别处安装再试；要先提交过一次，会从 npm 下载依赖包
npm run moyyi -- --demo               # 终端里的演示，不用模型
```

怎么拼起来的见 [docs/architecture.md](docs/architecture.md)，给 Agent 的规矩见 [AGENTS.md](AGENTS.md)。

## 许可

[Apache License 2.0](LICENSE)。借用的代码见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
