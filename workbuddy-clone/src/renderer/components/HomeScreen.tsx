import { useState } from 'react'
import type { TaskCategory } from '../../main/drivers/types'
import { useTasksStore } from '../store/tasksStore'
import { Composer } from './Composer'
import { ChartIcon, DocumentIcon, FinanceIcon, MoreIcon } from './icons'

const CATEGORY_TABS: { id: TaskCategory; label: string }[] = [
  { id: 'daily-office', label: '日常办公' },
  { id: 'code-dev', label: '代码开发' },
  { id: 'design-creative', label: '设计创意' }
]

// Static shortcut pills below the composer — spec-scoped ("quick-category pills (static)",
// see design.md) but never actually rendered by Task 15's implementation. UI-only, no-op.
const QUICK_PILLS = [
  { label: '文档处理', Icon: DocumentIcon },
  { label: '金融服务', Icon: FinanceIcon },
  { label: '数据分析及可视化', Icon: ChartIcon },
  { label: '更多', Icon: MoreIcon }
]

export function HomeScreen() {
  const [category, setCategory] = useState<TaskCategory>('daily-office')
  const submitNewTask = useTasksStore((s) => s.submitNewTask)

  return (
    <div className="home-screen">
      <div className="home-screen__hero">
        <h1>WorkBuddy</h1>
        <p className="home-screen__tagline">你的职场超能力</p>
      </div>
      <div role="tablist">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={category === tab.id}
            onClick={() => setCategory(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <Composer
        spaces={[]}
        disabled={false}
        onSubmit={(text, meta) =>
          submitNewTask({
            title: text,
            category,
            ...meta
          })
        }
      />
      <div className="home-screen__pills">
        {QUICK_PILLS.map((pill) => (
          <button key={pill.label} type="button" className="home-screen__pill">
            <pill.Icon /> {pill.label}
          </button>
        ))}
      </div>
    </div>
  )
}
