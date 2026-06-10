import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { ActionId, DialogueLine, Milestone, StateSnapshot } from '@core/types'
import { STAGE_LABELS } from '@core/lifecycle'
import * as sfx from './audio/synth'
import type { FoodKind } from './pixi/FoodItem'
import { Scene } from './pixi/Scene'
import { Hud } from './ui/Hud'
import { EggHint, NamingOverlay, WelcomeOverlay } from './ui/Onboarding'
import { PetProfile } from './ui/PetProfile'
import { SettingsPanel } from './ui/SettingsPanel'
import { SpeechBubble } from './ui/SpeechBubble'

interface Toast {
  id: number
  title: string
  desc: string
  plain?: boolean
}

let toastId = 0

export function App(): React.JSX.Element {
  const [snap, setSnap] = useState<StateSnapshot | null>(null)
  const [booted, setBooted] = useState(false)
  const [line, setLine] = useState<DialogueLine | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [eggTaps, setEggTaps] = useState(0)
  const [nameSuggestion, setNameSuggestion] = useState('')
  const [showProfile, setShowProfile] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [debug, setDebug] = useState<Record<ActionId, number> | null>(null)
  const debugOn = useRef(false)

  const sceneRef = useRef<Scene | null>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const snapRef = useRef<StateSnapshot | null>(null)
  snapRef.current = snap

  const pushToast = useCallback((title: string, desc: string, plain = false): void => {
    const id = ++toastId
    setToasts((t) => [...t.slice(-2), { id, title, desc, plain }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000)
  }, [])

  // Boot: scene + IPC subscriptions.
  useEffect(() => {
    const scene = new Scene({
      onInteract: (type) => window.vivum.interact(type),
      onEggTap: (taps, hatched) => {
        setEggTaps(taps)
        if (hatched) window.vivum.hatch()
      }
    })
    sceneRef.current = scene
    ;(window as unknown as { __vivumScene: Scene }).__vivumScene = scene
    if (worldRef.current) {
      void scene.init(worldRef.current).then(() => {
        const s = snapRef.current
        if (s) scene.updateSnapshot(s)
      })
    }

    void window.vivum.getState().then((s) => {
      if (s) {
        setSnap(s)
        scene.updateSnapshot(s)
      }
      setBooted(true)
    })

    const offState = window.vivum.onState((s) => {
      setSnap(s)
      sceneRef.current?.updateSnapshot(s)
    })
    const offDialogue = window.vivum.onDialogue((l) => {
      setLine(l)
      sceneRef.current?.vocalize(Math.min(2600, 700 + l.text.length * 30))
      const s = snapRef.current
      if (s) sfx.chirp(s.pet.palette.hue, s.pet.traits.expressiveness)
    })
    const offMilestones = window.vivum.onMilestones((ms: Milestone[]) => {
      for (const m of ms) pushToast(m.title, m.description)
      sfx.milestoneChime()
      sceneRef.current?.celebrate()
    })
    const offWelcome = window.vivum.onWelcomeBack((info) => {
      pushToast(
        'Welcome back',
        `You were away ${info.awayHours < 1.5 ? 'a little while' : `about ${Math.round(info.awayHours)} hours`}. Someone noticed.`,
        true
      )
    })

    // Dev-only brain overlay (GDD Phase 2 deliverable): Ctrl+Shift+D.
    const onKey = (e: KeyboardEvent): void => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        debugOn.current = !debugOn.current
        if (!debugOn.current) setDebug(null)
      }
    }
    window.addEventListener('keydown', onKey)
    const debugIv = setInterval(() => {
      if (debugOn.current) void window.vivum.debugBrain().then(setDebug)
    }, 600)

    return () => {
      offState()
      offDialogue()
      offMilestones()
      offWelcome()
      window.removeEventListener('keydown', onKey)
      clearInterval(debugIv)
      scene.destroy()
    }

  }, [])

  // Keep the synth in sync with the sound setting.
  useEffect(() => {
    if (snap) sfx.setSoundEnabled(snap.settings.sound)
  }, [snap?.settings.sound])

  // Fetch the trait-flavored name suggestion when naming begins.
  const needsName = !!snap && snap.pet.hatchedAt !== null && !snap.pet.name
  useEffect(() => {
    if (needsName) void window.vivum.nameSuggestion().then(setNameSuggestion)
  }, [needsName])

  const onWhistle = useCallback((): void => {
    void window.vivum.willComeWhenCalled().then((will) => sceneRef.current?.callPet(will))
  }, [])

  const getAnchor = useCallback(() => sceneRef.current?.bubbleAnchor() ?? null, [])

  const phase: 'loading' | 'welcome' | 'egg' | 'naming' | 'living' = !booted
    ? 'loading'
    : !snap
      ? 'welcome'
      : snap.pet.hatchedAt === null
        ? 'egg'
        : !snap.pet.name
          ? 'naming'
          : 'living'

  return (
    <div className="app">
      <div className="titlebar">
        <span className="name">{snap?.pet.name ?? 'Vivum'}</span>
        {snap && phase === 'living' && <span className="stage-chip">{STAGE_LABELS[snap.stage]}</span>}
        <div className="spacer" />
        {phase === 'living' && (
          <>
            <button className="icon-btn" title="Pet profile" onClick={() => setShowProfile(true)}>
              ❤
            </button>
            <button className="icon-btn" title="Settings" onClick={() => setShowSettings(true)}>
              ⚙
            </button>
          </>
        )}
        <button className="icon-btn" title="Hide to tray" onClick={() => window.vivum.hideWindow()}>
          —
        </button>
      </div>

      <div className="world" ref={worldRef}>
        {line && phase === 'living' && (
          <SpeechBubble line={line} getAnchor={getAnchor} onDone={() => setLine(null)} />
        )}
        {phase === 'egg' && <EggHint taps={eggTaps} />}
      </div>

      {snap && phase === 'living' && (
        <Hud
          snap={snap}
          onDropFood={(kind: FoodKind, x, y) => sceneRef.current?.dropFood(kind, x, y)}
          onThrowBall={(x, y, vx, vy) => sceneRef.current?.throwBall(x, y, vx, vy)}
          onWhistle={onWhistle}
        />
      )}

      <div className="toasts">
        {toasts.map((t) => (
          <div className={`toast${t.plain ? ' plain' : ''}`} key={t.id}>
            <div className="ttitle">{t.title}</div>
            <div className="tdesc">{t.desc}</div>
          </div>
        ))}
      </div>

      {phase === 'welcome' && <WelcomeOverlay onBegin={() => window.vivum.createEgg()} />}
      {phase === 'naming' && snap && (
        <NamingOverlay
          snap={snap}
          suggestion={nameSuggestion || 'Pip'}
          onName={(name) => window.vivum.setName(name)}
        />
      )}
      {showProfile && snap && <PetProfile snap={snap} onClose={() => setShowProfile(false)} />}
      {showSettings && snap && (
        <SettingsPanel
          settings={snap.settings}
          onChange={(patch) => window.vivum.updateSettings(patch)}
          onClose={() => setShowSettings(false)}
        />
      )}

      {debug && (
        <div className="debug">
          {Object.entries(debug).map(([action, p]) => (
            <div key={action}>
              {action.padEnd(9, ' ')} {'█'.repeat(Math.round(p * 24))} {(p * 100).toFixed(1)}%
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
