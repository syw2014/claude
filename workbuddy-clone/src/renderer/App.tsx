import { useEffect, useState } from 'react'
import { NavSidebar } from './components/NavSidebar'
import { PlaceholderScreen } from './components/PlaceholderScreen'
import { TaskListSidebar } from './components/TaskListSidebar'
import { SpacesTree } from './components/SpacesTree'
import { HomeScreen } from './components/HomeScreen'
import { TaskConversationView } from './components/TaskConversationView'
import { useTasksStore } from './store/tasksStore'

type Route = 'home' | 'task' | 'assistant' | 'projects' | 'experts' | 'automation' | 'more'

const ROUTE_TITLES: Record<string, string> = {
  assistant: '助理',
  projects: '项目',
  experts: '专家·技能·连接器',
  automation: '自动化',
  more: '更多'
}

export function App() {
  // Typed as the Route union (not bare string) so a typo in a route id fails to compile —
  // minor finding from the final whole-branch review. NavSidebar's onNavigate prop stays typed
  // as (route: string) => void (Task 16, unchanged) since its NAV_ITEMS routes aren't visible
  // to this union; handleNavigate is the one place that bridges the two.
  const [route, setRoute] = useState<Route>('home')
  const tasks = useTasksStore((s) => s.tasks)
  const activeTaskId = useTasksStore((s) => s.activeTaskId)
  const loadTasks = useTasksStore((s) => s.loadTasks)
  const openTask = useTasksStore((s) => s.openTask)

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  // HomeScreen's Composer calls store.submitNewTask directly (Task 15), which sets
  // activeTaskId without going through handleOpenTask — this effect is what moves
  // the route to 'task' in that case. handleOpenTask covers the sidebar-click case.
  useEffect(() => {
    if (activeTaskId) setRoute('task')
  }, [activeTaskId])

  function handleNavigate(next: string) {
    setRoute(next as Route)
  }

  function handleOpenTask(id: string) {
    openTask(id)
    setRoute('task')
  }

  let content: JSX.Element
  if (route === 'home') content = <HomeScreen />
  else if (route === 'task') content = <TaskConversationView />
  else content = <PlaceholderScreen title={ROUTE_TITLES[route] ?? route} />

  return (
    <div className="app-shell">
      <aside className="app-shell__sidebar">
        <div className="app-shell__sidebar-scroll">
          <NavSidebar active={route} onNavigate={handleNavigate} />
          <TaskListSidebar tasks={tasks} onOpenTask={handleOpenTask} />
          <SpacesTree spaces={[]} />
        </div>
        <div className="app-shell__profile">
          <span className="app-shell__avatar" aria-hidden="true" />
          <span className="app-shell__username">开发者</span>
          <span className="app-shell__profile-icon" aria-hidden="true">🔔</span>
        </div>
      </aside>
      <main className="app-shell__content">{content}</main>
    </div>
  )
}
