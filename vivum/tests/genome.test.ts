import { describe, expect, it } from 'vitest'
import {
  GENOME_SIZE,
  createGenome,
  dnaString,
  dominantTrait,
  extractPalette,
  extractTraits,
  seedFromDna,
  suggestName
} from '@core/genome'

describe('genome', () => {
  it('creates a 32-float genome in [0,1)', () => {
    const g = createGenome(42)
    expect(g).toHaveLength(GENOME_SIZE)
    for (const v of g) {
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('is deterministic per seed and distinct across seeds', () => {
    expect(createGenome(7)).toEqual(createGenome(7))
    expect(createGenome(7)).not.toEqual(createGenome(8))
  })

  it('extracts six named traits in range', () => {
    const t = extractTraits(createGenome(123))
    const values = Object.values(t)
    expect(values).toHaveLength(6)
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
    }
  })

  it('DNA string round-trips back to the seed', () => {
    for (const seed of [0, 1, 42, 0xdeadbeef, 4294967295]) {
      const dna = dnaString(seed)
      expect(dna).toMatch(/^VIV-[ACGTKMRSWY]{5}-[ACGTKMRSWY]{5}$/)
      expect(seedFromDna(dna)).toBe(seed >>> 0)
    }
  })

  it('rejects malformed DNA', () => {
    expect(seedFromDna('VIV-AAAAA-AAAA')).toBeNull()
    expect(seedFromDna('nonsense')).toBeNull()
  })

  it('suggests deterministic, trait-flavored names', () => {
    const g = createGenome(99)
    const t = extractTraits(g)
    const name = suggestName(99, t)
    expect(name.length).toBeGreaterThan(1)
    expect(suggestName(99, t)).toBe(name)
  })

  it('palette derives hue and pattern from genome', () => {
    const p = extractPalette(createGenome(5))
    expect(p.hue).toBeGreaterThanOrEqual(0)
    expect(p.hue).toBeLessThanOrEqual(360)
    expect(['plain', 'spots', 'stripes', 'gradient']).toContain(p.pattern)
  })

  it('identifies the dominant trait', () => {
    const t = {
      curiosity: 0.9,
      sociability: 0.1,
      fearThreshold: 0.2,
      energyDrive: 0.3,
      stubbornness: 0.4,
      expressiveness: 0.5
    }
    expect(dominantTrait(t)).toBe('curiosity')
  })
})
