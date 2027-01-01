export const themes = {
  appearance: ['Follow application', 'Always dark', 'Always light'],
  darkPreset: ['MyERD Dark', 'Midnight', 'Graphite', 'High Contrast Dark'],
  lightPreset: ['MyERD Light', 'Paper', 'Ivory', 'High Contrast Light'],
}
export const keyOf = (name: string) => name.toLowerCase().replaceAll(' ', '-')
export function themeName(p: {
  appearance: string
  dark: boolean
  darkPreset: string
  lightPreset: string
}) {
  const dark = p.appearance === 'Always dark' || (p.appearance === 'Follow application' && p.dark)
  return keyOf(dark ? p.darkPreset : p.lightPreset)
}
