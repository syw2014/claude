import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ModelPicker } from '../../src/renderer/components/ModelPicker'

describe('ModelPicker', () => {
  it('opens the dropdown, lists models with cost multipliers, and calls onChange on selection', async () => {
    const onChange = vi.fn()
    render(<ModelPicker value="Auto" onChange={onChange} />)

    await userEvent.click(screen.getByRole('button', { name: /Auto/ }))
    // GLM-5.2 and GLM-5.1 share the same 0.79x multiplier (matches the real app), so
    // scope the query to GLM-5.2's own row rather than a page-wide text match.
    const glmRow = screen.getByText('GLM-5.2').closest('button')!
    expect(within(glmRow).getByText('0.79x')).toBeInTheDocument()

    await userEvent.click(screen.getByText('GLM-5.2'))
    expect(onChange).toHaveBeenCalledWith('GLM-5.2')
  })

  it('renders the Max mode toggle', async () => {
    render(<ModelPicker value="Auto" onChange={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: /Auto/ }))
    expect(screen.getByText('Max 模式')).toBeInTheDocument()
  })
})
