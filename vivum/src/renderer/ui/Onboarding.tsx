import React, { useEffect, useState } from 'react'
import type { StateSnapshot, TraitId } from '@core/types'
import { TRAITS } from '@core/types'
import { TRAIT_LABELS } from '@core/genome'
import { STAGE_LABELS } from '@core/lifecycle'

/**
 * The first-session arc (the demo's emotional spine):
 * welcome → tap the egg to hatch → genome reveal → name your companion.
 */

export function WelcomeOverlay({ onBegin }: { onBegin: () => void }): React.JSX.Element {
  return (
    <div className="overlay">
      <div className="card onboard-center">
        <div className="big">Vivum</div>
        <p>A living pet. A modern creature.</p>
        <p style={{ marginTop: 12 }}>
          Something small is waiting to meet you. It will hatch with its own nature, learn from how
          you treat it, and grow up on the edge of your screen.
        </p>
        <p style={{ marginTop: 8, fontSize: 11 }}>No two are ever alike.</p>
        <button className="primary" style={{ marginTop: 18 }} onClick={onBegin}>
          Find your egg
        </button>
      </div>
    </div>
  )
}

export function EggHint({ taps }: { taps: number }): React.JSX.Element {
  const messages = [
    'Something is stirring… tap the egg',
    'Again! It heard you.',
    'A crack! Keep going…',
    "It's pushing from inside!",
    'One more tap…'
  ]
  return <div className="egg-hint">{messages[Math.min(taps, messages.length - 1)]}</div>
}

export function NamingOverlay({
  snap,
  suggestion,
  onName
}: {
  snap: StateSnapshot
  suggestion: string
  onName: (name: string) => void
}): React.JSX.Element {
  const [name, setName] = useState(suggestion)
  const [revealed, setRevealed] = useState(0)

  useEffect(() => setName(suggestion), [suggestion])

  // Trait bars animate in one by one — the genome reveal as a moment.
  useEffect(() => {
    const iv = setInterval(() => setRevealed((r) => Math.min(TRAITS.length, r + 1)), 260)
    return () => clearInterval(iv)
  }, [])

  return (
    <div className="overlay">
      <div className="card">
        <h2>Hello, world</h2>
        <p>Your creature hatched — and looked at you first. This is who they are:</p>
        <div className="dna" title="This DNA string is unique to your pet">
          {snap.pet.dna}
        </div>
        <div>
          {TRAITS.map((t: TraitId, i) => (
            <div className="trait-row" key={t} style={{ opacity: i < revealed ? 1 : 0.15 }}>
              <span className="tname">{TRAIT_LABELS[t]}</span>
              <div className="tbar">
                <div
                  className="tfill"
                  style={{
                    width: i < revealed ? `${Math.round(snap.pet.traits[t] * 100)}%` : '0%',
                    transition: 'width 0.5s ease'
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <h3>Give them a name</h3>
        <input
          type="text"
          value={name}
          maxLength={24}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && name.trim() && onName(name)}
          autoFocus
        />
        <p style={{ marginTop: 6, fontSize: 10.5 }}>
          We suggested “{suggestion}” — it fits their nature. But you know them best.
        </p>
        <button
          className="primary"
          style={{ marginTop: 14, width: '100%' }}
          disabled={!name.trim()}
          onClick={() => onName(name)}
        >
          Meet {name.trim() || '…'} ({STAGE_LABELS[snap.stage]})
        </button>
      </div>
    </div>
  )
}
