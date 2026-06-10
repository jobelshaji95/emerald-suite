/** Shared types across main, core and renderer. Pure data — no platform deps. */

export type Mood = 'thriving' | 'content' | 'needy' | 'stressed' | 'neglected'

export type LifeStage = 'egg' | 'hatchling' | 'juvenile' | 'adult' | 'elder'

/** Brain output actions (GDD §4.4). */
export type ActionId = 'sleep' | 'play' | 'eat' | 'approach' | 'flee' | 'vocalize'

export const ACTIONS: readonly ActionId[] = ['sleep', 'play', 'eat', 'approach', 'flee', 'vocalize']

export type TraitId =
  | 'curiosity'
  | 'sociability'
  | 'fearThreshold'
  | 'energyDrive'
  | 'stubbornness'
  | 'expressiveness'

export const TRAITS: readonly TraitId[] = [
  'curiosity',
  'sociability',
  'fearThreshold',
  'energyDrive',
  'stubbornness',
  'expressiveness'
]

export interface Traits {
  curiosity: number
  sociability: number
  fearThreshold: number
  energyDrive: number
  stubbornness: number
  expressiveness: number
}

export interface Needs {
  /** All meters are satisfaction levels, 0–100. High = satisfied. */
  hunger: number
  boredom: number
  social: number
}

export type NeedId = keyof Needs

/** Player interactions arriving from the renderer as semantic events. */
export type InteractionType =
  | 'stroke' // a completed petting stroke over the pet
  | 'feed' // pet reached and ate a dropped food item
  | 'feed-refused' // pet sniffed food and walked away (too full)
  | 'ball-play' // pet engaged with a thrown ball
  | 'call' // player whistled / called the pet by name
  | 'nap' // pet completed a nap (autonomous, but logged)

export interface Milestone {
  id: string
  title: string
  description: string
  at: number
}

export interface DialogueLine {
  text: string
  at: number
  mood: Mood
  source: 'local' | 'claude'
}

export interface MemoryEvent {
  /** Short human phrase, e.g. "played ball together", used in dialogue context. */
  text: string
  at: number
}

export interface MoodSample {
  at: number
  /** 0–100 overall wellbeing (mean of needs). */
  value: number
  mood: Mood
}

export interface PetStats {
  strokes: number
  meals: number
  ballGames: number
  naps: number
  calls: number
  vocalizations: number
}

export interface Palette {
  /** Base hue 0–360, saturation/lightness tuned per mood at render time. */
  hue: number
  accentHue: number
  pattern: 'plain' | 'spots' | 'stripes' | 'gradient'
}

export interface PetState {
  version: 1
  /** Seed from which genome, palette, name suggestion and brain init derive. */
  seed: number
  genome: number[]
  traits: Traits
  dna: string
  palette: Palette

  name: string | null
  createdAt: number
  hatchedAt: number | null

  needs: Needs
  /** Internal energy 0–100. Not a player-facing need meter. */
  energy: number
  /** Earned closeness 0–1. Fearful pets start low; stroking builds it. */
  trust: number

  mood: Mood
  /** Per-need timestamp of when the need fell below 10 (for the neglect rule). */
  criticalSince: Partial<Record<NeedId, number>>
  /** True once the 12h-critical neglect shift has latched (cleared by recovery). */
  neglected: boolean

  /** Serialized brain weights (flat). */
  brain: number[]
  /** Current autonomous action chosen by the brain. */
  currentAction: ActionId
  lastActionAt: number

  lastTickAt: number
  lastInteractionAt: number
  lastSeenAt: number

  dialogueHistory: DialogueLine[]
  memories: MemoryEvent[]
  milestones: Milestone[]
  moodHistory: MoodSample[]
  stats: PetStats
}

export interface Settings {
  side: 'left' | 'right'
  width: number
  opacity: number
  sound: boolean
  /** Pause need decay entirely (GDD "low-maintenance mode"). */
  lowMaintenance: boolean
  /** Optional Anthropic API key — upgrades dialogue to Claude. Never synced anywhere. */
  anthropicApiKey: string
  reducedMotion: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  side: 'right',
  width: 400,
  opacity: 0.96,
  sound: true,
  lowMaintenance: false,
  anthropicApiKey: '',
  reducedMotion: false
}

/**
 * Demo pacing: the GDD's decay rates are tuned for a weeks-long relationship.
 * The Steam demo compresses time so one in-game "day" passes in 2 hours of
 * real time, making lifecycle and need arcs visible within demo sessions.
 */
export const TIME_SCALE = 12
export const MS_PER_GAME_DAY = (24 * 3600 * 1000) / TIME_SCALE

/** Snapshot pushed to the renderer (full state is fine at this scale). */
export interface StateSnapshot {
  pet: PetState
  stage: LifeStage
  ageDays: number
  settings: Settings
  /** 0–1 fraction of the in-game day (0 = midnight). */
  timeOfDay: number
}
