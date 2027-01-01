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
  await page.keyboard.down('Alt')
  await page.mouse.down()
  await page.mouse.move(rect.x + start.x, rect.y + start.y + 100, { steps: 6 })
  await page.mouse.up()
  await page.keyboard.up('Alt')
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

test('hover survives entering popover and double click selects the declaration', async ({
  page,
}) => {
  const canvas = page.getByLabel('Diagram canvas')
  const { positions, view } = await readProject(page)
  const users = positions[JSON.stringify(['public', 'users'])]!
  const position = {
    x: view.x + (users.x + 72) * view.scale,
    y: view.y + (users.y + 63) * view.scale,
  }
  await canvas.hover({ position })
  const content = page.getByText('Unique user number', { exact: true })
  const arrow = page.getByRole('tooltip').locator('[data-side]')
  const bounds = (await canvas.boundingBox())!
  const tip = (await arrow.boundingBox())!
  expect(Math.abs(tip.y + tip.height / 2 - (bounds.y + position.y))).toBeLessThan(2)
  await content.hover()
  await page.waitForTimeout(400)
  await expect(content).toBeVisible()
  await canvas.dblclick({ position })
  await expect(page.getByRole('textbox', { name: 'DBML editor' })).toBeFocused()
  await expect(
    page.getByText("id int [pk, note: 'Unique user number']".length + ' selected'),
  ).toBeVisible()
})

test('pinning and collapse survive layout and reopening, including a mixed drag', async ({
  page,
}) => {
  const canvas = page.getByLabel('Diagram canvas')
  const { positions, view } = await readProject(page)
  const user = JSON.stringify(['public', 'users']),
    post = JSON.stringify(['public', 'posts'])
  function header(id: string) {
    const p = positions[id]!
    return {
      x: Math.round(view.x + (p.x + 60) * view.scale),
      y: Math.round(view.y + (p.y + 22) * view.scale),
    }
  }
  await canvas.click({ position: header(user) })
  await page.keyboard.press('p')
  await expect(page.getByRole('button', { name: 'Unpin selection' })).toBeVisible()
  await page.keyboard.press('c')
  await canvas.click({ position: header(post), modifiers: ['Shift'] })
  const box = (await canvas.boundingBox())!
  const start = header(post)
  await page.mouse.move(box.x + start.x, box.y + start.y)
  await page.mouse.down()
  await page.mouse.move(box.x + start.x + 25, box.y + start.y + 80, { steps: 5 })
  await page.mouse.up()
  const moved = await readProject(page)
  expect(moved.positions[user]).toEqual(positions[user])
  expect(moved.positions[post]!.y).toBeCloseTo(positions[post]!.y + 80 / view.scale, 0)
  await page.keyboard.press('a')
  await page.getByRole('button', { name: 'Cancel' }).click()
  expect((await readProject(page)).positions).toEqual(moved.positions)
  await page.getByTitle('Auto layout', { exact: true }).click()
  await page.getByRole('button', { name: 'Apply layout' }).click()
  await expect(page.getByText('Arranging…')).toHaveCount(0)
  await expect(page.getByText(/Layout failed/)).toHaveCount(0)
  await readProject(page)
  await page.reload()
  await expect(page.getByText('2 tables')).toBeVisible()
  const restored = await readProject(page)
  expect(restored.positions[user]).toEqual(positions[user])
  expect(restored.collapsed).toEqual([user])
  expect(restored.pinned).toEqual([user])
})

test('marquee selection moves both tables together and supports Escape', async ({ page }) => {
  const canvas = page.getByLabel('Diagram canvas')
  const { positions, view } = await readProject(page)
  const rect = (await canvas.boundingBox())!
  const pts = Object.values(positions)
  const x = rect.x + view.x + Math.min(...pts.map((p) => p.x)) * view.scale
  const y = rect.y + view.y + Math.min(...pts.map((p) => p.y)) * view.scale
  await page.mouse.move(x - 16, y - 20)
  await page.mouse.down()
  await page.mouse.move(x + 400 * view.scale, y + 70 * view.scale, { steps: 4 })
  await page.mouse.up()
  async function drag(cancel: boolean) {
    await page.mouse.move(x + 60, y + 20)
    await page.mouse.down()
    await page.mouse.move(x + 60, y + 100, { steps: 5 })
    if (cancel) await page.keyboard.press('Escape')
    await page.mouse.up()
  }
  await drag(false)
  const moved = await readProject(page)
  for (const [id, p] of Object.entries(positions))
    expect(moved.positions[id]!.y).toBeCloseTo(p.y + 80 / view.scale, 0)
  await page.mouse.move(x + 60, y + 100)
  await page.mouse.down()
  await page.mouse.move(x + 60, y + 140, { steps: 5 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  expect((await readProject(page)).positions).toEqual(moved.positions)
})

test('group header moves members, honors pins and restores a folded card', async ({ page }) => {
  const canvas = page.getByLabel('Diagram canvas')
  const { positions, view } = await readProject(page)
  const rect = (await canvas.boundingBox())!
  const frame = page.getByLabel('Minimap').locator('rect').first()
  const group = await frame.evaluate((e) =>
    Object.fromEntries(['x', 'y', 'width'].map((k) => [k, Number(e.getAttribute(k))])),
  )
  const left = rect.x + view.x + group.x! * view.scale
  const top = rect.y + view.y + group.y! * view.scale
  async function move() {
    await page.mouse.move(left + 52, top + 17)
    await page.mouse.down()
    await page.mouse.move(left + 52, top + 80, { steps: 5 })
    await page.mouse.up()
  }
  const u = positions[JSON.stringify(['public', 'users'])]!
  await canvas.click({
    position: { x: view.x + (u.x + 60) * view.scale, y: view.y + (u.y + 20) * view.scale },
  })
  await page.keyboard.press('p')
  await move()
  expect((await readProject(page)).positions).toEqual(positions)
  await canvas.click({
    position: { x: view.x + (u.x + 60) * view.scale, y: view.y + (u.y + 20) * view.scale },
  })
  await page.keyboard.press('p')
  await page.keyboard.down('Alt')
  await move()
  await page.keyboard.up('Alt')
  const moved = await readProject(page)
  for (const [id, p] of Object.entries(positions))
    expect(moved.positions[id]!.y).toBeCloseTo(p.y + 63 / view.scale, 0)
  await page.mouse.click(left + (group.width! - 19) * view.scale, top + 80)
  await expect(frame).toHaveAttribute('height', '64')
  expect((await readProject(page)).collapsedGroupIds).toHaveLength(1)
  await page.reload()
  await expect(frame).toHaveAttribute('height', '64')
  await page.mouse.click(left + 233 * view.scale, top + 80)
  await expect(frame).not.toHaveAttribute('height', '64')
  expect((await readProject(page)).positions).toEqual(moved.positions)
})

test('project detail and selection override persist, search reveals filtered fields', async ({
  page,
}) => {
  const canvas = page.getByLabel('Diagram canvas')
  const { positions, view } = await readProject(page)
  const id = JSON.stringify(['public', 'users'])
  const u = positions[id]!
  const detail = page.getByRole('button', { name: 'Detail level' })
  await detail.click()
  await page.getByRole('menuitem', { name: 'Keys only' }).click()
  await canvas.click({
    position: { x: view.x + (u.x + 60) * view.scale, y: view.y + (u.y + 20) * view.scale },
  })
  await detail.click()
  await page.getByRole('menuitem', { name: 'Table name' }).last().click()
  const saved = await readProject(page)
  expect(saved.detailLevel).toBe('keys')
  expect(saved.tableDetailOverrides?.[id]).toBe('name')
  await page.reload()
  await expect(page.getByText('2 tables')).toBeVisible()
  await page.getByRole('button', { name: 'Search tables' }).click()
  const input = page.getByPlaceholder('Search tables or columns')
  await input.fill('full_name')
  await input.press('Enter')
  expect((await readProject(page)).tableDetailOverrides?.[id]).toBe('all')
})

test('alignment guides snap a sticky note to a table edge and S toggles snapping', async ({
  page,
}) => {
  const canvas = page.getByLabel('Diagram canvas')
  const { positions, view, notePositions } = await readProject(page)
  const [id, p] = Object.entries(notePositions!)[0]!
  const edge = Math.min(...Object.values(positions).map((t) => t.y))
  const rect = (await canvas.boundingBox())!
  const x = rect.x + view.x + (p.x + 64) * view.scale
  const y = rect.y + view.y + (p.y + 20) * view.scale
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 12, y + (edge - p.y) * view.scale + 3, { steps: 4 })
  await page.mouse.up()
  expect((await readProject(page)).notePositions![id]!.y).toBeCloseTo(edge)
  await page.keyboard.press('s')
  await expect(page.getByRole('button', { name: 'Snap to objects' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})

test('dragging and arranging a folded group preserves hidden member offsets', async ({ page }) => {
  await page.getByRole('button', { name: 'Search tables' }).click()
  await page.getByRole('button', { name: 'Hide posts' }).click()
  await page.getByRole('button', { name: 'Close search' }).click()
  await expect(page.getByText('1 table', { exact: true })).toBeVisible()
  const canvas = page.getByLabel('Diagram canvas')
  const rect = (await canvas.boundingBox())!
  const frame = page.getByLabel('Minimap').locator('rect').first()
  const { view, positions } = await readProject(page)
  const x = rect.x + view.x + Number(await frame.getAttribute('x')) * view.scale
  const y = rect.y + view.y + Number(await frame.getAttribute('y')) * view.scale
  await page.mouse.click(x + (Number(await frame.getAttribute('width')) - 19) * view.scale, y + 17)
  await expect(frame).toHaveAttribute('height', '64')
  await page.mouse.move(x + 70, y + 42)
  await page.mouse.down()
  await page.mouse.move(x + 70, y + 108, { steps: 3 })
  await page.mouse.up()
  const moved = await readProject(page)
  expect(moved.hidden).toHaveLength(1)
  // The nearby sticky note may snap the card within the five-pixel tolerance.
  const offsets = Object.entries(positions).map(([id, p]) => moved.positions[id]!.y - p.y)
  expect(Math.abs(offsets[0]! * view.scale - 66)).toBeLessThanOrEqual(5)
  expect(offsets[1]).toBeCloseTo(offsets[0]!)
  await page.getByTitle('Auto layout', { exact: true }).click()
  await page.getByRole('button', { name: 'Apply layout' }).click()
  await expect(page.getByText('Arranging…')).toHaveCount(0)
  await expect(page.getByText(/Layout failed/)).toHaveCount(0)
  const result = await readProject(page)
  const [a, b] = Object.keys(positions) as [string, string]
  expect(Object.keys(result.positions)).toHaveLength(2)
  for (const axis of ['x', 'y'] as const) {
    expect(result.positions[a]![axis] - result.positions[b]![axis]).toBeCloseTo(
      positions[a]![axis] - positions[b]![axis],
    )
  }
})

test('popover flips and keeps its arrow centered when a row pans to the viewport edge', async ({
  page,
}) => {
  const canvas = page.getByLabel('Diagram canvas')
  const { view, positions } = await readProject(page)
  const p = positions[JSON.stringify(['public', 'users'])]!
  const rect = (await canvas.boundingBox())!
  const x = view.x + (p.x + 70) * view.scale,
    y = view.y + (p.y + 63.5) * view.scale
  await canvas.hover({ position: { x, y } })
  const arrow = page.getByRole('tooltip').locator('[data-side]')
  await expect(arrow).toBeVisible()
  await canvas.dispatchEvent('wheel', { deltaX: x - rect.width + 130, deltaY: 38 })
  await expect(arrow).toHaveAttribute('data-side', 'left')
  await expect
    .poll(async () => {
      const b = (await arrow.boundingBox())!
      return Math.abs(b.y + b.height / 2 - (rect.y + y - 38))
    })
    .toBeLessThan(2)
  await page.keyboard.press('Escape')
  await expect(arrow).toHaveCount(0)
})
