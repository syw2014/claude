import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AssistantTurn } from '../../src/renderer/components/AssistantTurn'
import { UserMessage } from '../../src/renderer/components/UserMessage'
import type { AgentEvent } from '../../src/main/drivers/types'

const events: AgentEvent[] = [
  { type: 'task:planned', taskId: 't1', steps: [{ id: 's1', title: '理解任务' }] },
  { type: 'step:thinking', taskId: 't1', stepId: 's1', text: '让我先看看需要什么。' },
  { type: 'step:tool_call', taskId: 't1', stepId: 's1', tool: 'search_knowledge', label: '搜索知识库内容', args: {} },
  { type: 'message:markdown', taskId: 't1', text: '## 已完成\n\n结果如下。' },
  { type: 'task:completed', taskId: 't1' }
]

describe('UserMessage', () => {
  it('renders the given text', () => {
    render(<UserMessage text="帮我总结一下" />)
    expect(screen.getByText('帮我总结一下')).toBeInTheDocument()
  })
})

describe('AssistantTurn', () => {
  it('renders a collapsed thinking block, a tool-call card, and the rendered markdown answer', async () => {
    render(<AssistantTurn events={events} running={false} />)

    // The markdown answer also renders an "已完成" heading (from "## 已完成" in the
    // fixture text), so the status line needs its own test id to query unambiguously.
    expect(screen.getByTestId('assistant-status')).toHaveTextContent('已完成')
    expect(screen.getByText('搜索知识库内容')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '已完成', level: 2 })).toBeInTheDocument()

    await userEvent.click(screen.getByText('深度思考'))
    expect(screen.getByText('让我先看看需要什么。')).toBeInTheDocument()
  })

  it('shows a running status while the task is in progress', () => {
    render(<AssistantTurn events={events.slice(0, 2)} running={true} />)
    expect(screen.getByTestId('assistant-status')).toHaveTextContent('思考中...')
  })
})
