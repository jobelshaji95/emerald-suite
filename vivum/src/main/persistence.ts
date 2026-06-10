import { app } from 'electron'
import { promises as fs } from 'fs'
import { renameSync, writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'
import type { PetState, Settings } from '@core/types'
import { DEFAULT_SETTINGS } from '@core/types'

/**
 * Atomic JSON persistence (temp-file + rename) in the Electron userData dir.
 * One save file holds the pet + settings; debounced writes during play, a
 * synchronous write on quit so nothing is ever lost.
 */

interface SaveFile {
  version: 1
  pet: PetState | null
  settings: Settings
}

function saveDir(): string {
  return app.getPath('userData')
}

function savePath(): string {
  return join(saveDir(), 'vivum-save.json')
}

export function loadSave(): SaveFile {
  try {
    if (existsSync(savePath())) {
      const raw = readFileSync(savePath(), 'utf-8')
      const parsed = JSON.parse(raw) as SaveFile
      if (parsed.version === 1) {
        return { version: 1, pet: parsed.pet ?? null, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } }
      }
    }
  } catch (err) {
    // Corrupt save: keep it aside for recovery rather than overwriting.
    try {
      renameSync(savePath(), savePath() + `.corrupt-${Date.now()}`)
    } catch {
      /* nothing to preserve */
    }
    console.error('vivum: failed to load save, starting fresh', err)
  }
  return { version: 1, pet: null, settings: { ...DEFAULT_SETTINGS } }
}

let pendingWrite: NodeJS.Timeout | null = null
let latest: SaveFile | null = null

/** Debounced async save — call freely on every state change. */
export function scheduleSave(pet: PetState | null, settings: Settings): void {
  latest = { version: 1, pet, settings }
  if (pendingWrite) return
  pendingWrite = setTimeout(() => {
    pendingWrite = null
    if (latest) void writeAtomic(latest)
  }, 2000)
}

/** Synchronous save for app quit. */
export function saveNow(pet: PetState | null, settings: Settings): void {
  if (pendingWrite) {
    clearTimeout(pendingWrite)
    pendingWrite = null
  }
  latest = { version: 1, pet, settings }
  try {
    mkdirSync(saveDir(), { recursive: true })
    const tmp = savePath() + '.tmp'
    writeFileSync(tmp, JSON.stringify(latest), 'utf-8')
    renameSync(tmp, savePath())
  } catch (err) {
    console.error('vivum: save failed', err)
  }
}

async function writeAtomic(data: SaveFile): Promise<void> {
  try {
    await fs.mkdir(saveDir(), { recursive: true })
    const tmp = savePath() + '.tmp'
    await fs.writeFile(tmp, JSON.stringify(data), 'utf-8')
    await fs.rename(tmp, savePath())
  } catch (err) {
    console.error('vivum: save failed', err)
  }
}
