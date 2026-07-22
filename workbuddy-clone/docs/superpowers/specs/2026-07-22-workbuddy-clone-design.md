# WorkBuddy Clone — v1 Design (Interaction Prototype)

## Purpose

A macOS desktop client that clones WorkBuddy's core interaction model, built to learn (a) how an agentic desktop app structures its "agent execution process" and (b) the interaction design patterns around it. Colors/branding are original; interaction behavior mirrors WorkBuddy. v1 uses WorkBuddy's own light color palette (sampled from reference screenshots) as a placeholder — a custom theme pass happens after functional parity is done, not before.

Reference material: official docs (workbuddy.cn/docs), the public file/folder structure of the macOS DMG (`WorkBuddy-darwin-arm64-5.2.6...dmg` — inspected at the directory-name level only, no decompiled source), and 8 first-hand screenshots of the real app provided by the user. Screenshots are saved at `../../../../2026-07-22/research/screenshots/` (repo root `2026-07-22/research/screenshots/`) for reference during implementation.

## What WorkBuddy actually is (research findings)

- Tencent product: "全场景 AI 办公工作台" — executes multi-step office tasks autonomously (not just suggests).
- Tech stack: Electron shell built on a VS Code OSS core (confirmed via `vscode-file` custom scheme and `--user-data-dir` flag on the running process), wrapping an independently-packaged CLI agent engine ("codebuddy" CLI) that does the actual planning/execution.
- The CLI engine bundles: a sandboxed command execution layer (`sandbox-cli` + rule files), ripgrep (search), node-pty (real terminal sessions), tree-sitter (code parsing), better-sqlite3 (local storage), nunjucks (prompt templating).
- Ships a Skill system (`builtin-skills/*/SKILL.md` — structurally identical to Claude Code's skills) and an MCP-app system, plus selectable response "styles" (professional/friendly/socratic/etc. prompt templates).
- Six top-level nav sections, each its own subsystem: 新建任务 (new task/home), 助理 (assistant), 项目 (projects — multi-person, templates), 专家·技能·连接器 (experts/skills/connectors), 自动化 (automation — scheduled tasks + run history), 更多 (knowledge base/inspiration).
- Core interaction loop (confirmed via screenshots): single-column conversation view, not a 3-panel layout. The assistant's turn inline-renders a collapsible "深度思考" (thinking) block, collapsible tool-call cards (e.g. "🔍 继续处理任务过程"), and a final markdown-rendered answer. A right-side panel toggle exists in the task header but is not open by default (likely for artifacts — not reverse-engineered further, treated as out of scope for v1).
- The composer (input box) is the interaction hub: `@` mentions files, `/` invokes skills/commands, plus a model picker (Auto + named models, each with a cost multiplier and promo badges, separate "Max 模式" toggle), a workspace picker (bind task to a local folder), and a permission toggle (sandboxed by default, one-tap "允许完全访问" to escalate — directly corresponds to the CLI's sandbox layer).

## v1 Scope

Build **one core flow to production-prototype quality**: Home (new task) → Task Conversation view, including the full composer (mentions, slash commands, model picker, workspace picker, permission toggle) and the streaming/collapsible-card conversation rendering.

The other five nav destinations (助理/项目/专家·技能·连接器/自动化/更多) are **recorded, not built**: each renders a shared placeholder screen (title + icon + "即将推出" empty state) reachable from the sidebar, so the shell is navigable and the scope is visible, but no functionality behind them. Confirmed with the user — they'll be implemented in a later phase.

Explicitly out of scope for v1:
- Real LLM calls or the user's own `indus-agent-cli` integration (that CLI lives in a separate project, not yet ready; this design only prepares the seam for it — see Agent Driver below)
- Functional 助理/项目/专家·技能·连接器/自动化/更多
- Right-side artifacts/results panel, file-diff preview
- Voice input, points/growth banner, mascot illustration
- Multi-window, login/accounts, auto-update
- A custom color theme (v1 reuses WorkBuddy's own light palette)

## Architecture

**Electron main process + React renderer**, matching WorkBuddy's own stack choice (also makes interaction-detail parity easiest to achieve).

- Main process owns: window/menu management, the **Agent Runtime** (see below), and task persistence (a JSON file store — no sqlite needed at this scale; `better-sqlite3` remains an easy upgrade path if the project grows).
- Renderer (React) never touches Node directly — a `contextBridge`-exposed `agentBridge` API is the only surface, mirroring Electron security best practice (and WorkBuddy's own sandboxed-renderer model).

### Agent Runtime protocol — the key seam

A JSON event stream, discriminated by `type`:

- `task:planned` `{taskId, steps: [{id, title}]}`
- `step:started` / `step:completed` / `step:failed` `{taskId, stepId}`
- `step:thinking` `{taskId, stepId, text}` — streamed into the collapsible "深度思考" block
- `step:tool_call` `{taskId, stepId, tool, label, args}` — rendered as a collapsible tool-call card (icon + label, e.g. "🔍 继续处理任务过程")
- `message:markdown` `{taskId, text}` — streamed chunks of the final rich-text answer
- `file:changed` `{taskId, path, changeType, diff?}` — part of the protocol for forward-compatibility; **no UI consumes this in v1** (no results panel yet)
- `task:completed` / `task:failed` / `task:needs_input` `{taskId, question?}`

`AgentDriver` interface: `start(task) -> event stream`. One implementation in this project:

- **`ScriptedDriver` (v1, the only driver built here)**: picks a fixture from a small library of canned per-category task scripts (matching the home screen's 日常办公/代码开发/设计创意 tabs), replays its events with realistic pacing (simulated thinking/typing delay), and performs a few *real* file writes into a per-task sandbox directory so the app isn't 100% smoke and mirrors — even though there's no results panel to show them yet, this keeps the door open for one later.

- **`CliDriver` (future, not built in this project)**: would spawn an external CLI (the user's `indus-agent-cli`) as a child process and translate its stdout into the same event shape. Documented here only as the intended extension point — when it's ready, only this driver needs to be written; no renderer code changes.

### UI components (v1)

- `AppShell` — left sidebar + main content area
- `NavSidebar` — the 6 nav items (icons + labels) from the real app; only 新建任务 is functional (selected/highlighted by default), the other 5 route to `PlaceholderScreen`. Below nav: `TaskList` (recent tasks, relative timestamps, "查看更多" expand) and `SpacesTree` (static mock nested folder tree — visual only, not functional in v1). Footer: user avatar row (static).
- `HomeScreen` — wordmark + tagline, category tabs (日常办公/代码开发/设计创意 — tab-switch only changes which fixture category the composer will submit to), quick-category pills (static), `Composer`. No growth banner, no mascot.
- `Composer` (shared by `HomeScreen` and `TaskConversationView`, persistent at the bottom of the latter):
  - Textarea; typing `@` opens a file-mention popover (mock file list from the current workspace picker selection), typing `/` opens a skill/command popover (mock list)
  - `ModelPicker` dropdown: Auto (default) + a static list of named models with promo badges and cost multipliers, plus a separate "Max 模式" toggle and a "配置自定义模型" link — all UI-only in v1; `ScriptedDriver` ignores the selection (records it on the task for later)
  - `WorkspacePicker` dropdown: search (client-side filter over saved spaces) + "新建工作空间" (creates a local record) + "打开本地文件夹" (real Electron folder-picker dialog — this one is real)
  - `PermissionToggle` dropdown: explanatory copy + "允许完全访问" switch. **UI-only in v1** — regardless of toggle state, `ScriptedDriver`'s real file writes stay confined to the per-task sandbox directory; the toggle does not unlock true filesystem-wide access (explicitly out of scope for safety, noted so nobody assumes otherwise later)
  - Send button, mic icon (present, no-op — voice input out of scope)
- `TaskConversationView` — page header (title + search/share/history/panel-toggle icons — present for visual parity, only functional where trivial, e.g. nothing hooked up in v1 beyond navigation), message thread (`UserMessage`, `AssistantTurn` with avatar, "已完成 Ns" status line with a live elapsed-time counter while running, collapsible thinking block, collapsible tool-call cards, streamed markdown answer, per-section collapse chevrons), sticky `Composer`, disclaimer footer text ("内容由 AI 生成，请核实重要信息").
- `PlaceholderScreen` — single reusable "即将推出" empty-state component parameterized by title/icon, used for the 5 unbuilt nav destinations.

### Data flow

1. User submits a task in `HomeScreen`'s `Composer` → main process creates a task record `{id, title, createdAt, status, workspacePath, permissionMode, modelChoice, category}` in the JSON store → renderer navigates to `TaskConversationView` → Agent Runtime resolves a fixture matching `category` and starts `ScriptedDriver` → events stream over IPC → `TaskList` status updates live, `AssistantTurn` renders progressively as events arrive.
2. Follow-up messages typed into `TaskConversationView`'s `Composer` append to the same task; `ScriptedDriver` fixtures include a branch for at least one canned follow-up exchange.
3. Reopening a task from `TaskList` replays its **stored** event log from the JSON store (instant, no re-running the driver) rather than re-executing the fixture.

### Error handling

`step:failed` / `task:failed` → red status badge in `TaskList` + an inline error card in the `AssistantTurn` with retry (re-run the same fixture from the failed step) / dismiss actions. Events are schema-validated (zod) at the IPC boundary; unknown event shapes are logged and dropped rather than crashing the renderer.

### Testing

- Renderer: component tests (Vitest + React Testing Library) for `Composer`, `AssistantTurn`, `TaskList`, driven by canned event sequences.
- Main process: unit tests for `ScriptedDriver` sequencing/timing and the JSON task store.
- One Playwright-for-Electron smoke test: launch app → submit a new task → observe streaming reply → send a follow-up → reopen the task from `TaskList` and confirm it replays instantly.

## Open items to resolve during implementation planning

- Exact color values: to be extracted directly from the reference screenshots (not guessed here).
- Naming for the clone itself (app name/bundle id) — not yet decided; use a placeholder name during scaffolding.
