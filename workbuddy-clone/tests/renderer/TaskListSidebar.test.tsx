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
