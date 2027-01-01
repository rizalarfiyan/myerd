import { expect, type Locator } from '@playwright/test'

// Instrument the actual Konva canvases only during steady-state pointer movement.
// Allow the layer transfers at drag start and drop to redraw static content.
export async function measureDrag(canvas: Locator, frames = 12) {
  const page = canvas.page()
  const rect = (await canvas.boundingBox())!
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 4, y)
  const stats = await canvas.evaluate(
    async (el, { x, y, frames }) => {
      const raf = () => new Promise<number>((resolve) => requestAnimationFrame(resolve))
      await raf()
      await raf()
      const draws: Record<string, number> = {}
      const proto = CanvasRenderingContext2D.prototype
      let cachedDraws = 0
      const drawImage = proto.drawImage
      proto.drawImage = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
        if (this.canvas.dataset.layer === 'interaction') cachedDraws++
        Reflect.apply(drawImage, this, args)
      }
      const clear = proto.clearRect
      proto.clearRect = function (...args) {
        const layer = this.canvas.dataset.layer
        if (layer) draws[layer] = (draws[layer] ?? 0) + 1
        clear.apply(this, args)
      }
      const intervals: number[] = []
      try {
        let time = await raf()
        for (let i = 0; i < frames; i++) {
          el.dispatchEvent(
            new PointerEvent('pointermove', {
              isPrimary: true,
              pointerId: 1,
              buttons: 1,
              clientX: x + 6 + i,
              clientY: y + i,
            }),
          )
          const stamp = await raf()
          intervals.push(stamp - time)
          time = stamp
        }
      } finally {
        proto.clearRect = clear
        proto.drawImage = drawImage
      }
      intervals.sort((a, b) => a - b)
      const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
      return {
        draws,
        cachedDraws,
        p95Ms: intervals[Math.ceil(frames * 0.95) - 1],
        heapBytes: memory?.usedJSHeapSize,
      }
    },
    { x, y, frames },
  )
  await page.mouse.up()
  expect(Object.keys(stats.draws)).toEqual(['interaction'])
  expect(stats.draws.interaction).toBeGreaterThan(0)
  return stats
}

export async function focusTable(canvas: Locator, name: string) {
  const page = canvas.page()
  await canvas.focus()
  await page.keyboard.press('Control+Shift+f')
  const input = page.getByPlaceholder('Search tables or columns')
  await input.fill(name)
  await input.press('Enter')
  await input.press('Escape')
  await expect(page.getByTitle('Reset viewport')).toHaveText('112%')
  await expect(page.getByLabel('Table explorer')).toHaveCount(0)
}
