import { Container, Graphics } from 'pixi.js'
import { hsl } from './colors'

/**
 * The terrarium (GDD §6.1): soft parallax background with a real day/night
 * cycle that follows the player's actual clock — at night the pet's world
 * gets stars; in the morning it gets light. Aesthetic only, but it makes the
 * sidebar feel like a living place rather than a widget.
 */
export class World {
  readonly root = new Container()
  private sky = new Graphics()
  private stars = new Container()
  private hillsFar = new Graphics()
  private hillsNear = new Graphics()
  private ground = new Graphics()
  private plants = new Graphics()
  private width = 400
  private height = 600
  private lastPhase = -1

  constructor() {
    this.root.addChild(this.sky, this.stars, this.hillsFar, this.hillsNear, this.ground, this.plants)
    for (let i = 0; i < 26; i++) {
      const star = new Graphics().circle(0, 0, Math.random() * 1.3 + 0.4).fill(0xfff8e1)
      star.position.set(Math.random(), Math.random()) // normalized; scaled in resize
      star.alpha = 0.4 + Math.random() * 0.6
      this.stars.addChild(star)
    }
  }

  resize(width: number, height: number): void {
    this.width = width
    this.height = height
    this.stars.children.forEach((s, i) => {
      s.position.set(((i * 89) % 100) / 100 * width, (((i * 37) % 60) / 100) * height)
    })
    this.lastPhase = -1
    this.update(this.lastTimeOfDay, 0)
  }

  groundY(): number {
    return this.height - 92
  }

  private lastTimeOfDay = 0.5

  update(timeOfDay: number, dt: number): void {
    this.lastTimeOfDay = timeOfDay
    // Quantize so we only redraw a few times an hour, not every frame.
    const phase = Math.round(timeOfDay * 96)
    // Twinkle is cheap — run it every frame at night.
    const night = timeOfDay < 0.23 || timeOfDay > 0.85
    if (night && dt > 0) {
      this.stars.children.forEach((s, i) => {
        s.alpha = 0.35 + Math.abs(Math.sin(performance.now() / 900 + i)) * 0.55
      })
    }
    if (phase === this.lastPhase) return
    this.lastPhase = phase

    const w = this.width
    const h = this.height
    const light = dayLight(timeOfDay) // 0 night … 1 midday

    const skyTop = hsl(222 - light * 18, 0.5 - light * 0.15, 0.12 + light * 0.55)
    const skyBottom = hsl(210 - light * 30, 0.45, 0.2 + light * 0.55)
    this.sky
      .clear()
      .rect(0, 0, w, h * 0.55)
      .fill(skyTop)
      .rect(0, h * 0.4, w, h * 0.6)
      .fill(skyBottom)
    // Soft blend band
    this.sky.rect(0, h * 0.38, w, h * 0.1).fill({ color: skyBottom, alpha: 0.6 })

    this.stars.visible = night
    this.stars.alpha = night ? 1 : 0

    const farCol = hsl(150, 0.25, 0.16 + light * 0.22)
    this.hillsFar
      .clear()
      .moveTo(0, h * 0.62)
      .quadraticCurveTo(w * 0.3, h * 0.5, w * 0.55, h * 0.6)
      .quadraticCurveTo(w * 0.8, h * 0.68, w, h * 0.56)
      .lineTo(w, h)
      .lineTo(0, h)
      .fill(farCol)

    const nearCol = hsl(140, 0.3, 0.2 + light * 0.24)
    this.hillsNear
      .clear()
      .moveTo(0, h * 0.72)
      .quadraticCurveTo(w * 0.35, h * 0.62, w * 0.7, h * 0.72)
      .quadraticCurveTo(w * 0.88, h * 0.77, w, h * 0.7)
      .lineTo(w, h)
      .lineTo(0, h)
      .fill(nearCol)

    const groundCol = hsl(95, 0.28, 0.24 + light * 0.22)
    const gy = this.groundY()
    this.ground
      .clear()
      .moveTo(0, gy + 30)
      .quadraticCurveTo(w / 2, gy + 16, w, gy + 30)
      .lineTo(w, h)
      .lineTo(0, h)
      .fill(groundCol)

    // A few tufts and a little flower — the pet's favorite spot.
    this.plants.clear()
    const tuft = hsl(110, 0.3, 0.3 + light * 0.2)
    for (const [tx, s] of [
      [w * 0.12, 1],
      [w * 0.82, 0.8],
      [w * 0.4, 0.6]
    ] as const) {
      for (let b = -2; b <= 2; b++) {
        this.plants
          .moveTo(tx + b * 3, gy + 34)
          .quadraticCurveTo(tx + b * 5, gy + 18 * s, tx + b * 7, gy + 14 * s)
          .stroke({ width: 2, color: tuft, cap: 'round' })
      }
    }
    this.plants.circle(w * 0.86, gy + 16, 4).fill(hsl(350, 0.6, 0.62 + light * 0.1))
    this.plants.circle(w * 0.86, gy + 16, 1.6).fill(hsl(45, 0.8, 0.6))
    this.plants
      .moveTo(w * 0.86, gy + 20)
      .lineTo(w * 0.86, gy + 34)
      .stroke({ width: 2, color: tuft })
  }
}

/** 0 at deep night, 1 at midday, smooth dawn/dusk ramps. */
function dayLight(t: number): number {
  const x = Math.cos((t - 0.5) * Math.PI * 2) // 1 at noon, -1 at midnight
  return Math.max(0, Math.min(1, x * 0.7 + 0.45))
}
