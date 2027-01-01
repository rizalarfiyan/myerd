import { focusTable, measureDrag } from './drag'
import { test, expect, type Locator } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('6 tables')).toBeVisible()
  await expect(page.getByText('Arranging…')).toHaveCount(0)
})

async function drag(locator: Locator, dx: number, dy: number) {
  const page = locator.page()
  const rect = (await locator.boundingBox())!
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 5 })
  await page.mouse.up()
}

test('scroll pans, ctrl-scroll zooms, and the minimap stays fixed during viewport dragging', async ({
  page,
}) => {
  const canvas = page.getByLabel('Diagram canvas')
  const zoom = page.getByTitle('Reset viewport')
  const original = await zoom.innerText()
  const position = () => canvas.evaluate((el) => el.style.backgroundPosition)
  const before = await position()
  await canvas.hover()
  await page.mouse.wheel(70, 40)
  await expect.poll(position).not.toBe(before)
  await expect(zoom).toHaveText(original)
  await page.keyboard.down('Control')
  await page.mouse.wheel(0, -480)
  await page.keyboard.up('Control')
  await expect(zoom).not.toHaveText(original)
  const map = page.getByLabel('Minimap', { exact: true })
  const left = (await map.boundingBox())!.x
  const after = await position()
  await drag(map, 14, 10)
  await expect.poll(position).not.toBe(after)
  expect((await map.boundingBox())!.x).toBeCloseTo(left, 0)
  await expect(page.getByLabel('Move minimap')).toHaveCount(0)
})

test('canvas shortcuts open help and table search, visibility persists and focusing restores a table', async ({
  page,
}) => {
  const canvas = page.getByLabel('Diagram canvas')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await canvas.focus()
  await page.keyboard.press('Shift+Slash')
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible()
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await canvas.focus()
  await page.keyboard.press('Control+Shift+f')
  const input = page.getByPlaceholder('Search tables or columns')
  await input.fill('USERS')
  await page.getByRole('button', { name: 'Hide users' }).click()
  await expect(page.getByRole('button', { name: 'Show users' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: '1 hidden' }).click()
  await input.fill('users')
  await input.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('1 hidden')).toHaveCount(0)
  await expect(page.getByTitle('Reset viewport')).toHaveText('112%')
})

test('every arrangement menu item completes without losing the schema', async ({ page }) => {
  for (const name of ['Compact', 'Snowflake', 'Pipeline', 'Left to right']) {
    await page.getByRole('button', { name: 'Arrange tables' }).click()
    await page.getByRole('menuitem', { name, exact: true }).click()
    await page.getByRole('button', { name: 'Apply layout' }).click()
    await expect(page.getByText('Arranging…')).toHaveCount(0)
    await expect(page.getByText(/Layout failed/)).toHaveCount(0)
    await expect(page.getByText('6 tables')).toBeVisible()
  }
})

test('Monaco select-next, multi-cursor, comment, snippet and editor preferences', async ({
  page,
}) => {
  const input = page.getByRole('textbox', { name: 'DBML editor' })
  await input.focus()
  await page.keyboard.press('Control+Home')
  await page.keyboard.press('Control+d')
  await expect(page.getByText('5 selected')).toBeVisible()
  await page.keyboard.press('Control+d')
  await expect(page.getByText('10 selected')).toBeVisible()
  await page.keyboard.press('Control+Shift+l')
  await expect(page.getByText('30 selected')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+Home')
  await page.keyboard.press('Control+/')
  await expect(page.locator('.view-lines')).toContainText('//')
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Control+Space')
  await expect(page.locator('.suggest-widget.visible')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByTitle('Settings', { exact: true }).click()
  await page.getByRole('tab', { name: 'Editor', exact: true }).click()
  await page.getByRole('spinbutton', { name: 'Font size (px)' }).fill('16')
  await page.getByText('Save settings').click()
  await expect(page.locator('.view-lines')).toHaveCSS('font-size', '16px')
  await page.reload()
  await expect(page.locator('.view-lines')).toHaveCSS('font-size', '16px')
})

test('zoom bounds stop repeated wheel input and minimap clicks center the view', async ({
  page,
}) => {
  const canvas = page.getByLabel('Diagram canvas')
  const zoom = page.getByTitle('Reset viewport')
  await canvas.dispatchEvent('wheel', { deltaY: 10000, ctrlKey: true })
  await expect(zoom).toHaveText('10%')
  await expect(page.getByRole('button', { name: 'Zoom out' })).toBeDisabled()
  await canvas.dispatchEvent('wheel', { deltaY: -10000, ctrlKey: true })
  await expect(zoom).toHaveText('300%')
  await expect(page.getByRole('button', { name: 'Zoom in' })).toBeDisabled()
  const position = () => canvas.evaluate((el) => el.style.backgroundPosition)
  const before = await position()
  await page.getByLabel('Minimap', { exact: true }).click({ position: { x: 100, y: 50 } })
  await expect.poll(position).not.toBe(before)
})

test('only the interaction layer redraws during a table drag', async ({ page }) => {
  const canvas = page.getByLabel('Diagram canvas')
  await focusTable(canvas, 'users')
  await measureDrag(canvas)
})

test('enum values are inspectable and relationship highlighting toggles', async ({ page }) => {
  const canvas = page.getByLabel('Diagram canvas')
  await focusTable(canvas, 'orders')
  const box = (await canvas.boundingBox())!
  await canvas.hover({ position: { x: box.width / 2, y: box.height / 2 + 24 } })
  await expect(page.getByText('Enum values')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'delivered' })).toBeVisible()
  await canvas.focus()
  await page.keyboard.press('r')
  await expect(page.getByRole('button', { name: 'Highlight relationships' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})
test('fixed editor theme, TODO tokens and undoable toolbar snippets', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.getByTitle('Settings', { exact: true }).click()
  await page.getByRole('tab', { name: 'Appearance' }).click()
  for (const [name, value] of [
    ['Editor appearance', 'Always light'],
    ['Light preset', 'Ivory'],
  ] as const) {
    await page.getByRole('combobox', { name }).click()
    await page.getByRole('option', { name: value }).click()
  }
  await page.getByText('Save settings').click()
  const background = page.locator('.monaco-editor .monaco-editor-background').first()
  await expect(background).toHaveCSS('background-color', 'rgb(255, 249, 234)')
  await page.getByTitle('Switch theme').click()
  await page.reload()
  await expect(background).toHaveCSS('background-color', 'rgb(255, 249, 234)')
  await page.getByRole('button', { name: 'More diagram tools' }).click()
  await page.getByRole('menuitem', { name: 'Insert note' }).click()
  await expect(page.getByText('8 selected')).toBeVisible()
  await expect(page.locator('.view-lines').getByText('TODO', { exact: true })).toHaveCSS(
    'font-weight',
    '700',
  )
  await page.keyboard.press('Control+z')
  await expect(page.locator('.view-lines')).not.toContainText('todoNote')
  expect(errors).toEqual([])
})

test('direct relationships animate on the overlay and respect reduced motion', async ({ page }) => {
  const canvas = page.getByLabel('Diagram canvas')
  await focusTable(canvas, 'orders')
  const changing = () =>
    canvas.evaluate(async (el) => {
      const layer = el.querySelector<HTMLCanvasElement>('canvas[data-layer=interaction]')!
      const raf = () => new Promise((resolve) => requestAnimationFrame(resolve))
      await raf()
      await raf()
      const first = layer.toDataURL()
      for (let i = 0; i < 4; i++) await raf()
      return first !== layer.toDataURL()
    })
  await expect.poll(changing).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(changing).toBe(false)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(changing).toBe(true)
  await page.keyboard.press('r')
  await expect.poll(changing).toBe(false)
})
test('task tags are scoped to comments and notes and can be disabled', async ({ page }) => {
  const input = page.getByRole('textbox', { name: 'DBML editor' })
  await input.focus()
  await page.keyboard.press('Control+Home')
  await page.keyboard.insertText(
    "// FIXME: test\n/* BUG */\nTable TODO {\n id int [note: 'HACK: review']\n}\n",
  )
  const lines = page.locator('.view-lines')
  for (const tag of ['FIXME', 'BUG', 'HACK'])
    await expect(lines.getByText(tag, { exact: true })).toHaveCSS('font-weight', '700')
  await expect(lines.getByText('TODO', { exact: true })).not.toHaveCSS('font-weight', '700')
  await page.getByTitle('Settings', { exact: true }).click()
  await page.getByRole('tab', { name: 'Highlighting' }).click()
  await page.getByText('TODO highlighting').click()
  await page.getByText('Save settings').click()
  await expect(lines.getByText('FIXME', { exact: true })).toHaveCount(0)
  await expect(lines).toContainText('FIXME')
})

test('appearance previews use shared palettes and only Save changes Monaco', async ({ page }) => {
  const editor = page.locator('.monaco-editor .monaco-editor-background').first()
  const original = await editor.evaluate((el) => getComputedStyle(el).backgroundColor)
  async function preview() {
    await page.getByTitle('Settings', { exact: true }).click()
    await page.getByRole('tab', { name: 'Appearance' }).click()
    await page.getByRole('combobox', { name: 'Dark preset' }).click()
    await page.getByRole('option', { name: 'One Dark Pro' }).click()
    await expect(page.getByLabel('One Dark Pro preview')).toHaveCSS(
      'background-color',
      'rgb(40, 44, 52)',
    )
    await expect(editor).toHaveCSS('background-color', original)
  }
  await preview()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(editor).toHaveCSS('background-color', original)
  await preview()
  await page.getByText('Save settings').click()
  await expect(editor).toHaveCSS('background-color', 'rgb(40, 44, 52)')
})
