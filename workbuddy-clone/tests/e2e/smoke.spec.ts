// tests/e2e/smoke.spec.ts
import { test, expect, _electron as electron } from '@playwright/test'
import path from 'node:path'

test('full task lifecycle: new task, streaming reply, follow-up, reopen', async () => {
  const app = await electron.launch({ args: [path.join(__dirname, '../../out/main/index.js')] })
  const window = await app.firstWindow()

  await window.getByPlaceholder(/今天帮你做些什么/).fill('总结这份文档')
  await window.getByRole('button', { name: '发送' }).click()

  await expect(window.getByRole('heading', { name: '总结这份文档', level: 1 })).toBeVisible()
  await expect(window.getByText('已完成')).toBeVisible({ timeout: 10_000 })

  await window.getByPlaceholder(/今天帮你做些什么/).fill('再补充一点')
  await window.getByRole('button', { name: '发送' }).click()
  await expect(window.getByText('补充说明')).toBeVisible({ timeout: 10_000 })

  await window.getByText('总结这份文档').click()
  await expect(window.getByRole('heading', { name: '总结这份文档', level: 1 })).toBeVisible()

  await app.close()
})
