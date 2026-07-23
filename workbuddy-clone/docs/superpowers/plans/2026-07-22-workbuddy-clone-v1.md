# WorkBuddy Clone v1 (Interaction Prototype) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a macOS Electron+React app that clones WorkBuddy's Home→Task-Conversation interaction flow (composer with @/slash triggers, model/workspace/permission pickers, streaming collapsible-card conversation view), backed by a scripted (non-LLM) agent driver behind a swappable protocol boundary.

**Architecture:** Electron main process owns an `AgentRuntime` (protocol boundary + JSON task persistence + a `ScriptedDriver` that replays fixture-based event timelines and performs real sandboxed file writes); a `contextBridge`-exposed `agentBridge` is the only channel the React renderer uses to talk to it. Renderer is a single-page React app with a left nav shell and two real screens (Home, Task Conversation) plus a shared placeholder screen for the five unbuilt nav destinations.

**Tech Stack:** Electron + electron-vite, React 18 + TypeScript (strict), Zustand (renderer state), Zod (event schema validation), react-markdown (answer rendering), Vitest + @testing-library/react (unit/component tests), Playwright (`@playwright/test` Electron support) for one e2e smoke test.

## Global Constraints

- `npm run typecheck` (added in Task 1) must pass with zero errors after every task's changes, in addition to that task's own tests — `vite`/`electron-vite build` does not type-check by default, so a build succeeding is not evidence types are correct.
- Spec: `../specs/2026-07-22-workbuddy-clone-design.md` — this plan implements that spec's "v1 Scope" section only. Do not build 助理/项目/专家·技能·连接器/自动化/更多 beyond a shared placeholder screen.
- `ScriptedDriver`'s real file writes are always confined to `app.getPath('userData')/workspace/<taskId>/` — the `PermissionToggle`'s "允许完全访问" switch is UI-only in v1 and must never widen this (spec, "PermissionToggle" bullet).
- No real LLM calls, no `CliDriver`, no results/artifacts panel, no voice input, no login, no auto-update (spec, "Explicitly out of scope").
- App name/bundle id placeholder: package name `buddy-clone`, product name `BuddyClone`, bundle id `com.example.buddyclone` — spec left this open; rename later is a global find-replace across `package.json` and `electron-builder` config (not yet added in v1, no packaging step in this plan).
- Color values: extracted from `../../../../2026-07-22/research/screenshots/*.png` during Task 21, not invented earlier.
- Any manual `npm run dev` verification must run as `env -u ELECTRON_RUN_AS_NODE npm run dev` — this environment has `ELECTRON_RUN_AS_NODE=1` set ambiently (inherited from Cursor's own process tree, since Cursor is itself Electron), which forces any spawned Electron binary into plain-Node mode and crashes on `electron.app.whenReady()` with "Cannot read properties of undefined." This is separate from the known Electron-binary-extraction flake (also documented in the ledger) — check both if `npm run dev` misbehaves.

## Progress

- **Branch:** `feature/workbuddy-clone-v1` (created from `main`, no PR yet).
- **Task 1: done** (commits `a050673`, `c409b55`, plan-doc fix `5d6c04f`) — scaffold builds, `npm run typecheck` and `npm run build` both clean. **Not yet through the task-reviewer gate** (spec-compliance + code-quality review from `task-reviewer-prompt.md` hasn't run against it yet — do that before treating Task 1 as fully closed).
- **Tasks 2-22: not started.** Each task's checkboxes below are the source of truth for what's actually been done — check them as you go.
- This plan is self-contained: any Claude Code session (this one, a different machine, Cursor's Claude Code plugin, etc.) can pick up from here as long as it's working in this same git repo/branch. The one thing that does NOT travel with the repo is `.superpowers/sdd/` (task briefs, reports, review packages, the SDD progress ledger) — it's gitignored scratch, local to whichever checkout produced it. None of it is required to continue; this plan file + `git log` on this branch are enough.

---

## File Structure

```
workbuddy-clone/
  package.json
  tsconfig.json
  electron.vite.config.ts
  vitest.main.config.ts
  vitest.renderer.config.ts
  playwright.config.ts
  src/
    main/
      index.ts                    # app bootstrap, BrowserWindow, wires everything
      taskStore.ts                 # JSON file persistence
      sandbox.ts                   # per-task sandbox dir helpers
      agentRuntime.ts               # protocol boundary, pub/sub
      ipc.ts                       # ipcMain.handle registrations
      drivers/
        types.ts                   # Task, AgentEvent, AgentDriver, zod schema
        scriptedDriver.ts
        fixtures/
          daily-office.json
          code-dev.json
          design-creative.json
    preload/
      index.ts                     # contextBridge agentBridge
    renderer/
      main.tsx
      App.tsx
      store/
        tasksStore.ts               # zustand store
      components/
        NavSidebar.tsx
        PlaceholderScreen.tsx
        TaskListSidebar.tsx
        SpacesTree.tsx
        HomeScreen.tsx
        TriggerPopover.tsx
        ModelPicker.tsx
        WorkspacePicker.tsx
        PermissionToggle.tsx
        Composer.tsx
        UserMessage.tsx
        ThinkingBlock.tsx
        ToolCallCard.tsx
        AssistantTurn.tsx
        TaskConversationView.tsx
      theme.css
  tests/
    main/
      taskStore.test.ts
      sandbox.test.ts
      scriptedDriver.test.ts
      agentRuntime.test.ts
      ipc.test.ts
    renderer/
      tasksStore.test.tsx
      TriggerPopover.test.tsx
      ModelPicker.test.tsx
      WorkspacePicker.test.tsx
      PermissionToggle.test.tsx
      Composer.test.tsx
      NavSidebar.test.tsx
      TaskListSidebar.test.tsx
      AssistantTurn.test.tsx
      TaskConversationView.test.tsx
      App.test.tsx
    e2e/
      smoke.spec.ts
```

---

### Task 1: Project scaffold

**Files:**
- Create: `workbuddy-clone/package.json`
- Create: `workbuddy-clone/tsconfig.json` (covers `src`, `tests`, and root-level `*.config.ts` files — no separate `tsconfig.node.json`/project-reference split; a single project is enough at this scale, see Task 1 review note)
- Create: `workbuddy-clone/electron.vite.config.ts`
- Create: `workbuddy-clone/vitest.main.config.ts`, `workbuddy-clone/vitest.renderer.config.ts`
- Create: `workbuddy-clone/src/main/index.ts` (minimal window boot, no features yet)
- Create: `workbuddy-clone/src/preload/index.ts` (empty contextBridge placeholder)
- Create: `workbuddy-clone/src/renderer/main.tsx`, `workbuddy-clone/src/renderer/App.tsx` (renders `<div>BuddyClone</div>`)
- Create: `workbuddy-clone/src/renderer/index.html`

**Interfaces:**
- Produces: a running `npm run dev` Electron window; `npm run test:main` and `npm run test:renderer` scripts; nothing else yet — all later tasks build inside this scaffold.

- [x] **Step 1: Initialize package.json**

```json
{
  "name": "buddy-clone",
  "productName": "BuddyClone",
  "version": "0.1.0",
  "private": true,
  "main": "./out/main/index.js",
  "scripts": {
    "postinstall": "find node_modules/electron/dist/Electron.app -exec xattr -d com.apple.quarantine {} \\; 2>/dev/null; true",
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "typecheck": "tsc --noEmit",
    "test:main": "vitest run --config vitest.main.config.ts",
    "test:renderer": "vitest run --config vitest.renderer.config.ts",
    "test": "npm run test:main && npm run test:renderer",
    "e2e": "playwright test"
  },
  "devDependencies": {
    "electron": "^31.0.0",
    "electron-vite": "^2.3.0",
    "vite": "^5.4.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.5.0",
    "@types/node": "^20.14.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "vitest": "^2.0.0",
    "jsdom": "^24.1.0",
    "@testing-library/react": "^16.0.0",
    "@testing-library/jest-dom": "^6.4.0",
    "@testing-library/user-event": "^14.5.0",
    "@playwright/test": "^1.46.0",
    "zod": "^3.23.0",
    "zustand": "^4.5.0",
    "react-markdown": "^9.0.0"
  },
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0"
  }
}
```

- [x] **Step 2: Add tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "jsx": "react-jsx",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "types": ["vitest/globals", "node"]
  },
  "include": ["src", "tests", "*.config.ts"]
}
```

- [x] **Step 3: Add electron.vite.config.ts**

**Amended after Task 22's e2e test found a real bug the rest of the plan never caught:**
`ScriptedDriver` (Task 5) reads fixture JSON via `fs.readFileSync` at runtime, not a static
import — so Vite's bundler never sees them as build inputs and never copies them into
`out/main/`. Every real task submission in the actual built app threw `ENOENT` and silently
failed; no unit test caught this because they all point `fixturesDir` at the source tree
directly. A `postbuild` npm script doesn't fix it either — verified empirically that
`electron-vite build` empties `out/main/` on every build, dev-mode rebuilds included, so a
one-off copy doesn't survive. The fix is a `closeBundle` plugin hook, which fires after every
build (dev rebuild or production):

```ts
import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'

function copyFixturesPlugin() {
  return {
    name: 'copy-fixtures',
    closeBundle() {
      const srcDir = path.resolve(__dirname, 'src/main/drivers/fixtures')
      const outDir = path.resolve(__dirname, 'out/main/drivers/fixtures')
      fs.mkdirSync(outDir, { recursive: true })
      for (const file of fs.readdirSync(srcDir)) {
        fs.copyFileSync(path.join(srcDir, file), path.join(outDir, file))
      }
    }
  }
}

export default defineConfig({
  main: { build: { outDir: 'out/main' }, plugins: [copyFixturesPlugin()] },
  preload: { build: { outDir: 'out/preload' } },
  renderer: {
    root: 'src/renderer',
    build: { outDir: 'out/renderer' },
    plugins: [react()]
  }
})
```

- [x] **Step 4: Add dual Vitest configs**

`vitest.main.config.ts`:
```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { environment: 'node', include: ['tests/main/**/*.test.ts'] }
})
```

`vitest.renderer.config.ts`:
```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/renderer/setup.ts'],
    include: ['tests/renderer/**/*.test.tsx']
  }
})
```

- [x] **Step 5: Add renderer test setup**

`tests/renderer/setup.ts`:
```ts
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
})
```

**Fixed during Task 11's implementation and backported here:** without explicit `afterEach(cleanup)`, React Testing Library's DOM cleanup between tests never runs — this project's `vitest.renderer.config.ts` doesn't set `test.globals: true`, which is what RTL's own auto-registration otherwise relies on. Without it, any two tests in the same file that render overlapping content (e.g. two tests each opening the same dropdown) can find each other's leftover DOM nodes and throw ambiguous "multiple elements found" errors. Tasks 1-10's renderer tests happened not to hit this (each test's content was distinct enough, or only one test per file rendered the relevant markup); Task 11 was the first to collide with it.

- [x] **Step 6: Minimal main process boot**

`src/main/index.ts`:
```ts
import { app, BrowserWindow } from 'electron'
import path from 'node:path'

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 808,
    webPreferences: { preload: path.join(__dirname, '../preload/index.js') }
  })
  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(createWindow)
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
```

- [x] **Step 7: Empty preload**

`src/preload/index.ts`:
```ts
// agentBridge populated in Task 8
export {}
```

- [x] **Step 8: Minimal renderer**

`src/renderer/index.html`:
```html
<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>BuddyClone</title></head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

`src/renderer/main.tsx`:
```tsx
import { createRoot } from 'react-dom/client'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)
```

`src/renderer/App.tsx`:
```tsx
export function App() {
  return <div>BuddyClone</div>
}
```

- [x] **Step 9: Install and verify boot** — done, plus fixed a plan bug found here: `tsconfig.json`'s `moduleResolution` must be lowercase `"bundler"`, and `@types/node`/`@types/react`/`@types/react-dom` were missing from devDependencies (both now corrected in this plan and in the committed code, see commits `c409b55`/`5d6c04f`).

Run: `npm install && npm run typecheck && npm run dev`
Expected: `typecheck` reports zero errors; the Electron window opens titled "BuddyClone" showing the text "BuddyClone", no console errors in the DevTools console.

- [x] **Step 10: Commit**

```bash
git add package.json tsconfig.json electron.vite.config.ts vitest.main.config.ts vitest.renderer.config.ts src tests
git commit -m "chore: scaffold electron-vite + react + vitest project"
```

**Done — commits `a050673` (scaffold) + `c409b55` (tsconfig/@types fix). `npm run typecheck` and `npm run build` both clean. Not yet through the task-reviewer gate — see progress note below.**

---

### Task 2: Shared types and event schema

**Files:**
- Create: `src/main/drivers/types.ts`
- Test: `tests/main/types.test.ts`

**Interfaces:**
- Produces: `TaskCategory`, `Task`, `AgentEvent`, `AgentEventSchema` (zod), `AgentDriver` interface — used by every subsequent main-process task.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/types.test.ts
import { describe, it, expect } from 'vitest'
import { AgentEventSchema } from '../../src/main/drivers/types'

describe('AgentEventSchema', () => {
  it('accepts a valid step:thinking event', () => {
    const event = { type: 'step:thinking', taskId: 't1', stepId: 's1', text: 'hi' }
    expect(AgentEventSchema.parse(event)).toEqual(event)
  })

  it('rejects an event with an unknown type', () => {
    const event = { type: 'bogus', taskId: 't1' }
    expect(() => AgentEventSchema.parse(event)).toThrow()
  })

  it('rejects step:tool_call missing required fields', () => {
    const event = { type: 'step:tool_call', taskId: 't1', stepId: 's1' }
    expect(() => AgentEventSchema.parse(event)).toThrow()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:main -- tests/main/types.test.ts`
Expected: FAIL — `src/main/drivers/types.ts` does not exist.

- [ ] **Step 3: Implement types and schema**

```ts
// src/main/drivers/types.ts
import { z } from 'zod'

export type TaskCategory = 'daily-office' | 'code-dev' | 'design-creative'

export interface Task {
  id: string
  title: string
  category: TaskCategory
  createdAt: string
  status: 'running' | 'completed' | 'failed' | 'needs_input'
  workspacePath: string
  permissionMode: 'sandboxed' | 'full_access'
  modelChoice: string
}

const base = { taskId: z.string() }

export const AgentEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('task:planned'), ...base, steps: z.array(z.object({ id: z.string(), title: z.string() })) }),
  z.object({ type: z.literal('step:started'), ...base, stepId: z.string() }),
  z.object({ type: z.literal('step:thinking'), ...base, stepId: z.string(), text: z.string() }),
  z.object({
    type: z.literal('step:tool_call'),
    ...base,
    stepId: z.string(),
    tool: z.string(),
    label: z.string(),
    args: z.record(z.unknown())
  }),
  z.object({ type: z.literal('message:markdown'), ...base, text: z.string() }),
  z.object({
    type: z.literal('file:changed'),
    ...base,
    path: z.string(),
    changeType: z.enum(['created', 'modified', 'deleted']),
    diff: z.string().optional()
  }),
  z.object({ type: z.literal('step:completed'), ...base, stepId: z.string() }),
  z.object({ type: z.literal('step:failed'), ...base, stepId: z.string(), error: z.string() }),
  z.object({ type: z.literal('task:completed'), ...base }),
  z.object({ type: z.literal('task:failed'), ...base, error: z.string() }),
  z.object({ type: z.literal('task:needs_input'), ...base, question: z.string() })
])

export type AgentEvent = z.infer<typeof AgentEventSchema>

export interface AgentDriver {
  start(task: Task, onEvent: (event: AgentEvent) => void): void
  stop(taskId: string): void
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:main -- tests/main/types.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add src/main/drivers/types.ts tests/main/types.test.ts
git commit -m "feat: add shared Task/AgentEvent types and zod schema"
```

---

### Task 3: TaskStore (JSON persistence)

**Files:**
- Create: `src/main/taskStore.ts`
- Test: `tests/main/taskStore.test.ts`

**Interfaces:**
- Consumes: `Task`, `AgentEvent` from `src/main/drivers/types.ts`
- Produces: `TaskRecord` (`Task & { events: AgentEvent[] }`), `TaskStore` class with `list()`, `get(id)`, `create(input)`, `appendEvent(taskId, event)`, `updateStatus(taskId, status)` — used by `AgentRuntime` (Task 7) and `ipc.ts` (Task 8).

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/taskStore.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { TaskStore } from '../../src/main/taskStore'

let dir: string
let filePath: string

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-'))
  filePath = path.join(dir, 'tasks.json')
})

afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

describe('TaskStore', () => {
  it('starts empty when no file exists', () => {
    const store = new TaskStore(filePath)
    expect(store.list()).toEqual([])
  })

  it('creates a task with defaults and persists it', () => {
    const store = new TaskStore(filePath)
    const record = store.create({
      title: '总结文档',
      category: 'daily-office',
      workspacePath: '/tmp/ws',
      permissionMode: 'sandboxed',
      modelChoice: 'Auto'
    })
    expect(record.status).toBe('running')
    expect(record.events).toEqual([])
    expect(store.get(record.id)).toEqual(record)

    const reloaded = new TaskStore(filePath)
    expect(reloaded.get(record.id)?.title).toBe('总结文档')
  })

  it('appends events and updates status', () => {
    const store = new TaskStore(filePath)
    const record = store.create({
      title: 't', category: 'code-dev', workspacePath: '/tmp/ws',
      permissionMode: 'sandboxed', modelChoice: 'Auto'
    })
    store.appendEvent(record.id, { type: 'task:completed', taskId: record.id })
    store.updateStatus(record.id, 'completed')
    const updated = store.get(record.id)!
    expect(updated.events).toHaveLength(1)
    expect(updated.status).toBe('completed')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:main -- tests/main/taskStore.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement TaskStore**

```ts
// src/main/taskStore.ts
import fs from 'node:fs'
import crypto from 'node:crypto'
import type { Task, AgentEvent, TaskCategory } from './drivers/types'

export interface TaskRecord extends Task {
  events: AgentEvent[]
}

export class TaskStore {
  private records: TaskRecord[]

  constructor(private filePath: string) {
    this.records = this.load()
  }

  private load(): TaskRecord[] {
    if (!fs.existsSync(this.filePath)) return []
    return JSON.parse(fs.readFileSync(this.filePath, 'utf-8'))
  }

  private save(): void {
    fs.writeFileSync(this.filePath, JSON.stringify(this.records, null, 2))
  }

  list(): TaskRecord[] {
    return this.records
  }

  get(id: string): TaskRecord | undefined {
    return this.records.find((r) => r.id === id)
  }

  create(input: {
    title: string
    category: TaskCategory
    workspacePath: string
    permissionMode: 'sandboxed' | 'full_access'
    modelChoice: string
  }): TaskRecord {
    const record: TaskRecord = {
      id: crypto.randomUUID(),
      title: input.title,
      category: input.category,
      createdAt: new Date().toISOString(),
      status: 'running',
      workspacePath: input.workspacePath,
      permissionMode: input.permissionMode,
      modelChoice: input.modelChoice,
      events: []
    }
    this.records.push(record)
    this.save()
    return record
  }

  appendEvent(taskId: string, event: AgentEvent): void {
    const record = this.get(taskId)
    if (!record) throw new Error(`Unknown task: ${taskId}`)
    record.events.push(event)
    this.save()
  }

  updateStatus(taskId: string, status: Task['status']): void {
    const record = this.get(taskId)
    if (!record) throw new Error(`Unknown task: ${taskId}`)
    record.status = status
    this.save()
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:main -- tests/main/taskStore.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add src/main/taskStore.ts tests/main/taskStore.test.ts
git commit -m "feat: add JSON-backed TaskStore"
```

---

### Task 4: Sandbox directory helper

**Files:**
- Create: `src/main/sandbox.ts`
- Test: `tests/main/sandbox.test.ts`

**Interfaces:**
- Produces: `ensureSandboxDir(root: string, taskId: string): string` — used by `ScriptedDriver` (Task 5).

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/sandbox.test.ts
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ensureSandboxDir } from '../../src/main/sandbox'

let root: string

afterEach(() => { if (root) fs.rmSync(root, { recursive: true, force: true }) })

describe('ensureSandboxDir', () => {
  it('creates a per-task directory under root and returns its path', () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-sandbox-'))
    const dir = ensureSandboxDir(root, 'task-123')
    expect(dir).toBe(path.join(root, 'task-123'))
    expect(fs.existsSync(dir)).toBe(true)
  })

  it('is idempotent when called twice for the same task', () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-sandbox-'))
    ensureSandboxDir(root, 'task-123')
    const dir = ensureSandboxDir(root, 'task-123')
    expect(fs.existsSync(dir)).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:main -- tests/main/sandbox.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```ts
// src/main/sandbox.ts
import fs from 'node:fs'
import path from 'node:path'

export function ensureSandboxDir(root: string, taskId: string): string {
  const dir = path.join(root, taskId)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:main -- tests/main/sandbox.test.ts`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/main/sandbox.ts tests/main/sandbox.test.ts
git commit -m "feat: add per-task sandbox directory helper"
```

---

### Task 5: ScriptedDriver + daily-office fixture

**Files:**
- Create: `src/main/drivers/fixtures/daily-office.json`
- Create: `src/main/drivers/scriptedDriver.ts`
- Test: `tests/main/scriptedDriver.test.ts`

**Interfaces:**
- Consumes: `AgentDriver`, `AgentEvent`, `Task` from `src/main/drivers/types.ts`; `ensureSandboxDir` from `src/main/sandbox.ts`
- Produces: `ScriptedDriver` class implementing `AgentDriver`, fixture JSON shape (documented below) — used by `AgentRuntime` (Task 7).

Fixture shape:
```ts
interface Fixture {
  category: TaskCategory
  steps: { id: string; title: string; thinking?: string; toolCall?: { tool: string; label: string; args: Record<string, unknown> }; delayMs: number }[]
  writeFile?: { relativePath: string; content: string }
  finalMarkdown: string
  followUp: { thinking?: string; finalMarkdown: string }
}
```

- [ ] **Step 1: Write the daily-office fixture**

```json
{
  "category": "daily-office",
  "steps": [
    { "id": "s1", "title": "理解任务", "thinking": "让我先弄清楚你需要什么样的总结格式。", "delayMs": 300 },
    { "id": "s2", "title": "检索资料", "toolCall": { "tool": "search_knowledge", "label": "搜索知识库内容", "args": { "query": "demo" } }, "delayMs": 400 },
    { "id": "s3", "title": "整理结果", "delayMs": 300 }
  ],
  "writeFile": { "relativePath": "output/summary.md", "content": "# 任务总结\n\n这是一份由 ScriptedDriver 生成的示例文档。\n" },
  "finalMarkdown": "## 已完成\n\n已经为你整理好总结，保存在 `output/summary.md`。",
  "followUp": { "thinking": "让我再补充一点细节。", "finalMarkdown": "补充说明：以上总结已按你的要求覆盖了核心要点。" }
}
```

- [ ] **Step 2: Write the failing test**

```ts
// tests/main/scriptedDriver.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ScriptedDriver } from '../../src/main/drivers/scriptedDriver'
import type { Task, AgentEvent } from '../../src/main/drivers/types'

let sandboxRoot: string
const fixturesDir = path.join(__dirname, '../../src/main/drivers/fixtures')

beforeEach(() => {
  vi.useFakeTimers()
  sandboxRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-driver-'))
})

afterEach(() => {
  vi.useRealTimers()
  fs.rmSync(sandboxRoot, { recursive: true, force: true })
})

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1', title: 'demo', category: 'daily-office', createdAt: new Date().toISOString(),
    status: 'running', workspacePath: '/tmp/ws', permissionMode: 'sandboxed', modelChoice: 'Auto',
    ...overrides
  }
}

describe('ScriptedDriver', () => {
  it('emits task:planned, per-step events, writes the demo file, then task:completed', async () => {
    const driver = new ScriptedDriver(fixturesDir, sandboxRoot)
    const events: AgentEvent[] = []
    driver.start(makeTask(), (e) => events.push(e))

    await vi.runAllTimersAsync()

    expect(events[0]).toMatchObject({ type: 'task:planned' })
    expect(events.some((e) => e.type === 'step:thinking')).toBe(true)
    expect(events.some((e) => e.type === 'step:tool_call' && e.tool === 'search_knowledge')).toBe(true)
    expect(events.some((e) => e.type === 'file:changed' && e.changeType === 'created')).toBe(true)
    expect(events.some((e) => e.type === 'message:markdown')).toBe(true)
    expect(events.at(-1)).toMatchObject({ type: 'task:completed' })

    const written = fs.readFileSync(path.join(sandboxRoot, 't1', 'output/summary.md'), 'utf-8')
    expect(written).toContain('任务总结')
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm run test:main -- tests/main/scriptedDriver.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 4: Implement ScriptedDriver**

```ts
// src/main/drivers/scriptedDriver.ts
import fs from 'node:fs'
import path from 'node:path'
import type { AgentDriver, AgentEvent, Task, TaskCategory } from './types'
import { ensureSandboxDir } from '../sandbox'

interface FixtureStep {
  id: string
  title: string
  thinking?: string
  toolCall?: { tool: string; label: string; args: Record<string, unknown> }
  delayMs: number
}

interface Fixture {
  category: TaskCategory
  steps: FixtureStep[]
  writeFile?: { relativePath: string; content: string }
  finalMarkdown: string
  followUp: { thinking?: string; finalMarkdown: string }
}

export class ScriptedDriver implements AgentDriver {
  private timers = new Map<string, NodeJS.Timeout[]>()

  constructor(private fixturesDir: string, private sandboxRoot: string) {}

  private loadFixture(category: TaskCategory): Fixture {
    const file = path.join(this.fixturesDir, `${category}.json`)
    return JSON.parse(fs.readFileSync(file, 'utf-8'))
  }

  start(task: Task, onEvent: (event: AgentEvent) => void): void {
    const fixture = this.loadFixture(task.category)
    const sandboxDir = ensureSandboxDir(this.sandboxRoot, task.id)
    const timers: NodeJS.Timeout[] = []
    let elapsed = 0

    onEvent({ type: 'task:planned', taskId: task.id, steps: fixture.steps.map((s) => ({ id: s.id, title: s.title })) })

    for (const step of fixture.steps) {
      elapsed += step.delayMs
      timers.push(
        setTimeout(() => {
          onEvent({ type: 'step:started', taskId: task.id, stepId: step.id })
          if (step.thinking) onEvent({ type: 'step:thinking', taskId: task.id, stepId: step.id, text: step.thinking })
          if (step.toolCall) {
            onEvent({
              type: 'step:tool_call',
              taskId: task.id,
              stepId: step.id,
              tool: step.toolCall.tool,
              label: step.toolCall.label,
              args: step.toolCall.args
            })
          }
          onEvent({ type: 'step:completed', taskId: task.id, stepId: step.id })
        }, elapsed)
      )
    }

    if (fixture.writeFile) {
      elapsed += 200
      timers.push(
        setTimeout(() => {
          const target = path.join(sandboxDir, fixture.writeFile!.relativePath)
          fs.mkdirSync(path.dirname(target), { recursive: true })
          fs.writeFileSync(target, fixture.writeFile!.content)
          onEvent({ type: 'file:changed', taskId: task.id, path: fixture.writeFile!.relativePath, changeType: 'created' })
        }, elapsed)
      )
    }

    elapsed += 200
    timers.push(
      setTimeout(() => {
        onEvent({ type: 'message:markdown', taskId: task.id, text: fixture.finalMarkdown })
        onEvent({ type: 'task:completed', taskId: task.id })
      }, elapsed)
    )

    this.timers.set(task.id, timers)
  }

  stop(taskId: string): void {
    for (const timer of this.timers.get(taskId) ?? []) clearTimeout(timer)
    this.timers.delete(taskId)
  }
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm run test:main -- tests/main/scriptedDriver.test.ts`
Expected: PASS (1 test)

- [ ] **Step 6: Commit**

```bash
git add src/main/drivers/fixtures/daily-office.json src/main/drivers/scriptedDriver.ts tests/main/scriptedDriver.test.ts
git commit -m "feat: add ScriptedDriver with daily-office fixture"
```

---

### Task 6: code-dev and design-creative fixtures

**Files:**
- Create: `src/main/drivers/fixtures/code-dev.json`
- Create: `src/main/drivers/fixtures/design-creative.json`
- Modify: `tests/main/scriptedDriver.test.ts`

**Interfaces:**
- Consumes: `ScriptedDriver` (unchanged) — this task only adds data + a test covering category resolution.

- [ ] **Step 1: Write the two fixtures**

```json
// src/main/drivers/fixtures/code-dev.json
{
  "category": "code-dev",
  "steps": [
    { "id": "s1", "title": "理解需求", "thinking": "先看看要改哪些文件。", "delayMs": 300 },
    { "id": "s2", "title": "定位代码", "toolCall": { "tool": "run_command", "label": "搜索相关代码", "args": { "cmd": "rg TODO" } }, "delayMs": 400 },
    { "id": "s3", "title": "生成补丁", "delayMs": 300 }
  ],
  "writeFile": { "relativePath": "output/patch-notes.md", "content": "# 代码变更说明\n\n示例补丁说明。\n" },
  "finalMarkdown": "## 已完成\n\n改动说明见 `output/patch-notes.md`。",
  "followUp": { "thinking": "检查一下是否有遗漏。", "finalMarkdown": "已确认没有遗漏的改动。" }
}
```

```json
// src/main/drivers/fixtures/design-creative.json
{
  "category": "design-creative",
  "steps": [
    { "id": "s1", "title": "理解风格要求", "thinking": "先明确配色和排版方向。", "delayMs": 300 },
    { "id": "s2", "title": "生成设计稿", "toolCall": { "tool": "generate_asset", "label": "生成设计草图", "args": { "style": "modern" } }, "delayMs": 500 },
    { "id": "s3", "title": "整理输出", "delayMs": 300 }
  ],
  "writeFile": { "relativePath": "output/design-brief.md", "content": "# 设计说明\n\n示例设计简报。\n" },
  "finalMarkdown": "## 已完成\n\n设计简报见 `output/design-brief.md`。",
  "followUp": { "thinking": "再调整一下细节。", "finalMarkdown": "已根据反馈微调设计细节。" }
}
```

- [ ] **Step 2: Add a test covering all three categories**

Append to `tests/main/scriptedDriver.test.ts`:
```ts
it.each(['daily-office', 'code-dev', 'design-creative'] as const)(
  'resolves the %s fixture and completes without throwing',
  async (category) => {
    const driver = new ScriptedDriver(fixturesDir, sandboxRoot)
    const events: AgentEvent[] = []
    driver.start(makeTask({ id: `t-${category}`, category }), (e) => events.push(e))
    await vi.runAllTimersAsync()
    expect(events.at(-1)).toMatchObject({ type: 'task:completed' })
  }
)
```

- [ ] **Step 3: Run test to verify it passes**

Run: `npm run test:main -- tests/main/scriptedDriver.test.ts`
Expected: PASS (4 tests total)

- [ ] **Step 4: Commit**

```bash
git add src/main/drivers/fixtures/code-dev.json src/main/drivers/fixtures/design-creative.json tests/main/scriptedDriver.test.ts
git commit -m "feat: add code-dev and design-creative fixtures"
```

---

### Task 7: AgentRuntime

**Files:**
- Create: `src/main/agentRuntime.ts`
- Test: `tests/main/agentRuntime.test.ts`

**Interfaces:**
- Consumes: `TaskStore` (Task 3), `ScriptedDriver` (Task 5), `Task`/`AgentEvent`/`TaskCategory` (Task 2)
- Produces: `AgentRuntime` class with `startTask(input): TaskRecord`, `sendFollowUp(taskId, message): void`, `subscribe(taskId, cb): () => void` — used by `ipc.ts` (Task 8).

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/agentRuntime.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { AgentRuntime } from '../../src/main/agentRuntime'
import { TaskStore } from '../../src/main/taskStore'
import type { AgentEvent } from '../../src/main/drivers/types'

let dir: string
const fixturesDir = path.join(__dirname, '../../src/main/drivers/fixtures')

beforeEach(() => {
  vi.useFakeTimers()
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-runtime-'))
})

afterEach(() => {
  vi.useRealTimers()
  fs.rmSync(dir, { recursive: true, force: true })
})

describe('AgentRuntime', () => {
  it('starts a task, streams events to subscribers, and persists them to the store', async () => {
    const store = new TaskStore(path.join(dir, 'tasks.json'))
    const runtime = new AgentRuntime(store, path.join(dir, 'workspace'), fixturesDir)

    const record = runtime.startTask({
      title: '总结文档', category: 'daily-office', workspacePath: '/tmp/ws',
      permissionMode: 'sandboxed', modelChoice: 'Auto'
    })

    const received: AgentEvent[] = []
    const unsubscribe = runtime.subscribe(record.id, (e) => received.push(e))

    await vi.runAllTimersAsync()
    unsubscribe()

    expect(received.at(-1)).toMatchObject({ type: 'task:completed' })
    expect(store.get(record.id)?.events.length).toBe(received.length)
    expect(store.get(record.id)?.status).toBe('completed')
  })

  it('appends a follow-up message and streams its scripted reply', async () => {
    const store = new TaskStore(path.join(dir, 'tasks.json'))
    const runtime = new AgentRuntime(store, path.join(dir, 'workspace'), fixturesDir)
    const record = runtime.startTask({
      title: 't', category: 'daily-office', workspacePath: '/tmp/ws',
      permissionMode: 'sandboxed', modelChoice: 'Auto'
    })
    await vi.runAllTimersAsync()

    const received: AgentEvent[] = []
    runtime.subscribe(record.id, (e) => received.push(e))
    runtime.sendFollowUp(record.id, '再补充一点')
    await vi.runAllTimersAsync()

    expect(received.some((e) => e.type === 'message:markdown' && e.text.includes('补充说明'))).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:main -- tests/main/agentRuntime.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement AgentRuntime**

```ts
// src/main/agentRuntime.ts
import fs from 'node:fs'
import path from 'node:path'
import type { TaskStore } from './taskStore'
import type { AgentEvent, TaskCategory } from './drivers/types'
import { ScriptedDriver } from './drivers/scriptedDriver'

type Listener = (event: AgentEvent) => void

export class AgentRuntime {
  private driver: ScriptedDriver
  private listeners = new Map<string, Set<Listener>>()

  constructor(private store: TaskStore, private sandboxRoot: string, private fixturesDir: string) {
    this.driver = new ScriptedDriver(fixturesDir, sandboxRoot)
  }

  private emit(taskId: string, event: AgentEvent): void {
    this.store.appendEvent(taskId, event)
    if (event.type === 'task:completed' || event.type === 'task:failed') {
      this.store.updateStatus(taskId, event.type === 'task:completed' ? 'completed' : 'failed')
    }
    if (event.type === 'task:needs_input') this.store.updateStatus(taskId, 'needs_input')
    for (const listener of this.listeners.get(taskId) ?? []) listener(event)
  }

  startTask(input: {
    title: string
    category: TaskCategory
    workspacePath: string
    permissionMode: 'sandboxed' | 'full_access'
    modelChoice: string
  }) {
    const record = this.store.create(input)
    this.driver.start(record, (event) => this.emit(record.id, event))
    return record
  }

  sendFollowUp(taskId: string, message: string): void {
    const record = this.store.get(taskId)
    if (!record) throw new Error(`Unknown task: ${taskId}`)
    const fixture = JSON.parse(
      fs.readFileSync(path.join(this.fixturesDir, `${record.category}.json`), 'utf-8')
    )
    const stepId = `followup-${record.events.length}`
    setTimeout(() => {
      if (fixture.followUp.thinking) {
        this.emit(taskId, { type: 'step:thinking', taskId, stepId, text: fixture.followUp.thinking })
      }
      this.emit(taskId, { type: 'message:markdown', taskId, text: fixture.followUp.finalMarkdown })
    }, 300)
  }

  subscribe(taskId: string, cb: Listener): () => void {
    if (!this.listeners.has(taskId)) this.listeners.set(taskId, new Set())
    this.listeners.get(taskId)!.add(cb)
    // Replay already-stored events directly to this callback (not through emit(), so this
    // never re-appends to the store or re-notifies other listeners). Necessary because
    // startTask() emits task:planned synchronously, before the caller has had a chance to
    // subscribe() — without this replay, every task's very first event would be silently
    // missed by whichever listener is added right after startTask() returns.
    const record = this.store.get(taskId)
    if (record) {
      for (const event of record.events) cb(event)
    }
    return () => this.listeners.get(taskId)?.delete(cb)
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:main -- tests/main/agentRuntime.test.ts`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/main/agentRuntime.ts tests/main/agentRuntime.test.ts
git commit -m "feat: add AgentRuntime protocol boundary"
```

---

### Task 8: IPC handlers + preload agentBridge

**Files:**
- Create: `src/main/ipc.ts`
- Modify: `src/preload/index.ts`
- Modify: `src/main/index.ts`
- Test: `tests/main/ipc.test.ts`

**Interfaces:**
- Consumes: `AgentRuntime` (Task 7), `TaskStore` (Task 3)
- Produces: `registerIpcHandlers(ipcMain, runtime, store, dialog, sender)` in `src/main/ipc.ts` (where `sender` is anything with `.send(channel, ...args)`, e.g. `BrowserWindow.webContents` — this single function both registers all handlers *and* wires per-task event forwarding, so it must only be called once); `window.agentBridge` typed as `AgentBridge` in the renderer — used by every renderer component from Task 9 onward.

`AgentBridge` type (also re-declared in renderer via a shared `src/preload/agentBridge.d.ts` — see Step 5):
```ts
interface AgentBridge {
  listTasks(): Promise<TaskRecord[]>
  createTask(input: { title: string; category: TaskCategory; workspacePath: string; permissionMode: 'sandboxed'|'full_access'; modelChoice: string }): Promise<TaskRecord>
  sendFollowUp(taskId: string, message: string): Promise<void>
  onEvent(taskId: string, cb: (e: AgentEvent) => void): () => void
  pickLocalFolder(): Promise<string | null>
}
```

- [ ] **Step 1: Write the failing test (mocking `electron`)**

```ts
// tests/main/ipc.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { registerIpcHandlers } from '../../src/main/ipc'

function makeFakeIpcMain() {
  const handlers = new Map<string, (...args: any[]) => any>()
  return {
    handle: (channel: string, fn: (...args: any[]) => any) => handlers.set(channel, fn),
    invoke: (channel: string, ...args: any[]) => handlers.get(channel)!(null, ...args)
  }
}

describe('registerIpcHandlers', () => {
  let ipcMain: ReturnType<typeof makeFakeIpcMain>
  let runtime: any
  let store: any
  let dialog: any
  let sender: { send: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    ipcMain = makeFakeIpcMain()
    store = { list: vi.fn(() => [{ id: 't1' }]) }
    runtime = { startTask: vi.fn((input) => ({ id: 't1', ...input })), sendFollowUp: vi.fn(), subscribe: vi.fn(() => () => {}) }
    dialog = { showOpenDialog: vi.fn(async () => ({ canceled: false, filePaths: ['/tmp/chosen'] })) }
    sender = { send: vi.fn() }
    registerIpcHandlers(ipcMain as any, runtime, store, dialog as any, sender)
  })

  it('wires tasks:list to store.list', async () => {
    const result = await ipcMain.invoke('tasks:list')
    expect(result).toEqual([{ id: 't1' }])
  })

  it('wires tasks:create to runtime.startTask and subscribes to forward its events to the sender', async () => {
    const input = { title: 't', category: 'daily-office', workspacePath: '/tmp', permissionMode: 'sandboxed', modelChoice: 'Auto' }
    const result = await ipcMain.invoke('tasks:create', input)
    expect(runtime.startTask).toHaveBeenCalledWith(input)
    expect(result).toMatchObject({ id: 't1' })
    expect(runtime.subscribe).toHaveBeenCalledWith('t1', expect.any(Function))

    const forwardedCb = runtime.subscribe.mock.calls[0][1]
    forwardedCb({ type: 'task:completed', taskId: 't1' })
    expect(sender.send).toHaveBeenCalledWith('event:t1', { type: 'task:completed', taskId: 't1' })
  })

  it('wires tasks:followUp to runtime.sendFollowUp', async () => {
    await ipcMain.invoke('tasks:followUp', 't1', 'hi')
    expect(runtime.sendFollowUp).toHaveBeenCalledWith('t1', 'hi')
  })

  it('wires workspace:pickFolder to dialog.showOpenDialog and returns the chosen path', async () => {
    const result = await ipcMain.invoke('workspace:pickFolder')
    expect(result).toBe('/tmp/chosen')
  })

  it('returns null when the folder dialog is canceled', async () => {
    dialog.showOpenDialog = vi.fn(async () => ({ canceled: true, filePaths: [] }))
    ipcMain = makeFakeIpcMain()
    registerIpcHandlers(ipcMain as any, runtime, store, dialog as any, sender)
    const result = await ipcMain.invoke('workspace:pickFolder')
    expect(result).toBeNull()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:main -- tests/main/ipc.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement ipc.ts**

```ts
// src/main/ipc.ts
import type { AgentRuntime } from './agentRuntime'
import type { TaskStore } from './taskStore'
import type { AgentEvent } from './drivers/types'

interface IpcMainLike {
  handle(channel: string, fn: (event: unknown, ...args: any[]) => any): void
}
interface DialogLike {
  // `properties` is optional here (not just `string[]`) because Electron's real
  // `Dialog.showOpenDialog`'s `OpenDialogOptions.properties` is optional — matching that
  // exactly is required for `npm run typecheck` to accept passing the real `dialog` object
  // (from `main/index.ts`) where this type is expected; a required field here fails typecheck
  // even though every call site in this codebase always passes it.
  showOpenDialog(opts: { properties?: string[] }): Promise<{ canceled: boolean; filePaths: string[] }>
}
interface SenderLike {
  send(channel: string, ...args: unknown[]): void
}

export function registerIpcHandlers(
  ipcMain: IpcMainLike,
  runtime: AgentRuntime,
  store: TaskStore,
  dialog: DialogLike,
  sender: SenderLike
): void {
  ipcMain.handle('tasks:list', () => store.list())

  ipcMain.handle('tasks:create', (_e, input) => {
    const record = runtime.startTask(input)
    runtime.subscribe(record.id, (event: AgentEvent) => sender.send(`event:${record.id}`, event))
    return record
  })

  ipcMain.handle('tasks:followUp', (_e, taskId: string, message: string) => {
    runtime.sendFollowUp(taskId, message)
  })

  ipcMain.handle('workspace:pickFolder', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory'] })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:main -- tests/main/ipc.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Wire preload agentBridge**

`src/preload/index.ts`:
```ts
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('agentBridge', {
  listTasks: () => ipcRenderer.invoke('tasks:list'),
  createTask: (input: unknown) => ipcRenderer.invoke('tasks:create', input),
  sendFollowUp: (taskId: string, message: string) => ipcRenderer.invoke('tasks:followUp', taskId, message),
  onEvent: (taskId: string, cb: (event: unknown) => void) => {
    const channel = `event:${taskId}`
    const listener = (_e: unknown, event: unknown) => cb(event)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  },
  pickLocalFolder: () => ipcRenderer.invoke('workspace:pickFolder')
})
```

`src/renderer/agentBridge.d.ts` (new file, ambient type for `window.agentBridge`):
```ts
import type { TaskRecord } from '../main/taskStore'
import type { AgentEvent, TaskCategory } from '../main/drivers/types'

export interface AgentBridge {
  listTasks(): Promise<TaskRecord[]>
  createTask(input: {
    title: string
    category: TaskCategory
    workspacePath: string
    permissionMode: 'sandboxed' | 'full_access'
    modelChoice: string
  }): Promise<TaskRecord>
  sendFollowUp(taskId: string, message: string): Promise<void>
  onEvent(taskId: string, cb: (event: AgentEvent) => void): () => void
  pickLocalFolder(): Promise<string | null>
}

declare global {
  interface Window {
    agentBridge: AgentBridge
  }
}
```

- [ ] **Step 6: Wire main/index.ts to forward runtime events over IPC and register handlers**

```ts
// src/main/index.ts
import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'node:path'
import { TaskStore } from './taskStore'
import { AgentRuntime } from './agentRuntime'
import { registerIpcHandlers } from './ipc'

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 808,
    webPreferences: { preload: path.join(__dirname, '../preload/index.js') }
  })

  const userData = app.getPath('userData')
  const store = new TaskStore(path.join(userData, 'tasks.json'))
  const runtime = new AgentRuntime(store, path.join(userData, 'workspace'), path.join(__dirname, 'drivers/fixtures'))
  registerIpcHandlers(ipcMain, runtime, store, dialog, win.webContents)

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(createWindow)
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
```

Note: `registerIpcHandlers` is called exactly once here. Calling `ipcMain.handle` twice for the same channel throws at runtime ("Attempted to register a second handler"), which is why event-forwarding is wired *inside* `registerIpcHandlers`'s `tasks:create` handler (via the injected `sender`) rather than as a second override in the composition root.

- [ ] **Step 7: Manual verify**

Run: `npm run dev`, open DevTools console, run `await window.agentBridge.listTasks()` — expect `[]` (empty array, no error).

- [ ] **Step 8: Commit**

```bash
git add src/main/ipc.ts src/main/index.ts src/preload/index.ts src/renderer/agentBridge.d.ts tests/main/ipc.test.ts
git commit -m "feat: wire IPC handlers and preload agentBridge"
```

---

### Task 9: Renderer tasksStore (Zustand)

**Files:**
- Create: `src/renderer/store/tasksStore.ts`
- Test: `tests/renderer/tasksStore.test.tsx`

**Interfaces:**
- Consumes: `window.agentBridge` (Task 8)
- Produces: `useTasksStore` hook with state `{ tasks: TaskRecord[]; activeTaskId: string | null; activeEvents: AgentEvent[] }` and actions `loadTasks()`, `openTask(id)`, `submitNewTask(input)`, `sendFollowUp(message)` — used by every screen component from Task 15 onward.

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/tasksStore.test.tsx
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useTasksStore } from '../../src/renderer/store/tasksStore'

beforeEach(() => {
  useTasksStore.setState({ tasks: [], activeTaskId: null, activeEvents: [] })
  ;(globalThis as any).window = { agentBridge: undefined }
})

describe('useTasksStore', () => {
  it('loadTasks populates tasks from agentBridge', async () => {
    window.agentBridge = {
      listTasks: vi.fn(async () => [{ id: 't1', title: 'x' }]),
      createTask: vi.fn(),
      sendFollowUp: vi.fn(),
      onEvent: vi.fn(() => () => {}),
      pickLocalFolder: vi.fn()
    } as any

    await useTasksStore.getState().loadTasks()
    expect(useTasksStore.getState().tasks).toEqual([{ id: 't1', title: 'x' }])
  })

  it('submitNewTask creates a task, sets it active, and subscribes to its events', async () => {
    // createTask returns a task:planned event already on record.events, mirroring the real
    // IPC round-trip: AgentRuntime.startTask() emits it synchronously, before this call even
    // resolves. Asserting it's present before capturedCb ever fires is what actually
    // distinguishes "seeded from record.events" from "seeded from []" — a mock that returns
    // events: [] can't tell those two implementations apart (found during Task 9's review).
    const seedEvent = { type: 'task:planned', taskId: 'new-1', steps: [] }
    let capturedCb: ((e: unknown) => void) | undefined
    window.agentBridge = {
      listTasks: vi.fn(async () => []),
      createTask: vi.fn(async (input) => ({ id: 'new-1', ...input, events: [seedEvent] })),
      sendFollowUp: vi.fn(),
      onEvent: vi.fn((_taskId, cb) => { capturedCb = cb; return () => {} }),
      pickLocalFolder: vi.fn()
    } as any

    await useTasksStore.getState().submitNewTask({
      title: 't', category: 'daily-office', workspacePath: '/tmp', permissionMode: 'sandboxed', modelChoice: 'Auto'
    })

    expect(useTasksStore.getState().activeTaskId).toBe('new-1')
    expect(useTasksStore.getState().activeEvents).toEqual([seedEvent])

    capturedCb?.({ type: 'message:markdown', taskId: 'new-1', text: 'hi' })
    expect(useTasksStore.getState().activeEvents).toEqual([
      seedEvent,
      { type: 'message:markdown', taskId: 'new-1', text: 'hi' }
    ])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/tasksStore.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```ts
// src/renderer/store/tasksStore.ts
import { create } from 'zustand'
import type { TaskRecord } from '../../main/taskStore'
import type { AgentEvent, TaskCategory } from '../../main/drivers/types'

interface TasksState {
  tasks: TaskRecord[]
  activeTaskId: string | null
  activeEvents: AgentEvent[]
  loadTasks(): Promise<void>
  openTask(id: string): void
  submitNewTask(input: {
    title: string
    category: TaskCategory
    workspacePath: string
    permissionMode: 'sandboxed' | 'full_access'
    modelChoice: string
  }): Promise<void>
  sendFollowUp(message: string): Promise<void>
}

// Terminal events carry a status change that must also land on the matching entry in `tasks`
// (not just `activeEvents`) — otherwise TaskConversationView's `running` check (derived from
// `task.status === 'running'`) never flips, since the renderer's `tasks` array is a snapshot
// from creation time with no other path back to the main process's TaskStore. Found by Task
// 22's e2e test: without this, every task got stuck showing "思考中..." forever after actually
// completing — no unit test exercises a live status transition end-to-end.
function statusForEvent(event: AgentEvent): TaskRecord['status'] | null {
  if (event.type === 'task:completed') return 'completed'
  if (event.type === 'task:failed') return 'failed'
  if (event.type === 'task:needs_input') return 'needs_input'
  return null
}

function applyEvent(state: TasksState, taskId: string, event: AgentEvent): Partial<TasksState> {
  const status = statusForEvent(event)
  return {
    activeEvents: [...state.activeEvents, event],
    tasks: status ? state.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)) : state.tasks
  }
}

export const useTasksStore = create<TasksState>((set, get) => ({
  tasks: [],
  activeTaskId: null,
  activeEvents: [],

  async loadTasks() {
    const tasks = await window.agentBridge.listTasks()
    set({ tasks })
  },

  openTask(id: string) {
    const record = get().tasks.find((t) => t.id === id)
    set({ activeTaskId: id, activeEvents: record?.events ?? [] })
    window.agentBridge.onEvent(id, (event) => {
      set((state) => applyEvent(state, id, event))
    })
  },

  async submitNewTask(input) {
    const record = await window.agentBridge.createTask(input)
    // Seed from record.events, not []: AgentRuntime emits task:planned synchronously inside
    // startTask(), before this createTask() invoke even resolves, so it's already present on
    // the returned record by the time we get here — discarding it here would silently drop
    // every task's first event (see Task 7's subscribe() replay fix for the mirror-image bug).
    set((state) => ({ tasks: [record, ...state.tasks], activeTaskId: record.id, activeEvents: record.events }))
    window.agentBridge.onEvent(record.id, (event) => {
      set((state) => applyEvent(state, record.id, event))
    })
  },

  async sendFollowUp(message: string) {
    const taskId = get().activeTaskId
    if (!taskId) return
    await window.agentBridge.sendFollowUp(taskId, message)
  }
}))
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/tasksStore.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/store/tasksStore.ts tests/renderer/tasksStore.test.tsx
git commit -m "feat: add renderer tasksStore (zustand)"
```

---

### Task 10: TriggerPopover (`@` mention / `/` slash command)

**Files:**
- Create: `src/renderer/components/TriggerPopover.tsx`
- Test: `tests/renderer/TriggerPopover.test.tsx`

**Interfaces:**
- Produces: `<TriggerPopover mode="mention"|"command" items={string[]} onSelect={(item: string) => void} />` — used by `Composer` (Task 14).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/TriggerPopover.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TriggerPopover } from '../../src/renderer/components/TriggerPopover'

describe('TriggerPopover', () => {
  it('renders each item and calls onSelect when clicked', async () => {
    const onSelect = vi.fn()
    render(<TriggerPopover mode="mention" items={['summary.md', 'notes.txt']} onSelect={onSelect} />)

    expect(screen.getByText('summary.md')).toBeInTheDocument()
    await userEvent.click(screen.getByText('notes.txt'))
    expect(onSelect).toHaveBeenCalledWith('notes.txt')
  })

  it('shows an empty state when there are no items', () => {
    render(<TriggerPopover mode="command" items={[]} onSelect={vi.fn()} />)
    expect(screen.getByText('没有匹配项')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/TriggerPopover.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/components/TriggerPopover.tsx
interface TriggerPopoverProps {
  mode: 'mention' | 'command'
  items: string[]
  onSelect: (item: string) => void
}

export function TriggerPopover({ mode, items, onSelect }: TriggerPopoverProps) {
  return (
    <div role="listbox" aria-label={mode === 'mention' ? '引用文件' : '调用技能与指令'} className="trigger-popover">
      {items.length === 0 ? (
        <div className="trigger-popover__empty">没有匹配项</div>
      ) : (
        items.map((item) => (
          <button key={item} type="button" className="trigger-popover__item" onClick={() => onSelect(item)}>
            {item}
          </button>
        ))
      )}
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/TriggerPopover.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/TriggerPopover.tsx tests/renderer/TriggerPopover.test.tsx
git commit -m "feat: add TriggerPopover for @ mentions and / commands"
```

---

### Task 11: ModelPicker

**Files:**
- Create: `src/renderer/components/ModelPicker.tsx`
- Test: `tests/renderer/ModelPicker.test.tsx`

**Interfaces:**
- Produces: `<ModelPicker value={string} onChange={(model: string) => void} />`, exported constant `MODEL_OPTIONS: { id: string; label: string; badge?: string; costMultiplier: number }[]` — used by `Composer` (Task 14).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/ModelPicker.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ModelPicker } from '../../src/renderer/components/ModelPicker'

describe('ModelPicker', () => {
  it('opens the dropdown, lists models with cost multipliers, and calls onChange on selection', async () => {
    const onChange = vi.fn()
    render(<ModelPicker value="Auto" onChange={onChange} />)

    await userEvent.click(screen.getByRole('button', { name: /Auto/ }))
    // GLM-5.2 and GLM-5.1 share the same 0.79x multiplier (matches the real app), so
    // scope the query to GLM-5.2's own row rather than a page-wide text match.
    const glmRow = screen.getByText('GLM-5.2').closest('button')!
    expect(within(glmRow).getByText('0.79x')).toBeInTheDocument()

    await userEvent.click(screen.getByText('GLM-5.2'))
    expect(onChange).toHaveBeenCalledWith('GLM-5.2')
  })

  it('renders the Max mode toggle', async () => {
    render(<ModelPicker value="Auto" onChange={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: /Auto/ }))
    expect(screen.getByText('Max 模式')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/ModelPicker.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/components/ModelPicker.tsx
import { useState } from 'react'

export const MODEL_OPTIONS = [
  { id: 'Auto', label: 'Auto', costMultiplier: null as number | null },
  { id: 'Hy3', label: 'Hy3', badge: '限时免费', costMultiplier: 0.0 },
  { id: 'GLM-5.2', label: 'GLM-5.2', badge: '夜间折扣', costMultiplier: 0.79 },
  { id: 'GLM-5.1', label: 'GLM-5.1', costMultiplier: 0.79 },
  { id: 'MiniMax-M3', label: 'MiniMax-M3', costMultiplier: 0.25 },
  { id: 'Kimi-K3', label: 'Kimi-K3', costMultiplier: 1.62 }
]

interface ModelPickerProps {
  value: string
  onChange: (model: string) => void
}

export function ModelPicker({ value, onChange }: ModelPickerProps) {
  const [open, setOpen] = useState(false)
  const [maxMode, setMaxMode] = useState(false)

  return (
    <div className="model-picker">
      <button type="button" onClick={() => setOpen((v) => !v)}>
        {value} ⌄
      </button>
      {open && (
        <div className="model-picker__dropdown">
          <label className="model-picker__max-mode">
            Max 模式
            <input type="checkbox" checked={maxMode} onChange={(e) => setMaxMode(e.target.checked)} />
          </label>
          {MODEL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="model-picker__option"
              onClick={() => {
                onChange(opt.id)
                setOpen(false)
              }}
            >
              <span>{opt.label}</span>
              {opt.badge && <span className="model-picker__badge">{opt.badge}</span>}
              {opt.costMultiplier !== null && <span className="model-picker__cost">{opt.costMultiplier.toFixed(2)}x</span>}
            </button>
          ))}
          <button type="button" className="model-picker__custom">配置自定义模型</button>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/ModelPicker.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/ModelPicker.tsx tests/renderer/ModelPicker.test.tsx
git commit -m "feat: add ModelPicker dropdown"
```

---

### Task 12: WorkspacePicker

**Files:**
- Create: `src/renderer/components/WorkspacePicker.tsx`
- Test: `tests/renderer/WorkspacePicker.test.tsx`

**Interfaces:**
- Consumes: `window.agentBridge.pickLocalFolder()` (Task 8)
- Produces: `<WorkspacePicker value={string|null} spaces={string[]} onChange={(path: string) => void} />` — used by `Composer` (Task 14).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/WorkspacePicker.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WorkspacePicker } from '../../src/renderer/components/WorkspacePicker'

beforeEach(() => {
  window.agentBridge = {
    listTasks: vi.fn(), createTask: vi.fn(), sendFollowUp: vi.fn(), onEvent: vi.fn(),
    pickLocalFolder: vi.fn(async () => '/Users/demo/chosen')
  } as any
})

describe('WorkspacePicker', () => {
  it('shows saved spaces and an empty state when search matches nothing', async () => {
    render(<WorkspacePicker value={null} spaces={['自动化任务-2026-07']} onChange={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: /选择工作空间/ }))
    expect(screen.getByText('自动化任务-2026-07')).toBeInTheDocument()

    await userEvent.type(screen.getByPlaceholderText('搜索工作空间'), 'zzz')
    expect(screen.getByText('未找到工作空间')).toBeInTheDocument()
  })

  it('calls onChange with the chosen folder from the native dialog', async () => {
    const onChange = vi.fn()
    render(<WorkspacePicker value={null} spaces={[]} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: /选择工作空间/ }))
    await userEvent.click(screen.getByText('打开本地文件夹'))
    expect(onChange).toHaveBeenCalledWith('/Users/demo/chosen')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/WorkspacePicker.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/components/WorkspacePicker.tsx
import { useState } from 'react'

interface WorkspacePickerProps {
  value: string | null
  spaces: string[]
  onChange: (path: string) => void
}

export function WorkspacePicker({ value, spaces, onChange }: WorkspacePickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const filtered = spaces.filter((s) => s.toLowerCase().includes(query.toLowerCase()))

  return (
    <div className="workspace-picker">
      <button type="button" onClick={() => setOpen((v) => !v)}>
        {value ?? '选择工作空间'} ⌄
      </button>
      {open && (
        <div className="workspace-picker__dropdown">
          <input
            placeholder="搜索工作空间"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {filtered.length === 0 ? (
            <div className="workspace-picker__empty">未找到工作空间</div>
          ) : (
            filtered.map((s) => (
              <button key={s} type="button" onClick={() => { onChange(s); setOpen(false) }}>
                {s}
              </button>
            ))
          )}
          <button type="button" onClick={() => onChange('__new__')}>新建工作空间</button>
          <button
            type="button"
            onClick={async () => {
              const folder = await window.agentBridge.pickLocalFolder()
              if (folder) { onChange(folder); setOpen(false) }
            }}
          >
            打开本地文件夹
          </button>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/WorkspacePicker.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/WorkspacePicker.tsx tests/renderer/WorkspacePicker.test.tsx
git commit -m "feat: add WorkspacePicker dropdown"
```

---

### Task 13: PermissionToggle

**Files:**
- Create: `src/renderer/components/PermissionToggle.tsx`
- Test: `tests/renderer/PermissionToggle.test.tsx`

**Interfaces:**
- Produces: `<PermissionToggle value={'sandboxed'|'full_access'} onChange={(mode) => void} />` — used by `Composer` (Task 14).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/PermissionToggle.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PermissionToggle } from '../../src/renderer/components/PermissionToggle'

describe('PermissionToggle', () => {
  it('shows the sandbox explanation and toggles to full_access on click', async () => {
    const onChange = vi.fn()
    render(<PermissionToggle value="sandboxed" onChange={onChange} />)

    await userEvent.click(screen.getByRole('button', { name: /默认权限/ }))
    expect(screen.getByText(/安全沙箱约束/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('switch', { name: '允许完全访问' }))
    expect(onChange).toHaveBeenCalledWith('full_access')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/PermissionToggle.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/components/PermissionToggle.tsx
import { useState } from 'react'

interface PermissionToggleProps {
  value: 'sandboxed' | 'full_access'
  onChange: (mode: 'sandboxed' | 'full_access') => void
}

export function PermissionToggle({ value, onChange }: PermissionToggleProps) {
  const [open, setOpen] = useState(false)

  return (
    <div className="permission-toggle">
      <button type="button" onClick={() => setOpen((v) => !v)}>
        {value === 'sandboxed' ? '默认权限' : '完全访问'} ⌄
      </button>
      {open && (
        <div className="permission-toggle__dropdown">
          <p>当前为默认权限，所有操作会在安全沙箱约束内进行，超出范围会请求你的允许。</p>
          <label>
            允许完全访问
            <input
              role="switch"
              aria-label="允许完全访问"
              type="checkbox"
              checked={value === 'full_access'}
              onChange={(e) => onChange(e.target.checked ? 'full_access' : 'sandboxed')}
            />
          </label>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/PermissionToggle.test.tsx`
Expected: PASS (1 test)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/PermissionToggle.tsx tests/renderer/PermissionToggle.test.tsx
git commit -m "feat: add PermissionToggle dropdown"
```

---

### Task 14: Composer

**Files:**
- Create: `src/renderer/components/Composer.tsx`
- Test: `tests/renderer/Composer.test.tsx`

**Interfaces:**
- Consumes: `TriggerPopover` (10), `ModelPicker` (11), `WorkspacePicker` (12), `PermissionToggle` (13)
- Produces: `<Composer onSubmit={(text: string) => void} spaces={string[]} disabled={boolean} />` — used by `HomeScreen` (Task 15) and `TaskConversationView` (Task 19).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/Composer.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Composer } from '../../src/renderer/components/Composer'

beforeEach(() => {
  window.agentBridge = { listTasks: vi.fn(), createTask: vi.fn(), sendFollowUp: vi.fn(), onEvent: vi.fn(), pickLocalFolder: vi.fn() } as any
})

describe('Composer', () => {
  it('shows the placeholder hint and submits typed text', async () => {
    const onSubmit = vi.fn()
    render(<Composer onSubmit={onSubmit} spaces={[]} disabled={false} />)

    const textarea = screen.getByPlaceholderText(/今天帮你做些什么/)
    await userEvent.type(textarea, '总结这份文档')
    await userEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(onSubmit).toHaveBeenCalledWith('总结这份文档')
  })

  it('opens the mention popover when typing @', async () => {
    render(<Composer onSubmit={vi.fn()} spaces={[]} disabled={false} />)
    const textarea = screen.getByPlaceholderText(/今天帮你做些什么/)
    await userEvent.type(textarea, 'look at @')
    expect(screen.getByRole('listbox', { name: '引用文件' })).toBeInTheDocument()
  })

  it('opens the command popover when typing /', async () => {
    render(<Composer onSubmit={vi.fn()} spaces={[]} disabled={false} />)
    const textarea = screen.getByPlaceholderText(/今天帮你做些什么/)
    await userEvent.type(textarea, '/')
    expect(screen.getByRole('listbox', { name: '调用技能与指令' })).toBeInTheDocument()
  })

  it('disables the send button while disabled=true', () => {
    render(<Composer onSubmit={vi.fn()} spaces={[]} disabled={true} />)
    expect(screen.getByRole('button', { name: '发送' })).toBeDisabled()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/Composer.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/components/Composer.tsx
import { useState } from 'react'
import { TriggerPopover } from './TriggerPopover'
import { ModelPicker } from './ModelPicker'
import { WorkspacePicker } from './WorkspacePicker'
import { PermissionToggle } from './PermissionToggle'

const MOCK_FILES = ['summary.md', 'notes.txt']
const MOCK_COMMANDS = ['skill-creator', 'expert-manager']

interface ComposerProps {
  onSubmit: (text: string) => void
  spaces: string[]
  disabled: boolean
}

export function Composer({ onSubmit, spaces, disabled }: ComposerProps) {
  const [text, setText] = useState('')
  const [model, setModel] = useState('Auto')
  const [workspace, setWorkspace] = useState<string | null>(null)
  const [permission, setPermission] = useState<'sandboxed' | 'full_access'>('sandboxed')

  const showMention = text.endsWith('@')
  const showCommand = text.endsWith('/')

  function submit() {
    if (!text.trim() || disabled) return
    onSubmit(text)
    setText('')
  }

  return (
    <div className="composer">
      <textarea
        placeholder="今天帮你做些什么？ @ 引用对话文件, / 调用技能与指令"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {showMention && <TriggerPopover mode="mention" items={MOCK_FILES} onSelect={(f) => setText((t) => t + f + ' ')} />}
      {showCommand && <TriggerPopover mode="command" items={MOCK_COMMANDS} onSelect={(c) => setText((t) => t + c + ' ')} />}
      <div className="composer__footer">
        <ModelPicker value={model} onChange={setModel} />
        <WorkspacePicker value={workspace} spaces={spaces} onChange={setWorkspace} />
        <PermissionToggle value={permission} onChange={setPermission} />
        <button type="button" onClick={submit} disabled={disabled}>
          发送
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/Composer.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/Composer.tsx tests/renderer/Composer.test.tsx
git commit -m "feat: add Composer with @/slash triggers and picker row"
```

---

### Task 15: HomeScreen

**Files:**
- Create: `src/renderer/components/HomeScreen.tsx`
- Test: `tests/renderer/HomeScreen.test.tsx`

**Interfaces:**
- Consumes: `Composer` (14), `useTasksStore.submitNewTask` (9)
- Produces: `<HomeScreen />` — used by `App.tsx` (Task 20).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/HomeScreen.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HomeScreen } from '../../src/renderer/components/HomeScreen'
import { useTasksStore } from '../../src/renderer/store/tasksStore'

beforeEach(() => {
  window.agentBridge = { listTasks: vi.fn(), createTask: vi.fn(async (i) => ({ id: 'new-1', ...i, events: [] })), sendFollowUp: vi.fn(), onEvent: vi.fn(() => () => {}), pickLocalFolder: vi.fn() } as any
  useTasksStore.setState({ tasks: [], activeTaskId: null, activeEvents: [] })
})

describe('HomeScreen', () => {
  it('shows the wordmark, tagline, and category tabs', () => {
    render(<HomeScreen />)
    expect(screen.getByText('WorkBuddy')).toBeInTheDocument()
    expect(screen.getByText('你的职场超能力')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '日常办公' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '代码开发' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '设计创意' })).toBeInTheDocument()
  })

  it('submitting the composer creates a task with the selected category', async () => {
    render(<HomeScreen />)
    await userEvent.click(screen.getByRole('tab', { name: '代码开发' }))
    await userEvent.type(screen.getByPlaceholderText(/今天帮你做些什么/), '改一下这个函数')
    await userEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(window.agentBridge.createTask).toHaveBeenCalledWith(
      expect.objectContaining({ title: '改一下这个函数', category: 'code-dev' })
    )
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/HomeScreen.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/components/HomeScreen.tsx
import { useState } from 'react'
import { Composer } from './Composer'
import { useTasksStore } from '../store/tasksStore'
import type { TaskCategory } from '../../main/drivers/types'

const CATEGORY_TABS: { id: TaskCategory; label: string }[] = [
  { id: 'daily-office', label: '日常办公' },
  { id: 'code-dev', label: '代码开发' },
  { id: 'design-creative', label: '设计创意' }
]

export function HomeScreen() {
  const [category, setCategory] = useState<TaskCategory>('daily-office')
  const submitNewTask = useTasksStore((s) => s.submitNewTask)

  return (
    <div className="home-screen">
      <h1>WorkBuddy</h1>
      <p>你的职场超能力</p>
      <div role="tablist">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={category === tab.id}
            onClick={() => setCategory(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <Composer
        spaces={[]}
        disabled={false}
        onSubmit={(text) =>
          submitNewTask({
            title: text,
            category,
            workspacePath: '',
            permissionMode: 'sandboxed',
            modelChoice: 'Auto'
          })
        }
      />
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/HomeScreen.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/HomeScreen.tsx tests/renderer/HomeScreen.test.tsx
git commit -m "feat: add HomeScreen with category tabs and composer"
```

---

### Task 16: NavSidebar + PlaceholderScreen

**Files:**
- Create: `src/renderer/components/NavSidebar.tsx`
- Create: `src/renderer/components/PlaceholderScreen.tsx`
- Test: `tests/renderer/NavSidebar.test.tsx`

**Interfaces:**
- Produces: `<NavSidebar active={string} onNavigate={(route: string) => void} />` (routes: `'home'|'assistant'|'projects'|'experts'|'automation'|'more'`), `<PlaceholderScreen title={string} />` — used by `App.tsx` (Task 20).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/NavSidebar.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NavSidebar } from '../../src/renderer/components/NavSidebar'
import { PlaceholderScreen } from '../../src/renderer/components/PlaceholderScreen'

describe('NavSidebar', () => {
  it('renders all six nav items and calls onNavigate with the clicked route', async () => {
    const onNavigate = vi.fn()
    render(<NavSidebar active="home" onNavigate={onNavigate} />)

    for (const label of ['新建任务', '助理', '项目', '专家·技能·连接器', '自动化', '更多']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }

    await userEvent.click(screen.getByText('自动化'))
    expect(onNavigate).toHaveBeenCalledWith('automation')
  })
})

describe('PlaceholderScreen', () => {
  it('shows the given title and a coming-soon message', () => {
    render(<PlaceholderScreen title="自动化" />)
    expect(screen.getByText('自动化')).toBeInTheDocument()
    expect(screen.getByText('即将推出')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/NavSidebar.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/components/NavSidebar.tsx
const NAV_ITEMS = [
  { route: 'home', label: '新建任务' },
  { route: 'assistant', label: '助理' },
  { route: 'projects', label: '项目' },
  { route: 'experts', label: '专家·技能·连接器' },
  { route: 'automation', label: '自动化' },
  { route: 'more', label: '更多' }
] as const

interface NavSidebarProps {
  active: string
  onNavigate: (route: string) => void
}

export function NavSidebar({ active, onNavigate }: NavSidebarProps) {
  return (
    <nav className="nav-sidebar">
      <div className="nav-sidebar__brand">WorkBuddy v5.2.6</div>
      {NAV_ITEMS.map((item) => (
        <button
          key={item.route}
          type="button"
          className={active === item.route ? 'nav-sidebar__item nav-sidebar__item--active' : 'nav-sidebar__item'}
          onClick={() => onNavigate(item.route)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  )
}
```

```tsx
// src/renderer/components/PlaceholderScreen.tsx
interface PlaceholderScreenProps {
  title: string
}

export function PlaceholderScreen({ title }: PlaceholderScreenProps) {
  return (
    <div className="placeholder-screen">
      <h1>{title}</h1>
      <p>即将推出</p>
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/NavSidebar.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/NavSidebar.tsx src/renderer/components/PlaceholderScreen.tsx tests/renderer/NavSidebar.test.tsx
git commit -m "feat: add NavSidebar and shared PlaceholderScreen"
```

---

### Task 17: TaskListSidebar + SpacesTree

**Files:**
- Create: `src/renderer/components/TaskListSidebar.tsx`
- Create: `src/renderer/components/SpacesTree.tsx`
- Test: `tests/renderer/TaskListSidebar.test.tsx`

**Interfaces:**
- Consumes: `TaskRecord` (Task 3)
- Produces: `<TaskListSidebar tasks={TaskRecord[]} onOpenTask={(id: string) => void} />`, `<SpacesTree spaces={{ name: string; children?: string[] }[]} />` — both rendered inside the sidebar area alongside `NavSidebar` from `App.tsx` (Task 20).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/TaskListSidebar.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TaskListSidebar } from '../../src/renderer/components/TaskListSidebar'
import { SpacesTree } from '../../src/renderer/components/SpacesTree'
import type { TaskRecord } from '../../src/main/taskStore'

function makeTask(overrides: Partial<TaskRecord> = {}): TaskRecord {
  return {
    id: 't1', title: 'ima知识库内容检索功能咨询', category: 'daily-office', createdAt: new Date().toISOString(),
    status: 'completed', workspacePath: '', permissionMode: 'sandboxed', modelChoice: 'Auto', events: [],
    ...overrides
  }
}

describe('TaskListSidebar', () => {
  it('lists tasks and opens one on click, showing a count header', async () => {
    const onOpenTask = vi.fn()
    render(<TaskListSidebar tasks={[makeTask(), makeTask({ id: 't2', title: '知识库问答指定问题' })]} onOpenTask={onOpenTask} />)

    expect(screen.getByText('任务 (2)')).toBeInTheDocument()
    await userEvent.click(screen.getByText('知识库问答指定问题'))
    expect(onOpenTask).toHaveBeenCalledWith('t2')
  })
})

describe('SpacesTree', () => {
  it('renders top-level spaces and their children when expanded', async () => {
    render(<SpacesTree spaces={[{ name: '项目新手指引', children: ['生成项目功能介绍'] }]} />)
    expect(screen.getByText('项目新手指引')).toBeInTheDocument()
    await userEvent.click(screen.getByText('项目新手指引'))
    expect(screen.getByText('生成项目功能介绍')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/TaskListSidebar.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/components/TaskListSidebar.tsx
import type { TaskRecord } from '../../main/taskStore'

interface TaskListSidebarProps {
  tasks: TaskRecord[]
  onOpenTask: (id: string) => void
}

export function TaskListSidebar({ tasks, onOpenTask }: TaskListSidebarProps) {
  return (
    <div className="task-list-sidebar">
      <div className="task-list-sidebar__header">任务 ({tasks.length})</div>
      {tasks.map((task) => (
        <button key={task.id} type="button" onClick={() => onOpenTask(task.id)} className="task-list-sidebar__item">
          {task.title}
        </button>
      ))}
    </div>
  )
}
```

```tsx
// src/renderer/components/SpacesTree.tsx
import { useState } from 'react'

interface Space {
  name: string
  children?: string[]
}

interface SpacesTreeProps {
  spaces: Space[]
}

export function SpacesTree({ spaces }: SpacesTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  function toggle(name: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  return (
    <div className="spaces-tree">
      <div className="spaces-tree__header">空间 ({spaces.length})</div>
      {spaces.map((space) => (
        <div key={space.name}>
          <button type="button" onClick={() => toggle(space.name)}>
            {space.name}
          </button>
          {expanded.has(space.name) &&
            space.children?.map((child) => <div key={child} className="spaces-tree__child">{child}</div>)}
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/TaskListSidebar.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/TaskListSidebar.tsx src/renderer/components/SpacesTree.tsx tests/renderer/TaskListSidebar.test.tsx
git commit -m "feat: add TaskListSidebar and static SpacesTree"
```

---

### Task 18: AssistantTurn (thinking block, tool-call card, markdown answer)

**Files:**
- Create: `src/renderer/components/ThinkingBlock.tsx`
- Create: `src/renderer/components/ToolCallCard.tsx`
- Create: `src/renderer/components/UserMessage.tsx`
- Create: `src/renderer/components/AssistantTurn.tsx`
- Test: `tests/renderer/AssistantTurn.test.tsx`

**Interfaces:**
- Consumes: `AgentEvent` (Task 2), `react-markdown`
- Produces: `<AssistantTurn events={AgentEvent[]} running={boolean} />`, `<UserMessage text={string} />` — used by `TaskConversationView` (Task 19).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/AssistantTurn.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AssistantTurn } from '../../src/renderer/components/AssistantTurn'
import { UserMessage } from '../../src/renderer/components/UserMessage'
import type { AgentEvent } from '../../src/main/drivers/types'

const events: AgentEvent[] = [
  { type: 'task:planned', taskId: 't1', steps: [{ id: 's1', title: '理解任务' }] },
  { type: 'step:thinking', taskId: 't1', stepId: 's1', text: '让我先看看需要什么。' },
  { type: 'step:tool_call', taskId: 't1', stepId: 's1', tool: 'search_knowledge', label: '搜索知识库内容', args: {} },
  { type: 'message:markdown', taskId: 't1', text: '## 已完成\n\n结果如下。' },
  { type: 'task:completed', taskId: 't1' }
]

describe('UserMessage', () => {
  it('renders the given text', () => {
    render(<UserMessage text="帮我总结一下" />)
    expect(screen.getByText('帮我总结一下')).toBeInTheDocument()
  })
})

describe('AssistantTurn', () => {
  it('renders a collapsed thinking block, a tool-call card, and the rendered markdown answer', async () => {
    render(<AssistantTurn events={events} running={false} />)

    // The markdown answer also renders an "已完成" heading (from "## 已完成" in the
    // fixture text), so the status line needs its own test id to query unambiguously.
    expect(screen.getByTestId('assistant-status')).toHaveTextContent('已完成')
    expect(screen.getByText('搜索知识库内容')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '已完成', level: 2 })).toBeInTheDocument()

    await userEvent.click(screen.getByText('深度思考'))
    expect(screen.getByText('让我先看看需要什么。')).toBeInTheDocument()
  })

  it('shows a running status while the task is in progress', () => {
    render(<AssistantTurn events={events.slice(0, 2)} running={true} />)
    expect(screen.getByTestId('assistant-status')).toHaveTextContent('思考中...')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/AssistantTurn.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement each piece**

The chevron (and, in `ToolCallCard`, the 🔍 icon) is wrapped in its own `<span>` rather than
sitting as a bare sibling text node next to the label — found necessary during Task 18's
implementation: `screen.getByText('深度思考')` (exact match, the test's actual query) only
matches an element's own direct text-node children, and a bare `深度思考 {chevron}` puts both
the label and chevron in the button's direct text nodes, breaking the exact match. Wrapping
the chevron moves it out of the button's direct text nodes and into the span's own.

```tsx
// src/renderer/components/ThinkingBlock.tsx
import { useState } from 'react'

export function ThinkingBlock({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="thinking-block">
      <button type="button" onClick={() => setOpen((v) => !v)}>
        深度思考 <span>{open ? '⌃' : '⌄'}</span>
      </button>
      {open && <p className="thinking-block__text">{text}</p>}
    </div>
  )
}
```

```tsx
// src/renderer/components/ToolCallCard.tsx
import { useState } from 'react'

interface ToolCallCardProps {
  label: string
  args: Record<string, unknown>
}

export function ToolCallCard({ label, args }: ToolCallCardProps) {
  const [open, setOpen] = useState(false)
  return (
    <div className="tool-call-card">
      <button type="button" onClick={() => setOpen((v) => !v)}>
        <span>🔍</span> {label} <span>{open ? '⌃' : '⌄'}</span>
      </button>
      {open && <pre className="tool-call-card__args">{JSON.stringify(args, null, 2)}</pre>}
    </div>
  )
}
```

```tsx
// src/renderer/components/UserMessage.tsx
export function UserMessage({ text }: { text: string }) {
  return <div className="user-message">{text}</div>
}
```

```tsx
// src/renderer/components/AssistantTurn.tsx
import ReactMarkdown from 'react-markdown'
import { ThinkingBlock } from './ThinkingBlock'
import { ToolCallCard } from './ToolCallCard'
import type { AgentEvent } from '../../main/drivers/types'

interface AssistantTurnProps {
  events: AgentEvent[]
  running: boolean
}

export function AssistantTurn({ events, running }: AssistantTurnProps) {
  const thinking = events.filter((e) => e.type === 'step:thinking') as Extract<AgentEvent, { type: 'step:thinking' }>[]
  const toolCalls = events.filter((e) => e.type === 'step:tool_call') as Extract<AgentEvent, { type: 'step:tool_call' }>[]
  const markdown = events.filter((e) => e.type === 'message:markdown') as Extract<AgentEvent, { type: 'message:markdown' }>[]

  return (
    <div className="assistant-turn">
      <div className="assistant-turn__avatar">WorkBuddy</div>
      <div className="assistant-turn__status" data-testid="assistant-status">{running ? '思考中...' : '已完成'}</div>
      {thinking.map((t, i) => <ThinkingBlock key={i} text={t.text} />)}
      {toolCalls.map((t, i) => <ToolCallCard key={i} label={t.label} args={t.args} />)}
      {markdown.map((m, i) => (
        <ReactMarkdown key={i}>{m.text}</ReactMarkdown>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/AssistantTurn.test.tsx`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/ThinkingBlock.tsx src/renderer/components/ToolCallCard.tsx src/renderer/components/UserMessage.tsx src/renderer/components/AssistantTurn.tsx tests/renderer/AssistantTurn.test.tsx
git commit -m "feat: add AssistantTurn with collapsible thinking/tool-call cards"
```

---

### Task 19: TaskConversationView

**Files:**
- Create: `src/renderer/components/TaskConversationView.tsx`
- Test: `tests/renderer/TaskConversationView.test.tsx`

**Interfaces:**
- Consumes: `AssistantTurn`/`UserMessage` (18), `Composer` (14), `useTasksStore` (9)
- Produces: `<TaskConversationView />` (reads active task/events from `useTasksStore`) — used by `App.tsx` (Task 20).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/TaskConversationView.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TaskConversationView } from '../../src/renderer/components/TaskConversationView'
import { useTasksStore } from '../../src/renderer/store/tasksStore'

beforeEach(() => {
  window.agentBridge = { listTasks: vi.fn(), createTask: vi.fn(), sendFollowUp: vi.fn(), onEvent: vi.fn(() => () => {}), pickLocalFolder: vi.fn() } as any
  useTasksStore.setState({
    tasks: [{ id: 't1', title: '总结文档', category: 'daily-office', createdAt: '', status: 'completed', workspacePath: '', permissionMode: 'sandboxed', modelChoice: 'Auto', events: [] }],
    activeTaskId: 't1',
    activeEvents: [
      { type: 'message:markdown', taskId: 't1', text: '## 已完成\n\n结果如下。' },
      { type: 'task:completed', taskId: 't1' }
    ]
  })
})

describe('TaskConversationView', () => {
  it('shows the task title as the page header and renders the assistant turn', () => {
    render(<TaskConversationView />)
    expect(screen.getByRole('heading', { name: '总结文档', level: 1 })).toBeInTheDocument()
    // "已完成" also appears in the markdown-rendered h2 below, so use the status
    // element's test id rather than a page-wide text match (see Task 18).
    expect(screen.getByTestId('assistant-status')).toHaveTextContent('已完成')
  })

  it('shows the disclaimer footer and forwards a follow-up submission', async () => {
    render(<TaskConversationView />)
    expect(screen.getByText('内容由 AI 生成，请核实重要信息')).toBeInTheDocument()

    await userEvent.type(screen.getByPlaceholderText(/今天帮你做些什么/), '再补充一点')
    await userEvent.click(screen.getByRole('button', { name: '发送' }))
    expect(window.agentBridge.sendFollowUp).toHaveBeenCalledWith('t1', '再补充一点')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/TaskConversationView.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/components/TaskConversationView.tsx
import { AssistantTurn } from './AssistantTurn'
import { Composer } from './Composer'
import { useTasksStore } from '../store/tasksStore'

export function TaskConversationView() {
  const activeTaskId = useTasksStore((s) => s.activeTaskId)
  const tasks = useTasksStore((s) => s.tasks)
  const activeEvents = useTasksStore((s) => s.activeEvents)
  const sendFollowUp = useTasksStore((s) => s.sendFollowUp)

  const task = tasks.find((t) => t.id === activeTaskId)
  if (!task) return null

  const running = task.status === 'running'

  return (
    <div className="task-conversation-view">
      <h1>{task.title}</h1>
      <div className="task-conversation-view__thread">
        <AssistantTurn events={activeEvents} running={running} />
      </div>
      <Composer spaces={[]} disabled={running} onSubmit={sendFollowUp} />
      <p className="task-conversation-view__disclaimer">内容由 AI 生成，请核实重要信息</p>
    </div>
  )
}
```

Note: `Composer`'s `onSubmit` prop expects `(text: string) => void`; `sendFollowUp` from the store is `(message: string) => Promise<void>` — both match the `(text: string) => void`-shaped call site (the returned promise is simply not awaited by `Composer`, which is fine since `Composer` doesn't need the result).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/TaskConversationView.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/renderer/components/TaskConversationView.tsx tests/renderer/TaskConversationView.test.tsx
git commit -m "feat: add TaskConversationView"
```

---

### Task 20: App shell wiring

**Files:**
- Modify: `src/renderer/App.tsx`
- Test: `tests/renderer/App.test.tsx`

**Interfaces:**
- Consumes: `NavSidebar`/`PlaceholderScreen` (16), `TaskListSidebar`/`SpacesTree` (17), `HomeScreen` (15), `TaskConversationView` (19), `useTasksStore` (9)
- Produces: the fully wired `<App />` — this is the plan's final integration point; no later task depends on it.

- [ ] **Step 1: Write the failing test**

```tsx
// tests/renderer/App.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../src/renderer/App'
import { useTasksStore } from '../../src/renderer/store/tasksStore'

beforeEach(() => {
  window.agentBridge = {
    listTasks: vi.fn(async () => []),
    createTask: vi.fn(async (input) => ({ id: 'new-1', ...input, events: [] })),
    sendFollowUp: vi.fn(),
    onEvent: vi.fn(() => () => {}),
    pickLocalFolder: vi.fn()
  } as any
  useTasksStore.setState({ tasks: [], activeTaskId: null, activeEvents: [] })
})

describe('App', () => {
  it('shows HomeScreen by default and navigates to a placeholder for other nav items', async () => {
    render(<App />)
    expect(screen.getByText('你的职场超能力')).toBeInTheDocument()

    await userEvent.click(screen.getByText('自动化'))
    expect(screen.getByText('即将推出')).toBeInTheDocument()
  })

  it('switches to TaskConversationView after submitting a new task from Home', async () => {
    render(<App />)
    await userEvent.type(screen.getByPlaceholderText(/今天帮你做些什么/), '总结这份文档')
    await userEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(await screen.findByRole('heading', { name: '总结这份文档', level: 1 })).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:renderer -- tests/renderer/App.test.tsx`
Expected: FAIL — `App` still renders the Task 1 placeholder `<div>BuddyClone</div>`.

- [ ] **Step 3: Implement**

```tsx
// src/renderer/App.tsx
import { useEffect, useState } from 'react'
import { NavSidebar } from './components/NavSidebar'
import { PlaceholderScreen } from './components/PlaceholderScreen'
import { TaskListSidebar } from './components/TaskListSidebar'
import { SpacesTree } from './components/SpacesTree'
import { HomeScreen } from './components/HomeScreen'
import { TaskConversationView } from './components/TaskConversationView'
import { useTasksStore } from './store/tasksStore'

const ROUTE_TITLES: Record<string, string> = {
  assistant: '助理',
  projects: '项目',
  experts: '专家·技能·连接器',
  automation: '自动化',
  more: '更多'
}

export function App() {
  const [route, setRoute] = useState('home')
  const tasks = useTasksStore((s) => s.tasks)
  const activeTaskId = useTasksStore((s) => s.activeTaskId)
  const loadTasks = useTasksStore((s) => s.loadTasks)
  const openTask = useTasksStore((s) => s.openTask)

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  // HomeScreen's Composer calls store.submitNewTask directly (Task 15), which sets
  // activeTaskId without going through handleOpenTask — this effect is what moves
  // the route to 'task' in that case. handleOpenTask covers the sidebar-click case.
  useEffect(() => {
    if (activeTaskId) setRoute('task')
  }, [activeTaskId])

  function handleNavigate(next: string) {
    setRoute(next)
  }

  function handleOpenTask(id: string) {
    openTask(id)
    setRoute('task')
  }

  let content
  if (route === 'home') content = <HomeScreen />
  else if (route === 'task') content = <TaskConversationView />
  else content = <PlaceholderScreen title={ROUTE_TITLES[route] ?? route} />

  return (
    <div className="app-shell">
      <aside className="app-shell__sidebar">
        <NavSidebar active={route} onNavigate={handleNavigate} />
        <TaskListSidebar tasks={tasks} onOpenTask={handleOpenTask} />
        <SpacesTree spaces={[]} />
      </aside>
      <main className="app-shell__content">{content}</main>
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:renderer -- tests/renderer/App.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Run the full renderer and main suites**

Run: `npm test`
Expected: all main and renderer tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/renderer/App.tsx tests/renderer/App.test.tsx
git commit -m "feat: wire AppShell routing across Home, TaskConversationView, and placeholders"
```

---

### Task 21: Color tokens from reference screenshots

**Files:**
- Create: `src/renderer/theme.css`
- Modify: `src/renderer/main.tsx` (import the stylesheet)

**Interfaces:**
- Produces: CSS custom properties consumed by the class names already written into every component above (`.app-shell`, `.nav-sidebar`, `.composer`, `.assistant-turn`, etc. — this task only adds the stylesheet, no class names change).

- [ ] **Step 1: Extract palette from screenshots**

Open each PNG in `2026-07-22/research/screenshots/` (repo root) with macOS Preview or Digital Color Meter, sample: sidebar background, main content background, primary text color, black pill-button background/text, composer border, task-list active-row background, error-red and success-green used in `automation-history.png`. Record the hex values found (they will typically be a near-white `#FFFFFF`/`#F7F7F8`-range background, `#1A1A1A`-range near-black text/buttons, and a light gray `#EAEAEA`-range sidebar — verify against the actual screenshots rather than assuming these).

- [ ] **Step 2: Write theme.css using the sampled values**

```css
/* src/renderer/theme.css */
:root {
  --bg-sidebar: #f5f5f6;
  --bg-main: #ffffff;
  --text-primary: #1a1a1a;
  --text-secondary: #8a8a8e;
  --accent-bg: #1a1a1a;
  --accent-text: #ffffff;
  --border-subtle: #e5e5e7;
  --status-error: #e5484d;
  --status-success: #30a46c;
}

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
  color: var(--text-primary);
  background: var(--bg-main);
}

.app-shell { display: flex; height: 100vh; }
.app-shell__sidebar { width: 260px; background: var(--bg-sidebar); border-right: 1px solid var(--border-subtle); overflow-y: auto; }
.app-shell__content { flex: 1; overflow-y: auto; }

.nav-sidebar__item { display: block; width: 100%; text-align: left; padding: 8px 12px; border: none; background: none; cursor: pointer; }
.nav-sidebar__item--active { background: var(--border-subtle); border-radius: 6px; }

.composer { border: 1px solid var(--border-subtle); border-radius: 12px; padding: 12px; margin: 12px; }
.composer textarea { width: 100%; border: none; resize: none; font-size: 14px; outline: none; }
.composer__footer { display: flex; gap: 8px; align-items: center; margin-top: 8px; }
/* Direct-child combinator, not a plain descendant selector — found necessary during Task 21:
   ModelPicker/WorkspacePicker render their own dropdown buttons nested inside .composer__footer,
   and the last such button is :last-child of its own dropdown div. A descendant-combinator
   selector would incorrectly paint that nested button as a black pill too when the dropdown is
   open; `>` restricts the match to the send button, which is .composer__footer's own direct child. */
.composer__footer > button:last-child { background: var(--accent-bg); color: var(--accent-text); border: none; border-radius: 999px; padding: 6px 16px; cursor: pointer; }
```

- [ ] **Step 3: Import the stylesheet**

```tsx
// src/renderer/main.tsx (add as first import)
import './theme.css'
```

- [ ] **Step 4: Manual verify — controller does this, not the implementer**

`npm run dev` spawns a real Electron GUI window, which does not reliably run inside an implementer subagent's sandbox (confirmed on Task 8: a subagent spent 28 minutes and 85 tool calls discovering that even `Electron --version` hangs indefinitely there, before any app code runs — this is not the ENOENT binary-extraction flake, which is a separate, real, fixable issue documented in the ledger). The implementer should skip this step, note in their report that it needs controller verification, and move on. The controller runs `env -u ELECTRON_RUN_AS_NODE npm run dev` (see Global Constraints — plain `npm run dev` crashes in this environment) after the task is otherwise done, confirms the sidebar has a light-gray background, main content is white/near-white, and the send button is a black pill — visually approximating the reference screenshots (exact-pixel matching is not required for v1) — then kills the dev process before proceeding to review.

- [ ] **Step 5: Commit**

```bash
git add src/renderer/theme.css src/renderer/main.tsx
git commit -m "style: add theme tokens sampled from WorkBuddy reference screenshots"
```

---

### Task 22: End-to-end smoke test

**Files:**
- Create: `playwright.config.ts`
- Create: `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: the built app (`npm run build` output) via Playwright's Electron launcher — this is the plan's final task.

- [ ] **Step 1: Add Playwright config**

```ts
// playwright.config.ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  workers: 1
})
```

- [ ] **Step 2: Write the smoke test**

**Amended after actually running this test surfaced three real issues** (documented fully in
the ledger — this is the corrected version, not the originally-planned one):
1. `getByText('已完成')` is ambiguous — the fixture's markdown answer renders an `已完成`
   heading alongside the status div (same class of issue fixed via `data-testid` in Tasks
   18/19, missed here originally).
2. `getByText('总结这份文档').click()` for the reopen step is ambiguous — `TaskListSidebar`
   always renders alongside the task view, so the title matches both the sidebar button and
   the page's `<h1>` at once. Scope to `role: 'button'`, and use `.first()` in case more than
   one task shares the title (new tasks are prepended, so `.first()` is the most recent).
3. No per-run isolation — repeated runs wrote into Electron's real default userData directory
   and left permanent duplicate tasks there (this actually happened during development; had to
   be cleaned up by hand). Use a fresh temp `--user-data-dir` per run, removed after.

```ts
// tests/e2e/smoke.spec.ts
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { _electron as electron, expect, test } from '@playwright/test'

test('full task lifecycle: new task, streaming reply, follow-up, reopen', async () => {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-e2e-'))

  const app = await electron.launch({
    args: [path.join(__dirname, '../../out/main/index.js'), `--user-data-dir=${userDataDir}`]
  })

  try {
    const window = await app.firstWindow()

    await window.getByPlaceholder(/今天帮你做些什么/).fill('总结这份文档')
    await window.getByRole('button', { name: '发送' }).click()

    await expect(window.getByRole('heading', { name: '总结这份文档', level: 1 })).toBeVisible()
    await expect(window.getByTestId('assistant-status')).toHaveText('已完成', { timeout: 10_000 })

    await window.getByPlaceholder(/今天帮你做些什么/).fill('再补充一点')
    await window.getByRole('button', { name: '发送' }).click()
    await expect(window.getByText('补充说明')).toBeVisible({ timeout: 10_000 })

    await window.getByRole('button', { name: '总结这份文档' }).first().click()
    await expect(window.getByRole('heading', { name: '总结这份文档', level: 1 })).toBeVisible()
  } finally {
    await app.close()
    fs.rmSync(userDataDir, { recursive: true, force: true })
  }
})
```

- [ ] **Step 3: Run the smoke test — controller does this, not the implementer**

Like Tasks 8/21's manual verification, this launches a real Electron GUI process — same
sandbox limitation applies. The implementer should skip actually running this and note it
needs controller verification. The controller runs:

Run: `env -u ELECTRON_RUN_AS_NODE npm run build && env -u ELECTRON_RUN_AS_NODE npm run e2e` (the
`env -u ELECTRON_RUN_AS_NODE` prefix is required — see Global Constraints)
Expected: PASS (1 test) — the window opens, a task streams to completion, a follow-up streams its scripted reply, and reopening the task from the sidebar shows it again.

- [ ] **Step 4: Commit**

```bash
git add playwright.config.ts tests/e2e/smoke.spec.ts
git commit -m "test: add Playwright e2e smoke test for the full task lifecycle"
```

---

## Self-Review Notes

- **Spec coverage:** Home screen (15), Composer with @/slash/model/workspace/permission (10-14), streaming conversation view with thinking/tool-call/markdown (18-19), sandboxed ScriptedDriver with real file writes (5-6), swappable-driver protocol boundary (2, 7), placeholder screens for the 5 deferred nav items (16), JSON persistence + replay-on-reopen (3, 9, 20), theme from screenshots (21), e2e coverage of the full lifecycle (22) — all spec sections have a corresponding task.
- **Type consistency verified:** `AgentEvent` (Task 2) is the single source of truth referenced unchanged through Tasks 5-19; `TaskRecord` (Task 3) referenced unchanged through Tasks 9, 17, 19; `AgentBridge` (Task 8) method names (`listTasks`, `createTask`, `sendFollowUp`, `onEvent`, `pickLocalFolder`) match usage in Tasks 9, 12, 15, 19, 20 exactly.
- **No placeholders:** every step above has real, complete code; the two "open items" from the spec (exact colors, app naming) are each resolved by a concrete task (21) or given an explicit placeholder value used consistently (Global Constraints).
- **Bugs caught and fixed during this review:**
  1. Task 8 originally called `ipcMain.handle('tasks:create', ...)` twice (once inside `registerIpcHandlers`, once in the composition root to wire event-forwarding) — real Electron throws on a second handler for the same channel. Fixed by threading a `sender` param into `registerIpcHandlers` so the one handler does both jobs; the composition root now calls it exactly once.
  2. Task 11's test queried `getByText('0.79x')`, but GLM-5.2 and GLM-5.1 share that multiplier — an ambiguous multi-match query. Fixed by scoping the query with `within()` to GLM-5.2's own row.
  3. Tasks 18 and 19's tests queried `getByText('已完成')`, which also matches the markdown-rendered `## 已完成` heading in the same turn — another ambiguous match. Fixed by adding `data-testid="assistant-status"` to the status element and querying by test id.
  4. Task 20's `App.tsx` had a redundant/confusing route-sync effect (`setRoute('home')` triggered by `activeTaskId`, combined with an unreachable-in-practice `route === 'home' && activeTaskId` branch). Simplified to a single `route === 'task'` branch with a comment explaining why the effect exists (HomeScreen's Composer sets `activeTaskId` without going through `handleOpenTask`).
