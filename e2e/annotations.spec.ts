import { test, expect, type Page } from '@playwright/test'
import { annotated } from '../tests/fixtures/annotated'
import type { Project } from '../src/domain/project/project'
import type { Point } from '../src/domain/diagram/types'

async function readProject(page: Page) {
  await expect(page.getByText('Saved locally')).toBeVisible()
  return page.evaluate(
    () =>
      new Promise<Project>((resolve, reject) => {
        const open = indexedDB.open('myerd')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const request = db.transaction('projects').objectStore('projects').getAll()
          request.onsuccess = () => {
            db.close()
            resolve(request.result.find((p: Project) => p.source.includes('todoNote')))
          }
          request.onerror = () => reject(request.error)
        }
      }),
  )
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('6 tables')).toBeVisible()
  await page.locator('input[type=file]').setInputFiles({
    name: 'Notes.dbml',
    mimeType: 'text/plain',
    buffer: Buffer.from(annotated),
  })
  await expect(page.getByText('2 tables')).toBeVisible()
  await expect(page.getByText('Arranging…')).toHaveCount(0)
})

test('column and group notes appear on hover, and moving a sticky card persists independently', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const canvas = page.getByLabel('Diagram canvas')
  const project = await readProject(page)
  const { view } = project
  function screen(p: Point, x: number, y: number) {
    return {
      x: Math.round(view.x + (p.x + x) * view.scale),
      y: Math.round(view.y + (p.y + y) * view.scale),
    }
  }
  const users = project.positions[JSON.stringify(['public', 'users'])]!
  await canvas.hover({ position: screen(users, 95, 63) })
  await expect(page.getByText('Unique user number', { exact: true })).toBeVisible()
  const leftmost = Object.values(project.positions).sort((a, b) => a.x - b.x)[0]!
  const top = Math.min(...Object.values(project.positions).map((p) => p.y))
  await canvas.hover({ position: screen({ ...leftmost, y: top }, 60, -22) })
  await expect(
    page.getByText('This group manages the user wishlist functionality.', { exact: true }),
  ).toBeVisible()
  const [id, card] = Object.entries(project.notePositions!)[0]!
  const start = screen(card, 90, 20)
  await canvas.hover({ position: start })
  const rect = (await canvas.boundingBox())!
  await page.mouse.down()
  await page.mouse.move(rect.x + start.x, rect.y + start.y + 100, { steps: 6 })
  await page.mouse.up()
  await page.keyboard.press('Control+s')
  const saved = await readProject(page)
  expect(saved.notePositions![id]!.y).toBeCloseTo(card.y + 100 / view.scale, 0)
  expect(saved.source).toBe(annotated)
  expect(saved.positions).toEqual(project.positions)
  await page.reload()
  await expect(page.getByText('2 tables')).toBeVisible()
  expect((await readProject(page)).notePositions).toEqual(saved.notePositions)
  expect(errors).toEqual([])
})

test('explorer groups columns, marks matches and reveals the selected row', async ({ page }) => {
  const canvas = page.getByLabel('Diagram canvas')
  await canvas.focus()
  await page.keyboard.press('Control+Shift+f')
  const sidebar = page.getByLabel('Table explorer')
  await expect(sidebar).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await sidebar.getByRole('combobox', { name: 'Group by' }).click()
  await page.getByRole('option', { name: 'Table group' }).click()
  await sidebar.getByRole('button', { name: 'Hide User Wishlist System' }).click()
  await expect(page.getByRole('button', { name: '2 hidden' })).toBeVisible()
  await sidebar.getByText('Columns', { exact: true }).click()
  const input = sidebar.getByPlaceholder('Search tables or columns')
  await input.fill('FuLL')
  await expect(sidebar.locator('mark')).toHaveText('full')
  await input.press('Enter')
  await expect(page.getByRole('button', { name: '1 hidden' })).toBeVisible()
  await expect(sidebar.getByRole('button', { name: 'Hide users' })).toBeVisible()
  await expect
    .poll(() =>
      canvas.locator('canvas[data-layer=interaction]').evaluate((node: HTMLCanvasElement) => {
        const x = Math.floor(node.width / 2),
          y = Math.floor(node.height / 2)
        return node.getContext('2d')!.getImageData(x, y + 32, 1, 1).data[3]
      }),
    )
    .toBeGreaterThan(0)
  await input.press('Escape')
  await expect(canvas).toBeFocused()
})

test('light theme PNG retains DBML colors, group frame and sticky card even when zoomed in', async ({
  page,
}) => {
  await page.getByTitle('Switch theme').click()
  await page.getByLabel('Diagram canvas').dispatchEvent('wheel', { ctrlKey: true, deltaY: -10000 })
  await expect(page.getByTitle('Reset viewport')).toHaveText('300%')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  const ready = page.waitForEvent('download')
  await page.getByText('PNG image').click()
  const stream = await (await ready).createReadStream()
  const bytes = Buffer.concat(await stream.toArray())
  const missing = await page.evaluate(async (data) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const surface = document.createElement('canvas')
    surface.width = image.width
    surface.height = image.height
    const ctx = surface.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const pixels = ctx.getImageData(0, 0, image.width, image.height).data
    const expected = new Set([0xd35400, 0xaabbcc, 0x1e69fd, 0xffedac])
    for (let i = 0; i < pixels.length && expected.size; i += 4) {
      expected.delete((pixels[i]! << 16) | (pixels[i + 1]! << 8) | pixels[i + 2]!)
    }
    return Array.from(expected, (color) => color.toString(16))
  }, bytes.toString('base64'))
  expect(missing).toEqual([])
})
