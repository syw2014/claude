# 把 Antigravity 的模型路由到 Claude Code

> 调研日期：2026-11-13 · 目标客户端：Claude Code CLI（macOS）

## 结论

可行。Claude Code 支持用 `ANTHROPIC_BASE_URL` 把请求指向任意兼容 Anthropic Messages API 的本地网关；社区已有两个成熟项目可以把 Antigravity 的 OAuth 额度转成这样的网关：

| 方案 | 特点 | 适合 |
| --- | --- | --- |
| **CLIProxyAPI**（router-for-me，约 58k★） | 维护最活跃，多协议、多账号轮询、Web/桌面 GUI，还能同时接 Codex、Claude、Kimi、Grok 等 | 想长期用、想要多账号和可视化 |
| **antigravity-claude-proxy**（badrisnarayanan，约 4k★） | 专门暴露 Antigravity 的 Claude + Gemini，安装最简单，自带 Web 控制台 | 只想快速试一下 |

两个项目的原理相同：

```
Claude Code ──/v1/messages──▶ 本地代理 ──OAuth──▶ Antigravity Cloud Code
     ▲                                                │
     └──────── Anthropic 格式响应（含 thinking）◀──────┘
```

## 先确认 Antigravity 现在有什么模型

官方模型页（2026-11 当前）：

| 模型 | Free / AI Plus | AI Pro | AI Ultra |
| --- | --- | --- | --- |
| Gemini 4 Hydrogen | ✅ | ✅ | ✅ |
| Gemini 3.8 Flash | ✅ | ✅ | ✅ |
| Claude Sonnet 4.6 (thinking) | ✅（**2026-11-18 下架**） | ✅ | ❌ |
| Claude Opus 4.6 (thinking) | ✅（**2026-11-18 下架**） | ✅ | ❌ |
| GPT-OSS-120b | ✅（**2026-11-18 下架**） | ✅ | ✅ |
| Gemini 4 Argon | ❌ | ✅ | ✅ |
| Gemini 4 Carbon | ❌ | ❌ | ✅ |
| Claude Sonnet 5.5 / Opus 5.5 (thinking) | ❌ | ✅（仅付费 Pro） | ✅ |

关键点：**免费账号的 Claude 模型 5 天后就没了**。因此在免费档，这套方案的主要价值是把 Gemini 4 Hydrogen / 3.8 Flash 接进 Claude Code，而不是继续白嫖 Claude 模型。

## 方案 A：CLIProxyAPI（推荐）

### 1. 安装

图形界面（最省事）：下载 [EasyCLIProxyAPI](https://github.com/router-for-me/EasyCLIProxyAPI/releases/latest) 的 macOS DMG，在「Version Management」里安装核心，然后在首页启动。

命令行：

```bash
brew install cliproxyapi
```

### 2. 配置文件

Homebrew 安装默认读取 `$(brew --prefix)/etc/cliproxyapi.conf`（Apple Silicon 通常是 `/opt/homebrew/etc/cliproxyapi.conf`）。最小配置：

```yaml
host: "127.0.0.1"
port: 8317

auth-dir: "~/.cli-proxy-api"

api-keys:
  - "sk-local-123"        # 自己随便设一个，Claude Code 用它做 Bearer Token
```

改完启动：

```bash
brew services start cliproxyapi
```

### 3. 登录 Antigravity

```bash
cli-proxy-api --antigravity-login
# 无浏览器/远程环境：
cli-proxy-api --antigravity-login --no-browser
```

会打开 Google OAuth；本地回调端口是 `51121`。凭据保存在 `~/.cli-proxy-api/`。想用多个账号就重复执行，CLIProxyAPI 会做轮询负载均衡。

### 4. 查当前账号可用的模型

```bash
curl -s http://127.0.0.1:8317/v1/models \
  -H "Authorization: Bearer sk-local-123" | jq -r '.data[].id'
```

模型 ID 以这个接口返回为准（会随账号等级、Antigravity 版本变化）。免费档一般能看到 `gemini-4-hydrogen-*`、`gemini-3.8-flash`，11-18 之前还有 `claude-sonnet-4-6-thinking` 之类。

### 5. 接入 Claude Code

方式一：写进 `~/.claude/settings.json`

```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "http://127.0.0.1:8317",
    "ANTHROPIC_AUTH_TOKEN": "sk-local-123",
    "ANTHROPIC_MODEL": "<从 /v1/models 选的 id>",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "<id>",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "<id>",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "<id>",
    "CLAUDE_CODE_ENABLE_GATEWAY_MODEL_DISCOVERY": "1",
    "API_TIMEOUT_MS": "600000"
  }
}
```

方式二（更推荐）：单独开一个命令，不污染日常 Claude Code 的配置

```bash
# 写入 ~/.zshrc
alias claude-ag='CLAUDE_CONFIG_DIR="$HOME/.claude-antigravity" \
  ANTHROPIC_BASE_URL="http://127.0.0.1:8317" \
  ANTHROPIC_AUTH_TOKEN="sk-local-123" \
  ANTHROPIC_MODEL="<id>" \
  ANTHROPIC_DEFAULT_OPUS_MODEL="<id>" \
  ANTHROPIC_DEFAULT_SONNET_MODEL="<id>" \
  ANTHROPIC_DEFAULT_HAIKU_MODEL="<id>" \
  command claude'
```

之后 `claude` 仍走官方 Anthropic，`claude-ag` 走 Antigravity。

## 方案 B：antigravity-claude-proxy（最快上手）

```bash
npx antigravity-claude-proxy@latest start
# 或
npm install -g antigravity-claude-proxy@latest
acc start
```

默认监听 `http://localhost:8080`，后台运行。然后：

1. 打开 `http://localhost:8080` → **Accounts** → **Add Account**，完成 Google OAuth；
2. 如果本机装了 Antigravity 并已登录，它也会自动读取本地会话；
3. 在 WebUI 的 **Settings → Claude CLI** 里可以直接点 **Apply to Claude CLI** 写配置。

手动配置等价于：

```json
{
  "env": {
    "ANTHROPIC_AUTH_TOKEN": "test",
    "ANTHROPIC_BASE_URL": "http://localhost:8080",
    "ANTHROPIC_MODEL": "claude-sonnet-4-6-thinking",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "claude-sonnet-4-6-thinking",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "claude-sonnet-4-6-thinking",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "claude-sonnet-4-6-thinking",
    "CLAUDE_CODE_SUBAGENT_MODEL": "claude-sonnet-4-6-thinking"
  }
}
```

用 Gemini 就把模型 ID 换成 `gemini-4-hydrogen-low` / `gemini-3.8-flash` 等，具体以 `curl http://localhost:8080/v1/models` 为准。

常用命令：`acc status`、`acc stop`、`acc ui`、`acc start --log`。

## 风险与注意事项

1. **封号风险是真实的。** antigravity-claude-proxy 的 README 明确写着：Google 已对使用该代理的账号发出 ToS 违规封禁，有用户被永久封号或影子封禁。建议只用备用 Google 账号，不要用主账号。CLIProxyAPI 走的是同一类 OAuth 凭证，风险同理。
2. **免费额度不是无限的。** Antigravity 有按模型、按时间窗的速率限制；多人共用一个号或高强度跑 Claude Code 很容易触发 429。
3. **模型清单会变。** 2026-11-18 免费档移除 Claude 4.6 系列和 GPT-OSS 就是例子。升级代理或换账号后先跑 `/v1/models`。
4. **功能兼容性有损耗。** 工具调用、流式输出、thinking 一般都能用，但 prompt caching、部分多模态能力、Claude Code 的新特性（如某些 gateway 专属行为）不保证与官方一致。遇到奇怪报错先用官方 API 对照。
5. **不要把代理暴露到公网。** `host` 保持 `127.0.0.1`，`api-keys` 设一个随机值；否则等于把 Google 账号额度公开给所有人。
6. **Claude Desktop 不能这样换模型。** 桌面端聊天窗口的后端是固定的 Anthropic 服务，官方没有自定义 base URL 的入口；能改的只有桌面端里运行的 Claude Code 组件，而它读的仍是本地 Claude Code 配置。本次按你的选择只覆盖 CLI。

## 如果不想承担封号风险

用官方 Gemini API Key 接同一个代理即可，链路完全合规（只是按量付费）：

```yaml
# CLIProxyAPI config.yaml
gemini-api-key:
  - api-key: "AIzaSy..."
```

或者用 Vertex AI。代价是要花钱，好处是稳定、不会封号、模型 ID 长期有效。

## 参考资料

- [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI)
- [CLIProxyAPI 反重力（Antigravity OAuth）文档](https://help.router-for.me/cn/configuration/provider/antigravity)
- [CLIProxyAPI Claude Code 接入文档](https://help.router-for.me/cn/agent-client/claude-code)
- [EasyCLIProxyAPI（桌面 GUI）](https://github.com/router-for-me/EasyCLIProxyAPI)
- [antigravity-claude-proxy](https://github.com/badrisnarayanan/antigravity-claude-proxy)
- [Antigravity 官方模型列表](https://antigravity.google/docs/models/)
- [AIClient2API（另一个多协议代理）](https://github.com/justlovemaki/AIClient2API)
