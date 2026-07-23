// src/renderer/components/icons.tsx
//
// Monochrome line icons (stroke-based, 24x24 viewBox, sized via CSS font-size + `1em`).
// Original shapes, not copied from any icon library or WorkBuddy's own asset — hand-authored
// to replace the placeholder emoji glyphs the final review's visual-fidelity pass flagged as
// the loudest "this looks like a toy" cue (colored emoji vs. the real app's flat line icons).

import type { ReactNode } from 'react'

interface IconProps {
  className?: string
}

function Svg({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </Svg>
  )
}

export function AssistantIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5" />
    </Svg>
  )
}

export function ProjectsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 15l6-6" />
      <path d="M8 8H7a4 4 0 000 8h1" />
      <path d="M16 16h1a4 4 0 000-8h-1" />
    </Svg>
  )
}

export function ExpertsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 8V4M15 8V4" />
      <path d="M7 8h10v4a5 5 0 01-10 0V8z" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </Svg>
  )
}

export function AutomationIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 3L6 5M16 3l2 2" />
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l3 2" />
    </Svg>
  )
}

export function MoreIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </Svg>
  )
}

export function SidebarToggleIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <line x1="9" y1="4" x2="9" y2="20" />
    </Svg>
  )
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10" cy="10" r="6" />
      <line x1="15" y1="15" x2="20" y2="20" />
    </Svg>
  )
}

export function FilterIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 5h16l-6 7v6l-4 2v-8z" />
    </Svg>
  )
}

export function ShareIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="6" cy="12" r="2.2" />
      <circle cx="18" cy="6" r="2.2" />
      <circle cx="18" cy="18" r="2.2" />
      <line x1="7.9" y1="10.8" x2="16.1" y2="7.2" />
      <line x1="7.9" y1="13.2" x2="16.1" y2="16.8" />
    </Svg>
  )
}

export function HistoryIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 13a8 8 0 112.5 5.8" />
      <path d="M4 9v4h4" />
      <path d="M12 9v4l3 2" />
    </Svg>
  )
}

export function PanelIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <line x1="15" y1="4" x2="15" y2="20" />
    </Svg>
  )
}

export function MicIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="9" y="3" width="6" height="10" rx="3" />
      <path d="M6 11a6 6 0 0012 0" />
      <line x1="12" y1="17" x2="12" y2="21" />
      <line x1="8" y1="21" x2="16" y2="21" />
    </Svg>
  )
}

export function SendIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <line x1="12" y1="16" x2="12" y2="8" />
      <path d="M8 12l4-4 4 4" />
    </Svg>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 12l5 5L20 6" />
    </Svg>
  )
}

export function DocumentIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 3h7l4 4v14H7z" />
      <path d="M14 3v4h4" />
      <line x1="9.5" y1="13" x2="14.5" y2="13" />
      <line x1="9.5" y1="17" x2="14.5" y2="17" />
    </Svg>
  )
}

export function FinanceIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 10l9-6 9 6" />
      <line x1="5" y1="10" x2="5" y2="18" />
      <line x1="10" y1="10" x2="10" y2="18" />
      <line x1="14" y1="10" x2="14" y2="18" />
      <line x1="19" y1="10" x2="19" y2="18" />
      <line x1="3" y1="20" x2="21" y2="20" />
    </Svg>
  )
}

export function ChartIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <line x1="5" y1="20" x2="5" y2="12" />
      <line x1="12" y1="20" x2="12" y2="6" />
      <line x1="19" y1="20" x2="19" y2="15" />
      <line x1="3" y1="20" x2="21" y2="20" />
    </Svg>
  )
}

export function ResearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10" cy="10" r="6" />
      <line x1="8" y1="10" x2="12" y2="10" />
      <line x1="10" y1="8" x2="10" y2="12" />
      <line x1="15" y1="15" x2="20" y2="20" />
    </Svg>
  )
}

export function VideoIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="M16 10l5-3v10l-5-3z" />
    </Svg>
  )
}

export function SlidesIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M9 10l4 3-4 3z" />
      <line x1="9" y1="21" x2="15" y2="21" />
    </Svg>
  )
}

export function FolderIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 6a1 1 0 011-1h4l2 2h8a1 1 0 011 1v10a1 1 0 01-1 1H5a1 1 0 01-1-1z" />
    </Svg>
  )
}

export function AddIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <line x1="12" y1="6" x2="12" y2="18" />
      <line x1="6" y1="12" x2="18" y2="12" />
    </Svg>
  )
}

export function MaxModeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M8 15V9l4 4 4-4v6" />
    </Svg>
  )
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 5l7 7-7 7" />
    </Svg>
  )
}

// Trigger-button caret for ModelPicker/WorkspacePicker/PermissionToggle. Previously a raw "⌄"
// text character appended after the label — that sits on the text baseline and drifts off-center
// depending on font metrics, which is exactly the "错乱" misalignment flagged after comparing
// against the real app (its equivalent trigger renders an actual fixed-size SVG chevron inside a
// flex row, never a Unicode glyph). Fixed size + flex centering keeps it pinned regardless of font.
export function ChevronDownIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 9l6 6 6-6" />
    </Svg>
  )
}
