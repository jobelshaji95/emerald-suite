import { mulberry32 } from './rng'
import type { ActionId } from './types'
import { ACTIONS } from './types'

/**
 * The pet's neural brain (GDD §4.4): a 7→16→16→6 MLP trained online with a
 * policy-gradient rule. Hand-rolled in ~150 lines — at this size a framework
 * is pure overhead, and a pure-TS brain ships with zero native dependencies.
 *
 * Inputs (all 0–1): hunger, boredom, social, fearThreshold, energy,
 * timeOfDay, visitorPresence (always 0 in the solo demo).
 * Outputs: action probabilities for sleep/play/eat/approach/flee/vocalize.
 */

export const INPUT_SIZE = 7
export const HIDDEN_SIZE = 16
export const OUTPUT_SIZE = 6
export const WEIGHT_COUNT =
  HIDDEN_SIZE * INPUT_SIZE + HIDDEN_SIZE + // W1, b1
  HIDDEN_SIZE * HIDDEN_SIZE + HIDDEN_SIZE + // W2, b2
  OUTPUT_SIZE * HIDDEN_SIZE + OUTPUT_SIZE // W3, b3

export interface BrainInputs {
  hunger: number
  boredom: number
  social: number
  fearThreshold: number
  energy: number
  timeOfDay: number
  visitorPresence: number
}

export function inputVector(i: BrainInputs): number[] {
  return [i.hunger, i.boredom, i.social, i.fearThreshold, i.energy, i.timeOfDay, i.visitorPresence]
}

export function initBrain(seed: number): number[] {
  const rng = mulberry32(seed)
  const w = new Array<number>(WEIGHT_COUNT)
  // Xavier-ish init; biases zero (the tail of each block).
  const scale1 = Math.sqrt(2 / INPUT_SIZE)
  const scale2 = Math.sqrt(2 / HIDDEN_SIZE)
  let o = 0
  for (let i = 0; i < HIDDEN_SIZE * INPUT_SIZE; i++) w[o++] = (rng() * 2 - 1) * scale1
  for (let i = 0; i < HIDDEN_SIZE; i++) w[o++] = 0
  for (let i = 0; i < HIDDEN_SIZE * HIDDEN_SIZE; i++) w[o++] = (rng() * 2 - 1) * scale2
  for (let i = 0; i < HIDDEN_SIZE; i++) w[o++] = 0
  for (let i = 0; i < OUTPUT_SIZE * HIDDEN_SIZE; i++) w[o++] = (rng() * 2 - 1) * scale2
  for (let i = 0; i < OUTPUT_SIZE; i++) w[o++] = 0
  return w
}

interface ForwardPass {
  x: number[]
  h1: number[]
  h2: number[]
  probs: number[]
}

function offsets() {
  const oW1 = 0
  const oB1 = oW1 + HIDDEN_SIZE * INPUT_SIZE
  const oW2 = oB1 + HIDDEN_SIZE
  const oB2 = oW2 + HIDDEN_SIZE * HIDDEN_SIZE
  const oW3 = oB2 + HIDDEN_SIZE
  const oB3 = oW3 + OUTPUT_SIZE * HIDDEN_SIZE
  return { oW1, oB1, oW2, oB2, oW3, oB3 }
}

export function forward(w: number[], inputs: BrainInputs): ForwardPass {
  const { oW1, oB1, oW2, oB2, oW3, oB3 } = offsets()
  const x = inputVector(inputs)
  const h1 = new Array<number>(HIDDEN_SIZE)
  for (let j = 0; j < HIDDEN_SIZE; j++) {
    let s = w[oB1 + j]
    for (let i = 0; i < INPUT_SIZE; i++) s += w[oW1 + j * INPUT_SIZE + i] * x[i]
    h1[j] = Math.tanh(s)
  }
  const h2 = new Array<number>(HIDDEN_SIZE)
  for (let j = 0; j < HIDDEN_SIZE; j++) {
    let s = w[oB2 + j]
    for (let i = 0; i < HIDDEN_SIZE; i++) s += w[oW2 + j * HIDDEN_SIZE + i] * h1[i]
    h2[j] = Math.tanh(s)
  }
  const logits = new Array<number>(OUTPUT_SIZE)
  for (let j = 0; j < OUTPUT_SIZE; j++) {
    let s = w[oB3 + j]
    for (let i = 0; i < HIDDEN_SIZE; i++) s += w[oW3 + j * HIDDEN_SIZE + i] * h2[i]
    logits[j] = s
  }
  return { x, h1, h2, probs: softmax(logits) }
}

export function softmax(logits: number[]): number[] {
  const max = Math.max(...logits)
  const exps = logits.map((l) => Math.exp(l - max))
  const sum = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / sum)
}

export function actionProbabilities(w: number[], inputs: BrainInputs): Record<ActionId, number> {
  const { probs } = forward(w, inputs)
  const out = {} as Record<ActionId, number>
  ACTIONS.forEach((a, i) => (out[a] = probs[i]))
  return out
}

/** Softmax-sample an action (GDD: rare actions stay possible). */
export function selectAction(w: number[], inputs: BrainInputs, rand: () => number): ActionId {
  const { probs } = forward(w, inputs)
  let r = rand()
  for (let i = 0; i < OUTPUT_SIZE; i++) {
    r -= probs[i]
    if (r <= 0) return ACTIONS[i]
  }
  return ACTIONS[OUTPUT_SIZE - 1]
}

/**
 * Online policy-gradient step (REINFORCE): nudge log-probability of the taken
 * action up for positive reward, down for negative. Mutates and returns `w`.
 */
export function reinforce(
  w: number[],
  inputs: BrainInputs,
  action: ActionId,
  reward: number,
  learningRate: number
): number[] {
  if (reward === 0 || learningRate === 0) return w
  const { oW1, oB1, oW2, oB2, oW3, oB3 } = offsets()
  const { x, h1, h2, probs } = forward(w, inputs)
  const a = ACTIONS.indexOf(action)
  const lr = learningRate * reward

  // dL/dlogits for log π(a): onehot(a) − p  (ascent direction)
  const dLogits = probs.map((p, i) => (i === a ? 1 - p : -p))

  // Backprop into h2.
  const dH2 = new Array<number>(HIDDEN_SIZE).fill(0)
  for (let j = 0; j < OUTPUT_SIZE; j++) {
    for (let i = 0; i < HIDDEN_SIZE; i++) dH2[i] += dLogits[j] * w[oW3 + j * HIDDEN_SIZE + i]
  }
  for (let j = 0; j < OUTPUT_SIZE; j++) {
    for (let i = 0; i < HIDDEN_SIZE; i++) w[oW3 + j * HIDDEN_SIZE + i] += lr * dLogits[j] * h2[i]
    w[oB3 + j] += lr * dLogits[j]
  }

  // Through tanh at h2, into h1.
  const dPre2 = dH2.map((d, i) => d * (1 - h2[i] * h2[i]))
  const dH1 = new Array<number>(HIDDEN_SIZE).fill(0)
  for (let j = 0; j < HIDDEN_SIZE; j++) {
    for (let i = 0; i < HIDDEN_SIZE; i++) dH1[i] += dPre2[j] * w[oW2 + j * HIDDEN_SIZE + i]
  }
  for (let j = 0; j < HIDDEN_SIZE; j++) {
    for (let i = 0; i < HIDDEN_SIZE; i++) w[oW2 + j * HIDDEN_SIZE + i] += lr * dPre2[j] * h1[i]
    w[oB2 + j] += lr * dPre2[j]
  }

  // Through tanh at h1, into inputs.
  const dPre1 = dH1.map((d, i) => d * (1 - h1[i] * h1[i]))
  for (let j = 0; j < HIDDEN_SIZE; j++) {
    for (let i = 0; i < INPUT_SIZE; i++) w[oW1 + j * INPUT_SIZE + i] += lr * dPre1[j] * x[i]
    w[oB1 + j] += lr * dPre1[j]
  }
  return w
}
