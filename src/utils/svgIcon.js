// Prepares a single-colour SVG icon (drawn in currentColor) for the map and
// the export: sets its colour, makes its ids unique and, optionally, sets a
// pixel size (needed to draw it as an image).
export function renderSvgIcon(svg, { color, idPrefix, width, height } = {}) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const root = doc.documentElement

  // currentColor resolves to this, also when the SVG is drawn as an image.
  if (color) root.setAttribute('color', color)

  if (idPrefix) {
    for (const el of doc.querySelectorAll('[id]')) {
      el.id = `${idPrefix}-${el.id}`
    }
    for (const el of doc.querySelectorAll('*')) {
      for (const { name, value } of [...el.attributes]) {
        if (value.includes('url(#')) {
          el.setAttribute(name, value.replaceAll('url(#', `url(#${idPrefix}-`))
        } else if (/(^|:)href$/.test(name) && value.startsWith('#')) {
          el.setAttribute(name, `#${idPrefix}-${value.slice(1)}`)
        }
      }
    }
  }

  if (width) root.setAttribute('width', width)
  if (height) root.setAttribute('height', height)
  return new XMLSerializer().serializeToString(root)
}
