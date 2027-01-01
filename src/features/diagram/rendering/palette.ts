const accents = ['#6ba6ff', '#ad8afa', '#41d3b2', '#f3ad61', '#f483aa', '#52c5e9']
export const tableColor = (index: number) => accents[index % accents.length]!
const night = {
  foreign: '#72acf9',
  primary: '#f9bd5e',
  body: '#191f2c',
  shadowBlur: 12,
  shadow: '#00000044',
  border: '#394254',
  tint: '26',
  icon: undefined,
  title: '#f6f7ff',
  field: '#e1e6f1',
  type: '#98a5bd',
  line: '#8594b0',
  label: '#a7b6ce',
}
const day = {
  foreign: '#226dd5',
  primary: '#b27000',
  body: '#ffffff',
  shadowBlur: 18,
  shadow: '#16203a1c',
  border: '#cbd5e1',
  tint: '2c',
  icon: '#364761',
  title: '#182339',
  field: '#24334a',
  type: '#556782',
  line: '#7184a0',
  label: '#4f6481',
}
export const palette = (dark: boolean) => (dark ? night : day)

export function contrast(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#ffffff'
}
