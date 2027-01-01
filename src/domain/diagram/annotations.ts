import type { StickyNote, TableGroup } from '../schema/types'
import type { Point, Positions } from './types'
import { bounds, type Box } from './geometry'

export type Frame = Box & Point & { locked?: boolean; group: TableGroup; color: string }
export type Card = Box & { note: StickyNote; lines: string[] }

export function frames(
  groups: TableGroup[],
  boxes: Box[],
  positions: Positions,
  padding = 16,
): Frame[] {
  const byId = new Map(boxes.map((b) => [b.id, b]))
  return groups.flatMap((group) => {
    const members = group.members.flatMap((id) => byId.get(id) ?? [])
    if (!members.length) return []
    const rect = bounds(members, positions)
    return [
      {
        id: group.id,
        group,
        color: group.color ?? '#6488ed',
        x: rect.x - padding,
        y: rect.y - padding - 22,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2 + 22,
      },
    ]
  })
}

export function measureNote(note: StickyNote, width: (text: string) => number): Card {
  const lines: string[] = []
  for (const paragraph of note.text.split(/\r?\n/)) {
    let line = ''
    for (const word of paragraph.split(/\s+/)) {
      if (line && width(line + ' ' + word) > 248) {
        lines.push(line)
        line = ''
      }
      if (line) {
        line += ' ' + word
        continue
      }
      if (width(word) <= 248) {
        line = word
        continue
      }
      for (const char of word) {
        if (width(line + char) > 248) {
          lines.push(line)
          line = ''
        }
        line += char
      }
    }
    lines.push(line)
  }
  return { id: note.id, note, lines, width: 280, height: 56 + lines.length * 19 }
}

export function placeNotes(
  cards: Card[],
  old: Positions,
  rect: Point & { width: number },
): Positions {
  const positions: Positions = {}
  let right = rect.x + rect.width
  for (const card of cards) {
    const saved = old[card.id]
    if (saved) {
      positions[card.id] = saved
      right = Math.max(right, saved.x + card.width)
    }
  }
  let y = rect.y
  for (const card of cards) {
    if (positions[card.id]) continue
    positions[card.id] = { x: right + 40, y }
    y += card.height + 24
  }
  return positions
}
