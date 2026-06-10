import { describe, expect, it } from 'vitest'
import {
  WEIGHT_COUNT,
  actionProbabilities,
  forward,
  initBrain,
  reinforce,
  selectAction,
  type BrainInputs
} from '@core/brain'
import { mulberry32 } from '@core/rng'

const HUNGRY: BrainInputs = {
  hunger: 0.15,
  boredom: 0.6,
  social: 0.6,
  fearThreshold: 0.3,
  energy: 0.7,
  timeOfDay: 0.5,
  visitorPresence: 0
}

describe('brain', () => {
  it('initializes the expected weight count, deterministically', () => {
    const w = initBrain(1)
    expect(w).toHaveLength(WEIGHT_COUNT)
    expect(initBrain(1)).toEqual(w)
    expect(initBrain(2)).not.toEqual(w)
  })

  it('outputs a valid probability distribution', () => {
    const { probs } = forward(initBrain(3), HUNGRY)
    expect(probs).toHaveLength(6)
    const sum = probs.reduce((a, b) => a + b, 0)
    expect(sum).toBeCloseTo(1, 6)
    for (const p of probs) expect(p).toBeGreaterThan(0)
  })

  it('learning: rewarding "eat" when hungry raises P(eat) in that state', () => {
    const w = initBrain(4)
    const before = actionProbabilities(w, HUNGRY).eat
    for (let i = 0; i < 20; i++) reinforce(w, HUNGRY, 'eat', 0.8, 0.05)
    const after = actionProbabilities(w, HUNGRY).eat
    expect(after).toBeGreaterThan(before)
  })

  it('learning: negative reward suppresses the punished action', () => {
    const w = initBrain(5)
    const before = actionProbabilities(w, HUNGRY).flee
    for (let i = 0; i < 20; i++) reinforce(w, HUNGRY, 'flee', -0.5, 0.05)
    const after = actionProbabilities(w, HUNGRY).flee
    expect(after).toBeLessThan(before)
  })

  it('higher learning rate (hatchling) shifts behavior faster than lower (stubborn adult)', () => {
    const fast = initBrain(6)
    const slow = initBrain(6)
    for (let i = 0; i < 10; i++) {
      reinforce(fast, HUNGRY, 'eat', 0.8, 0.1)
      reinforce(slow, HUNGRY, 'eat', 0.8, 0.01)
    }
    const gainFast = actionProbabilities(fast, HUNGRY).eat
    const gainSlow = actionProbabilities(slow, HUNGRY).eat
    expect(gainFast).toBeGreaterThan(gainSlow)
  })

  it('softmax sampling follows the distribution but keeps rare actions possible', () => {
    const w = initBrain(7)
    for (let i = 0; i < 60; i++) reinforce(w, HUNGRY, 'eat', 0.9, 0.1)
    const rng = mulberry32(99)
    const counts: Record<string, number> = {}
    for (let i = 0; i < 2000; i++) {
      const a = selectAction(w, HUNGRY, rng)
      counts[a] = (counts[a] ?? 0) + 1
    }
    expect(counts.eat).toBeGreaterThan(800) // trained action dominates
    expect(Object.keys(counts).length).toBeGreaterThan(1) // others still occur
  })

  it('weights stay finite after sustained training', () => {
    const w = initBrain(8)
    for (let i = 0; i < 500; i++) reinforce(w, HUNGRY, 'eat', 0.8, 0.25)
    for (const v of w) expect(Number.isFinite(v)).toBe(true)
  })
})
