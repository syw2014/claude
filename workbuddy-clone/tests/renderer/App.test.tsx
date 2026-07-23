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
  useTasksStore.setState({ tasks: [], activeTaskId: null, activeEvents: [], activeUserMessages: [] })
})

describe('App', () => {
  it('shows HomeScreen by default and navigates to a placeholder for other nav items', async () => {
    render(<App />)
    expect(screen.getByText('WorkBuddy，我帮你')).toBeInTheDocument()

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
