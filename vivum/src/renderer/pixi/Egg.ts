import { Container, Graphics, Point } from 'pixi.js'
import { hsl } from './colors'

export const EGG_TAPS_TO_HATCH = 5

/**
 * The onboarding egg: the player's first act is helping their pet into the
 * world. Each tap wobbles it harder and spreads another crack.
 */
export class Egg {
  readonly root = new Container()
  private shell = new Graphics()
  private cracks = new Graphics()
  private shadow = new Graphics()
  taps = 0
  private wobble = 0
  private wobbleVel = 0
  private t = 0
  private hue: number

  constructor(hue: number) {
    this.hue = hue
    this.root.addChild(this.shadow, this.shell, this.cracks)
    this.draw()
    this.root.eventMode = 'static'
    this.root.cursor = 'pointer'
  }

  private draw(): void {
    const base = hsl(this.hue, 0.25, 0.88)
    const speck = hsl(this.hue, 0.45, 0.62)
    this.shadow.clear().ellipse(0, 44, 30, 7).fill({ color: 0x000000, alpha: 0.22 })
    this.shell
      .clear()
      .ellipse(0, 0, 32, 42)
      .fill(base)
      .ellipse(-9, -12, 14, 18)
      .fill({ color: 0xffffff, alpha: 0.35 })
    for (const [sx, sy, sr] of [
      [10, -16, 3],
      [-14, 6, 2.5],
      [14, 12, 2],
      [-4, 24, 2.6],
      [4, -28, 2]
    ]) {
      this.shell.circle(sx, sy, sr).fill({ color: speck, alpha: 0.5 })
    }
  }

  /** Returns true when this tap hatches the egg. */
  tap(): boolean {
    this.taps++
    this.wobbleVel += 6 + this.taps * 2
    const c = this.cracks
    const seedAngle = (this.taps * 137) % 360
    const a = (seedAngle * Math.PI) / 180
    const sx = Math.cos(a) * 16
    const sy = Math.sin(a) * 24
    c.moveTo(sx, sy)
    let x = sx
    let y = sy
    for (let i = 0; i < 4; i++) {
      x += (Math.random() - 0.5) * 18
      y += 8 + Math.random() * 6
      c.lineTo(Math.max(-26, Math.min(26, x)), Math.min(38, y))
    }
    c.stroke({ width: 1.8, color: 0x8a7a66, cap: 'round', join: 'round' })
    return this.taps >= EGG_TAPS_TO_HATCH
  }

  hoverNudge(): void {
    if (Math.abs(this.wobbleVel) < 0.5) this.wobbleVel += 1.2
  }

  update(dt: number): void {
    this.t += dt
    // Underdamped wobble spring + a faint idle stir: something is alive inside.
    this.wobbleVel += -this.wobble * 30 * dt
    this.wobbleVel *= Math.max(0, 1 - 4 * dt)
    this.wobble += this.wobbleVel * dt
    const idle = Math.sin(this.t * 0.8) * 0.01 + (Math.random() < 0.004 ? 0.05 : 0)
    this.shell.rotation = this.cracks.rotation = this.wobble * 0.05 + idle
  }

  globalCenter(): Point {
    return this.root.toGlobal(new Point(0, 0))
  }
}
