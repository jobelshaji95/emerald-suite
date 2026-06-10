import React, { useRef, useState } from 'react'
import type { StateSnapshot } from '@core/types'
import type { FoodKind } from '../pixi/FoodItem'

/**
 * The HUD: need meters (behavior comes first, meters confirm what you can
 * already see) and the tactile tray — drag food into the world, grab and
 * fling the ball, whistle for your pet.
 */

const FOODS: { kind: FoodKind; emoji: string; label: string }[] = [
  { kind: 'berry', emoji: '🫐', label: 'Berry' },
  { kind: 'cookie', emoji: '🍪', label: 'Cookie' }
]

interface DragState {
  kind: 'food' | 'ball'
  food?: FoodKind
  emoji: string
  x: number
  y: number
  samples: { x: number; y: number; t: number }[]
}

export function Hud({
  snap,
  onDropFood,
  onThrowBall,
  onWhistle
}: {
  snap: StateSnapshot
  onDropFood: (kind: FoodKind, x: number, y: number) => void
  onThrowBall: (x: number, y: number, vx: number, vy: number) => void
  onWhistle: () => void
}): React.JSX.Element {
  const [drag, setDrag] = useState<DragState | null>(null)
  const dragRef = useRef<DragState | null>(null)

  const beginDrag = (e: React.PointerEvent, state: Omit<DragState, 'x' | 'y' | 'samples'>): void => {
    e.preventDefault()
    const d: DragState = { ...state, x: e.clientX, y: e.clientY, samples: [] }
    dragRef.current = d
    setDrag(d)

    const move = (ev: PointerEvent): void => {
      const cur = dragRef.current
      if (!cur) return
      const next = { ...cur, x: ev.clientX, y: ev.clientY }
      next.samples = [...cur.samples.slice(-5), { x: ev.clientX, y: ev.clientY, t: performance.now() }]
      dragRef.current = next
      setDrag(next)
    }
    const up = (ev: PointerEvent): void => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      const cur = dragRef.current
      dragRef.current = null
      setDrag(null)
      if (!cur) return
      // Only counts if released over the world area (above the HUD).
      const worldEl = document.querySelector('.world')
      const rect = worldEl?.getBoundingClientRect()
      if (!rect || ev.clientY > rect.bottom || ev.clientY < rect.top) return
      if (cur.kind === 'food' && cur.food) {
        onDropFood(cur.food, ev.clientX, ev.clientY)
      } else if (cur.kind === 'ball') {
        const s = cur.samples
        let vx = 0
        let vy = -120
        if (s.length >= 2) {
          const a = s[0]
          const b = s[s.length - 1]
          const dt = Math.max(0.016, (b.t - a.t) / 1000)
          vx = ((b.x - a.x) / dt) * 0.55
          vy = ((b.y - a.y) / dt) * 0.55
        }
        onThrowBall(ev.clientX, ev.clientY, vx, vy)
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const needs = snap.pet.needs
  return (
    <div className="hud">
      <div className="meters">
        <Meter cls="hunger" label="Hunger" value={needs.hunger} />
        <Meter cls="boredom" label="Fun" value={needs.boredom} />
        <Meter cls="social" label="Social" value={needs.social} />
      </div>
      <div className="tray">
        {FOODS.map((f) => (
          <div
            key={f.kind}
            className="tray-item"
            title={`Drag a ${f.label.toLowerCase()} into the world`}
            onPointerDown={(e) => beginDrag(e, { kind: 'food', food: f.kind, emoji: f.emoji })}
          >
            {f.emoji}
          </div>
        ))}
        <div
          className="tray-item"
          title="Grab and fling the ball"
          onPointerDown={(e) => beginDrag(e, { kind: 'ball', emoji: '⚾' })}
        >
          🥎
        </div>
        <button
          className="tray-item button"
          title={`Call ${snap.pet.name ?? 'your pet'}`}
          onClick={onWhistle}
          style={{ fontSize: 18, border: 'none', color: 'inherit' }}
        >
          📣
        </button>
        <div className="hint">
          drag food &amp; toss the ball
          <br />
          press &amp; stroke to pet
        </div>
      </div>
      {drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
          {drag.emoji}
        </div>
      )}
    </div>
  )
}

function Meter({ cls, label, value }: { cls: string; label: string; value: number }): React.JSX.Element {
  return (
    <div className={`meter ${cls}${value < 30 ? ' low' : ''}`}>
      <div className="label">
        <span>{label}</span>
        <span>{Math.round(value)}</span>
      </div>
      <div className="bar">
        <div className="fill" style={{ width: `${Math.max(2, value)}%` }} />
      </div>
    </div>
  )
}
