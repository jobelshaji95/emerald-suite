import React, { useEffect, useRef, useState } from 'react'
import type { StateSnapshot, TraitId } from '@core/types'
import { TRAITS } from '@core/types'
import { TRAIT_LABELS } from '@core/genome'
import { STAGE_LABELS } from '@core/lifecycle'
import { MOOD_LABELS } from '@core/mood'

/** Pet Profile: who they are, the moments you've shared, what they've said. */
export function PetProfile({
  snap,
  onClose
}: {
  snap: StateSnapshot
  onClose: () => void
}): React.JSX.Element {
  const [tab, setTab] = useState<'about' | 'moments' | 'memory'>('about')
  const pet = snap.pet

  return (
    <div className="overlay" onClick={onClose}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2>{pet.name}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close profile">
            ✕
          </button>
        </div>
        <p>
          {STAGE_LABELS[snap.stage]} · {Math.floor(snap.ageDays)} day
          {Math.floor(snap.ageDays) === 1 ? '' : 's'} old · feeling{' '}
          {MOOD_LABELS[pet.mood].toLowerCase()}
        </p>

        <div className="tabs">
          <button className={tab === 'about' ? 'active' : ''} onClick={() => setTab('about')}>
            Nature
          </button>
          <button className={tab === 'moments' ? 'active' : ''} onClick={() => setTab('moments')}>
            Moments
          </button>
          <button className={tab === 'memory' ? 'active' : ''} onClick={() => setTab('memory')}>
            Memory
          </button>
        </div>

        {tab === 'about' && (
          <>
            <div className="dna">{pet.dna}</div>
            {TRAITS.map((t: TraitId) => (
              <div className="trait-row" key={t}>
                <span className="tname">{TRAIT_LABELS[t]}</span>
                <div className="tbar">
                  <div className="tfill" style={{ width: `${Math.round(pet.traits[t] * 100)}%` }} />
                </div>
              </div>
            ))}
            <h3>Wellbeing</h3>
            <Sparkline data={pet.moodHistory.map((m) => m.value)} />
            <p style={{ fontSize: 10.5, marginTop: 4 }}>
              Trust: {Math.round(pet.trust * 100)}% · {pet.stats.strokes} pets ·{' '}
              {pet.stats.meals} meals · {pet.stats.ballGames} games · {pet.stats.naps} naps
            </p>
          </>
        )}

        {tab === 'moments' &&
          (pet.milestones.length === 0 ? (
            <p>No moments yet — they're all still ahead of you.</p>
          ) : (
            [...pet.milestones].reverse().map((m) => (
              <div className="moment" key={m.id}>
                <div className="dot" />
                <div>
                  <div className="mtitle">{m.title}</div>
                  <div className="mdesc">{m.description}</div>
                  <div className="mdesc" style={{ fontSize: 10 }}>
                    {new Date(m.at).toLocaleString()}
                  </div>
                </div>
              </div>
            ))
          ))}

        {tab === 'memory' &&
          (pet.dialogueHistory.length === 0 ? (
            <p>{pet.name} hasn't spoken yet. Give it a little time.</p>
          ) : (
            [...pet.dialogueHistory]
              .slice(-10)
              .reverse()
              .map((d, i) => (
                <div className="memory-line" key={i}>
                  “{d.text}”<span className="when">{new Date(d.at).toLocaleString()}</span>
                </div>
              ))
          ))}
      </div>
    </div>
  )
}

function Sparkline({ data }: { data: number[] }): React.JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    const g = canvas.getContext('2d')
    if (!g) return
    g.scale(dpr, dpr)
    g.clearRect(0, 0, w, h)
    const points = data.length >= 2 ? data : [60, ...data, data[data.length - 1] ?? 60]
    g.beginPath()
    points.forEach((v, i) => {
      const x = (i / (points.length - 1)) * (w - 8) + 4
      const y = h - 6 - (v / 100) * (h - 12)
      if (i === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    })
    g.strokeStyle = '#7ee3b1'
    g.lineWidth = 2
    g.lineJoin = 'round'
    g.stroke()
  }, [data])
  return <canvas ref={ref} className="sparkline" />
}
