import ReactMarkdown from 'react-markdown'
import { ThinkingBlock } from './ThinkingBlock'
import { ToolCallCard } from './ToolCallCard'
import type { AgentEvent } from '../../main/drivers/types'

interface AssistantTurnProps {
  events: AgentEvent[]
  running: boolean
}

export function AssistantTurn({ events, running }: AssistantTurnProps) {
  const thinking = events.filter((e) => e.type === 'step:thinking') as Extract<AgentEvent, { type: 'step:thinking' }>[]
  const toolCalls = events.filter((e) => e.type === 'step:tool_call') as Extract<AgentEvent, { type: 'step:tool_call' }>[]
  const markdown = events.filter((e) => e.type === 'message:markdown') as Extract<AgentEvent, { type: 'message:markdown' }>[]

  return (
    <div className="assistant-turn">
      <div className="assistant-turn__avatar">WorkBuddy</div>
      <div className="assistant-turn__status" data-testid="assistant-status">{running ? '思考中...' : '已完成'}</div>
      {thinking.map((t, i) => <ThinkingBlock key={i} text={t.text} />)}
      {toolCalls.map((t, i) => <ToolCallCard key={i} label={t.label} args={t.args} />)}
      {markdown.map((m, i) => (
        <ReactMarkdown key={i}>{m.text}</ReactMarkdown>
      ))}
    </div>
  )
}
