import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  screen,
  shell,
  Tray,
  type Display,
  type Rectangle
} from 'electron'
import { join } from 'path'

/** 贴边细条高度（与需求一致） */
const DOCK_STRIP_H = 8
/** 窗口顶边贴近屏幕上沿：距工作区顶 ≤ 该值（px）即视为贴近 */
const SNAP_TOP_PX = 5
/** 贴近顶部连续保持多久后触发贴边缩起 */
const SNAP_HOLD_MS = 500
/**
 * QQ 同款：收起后仅当光标落在「细条」窗口区域内才展开（略外扩便于命中），
 * 不是整屏顶边热区。
 */
const STRIP_HIT_PAD_PX = 4
/**
 * 展开状态下光标下移超过该阈值且不在窗口矩形内 → 收起细条。
 * 与窗口「区域」语义一致：光标仍在窗口内则不收起。
 */
const EDGE_HIDE_PX = 100

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

/** 最小 1×1 PNG，供托盘图标占位（可替换为正式资源） */
const TRAY_ICON_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

function destroyTray(): void {
  if (tray) {
    tray.destroy()
    tray = null
  }
}

function ensureTray(): void {
  if (tray || !mainWindow) return
  const icon = nativeImage.createFromDataURL(`data:image/png;base64,${TRAY_ICON_PNG}`)
  const t = new Tray(icon)
  t.setToolTip('TaskDesk')
  t.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: '打开 TaskDesk',
        click: () => {
          mainWindow?.show()
        }
      },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          destroyTray()
          app.quit()
        }
      }
    ])
  )
  t.on('click', () => {
    mainWindow?.show()
  })
  tray = t
}

const dockState = {
  enabled: false,
  expanded: true,
  normalBounds: { x: 120, y: 80, width: 400, height: 640 },
  normalMin: { width: 340, height: 480 }
}

type DockStatePayload = { enabled: boolean; expanded: boolean }

function emitDockState(): void {
  if (!mainWindow || mainWindow.webContents.isDestroyed()) return
  const payload: DockStatePayload = {
    enabled: dockState.enabled,
    expanded: dockState.expanded
  }
  mainWindow.webContents.send('dock:state', payload)
}

let pollTimer: ReturnType<typeof setInterval> | null = null

let snapHoldTimer: ReturnType<typeof setTimeout> | null = null

function clearSnapHoldTimer(): void {
  if (snapHoldTimer) {
    clearTimeout(snapHoldTimer)
    snapHoldTimer = null
  }
}

function displayForWindowBounds(b: Rectangle): Display {
  try {
    return screen.getDisplayMatching(b)
  } catch {

    /** 极端多屏布局下 matching 不可靠时退回最近显示器 */

    const cx = Math.round(b.x + b.width / 2)

    const cy = Math.round(b.y + b.height / 2)

    return screen.getDisplayNearestPoint({ x: cx, y: cy })
  }
}

function isWindowNearTopForSnap(b: Rectangle): boolean {
  const disp = displayForWindowBounds(b)

  const wa = disp.workArea

  return b.y <= wa.y + SNAP_TOP_PX && b.y >= wa.y - 4
}

function applyCollapsedBounds(): void {
  if (!mainWindow) return

  const b = dockState.normalBounds

  const disp = displayForWindowBounds(b)

  const topY = disp.bounds.y

  const minW = dockState.normalMin.width || 340

  mainWindow.setMinimumSize(minW, DOCK_STRIP_H)

  mainWindow.setBounds({ x: b.x, y: topY, width: b.width, height: DOCK_STRIP_H }, true)

  dockState.expanded = false

  mainWindow.setAlwaysOnTop(true, 'screen-saver')

  emitDockState()
}

function applyExpandedBounds(): void {
  if (!mainWindow) return

  const [mw, mh] = mainWindow.getMinimumSize()

  mainWindow.setMinimumSize(
    dockState.normalMin.width || mw,

    dockState.normalMin.height || mh
  )

  mainWindow.setBounds(dockState.normalBounds, true)

  dockState.expanded = true

  mainWindow.setAlwaysOnTop(true, 'screen-saver')

  emitDockState()
}

function setDockExpanded(expanded: boolean): void {
  if (!mainWindow || !dockState.enabled) return

  if (expanded) applyExpandedBounds()
  else applyCollapsedBounds()
}

function stopDockPoll(): void {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

/** 光标是否在窗口矩形内（小外扩便于边缘命中） */
function isPointInBounds(px: number, py: number, bounds: Rectangle, pad: number): boolean {
  return (
    px >= bounds.x - pad &&
    px <= bounds.x + bounds.width + pad &&
    py >= bounds.y - pad &&
    py <= bounds.y + bounds.height + pad
  )
}

function startDockPoll(): void {
  stopDockPoll()
  pollTimer = setInterval(() => {
    if (!mainWindow || !dockState.enabled || mainWindow.isDestroyed()) return

    const pt = screen.getCursorScreenPoint()

    const b = mainWindow.getBounds()

    if (!dockState.expanded) {
      if (isPointInBounds(pt.x, pt.y, b, STRIP_HIT_PAD_PX)) setDockExpanded(true)
    } else {
      const winCenter = {

        x: Math.round(b.x + b.width / 2),

        y: Math.round(b.y + Math.min(b.height, 24) / 2)
      }

      const winDisp = screen.getDisplayNearestPoint(winCenter)

      const wa = winDisp.workArea

      const hideZone = pt.y >= wa.y + EDGE_HIDE_PX

      const outsideWin = !isPointInBounds(pt.x, pt.y, b, 4)

      if (hideZone && outsideWin) setDockExpanded(false)
    }
  }, 120)
}

function persistDockWindowGeometry(win: BrowserWindow): void {
  if (!dockState.enabled) return

  const b = win.getBounds()

  if (dockState.expanded) {
    dockState.normalBounds = { ...b }
  } else {
    dockState.normalBounds = {
      ...dockState.normalBounds,
      x: b.x,
      width: b.width
    }
  }
}

/** 菜单「开启」贴边：用当前位置和尺寸直接进入收起细条 */
function enterDockModeFromManual(): void {
  if (!mainWindow) return

  const b = mainWindow.getBounds()

  const [nw, nh] = mainWindow.getMinimumSize()

  dockState.normalBounds = { ...b }

  dockState.normalMin = {

    width: nw || dockState.normalMin.width,

    height: nh || dockState.normalMin.height
  }

  dockState.enabled = true

  applyCollapsedBounds()

  startDockPoll()
}

function exitDockMode(): void {
  if (!mainWindow) return

  dockState.enabled = false

  dockState.expanded = true

  stopDockPoll()

  clearSnapHoldTimer()

  mainWindow.setAlwaysOnTop(false)

  mainWindow.setMinimumSize(dockState.normalMin.width, dockState.normalMin.height)

  mainWindow.setBounds(dockState.normalBounds)

  emitDockState()
}

function applyDockEnabled(enabled: boolean): void {
  if (!mainWindow) return

  if (enabled) {
    if (dockState.enabled) {
      emitDockState()

      return
    }

    enterDockModeFromManual()
  } else if (dockState.enabled) {
    exitDockMode()
  }
}

/**
 * 拖拽后若窗口停在顶部区域内超过 SNAP_HOLD_MS，则自动贴边收起。
 */
function scheduleSnapHoldCheck(): void {
  if (!mainWindow || dockState.enabled) return

  const checkB = mainWindow.getBounds()

  if (!isWindowNearTopForSnap(checkB)) return

  clearSnapHoldTimer()

  snapHoldTimer = setTimeout(() => {
    snapHoldTimer = null

    if (!mainWindow || dockState.enabled) return

    const b = mainWindow.getBounds()

    if (!isWindowNearTopForSnap(b)) return

    const [nw, nh] = mainWindow.getMinimumSize()

    dockState.normalBounds = { ...b }

    dockState.normalMin = {

      width: nw || dockState.normalMin.width,

      height: nh || dockState.normalMin.height
    }

    dockState.enabled = true

    applyCollapsedBounds()

    startDockPoll()
  }, SNAP_HOLD_MS)
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 400,
    height: 640,
    minWidth: 340,
    minHeight: 480,
    show: false,
    frame: false,
    transparent: true,
    title: 'TaskDesk',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow = win

  win.on('ready-to-show', () => {
    win.show()
  })

  const onPlacementMaybeChanged = (): void => {
    if (dockState.enabled || !mainWindow) return

    const b = mainWindow.getBounds()

    if (!isWindowNearTopForSnap(b)) clearSnapHoldTimer()
    else scheduleSnapHoldCheck()
  }

  win.on('move', () => {
    if (dockState.enabled) persistDockWindowGeometry(win)
    else onPlacementMaybeChanged()
  })

  win.on('moved', () => {
    if (dockState.enabled) persistDockWindowGeometry(win)
    else onPlacementMaybeChanged()
  })

  win.on('resize', () => {
    if (!dockState.enabled) {
      onPlacementMaybeChanged()

      return
    }

    if (!dockState.expanded) {
      const cur = win.getBounds()

      if (cur.height !== DOCK_STRIP_H) {
        win.setBounds(
          { x: cur.x, y: cur.y, width: cur.width, height: DOCK_STRIP_H },

          false
        )
      }
    }

    persistDockWindowGeometry(win)
  })

  win.on('closed', () => {
    stopDockPoll()
    clearSnapHoldTimer()
    destroyTray()
    mainWindow = null
  })

  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  win.webContents.once('did-finish-load', () => {
    emitDockState()
  })
}

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.taskdesk.app')
  }

  ipcMain.handle('notify', (_event, payload: { title: string; body: string }) => {
    if (!Notification.isSupported()) return false
    new Notification({ title: payload.title, body: payload.body }).show()
    return true
  })

  /** 收起细条时点菜单：展开为正常窗口（仍保持贴边模式） */

  ipcMain.handle('window:expandDockIfCollapsed', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return

    if (dockState.enabled && !dockState.expanded) setDockExpanded(true)
  })

  ipcMain.handle('window:setTopDock', (_e, opts: { enabled: boolean }) => {
    applyDockEnabled(opts.enabled)
    return { enabled: dockState.enabled, expanded: dockState.expanded }
  })

  ipcMain.handle('window:getTopDock', () => ({
    enabled: dockState.enabled,
    expanded: dockState.expanded
  }))

  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize()
  })

  ipcMain.handle('window:close', () => {
    mainWindow?.close()
  })

  ipcMain.handle('window:minimizeToTray', () => {
    if (!mainWindow) return
    ensureTray()
    mainWindow.hide()
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
