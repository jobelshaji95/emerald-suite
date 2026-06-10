import { Graphics } from 'pixi.js'

export type FoodKind = 'berry' | 'cookie' | 'leaf'

/** A dropped morsel: falls to the ground and waits for the pet to notice. */
export class FoodItem {
  readonly g = new Graphics()
  x = 0
  y = 0
  vy = 0
  settled = false
  consumed = false
  readonly kind: FoodKind
  readonly color: number

  constructor(kind: FoodKind, x: number, y: number) {
    this.kind = kind
    this.x = x
    this.y = y
    this.color = kind === 'berry' ? 0xc95d8f : kind === 'cookie' ? 0xc9914d : 0x6fae5c
    this.draw()
    this.g.position.set(x, y)
  }

  private draw(): void {
    const g = this.g
    if (this.kind === 'berry') {
      g.circle(0, 0, 7).fill(this.color)
      g.circle(-2, -2, 2).fill({ color: 0xffffff, alpha: 0.4 })
      g.moveTo(0, -7).lineTo(2, -11).stroke({ width: 2, color: 0x5d8f4d, cap: 'round' })
    } else if (this.kind === 'cookie') {
      g.circle(0, 0, 8).fill(this.color)
      for (const [cx, cy] of [
        [-3, -2],
        [2, 1],
        [0, -4],
        [3, -3]
      ])
        g.circle(cx, cy, 1.3).fill(0x6b4226)
    } else {
      g.ellipse(0, 0, 9, 5).fill(this.color)
      g.moveTo(-8, 0).lineTo(8, 0).stroke({ width: 1, color: 0x4d7a3d })
    }
  }

  update(dt: number, groundY: number): void {
    if (!this.settled) {
      this.vy += 700 * dt
      this.y += this.vy * dt
      const floor = groundY + 26
      if (this.y >= floor) {
        this.y = floor
        this.settled = true
      }
      this.g.position.set(this.x, this.y)
    }
  }

  /** Shrink away as the pet chomps. */
  bite(): void {
    this.g.scale.set(this.g.scale.x * 0.72)
  }
}
