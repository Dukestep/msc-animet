// Draws a text box's text onto a canvas where the browser laid it out on the
// map, word by word, so wrapping, alignment and mixed formatting match the
// screen. Each word is drawn in its own computed font, colour and
// decoration.

import { hasDecoration } from './richText'

// Places a word fragment for drawing: `rect` is where it sits on screen.
function fragment(text, rect, style) {
  return { text, rect, style }
}

// Splits text nodes into words and spaces with their screen positions. A
// word broken across lines (a long word in a narrow box) is split into its
// characters.
function layoutFragments(box) {
  const fragments = []
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement
    const computed = getComputedStyle(el)
    const style = {
      font: `${computed.fontStyle} ${computed.fontWeight} ${parseFloat(computed.fontSize)}px ${computed.fontFamily}`,
      fontSize: parseFloat(computed.fontSize),
      fontFamily: computed.fontFamily,
      fontStyle: computed.fontStyle,
      fontWeight: computed.fontWeight,
      color: computed.color,
      underline: hasDecoration(el, box, 'underline'),
      lineThrough: hasDecoration(el, box, 'line-through'),
    }
    for (const match of node.data.matchAll(/\s+|\S+/g)) {
      const start = match.index
      const end = start + match[0].length
      range.setStart(node, start)
      range.setEnd(node, end)
      const rects = [...range.getClientRects()].filter((r) => r.width > 0)
      if (rects.length === 1) {
        fragments.push(fragment(match[0], rects[0], style))
      } else if (rects.length > 1) {
        for (let i = start; i < end; i++) {
          range.setStart(node, i)
          range.setEnd(node, i + 1)
          const rect = range.getClientRects()[0]
          if (rect?.width) fragments.push(fragment(node.data[i], rect, style))
        }
      }
    }
  }
  return fragments
}

// Fonts the text uses, for document.fonts.load before drawing.
export function richTextFonts(box) {
  return [...new Set(layoutFragments(box).map((f) => f.style.font))]
}

// Draws `box`'s text. `toCanvas(x, y)` maps screen pixels to the canvas;
// `scale` is the canvas pixels per screen pixel.
export function drawRichText(context, box, toCanvas, scale) {
  const fragments = layoutFragments(box)
  fragments.forEach((f, i) => {
    const { rect, style } = f
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize}px ${style.fontFamily}`
    const metrics = context.measureText(f.text)
    const ascent = metrics.fontBoundingBoxAscent
    const descent = metrics.fontBoundingBoxDescent
    // A text rect spans the font's ascent and descent; centre on it in case
    // the browser pads it.
    const baseline = rect.top + (rect.height - ascent - descent) / 2 + ascent
    const [x, y] = toCanvas(rect.left, baseline)

    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize * scale}px ${style.fontFamily}`
    context.fillStyle = style.color
    context.textBaseline = 'alphabetic'
    const isSpace = /^\s+$/.test(f.text)
    if (!isSpace) context.fillText(f.text, x, y)

    // Underline spaces only between underlined words on the same line.
    const neighbourDecorated = (j, line) =>
      fragments[j] &&
      !/^\s+$/.test(fragments[j].text) &&
      fragments[j].style[line] &&
      Math.abs(fragments[j].rect.top - rect.top) < 1
    const decorate = (line) =>
      style[line] &&
      (!isSpace ||
        (neighbourDecorated(i - 1, line) && neighbourDecorated(i + 1, line)))
    const thickness = Math.max(1, (style.fontSize * scale) / 14)
    const width = rect.width * scale
    if (decorate('underline')) {
      context.fillRect(x, y + descent * scale * 0.35, width, thickness)
    }
    if (decorate('lineThrough')) {
      context.fillRect(x, y - ascent * scale * 0.3, width, thickness)
    }
  })
}
