// tests/renderer/NavSidebar.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NavSidebar } from '../../src/renderer/components/NavSidebar'
import { PlaceholderScreen } from '../../src/renderer/components/PlaceholderScreen'

describe('NavSidebar', () => {
  it('renders all six nav items and calls onNavigate with the clicked route', async () => {
    const onNavigate = vi.fn()
    render(<NavSidebar active="home" onNavigate={onNavigate} />)

    for (const label of ['新建任务', '助理', '项目', '专家·技能·连接器', '自动化', '更多']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }

    await userEvent.click(screen.getByText('自动化'))
    expect(onNavigate).toHaveBeenCalledWith('automation')
  })
})

describe('PlaceholderScreen', () => {
  it('shows the given title and a coming-soon message', () => {
    render(<PlaceholderScreen title="自动化" />)
    expect(screen.getByText('自动化')).toBeInTheDocument()
    expect(screen.getByText('即将推出')).toBeInTheDocument()
  })
})
