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
