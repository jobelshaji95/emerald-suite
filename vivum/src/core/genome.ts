import { hashString, mulberry32, pick, type Rng } from './rng'
import type { Palette, TraitId, Traits } from './types'
import { TRAITS } from './types'

/**
 * Genetics (GDD §4.3): every pet is born with a fixed 32-float genome.
 * Genes 0–5 map directly to the six named traits (uniform spread keeps the
 * population diverse), genes 6–29 are latent (reserved for breeding/visuals
 * in future versions), genes 30–31 seed the visual palette.
 */

export const GENOME_SIZE = 32

export function createGenome(seed: number): number[] {
  const rng = mulberry32(seed)
  return Array.from({ length: GENOME_SIZE }, () => rng())
}

export function extractTraits(genome: number[]): Traits {
  const t = {} as Traits
  TRAITS.forEach((trait, i) => {
    t[trait] = round3(genome[i])
  })
  return t
}

export function extractPalette(genome: number[]): Palette {
  const hue = Math.round(genome[30] * 360)
  const patterns: Palette['pattern'][] = ['plain', 'spots', 'stripes', 'gradient']
  return {
    hue,
    accentHue: (hue + 137) % 360, // golden-angle offset: always harmonious
    pattern: patterns[Math.floor(genome[31] * patterns.length) % patterns.length]
  }
}

/** Human-readable trait labels for the profile screen. */
export const TRAIT_LABELS: Record<TraitId, string> = {
  curiosity: 'Curiosity',
  sociability: 'Sociability',
  fearThreshold: 'Fearfulness',
  energyDrive: 'Energy',
  stubbornness: 'Stubbornness',
  expressiveness: 'Expressiveness'
}

/** DNA string — shareable, fully reconstructs the pet's nature (it encodes the seed). */
export function dnaString(seed: number): string {
  const alphabet = 'ACGTKMRSWY' // nucleotide-flavored base-10 alphabet
  let n = seed >>> 0
  let out = ''
  for (let i = 0; i < 10; i++) {
    out = alphabet[n % 10] + out
    n = Math.floor(n / 10)
  }
  return `VIV-${out.slice(0, 5)}-${out.slice(5)}`
}

export function seedFromDna(dna: string): number | null {
  const alphabet = 'ACGTKMRSWY'
  const m = dna.trim().toUpperCase().match(/^VIV-([ACGTKMRSWY]{5})-([ACGTKMRSWY]{5})$/)
  if (!m) return null
  let n = 0
  for (const ch of m[1] + m[2]) n = n * 10 + alphabet.indexOf(ch)
  return n >>> 0
}

/**
 * Procedural naming (GDD Phase 3): syllables flavored by the dominant trait,
 * so a fearful pet sounds soft and a bold one sounds punchy.
 */
const SYLLABLES: Record<TraitId, string[][]> = {
  curiosity: [
    ['Pip', 'Kee', 'Noo', 'Zee', 'Wim', 'Que'],
    ['per', 'ka', 'dle', 'zle', 'bit', 'rio']
  ],
  sociability: [
    ['Mo', 'Bo', 'Lu', 'Coco', 'Pal', 'Mi'],
    ['chi', 'ble', 'lu', 'mo', 'ly', 'lo']
  ],
  fearThreshold: [
    ['Wis', 'Fen', 'Mou', 'Shy', 'Vel', 'Hush'],
    ['per', 'nel', 'se', 'la', 'vet', 'ling']
  ],
  energyDrive: [
    ['Zip', 'Dash', 'Bol', 'Rocket', 'Tig', 'Jet'],
    ['po', 'er', 't', 'o', 'gy', 'ta']
  ],
  stubbornness: [
    ['Brum', 'Gus', 'Tank', 'Rook', 'Bram', 'Stub'],
    ['ble', 'to', 'er', 'ie', 'ble', 's']
  ],
  expressiveness: [
    ['Tril', 'Echo', 'Mel', 'Chir', 'Aria', 'Hum'],
    ['la', '', 'ody', 'py', '', 'mer']
  ]
}

export function dominantTrait(traits: Traits): TraitId {
  let best: TraitId = 'curiosity'
  for (const t of TRAITS) if (traits[t] > traits[best]) best = t
  return best
}

export function suggestName(seed: number, traits: Traits): string {
  const rng: Rng = mulberry32(hashString(`name:${seed}`))
  const flavor = SYLLABLES[dominantTrait(traits)]
  const name = pick(rng, flavor[0]) + pick(rng, flavor[1])
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000
}
