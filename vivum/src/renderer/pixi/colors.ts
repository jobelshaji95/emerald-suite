import type { Mood, Palette } from '@core/types'

export function hsl(h: number, s: number, l: number): number {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = ((h % 360) + 360) % 360 / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let r = 0,
    g = 0,
    b = 0
  if (hp < 1) [r, g, b] = [c, x, 0]
  else if (hp < 2) [r, g, b] = [x, c, 0]
  else if (hp < 3) [r, g, b] = [0, c, x]
  else if (hp < 4) [r, g, b] = [0, x, c]
  else if (hp < 5) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const m = l - c / 2
  return (Math.round((r + m) * 255) << 16) | (Math.round((g + m) * 255) << 8) | Math.round((b + m) * 255)
}

export interface PetColors {
  body: number
  bodyDark: number
  belly: number
  accent: number
  pattern: number
}

/** Genome-seeded palette (GDD §6.2), muted when sad, desaturated when scared. */
export function petColors(palette: Palette, mood: Mood): PetColors {
  const sad = mood === 'stressed' || mood === 'neglected'
  const s = sad ? 0.3 : 0.58
  const l = sad ? 0.5 : 0.6
  return {
    body: hsl(palette.hue, s, l),
    bodyDark: hsl(palette.hue, s, l - 0.16),
    belly: hsl(palette.hue, s * 0.7, Math.min(0.88, l + 0.22)),
    accent: hsl(palette.accentHue, sad ? 0.35 : 0.65, 0.6),
    pattern: hsl(palette.hue, s, l - 0.22)
  }
}

export const MOOD_BUBBLE_COLORS: Record<Mood, string> = {
  thriving: '#7ee3b1',
  content: '#9ad0f0',
  needy: '#f0d493',
  stressed: '#f0a293',
  neglected: '#b3a8c9'
}
