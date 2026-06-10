import React from 'react'
import type { Settings } from '@core/types'

export function SettingsPanel({
  settings,
  onChange,
  onClose
}: {
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
  onClose: () => void
}): React.JSX.Element {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2>Settings</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close settings">
            ✕
          </button>
        </div>

        <div className="setting-row">
          <span>Sidebar position</span>
          <div className="seg">
            <button
              className={settings.side === 'left' ? 'active' : ''}
              onClick={() => onChange({ side: 'left' })}
            >
              Left
            </button>
            <button
              className={settings.side === 'right' ? 'active' : ''}
              onClick={() => onChange({ side: 'right' })}
            >
              Right
            </button>
          </div>
        </div>

        <div className="setting-row">
          <span>Width</span>
          <input
            type="range"
            min={340}
            max={560}
            step={10}
            value={settings.width}
            onChange={(e) => onChange({ width: Number(e.target.value) })}
          />
        </div>

        <div className="setting-row">
          <span>Opacity</span>
          <input
            type="range"
            min={0.6}
            max={1}
            step={0.02}
            value={settings.opacity}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
          />
        </div>

        <div className="setting-row">
          <span>Sound</span>
          <button
            className={`switch${settings.sound ? ' on' : ''}`}
            onClick={() => onChange({ sound: !settings.sound })}
            aria-label="Toggle sound"
          />
        </div>

        <div className="setting-row">
          <div>
            <span>Low-maintenance mode</span>
            <div className="desc">Pauses needs while you're away. No guilt — life happens.</div>
          </div>
          <button
            className={`switch${settings.lowMaintenance ? ' on' : ''}`}
            onClick={() => onChange({ lowMaintenance: !settings.lowMaintenance })}
            aria-label="Toggle low-maintenance mode"
          />
        </div>

        <div className="setting-row">
          <span>Reduced motion</span>
          <button
            className={`switch${settings.reducedMotion ? ' on' : ''}`}
            onClick={() => onChange({ reducedMotion: !settings.reducedMotion })}
            aria-label="Toggle reduced motion"
          />
        </div>

        <h3>AI Dialogue (optional)</h3>
        <p style={{ fontSize: 11 }}>
          Your pet always speaks using its built-in voice. Add your own Anthropic API key to
          upgrade to live Claude-generated dialogue. The key is stored only on this device.
        </p>
        <input
          type="password"
          placeholder="sk-ant-…"
          defaultValue={settings.anthropicApiKey}
          onBlur={(e) => onChange({ anthropicApiKey: e.target.value.trim() })}
          style={{ marginTop: 8 }}
        />
      </div>
    </div>
  )
}
