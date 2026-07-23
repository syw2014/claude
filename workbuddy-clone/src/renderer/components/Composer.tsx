// src/renderer/components/Composer.tsx
import { useState } from 'react'
import { TriggerPopover } from './TriggerPopover'
import { ModelPicker } from './ModelPicker'
import { WorkspacePicker } from './WorkspacePicker'
import { PermissionToggle } from './PermissionToggle'
import { MicIcon, PlusIcon, SendIcon } from './icons'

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
    <div className="composer-wrapper">
      <div className="composer">
        <textarea
          placeholder="今天帮你做些什么？ @ 引用对话文件, / 调用技能与指令"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {showMention && <TriggerPopover mode="mention" items={MOCK_FILES} onSelect={(f) => setText((t) => `${t}${f} `)} />}
        {showCommand && <TriggerPopover mode="command" items={MOCK_COMMANDS} onSelect={(c) => setText((t) => `${t}${c} `)} />}
        <div className="composer__toolbar">
          <button type="button" className="composer__icon-btn" aria-label="添加附件">
            <PlusIcon />
          </button>
          <div className="composer__toolbar-spacer" />
          <ModelPicker value={model} onChange={setModel} />
          <button type="button" className="composer__icon-btn" aria-label="语音输入">
            <MicIcon />
          </button>
          <button type="button" className="composer__send" onClick={submit} disabled={disabled} aria-label="发送">
            <SendIcon />
          </button>
        </div>
      </div>
      <div className="composer__footer-row">
        <WorkspacePicker value={workspace} spaces={spaces} onChange={setWorkspace} />
        <PermissionToggle value={permission} onChange={setPermission} />
      </div>
    </div>
  )
}
