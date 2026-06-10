import Anthropic from '@anthropic-ai/sdk'
import { TRAIT_LABELS, dominantTrait } from '@core/genome'
import { MOOD_LABELS } from '@core/mood'
import type { DialogueEvent } from '@core/dialogue'
import type { LifeStage, MemoryEvent, Mood, Needs, Traits } from '@core/types'

/**
 * Optional Claude dialogue path (GDD §5.3–5.4). Only active when the player
 * supplies their own API key in Settings; the local engine is the default and
 * the silent fallback on any error. The key never leaves the user's machine
 * except to call the Anthropic API directly.
 */

export interface ClaudeDialogueContext {
  petName: string
  mood: Mood
  stage: LifeStage
  needs: Needs
  traits: Traits
  ageDays: number
  memories: MemoryEvent[]
  event: DialogueEvent
}

const DIALOGUE_TIMEOUT_MS = 10_000

export async function generateClaudeLine(
  apiKey: string,
  ctx: ClaudeDialogueContext
): Promise<string | null> {
  try {
    const client = new Anthropic({ apiKey, timeout: DIALOGUE_TIMEOUT_MS, maxRetries: 0 })
    const response = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 100,
      system: buildSystemPrompt(ctx),
      messages: [{ role: 'user', content: JSON.stringify(buildContextPayload(ctx)) }]
    })
    const block = response.content.find((b) => b.type === 'text')
    const text = block && block.type === 'text' ? block.text.trim() : null
    return text && text.length > 0 ? sanitize(text) : null
  } catch {
    return null // local engine takes over — the pet never goes silent
  }
}

/** GDD §5.4 system prompt architecture, with the trait/age voice guidelines. */
function buildSystemPrompt(ctx: ClaudeDialogueContext): string {
  const dom = dominantTrait(ctx.traits)
  const traitSummary = (Object.keys(TRAIT_LABELS) as (keyof Traits)[])
    .map((t) => `${TRAIT_LABELS[t]}: ${describeLevel(ctx.traits[t])}`)
    .join(', ')

  return [
    `You are ${ctx.petName}, a small virtual creature with the following personality: ${traitSummary}.`,
    `Your dominant trait is ${TRAIT_LABELS[dom]}.`,
    `You are currently ${MOOD_LABELS[ctx.mood].toLowerCase()}. You are ${Math.floor(ctx.ageDays)} days old (life stage: ${ctx.stage}).`,
    `Speak in 1–2 short sentences. Do not mention you are an AI. Stay in character.`,
    `Match your vocabulary to your traits — a curious pet speaks with wonder and asks questions, a fearful pet speaks with hesitation.`,
    `Match vocabulary complexity to your age: hatchlings babble in simple broken words, juveniles use simple sentences, adults speak naturally, elders speak with reflective depth.`,
    `Never break the fourth wall or reference the app, screen, or computer.`,
    `If recent history is provided, you may reference it naturally — never mechanically.`
  ].join(' ')
}

/** GDD §5.3 dialogue context payload. */
function buildContextPayload(ctx: ClaudeDialogueContext) {
  return {
    pet_name: ctx.petName,
    mood: ctx.mood,
    hunger: Math.round(ctx.needs.hunger),
    boredom: Math.round(ctx.needs.boredom),
    social: Math.round(ctx.needs.social),
    traits: ctx.traits,
    age_days: Math.floor(ctx.ageDays),
    recent_history: ctx.memories.slice(0, 3).map((m) => m.text),
    current_event: ctx.event
  }
}

function describeLevel(v: number): string {
  if (v >= 0.7) return 'high'
  if (v >= 0.4) return 'moderate'
  return 'low'
}

function sanitize(text: string): string {
  // Keep bubbles tidy: strip wrapping quotes and cap runaway responses.
  const cleaned = text.replace(/^["'“]+|["'”]+$/g, '').trim()
  return cleaned.length > 220 ? cleaned.slice(0, 217) + '…' : cleaned
}
