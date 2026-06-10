import { app, BrowserWindow, Menu, screen, Tray } from 'electron'
import { join } from 'path'
import type { Settings } from '@core/types'
import { maybeRunAutopilot } from './autopilot'
import { createVivumIcon } from './icon'
import { registerIpc, sendToRenderer } from './ipc'
import { Simulation } from './simulation'

/**
 * Vivum desktop shell (GDD Phase 1): a frameless, always-on-top, transparent
 * sidebar window docked to a screen edge, with a tray icon for show/hide/quit.
 * The simulation keeps running while the window is hidden.
 */

let win: BrowserWindow | null = null
let tray: Tray | null = null
let sim: Simulation

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    win?.show()
    win?.focus()
  })
}

function createWindow(settings: Settings): void {
  const { workArea } = screen.getPrimaryDisplay()
  const width = Math.max(340, Math.min(560, settings.width))
  const height = Math.min(720, workArea.height - 24)

  win = new BrowserWindow({
    width,
    height,
    x: settings.side === 'right' ? workArea.x + workArea.width - width - 8 : workArea.x + 8,
    y: workArea.y + Math.round((workArea.height - height) / 2),
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    icon: createVivumIcon(64),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  win.setAlwaysOnTop(true, 'floating')
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false })
  win.setOpacity(settings.opacity)

  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  win.on('closed', () => (win = null))
}

function applyWindowSettings(settings: Settings): void {
  if (!win) return
  const { workArea } = screen.getPrimaryDisplay()
  const width = Math.max(340, Math.min(560, settings.width))
  const [, height] = win.getSize()
  win.setSize(width, height)
  win.setPosition(
    settings.side === 'right' ? workArea.x + workArea.width - width - 8 : workArea.x + 8,
    win.getPosition()[1]
  )
  win.setOpacity(settings.opacity)
}

function createTray(): void {
  tray = new Tray(createVivumIcon(process.platform === 'darwin' ? 18 : 16))
  tray.setToolTip('Vivum — your pet is here')
  const menu = Menu.buildFromTemplate([
    { label: 'Show Vivum', click: () => win?.show() },
    { label: 'Hide Vivum', click: () => win?.hide() },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit()
      }
    }
  ])
  tray.setContextMenu(menu)
  tray.on('click', () => {
    if (win?.isVisible()) win.hide()
    else win?.show()
  })
}

app.whenReady().then(() => {
  sim = new Simulation({
    onState: (snap) => sendToRenderer(win, 'vivum:state', snap),
    onDialogue: (line) => sendToRenderer(win, 'vivum:dialogue', line),
    onMilestones: (ms) => sendToRenderer(win, 'vivum:milestones', ms),
    onWelcomeBack: (info) => sendToRenderer(win, 'vivum:welcome-back', info)
  })
  sim.start()

  createWindow(sim.getSettings())
  createTray()
  registerIpc(sim, () => win, applyWindowSettings)
  maybeRunAutopilot(() => win, sim)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow(sim.getSettings())
    else win?.show()
  })
})

// Closing the window hides the pet; the tray keeps the sim alive.
app.on('window-all-closed', () => {
  // intentionally do not quit — Vivum lives in the tray
})

app.on('before-quit', () => {
  sim?.stop()
})
