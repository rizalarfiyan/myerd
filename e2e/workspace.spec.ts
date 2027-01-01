import { expect, test, type Page } from '@playwright/test'

async function replace(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'DBML editor' }).focus()
  await page.keyboard.press('Control+a')
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.evaluate((value) => navigator.clipboard.writeText(value), text)
  await page.keyboard.press('Control+v')
}
test('edit, recover an invalid draft on reload and export the full diagram', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByText('6 tables')).toBeVisible()
  await expect(page.getByText('5 relationships')).toBeVisible()
  await page.getByTitle('Projects', { exact: true }).click()
  await page.getByText('New project', { exact: true }).click()
  await page.getByPlaceholder('Untitled').fill('Shipping')
  await page.getByRole('button', { name: 'Create project' }).click()
  await expect(page.getByText('0 tables')).toBeVisible()
  const source = 'Table team {\n  id int [pk]\n}\nTable people {\n  team_id int [ref: > team.id]\n}'
  await replace(page, source)
  await expect(page.getByText('2 tables')).toBeVisible()
  await expect(page.getByText('1 relationship', { exact: true })).toBeVisible()
  await expect(page.getByText('Arranging…')).toHaveCount(0)
  await expect(page.getByText(/Layout failed/)).toHaveCount(0)
  await replace(page, source.slice(0, -1))
  await expect(page.getByText('Showing last valid diagram')).toBeVisible()
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Showing last valid diagram')).toBeVisible()
  await expect(page.getByText('2 tables')).toBeVisible()
  await replace(page, source)
  await expect(page.getByText('Valid DBML')).toBeVisible()
  await page.getByTitle('Auto layout', { exact: true }).click()
  await page.getByRole('button', { name: 'Apply layout' }).click()
  await expect(page.getByText('Arranging…')).toHaveCount(0)
  await expect(page.getByText(/Layout failed/)).toHaveCount(0)
  for (const [label, ext] of [
    ['PNG image', 'png'],
    ['DBML source', 'dbml'],
  ] as const) {
    await page.getByRole('button', { name: 'Export', exact: true }).click()
    const next = page.waitForEvent('download')
    await page.getByText(label).click()
    const file = await next
    expect(file.suggestedFilename()).toBe('Shipping.' + ext)
    const bytes = await (await file.createReadStream()).toArray()
    const data = Buffer.concat(bytes)
    if (ext === 'png') expect(data.subarray(1, 4).toString()).toBe('PNG')
    else expect(data.toString()).toBe(source)
  }
  expect(errors).toEqual([])
})

test('dragging survives edits and reopening, rejected files leave the draft intact', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByText('6 tables')).toBeVisible()
  await expect(page.getByText('Saved locally')).toBeVisible()
  const canvas = page.getByLabel('Diagram canvas')
  const bounds = (await canvas.boundingBox())!
  const x = bounds.x + 120,
    y = bounds.y + 150
  const sample = () =>
    canvas.locator('canvas[data-layer="elements"]').evaluate((node: HTMLCanvasElement) => {
      const ctx = node.getContext('2d')!
      return Array.from(ctx.getImageData(120, 150, 1, 1).data)
    })
  expect((await sample())[3]).toBe(255)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 75, y + 12, { steps: 8 })
  await page.mouse.up()
  await expect.poll(async () => (await sample())[3]).toBe(0)
  await page.getByRole('textbox', { name: 'DBML editor' }).focus()
  await page.keyboard.press('Control+End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('// retained')
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.reload()
  await expect(page.getByText('6 tables')).toBeVisible()
  await expect(page.getByText('Saved locally')).toBeVisible()
  expect((await sample())[3]).toBe(0)
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'bad.dbml', mimeType: 'text/plain', buffer: Buffer.from('Table bad {') })
  await expect(page.getByText(/Import failed/)).toBeVisible()
  await expect(page.getByText('6 tables')).toBeVisible()
})
test('project rename, duplication, settings, theme and deletion stay independent', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByText('6 tables')).toBeVisible()
  await page.getByTitle('Switch theme').click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  const menu = page.getByTitle('Projects', { exact: true })
  for (const action of ['Duplicate project', 'Rename project']) {
    await menu.click()
    await page.getByText(action, { exact: true }).click()
    const name = action.startsWith('Duplicate') ? 'Backup' : 'Copy'
    await page.getByPlaceholder('Untitled').fill(name)
    await page.getByRole('dialog').getByRole('button', { name: action }).click()
    await expect(menu).toHaveText(name)
    await expect(page.getByText('Saved locally')).toBeVisible()
  }
  await page.getByTitle('Settings', { exact: true }).click()
  await page.getByRole('tab', { name: 'Layout', exact: true }).click()
  await page.getByRole('combobox', { name: 'Layout direction' }).click()
  await page.getByRole('option', { name: 'DOWN' }).click()
  await page.getByText('Save settings').click()
  await menu.click()
  await page.getByText('Delete project', { exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete project' }).click()
  await expect(menu).toHaveText('E-commerce')
  await page.reload()
  await expect(menu).toHaveText('E-commerce')
  await expect(page.locator('html')).not.toHaveClass(/dark/)
})

test('a delayed layout cannot replace a new schema and a failed worker leaves a retry', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByText('6 tables')).toBeVisible()
  let started!: () => void
  const pending = new Promise<void>((resolve) => {
    started = resolve
  })
  let release!: () => void
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(
    '**/assets/layout-*.js',
    async (route) => {
      started()
      await held
      await route.continue().catch(() => {})
    },
    { times: 1 },
  )
  const auto = page.getByTitle('Auto layout', { exact: true })
  await auto.click()
  await page.getByRole('button', { name: 'Apply layout' }).click()
  await pending
  await replace(page, 'Table solo {\n  id integer [pk]\n}')
  release()
  await expect(page.getByText('1 table', { exact: true })).toBeVisible()
  await expect(page.getByText('Arranging…')).toHaveCount(0)
  await page.route('**/assets/layout-*.js', (route) => route.abort(), { times: 1 })
  await auto.click()
  await page.getByRole('button', { name: 'Apply layout' }).click()
  const retry = page.getByText('Layout failed · Retry')
  await expect(retry).toBeVisible()
  await expect(page.getByText('1 table', { exact: true })).toBeVisible()
  await retry.click()
  await page.getByRole('button', { name: 'Apply layout' }).click()
  await expect(page.getByText('Arranging…')).toHaveCount(0)
  await expect(retry).toHaveCount(0)
})

test('cancel settings and isolate canvas shortcuts from editor input', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('6 tables')).toBeVisible()
  const settings = page.getByTitle('Settings', { exact: true })
  await settings.click()
  await page.getByRole('tab', { name: 'Layout', exact: true }).click()
  const spacing = page.getByRole('spinbutton', { name: 'Node spacing (px)' })
  const original = await spacing.inputValue()
  await spacing.fill('123')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await settings.click()
  await page.getByRole('tab', { name: 'Layout', exact: true }).click()
  await expect(spacing).toHaveValue(original)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  const zoom = page.getByTitle('Reset viewport')
  const initial = await zoom.innerText()
  await page.getByRole('textbox', { name: 'DBML editor' }).focus()
  await page.keyboard.type('0')
  await expect(page.getByText('Invalid DBML')).toBeVisible()
  await expect(zoom).toHaveText(initial)
  await page.getByLabel('Diagram canvas').focus()
  await page.keyboard.press('0')
  await expect(zoom).toHaveText('100%')
  await page.getByRole('button', { name: 'Hide editor' }).click()
  await expect(page.locator('.monaco-editor')).toBeHidden()
  await page.getByRole('button', { name: 'Show editor' }).click()
  await expect(page.locator('.monaco-editor')).toBeVisible()
})
