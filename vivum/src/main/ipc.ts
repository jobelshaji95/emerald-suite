import { BrowserWindow, ipcMain } from 'electron'
import type { InteractionType, Settings } from '@core/types'
import type { Simulation } from './simulation'

/** Wire the renderer's semantic events to the simulation. */
export function registerIpc(
  sim: Simulation,
  getWindow: () => BrowserWindow | null,
  applyWindowSettings: (s: Settings) => void
): void {
  ipcMain.handle('vivum:get-state', () => sim.snapshot())
  ipcMain.handle('vivum:name-suggestion', () => sim.nameSuggestion())
  ipcMain.handle('vivum:will-come', () => sim.willComeWhenCalled())
  ipcMain.handle('vivum:debug-brain', () => sim.debugBrain())

  ipcMain.on('vivum:create-egg', (_e, seed?: number) => sim.createEgg(seed))
  ipcMain.on('vivum:hatch', () => sim.hatch())
  ipcMain.on('vivum:set-name', (_e, name: string) => sim.setName(String(name)))
  ipcMain.on('vivum:interact', (_e, type: InteractionType) => sim.interact(type))
  ipcMain.on('vivum:update-settings', (_e, patch: Partial<Settings>) => {
    sim.updateSettings(patch)
    applyWindowSettings(sim.getSettings())
  })
  ipcMain.on('vivum:hide', () => getWindow()?.hide())
}

/** Broadcast helpers used by the simulation event callbacks. */
export function sendToRenderer(win: BrowserWindow | null, channel: string, payload: unknown): void {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload)
}
