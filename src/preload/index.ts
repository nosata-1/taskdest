import { contextBridge, ipcRenderer } from 'electron'

export type NotifyPayload = { title: string; body: string }

export type DockStatePayload = { enabled: boolean; expanded: boolean }

contextBridge.exposeInMainWorld('taskdesk', {
  notify: (payload: NotifyPayload): Promise<boolean> => ipcRenderer.invoke('notify', payload),
  setTopDock: (opts: { enabled: boolean }): Promise<{ enabled: boolean; expanded: boolean }> =>
    ipcRenderer.invoke('window:setTopDock', opts),
  getTopDock: (): Promise<{ enabled: boolean; expanded: boolean }> => ipcRenderer.invoke('window:getTopDock'),
  expandDockIfCollapsed: (): Promise<void> => ipcRenderer.invoke('window:expandDockIfCollapsed'),
  minimizeWindow: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
  closeWindow: (): Promise<void> => ipcRenderer.invoke('window:close'),
  minimizeToTray: (): Promise<void> => ipcRenderer.invoke('window:minimizeToTray'),
  onDockState: (callback: (s: DockStatePayload) => void): (() => void) => {
    const handler = (_event: unknown, s: DockStatePayload): void => callback(s)
    ipcRenderer.on('dock:state', handler)
    return () => ipcRenderer.removeListener('dock:state', handler)
  }
})
