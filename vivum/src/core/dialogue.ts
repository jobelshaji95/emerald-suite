import type { LifeStage, MemoryEvent, Mood, Needs, Traits } from './types'

/**
 * Local dialogue engine (GDD §5, offline path): picks a line shaped by mood,
 * dominant traits, life stage, the triggering event, time of day and shared
 * memories — so the pet feels like it knows you, with zero network calls.
 *
 * Voice rules (GDD §5.4): hatchlings babble simply; elders speak with depth.
 * Curious pets ask questions; fearful pets hesitate; low expressiveness = terse.
 */

export type DialogueEvent =
  | 'hatched'
  | 'greeting'
  | 'welcome-back'
  | 'fed'
  | 'refused-food'
  | 'stroked'
  | 'ball'
  | 'called'
  | 'woke'
  | 'idle'
  | 'hungry'
  | 'bored'
  | 'lonely'
  | 'night'
  | 'milestone'

export interface DialogueContext {
  name: string
  mood: Mood
  stage: LifeStage
  traits: Traits
  needs: Needs
  timeOfDay: number
  event: DialogueEvent
  memories: MemoryEvent[]
  absenceHours?: number
  recentLines: string[]
  rng: () => number
}

interface Entry {
  event: DialogueEvent | DialogueEvent[]
  stages?: LifeStage[]
  moods?: Mood[]
  /** Trait gate: entry only valid if trait within [min, max]. */
  trait?: { id: keyof Traits; min?: number; max?: number }
  weight?: number
  lines: string[]
}

const YOUNG: LifeStage[] = ['hatchling']
const GROWN: LifeStage[] = ['juvenile', 'adult', 'elder']

const CORPUS: Entry[] = [
  // ——— Hatching & first moments ———
  { event: 'hatched', lines: ['...warm.', 'oh. you.', 'hi? hi.', 'big world. small me.'] },

  // ——— Greetings (app opened / pet shown) ———
  {
    event: 'greeting', stages: YOUNG,
    lines: ["you're here! you're here!", 'hi hi hi!', 'saw you first!', 'play now?']
  },
  {
    event: 'greeting', stages: GROWN, moods: ['thriving', 'content'],
    lines: [
      'There you are. The light is nice today.',
      'I kept your spot warm.',
      'Hello, you. I was just thinking about {memory}.',
      'Good timing — I was getting philosophical. It was dangerous.'
    ]
  },
  {
    event: 'greeting', stages: GROWN, moods: ['needy', 'stressed'],
    lines: ['Oh — hi. I was starting to wonder.', "You're back. Stay a bit?", 'I missed the sound of you.']
  },
  {
    event: 'greeting', moods: ['neglected'],
    lines: ['...oh. hello.', "I wasn't sure you'd come back.", '...'],
  },

  // ——— Welcome back after real absence ———
  {
    event: 'welcome-back', stages: YOUNG,
    lines: ['you were gone SO long. ok play now?', 'missed you missed you!', 'where do you GO?']
  },
  {
    event: 'welcome-back', stages: GROWN, moods: ['thriving', 'content'],
    lines: [
      'Welcome back. I counted the clouds while you were gone. Lost count at four.',
      "You're back! Tell me everything. Or just sit here. Both work.",
      'The room is better with you in it.'
    ]
  },
  {
    event: 'welcome-back', stages: GROWN, moods: ['needy', 'stressed'],
    lines: ['That was a long time. I noticed.', "I'm glad you're back. Really glad.", 'Stay longer this time?']
  },

  // ——— Being fed ———
  {
    event: 'fed', stages: YOUNG,
    lines: ['nom. NOM.', 'more? more.', 'good. so good.', 'food! you made food happen!']
  },
  {
    event: 'fed', stages: GROWN,
    lines: [
      'Mm. You always know when.',
      'Delicious. You spoil me — keep doing that.',
      'Thank you. I was hungrier than I let on.',
      'Five stars. Would eat again.'
    ]
  },
  {
    event: 'refused-food',
    lines: ["I'm full, honestly.", 'Maybe later? Save it for me.', '*sniff*... not right now.']
  },

  // ——— Being stroked ———
  {
    event: 'stroked', stages: YOUNG,
    lines: ['mmm. again.', 'warm hand.', '*happy wiggle*', 'best. this is best.']
  },
  {
    event: 'stroked', stages: GROWN, trait: { id: 'sociability', min: 0.5 },
    lines: ["That's the spot. Don't stop on my account.", 'I could get used to this. I have, actually.', 'You give excellent scritches. Objectively.']
  },
  {
    event: 'stroked', stages: GROWN, trait: { id: 'fearThreshold', min: 0.6 },
    lines: ['...okay. okay. this is nice.', 'I flinched. Sorry. Old habit.', "I'm learning your hands are safe."]
  },
  {
    event: 'stroked', stages: GROWN,
    lines: ['Mm. Thank you.', 'A little to the left. Perfect.', '*soft purring*']
  },

  // ——— Ball play ———
  {
    event: 'ball', stages: YOUNG,
    lines: ['BALL!', 'again again again!', 'i got it i got it!', 'best round thing EVER.']
  },
  {
    event: 'ball', stages: GROWN, trait: { id: 'energyDrive', min: 0.6 },
    lines: ['Again! I was born for this.', 'You throw, I conquer. Great system.', 'I could do this all day. Try me.']
  },
  {
    event: 'ball', stages: GROWN,
    lines: ['Ha! Almost had it on the first bounce.', 'Good arm. Decent arc. Excellent ball.', 'That was fun. I demand a rematch eventually.']
  },

  // ——— Called by name ———
  {
    event: 'called', trait: { id: 'sociability', min: 0.5 },
    lines: ['Yes! Present! Here!', 'You called?', 'I know my name. It still feels new and shiny.']
  },
  {
    event: 'called', trait: { id: 'stubbornness', min: 0.65 },
    lines: ['I heard you. I was busy.', 'Coming. At my own pace.', '...fine.']
  },
  { event: 'called', lines: ['Hm? Oh — hello.', 'That’s me. I came as fast as dignity allows.'] },

  // ——— Waking up ———
  {
    event: 'woke', stages: YOUNG,
    lines: ['*yawn* ...still here?', 'dreamed of snacks.', 'nap good. world still big.']
  },
  {
    event: 'woke', stages: GROWN,
    lines: [
      '*stretch* — I dreamt I was enormous. Disappointing to wake up.',
      'How long was I out? The light moved.',
      'I had a dream about {memory}. It was even better the second time.'
    ]
  },

  // ——— Idle musings: trait-flavored personality on display ———
  {
    event: 'idle', trait: { id: 'curiosity', min: 0.6 }, stages: GROWN,
    lines: [
      'What do you think is past the edge of the sky?',
      'Do you ever wonder what clouds taste like? I have theories.',
      "What's it like out there, where you go?",
      'I found a new corner today. It smelled like Tuesday.'
    ]
  },
  {
    event: 'idle', trait: { id: 'curiosity', min: 0.6 }, stages: YOUNG,
    lines: ['what is THAT?', 'why is sky?', 'so many corners here.', 'what do you do all day? is it fun?']
  },
  {
    event: 'idle', trait: { id: 'fearThreshold', min: 0.6 },
    lines: ['I think... it might be okay today.', 'That shadow moved. ...no? Okay. Good.', "I'm being brave today. Quietly."]
  },
  {
    event: 'idle', trait: { id: 'expressiveness', max: 0.35 },
    lines: ['...', 'Hm.', '*quiet chirp*']
  },
  {
    event: 'idle', stages: ['elder'],
    lines: [
      'I remember when this whole place felt enormous.',
      "We've had a good run of days, you and I.",
      'Slower now. But I see more this way.'
    ]
  },
  {
    event: 'idle', stages: GROWN,
    lines: [
      'Still thinking about {memory}.',
      'A quiet day. The good kind.',
      'I rearranged my thoughts today. Found three I forgot I had.',
      'You work a lot. I supervise. We make a good team.'
    ]
  },
  {
    event: 'idle', stages: YOUNG,
    lines: ['hi! just checking. hi.', '*chases own tail* ...lost.', 'being small is a lot of work.']
  },

  // ——— Need pleas: behavior first, but words help ———
  {
    event: 'hungry', stages: YOUNG,
    lines: ['tummy noise. you hear?', 'food please? please?', 'so hungry. SO hungry.']
  },
  {
    event: 'hungry', stages: GROWN,
    lines: ["I don't want to alarm you, but I am wasting away. Dramatically.", 'A snack would not go unappreciated.', 'My stomach just said your name.']
  },
  {
    event: 'bored',
    lines: ['Is it ball time? It feels like ball time.', "I've counted everything in here. Twice.", 'Entertain me and I shall be your best friend. More than I already am.']
  },
  {
    event: 'lonely', trait: { id: 'sociability', min: 0.5 },
    lines: ['Come sit with me a moment?', "It's quiet. Too quiet.", 'I saved you a spot. It has been saved for a while.']
  },
  { event: 'lonely', lines: ['...you there?', 'Just checking you still exist.'] },

  // ——— Night ———
  {
    event: 'night',
    lines: ['The stars are out. I checked them all. Still good.', '*sleepy* ...you should rest too.', 'Night looks good on the world.']
  },

  // ——— Milestone celebrations ———
  {
    event: 'milestone', stages: YOUNG,
    lines: ['did a thing! a BIG thing!', 'look look look!', 'i am very proud. you be proud too.']
  },
  {
    event: 'milestone', stages: GROWN,
    lines: ['Today felt important somehow.', 'Write this one down. I will also remember it.', "We're collecting quite a story, you and I."]
  }
]

function matches(e: Entry, ctx: DialogueContext): boolean {
  const events = Array.isArray(e.event) ? e.event : [e.event]
  if (!events.includes(ctx.event)) return false
  if (e.stages && !e.stages.includes(ctx.stage)) return false
  if (e.moods && !e.moods.includes(ctx.mood)) return false
  if (e.trait) {
    const v = ctx.traits[e.trait.id]
    if (e.trait.min !== undefined && v < e.trait.min) return false
    if (e.trait.max !== undefined && v > e.trait.max) return false
  }
  return true
}

/** Pick a line for the context, avoiding recent repeats. Returns null if nothing fits. */
export function generateLine(ctx: DialogueContext): string | null {
  const candidates: { line: string; weight: number }[] = []
  for (const entry of CORPUS) {
    if (!matches(entry, ctx)) continue
    // Trait/mood/stage-gated entries are more specific — weight them up.
    const specificity = 1 + (entry.trait ? 2 : 0) + (entry.moods ? 1 : 0) + (entry.stages ? 1 : 0)
    for (const line of entry.lines) candidates.push({ line, weight: (entry.weight ?? 1) * specificity })
  }
  const fresh = candidates.filter((c) => !ctx.recentLines.includes(c.line))
  const pool = fresh.length > 0 ? fresh : candidates
  if (pool.length === 0) return null

  const total = pool.reduce((s, c) => s + c.weight, 0)
  let r = ctx.rng() * total
  let chosen = pool[pool.length - 1].line
  for (const c of pool) {
    r -= c.weight
    if (r <= 0) {
      chosen = c.line
      break
    }
  }
  return fillTemplate(chosen, ctx)
}

function fillTemplate(line: string, ctx: DialogueContext): string {
  return line
    .replaceAll('{name}', ctx.name)
    .replaceAll('{memory}', memoryPhrase(ctx))
}

function memoryPhrase(ctx: DialogueContext): string {
  if (ctx.memories.length === 0) return 'that nice quiet moment earlier'
  const m = ctx.memories[Math.floor(ctx.rng() * Math.min(3, ctx.memories.length))]
  return m.text
}

/**
 * How often this pet vocalizes spontaneously (GDD §5.2): expressiveness sets
 * the floor; thriving and stressed pets are chattier.
 */
export function idleVocalizeIntervalMs(traits: Traits, mood: Mood): number {
  const base = 240_000 - traits.expressiveness * 180_000 // 60s (chatty) … 240s (quiet)
  const moodMult = mood === 'thriving' || mood === 'stressed' ? 0.7 : 1
  return base * moodMult
}
