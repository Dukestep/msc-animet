// Formatting part of a text box's text (bold, italic, underline, colour,
// size), and reading back the formatting at a selection. The browser's
// editing commands do the work; with styleWithCSS they write spans with
// inline styles, which the export reads back through computed styles.

// The box-wide style properties and the inline CSS that overrides them.
const INLINE_CSS = {
  bold: 'font-weight',
  color: 'color',
  fontSize: 'font-size',
  italic: 'font-style',
  underline: 'text-decoration-line',
}

function run(command, value = null) {
  document.execCommand('styleWithCSS', false, true)
  document.execCommand(command, false, value)
}

// fontSize only takes sizes 1 to 7; mark the selection with 7, then swap the
// marks for the size wanted.
function setFontSize(element, px) {
  run('fontSize', '7')
  for (const el of element.querySelectorAll(
    'span[style*="xxx-large"], font[size="7"]',
  )) {
    el.removeAttribute('size')
    el.style.fontSize = `${px}px`
  }
}

// Applies a formatting command to `range` in the text box `element`, then
// returns the range covering the same text, to keep it selected.
export function formatRange(element, range, command, value) {
  element.focus()
  const selection = window.getSelection()
  selection.removeAllRanges()
  selection.addRange(range)
  if (command === 'fontSize') setFontSize(element, value)
  else if (command === 'color') run('foreColor', value)
  else if (command === 'clear') run('removeFormat')
  else run(command)
  unwrapPlainSpans(element)
  return selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null
}

// Removes inline overrides of box-wide style properties (keys of
// INLINE_CSS), so a box-wide change applies to all of the text.
export function clearInlineStyle(element, properties) {
  for (const property of properties) {
    const css = INLINE_CSS[property]
    if (!css) continue
    for (const el of element.querySelectorAll('[style]')) {
      el.style.removeProperty(css)
      if (css === 'text-decoration-line') {
        el.style.removeProperty('text-decoration')
      }
    }
    if (property === 'color') {
      element
        .querySelectorAll('font[color]')
        .forEach((el) => el.removeAttribute('color'))
    }
    if (property === 'bold') unwrapTags(element, 'b, strong')
    if (property === 'italic') unwrapTags(element, 'i, em')
    if (property === 'underline') unwrapTags(element, 'u')
  }
  unwrapPlainSpans(element)
}

// Removes all formatting inside the box, keeping text and line breaks.
export function clearAllInlineStyles(element) {
  clearInlineStyle(element, Object.keys(INLINE_CSS))
  unwrapTags(element, 'b, strong, i, em, u, s, strike, font')
}

function unwrapTags(element, selector) {
  for (const el of element.querySelectorAll(selector)) {
    el.replaceWith(...el.childNodes)
  }
}

// Spans and font tags left with nothing to apply.
function unwrapPlainSpans(element) {
  for (const el of element.querySelectorAll('span, font')) {
    if (!el.getAttribute('style') && !el.attributes.length) {
      el.replaceWith(...el.childNodes)
    } else if (el.getAttribute('style') === '') {
      el.removeAttribute('style')
      if (!el.attributes.length) el.replaceWith(...el.childNodes)
    }
  }
}

// Whether `el`, or a parent up to the text box, draws `line` (underline or
// line-through); text decoration isn't inherited in computed styles.
export function hasDecoration(el, box, line) {
  for (let node = el; node && box.contains(node); node = node.parentElement) {
    if (getComputedStyle(node).textDecorationLine.includes(line)) return true
    if (node === box) break
  }
  return false
}

export function cssColorToHex(color) {
  const [r, g, b] = color.match(/\d+(\.\d+)?/g).map(Number)
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.round(v).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}

// The formatting where `range` starts, for the toolbar.
export function rangeStyle(element, range) {
  let node = range.startContainer
  // A range starting at the end of a text node starts in the next one.
  if (node.nodeType === Node.TEXT_NODE && range.startOffset === node.length) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    walker.currentNode = node
    node = walker.nextNode() || node
  } else if (node.nodeType !== Node.TEXT_NODE) {
    node = node.childNodes[range.startOffset] || node
  }
  const el = node.nodeType === Node.TEXT_NODE ? node.parentElement : node
  const style = getComputedStyle(el)
  return {
    bold: Number(style.fontWeight) >= 600,
    italic: style.fontStyle === 'italic',
    underline: hasDecoration(el, element, 'underline'),
    fontSize: Math.round(parseFloat(style.fontSize)),
    color: cssColorToHex(style.color),
  }
}
