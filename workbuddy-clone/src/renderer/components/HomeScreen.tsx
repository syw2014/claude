import { useState } from 'react'
import { Composer } from './Composer'
import { useTasksStore } from '../store/tasksStore'
import type { TaskCategory } from '../../main/drivers/types'

const CATEGORY_TABS: { id: TaskCategory; label: string }[] = [
  { id: 'daily-office', label: '日常办公' },
  { id: 'code-dev', label: '代码开发' },
  { id: 'design-creative', label: '设计创意' }
]

export function HomeScreen() {
  const [category, setCategory] = useState<TaskCategory>('daily-office')
  const submitNewTask = useTasksStore((s) => s.submitNewTask)

  return (
    <div className="home-screen">
      <h1>WorkBuddy</h1>
      <p>你的职场超能力</p>
      <div role="tablist">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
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
        onSubmit={(text) =>
          submitNewTask({
            title: text,
            category,
            workspacePath: '',
            permissionMode: 'sandboxed',
            modelChoice: 'Auto'
          })
        }
      />
    </div>
  )
}
