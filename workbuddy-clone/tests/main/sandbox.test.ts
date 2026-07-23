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
