import 'pixi.js/unsafe-eval' // CSP-safe shader codegen — we ship with eval disabled
import { Application, Container, Point } from 'pixi.js'
import type { InteractionType, StateSnapshot } from '@core/types'
import * as sfx from '../audio/synth'
import { Ball } from './Ball'
import { hsl } from './colors'
import { Egg, EGG_TAPS_TO_HATCH } from './Egg'
import { FoodItem, type FoodKind } from './FoodItem'
import { Particles } from './Particles'
import { Pet } from './Pet'
import { World } from './World'

/**
 * Scene: the renderer-side presentation brain. The simulation (main process)
 * decides *what* the pet wants; the scene decides how that reads on screen —
 * movement, chasing, eating sequences, stroke detection, and all the juice.
 */

export interface SceneCallbacks {
  onInteract: (type: InteractionType) => void
  onEggTap: (taps: number, hatched: boolean) => void
  onPetTapWhileNamed?: () => void
}

type EatPhase = { food: FoodItem; phase: 'walking' | 'sniffing' | 'eating' | 'refusing'; t: number } | null

export class Scene {
  private app = new Application()
  private world = new World()
  private particles = new Particles()
  private stage = new Container()
  private pet: Pet | null = null
  private egg: Egg | null = null
  private ball: Ball | null = null
  private foods: FoodItem[] = []
  private cb: SceneCallbacks
  private snap: StateSnapshot | null = null

  private cursor: Point | null = null
  private stroking = false
  private strokeDist = 0
  private lastStrokeAt = 0
  private lastStrokeX = 0
  private lastBallRewardAt = 0
  private eat: EatPhase = null
  private callTarget: number | null = null
  private wanderTimer = 2
  private zzzTimer = 0
  private perkCooldown = 0
  private destroyed = false
  private resizeObserver: ResizeObserver | null = null

  constructor(callbacks: SceneCallbacks) {
    this.cb = callbacks
  }

  async init(host: HTMLElement): Promise<void> {
    await this.app.init({
      resizeTo: host,
      backgroundAlpha: 0,
      antialias: true,
      preference: 'webgl'
    })
    if (this.destroyed) return
    host.appendChild(this.app.canvas)
    this.app.stage.addChild(this.world.root, this.stage, this.particles.root)
    this.world.resize(this.width(), this.height())
    this.particles.resize(this.width(), this.height())

    this.app.stage.eventMode = 'static'
    this.app.stage.hitArea = this.app.screen
    this.app.stage.on('pointermove', (e) => this.onPointerMove(e.global.x, e.global.y))
    this.app.stage.on('pointerdown', (e) => this.onPointerDown(e.global.x, e.global.y))
    this.app.stage.on('pointerup', () => this.onPointerUp())
    this.app.stage.on('pointerupoutside', () => this.onPointerUp())
    this.app.stage.on('pointerleave', () => {
      this.cursor = null
      this.onPointerUp()
    })

    this.app.ticker.maxFPS = 60
    this.app.ticker.add((ticker) => this.update(ticker.deltaMS / 1000))

    // Track the host element's size (the world area shrinks when the HUD
    // mounts) — Pixi's resizeTo only reacts to window resizes on its own.
    this.resizeObserver = new ResizeObserver(() => {
      this.app.resize()
      this.world.resize(this.width(), this.height())
      this.particles.resize(this.width(), this.height())
      if (this.pet) this.pet.groundY = this.groundY()
      this.egg?.root.position.set(this.width() / 2, this.groundY() + 8)
    })
    this.resizeObserver.observe(host)

    // <1% idle CPU target (GDD §8.3): stop rendering whenever hidden.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.app.ticker.stop()
      else this.app.ticker.start()
    })
  }

  destroy(): void {
    this.destroyed = true
    this.resizeObserver?.disconnect()
    this.app.destroy(true, { children: true })
  }

  private width(): number {
    return this.app.screen.width
  }
  private height(): number {
    return this.app.screen.height
  }
  private groundY(): number {
    return this.world.groundY()
  }
  private bounds(): { left: number; right: number } {
    return { left: 44, right: this.width() - 44 }
  }

  // ——— State sync from the simulation ———

  updateSnapshot(snap: StateSnapshot): void {
    this.snap = snap
    if (snap.pet.hatchedAt === null) {
      this.ensureEgg(snap)
      return
    }
    // Clear any egg lingering from the hatch IPC round-trip.
    if (this.egg) {
      this.stage.removeChild(this.egg.root)
      this.egg.root.destroy({ children: true })
      this.egg = null
    }
    this.ensurePet(snap)
    const pet = this.pet!
    pet.setMood(snap.pet.mood)
    pet.setStage(snap.stage)
    pet.setSleeping(snap.pet.currentAction === 'sleep' && !this.eat && this.callTarget === null)
    pet.setReducedMotion(snap.settings.reducedMotion)
  }

  private hatchPending = false

  private ensureEgg(snap: StateSnapshot): void {
    if (this.egg || this.pet || this.hatchPending) return
    this.egg = new Egg(snap.pet.palette.hue)
    this.egg.root.position.set(this.width() / 2, this.groundY() + 8)
    this.stage.addChild(this.egg.root)
    this.egg.root.on('pointerdown', () => this.tapEgg())
    this.egg.root.on('pointerover', () => this.egg?.hoverNudge())
  }

  /** Tap the egg — from a pointer event or the QA autopilot. */
  tapEgg(): void {
    if (!this.egg || !this.snap) return
    const hatched = this.egg.tap()
    sfx.crack(this.egg.taps)
    if (hatched) {
      const c = this.egg.globalCenter()
      this.particles.sparkle(c.x, c.y, hsl(this.snap.pet.palette.hue, 0.7, 0.7))
      sfx.hatchFanfare()
      this.hatchPending = true
      this.stage.removeChild(this.egg.root)
      this.egg.root.destroy({ children: true })
      this.egg = null
    }
    this.cb.onEggTap(this.egg?.taps ?? EGG_TAPS_TO_HATCH, hatched)
  }

  /** Alias used by the autopilot via executeJavaScript. */
  simulateEggTap(): void {
    this.tapEgg()
  }

  private ensurePet(snap: StateSnapshot): void {
    if (this.pet) return
    this.pet = new Pet(snap.pet.palette, snap.pet.traits)
    this.pet.x = this.width() / 2
    this.pet.groundY = this.groundY()
    this.stage.addChild(this.pet.root)
    // Imprinting: the hatchling's first act is finding your cursor.
    if (this.cursor) this.pet.moveTo(Math.max(60, Math.min(this.width() - 60, this.cursor.x)))
  }

  // ——— Player actions from the UI tray ———

  dropFood(kind: FoodKind, clientX: number, clientY: number): void {
    const rect = this.app.canvas.getBoundingClientRect()
    const x = Math.max(20, Math.min(this.width() - 20, clientX - rect.left))
    const y = Math.max(20, clientY - rect.top)
    const food = new FoodItem(kind, x, y)
    this.foods.push(food)
    this.stage.addChild(food.g)
    sfx.pop()
  }

  throwBall(clientX: number, clientY: number, vx: number, vy: number): void {
    const rect = this.app.canvas.getBoundingClientRect()
    if (!this.ball && this.snap) {
      this.ball = new Ball(
        hsl(this.snap.pet.palette.accentHue, 0.7, 0.6),
        hsl(this.snap.pet.palette.accentHue, 0.7, 0.4)
      )
      this.stage.addChild(this.ball.g)
    }
    this.ball?.throwFrom(
      Math.max(16, Math.min(this.width() - 16, clientX - rect.left)),
      Math.max(16, clientY - rect.top),
      Math.max(-420, Math.min(420, vx)),
      Math.max(-520, Math.min(200, vy))
    )
  }

  /** Whistle: pet decides (via main) whether to come. */
  callPet(willCome: boolean): void {
    sfx.whistle()
    if (!this.pet || !this.snap) return
    if (willCome) {
      this.callTarget = this.width() / 2
    } else {
      // A pointed ear-flick of acknowledgment... and nothing more.
      this.pet.playVocalize(0.5)
    }
  }

  bubbleAnchor(): { x: number; y: number } | null {
    if (this.pet) {
      const p = this.pet.bubbleAnchor()
      return { x: p.x, y: p.y }
    }
    if (this.egg) {
      const c = this.egg.globalCenter()
      return { x: c.x, y: c.y - 70 }
    }
    return null
  }

  petVisualState(): string {
    return this.pet?.visualState() ?? 'egg'
  }

  vocalize(durationMs: number): void {
    this.pet?.playVocalize(durationMs / 1000)
  }

  celebrate(): void {
    if (!this.pet) return
    this.pet.burstHappy()
    const a = this.pet.bubbleAnchor()
    this.particles.sparkle(a.x, a.y + 30)
  }

  // ——— Pointer interactions (stroking, hover awareness) ———

  private onPointerMove(x: number, y: number): void {
    this.cursor = new Point(x, y)
    if (!this.pet || !this.snap) return

    if (this.stroking) {
      this.strokeDist += Math.abs(x - this.lastStrokeX)
      this.lastStrokeX = x
      this.pet.leanToward(x)
      const now = performance.now()
      if (this.strokeDist > 70 && now - this.lastStrokeAt > 700) {
        this.strokeDist = 0
        this.lastStrokeAt = now
        const { traits } = this.snap.pet
        const trust = this.snap.pet.trust
        // Fearful, unfamiliar pets flinch at touch — and warm up over time.
        if (Math.random() < traits.fearThreshold * (1 - trust) * 0.6) {
          this.pet.flinch()
        } else {
          this.pet.burstHappy()
          const a = this.pet.bubbleAnchor()
          this.particles.hearts(a.x, a.y + 26, 2 + Math.round(traits.sociability * 2))
          sfx.purr()
        }
        this.cb.onInteract('stroke')
      }
    } else if (this.perkCooldown <= 0 && this.isOverPet(x, y)) {
      // The pet notices your cursor approaching and perks up.
      this.perkCooldown = 3
      this.pet.burstHappy()
    }
  }

  private onPointerDown(x: number, y: number): void {
    if (this.pet && this.isOverPet(x, y)) {
      this.stroking = true
      this.strokeDist = 0
      this.lastStrokeX = x
    }
  }

  private onPointerUp(): void {
    this.stroking = false
  }

  private isOverPet(x: number, y: number): boolean {
    if (!this.pet) return false
    const dx = x - this.pet.x
    const dy = y - (this.pet.groundY - 10)
    return Math.abs(dx) < 52 && Math.abs(dy) < 70
  }

  // ——— Frame update: presentation behavior ———

  private update(dt: number): void {
    if (dt > 0.25) dt = 0.25
    this.perkCooldown -= dt
    this.world.update(this.snap?.timeOfDay ?? 0.5, dt)
    this.particles.update(dt)
    this.egg?.update(dt)

    for (const f of this.foods) f.update(dt, this.groundY())
    this.ball?.update(dt, this.groundY(), this.width(), () => sfx.bounce())

    const pet = this.pet
    const snap = this.snap
    if (!pet || !snap) return
    pet.groundY = this.groundY()

    // Eyes on you — or on the butterfly, for the easily fascinated.
    const butterfly = this.particles.butterflyPos()
    if (this.cursor) pet.setLookTarget(this.cursor)
    else if (butterfly && snap.pet.traits.curiosity > 0.5) pet.setLookTarget(new Point(butterfly.x, butterfly.y))
    else pet.setLookTarget(null)

    this.driveBehavior(pet, snap, dt, butterfly)
    pet.update(dt, this.bounds())

    if (pet.visualState() === 'sleeping') {
      this.zzzTimer -= dt
      if (this.zzzTimer <= 0) {
        this.zzzTimer = 1.4
        const a = pet.bubbleAnchor()
        this.particles.zzz(a.x, a.y + 30)
      }
    }
  }

  /** Priority-ordered presentation behavior. */
  private driveBehavior(
    pet: Pet,
    snap: StateSnapshot,
    dt: number,
    butterfly: { x: number; y: number } | null
  ): void {
    // 1) Food sequence has the highest claim on attention.
    if (!this.eat) {
      const target = this.foods.find((f) => f.settled && !f.consumed)
      if (target) this.eat = { food: target, phase: 'walking', t: 0 }
    }
    if (this.eat) {
      this.runEatSequence(pet, snap, dt)
      return
    }

    // 2) Coming when called.
    if (this.callTarget !== null) {
      pet.moveTo(this.callTarget)
      if (!pet.isMoving) {
        this.callTarget = null
        pet.burstHappy()
        sfx.chirp(snap.pet.palette.hue, snap.pet.traits.expressiveness)
        this.cb.onInteract('call')
      }
      return
    }

    // 3) Ball play: chase anything that moves.
    const ball = this.ball
    if (ball?.active && pet.visualState() !== 'sleeping') {
      const moving = Math.abs(ball.vx) > 20 || Math.abs(ball.vy) > 20
      const wantsPlay = moving || (ball.isResting && snap.pet.needs.boredom < 45 && snap.pet.energy > 25)
      if (wantsPlay) {
        pet.moveTo(ball.x)
        const close = Math.abs(ball.x - pet.x) < 30 && ball.y > this.groundY() - 30
        if (close) {
          pet.burstHappy()
          ball.bat(ball.x >= pet.x ? 1 : -1)
          sfx.bounce()
          const now = performance.now()
          if (now - this.lastBallRewardAt > 8000) {
            this.lastBallRewardAt = now
            this.cb.onInteract('ball-play')
          }
        }
        return
      }
    }

    // 4) The brain's autonomous intent, read as behavior.
    switch (snap.pet.currentAction) {
      case 'sleep':
        pet.moveTo(this.width() * 0.22)
        return
      case 'approach':
        if (this.cursor) pet.moveTo(Math.max(60, Math.min(this.width() - 60, this.cursor.x)))
        else pet.moveTo(this.width() / 2)
        return
      case 'flee':
        if (this.cursor) pet.moveTo(this.cursor.x < this.width() / 2 ? this.width() - 70 : 70)
        return
      case 'play':
        // Self-entertainment: chase the butterfly if curious, else frolic.
        if (butterfly && snap.pet.traits.curiosity > 0.45) {
          pet.moveTo(butterfly.x)
        } else {
          this.wander(pet, dt, 1.6)
        }
        return
      default:
        this.wander(pet, dt, 4 - snap.pet.traits.curiosity * 2)
    }
  }

  private wander(pet: Pet, dt: number, interval: number): void {
    this.wanderTimer -= dt
    if (this.wanderTimer <= 0 && !pet.isMoving) {
      this.wanderTimer = interval + Math.random() * interval
      const b = this.bounds()
      pet.moveTo(b.left + Math.random() * (b.right - b.left))
    }
  }

  private runEatSequence(pet: Pet, snap: StateSnapshot, dt: number): void {
    const seq = this.eat!
    const food = seq.food
    seq.t += dt
    switch (seq.phase) {
      case 'walking':
        pet.moveTo(food.x + (pet.x > food.x ? 18 : -18))
        if (Math.abs(pet.x - food.x) < 26) {
          seq.phase = snap.pet.needs.hunger > 85 ? 'refusing' : 'sniffing'
          seq.t = 0
          pet.stop()
        }
        break
      case 'sniffing':
        if (seq.t > 0.5) {
          seq.phase = 'eating'
          seq.t = 0
          pet.playEat()
        }
        break
      case 'eating':
        if (seq.t > 0.3) {
          seq.t = 0
          food.bite()
          this.particles.crumbs(food.x, food.y - 4, food.color)
          sfx.crunch()
          if (food.g.scale.x < 0.3) {
            food.consumed = true
            this.removeFood(food)
            this.eat = null
            pet.burstHappy()
            this.cb.onInteract('feed')
          } else {
            pet.playEat()
          }
        }
        break
      case 'refusing':
        if (seq.t > 0.9) {
          // Sniff... and walk away. Consequences you can see.
          this.removeFood(food)
          this.eat = null
          const b = this.bounds()
          pet.moveTo(pet.x < this.width() / 2 ? b.right - 40 : b.left + 40)
          this.cb.onInteract('feed-refused')
        }
        break
    }
  }

  private removeFood(food: FoodItem): void {
    this.stage.removeChild(food.g)
    food.g.destroy()
    this.foods = this.foods.filter((f) => f !== food)
  }
}
