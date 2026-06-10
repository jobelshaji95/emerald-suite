import { describe, expect, it } from 'vitest'
import { checkMilestones } from '@core/milestones'
import { createPet } from '@core/pet'

describe('milestones', () => {
  it('awards nothing for a fresh egg', () => {
    const pet = createPet(1, 0)
    expect(checkMilestones(pet, 0, 0)).toHaveLength(0)
  })

  it('awards hatching, naming and firsts exactly once', () => {
    const pet = createPet(1, 0)
    pet.hatchedAt = 0
    pet.name = 'Mochi'
    pet.stats.meals = 1
    pet.stats.vocalizations = 1

    const fresh = checkMilestones(pet, 0.1, 1000)
    const ids = fresh.map((m) => m.id)
    expect(ids).toContain('hatched')
    expect(ids).toContain('named')
    expect(ids).toContain('first-meal')
    expect(ids).toContain('first-word')

    // Idempotent: nothing re-awarded.
    expect(checkMilestones(pet, 0.1, 2000)).toHaveLength(0)
    expect(pet.milestones.map((m) => m.id).filter((id) => id === 'hatched')).toHaveLength(1)
  })

  it('reveals the dominant trait after enough shared interactions', () => {
    const pet = createPet(2, 0)
    pet.hatchedAt = 0
    pet.name = 'Pip'
    pet.stats.strokes = 6
    pet.stats.meals = 3
    pet.stats.ballGames = 3
    const ids = checkMilestones(pet, 1, 0).map((m) => m.id)
    expect(ids).toContain('trait-revealed')
  })

  it('milestone descriptions use the pet name', () => {
    const pet = createPet(3, 0)
    pet.hatchedAt = 0
    pet.name = 'Brumble'
    pet.stats.naps = 1
    const fresh = checkMilestones(pet, 0.5, 0)
    const nap = fresh.find((m) => m.id === 'first-nap')!
    expect(nap.description).toContain('Brumble')
  })
})
