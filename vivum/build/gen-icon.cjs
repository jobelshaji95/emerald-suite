#!/usr/bin/env node
/**
 * Generates build/icon.png (512x512) — the Vivum creature as the app icon —
 * with a tiny pure-Node PNG encoder (no image dependencies).
 */
const { deflateSync } = require('zlib')
const { writeFileSync } = require('fs')
const { join } = require('path')

const SIZE = 512
const px = Buffer.alloc(SIZE * SIZE * 4)

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = ((h % 360) + 360) % 360 / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let r = 0, g = 0, b = 0
  if (hp < 1) [r, g, b] = [c, x, 0]
  else if (hp < 2) [r, g, b] = [x, c, 0]
  else if (hp < 3) [r, g, b] = [0, c, x]
  else if (hp < 4) [r, g, b] = [0, x, c]
  else if (hp < 5) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const m = l - c / 2
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255].map(Math.round)
}

const HUE = 158
const [br, bg, bb] = hslToRgb(HUE, 0.55, 0.55)
const [hr, hg, hb] = hslToRgb(HUE, 0.6, 0.7)
const [dr, dg, db] = hslToRgb(HUE, 0.55, 0.38)

const cx = SIZE / 2
const cy = SIZE / 2 + SIZE * 0.03
const r = SIZE * 0.4

function put(x, y, cr, cg, cb, ca) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return
  const i = (y * SIZE + x) * 4
  const a = ca / 255
  px[i] = Math.round(px[i] * (1 - a) + cr * a)
  px[i + 1] = Math.round(px[i + 1] * (1 - a) + cg * a)
  px[i + 2] = Math.round(px[i + 2] * (1 - a) + cb * a)
  px[i + 3] = Math.max(px[i + 3], ca)
}

// Rounded-square background plate (standard app-icon shape).
const pad = SIZE * 0.06
const rad = SIZE * 0.22
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const ix = Math.max(pad + rad - x, x - (SIZE - pad - rad), 0)
    const iy = Math.max(pad + rad - y, y - (SIZE - pad - rad), 0)
    const inside = x >= pad && x <= SIZE - pad && y >= pad && y <= SIZE - pad && Math.hypot(ix, iy) <= rad
    if (inside) {
      const t = y / SIZE
      put(x, y, 18 + t * 10, 22 + t * 14, 32 + t * 18, 255)
    }
  }
}

// Body blob with highlight.
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const dx = (x - cx) / r
    const dy = (y - cy) / (r * 1.06)
    const d = Math.sqrt(dx * dx + dy * dy)
    if (d <= 1) {
      const edge = Math.min(1, (1 - d) * 28)
      const light = Math.max(0, 1 - Math.hypot(dx + 0.35, dy + 0.4) * 0.6)
      put(
        x,
        y,
        br + (hr - br) * light,
        bg + (hg - bg) * light,
        bb + (hb - bb) * light,
        Math.round(255 * edge)
      )
    }
  }
}

function dot(cx0, cy0, rr, cr, cg, cb) {
  for (let y = Math.floor(cy0 - rr - 1); y <= cy0 + rr + 1; y++) {
    for (let x = Math.floor(cx0 - rr - 1); x <= cx0 + rr + 1; x++) {
      const d = Math.hypot(x - cx0, y - cy0)
      if (d <= rr) put(x, y, cr, cg, cb, Math.round(255 * Math.min(1, (rr - d + 0.5))))
    }
  }
}

// Belly, eyes, glints, mouth, cheeks.
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const dx = (x - cx) / (r * 0.55)
    const dy = (y - (cy + r * 0.38)) / (r * 0.42)
    const d = Math.sqrt(dx * dx + dy * dy)
    if (d <= 1) {
      const [er, eg, eb] = hslToRgb(HUE, 0.4, 0.8)
      put(x, y, er, eg, eb, Math.round(200 * Math.min(1, (1 - d) * 8)))
    }
  }
}
dot(cx - r * 0.34, cy - r * 0.18, r * 0.09, 35, 39, 46)
dot(cx + r * 0.34, cy - r * 0.18, r * 0.09, 35, 39, 46)
dot(cx - r * 0.31, cy - r * 0.22, r * 0.03, 255, 255, 255)
dot(cx + r * 0.37, cy - r * 0.22, r * 0.03, 255, 255, 255)
dot(cx - r * 0.55, cy + r * 0.02, r * 0.07, 255, 141, 161)
dot(cx + r * 0.55, cy + r * 0.02, r * 0.07, 255, 141, 161)
// Smile: short arc of dots.
for (let i = 0; i <= 20; i++) {
  const a = Math.PI * (0.15 + (0.7 * i) / 20)
  dot(cx + Math.cos(a) * r * 0.16, cy + r * 0.06 + Math.sin(a) * r * 0.1, r * 0.018, dr, dg, db)
}

// ——— PNG encode ———
function crc32(buf) {
  let c
  const table = []
  for (let n = 0; n < 256; n++) {
    c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  let crc = 0xffffffff
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(SIZE, 0)
ihdr.writeUInt32BE(SIZE, 4)
ihdr[8] = 8 // bit depth
ihdr[9] = 6 // RGBA
const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1))
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0 // filter: none
  px.copy(raw, y * (SIZE * 4 + 1) + 1, y * SIZE * 4, (y + 1) * SIZE * 4)
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0))
])

writeFileSync(join(__dirname, 'icon.png'), png)
console.log(`wrote build/icon.png (${png.length} bytes)`)

// Also emit a single-image .ico (PNG-compressed, 256px entry encoding the
// 512px image is not allowed — ICO caps at 256, so we downsample 2x).
const SMALL = 256
const small = Buffer.alloc(SMALL * SMALL * 4)
for (let y = 0; y < SMALL; y++) {
  for (let x = 0; x < SMALL; x++) {
    // 2x2 box filter
    let r0 = 0, g0 = 0, b0 = 0, a0 = 0
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        const i = ((y * 2 + dy) * SIZE + x * 2 + dx) * 4
        r0 += px[i]; g0 += px[i + 1]; b0 += px[i + 2]; a0 += px[i + 3]
      }
    }
    const o = (y * SMALL + x) * 4
    small[o] = r0 >> 2; small[o + 1] = g0 >> 2; small[o + 2] = b0 >> 2; small[o + 3] = a0 >> 2
  }
}
const rawS = Buffer.alloc(SMALL * (SMALL * 4 + 1))
for (let y = 0; y < SMALL; y++) {
  rawS[y * (SMALL * 4 + 1)] = 0
  small.copy(rawS, y * (SMALL * 4 + 1) + 1, y * SMALL * 4, (y + 1) * SMALL * 4)
}
const ihdrS = Buffer.alloc(13)
ihdrS.writeUInt32BE(SMALL, 0)
ihdrS.writeUInt32BE(SMALL, 4)
ihdrS[8] = 8
ihdrS[9] = 6
const pngS = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdrS),
  chunk('IDAT', deflateSync(rawS, { level: 9 })),
  chunk('IEND', Buffer.alloc(0))
])
const dir = Buffer.alloc(6 + 16)
dir.writeUInt16LE(0, 0) // reserved
dir.writeUInt16LE(1, 2) // type: icon
dir.writeUInt16LE(1, 4) // count
dir[6] = 0 // width 256
dir[7] = 0 // height 256
dir[8] = 0 // palette
dir[9] = 0 // reserved
dir.writeUInt16LE(1, 10) // planes
dir.writeUInt16LE(32, 12) // bpp
dir.writeUInt32LE(pngS.length, 14) // bytes
dir.writeUInt32LE(22, 18) // offset
writeFileSync(join(__dirname, 'icon.ico'), Buffer.concat([dir, pngS]))
console.log(`wrote build/icon.ico (${pngS.length + 22} bytes)`)
