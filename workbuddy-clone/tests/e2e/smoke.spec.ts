// tests/e2e/smoke.spec.ts
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { _electron as electron, expect, test } from '@playwright/test'

test('full task lifecycle: new task, streaming reply, follow-up, reopen', async () => {
  // Isolated per-run user-data-dir: without this, every e2e run wrote into the real
  // ~/Library/Application Support/BuddyClone (Electron's default userData path) and left
  // behind a permanent "总结这份文档" task, which both pollutes the actual app's data and, on
  // a second run, makes the sidebar-reopen step below ambiguous (multiple matching buttons).
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-e2e-'))

  try {
    const app = await electron.launch({
      args: [path.join(__dirname, '../../out/main/index.js'), `--user-data-dir=${userDataDir}`]
    })

    try {
      const window = await app.firstWindow()

      await window.getByPlaceholder(/今天帮你做些什么/).fill('总结这份文档')
      await window.getByRole('button', { name: '发送' }).click()

      await expect(window.getByRole('heading', { name: '总结这份文档', level: 1 })).toBeVisible()
      // Not getByText('已完成') — the fixture's markdown answer also renders an "已完成" heading
      // alongside the assistant-status div (same ambiguity fixed via data-testid in Tasks 18/19).
      await expect(window.getByTestId('assistant-status')).toHaveText('已完成', { timeout: 10_000 })

      await window.getByPlaceholder(/今天帮你做些什么/).fill('再补充一点')
      await window.getByRole('button', { name: '发送' }).click()
      await expect(window.getByText('补充说明')).toBeVisible({ timeout: 10_000 })

      // Not getByText('总结这份文档') — TaskListSidebar always renders alongside the task view, so
      // the title matches both the sidebar's list button and the page's <h1> simultaneously.
      // Scoping to role=button selects only the sidebar entry; .first() picks the most recently
      // created match (new tasks are prepended) in case more than one task shares this title.
      await window.getByRole('button', { name: '总结这份文档' }).first().click()
      await expect(window.getByRole('heading', { name: '总结这份文档', level: 1 })).toBeVisible()
      // Assert replayed CONTENT, not just the heading (which is always present regardless of
      // whether reopen actually restored anything) — this is what the final whole-branch review
      // flagged as a false-green: the previous version of this assertion would pass even with
      // the Critical same-session-reopen bug (tasksStore's `tasks[]` snapshot never updated with
      // streamed events), since the heading comes from task.title, not from replayed events.
      await expect(window.getByText('补充说明')).toBeVisible()
    } finally {
      await app.close()
    }
  } finally {
    fs.rmSync(userDataDir, { recursive: true, force: true })
  }
})
