import { AssistantIcon, AutomationIcon, ExpertsIcon, MoreIcon, PlusIcon, ProjectsIcon } from './icons'

// Real WorkBuddy colorizes each nav icon distinctly rather than using one flat icon color
// (confirmed against a v5.3.3 reference screenshot) — accent classes below approximate that
// without touching the icons' own shapes (hand-authored, not copied from WorkBuddy's assets).
const NAV_ITEMS = [
  { route: 'home', label: '新建任务', Icon: PlusIcon, accent: 'default' },
  { route: 'assistant', label: '助理', Icon: AssistantIcon, accent: 'blue' },
  { route: 'projects', label: '项目', Icon: ProjectsIcon, accent: 'green' },
  { route: 'experts', label: '专家·技能·连接器', Icon: ExpertsIcon, accent: 'orange' },
  { route: 'automation', label: '自动化', Icon: AutomationIcon, accent: 'teal' },
  { route: 'more', label: '更多', Icon: MoreIcon, accent: 'default' }
]

interface NavSidebarProps {
  active: string
  onNavigate: (route: string) => void
}

export function NavSidebar({ active, onNavigate }: NavSidebarProps) {
  return (
    <nav className="nav-sidebar">
      <div className="nav-sidebar__brand">WorkBuddy v5.3.3</div>
      {NAV_ITEMS.map((item) => (
        <button
          key={item.route}
          type="button"
          className={active === item.route ? 'nav-sidebar__item nav-sidebar__item--active' : 'nav-sidebar__item'}
          onClick={() => onNavigate(item.route)}
        >
          <span className={`nav-sidebar__icon nav-sidebar__icon--${item.accent}`}><item.Icon /></span> {item.label}
        </button>
      ))}
    </nav>
  )
}
