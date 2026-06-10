import React, { useEffect, useRef, useState } from 'react'
import type { DialogueLine } from '@core/types'
import { MOOD_BUBBLE_COLORS } from '../pixi/colors'

/**
 * Speech bubble (GDD §5.5): typewriter reveal, mood-colored edge, anchored
 * above the pet, fades after 8s unless hovered.
 */
export function SpeechBubble({
  line,
  getAnchor,
  onDone
}: {
  line: DialogueLine
  getAnchor: () => { x: number; y: number } | null
  onDone: () => void
}): React.JSX.Element | null {
  const [chars, setChars] = useState(0)
  const [fading, setFading] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const hoverRef = useRef(false)
  const ref = useRef<HTMLDivElement>(null)

  // Typewriter reveal.
  useEffect(() => {
    setChars(0)
    setFading(false)
    const iv = setInterval(() => {
      setChars((c) => {
        if (c >= line.text.length) {
          clearInterval(iv)
          return c
        }
        return c + 1
      })
    }, 28)
    return () => clearInterval(iv)
  }, [line])

  // 8s lifetime unless the cursor lingers near it. The bubble itself is
  // click-through (so it never blocks petting), so "hover" is proximity.
  useEffect(() => {
    const onMove = (e: MouseEvent): void => {
      const r = ref.current?.getBoundingClientRect()
      hoverRef.current =
        !!r &&
        e.clientX > r.left - 12 &&
        e.clientX < r.right + 12 &&
        e.clientY > r.top - 12 &&
        e.clientY < r.bottom + 12
    }
    window.addEventListener('mousemove', onMove)
    const start = Date.now()
    const iv = setInterval(() => {
      if (hoverRef.current) return
      if (Date.now() - start > 8000) {
        setFading(true)
        setTimeout(onDone, 520)
        clearInterval(iv)
      }
    }, 250)
    return () => {
      window.removeEventListener('mousemove', onMove)
      clearInterval(iv)
    }
  }, [line, onDone])

  // Follow the pet.
  useEffect(() => {
    let raf = 0
    const track = (): void => {
      const a = getAnchor()
      if (a) {
        const el = ref.current
        const halfW = (el?.offsetWidth ?? 120) / 2
        const x = Math.max(halfW + 6, Math.min(window.innerWidth - halfW - 6, a.x))
        setPos({ x, y: Math.max(40, a.y + 36) })
      }
      raf = requestAnimationFrame(track)
    }
    raf = requestAnimationFrame(track)
    return () => cancelAnimationFrame(raf)
  }, [getAnchor])

  if (!pos) return null
  return (
    <div
      ref={ref}
      className={`bubble${fading ? ' fading' : ''}`}
      style={
        { left: pos.x, top: pos.y, '--mood': MOOD_BUBBLE_COLORS[line.mood] } as React.CSSProperties
      }
    >
      {line.text.slice(0, chars)}
      {chars < line.text.length && <span className="caret">&nbsp;</span>}
    </div>
  )
}
