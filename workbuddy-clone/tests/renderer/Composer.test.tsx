// tests/renderer/Composer.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Composer } from '../../src/renderer/components/Composer'

beforeEach(() => {
  window.agentBridge = { listTasks: vi.fn(), createTask: vi.fn(), sendFollowUp: vi.fn(), onEvent: vi.fn(), pickLocalFolder: vi.fn() } as any
})

describe('Composer', () => {
  it('shows the placeholder hint and submits typed text plus the picker selections', async () => {
    // onSubmit used to receive only `text` — the model/workspace/permission picker selections
    // were silently dropped (final whole-branch review finding). Asserting the default meta
    // values here guards against that regression resurfacing.
    const onSubmit = vi.fn()
    render(<Composer onSubmit={onSubmit} spaces={[]} disabled={false} />)

    const textarea = screen.getByPlaceholderText(/今天帮你做些什么/)
    await userEvent.type(textarea, '总结这份文档')
    await userEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(onSubmit).toHaveBeenCalledWith('总结这份文档', {
      modelChoice: 'Auto',
      workspacePath: '',
      permissionMode: 'sandboxed'
    })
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
