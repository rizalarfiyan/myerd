import { expect, test, vi } from 'vitest'
import { Shape } from 'konva/lib/Shape'
import { createShapeCache } from '../src/features/diagram/rendering/cache'

function mockShape() {
  const node = new Shape({ listening: false })
  vi.spyOn(node, 'cache').mockReturnValue(node)
  vi.spyOn(node, 'clearCache').mockReturnValue(node)
  return node
}

test('moving a cached shape keeps its raster and changing resolution releases the old one', () => {
  const cache = createShapeCache()
  const node = mockShape()
  const size = { width: 230, height: 290 }
  cache.update(node, size, 1)
  node.position({ x: 50, y: 70 })
  cache.update(node, size, 1)
  expect(node.cache).toHaveBeenCalledTimes(1)
  cache.update(node, size, 2)
  expect(node.cache).toHaveBeenCalledTimes(2)
  expect(node.clearCache).toHaveBeenCalledTimes(1)
  cache.update(node, size, 0)
  cache.clear()
  expect(node.clearCache).toHaveBeenCalledTimes(2)
})

test('cache budget accounts for padding and is reclaimed on removal', () => {
  const cache = createShapeCache()
  const first = mockShape(),
    second = mockShape()
  const full = { width: 1952, height: 1952 }
  cache.update(first, full, 1)
  cache.update(second, full, 1)
  expect(second.cache).not.toHaveBeenCalled()
  cache.remove(first)
  cache.update(second, full, 2)
  expect(second.cache).not.toHaveBeenCalled()
  cache.update(second, full, 1)
  expect(second.cache).toHaveBeenCalledOnce()
  cache.clear()
  expect(second.clearCache).toHaveBeenCalledOnce()
})
