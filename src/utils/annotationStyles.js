// Default styles and colour helpers shared by the map annotations (shapes,
// weather icons and text boxes), their style toolbar and the animation export.

export const DEFAULT_SHAPE_STYLE = {
  stroke: '#E53935',
  strokeWidth: 3,
  lineDash: 'solid',
  // #RRGGBBAA, so the fill's opacity is picked with its colour.
  fill: '#E5393500',
}

export const DEFAULT_TEXT_STYLE = {
  fontSize: 16,
  color: '#000000',
  bold: false,
  italic: false,
  underline: false,
  align: 'left',
  background: '#FFFFFFBF',
}

// Same family on the map and in the export, so text wraps the same way.
export const TEXT_FONT_FAMILY = "'Noto Sans', sans-serif"
export const TEXT_LINE_HEIGHT = 1.5

export const COLOR_SWATCHES = [
  ['#E53935', '#FB8C00', '#FDD835'],
  ['#43A047', '#00ACC1', '#1E88E5'],
  ['#0D47A1', '#8E24AA', '#D81B60'],
  ['#FFFFFF', '#BDBDBD', '#616161'],
  ['#000000', '#795548', '#7CB342'],
]

export function lineDashArray(lineDash, width) {
  if (lineDash === 'dashed') return [width * 3, width * 2]
  // Near-zero dashes drawn with round caps give round dots.
  if (lineDash === 'dotted') return [0.01, width * 2]
  return undefined
}

// '#RGB', '#RRGGBB' or '#RRGGBBAA' to a CSS/OpenLayers rgba() string.
export function toRgba(hex) {
  let h = hex.replace('#', '')
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
  return `rgba(${r}, ${g}, ${b}, ${Math.round(a * 1000) / 1000})`
}
