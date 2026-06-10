import { actionProbabilities, reinforce, selectAction, type BrainInputs } from '@core/brain'
import { generateLine, idleVocalizeIntervalMs, type DialogueEvent } from '@core/dialogue'
import { suggestName } from '@core/genome'
import { ageDays, lifeStage, STAGE_LEARNING_MULT } from '@core/lifecycle'
import { checkMilestones } from '@core/milestones'
import { deriveMood, updateNeglect, wellbeing } from '@core/mood'
import { clampNeed, decayNeeds, RESTORE, tickEnergy } from '@core/needs'
import { createPet } from '@core/pet'
import { effectiveLearningRate, neglectPenalty, rewardFor } from '@core/rewards'
import { hashString, mulberry32 } from '@core/rng'
import type {
  ActionId,
  DialogueLine,
  InteractionType,
  Milestone,
  PetState,
  Settings,
  StateSnapshot
} from '@core/types'
import { DEFAULT_SETTINGS, TIME_SCALE } from '@core/types'
import { generateClaudeLine } from './dialogue/claude'
import { loadSave, saveNow, scheduleSave } from './persistence'

/**
 * The simulation engine (GDD §8.2 main process): owns the authoritative pet
 * state, runs the 1 Hz tick (need decay, mood, aging, autonomous brain), and
 * processes semantic interaction events from the renderer.
 */

const TICK_MS = 1000
const ACTION_INTERVAL_MS = 8000 // autonomous decisions every ~8s
const MOOD_SAMPLE_MS = 5 * 60 * 1000
const EVENT_DIALOGUE_COOLDOWN_MS = 15_000
const CLAUDE_RATE_LIMIT_MS = 3 * 60 * 1000 // GDD §5.2: max 1 LLM call / 3 min
const ABSENCE_WELCOME_MS = (4 * 3_600_000) / TIME_SCALE // 4+ game-hours away

export interface SimEvents {
  onState: (snapshot: StateSnapshot) => void
  onDialogue: (line: DialogueLine) => void
  onMilestones: (milestones: Milestone[]) => void
  /** Welcome-back summary after a real absence: hours away + need deltas. */
  onWelcomeBack: (info: { awayHours: number }) => void
}

export class Simulation {
  private pet: PetState | null = null
  private settings: Settings = { ...DEFAULT_SETTINGS }
  private events: SimEvents
  private timer: NodeJS.Timeout | null = null
  private rng = mulberry32(Date.now() >>> 0)

  private lastActionPick = 0
  private lastMoodSample = 0
  private lastDialogueAt = 0
  private lastClaudeAt = 0
  private claudeInFlight = false
  private greeted = false

  constructor(events: SimEvents) {
    this.events = events
  }

  start(): void {
    const save = loadSave()
    this.pet = save.pet
    this.settings = save.settings
    const now = Date.now()

    if (this.pet) {
      this.catchUpOffline(now)
    }
    this.timer = setInterval(() => this.tick(), TICK_MS)
    this.pushState()

    // Greeting ritual on open (GDD connection design) — slight delay so the
    // renderer is mounted and the pet is visibly the one greeting you.
    if (this.pet?.hatchedAt && this.pet.name) {
      setTimeout(() => this.greet(), 2500)
    }
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    saveNow(this.pet, this.settings)
  }

  getSettings(): Settings {
    return this.settings
  }

  updateSettings(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch }
    scheduleSave(this.pet, this.settings)
    this.pushState()
  }

  // ——— Onboarding ———

  /** Create a new egg (fresh random seed, or from a shared DNA seed). */
  createEgg(seed?: number): void {
    const s = seed ?? (Math.floor(Math.random() * 0xffffffff) ^ Date.now()) >>> 0
    this.pet = createPet(s, Date.now())
    this.rng = mulberry32(hashString(`sim:${s}`))
    scheduleSave(this.pet, this.settings)
    this.pushState()
  }

  /** The egg hatches — the player tapped it open. */
  hatch(): void {
    if (!this.pet || this.pet.hatchedAt !== null) return
    const now = Date.now()
    this.pet.hatchedAt = now
    this.pet.lastInteractionAt = now
    this.addMemory('the day I hatched', now)
    this.awardMilestones(now)
    this.speak('hatched', now, true)
    scheduleSave(this.pet, this.settings)
    this.pushState()
  }

  nameSuggestion(): string {
    if (!this.pet) return 'Pip'
    return suggestName(this.pet.seed, this.pet.traits)
  }

  setName(name: string): void {
    if (!this.pet) return
    const trimmed = name.trim().slice(0, 24)
    if (!trimmed) return
    this.pet.name = trimmed
    this.awardMilestones(Date.now())
    scheduleSave(this.pet, this.settings)
    this.pushState()
  }

  // ——— Player interactions (semantic events from the renderer) ———

  interact(type: InteractionType): void {
    const pet = this.pet
    if (!pet || pet.hatchedAt === null) return
    const now = Date.now()
    const stage = lifeStage(pet.hatchedAt, now)
    const lr = effectiveLearningRate(STAGE_LEARNING_MULT[stage], pet.traits.stubbornness)
    const inputs = this.brainInputs(now)

    // GDD §4.4: ignoring the pet 4+ hours lands as a penalty on next contact.
    const penalty = neglectPenalty(pet.lastInteractionAt, now)
    if (penalty) reinforce(pet.brain, inputs, penalty.action, penalty.reward, lr)

    const result = rewardFor(type, pet.needs, pet.energy, pet.traits)
    if (result) reinforce(pet.brain, inputs, result.action, result.reward, lr)

    switch (type) {
      case 'stroke': {
        pet.needs.social = clampNeed(pet.needs.social + RESTORE.stroke)
        pet.stats.strokes++
        // Trust builds with touch — slower for fearful pets, but it builds.
        const gain = 0.02 * (1.2 - pet.traits.fearThreshold)
        pet.trust = Math.min(1, pet.trust + gain)
        if (pet.stats.strokes % 4 === 1) this.speak('stroked', now)
        if (pet.stats.strokes === 1) this.addMemory('the first time you petted me', now)
        break
      }
      case 'feed': {
        pet.needs.hunger = clampNeed(pet.needs.hunger + RESTORE.feed)
        pet.stats.meals++
        this.speak('fed', now)
        if (pet.stats.meals === 1) this.addMemory('my first meal from you', now)
        else if (this.rng() < 0.3) this.addMemory('a delicious snack', now)
        break
      }
      case 'feed-refused':
        this.speak('refused-food', now)
        break
      case 'ball-play': {
        pet.needs.boredom = clampNeed(pet.needs.boredom + RESTORE.ballPlay)
        pet.energy = Math.max(0, pet.energy - 6)
        pet.stats.ballGames++
        this.speak('ball', now)
        if (pet.stats.ballGames === 1) this.addMemory('our first game of ball', now)
        else if (this.rng() < 0.4) this.addMemory('that great game of ball', now)
        break
      }
      case 'call': {
        pet.needs.social = clampNeed(pet.needs.social + RESTORE.call)
        pet.stats.calls++
        this.speak('called', now)
        break
      }
      case 'nap':
        pet.stats.naps++
        break
    }

    pet.lastInteractionAt = now
    pet.mood = deriveMood(pet.needs, pet.neglected)
    this.awardMilestones(now)
    scheduleSave(pet, this.settings)
    this.pushState()
  }

  /** Renderer asks: should the pet come when called? (stubborn pets may not) */
  willComeWhenCalled(): boolean {
    const pet = this.pet
    if (!pet) return false
    if (pet.neglected) return this.rng() < 0.25
    const obedience = 0.95 - pet.traits.stubbornness * 0.45
    return this.rng() < obedience * (0.5 + pet.trust * 0.5)
  }

  // ——— The tick ———

  private tick(): void {
    const pet = this.pet
    if (!pet || pet.hatchedAt === null) return
    const now = Date.now()
    const dt = Math.max(0, now - pet.lastTickAt)
    pet.lastTickAt = now
    pet.lastSeenAt = now

    const stage = lifeStage(pet.hatchedAt, now)
    pet.needs = decayNeeds(pet.needs, dt, stage, this.settings.lowMaintenance)
    pet.energy = tickEnergy(pet.energy, dt, pet.currentAction === 'sleep')

    const neglect = updateNeglect(pet, now)
    pet.criticalSince = neglect.criticalSince
    pet.neglected = neglect.neglected
    pet.trust = neglect.trust
    pet.mood = deriveMood(pet.needs, pet.neglected)

    if (now - this.lastActionPick >= ACTION_INTERVAL_MS) {
      this.lastActionPick = now
      this.pickAutonomousAction(now)
    }

    if (now - this.lastMoodSample >= MOOD_SAMPLE_MS) {
      this.lastMoodSample = now
      pet.moodHistory.push({ at: now, value: wellbeing(pet.needs), mood: pet.mood })
      if (pet.moodHistory.length > 288) pet.moodHistory.shift()
    }

    this.maybeIdleDialogue(now)
    this.awardMilestones(now)
    scheduleSave(pet, this.settings)
    this.pushState()
  }

  /** Brain chooses what the pet does on its own (GDD: genuine autonomy). */
  private pickAutonomousAction(now: number): void {
    const pet = this.pet!
    const inputs = this.brainInputs(now)
    const wasSleeping = pet.currentAction === 'sleep'
    let action = selectAction(pet.brain, inputs, this.rng)

    // Physiology overrides probability at the extremes: an exhausted pet
    // sleeps; a fully-rested pet doesn't keep sleeping.
    if (pet.energy < 12) action = 'sleep'
    if (action === 'sleep' && pet.energy > 92) action = 'play'

    pet.currentAction = action
    pet.lastActionAt = now

    if (wasSleeping && action !== 'sleep') {
      this.interactInternalNap(now)
      this.speak('woke', now)
    }

    // Autonomous behavior gently self-regulates needs (a pet that plays by
    // itself is less bored; ambient nibbling barely staves off hunger).
    if (action === 'play') pet.needs.boredom = clampNeed(pet.needs.boredom + 1.5)
    if (action === 'eat') pet.needs.hunger = clampNeed(pet.needs.hunger + 0.8)
    if (action === 'vocalize') this.maybeIdleDialogue(now, true)
  }

  private interactInternalNap(now: number): void {
    const pet = this.pet!
    pet.stats.naps++
    const stage = lifeStage(pet.hatchedAt, now)
    const lr = effectiveLearningRate(STAGE_LEARNING_MULT[stage], pet.traits.stubbornness)
    const result = rewardFor('nap', pet.needs, pet.energy, pet.traits)
    if (result) reinforce(pet.brain, this.brainInputs(now), result.action, result.reward, lr)
  }

  // ——— Dialogue ———

  private greet(): void {
    if (this.greeted || !this.pet) return
    this.greeted = true
    const now = Date.now()
    const away = now - this.pet.lastSeenAt
    if (away >= ABSENCE_WELCOME_MS) {
      this.events.onWelcomeBack({ awayHours: Math.round((away / 3_600_000) * 10) / 10 })
      this.speak('welcome-back', now, true)
    } else {
      this.speak('greeting', now, true)
    }
  }

  private maybeIdleDialogue(now: number, fromBrain = false): void {
    const pet = this.pet!
    if (!pet.name) return
    const interval = idleVocalizeIntervalMs(pet.traits, pet.mood)
    if (!fromBrain && now - this.lastDialogueAt < interval) return
    if (fromBrain && now - this.lastDialogueAt < EVENT_DIALOGUE_COOLDOWN_MS) return

    // Needs surface as words too: the lowest need colors what the pet says.
    let event: DialogueEvent = 'idle'
    if (pet.needs.hunger < 35) event = 'hungry'
    else if (pet.needs.boredom < 35) event = 'bored'
    else if (pet.needs.social < 35) event = 'lonely'
    else if (this.timeOfDay(now) > 0.87 || this.timeOfDay(now) < 0.2) {
      if (this.rng() < 0.35) event = 'night'
    }
    this.speak(event, now)
  }

  private speak(event: DialogueEvent, now: number, force = false): void {
    const pet = this.pet
    if (!pet || pet.hatchedAt === null) return
    if (!force && now - this.lastDialogueAt < EVENT_DIALOGUE_COOLDOWN_MS) return
    this.lastDialogueAt = now

    const stage = lifeStage(pet.hatchedAt, now)
    const useClaude =
      this.settings.anthropicApiKey.length > 0 &&
      now - this.lastClaudeAt >= CLAUDE_RATE_LIMIT_MS &&
      !this.claudeInFlight

    if (useClaude) {
      this.lastClaudeAt = now
      this.claudeInFlight = true
      void generateClaudeLine(this.settings.anthropicApiKey, {
        petName: pet.name ?? 'a small creature',
        mood: pet.mood,
        stage,
        needs: pet.needs,
        traits: pet.traits,
        ageDays: ageDays(pet.hatchedAt, now),
        memories: pet.memories,
        event
      }).then((text) => {
        this.claudeInFlight = false
        if (text) this.emitLine(text, 'claude', now)
        else this.emitLocalLine(event, now) // silent fallback
      })
      return
    }
    this.emitLocalLine(event, now)
  }

  private emitLocalLine(event: DialogueEvent, now: number): void {
    const pet = this.pet!
    const line = generateLine({
      name: pet.name ?? 'little one',
      mood: pet.mood,
      stage: lifeStage(pet.hatchedAt, now),
      traits: pet.traits,
      needs: pet.needs,
      timeOfDay: this.timeOfDay(now),
      event,
      memories: pet.memories,
      recentLines: pet.dialogueHistory.slice(-6).map((d) => d.text),
      rng: this.rng
    })
    if (line) this.emitLine(line, 'local', now)
  }

  private emitLine(text: string, source: 'local' | 'claude', now: number): void {
    const pet = this.pet!
    const line: DialogueLine = { text, at: now, mood: pet.mood, source }
    pet.dialogueHistory.push(line)
    if (pet.dialogueHistory.length > 50) pet.dialogueHistory.shift()
    pet.stats.vocalizations++
    this.events.onDialogue(line)
    this.awardMilestones(now)
    this.pushState()
  }

  // ——— Helpers ———

  private brainInputs(now: number): BrainInputs {
    const pet = this.pet!
    return {
      hunger: pet.needs.hunger / 100,
      boredom: pet.needs.boredom / 100,
      social: pet.needs.social / 100,
      fearThreshold: pet.traits.fearThreshold,
      energy: pet.energy / 100,
      timeOfDay: this.timeOfDay(now),
      visitorPresence: 0 // solo demo — multiplayer is out of scope
    }
  }

  /** Real local clock mapped to 0–1: the pet shares your actual day. */
  private timeOfDay(now: number): number {
    const d = new Date(now)
    return (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400
  }

  private addMemory(text: string, at: number): void {
    const pet = this.pet!
    pet.memories.unshift({ text, at })
    if (pet.memories.length > 10) pet.memories.pop()
  }

  private awardMilestones(now: number): void {
    const pet = this.pet!
    const fresh = checkMilestones(pet, ageDays(pet.hatchedAt, now), now)
    if (fresh.length > 0) {
      this.events.onMilestones(fresh)
      if (this.rng() < 0.6) this.speak('milestone', now)
    }
  }

  /** Apply offline decay since the app last ran (needs decay in background per GDD §4.1). */
  private catchUpOffline(now: number): void {
    const pet = this.pet!
    if (pet.hatchedAt === null) return
    const elapsed = Math.max(0, now - pet.lastTickAt)
    const stage = lifeStage(pet.hatchedAt, now)
    pet.needs = decayNeeds(pet.needs, elapsed, stage, this.settings.lowMaintenance)
    pet.energy = tickEnergy(pet.energy, Math.min(elapsed, 8 * 3_600_000), true) // it slept while you were gone
    const neglect = updateNeglect(pet, now)
    pet.criticalSince = neglect.criticalSince
    pet.neglected = neglect.neglected
    pet.trust = neglect.trust
    pet.mood = deriveMood(pet.needs, pet.neglected)
    pet.lastTickAt = now
  }

  /** Debug-only peek at brain output for the dev overlay. */
  debugBrain(): Record<ActionId, number> | null {
    if (!this.pet) return null
    return actionProbabilities(this.pet.brain, this.brainInputs(Date.now()))
  }

  snapshot(): StateSnapshot | null {
    const pet = this.pet
    if (!pet) return null
    const now = Date.now()
    return {
      pet,
      stage: lifeStage(pet.hatchedAt, now),
      ageDays: Math.round(ageDays(pet.hatchedAt, now) * 100) / 100,
      settings: this.settings,
      timeOfDay: this.timeOfDay(now)
    }
  }

  private pushState(): void {
    const snap = this.snapshot()
    if (snap) this.events.onState(snap)
  }
}
