const NAV_ITEMS = [
  { route: 'home', label: '新建任务' },
  { route: 'assistant', label: '助理' },
  { route: 'projects', label: '项目' },
  { route: 'experts', label: '专家·技能·连接器' },
  { route: 'automation', label: '自动化' },
  { route: 'more', label: '更多' }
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
          {item.label}
        </button>
      ))}
    </nav>
  )
}
