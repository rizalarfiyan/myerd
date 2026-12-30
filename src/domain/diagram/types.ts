export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
export type View = Point & { scale: number }
export type Positions = Record<string, Point>
export type Options = {
  direction: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP'
  spacing: number
  gap: number
  padding: number
}
export const origin = (): View => ({ x: 0, y: 0, scale: 1 })
