import { app, BrowserWindow } from 'electron'
import { mkdirSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { Simulation } from './simulation'

/**
 * Headless QA autopilot (env-gated, never active in normal runs): drives the
 * full first-session arc and captures screenshots of each beat. Enabled with
 * VIVUM_AUTOPILOT=/path/to/output-dir.
 */
export function maybeRunAutopilot(getWindow: () => BrowserWindow | null, sim: Simulation): void {
  const outDir = process.env.VIVUM_AUTOPILOT
  if (!outDir) return
  mkdirSync(outDir, { recursive: true })

  const shot = async (name: string): Promise<void> => {
    const win = getWindow()
    if (!win) return
    const image = await win.webContents.capturePage()
    writeFileSync(join(outDir, name), image.toPNG())
    console.log(`autopilot: captured ${name}`)
  }
  const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
  const exec = async (js: string): Promise<unknown> => {
    const win = getWindow()
    return win ? win.webContents.executeJavaScript(js, true) : null
  }

  void (async () => {
    try {
      await sleep(3500) // window + renderer boot
      await shot('01-welcome.png')

      sim.createEgg(20260610) // fixed seed: reproducible pet for QA
      await sleep(1800)
      await exec(`window.__vivumScene?.simulateEggTap?.()`)
      await sleep(600)
      await shot('02-egg.png')

      sim.hatch()
      await sleep(2200)
      await shot('03-genome-naming.png')

      sim.setName(sim.nameSuggestion())
      await sleep(3500)
      await shot('04-living-greeting.png')

      await exec(`window.__vivumScene?.dropFood('berry', window.innerWidth/2, 160)`)
      await sleep(2600)
      await shot('05-feeding.png')

      // Stroke the pet with real input events: track it and sweep across it.
      const getAnchor = async (): Promise<{ x: number; y: number } | null> =>
        (await exec(`window.__vivumScene?.bubbleAnchor()`)) as { x: number; y: number } | null
      let anchor = await getAnchor()
      const socialBefore = sim.snapshot()?.pet.needs.social ?? 0
      if (anchor) {
        const win = getWindow()!
        let px = Math.round(anchor.x)
        let py = Math.round(anchor.y + 60)
        win.webContents.sendInputEvent({ type: 'mouseDown', x: px, y: py, button: 'left', clickCount: 1 })
        for (let i = 0; i < 36; i++) {
          if (i % 6 === 0) {
            anchor = await getAnchor()
            if (anchor) {
              px = Math.round(anchor.x)
              py = Math.round(anchor.y + 60)
            }
          }
          win.webContents.sendInputEvent({
            type: 'mouseMove',
            x: px + Math.round(Math.sin(i / 2.5) * 36),
            y: py
          })
          await sleep(30)
        }
        win.webContents.sendInputEvent({ type: 'mouseUp', x: px, y: py, button: 'left', clickCount: 1 })
        await sleep(500)
        await shot('06-stroking.png')
        const socialAfter = sim.snapshot()?.pet.needs.social ?? 0
        console.log(
          socialAfter > socialBefore
            ? `autopilot: stroke OK (social ${socialBefore.toFixed(1)} -> ${socialAfter.toFixed(1)})`
            : `autopilot: STROKE FAILED (social ${socialBefore.toFixed(1)} -> ${socialAfter.toFixed(1)})`
        )
      }

      await exec(`window.__vivumScene?.throwBall(window.innerWidth/2, 200, 180, -260)`)
      await sleep(1400)
      await shot('06b-ball.png')

      await exec(`document.querySelector('button[title="Pet profile"]')?.click()`)
      await sleep(800)
      await shot('07-profile.png')
      await exec(`document.querySelector('.tabs button:nth-child(2)')?.click()`)
      await sleep(400)
      await shot('08-moments.png')

      await exec(
        `document.querySelector('.overlay .icon-btn')?.click(); document.querySelector('button[title="Settings"]')?.click()`
      )
      await sleep(800)
      await shot('09-settings.png')

      console.log('autopilot: complete')
    } catch (err) {
      console.error('autopilot: failed', err)
      process.exitCode = 1
    } finally {
      app.quit()
    }
  })()
}
