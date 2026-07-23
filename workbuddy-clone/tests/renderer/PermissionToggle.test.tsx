import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PermissionToggle } from '../../src/renderer/components/PermissionToggle'

describe('PermissionToggle', () => {
  it('shows the sandbox explanation and toggles to full_access on click', async () => {
    const onChange = vi.fn()
    render(<PermissionToggle value="sandboxed" onChange={onChange} />)

    await userEvent.click(screen.getByRole('button', { name: /默认权限/ }))
    expect(screen.getByText(/安全沙箱约束/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('switch', { name: '允许完全访问' }))
    expect(onChange).toHaveBeenCalledWith('full_access')
  })
})
