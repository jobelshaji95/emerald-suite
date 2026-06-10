import { Container, Graphics } from 'pixi.js'

/** Lightweight particle system: hearts, ZZZ, crumbs, sparkles, a butterfly. */

interface Particle {
  g: Graphics
  vx: number
  vy: number
  life: number
  maxLife: number
  spin: number
  kind: string
}

export class Particles {
  readonly root = new Container()
  private pool: Particle[] = []
  private butterfly: Graphics | null = null
  private bt = 0
  private bounds = { w: 400, h: 600 }

  resize(w: number, h: number): void {
    this.bounds = { w, h }
  }

  hearts(x: number, y: number, count = 3): void {
    for (let i = 0; i < count; i++) {
      const g = new Graphics()
      drawHeart(g, 0xff7b9c)
      g.position.set(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 10)
      g.scale.set(0.5 + Math.random() * 0.5)
      this.spawn(g, (Math.random() - 0.5) * 14, -38 - Math.random() * 20, 1.4, 'heart')
    }
  }

  zzz(x: number, y: number): void {
    const g = new Graphics()
    drawZ(g, 0xcdd8ff)
    g.position.set(x + 14, y - 10)
    g.scale.set(0.7 + Math.random() * 0.5)
    this.spawn(g, 8 + Math.random() * 6, -22, 2.2, 'zzz')
  }

  crumbs(x: number, y: number, color: number): void {
    for (let i = 0; i < 6; i++) {
      const g = new Graphics().circle(0, 0, 1.5 + Math.random() * 1.5).fill(color)
      g.position.set(x + (Math.random() - 0.5) * 16, y)
      this.spawn(g, (Math.random() - 0.5) * 70, -60 - Math.random() * 40, 0.8, 'crumb')
    }
  }

  sparkle(x: number, y: number, color = 0xffe9a3): void {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const g = new Graphics().star(0, 0, 4, 3.5, 1.4).fill(color)
      g.position.set(x, y)
      this.spawn(g, Math.cos(a) * 55, Math.sin(a) * 55 - 20, 0.9, 'sparkle')
    }
  }

  /** An ambient butterfly the pet can watch and chase. */
  butterflyPos(): { x: number; y: number } | null {
    return this.butterfly ? { x: this.butterfly.x, y: this.butterfly.y } : null
  }

  private spawn(g: Graphics, vx: number, vy: number, life: number, kind: string): void {
    this.root.addChild(g)
    this.pool.push({ g, vx, vy, life, maxLife: life, spin: (Math.random() - 0.5) * 3, kind })
  }

  update(dt: number): void {
    for (let i = this.pool.length - 1; i >= 0; i--) {
      const p = this.pool[i]
      p.life -= dt
      if (p.life <= 0) {
        p.g.destroy()
        this.pool.splice(i, 1)
        continue
      }
      if (p.kind === 'crumb') p.vy += 260 * dt // gravity for crumbs
      if (p.kind === 'zzz') p.vx = 10 + Math.sin(p.life * 5) * 8
      p.g.x += p.vx * dt
      p.g.y += p.vy * dt
      p.g.rotation += p.spin * dt
      p.g.alpha = Math.min(1, p.life / (p.maxLife * 0.5))
    }

    // Butterfly: figure-eight wander in the upper world.
    this.bt += dt
    if (!this.butterfly) {
      this.butterfly = new Graphics()
      this.root.addChild(this.butterfly)
    }
    const b = this.butterfly
    const cx = this.bounds.w / 2
    const cy = this.bounds.h * 0.42
    b.position.set(
      cx + Math.sin(this.bt * 0.5) * this.bounds.w * 0.34,
      cy + Math.sin(this.bt * 1.1) * 36 + Math.sin(this.bt * 4) * 5
    )
    const flap = Math.abs(Math.sin(this.bt * 12))
    b.clear()
    b.ellipse(-3.5 * (0.4 + flap * 0.6), 0, 3.5 * (0.4 + flap * 0.6), 4.5).fill({ color: 0xffc46b, alpha: 0.95 })
    b.ellipse(3.5 * (0.4 + flap * 0.6), 0, 3.5 * (0.4 + flap * 0.6), 4.5).fill({ color: 0xffa94d, alpha: 0.95 })
    b.ellipse(0, 0, 1.2, 3.4).fill(0x5a4632)
  }
}

function drawHeart(g: Graphics, color: number): void {
  g.moveTo(0, 3)
    .bezierCurveTo(-6, -3, -3, -8, 0, -4)
    .bezierCurveTo(3, -8, 6, -3, 0, 3)
    .fill(color)
}

function drawZ(g: Graphics, color: number): void {
  g.moveTo(-3, -3).lineTo(3, -3).lineTo(-3, 3).lineTo(3, 3).stroke({ width: 1.8, color, cap: 'round', join: 'round' })
}
