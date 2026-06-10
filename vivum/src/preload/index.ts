import { contextBridge, ipcRenderer } from 'electron'
import type {
  ActionId,
  DialogueLine,
  InteractionType,
  Milestone,
  Settings,
  StateSnapshot
} from '../core/types'

/** Typed, isolated bridge — the renderer sees only this surface. */
const api = {
  getState: (): Promise<StateSnapshot | null> => ipcRenderer.invoke('vivum:get-state'),
  nameSuggestion: (): Promise<string> => ipcRenderer.invoke('vivum:name-suggestion'),
  willComeWhenCalled: (): Promise<boolean> => ipcRenderer.invoke('vivum:will-come'),
  debugBrain: (): Promise<Record<ActionId, number> | null> => ipcRenderer.invoke('vivum:debug-brain'),

  createEgg: (seed?: number): void => ipcRenderer.send('vivum:create-egg', seed),
  hatch: (): void => ipcRenderer.send('vivum:hatch'),
  setName: (name: string): void => ipcRenderer.send('vivum:set-name', name),
  interact: (type: InteractionType): void => ipcRenderer.send('vivum:interact', type),
  updateSettings: (patch: Partial<Settings>): void => ipcRenderer.send('vivum:update-settings', patch),
  hideWindow: (): void => ipcRenderer.send('vivum:hide'),

  onState: (cb: (snap: StateSnapshot) => void): (() => void) => {
    const handler = (_e: unknown, snap: StateSnapshot): void => cb(snap)
    ipcRenderer.on('vivum:state', handler)
    return () => ipcRenderer.removeListener('vivum:state', handler)
  },
  onDialogue: (cb: (line: DialogueLine) => void): (() => void) => {
    const handler = (_e: unknown, line: DialogueLine): void => cb(line)
    ipcRenderer.on('vivum:dialogue', handler)
    return () => ipcRenderer.removeListener('vivum:dialogue', handler)
  },
  onMilestones: (cb: (ms: Milestone[]) => void): (() => void) => {
    const handler = (_e: unknown, ms: Milestone[]): void => cb(ms)
    ipcRenderer.on('vivum:milestones', handler)
    return () => ipcRenderer.removeListener('vivum:milestones', handler)
  },
  onWelcomeBack: (cb: (info: { awayHours: number }) => void): (() => void) => {
    const handler = (_e: unknown, info: { awayHours: number }): void => cb(info)
    ipcRenderer.on('vivum:welcome-back', handler)
    return () => ipcRenderer.removeListener('vivum:welcome-back', handler)
  }
}

export type VivumApi = typeof api

contextBridge.exposeInMainWorld('vivum', api)
