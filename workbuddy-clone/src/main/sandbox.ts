import fs from 'node:fs'
import path from 'node:path'

export function ensureSandboxDir(root: string, taskId: string): string {
  const dir = path.join(root, taskId)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}
