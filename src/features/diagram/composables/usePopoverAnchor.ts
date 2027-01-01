import { watchPostEffect, type Ref } from 'vue'
import { arrow, autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'
import type { HoverNote } from './useDiagramHover'
function px(value?: number) {
  return value === undefined ? '' : value + 'px'
}
export function usePopoverAnchor(
  props: { note: HoverNote; canvas: HTMLElement },
  panel: Ref<HTMLElement | undefined>,
  tip: Ref<HTMLElement | undefined>,
) {
  const opposite: Record<string, string> = {
    left: 'right',
    right: 'left',
    top: 'bottom',
    bottom: 'top',
  }
  watchPostEffect((cleanup) => {
    const box = panel.value,
      element = tip.value
    if (!box || !element) return
    const { note, canvas } = props
    const target = {
      contextElement: canvas,
      getBoundingClientRect() {
        const rect = canvas.getBoundingClientRect()
        return new DOMRect(rect.left + note.x, rect.top + note.y, note.width, note.height)
      },
    }
    let revision = 0
    const stop = autoUpdate(target, box, async () => {
      const id = ++revision
      const { x, y, placement, middlewareData } = await computePosition(target, box, {
        strategy: 'fixed',
        placement: note.column ? 'right' : 'top',
        middleware: [
          offset(11),
          flip({ padding: 10, fallbackAxisSideDirection: 'end' }),
          shift({ padding: 10 }),
          arrow({ element, padding: 14 }),
        ],
      })
      if (id !== revision) return
      Object.assign(box.style, { left: x + 'px', top: y + 'px', visibility: 'visible' })
      const a = middlewareData.arrow
      Object.assign(element.style, {
        left: px(a?.x),
        top: px(a?.y),
        right: '',
        bottom: '',
        [opposite[placement]!]: '-6px',
      })
      element.dataset.side = placement
    })
    cleanup(() => {
      revision++
      stop()
    })
  })
}
