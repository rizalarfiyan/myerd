export const themes = {
  appearance: ['Follow application', 'Always dark', 'Always light'],
  darkPreset: [
    'MyERD Dark',
    'Midnight',
    'Graphite',
    'One Dark Pro',
    'Dracula',
    'Nord',
    'Tokyo Night',
    'GitHub Dark',
    'High Contrast Dark',
  ],
  lightPreset: [
    'MyERD Light',
    'Paper',
    'Ivory',
    'One Light',
    'GitHub Light',
    'Solarized Light',
    'Light Plus',
    'Catppuccin Latte',
    'High Contrast Light',
  ],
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
