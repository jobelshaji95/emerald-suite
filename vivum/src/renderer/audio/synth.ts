/**
 * All Vivum sound is synthesized — gentle feedback tones, a purr, and a
 * per-pet vocal chirp whose timbre is seeded by the genome, so every
 * creature literally has its own voice.
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null
let enabled = true

function ensure(): AudioContext | null {
  if (!enabled) return null
  if (!ctx) {
    try {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0.16
      master.connect(ctx.destination)
    } catch {
      return null
    }
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function setSoundEnabled(on: boolean): void {
  enabled = on
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  startGain = 1,
  glideTo?: number
): void {
  const ac = ensure()
  if (!ac || !master) return
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.value = freq
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, ac.currentTime + duration)
  gain.gain.setValueAtTime(0, ac.currentTime)
  gain.gain.linearRampToValueAtTime(startGain, ac.currentTime + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration)
  osc.connect(gain)
  gain.connect(master)
  osc.start()
  osc.stop(ac.currentTime + duration + 0.05)
}

/** Pet vocal chirp — pitch/character seeded by genome. */
export function chirp(genomeSeedHue: number, expressiveness: number): void {
  const base = 380 + (genomeSeedHue % 360) * 1.4 // 380–880Hz per pet
  tone(base, 0.12, 'triangle', 0.9, base * 1.5)
  if (expressiveness > 0.5) {
    setTimeout(() => tone(base * 1.25, 0.1, 'triangle', 0.7, base * 1.1), 110
    )
  }
}

export function purr(): void {
  const ac = ensure()
  if (!ac || !master) return
  const osc = ac.createOscillator()
  const lfo = ac.createOscillator()
  const lfoGain = ac.createGain()
  const gain = ac.createGain()
  osc.type = 'sawtooth'
  osc.frequency.value = 52
  lfo.frequency.value = 24
  lfoGain.gain.value = 0.4
  lfo.connect(lfoGain)
  gain.gain.setValueAtTime(0, ac.currentTime)
  gain.gain.linearRampToValueAtTime(0.35, ac.currentTime + 0.08)
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.7)
  lfoGain.connect(gain.gain)
  osc.connect(gain)
  gain.connect(master)
  osc.start()
  lfo.start()
  osc.stop(ac.currentTime + 0.8)
  lfo.stop(ac.currentTime + 0.8)
}

export function crunch(): void {
  const ac = ensure()
  if (!ac || !master) return
  const len = ac.sampleRate * 0.08
  const buffer = ac.createBuffer(1, len, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = ac.createBufferSource()
  const filter = ac.createBiquadFilter()
  const gain = ac.createGain()
  filter.type = 'lowpass'
  filter.frequency.value = 1200
  gain.gain.value = 0.5
  src.buffer = buffer
  src.connect(filter)
  filter.connect(gain)
  gain.connect(master)
  src.start()
}

export function pop(): void {
  tone(520, 0.07, 'sine', 0.6, 700)
}

export function bounce(): void {
  tone(220, 0.08, 'sine', 0.4, 160)
}

export function crack(step: number): void {
  tone(180 + step * 60, 0.06, 'square', 0.3)
}

export function milestoneChime(): void {
  tone(660, 0.18, 'sine', 0.5)
  setTimeout(() => tone(880, 0.22, 'sine', 0.5), 130)
  setTimeout(() => tone(1108, 0.3, 'sine', 0.4), 270)
}

export function whistle(): void {
  tone(900, 0.16, 'sine', 0.5, 1400)
  setTimeout(() => tone(1400, 0.18, 'sine', 0.5, 1000), 170)
}

export function hatchFanfare(): void {
  tone(523, 0.15, 'triangle', 0.6)
  setTimeout(() => tone(659, 0.15, 'triangle', 0.6), 140)
  setTimeout(() => tone(784, 0.3, 'triangle', 0.6), 280)
}
