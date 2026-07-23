// src/renderer/components/Composer.tsx
import { useState } from 'react'
import { TriggerPopover } from './TriggerPopover'
import { ModelPicker } from './ModelPicker'
import { WorkspacePicker } from './WorkspacePicker'
import { PermissionToggle } from './PermissionToggle'

const MOCK_FILES = ['summary.md', 'notes.txt']
const MOCK_COMMANDS = ['skill-creator', 'expert-manager']

export interface ComposerSubmitMeta {
  modelChoice: string
  workspacePath: string
  permissionMode: 'sandboxed' | 'full_access'
}

interface ComposerProps {
  onSubmit: (text: string, meta: ComposerSubmitMeta) => void
  spaces: string[]
  disabled: boolean
}

export function Composer({ onSubmit, spaces, disabled }: ComposerProps) {
  const [text, setText] = useState('')
  const [model, setModel] = useState('Auto')
  const [workspace, setWorkspace] = useState<string | null>(null)
  const [permission, setPermission] = useState<'sandboxed' | 'full_access'>('sandboxed')

  const showMention = text.endsWith('@')
  const showCommand = text.endsWith('/')

  function submit() {
    if (!text.trim() || disabled) return
    // Previously dropped entirely: onSubmit only ever received `text`, so picking a model,
    // binding a workspace, or toggling full access never reached the task that got created —
    // found by the final whole-branch review.
    onSubmit(text, { modelChoice: model, workspacePath: workspace ?? '', permissionMode: permission })
    setText('')
  }

  return (
    <div className="composer">
      <textarea
        placeholder="今天帮你做些什么？ @ 引用对话文件, / 调用技能与指令"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {showMention && <TriggerPopover mode="mention" items={MOCK_FILES} onSelect={(f) => setText((t) => t + f + ' ')} />}
      {showCommand && <TriggerPopover mode="command" items={MOCK_COMMANDS} onSelect={(c) => setText((t) => t + c + ' ')} />}
      <div className="composer__footer">
        <ModelPicker value={model} onChange={setModel} />
        <WorkspacePicker value={workspace} spaces={spaces} onChange={setWorkspace} />
        <PermissionToggle value={permission} onChange={setPermission} />
        <button type="button" onClick={submit} disabled={disabled}>
          发送
        </button>
      </div>
    </div>
  )
}
