import { Container, Graphics, Point } from 'pixi.js'
import type { LifeStage, Mood, Palette, Traits } from '@core/types'
import { petColors, type PetColors } from './colors'

/**
 * The Vivum creature — fully procedural (genome-seeded palette + pattern),
 * with the GDD §6.2 animation states expressed through squash-and-stretch,
 * eye tracking, and tiny behaviors rather than sprite sheets. The pet should
 * read as *aware of you*: eyes follow the cursor, it leans into strokes,
 * flinches if fearful, and its whole posture carries its mood.
 */

export type VisualState =
  | 'idle'
  | 'happy'
  | 'sad'
  | 'sleeping'
  | 'eating'
  | 'scared'
  | 'exploring'
  | 'vocalizing'

const STAGE_SCALE: Record<LifeStage, number> = {
  egg: 0.7,
  hatchling: 0.62,
  juvenile: 0.82,
  adult: 1,
  elder: 0.96
}

export class Pet {
  readonly root = new Container()

  private shadow = new Graphics()
  private bodyWrap = new Container() // squash/stretch pivot at feet
  private tail = new Graphics()
  private body = new Graphics()
  private pattern = new Graphics()
  private belly = new Graphics()
  private feet = new Graphics()
  private head = new Container()
  private ears = new Graphics()
  private eyeWhites = new Graphics()
  private pupils = new Graphics()
  private lids = new Graphics()
  private cheeks = new Graphics()
  private mouth = new Graphics()

  private palette: Palette
  private traits: Traits
  private colors: PetColors
  private mood: Mood = 'content'
  private stage: LifeStage = 'hatchling'

  // Movement
  x = 200
  groundY = 0
  private dir = 1
  private moveTarget: number | null = null
  private speed = 60

  // Animation state
  private t = Math.random() * 100
  private blinkTimer = 2 + Math.random() * 3
  private blinkPhase = 0
  private squash = 1 // spring toward 1
  private squashVel = 0
  private leanX = 0
  private happyUntil = 0
  private eatUntil = 0
  private scaredUntil = 0
  private vocalUntil = 0
  private sleeping = false
  private lookAt: Point | null = null
  private reducedMotion = false

  constructor(palette: Palette, traits: Traits) {
    this.palette = palette
    this.traits = traits
    this.colors = petColors(palette, 'content')
    this.speed = 45 + traits.energyDrive * 50

    this.root.addChild(this.shadow)
    this.root.addChild(this.bodyWrap)
    this.bodyWrap.addChild(this.tail, this.body, this.pattern, this.belly, this.feet, this.head)
    this.head.addChild(this.ears, this.eyeWhites, this.pupils, this.lids, this.cheeks, this.mouth)
    this.head.position.set(0, -40)
    this.redraw()
  }

  // ——— Public control surface ———

  setMood(mood: Mood): void {
    if (mood !== this.mood) {
      this.mood = mood
      this.colors = petColors(this.palette, mood)
      this.redraw()
    }
  }

  setStage(stage: LifeStage): void {
    if (stage !== this.stage) {
      this.stage = stage
      this.redraw()
    }
  }

  setReducedMotion(on: boolean): void {
    this.reducedMotion = on
  }

  setSleeping(on: boolean): void {
    this.sleeping = on
  }

  moveTo(x: number): void {
    this.moveTarget = x
  }

  stop(): void {
    this.moveTarget = null
  }

  get isMoving(): boolean {
    return this.moveTarget !== null && Math.abs(this.moveTarget - this.x) > 4
  }

  /** Brief joyful bounce — successful care actions. */
  burstHappy(): void {
    this.happyUntil = this.t + 1.6
    this.squashVel = -2.6
  }

  playEat(): void {
    this.eatUntil = this.t + 1.3
  }

  playScared(duration = 1.2): void {
    this.scaredUntil = this.t + duration
  }

  playVocalize(duration = 1.6): void {
    this.vocalUntil = this.t + duration
  }

  /** Stroke response: lean toward the cursor, eyes soften. */
  leanToward(globalX: number): void {
    const local = this.root.toLocal(new Point(globalX, 0))
    this.leanX = Math.max(-1, Math.min(1, local.x / 60))
  }

  flinch(): void {
    this.squashVel = 2.2
    this.playScared(0.5)
  }

  /** Where the speech bubble should anchor, in global coords. */
  bubbleAnchor(): Point {
    return this.root.toGlobal(new Point(0, -86 * this.currentScale()))
  }

  setLookTarget(global: Point | null): void {
    this.lookAt = global
  }

  visualState(): VisualState {
    if (this.sleeping) return 'sleeping'
    if (this.t < this.scaredUntil) return 'scared'
    if (this.t < this.eatUntil) return 'eating'
    if (this.t < this.vocalUntil) return 'vocalizing'
    if (this.t < this.happyUntil) return 'happy'
    if (this.isMoving) return 'exploring'
    if (this.mood === 'needy' || this.mood === 'stressed' || this.mood === 'neglected') return 'sad'
    return 'idle'
  }

  // ——— Per-frame ———

  update(dt: number, bounds: { left: number; right: number }): void {
    this.t += dt
    const state = this.visualState()
    const scale = this.currentScale()

    // Movement along the ground line.
    if (this.moveTarget !== null && state !== 'sleeping' && state !== 'eating') {
      const d = this.moveTarget - this.x
      if (Math.abs(d) <= 4) {
        this.moveTarget = null
      } else {
        const slow = this.mood === 'neglected' || state === 'sad' ? 0.55 : 1
        this.dir = d > 0 ? 1 : -1
        this.x += this.dir * this.speed * slow * dt
        this.x = Math.max(bounds.left, Math.min(bounds.right, this.x))
      }
    }

    // Squash spring (snappy, slightly underdamped — feels alive).
    const k = 90
    const damp = 9
    this.squashVel += (1 - this.squash) * k * dt
    this.squashVel *= Math.max(0, 1 - damp * dt)
    this.squash += this.squashVel * dt

    // Posture per state.
    let breathe = Math.sin(this.t * 2.2) * 0.02
    let bobY = 0
    let droop = 0
    if (state === 'exploring') bobY = Math.abs(Math.sin(this.t * 9)) * -4
    if (state === 'happy') bobY = Math.abs(Math.sin(this.t * 11)) * -7
    if (state === 'scared') breathe = Math.sin(this.t * 14) * 0.03
    if (state === 'sad') droop = 5
    if (state === 'sleeping') {
      breathe = Math.sin(this.t * 1.3) * 0.03
      droop = 10
    }
    if (this.reducedMotion) {
      bobY *= 0.3
      breathe *= 0.5
    }

    const sx = (1 + breathe * 0.5) * (2 - this.squash) * scale
    const sy = (1 + breathe) * this.squash * scale * (state === 'sleeping' ? 0.82 : 1)
    this.bodyWrap.scale.set(sx * this.dir, sy)
    this.bodyWrap.position.set(this.leanX * 6, bobY + droop)
    this.bodyWrap.rotation = this.leanX * 0.06 + (state === 'sad' ? 0.03 : 0)

    // Decay lean back to neutral.
    this.leanX *= Math.max(0, 1 - 3 * dt)

    this.root.position.set(this.x, this.groundY)
    this.shadow.scale.set(scale * (1 + breathe * 0.3), scale)
    this.shadow.alpha = state === 'sleeping' ? 0.18 : 0.25

    this.updateFace(state, dt)
    this.updateFeet(state)
  }

  private updateFace(state: VisualState, dt: number): void {
    // Blinking.
    this.blinkTimer -= dt
    if (this.blinkTimer <= 0) {
      this.blinkPhase = 0.14
      this.blinkTimer = 2 + Math.random() * 4
    }
    if (this.blinkPhase > 0) this.blinkPhase -= dt

    const eyesClosed = state === 'sleeping' || this.blinkPhase > 0 || (state === 'happy' && this.leanX !== 0)

    this.lids.clear()
    if (eyesClosed) {
      this.lids
        .moveTo(-14, -4)
        .quadraticCurveTo(-9, 0, -4, -4)
        .moveTo(4, -4)
        .quadraticCurveTo(9, 0, 14, -4)
        .stroke({ width: 2.4, color: this.colors.bodyDark, cap: 'round' })
    }
    this.eyeWhites.visible = !eyesClosed
    this.pupils.visible = !eyesClosed

    // Eye tracking: pupils drift toward the cursor — the pet watches YOU.
    if (!eyesClosed && this.lookAt) {
      const local = this.head.toLocal(this.lookAt)
      const angle = Math.atan2(local.y + 4, local.x)
      const dist = Math.min(2.6, Math.hypot(local.x, local.y) * 0.02)
      this.pupils.position.set(Math.cos(angle) * dist, Math.sin(angle) * dist)
      this.head.rotation = Math.max(-0.08, Math.min(0.08, local.x * 0.0012))
    } else {
      this.pupils.position.set(0, 0)
      this.head.rotation *= 0.9
    }

    // Mouth per state.
    this.mouth.clear()
    const m = this.mouth
    switch (state) {
      case 'happy':
        m.moveTo(-6, 4).quadraticCurveTo(0, 10, 6, 4).stroke({ width: 2.4, color: this.colors.bodyDark, cap: 'round' })
        break
      case 'sad':
        m.moveTo(-5, 8).quadraticCurveTo(0, 4, 5, 8).stroke({ width: 2.2, color: this.colors.bodyDark, cap: 'round' })
        break
      case 'eating': {
        const open = (Math.sin(this.t * 18) + 1) / 2
        m.ellipse(0, 6, 4, 1.5 + open * 4).fill(0x4a2f2a)
        break
      }
      case 'vocalizing': {
        const open = (Math.sin(this.t * 12) + 1) / 2
        m.ellipse(0, 6, 3, 2 + open * 3).fill(0x4a2f2a)
        break
      }
      case 'scared':
        m.ellipse(0, 7, 2.5, 3).fill(0x4a2f2a)
        break
      case 'sleeping':
        m.moveTo(-3, 6).quadraticCurveTo(0, 8, 3, 6).stroke({ width: 2, color: this.colors.bodyDark, cap: 'round' })
        break
      default:
        m.moveTo(-4, 6).quadraticCurveTo(0, 8.5, 4, 6).stroke({ width: 2.2, color: this.colors.bodyDark, cap: 'round' })
    }

    this.cheeks.visible = state === 'happy' || (this.mood === 'thriving' && state === 'idle')
  }

  private updateFeet(state: VisualState): void {
    this.feet.clear()
    const step = state === 'exploring' || state === 'happy' ? Math.sin(this.t * 9) * 3 : 0
    this.feet
      .ellipse(-14, 36 + step, 8, 5)
      .fill(this.colors.bodyDark)
    this.feet
      .ellipse(14, 36 - step, 8, 5)
      .fill(this.colors.bodyDark)
  }

  private currentScale(): number {
    return STAGE_SCALE[this.stage]
  }

  // ——— Static drawing (re-run on palette/mood/stage change) ———

  private redraw(): void {
    const c = this.colors

    this.shadow.clear().ellipse(0, 42, 34, 8).fill({ color: 0x000000, alpha: 1 })
    this.shadow.alpha = 0.25

    this.tail.clear().circle(-34, 16, 9).fill(c.bodyDark)

    this.body
      .clear()
      .ellipse(0, 4, 36, 38)
      .fill(c.body)
      .ellipse(-10, -10, 22, 22)
      .fill({ color: 0xffffff, alpha: 0.12 })

    // Genome pattern overlay (GDD: visual customization seeded by genome).
    this.pattern.clear()
    if (this.palette.pattern === 'spots') {
      const spots = [
        [14, -8, 5],
        [-6, 18, 4],
        [20, 14, 3.5],
        [-18, -2, 3]
      ]
      for (const [sx, sy, sr] of spots) this.pattern.circle(sx, sy, sr).fill({ color: c.pattern, alpha: 0.55 })
    } else if (this.palette.pattern === 'stripes') {
      for (let i = -1; i <= 1; i++) {
        this.pattern
          .moveTo(i * 14 - 6, -28)
          .quadraticCurveTo(i * 14 + 6, 0, i * 14 - 4, 30)
          .stroke({ width: 5, color: c.pattern, alpha: 0.4, cap: 'round' })
      }
    } else if (this.palette.pattern === 'gradient') {
      this.pattern.ellipse(0, 22, 34, 20).fill({ color: c.accent, alpha: 0.28 })
    }

    this.belly.clear().ellipse(2, 18, 20, 16).fill({ color: c.belly, alpha: 0.9 })

    // Ears: shape morphs with curiosity (perky) vs fear (folded).
    this.ears.clear()
    const perk = 6 + this.traits.curiosity * 10 - this.traits.fearThreshold * 6
    this.ears
      .moveTo(-22, -24)
      .quadraticCurveTo(-30, -34 - perk, -14, -36)
      .quadraticCurveTo(-10, -28, -16, -22)
      .fill(c.body)
      .moveTo(22, -24)
      .quadraticCurveTo(30, -34 - perk, 14, -36)
      .quadraticCurveTo(10, -28, 16, -22)
      .fill(c.body)
    this.ears.circle(-19, -30, 3).fill({ color: c.accent, alpha: 0.7 })
    this.ears.circle(19, -30, 3).fill({ color: c.accent, alpha: 0.7 })

    this.eyeWhites
      .clear()
      .ellipse(-9, -4, 6.5, 7.5)
      .fill(0xffffff)
      .ellipse(9, -4, 6.5, 7.5)
      .fill(0xffffff)

    this.pupils
      .clear()
      .circle(-9, -3, 3.2)
      .fill(0x2b2b33)
      .circle(9, -3, 3.2)
      .fill(0x2b2b33)
      .circle(-7.8, -4.4, 1.1)
      .fill(0xffffff)
      .circle(10.2, -4.4, 1.1)
      .fill(0xffffff)

    this.cheeks
      .clear()
      .ellipse(-16, 3, 4.5, 3)
      .fill({ color: 0xff8da1, alpha: 0.5 })
      .ellipse(16, 3, 4.5, 3)
      .fill({ color: 0xff8da1, alpha: 0.5 })
    this.cheeks.visible = false
  }
}
