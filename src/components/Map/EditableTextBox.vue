<template>
  <DraggableResizable
    :initialPosition="initialPosStyle()"
    resizeDirection="both"
    @checkIntersect="checkIntersect"
  >
    <div
      :class="['text-box-container', { 'annotation-selected': selected }]"
      @mousedown="select"
      @touchstart.passive="select"
    >
      <div
        :id="`text-box-${id}`"
        class="text-box"
        :style="boxStyle"
        :data-placeholder="$t('TextboxPlaceholder')"
        contentEditable="true"
        spellcheck="false"
        @blur="handleUnfocus"
        @focus="onTextboxFocus"
        @paste="handlePaste"
        @input="handleInput"
        @keydown.left.right.space.enter.stop
      ></div>
    </div>
  </DraggableResizable>
</template>

<script setup>
import DOMPurify from 'dompurify'
import { computed, onMounted, ref, watch } from 'vue'
import { getCurrentInstance } from 'vue'
import '@fontsource/noto-sans/400.css'
import '@fontsource/noto-sans/400-italic.css'
import '@fontsource/noto-sans/700.css'
import '@fontsource/noto-sans/700-italic.css'
import {
  TEXT_FONT_FAMILY,
  TEXT_LINE_HEIGHT,
  toRgba,
} from '@/utils/annotationStyles'
import {
  clearAllInlineStyles,
  clearInlineStyle,
  formatRange,
  rangeStyle,
} from '@/utils/richText'

// `restore` ({ position, html }) brings back a deleted text box as it was.
const props = defineProps(['id', 'coord', 'textStyle', 'restore'])
const { proxy } = getCurrentInstance()
const element = ref(null)

const store = inject('store')
const isAnimating = computed(() => store.getIsAnimating)
const playState = computed(() => store.getPlayState)

const selected = computed(
  () =>
    store.getSelectedAnnotation?.kind === 'text' &&
    store.getSelectedAnnotation?.id === props.id,
)

const boxStyle = computed(() => ({
  color: props.textStyle.color,
  backgroundColor: toRgba(props.textStyle.background),
  fontFamily: TEXT_FONT_FAMILY,
  fontSize: `${props.textStyle.fontSize}px`,
  fontStyle: props.textStyle.italic ? 'italic' : 'normal',
  fontWeight: props.textStyle.bold ? 'bold' : 'normal',
  textDecorationLine: props.textStyle.underline ? 'underline' : 'none',
  lineHeight: TEXT_LINE_HEIGHT,
  textAlign: props.textStyle.align,
}))

const select = () => {
  store.selectAnnotation({ kind: 'text', id: props.id })
}

// The text selected in this box, kept while the selection moves elsewhere
// (into a colour picker, say) so the toolbar can still format it. Without
// one, the toolbar formats the whole box.
let selectedRange = null

const setSelectedRange = (range) => {
  selectedRange = range
  store.setTextSelection(
    range ? { id: props.id, ...rangeStyle(element.value, range) } : null,
  )
}

const onSelectionChange = () => {
  if (!selected.value) return
  const selection = window.getSelection()
  if (!selection.rangeCount) return
  const range = selection.getRangeAt(0)
  if (!element.value.contains(range.commonAncestorContainer)) return
  setSelectedRange(range.collapsed ? null : range.cloneRange())
}

watch(selected, (isSelected) => {
  if (!isSelected && selectedRange) setSelectedRange(null)
})

// From the toolbar: { id, command, value }, command being bold, italic,
// underline, color, fontSize or clear.
const onFormatText = ({ id, command, value }) => {
  if (id !== props.id) return
  if (selectedRange) {
    setSelectedRange(formatRange(element.value, selectedRange, command, value))
  } else if (command === 'clear') {
    clearAllInlineStyles(element.value)
  }
}

// A box-wide change applies to all of the text, so drop the parts of the
// text formatted otherwise.
watch(
  () => ({ ...props.textStyle }),
  (style, previous) => {
    const changed = Object.keys(style).filter((k) => style[k] !== previous[k])
    clearInlineStyle(element.value, changed)
  },
)

onMounted(() => {
  proxy.emitter.on('checkIntersect', checkIntersect)
  proxy.emitter.on('formatText', onFormatText)
  document.addEventListener('selectionchange', onSelectionChange)
  element.value = document.getElementById(`text-box-${props.id}`)
  if (props.restore) {
    element.value.innerHTML = DOMPurify.sanitize(props.restore.html)
  }
  element.value.focus()
  checkIntersect()
})

onBeforeUnmount(() => {
  store.removeIntersect(`text-box-${props.id}`)
  proxy.emitter.off('checkIntersect', checkIntersect)
  proxy.emitter.off('formatText', onFormatText)
  document.removeEventListener('selectionchange', onSelectionChange)
  if (store.getTextSelection?.id === props.id) store.setTextSelection(null)
})

const onTextboxFocus = () => {
  if (isAnimating.value && playState.value !== 'play') return
  select()
  store.setTextBoxFocused(true)
}

const handleUnfocus = () => {
  store.setTextBoxFocused(false)
}

// Deleting all the text can leave a <br> behind, which keeps the
// placeholder (shown only when the box is :empty) from coming back.
const handleInput = () => {
  if (!element.value.innerText.trim()) element.value.replaceChildren()
}

const handlePaste = (evt) => {
  evt.preventDefault()
  const text = evt.clipboardData?.getData('text/plain')
  const selectedRange = window.getSelection()?.getRangeAt(0)
  if (!selectedRange || !text) return

  selectedRange.deleteContents()
  selectedRange.insertNode(document.createTextNode(text))
  selectedRange.setStart(selectedRange.endContainer, selectedRange.endOffset)
}

const initialPosStyle = () => {
  if (props.restore) return props.restore.position
  const pixelPosition = proxy.$mapCanvas.mapObj.getPixelFromCoordinate(
    props.coord,
  )
  return {
    top: `${pixelPosition[1]}px`,
    left: `${pixelPosition[0]}px`,
  }
}

const checkIntersect = () => {
  const previewDims = document
    .getElementById('animation-rect')
    .getBoundingClientRect()
  const imgDims = document
    .getElementById(`text-box-${props.id}`)
    .getBoundingClientRect()
  if (
    imgDims.top < previewDims.top ||
    imgDims.bottom > previewDims.bottom ||
    imgDims.left < previewDims.left ||
    imgDims.right > previewDims.right
  ) {
    store.setIntersect([`text-box-${props.id}`, true])
  } else {
    store.setIntersect([`text-box-${props.id}`, false])
  }
}
</script>

<style scoped>
.text-box-container {
  position: relative;
  width: 100%;
  height: 100%;
}
.text-box {
  padding: 2px 5px 2px 5px;
  width: 100%;
  height: 100%;
  min-width: 2em;
  outline: 0px solid transparent;
  white-space: pre-wrap;
  overflow-wrap: break-word;
}
.text-box:empty::before {
  content: attr(data-placeholder);
  opacity: 0.5;
  pointer-events: none;
}
</style>
