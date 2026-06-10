import { initBrain } from './brain'
import { createGenome, dnaString, extractPalette, extractTraits } from './genome'
import type { PetState } from './types'

/** Create a newborn pet (still in its egg) from a seed. */
export function createPet(seed: number, now: number): PetState {
  const genome = createGenome(seed)
  const traits = extractTraits(genome)
  return {
    version: 1,
    seed,
    genome,
    traits,
    dna: dnaString(seed),
    palette: extractPalette(genome),

    name: null,
    createdAt: now,
    hatchedAt: null,

    // Mid-range start: the first feed/play/stroke all land as positive,
    // satisfying experiences during the onboarding arc.
    needs: { hunger: 55, boredom: 50, social: 50 },
    energy: 85,
    // Fearful pets start distant and must be won over (visible trust arc).
    trust: Math.max(0.15, 0.65 - traits.fearThreshold * 0.5),

    mood: 'content',
    criticalSince: {},
    neglected: false,

    brain: initBrain(seed ^ 0x9e3779b9),
    currentAction: 'approach',
    lastActionAt: now,

    lastTickAt: now,
    lastInteractionAt: now,
    lastSeenAt: now,

    dialogueHistory: [],
    memories: [],
    milestones: [],
    moodHistory: [],
    stats: { strokes: 0, meals: 0, ballGames: 0, naps: 0, calls: 0, vocalizations: 0 }
  }
}
