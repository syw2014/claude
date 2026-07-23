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
