import type { LifeStage } from './types'
import { MS_PER_GAME_DAY } from './types'

/**
 * Lifecycle (GDD §4.5): pets age in in-game days from the moment they hatch.
 * Each stage shifts learning speed, energy and voice.
 */

export function ageDays(hatchedAt: number | null, now: number): number {
  if (hatchedAt === null) return 0
  return Math.max(0, (now - hatchedAt) / MS_PER_GAME_DAY)
}

export function lifeStage(hatchedAt: number | null, now: number): LifeStage {
  if (hatchedAt === null) return 'egg'
  const days = ageDays(hatchedAt, now)
  if (days <= 7) return 'hatchling'
  if (days <= 30) return 'juvenile'
  if (days <= 180) return 'adult'
  return 'elder'
}

/**
 * Hatchlings learn fast (GDD risk mitigation: behavior must visibly shift in
 * the first session); elders are settled. Stubbornness applies on top.
 */
export const STAGE_LEARNING_MULT: Record<LifeStage, number> = {
  egg: 0,
  hatchling: 5,
  juvenile: 2.5,
  adult: 1,
  elder: 0.5
}

export const STAGE_LABELS: Record<LifeStage, string> = {
  egg: 'Egg',
  hatchling: 'Hatchling',
  juvenile: 'Juvenile',
  adult: 'Adult',
  elder: 'Elder'
}
