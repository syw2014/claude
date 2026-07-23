import { useState } from 'react'
import type { TaskCategory } from '../../main/drivers/types'
import { useTasksStore } from '../store/tasksStore'
import { Composer } from './Composer'
import { ChartIcon, ChevronRightIcon, DocumentIcon, FinanceIcon, ResearchIcon, SlidesIcon, VideoIcon } from './icons'

const CATEGORY_TABS: { id: TaskCategory; label: string }[] = [
  { id: 'daily-office', label: '日常办公' },
  { id: 'code-dev', label: '代码开发' },
  { id: 'design-creative', label: '设计创意' }
]

// Static shortcut pills above the composer, scrollable row — matches the real app's v5.3.3
// layout (pills sit between the category tabs and the composer, not below it), confirmed
// against a reference screenshot. UI-only, no-op (spec-scoped "quick-category pills (static)").
const QUICK_PILLS = [
  { label: '文档处理', Icon: DocumentIcon },
  { label: '金融服务', Icon: FinanceIcon },
  { label: '数据分析及可视化', Icon: ChartIcon },
  { label: '深度研究', Icon: ResearchIcon },
  { label: '视频生成', Icon: VideoIcon },
  { label: '幻灯片', Icon: SlidesIcon }
]

export function HomeScreen() {
  const [category, setCategory] = useState<TaskCategory>('daily-office')
  const submitNewTask = useTasksStore((s) => s.submitNewTask)

  return (
    <div className="home-screen">
      <div className="home-screen__hero">
        <h1>WorkBuddy，我帮你</h1>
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
      <div className="home-screen__pills">
        {QUICK_PILLS.map((pill) => (
          <button key={pill.label} type="button" className="home-screen__pill">
            <pill.Icon /> {pill.label}
          </button>
        ))}
        <span className="home-screen__pills-more" aria-hidden="true">
          <ChevronRightIcon />
        </span>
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
    </div>
  )
}
