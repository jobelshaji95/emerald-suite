import { nativeImage } from 'electron'

/**
 * Procedural tray/window icon: the Vivum creature as a soft round blob with
 * eyes, rendered straight into an RGBA buffer — no asset files needed.
 */
export function createVivumIcon(size: number, hue = 158): Electron.NativeImage {
  const buf = Buffer.alloc(size * size * 4)
  const cx = size / 2
  const cy = size / 2 + size * 0.04
  const r = size * 0.42

  const [br, bg, bb] = hslToRgb(hue, 0.55, 0.55)
  const [hr, hg, hb] = hslToRgb(hue, 0.6, 0.68)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      // Slightly egg-shaped body
      const dx = (x - cx) / r
      const dy = (y - cy) / (r * 1.08)
      const d = Math.sqrt(dx * dx + dy * dy)
      if (d <= 1) {
        const edge = Math.min(1, (1 - d) * size * 0.35) // soft anti-aliased edge
        const light = Math.max(0, 1 - Math.hypot(dx + 0.35, dy + 0.4) * 0.55)
        buf[i] = Math.round(br + (hr - br) * light)
        buf[i + 1] = Math.round(bg + (hg - bg) * light)
        buf[i + 2] = Math.round(bb + (hb - bb) * light)
        buf[i + 3] = Math.round(255 * edge)
      }
    }
  }

  // Eyes: two dark dots with a white glint.
  const eyeR = Math.max(1, size * 0.06)
  for (const ex of [cx - r * 0.34, cx + r * 0.34]) {
    drawDot(buf, size, ex, cy - r * 0.12, eyeR, 30, 34, 38, 255)
    drawDot(buf, size, ex + eyeR * 0.3, cy - r * 0.12 - eyeR * 0.3, eyeR * 0.35, 255, 255, 255, 255)
  }

  return nativeImage.createFromBitmap(buf, { width: size, height: size })
}

function drawDot(
  buf: Buffer,
  size: number,
  cx: number,
  cy: number,
  r: number,
  cr: number,
  cg: number,
  cb: number,
  ca: number
): void {
  const x0 = Math.max(0, Math.floor(cx - r - 1))
  const x1 = Math.min(size - 1, Math.ceil(cx + r + 1))
  const y0 = Math.max(0, Math.floor(cy - r - 1))
  const y1 = Math.min(size - 1, Math.ceil(cy + r + 1))
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x - cx, y - cy)
      if (d <= r) {
        const i = (y * size + x) * 4
        const a = Math.min(1, (r - d + 0.5) * 1.5)
        buf[i] = Math.round(buf[i] * (1 - a) + cr * a)
        buf[i + 1] = Math.round(buf[i + 1] * (1 - a) + cg * a)
        buf[i + 2] = Math.round(buf[i + 2] * (1 - a) + cb * a)
        buf[i + 3] = Math.max(buf[i + 3], Math.round(ca * a))
      }
    }
  }
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (h % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let rgb: [number, number, number] = [0, 0, 0]
  if (hp < 1) rgb = [c, x, 0]
  else if (hp < 2) rgb = [x, c, 0]
  else if (hp < 3) rgb = [0, c, x]
  else if (hp < 4) rgb = [0, x, c]
  else if (hp < 5) rgb = [x, 0, c]
  else rgb = [c, 0, x]
  const m = l - c / 2
  return [Math.round((rgb[0] + m) * 255), Math.round((rgb[1] + m) * 255), Math.round((rgb[2] + m) * 255)]
}
