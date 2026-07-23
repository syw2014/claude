const NAV_ITEMS = [
  { route: 'home', label: '新建任务', icon: '➕' },
  { route: 'assistant', label: '助理', icon: '🤖' },
  { route: 'projects', label: '项目', icon: '🔗' },
  { route: 'experts', label: '专家·技能·连接器', icon: '🔌' },
  { route: 'automation', label: '自动化', icon: '⏰' },
  { route: 'more', label: '更多', icon: '⊞' }
] as const

interface NavSidebarProps {
  active: string
  onNavigate: (route: string) => void
}

export function NavSidebar({ active, onNavigate }: NavSidebarProps) {
  return (
    <nav className="nav-sidebar">
      <div className="nav-sidebar__brand">WorkBuddy v5.2.6</div>
      {NAV_ITEMS.map((item) => (
        <button
          key={item.route}
          type="button"
          className={active === item.route ? 'nav-sidebar__item nav-sidebar__item--active' : 'nav-sidebar__item'}
          onClick={() => onNavigate(item.route)}
        >
          <span className="nav-sidebar__icon">{item.icon}</span> {item.label}
        </button>
      ))}
    </nav>
  )
}
