import { describe, expect, it } from 'vitest'
import { decayNeeds, tickEnergy } from '@core/needs'
import { deriveMood, updateNeglect, wellbeing } from '@core/mood'
import { ageDays, lifeStage } from '@core/lifecycle'
import { effectiveLearningRate, neglectPenalty, rewardFor } from '@core/rewards'
import { createPet } from '@core/pet'
import { MS_PER_GAME_DAY, TIME_SCALE, type Needs, type Traits } from '@core/types'

const NEUTRAL: Traits = {
  curiosity: 0.5,
  sociability: 0.5,
  fearThreshold: 0.5,
  energyDrive: 0.5,
  stubbornness: 0.5,
  expressiveness: 0.5
}

describe('needs decay (GDD §4.1, demo time scale)', () => {
  const full: Needs = { hunger: 100, boredom: 100, social: 100 }

  it('decays at scaled GDD rates: 1 / 1.5 / 0.8 units per game-hour', () => {
    const oneGameHourMs = 3_600_000 / TIME_SCALE
    const after = decayNeeds(full, oneGameHourMs, 'adult', false)
    expect(after.hunger).toBeCloseTo(99, 5)
    expect(after.boredom).toBeCloseTo(98.5, 5)
    expect(after.social).toBeCloseTo(99.2, 5)
  })

  it('hatchling boredom decays 1.5x faster (bonding window)', () => {
    const oneGameHourMs = 3_600_000 / TIME_SCALE
    const adult = decayNeeds(full, oneGameHourMs, 'adult', false)
    const hatchling = decayNeeds(full, oneGameHourMs, 'hatchling', false)
    expect(100 - hatchling.boredom).toBeCloseTo((100 - adult.boredom) * 1.5, 5)
  })

  it('clamps at zero and pauses in low-maintenance mode / egg stage', () => {
    const after = decayNeeds({ hunger: 0.5, boredom: 0.5, social: 0.5 }, 100 * 3_600_000, 'adult', false)
    expect(after.hunger).toBe(0)
    expect(decayNeeds(full, 3_600_000, 'adult', true)).toEqual(full)
    expect(decayNeeds(full, 3_600_000, 'egg', false)).toEqual(full)
  })

  it('energy drains awake, recovers asleep', () => {
    const oneGameHourMs = 3_600_000 / TIME_SCALE
    expect(tickEnergy(50, oneGameHourMs, false)).toBeLessThan(50)
    expect(tickEnergy(50, oneGameHourMs, true)).toBeGreaterThan(50)
  })
})

describe('mood derivation (GDD §4.2)', () => {
  it('maps need levels to mood states', () => {
    expect(deriveMood({ hunger: 80, boredom: 75, social: 90 }, false)).toBe('thriving')
    expect(deriveMood({ hunger: 50, boredom: 60, social: 45 }, false)).toBe('content')
    expect(deriveMood({ hunger: 35, boredom: 60, social: 45 }, false)).toBe('needy')
    expect(deriveMood({ hunger: 15, boredom: 60, social: 45 }, false)).toBe('stressed')
    expect(deriveMood({ hunger: 80, boredom: 75, social: 90 }, true)).toBe('neglected')
  })

  it('neglect latches after 12 game-hours critical and damages trust', () => {
    const now = 1_000_000_000
    const pet = {
      needs: { hunger: 5, boredom: 50, social: 50 },
      criticalSince: {},
      neglected: false,
      trust: 0.8
    }
    const first = updateNeglect(pet, now)
    expect(first.neglected).toBe(false)
    expect(first.criticalSince.hunger).toBe(now)

    const twelveGameHours = (12 * 3_600_000) / TIME_SCALE
    const later = updateNeglect({ ...pet, criticalSince: first.criticalSince }, now + twelveGameHours)
    expect(later.neglected).toBe(true)
    expect(later.trust).toBeCloseTo(0.5)
  })

  it('neglect clears only after sustained recovery (all needs > 40)', () => {
    const now = 0
    const stillLow = updateNeglect(
      { needs: { hunger: 45, boredom: 35, social: 50 }, criticalSince: {}, neglected: true, trust: 0.4 },
      now
    )
    expect(stillLow.neglected).toBe(true)
    const recovered = updateNeglect(
      { needs: { hunger: 45, boredom: 55, social: 50 }, criticalSince: {}, neglected: true, trust: 0.4 },
      now
    )
    expect(recovered.neglected).toBe(false)
  })

  it('wellbeing is the mean of needs', () => {
    expect(wellbeing({ hunger: 30, boredom: 60, social: 90 })).toBe(60)
  })
})

describe('lifecycle (GDD §4.5)', () => {
  it('progresses through stages by in-game days', () => {
    const hatched = 0
    expect(lifeStage(null, 0)).toBe('egg')
    expect(lifeStage(hatched, 1 * MS_PER_GAME_DAY)).toBe('hatchling')
    expect(lifeStage(hatched, 8 * MS_PER_GAME_DAY)).toBe('juvenile')
    expect(lifeStage(hatched, 31 * MS_PER_GAME_DAY)).toBe('adult')
    expect(lifeStage(hatched, 181 * MS_PER_GAME_DAY)).toBe('elder')
    expect(ageDays(hatched, 10 * MS_PER_GAME_DAY)).toBeCloseTo(10)
  })
})

describe('reward table (GDD §4.4)', () => {
  const hungry: Needs = { hunger: 30, boredom: 60, social: 60 }
  const full: Needs = { hunger: 85, boredom: 60, social: 60 }

  it('feeding a hungry pet rewards +0.8; a full pet −0.3', () => {
    expect(rewardFor('feed', hungry, 80, NEUTRAL)).toEqual({ reward: 0.8, action: 'eat' })
    expect(rewardFor('feed', full, 80, NEUTRAL)).toEqual({ reward: -0.3, action: 'eat' })
  })

  it('playing tired is unpleasant; playing bored is great', () => {
    const bored: Needs = { hunger: 60, boredom: 30, social: 60 }
    expect(rewardFor('ball-play', bored, 10, NEUTRAL)).toEqual({ reward: -0.2, action: 'play' })
    const r = rewardFor('ball-play', bored, 80, NEUTRAL)!
    expect(r.reward).toBeCloseTo(0.7)
  })

  it('genome scales rewards: sociable pets value strokes more', () => {
    const lonely: Needs = { hunger: 60, boredom: 60, social: 20 }
    const social = rewardFor('stroke', lonely, 80, { ...NEUTRAL, sociability: 1 })!
    const aloof = rewardFor('stroke', lonely, 80, { ...NEUTRAL, sociability: 0 })!
    expect(social.reward).toBeGreaterThan(aloof.reward)
  })

  it('ignoring 4+ game-hours triggers the −0.4 penalty', () => {
    const fourGameHours = (4 * 3_600_000) / TIME_SCALE
    expect(neglectPenalty(0, fourGameHours)).toEqual({ reward: -0.4, action: 'approach' })
    expect(neglectPenalty(0, fourGameHours - 1)).toBeNull()
  })

  it('stubbornness slows the learning rate', () => {
    expect(effectiveLearningRate(1, 0.9)).toBeLessThan(effectiveLearningRate(1, 0.1))
    expect(effectiveLearningRate(5, 0.5)).toBeCloseTo(effectiveLearningRate(1, 0.5) * 5)
  })
})

describe('pet creation', () => {
  it('newborn starts in egg with mid-range needs and a reproducible identity', () => {
    const pet = createPet(1234, 0)
    expect(pet.hatchedAt).toBeNull()
    expect(pet.name).toBeNull()
    expect(pet.needs.hunger).toBe(55)
    expect(pet.dna).toMatch(/^VIV-/)
    expect(createPet(1234, 0).genome).toEqual(pet.genome)
  })

  it('fearful pets start with lower trust', () => {
    // Find seeds with contrasting fear and compare their starting trust.
    let fearful = createPet(1, 0)
    let brave = createPet(1, 0)
    for (let seed = 1; seed < 400; seed++) {
      const p = createPet(seed, 0)
      if (p.traits.fearThreshold > fearful.traits.fearThreshold) fearful = p
      if (p.traits.fearThreshold < brave.traits.fearThreshold) brave = p
    }
    expect(fearful.trust).toBeLessThan(brave.trust)
  })
})
