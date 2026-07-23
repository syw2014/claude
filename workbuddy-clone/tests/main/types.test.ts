import { describe, it, expect } from 'vitest'
import { AgentEventSchema } from '../../src/main/drivers/types'

describe('AgentEventSchema', () => {
  it('accepts a valid step:thinking event', () => {
    const event = { type: 'step:thinking', taskId: 't1', stepId: 's1', text: 'hi' }
    expect(AgentEventSchema.parse(event)).toEqual(event)
  })

  it('rejects an event with an unknown type', () => {
    const event = { type: 'bogus', taskId: 't1' }
    expect(() => AgentEventSchema.parse(event)).toThrow()
  })

  it('rejects step:tool_call missing required fields', () => {
    const event = { type: 'step:tool_call', taskId: 't1', stepId: 's1' }
    expect(() => AgentEventSchema.parse(event)).toThrow()
  })
})
