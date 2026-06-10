import type { LifeStage, NeedId, Needs } from './types'
import { TIME_SCALE } from './types'

/**
 * Needs (GDD §4.1): satisfaction meters 0–100 decaying continuously in real
 * time, including while the app is closed (offline catch-up on launch).
 * Base rates are the GDD's units/hour, multiplied by the demo TIME_SCALE.
 */

export const BASE_DECAY_PER_HOUR: Record<NeedId, number> = {
  hunger: 1.0,
  boredom: 1.5,
  social: 0.8
}

/** Hatchlings get bored fastest (GDD §4.5 — critical bonding window). */
const STAGE_BOREDOM_MULT: Record<LifeStage, number> = {
  egg: 0,
  hatchling: 1.5,
  juvenile: 1.2,
  adult: 1.0,
  elder: 0.7
}

export function decayNeeds(needs: Needs, elapsedMs: number, stage: LifeStage, paused: boolean): Needs {
  if (paused || stage === 'egg' || elapsedMs <= 0) return { ...needs }
  const hours = (elapsedMs / 3_600_000) * TIME_SCALE
  return {
    hunger: clampNeed(needs.hunger - BASE_DECAY_PER_HOUR.hunger * hours),
    boredom: clampNeed(needs.boredom - BASE_DECAY_PER_HOUR.boredom * STAGE_BOREDOM_MULT[stage] * hours),
    social: clampNeed(needs.social - BASE_DECAY_PER_HOUR.social * hours)
  }
}

export function clampNeed(v: number): number {
  return Math.min(100, Math.max(0, v))
}

/** Need restoration amounts per interaction. Tuned for visible, satisfying feedback. */
export const RESTORE = {
  feed: 35,
  ballPlay: 30,
  stroke: 12,
  call: 4
} as const

export function lowestNeed(needs: Needs): NeedId {
  let low: NeedId = 'hunger'
  for (const k of ['boredom', 'social'] as NeedId[]) {
    if (needs[k] < needs[low]) low = k
  }
  return low
}

/**
 * Energy is internal (not a player-facing meter). Drains while awake, recovers
 * while sleeping. energyDrive shifts how readily the pet seeks rest.
 */
export function tickEnergy(energy: number, elapsedMs: number, sleeping: boolean): number {
  const hours = (elapsedMs / 3_600_000) * TIME_SCALE
  const delta = sleeping ? +25 * hours : -4 * hours
  return Math.min(100, Math.max(0, energy + delta))
}
