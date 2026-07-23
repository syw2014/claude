import ReactMarkdown from 'react-markdown'
import { ThinkingBlock } from './ThinkingBlock'
import { ToolCallCard } from './ToolCallCard'
import type { AgentEvent } from '../../main/drivers/types'

interface AssistantTurnProps {
  events: AgentEvent[]
  running: boolean
}

export function AssistantTurn({ events, running }: AssistantTurnProps) {
  return (
    <div className="assistant-turn">
      <div className="assistant-turn__avatar">WorkBuddy</div>
      <div className="assistant-turn__status" data-testid="assistant-status">{running ? '思考中...' : '已完成'}</div>
      {/* Single chronological pass, not three type-grouped .filter() passes — grouping by type
          put every thinking block first, then every tool call, then every markdown answer,
          regardless of when they actually happened. That looked fine with one of each event
          (this component's own fixture never exposed it), but a real multi-turn conversation
          rendered a follow-up's thinking ABOVE the original answer. Found by the final
          whole-branch review. `if (event.type === 'x')` narrows the discriminated union
          directly, so this also drops the `as Extract<...>` casts the grouped version needed. */}
      {events.map((event, i) => {
        if (event.type === 'step:thinking') return <ThinkingBlock key={i} text={event.text} />
        if (event.type === 'step:tool_call') return <ToolCallCard key={i} label={event.label} args={event.args} />
        if (event.type === 'message:markdown') return <ReactMarkdown key={i}>{event.text}</ReactMarkdown>
        return null
      })}
    </div>
  )
}
