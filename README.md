# moyyi-harness

moyyi 原来自己写的核心，单独放在这里，作为 moyyi 窗口里的第三个 Agent（Harness）。取自 moyyi 仓库的 `e836862`，去掉了旧桌面版和旧界面，核心代码没有改。

**它按量计费**，用的是 DeepSeek、Kimi 或 Anthropic 的 API 密钥，不走会员额度。

## 现在的状态

- 核心、插件和转接程序都能用，测试用的是假模型。2026-12-29 用 `deepseek-flash` 真跑过一次：改一个错别字，请求 3 次，结果正确。审批、停止、接力等还没有用真模型试过。
- moyyi 那边的改动 2026-12-29 已合并到本地分支 `claude/standalone-moyyi`（ddc0bb8），没有推送。[connect/moyyi.patch](connect/moyyi.patch) 是合并前的底稿，以 moyyi 里的为准。

## 怎么接到 moyyi

```
moyyi 窗口  ──一行一条 JSON──►  moyyi-harness serve  ──►  核心  ──►  模型
```

moyyi 每段对话启动一个 `moyyi-harness serve`。格式写在 [src/bridge/protocol.ts](src/bridge/protocol.ts)，原因写在 [ADR 0056](docs/decisions/0056-window-bridge.md)。

- 每次改文件、运行命令，核心都会先问；由 moyyi 按你选的权限放行，或者来问你。
- 每轮最多请求 30 次模型，可以在设置里改。
- 在 moyyi 里默认关闭，只有选择它或输入 `@Harness` 才会用，会员额度用完也不会自动换成它。

## 设置

需要 Node 26。

```sh
npm install
npm run build
mkdir -p ~/.local/bin && ln -s "$PWD/dist/bridge/main.js" ~/.local/bin/moyyi-harness
```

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
