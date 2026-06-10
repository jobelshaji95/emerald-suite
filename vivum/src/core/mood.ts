import type { Mood, NeedId, Needs, PetState } from './types'
import { TIME_SCALE } from './types'

/**
 * Mood (GDD §4.2) is derived from need levels. Neglect latches: any need
 * critical (<10) for 12+ in-game hours produces a persistent behavioral
 * shift — the pet may avoid the player even after care resumes.
 */

const NEGLECT_HOLD_MS = (12 * 3_600_000) / TIME_SCALE

export function deriveMood(needs: Needs, neglected: boolean): Mood {
  const values = [needs.hunger, needs.boredom, needs.social]
  if (neglected) return 'neglected'
  if (values.some((v) => v < 20)) return 'stressed'
  if (values.some((v) => v < 40)) return 'needy'
  if (values.every((v) => v > 70)) return 'thriving'
  return 'content'
}

/** Track when each need crossed into critical range; latch neglect after 12h held. */
export function updateNeglect(
  pet: Pick<PetState, 'needs' | 'criticalSince' | 'neglected' | 'trust'>,
  now: number
): { criticalSince: Partial<Record<NeedId, number>>; neglected: boolean; trust: number } {
  const criticalSince: Partial<Record<NeedId, number>> = { ...pet.criticalSince }
  let neglected = pet.neglected
  let trust = pet.trust

  for (const k of ['hunger', 'boredom', 'social'] as NeedId[]) {
    if (pet.needs[k] < 10) {
      criticalSince[k] = criticalSince[k] ?? now
      if (now - criticalSince[k]! >= NEGLECT_HOLD_MS && !neglected) {
        neglected = true
        trust = Math.max(0, trust - 0.3) // the relationship takes real damage
      }
    } else {
      delete criticalSince[k]
    }
  }

  // Recovery: neglect clears only once every need is back above 40 —
  // the pet warms back up after sustained care, not a single snack.
  if (neglected && pet.needs.hunger > 40 && pet.needs.boredom > 40 && pet.needs.social > 40) {
    neglected = false
  }

  return { criticalSince, neglected, trust }
}

/** Overall wellbeing 0–100 for the mood history sparkline. */
export function wellbeing(needs: Needs): number {
  return Math.round((needs.hunger + needs.boredom + needs.social) / 3)
}

export const MOOD_LABELS: Record<Mood, string> = {
  thriving: 'Thriving',
  content: 'Content',
  needy: 'Needy',
  stressed: 'Stressed',
  neglected: 'Withdrawn'
}
