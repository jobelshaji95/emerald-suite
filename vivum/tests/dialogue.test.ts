import { describe, expect, it } from 'vitest'
import { generateLine, idleVocalizeIntervalMs, type DialogueContext } from '@core/dialogue'
import { mulberry32 } from '@core/rng'
import type { Traits } from '@core/types'

const NEUTRAL: Traits = {
  curiosity: 0.5,
  sociability: 0.5,
  fearThreshold: 0.5,
  energyDrive: 0.5,
  stubbornness: 0.5,
  expressiveness: 0.5
}

function ctx(overrides: Partial<DialogueContext> = {}): DialogueContext {
  return {
    name: 'Mochi',
    mood: 'content',
    stage: 'juvenile',
    traits: NEUTRAL,
    needs: { hunger: 60, boredom: 60, social: 60 },
    timeOfDay: 0.5,
    event: 'idle',
    memories: [],
    recentLines: [],
    rng: mulberry32(1),
    ...overrides
  }
}

describe('local dialogue engine', () => {
  it('produces a line for every event type at every stage', () => {
    const events = [
      'hatched', 'greeting', 'welcome-back', 'fed', 'refused-food', 'stroked',
      'ball', 'called', 'woke', 'idle', 'hungry', 'bored', 'lonely', 'night', 'milestone'
    ] as const
    for (const stage of ['hatchling', 'juvenile', 'adult', 'elder'] as const) {
      for (const event of events) {
        const line = generateLine(ctx({ event, stage }))
        expect(line, `${stage}/${event}`).toBeTruthy()
      }
    }
  })

  it('hatchlings babble; adults speak in sentences', () => {
    const rng = mulberry32(7)
    const young = new Set<string>()
    const grown = new Set<string>()
    for (let i = 0; i < 40; i++) {
      young.add(generateLine(ctx({ event: 'fed', stage: 'hatchling', rng }))!)
      grown.add(generateLine(ctx({ event: 'fed', stage: 'adult', rng }))!)
    }
    // No overlap between the hatchling and grown registers for the same event.
    for (const l of young) expect(grown.has(l)).toBe(false)
  })

  it('weaves shared memories into {memory} templates', () => {
    const line = generateLine(
      ctx({
        event: 'idle',
        stage: 'adult',
        traits: { ...NEUTRAL, curiosity: 0.2, expressiveness: 0.9 },
        memories: [{ text: 'our first game of ball', at: 0 }],
        rng: () => 0.99 // deterministically lands on the last candidate
      })
    )
    expect(line).toBeTruthy()
    expect(line).not.toContain('{memory}')
    expect(line).not.toContain('{name}')
  })

  it('avoids repeating recent lines when alternatives exist', () => {
    const rng = mulberry32(3)
    const first = generateLine(ctx({ event: 'ball', rng }))!
    const second = generateLine(ctx({ event: 'ball', rng, recentLines: [first] }))!
    expect(second).not.toBe(first)
  })

  it('neglected pets greet coldly', () => {
    const rng = mulberry32(5)
    const lines = new Set<string>()
    for (let i = 0; i < 30; i++) {
      lines.add(generateLine(ctx({ event: 'greeting', mood: 'neglected', stage: 'adult', rng }))!)
    }
    // Cold corpus only — never the warm thriving greetings.
    expect(lines.has('There you are. The light is nice today.')).toBe(false)
  })

  it('expressive pets vocalize more often; stressed/thriving moods are chattier', () => {
    const quiet = idleVocalizeIntervalMs({ ...NEUTRAL, expressiveness: 0.1 }, 'content')
    const chatty = idleVocalizeIntervalMs({ ...NEUTRAL, expressiveness: 0.9 }, 'content')
    expect(chatty).toBeLessThan(quiet)
    expect(idleVocalizeIntervalMs(NEUTRAL, 'thriving')).toBeLessThan(idleVocalizeIntervalMs(NEUTRAL, 'content'))
  })
})
