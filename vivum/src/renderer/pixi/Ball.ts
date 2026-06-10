import { Graphics } from 'pixi.js'

/**
 * The toy ball: real toss physics (gravity, wall/ground bounces, rolling
 * friction). The pet chases it, pounces, and bats it back into the air.
 */
export class Ball {
  readonly g = new Graphics()
  x = 0
  y = 0
  vx = 0
  vy = 0
  readonly radius = 11
  active = false
  /** Set true while the player is dragging it. */
  held = false

  constructor(color: number, accent: number) {
    this.g
      .circle(0, 0, this.radius)
      .fill(color)
      .moveTo(-this.radius, 0)
      .quadraticCurveTo(0, this.radius * 0.8, this.radius, 0)
      .stroke({ width: 3, color: accent })
      .circle(-3.5, -4, 2.5)
      .fill({ color: 0xffffff, alpha: 0.5 })
    this.g.visible = false
  }

  throwFrom(x: number, y: number, vx: number, vy: number): void {
    this.x = x
    this.y = y
    this.vx = vx
    this.vy = vy
    this.active = true
    this.held = false
    this.g.visible = true
  }

  /** Impulse from a pet pounce/bat. */
  bat(dir: number): void {
    this.vx = dir * (120 + Math.random() * 120)
    this.vy = -(140 + Math.random() * 120)
  }

  update(dt: number, groundY: number, width: number, onBounce: () => void): void {
    if (!this.active || this.held) {
      this.g.position.set(this.x, this.y)
      return
    }
    this.vy += 640 * dt
    this.x += this.vx * dt
    this.y += this.vy * dt

    const floor = groundY + 30 - this.radius
    if (this.y > floor) {
      this.y = floor
      if (Math.abs(this.vy) > 40) {
        this.vy = -this.vy * 0.55
        onBounce()
      } else {
        this.vy = 0
      }
      this.vx *= 0.92 // rolling friction
      if (Math.abs(this.vx) < 6 && this.vy === 0) this.vx = 0
    }
    if (this.x < this.radius + 4) {
      this.x = this.radius + 4
      this.vx = Math.abs(this.vx) * 0.7
    }
    if (this.x > width - this.radius - 4) {
      this.x = width - this.radius - 4
      this.vx = -Math.abs(this.vx) * 0.7
    }

    this.g.position.set(this.x, this.y)
    this.g.rotation += (this.vx / this.radius) * dt
  }

  get isResting(): boolean {
    return this.active && this.vx === 0 && this.vy === 0
  }
}
