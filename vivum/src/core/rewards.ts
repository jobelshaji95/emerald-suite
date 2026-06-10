import type { ActionId, InteractionType, Needs, Traits } from './types'
import { TIME_SCALE } from './types'

/**
 * Reward signals (GDD §4.4 table), scaled by genome ("nature" modulating how
 * "nurture" lands). Each player interaction maps to the brain action it
 * reinforces, so care visibly reshapes autonomous behavior.
 */

export interface RewardResult {
  reward: number
  /** Which brain output this experience teaches. */
  action: ActionId
}

const IGNORE_THRESHOLD_MS = (4 * 3_600_000) / TIME_SCALE // "4+ hours" in demo time

export function rewardFor(
  type: InteractionType,
  needs: Needs,
  energy: number,
  traits: Traits
): RewardResult | null {
  switch (type) {
    case 'feed':
      if (needs.hunger < 40) return { reward: 0.8, action: 'eat' }
      if (needs.hunger > 70) return { reward: -0.3, action: 'eat' }
      return { reward: 0.3, action: 'eat' }
    case 'feed-refused':
      // The pet turned food down — mild signal against eating when full.
      return { reward: -0.1, action: 'eat' }
    case 'ball-play': {
      if (energy < 20) return { reward: -0.2, action: 'play' }
      const base = needs.boredom < 40 ? 0.7 : 0.3
      // Curious pets get extra joy from play and novelty.
      return { reward: base * (0.8 + 0.4 * traits.curiosity), action: 'play' }
    }
    case 'stroke': {
      const base = needs.social < 40 ? 0.6 : 0.25
      // Sociable pets soak up contact; it shapes them faster.
      return { reward: base * (0.8 + 0.4 * traits.sociability), action: 'approach' }
    }
    case 'call':
      return { reward: 0.2 * (0.8 + 0.4 * traits.sociability), action: 'approach' }
    case 'nap':
      // Completed rest is its own quiet reward.
      return { reward: 0.3, action: 'sleep' }
    default:
      return null
  }
}

/** GDD: ignoring the pet for 4+ hours → −0.4 applied on next interaction. */
export function neglectPenalty(lastInteractionAt: number, now: number): RewardResult | null {
  if (now - lastInteractionAt >= IGNORE_THRESHOLD_MS) {
    return { reward: -0.4, action: 'approach' }
  }
  return null
}

/**
 * Effective learning rate: stage multiplier × inverse stubbornness.
 * Low stubbornness = fast learner; high = deeply ingrained habits (GDD §4.3).
 */
export function effectiveLearningRate(stageMult: number, stubbornness: number): number {
  const BASE_LR = 0.05
  return BASE_LR * stageMult * (1.3 - stubbornness)
}
