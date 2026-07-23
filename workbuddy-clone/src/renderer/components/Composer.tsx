// src/renderer/components/Composer.tsx
import { useRef, useState } from 'react'
import { TriggerPopover } from './TriggerPopover'
import { ModelPicker } from './ModelPicker'
import { WorkspacePicker } from './WorkspacePicker'
import { PermissionToggle } from './PermissionToggle'
import { MicIcon, PlusIcon, SendIcon } from './icons'

const MOCK_FILES = ['summary.md', 'notes.txt']
const MOCK_COMMANDS = ['skill-creator', 'expert-manager']

// WorkBuddy's real ChatInput keeps the textarea's height between these two bounds, growing with
// content instead of leaving it fixed — MIN_INPUT_HEIGHT/MAX_INPUT_HEIGHT lifted directly from
// the compiled chat-input.tsx pulled out of app.asar. Ours previously had no height logic beyond
// a static `min-height: 50px`, so typed text past two lines just scrolled inside a box that never
// grew — visibly wrong next to the real app, where the box (and the card around it) grows.
const MIN_INPUT_HEIGHT = 50
const MAX_INPUT_HEIGHT = 310

export interface ComposerSubmitMeta {
  modelChoice: string
  workspacePath: string
  permissionMode: 'sandboxed' | 'full_access'
}

interface ComposerProps {
  onSubmit: (text: string, meta: ComposerSubmitMeta) => void
  spaces: string[]
  disabled: boolean
  // Home vs. in-task composer aren't the same surface in the real app: home's is a flat,
  // borderless card sitting in the page flow; the in-task one is a bordered, shadowed card that
  // visually floats above the scrolled conversation (confirmed in WorkBuddy's own compiled CSS —
  // .project-detail-view__chat-input--task sets position:relative; z-index:2; a real border; and
  // --wb-shadow-popover). Reusing one look for both read flatter than the real task view.
  variant?: 'home' | 'task'
}

export function Composer({ onSubmit, spaces, disabled, variant = 'home' }: ComposerProps) {
  const [text, setText] = useState('')
  const [model, setModel] = useState('Auto')
  const [workspace, setWorkspace] = useState<string | null>(null)
  const [permission, setPermission] = useState<'sandboxed' | 'full_access'>('sandboxed')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const showMention = text.endsWith('@')
  const showCommand = text.endsWith('/')

  // Collapsing to 'auto' first is required so scrollHeight reflects content after a deletion,
  // not the taller height left over from before it (scrollHeight never shrinks below the box's
  // current height otherwise).
  function resizeTextarea(el: HTMLTextAreaElement) {
    el.style.height = 'auto'
    el.style.height = `${Math.min(Math.max(el.scrollHeight, MIN_INPUT_HEIGHT), MAX_INPUT_HEIGHT)}px`
  }

  function submit() {
    if (!text.trim() || disabled) return
    // Previously dropped entirely: onSubmit only ever received `text`, so picking a model,
    // binding a workspace, or toggling full access never reached the task that got created —
    // found by the final whole-branch review.
    onSubmit(text, { modelChoice: model, workspacePath: workspace ?? '', permissionMode: permission })
    setText('')
    if (textareaRef.current) textareaRef.current.style.height = `${MIN_INPUT_HEIGHT}px`
  }

  return (
    <div className={`composer-wrapper composer-wrapper--${variant}`}>
      <div className="composer">
        <textarea
          ref={textareaRef}
          placeholder="今天帮你做些什么？ @ 引用对话文件, / 调用技能与指令"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            resizeTextarea(e.target)
          }}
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
