// tests/renderer/TriggerPopover.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TriggerPopover } from '../../src/renderer/components/TriggerPopover'

describe('TriggerPopover', () => {
  it('renders each item and calls onSelect when clicked', async () => {
    const onSelect = vi.fn()
    render(<TriggerPopover mode="mention" items={['summary.md', 'notes.txt']} onSelect={onSelect} />)

    expect(screen.getByText('summary.md')).toBeInTheDocument()
    await userEvent.click(screen.getByText('notes.txt'))
    expect(onSelect).toHaveBeenCalledWith('notes.txt')
  })

  it('shows an empty state when there are no items', () => {
    render(<TriggerPopover mode="command" items={[]} onSelect={vi.fn()} />)
    expect(screen.getByText('没有匹配项')).toBeInTheDocument()
  })
})
