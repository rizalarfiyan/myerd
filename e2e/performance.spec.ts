import { focusTable, measureDrag } from './drag'
import { test, expect } from '@playwright/test'
function fixture(count: number) {
  return Array.from(
    { length: count },
    (_, i) => `Table t${i} {
  id integer [pk]
  prev integer${i ? ' [ref: > t' + (i - 1) + '.id]' : ''}
  earlier integer${i >= 10 ? ' [ref: > t' + (i - 10) + '.id]' : ''}
  title varchar
  name varchar
  city varchar
  country varchar
  description text
  status varchar
  code varchar
}`,
  ).join('\n')
}
for (const count of [100, 500, 1000]) {
  test('Benchmark ' + count + ' tables', async ({ page }) => {
    test.skip(!process.env.BENCH, 'Opt in with bun run benchmark')
    test.setTimeout(180000)
    await page.goto('/')
    await page.getByText('6 tables').waitFor()
    await page.locator('.monaco-editor').waitFor()
    const boot = await page.evaluate(() => performance.now())
    const start = Date.now()
    await page.locator('input[type=file]').setInputFiles({
      name: 'bench.dbml',
      mimeType: 'text/plain',
      buffer: Buffer.from(fixture(count)),
    })
    await page.getByText(count + ' tables', { exact: true }).waitFor()
    const parsed = Date.now()
    await expect(page.getByText('Arranging…')).toHaveCount(0, { timeout: 120000 })
    await expect(page.getByText(/Layout failed/)).toHaveCount(0)
    await expect(page.getByText(2 * count - 11 + ' relationships', { exact: true })).toBeVisible()
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    )
    const initialLayoutMs = Date.now() - parsed
    const canvas = page.getByLabel('Diagram canvas')
    await focusTable(canvas, 't0')
    const drag = await measureDrag(canvas, 60)
    await canvas.focus()
    await page.keyboard.press('Control+a')
    const multi = await measureDrag(canvas, 60)
    console.log({ count, boot, importMs: parsed - start, initialLayoutMs, drag, multi })
  })
}
