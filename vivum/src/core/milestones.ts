import { TRAIT_LABELS, dominantTrait } from './genome'
import type { Milestone, PetState } from './types'

/**
 * Meaningful moments (GDD §3.3): the relationship's keepsakes. Milestones are
 * awarded once, announced as gentle toasts, and collected in Profile → Moments.
 */

type MilestoneCheck = (pet: PetState, ageDays: number) => { title: string; description: string } | null

const CHECKS: Record<string, MilestoneCheck> = {
  hatched: (pet) =>
    pet.hatchedAt !== null
      ? { title: 'Hello, world', description: `A tiny creature hatched and looked at you first.` }
      : null,
  named: (pet) =>
    pet.name
      ? { title: 'A name of their own', description: `You named them ${pet.name}. It suits them.` }
      : null,
  'first-word': (pet) =>
    pet.stats.vocalizations >= 1
      ? { title: 'First word', description: `${pet.name ?? 'Your pet'} spoke for the very first time.` }
      : null,
  'first-meal': (pet) =>
    pet.stats.meals >= 1
      ? { title: 'First meal', description: `${pet.name ?? 'Your pet'} ate from your hand.` }
      : null,
  'first-stroke': (pet) =>
    pet.stats.strokes >= 1
      ? { title: 'First touch', description: `${pet.name ?? 'Your pet'} let you pet them.` }
      : null,
  'first-ball-game': (pet) =>
    pet.stats.ballGames >= 1
      ? { title: 'Game on', description: `Your first game of ball together.` }
      : null,
  'first-nap': (pet) =>
    pet.stats.naps >= 1
      ? { title: 'Sweet dreams', description: `${pet.name ?? 'Your pet'} napped while you worked.` }
      : null,
  'trait-revealed': (pet) => {
    // The pet's nature surfaces through shared time (GDD: trait revelation).
    const interactions = pet.stats.strokes + pet.stats.meals + pet.stats.ballGames
    if (interactions < 12) return null
    const t = dominantTrait(pet.traits)
    const flavor: Record<string, string> = {
      curiosity: 'endlessly curious',
      sociability: 'a true companion',
      fearThreshold: 'gentle and easily startled',
      energyDrive: 'bursting with energy',
      stubbornness: 'wonderfully stubborn',
      expressiveness: 'quite the chatterbox'
    }
    return {
      title: `You've noticed something`,
      description: `${pet.name ?? 'Your pet'} is ${flavor[t]}. ${TRAIT_LABELS[t]} runs deep in their nature.`
    }
  },
  bonded: (pet) =>
    pet.trust >= 0.8
      ? { title: 'Trust', description: `${pet.name ?? 'Your pet'} trusts you completely now.` }
      : null,
  juvenile: (pet, ageDays) =>
    ageDays > 7 && pet.hatchedAt !== null
      ? { title: 'Growing up', description: `${pet.name ?? 'Your pet'} isn't a hatchling anymore.` }
      : null,
  'week-together': (_pet, ageDays) =>
    ageDays >= 7
      ? { title: 'One week together', description: `Seven days of looking after each other.` }
      : null
}

/** Returns newly-awarded milestones (and appends them to pet.milestones). */
export function checkMilestones(pet: PetState, ageDays: number, now: number): Milestone[] {
  const awarded = new Set(pet.milestones.map((m) => m.id))
  const fresh: Milestone[] = []
  for (const [id, check] of Object.entries(CHECKS)) {
    if (awarded.has(id)) continue
    const result = check(pet, ageDays)
    if (result) {
      const m: Milestone = { id, ...result, at: now }
      pet.milestones.push(m)
      fresh.push(m)
    }
  }
  return fresh
}
