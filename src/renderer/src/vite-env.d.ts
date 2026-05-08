/// <reference types="vite/client" />

interface NotifyPayload {
  title: string
  body: string
}

interface DockStatePayload {
  enabled: boolean
  expanded: boolean
}

interface Window {
  taskdesk?: {
    notify: (payload: NotifyPayload) => Promise<boolean>
    setTopDock: (opts: { enabled: boolean }) => Promise<{ enabled: boolean; expanded: boolean }>
    getTopDock: () => Promise<{ enabled: boolean; expanded: boolean }>
    expandDockIfCollapsed?: () => Promise<void>
    minimizeWindow?: () => Promise<void>
    closeWindow?: () => Promise<void>
    minimizeToTray?: () => Promise<void>
    onDockState?: (callback: (s: DockStatePayload) => void) => (() => void) | void
  }
}
