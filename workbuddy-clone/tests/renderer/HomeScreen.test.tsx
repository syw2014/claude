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
