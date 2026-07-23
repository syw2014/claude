import { AssistantIcon, AutomationIcon, ExpertsIcon, MoreIcon, PlusIcon, ProjectsIcon } from './icons'

const NAV_ITEMS = [
  { route: 'home', label: '新建任务', Icon: PlusIcon },
  { route: 'assistant', label: '助理', Icon: AssistantIcon },
  { route: 'projects', label: '项目', Icon: ProjectsIcon },
  { route: 'experts', label: '专家·技能·连接器', Icon: ExpertsIcon },
  { route: 'automation', label: '自动化', Icon: AutomationIcon },
  { route: 'more', label: '更多', Icon: MoreIcon }
]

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
          <span className="nav-sidebar__icon"><item.Icon /></span> {item.label}
        </button>
      ))}
    </nav>
  )
}
